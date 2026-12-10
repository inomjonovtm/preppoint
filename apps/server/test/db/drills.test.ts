import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday, type DrillAnswerRes, type DrillItem, type DrillView } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { goalMastery } from '../../src/services/goalMastery';
import { topUpTopic } from '../../src/services/aiQuestions';
import { updateSettings } from '../../src/services/settings';
import type { AiClient } from '../../src/services/ai/anthropic';
import { api, makeUser, resetDb, subjectId } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await redis().flushall();
  const { loadSettings } = await import('../../src/services/settings');
  await loadSettings(true);
});

const today = tashkentToday();

/** SAT Math: bitta mavzuda `perLevel` tadan oson / o'rta / qiyin savol (to'g'ri javob — "a"). */
async function bank(perLevel = 6, topicIndex = 0) {
  const sid = await subjectId('sat', 'math');
  const topics = await prisma.topic.findMany({ where: { subjectId: sid }, orderBy: { sort: 'asc' } });
  const topic = topics[topicIndex];
  const test = await prisma.test.create({
    data: {
      subjectId: sid,
      kind: 'practice',
      title: `Mashq ${topicIndex}`,
      minutes: 12,
      status: 'published',
      topicId: topic.id,
      sections: {
        create: [
          {
            title: 'Savollar',
            questions: { create: [1, 2, 3].flatMap((d) => Array.from({ length: perLevel }, (_, i) => ({ sort: d * 100 + i, type: 'single', prompt: `Savol d${d} #${i} t${topicIndex}`, options: ['To\'g\'ri', 'B', 'C', 'D'], correct: 'a', explanation: `Izoh d${d} #${i}`, topicId: topic.id, difficulty: d }))) },
          },
        ],
      },
    },
  });
  return { test, topic, subjectId: sid };
}

async function student(pro = true) {
  const u = await makeUser({ pro });
  const goal = await prisma.goal.create({
    data: { userId: u.user.id, examCode: 'sat', target: 1400, examDate: addDaysStr(today, 60), minutesPerDay: 20, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '08:00', baseline: {}, proSince: addDaysStr(today, -3) },
  });
  return { ...u, goal };
}

const itemsOf = async (id: string) => ((await prisma.drill.findUniqueOrThrow({ where: { id } })).items as unknown as DrillItem[]) ?? [];

/** Sessiyani oxirigacha yechadi: `answer(n, q)` — n-savolga javob. */
async function play(auth: Record<string, string>, start: DrillView, answer: (n: number, kind: string) => string) {
  let cur = start.current;
  const steps: DrillAnswerRes[] = [];
  const kinds: string[] = [];
  for (let n = 0; cur && n < 40; n++) {
    kinds.push(cur.kind);
    const r = await api(app, 'POST', `/api/drills/${start.id}/answer`, auth, { questionId: cur.question.id, answer: answer(n, cur.kind), ms: 4000 });
    expect(r.status).toBe(200);
    steps.push(r.body);
    cur = r.body.next;
  }
  return { steps, kinds, last: steps[steps.length - 1] };
}

describe('smart mashq — sessiya', () => {
  it("rejadagi mashq «smart» deb belgilanadi (savol yetarli bo'lsa) va sessiya ochadi", async () => {
    const { test, topic } = await bank();
    const { auth, goal } = await student();
    const item = await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', status: 'todo', minutes: 12, testId: test.id, topicId: topic.id } });
    const t = await api(app, 'GET', '/api/today', auth);
    expect(t.body.goals[0].items.find((i: { id: string }) => i.id === item.id)).toMatchObject({ smart: true, testId: test.id });

    const r = await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, planItemId: item.id });
    expect(r.status).toBe(200);
    const v = r.body as DrillView;
    expect(v).toMatchObject({ status: 'active', title: topic.title, size: 8, answered: 0, level: 1.5 });
    expect(v.current?.question.prompt).toContain('Savol');
    // to'g'ri javob va izoh savol bilan birga yuborilmaydi
    expect(JSON.stringify(v.current)).not.toContain('Izoh');
    expect(v.current?.question).not.toHaveProperty('correct');
    // qayta so'ralsa — o'sha sessiya davom etadi
    const again = await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, planItemId: item.id });
    expect(again.body.id).toBe(v.id);
    expect(again.body.current.question.id).toBe(v.current?.question.id);
  });

  it("savoli kam mavzu — smart emas (eski test ochiladi)", async () => {
    const { test, topic } = await bank(1);
    const { auth, goal } = await student();
    await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', status: 'todo', minutes: 12, testId: test.id, topicId: topic.id } });
    const t = await api(app, 'GET', '/api/today', auth);
    expect(t.body.goals[0].items[0].smart).toBeUndefined();
  });

  it("to'g'ri javoblar: daraja ko'tariladi, savollar qiyinlashadi, yakunda natija, XP va reja «bajarildi»", async () => {
    const { test, topic } = await bank();
    const { auth, goal, user } = await student();
    const item = await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', status: 'todo', minutes: 12, testId: test.id, topicId: topic.id } });
    const start = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, planItemId: item.id })).body as DrillView;
    expect(start.current?.difficulty).toBeLessThanOrEqual(2);

    const { steps, last } = await play(auth, start, () => 'a');
    expect(steps).toHaveLength(8);
    expect(steps[0]).toMatchObject({ correct: true, right: 'a', level: 1.75, run: 1 });
    expect(steps[0].explanation).toContain('Izoh');
    expect(steps[0].xp).toBeGreaterThan(0);
    // daraja ko'tarilgach qiyin savollar keladi
    expect(steps.some((s) => s.levelMove === 1)).toBe(true);
    expect(steps[5].next?.difficulty).toBe(3);
    // hech bir savol takrorlanmaydi
    const items = await itemsOf(start.id);
    expect(new Set(items.map((i) => i.q)).size).toBe(8);

    expect(last.next).toBeNull();
    expect(last.result).toMatchObject({ correct: 8, total: 8, mistakes: 0, planDone: true, levelFrom: 1.5, levelTo: 3 });
    expect(last.result?.topics[0]).toMatchObject({ topicId: topic.id, title: topic.title, correct: 8, total: 8, before: null });
    expect(last.result?.topics[0].after).toBeGreaterThan(60);
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('done');
    const d = await prisma.drill.findUniqueOrThrow({ where: { id: start.id } });
    expect(d.status).toBe('done');
    // XP: javoblar + yakun bonusi (xatosiz: 35) — foydalanuvchiga ham yoziladi
    expect(d.xp).toBe(steps.reduce((s, x) => s + x.xp, 0) + 35);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).xp).toBe(d.xp);
    expect(last.result?.xpToday).toBe(d.xp);
    // faollik: ketma-ketlik (streak) hisobiga kiradi
    const stats = await api(app, 'GET', '/api/stats', auth);
    expect(stats.body.streak).toBe(1);
    // yakunlangan sessiyaga javob qabul qilinmaydi
    const late = await api(app, 'POST', `/api/drills/${start.id}/answer`, auth, { questionId: items[0].q, answer: 'a' });
    expect(late.status).toBe(409);
  });

  it("xato javoblar: daraja tushadi, savol daftarga tushadi va sessiya oxirida qayta so'raladi", async () => {
    const { topic } = await bank();
    const { auth, goal, user } = await student();
    const start = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, topicId: topic.id })).body as DrillView;
    expect(start.size).toBe(8);
    // birinchi ikkitasi xato, qolgani (qayta urinishlar ham) to'g'ri
    const { steps, kinds, last } = await play(auth, start, (n) => (n < 2 ? 'b' : 'a'));
    expect(steps[0]).toMatchObject({ correct: false, right: 'a', level: 1, xp: 0, run: 0 });
    expect(steps[0].next?.difficulty).toBe(1);
    expect(kinds.slice(0, 8).every((k) => k === 'new')).toBe(true);
    expect(kinds.slice(8)).toEqual(['retry', 'retry']);
    expect(last.result).toMatchObject({ correct: 6, total: 8, mistakes: 2, planDone: false });
    const cards = await prisma.reviewCard.findMany({ where: { userId: user.id } });
    expect(cards).toHaveLength(2);
    expect(cards.every((c) => c.box === 0 && c.dueOn === addDaysStr(today, 1))).toBe(true);
    // qayta urinishlar o'zlashtirishga ikki marta sanalmaydi
    const m = (await goalMastery(goal, today)).mastery[topic.id];
    expect(m.n).toBeGreaterThan(7);
    expect(m.n).toBeLessThanOrEqual(8);
  });

  it("muddati kelgan daftar savoli sessiyaga aralashadi va qutisi ko'tariladi", async () => {
    const { topic } = await bank();
    const { auth, goal, user } = await student();
    const q = await prisma.question.findFirstOrThrow({ where: { topicId: topic.id, difficulty: 3 } });
    await prisma.reviewCard.create({ data: { userId: user.id, questionId: q.id, examCode: 'sat', box: 1, dueOn: today } });
    const start = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, topicId: topic.id })).body as DrillView;
    const { kinds } = await play(auth, start, () => 'a');
    expect(kinds.filter((k) => k === 'review')).toHaveLength(1);
    expect(kinds.indexOf('review')).toBe(2);
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: user.id, questionId: q.id } });
    expect(card).toMatchObject({ box: 2, dueOn: addDaysStr(today, 7) });
    expect((await itemsOf(start.id)).filter((i) => i.q === q.id)).toHaveLength(1);
  });

  it("keyingi sessiya: avval ko'rilmagan savollar — takror yo'q", async () => {
    const { topic } = await bank();
    const { auth, goal } = await student();
    const a = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, topicId: topic.id })).body as DrillView;
    await play(auth, a, () => 'a');
    const b = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, topicId: topic.id })).body as DrillView;
    expect(b.id).not.toBe(a.id);
    // ikkinchi sessiya o'zlashtirishdan balandroq darajada boshlanadi
    expect(b.level).toBeGreaterThan(a.level);
    await play(auth, b, () => 'a');
    const seen = [...(await itemsOf(a.id)), ...(await itemsOf(b.id))].map((i) => i.q);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("erkin sessiya: eng zaif mavzular aralashmasi; bosh sahifa kartasi", async () => {
    const strong = await bank(4, 0);
    const weak = await bank(4, 1);
    const { auth, goal, user } = await student();
    // kuchli mavzu: 10/10, zaif mavzu: 2/10
    const res = (topicId: string, correct: number) => ({ topics: [{ topicId, title: 't', correct, total: 10 }] });
    for (const [t, c] of [[strong, 10], [weak, 2]] as const)
      await prisma.attempt.create({ data: { userId: user.id, testId: t.test.id, goalId: goal.id, kind: 'practice', status: 'submitted', submittedAt: new Date(), deadlineAt: new Date(), answers: {}, result: res(t.topic.id, c) } });
    const home = await api(app, 'GET', `/api/drills/home?goalId=${goal.id}`, auth);
    expect(home.status).toBe(200);
    expect(home.body).toMatchObject({ available: true, activeId: null, xpToday: 0, xpGoal: 80, size: 8 });
    expect(home.body.focus[0]).toMatchObject({ topicId: weak.topic.id, title: weak.topic.title });
    expect(home.body.focus[0].pct).toBeLessThan(40);

    const start = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id })).body as DrillView;
    expect(start.title).toBe('Zaif joylar');
    await play(auth, start, () => 'a');
    const items = await itemsOf(start.id);
    const weakShare = items.filter((i) => i.topicId === weak.topic.id).length;
    expect(weakShare).toBeGreaterThanOrEqual(items.filter((i) => i.topicId === strong.topic.id).length);
    const after = await api(app, 'GET', `/api/drills/home?goalId=${goal.id}`, auth);
    expect(after.body.today).toEqual({ answered: 8, correct: 8 });
    expect(after.body.xpToday).toBeGreaterThan(80);
    expect(after.body.xpTotal).toBe(after.body.xpToday);
  });

  it("eskirgan savolga javob — 409; boshqa foydalanuvchi sessiyasi — 404; erta tugatish", async () => {
    const { topic } = await bank();
    const { auth, goal } = await student();
    const other = await student();
    const start = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, topicId: topic.id })).body as DrillView;
    expect((await api(app, 'POST', `/api/drills/${start.id}/answer`, auth, { questionId: 'boshqa', answer: 'a' })).status).toBe(409);
    expect((await api(app, 'GET', `/api/drills/${start.id}`, other.auth)).status).toBe(404);
    expect((await api(app, 'POST', `/api/drills/${start.id}/answer`, other.auth, { questionId: start.current!.question.id, answer: 'a' })).status).toBe(404);
    // 1 ta javobdan keyin tugatish — natijasiz yopiladi, lekin javob o'zlashtirishga kiradi
    await api(app, 'POST', `/api/drills/${start.id}/answer`, auth, { questionId: start.current!.question.id, answer: 'a' });
    const fin = await api(app, 'POST', `/api/drills/${start.id}/finish`, auth);
    expect(fin.body).toMatchObject({ status: 'done', result: null, answered: 1 });
    expect((await prisma.drill.findUniqueOrThrow({ where: { id: start.id } })).status).toBe('abandoned');
    expect((await goalMastery(goal, today)).mastery[topic.id].n).toBeGreaterThan(0);
  });

  it("Pro'siz — 402; savol yo'q mavzu — 409", async () => {
    const { topic } = await bank();
    const free = await student(false);
    expect((await api(app, 'POST', '/api/drills', free.auth, { goalId: free.goal.id, topicId: topic.id })).status).toBe(402);
    const { auth, goal } = await student();
    const empty = await prisma.topic.findFirstOrThrow({ where: { subjectId: topic.subjectId, id: { not: topic.id } } });
    const r = await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, topicId: empty.id });
    expect(r.status).toBe(409);
    expect(r.body.error).toBe('no_questions');
  });
});

describe('smart mashq — AI savollar bazasi', () => {
  const GEN = [
    { prompt: 'Yangi savol 1: $2x = 10$ bo\'lsa, $x$ nechaga teng?', options: ['5', '10', '2', '20'], correct: 'a', explanation: 'Ikkala tomonni 2 ga bo\'lamiz.' },
    { prompt: 'Yangi savol 2: $3 + 4$ nechaga teng?', options: ['6', '7', '8', '12'], correct: 'b', explanation: '3 + 4 = 7.' },
    { prompt: 'Yangi savol 3: kaliti xato savol', options: ['1', '2', '3', '4'], correct: 'c', explanation: 'Izoh.' },
    { prompt: 'Yangi savol 4: noaniq savol', options: ['1', '2', '3', '4'], correct: 'd', explanation: 'Izoh.' },
    { prompt: 'Buzuq savol: variantlarsiz', options: [], correct: 'a', explanation: 'Izoh.' },
  ];
  /** Soxta Claude: 1-chaqiruv — savollar, 2-chaqiruv — mustaqil yechuvchi javoblari. */
  function fakeClient(solver: { n: number; answer: string; confident: boolean }[]) {
    const create = vi.fn(async (p: { system: string }) => ({
      model: 'claude-opus-5-5',
      stop_reason: 'end_turn',
      usage: { input_tokens: 1000, output_tokens: 500 },
      content: [{ type: 'text', text: JSON.stringify(p.system.includes('exam solver') ? { answers: solver } : { questions: GEN }) }],
    }));
    return { client: { beta: { messages: { create } } } as unknown as AiClient, create };
  }

  it("yechuvchi tasdiqlagan savollargina bazaga tushadi va smart mashqda «AI» belgisi bilan chiqadi", async () => {
    const { topic } = await bank(1);
    const { auth, goal, user } = await student();
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.enabled': true });
    // 1 va 2 — mos; 3 — yechuvchi boshqa javob topdi; 4 — «ishonchsiz»
    const { client, create } = fakeClient([{ n: 1, answer: 'A', confident: true }, { n: 2, answer: 'b', confident: true }, { n: 3, answer: 'a', confident: true }, { n: 4, answer: 'd', confident: false }]);
    const r = await topUpTopic(goal, topic.id, 2.4, { client });
    expect(r).toEqual({ created: 2 });
    expect(create).toHaveBeenCalledTimes(2);
    const ai = await prisma.question.findMany({ where: { section: { test: { status: 'draft', meta: { path: ['aiBank'], equals: true } } } }, orderBy: { sort: 'asc' } });
    expect(ai.map((q) => q.prompt)).toEqual([GEN[0].prompt, GEN[1].prompt]);
    expect(ai.every((q) => q.topicId === topic.id && q.difficulty === 3 && q.type === 'single')).toBe(true);
    expect(await prisma.aiUsage.count({ where: { userId: user.id, reviewId: `aiq:${topic.id}` } })).toBe(1);
    // AI bazasi testi nashr qilinmagan: testlar ro'yxatida va rejada ko'rinmaydi
    const list = await api(app, 'GET', '/api/tests?exam=sat', auth);
    expect(list.body.some((t: { title: string }) => t.title.startsWith('AI savollar'))).toBe(false);

    // mavzuda 3 + 2 = 5 savol: sessiya AI savollarini ham beradi
    const start = (await api(app, 'POST', '/api/drills', auth, { goalId: goal.id, topicId: topic.id })).body as DrillView;
    expect(start.size).toBe(5);
    let cur = start.current;
    const flags: boolean[] = [];
    while (cur) {
      flags.push(cur.ai);
      const step = await api(app, 'POST', `/api/drills/${start.id}/answer`, auth, { questionId: cur.question.id, answer: 'z' });
      cur = step.body.next?.kind === 'retry' ? null : step.body.next;
    }
    expect(flags.filter(Boolean)).toHaveLength(2);
    // AI savoldagi xato ham daftarda ko'rinadi
    const summary = await api(app, 'GET', '/api/review/summary', auth);
    expect(summary.body.total).toBe(5);
  });

  it("kalit yo'q / o'chirilgan / kunlik limit / ko'rilmagan savol yetarli — chaqirilmaydi", async () => {
    const { topic } = await bank(6);
    const { goal, user } = await student();
    const { client, create } = fakeClient([]);
    await updateSettings({ 'ai.anthropicKey': null, 'ai.enabled': true });
    expect(await topUpTopic(goal, topic.id, 2)).toEqual({ created: 0, skipped: 'no_key' });
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.questionGen': false });
    expect(await topUpTopic(goal, topic.id, 2, { client })).toEqual({ created: 0, skipped: 'off' });
    await updateSettings({ 'ai.questionGen': true });
    // 6 ta ko'rilmagan o'rta darajali savol bor
    expect(await topUpTopic(goal, topic.id, 2, { client })).toEqual({ created: 0, skipped: 'fresh' });
    await prisma.aiUsage.createMany({ data: [1, 2].map(() => ({ userId: user.id, reviewId: `aiq:${topic.id}`, model: 'claude-opus-5-5', inputTokens: 1, outputTokens: 1, costUsd: 0.01 })) });
    const hard = await bank(1, 1);
    expect(await topUpTopic(goal, hard.topic.id, 2, { client })).toEqual({ created: 0, skipped: 'daily' });
    expect(create).not.toHaveBeenCalled();
  });

  it("yechuvchi hech birini tasdiqlamasa — savol qo'shilmaydi, xarajat yoziladi", async () => {
    const { topic } = await bank(1);
    const { goal, user } = await student();
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.enabled': true });
    const { client } = fakeClient([{ n: 1, answer: 'c', confident: true }]);
    expect(await topUpTopic(goal, topic.id, 1.2, { client })).toEqual({ created: 0, skipped: 'failed' });
    expect(await prisma.question.count({ where: { section: { test: { status: 'draft' } } } })).toBe(0);
    expect(await prisma.aiUsage.count({ where: { userId: user.id } })).toBe(1);
  });
});
