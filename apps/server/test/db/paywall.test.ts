import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { loadSettings } from '../../src/services/settings';
import { regeneratePlan, testDifficulties } from '../../src/services/plans';
import { loadTree, saveTree, toFull } from '../../src/services/content';
import { seedContent } from '../../prisma/content';
import { applyProductRules } from '../../scripts/apply-product-rules';
import { api, makeTest, makeUser, resetDb, softPaywall } from './helpers';

/**
 * Mahsulot qoidalari (2026-12-06): daraja testi tekin, natijasi / reja / ikkinchi yo'nalish / mocklar — Pro;
 * tekin — kuniga `free.practicePerDay` ta mashq. Moslashuvchan qiyinlik rejasi.
 */

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await loadSettings(true);
});

const today = () => tashkentToday();
const goalBody = (over: Record<string, unknown> = {}) => ({
  examCode: 'sat',
  target: 1400,
  examDate: addDaysStr(today(), 60),
  minutesPerDay: 40,
  studyDays: [1, 2, 3, 4, 5, 6, 7],
  reminderAt: '19:00',
  baseline: { type: 'unknown' },
  ...over,
});
const satTable = [
  { raw: 0, scaled: 200 },
  { raw: 2, scaled: 600 },
  { raw: 3, scaled: 800 },
];

async function proFor(userId: string) {
  const until = new Date(Date.now() + 30 * 86400_000);
  await prisma.user.update({ where: { id: userId }, data: { premiumUntil: until, proUntil: until } });
}

/** SAT maqsadi va daraja testi: 3 savoldan 2 tasiga javob (1 to'g'ri, 1 noto'g'ri), bittasi javobsiz. */
async function diagnosticDone(pro = false) {
  const u = await makeUser({ pro });
  const diag = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic', n: 3, scoreKey: 'math', scoreTable: satTable });
  const g = await api(app, 'POST', '/api/goals', u.auth, goalBody());
  expect(g.status).toBe(200);
  const start = await api(app, 'POST', `/api/tests/${diag.id}/start`, u.auth, {});
  expect(start.status).toBe(200);
  const q = start.body.sections[0].questions;
  await api(app, 'PUT', `/api/attempts/${start.body.id}/answers`, u.auth, { answers: { [q[0].id]: 'a', [q[1].id]: 'b' } });
  const res = await api(app, 'POST', `/api/attempts/${start.body.id}/submit`, u.auth, {});
  expect(res.status).toBe(200);
  return { ...u, diag, goalId: g.body.goals[0].id as string, attemptId: start.body.id as string, result: res.body };
}

describe('daraja testi natijasi — Pro', () => {
  it("tekin: test tekin, natija qulf — ball, mavzular, belgilar, matn va javoblar yo'q; faqat javob berilganlar soni", async () => {
    const { result } = await diagnosticDone();
    expect(result.locked).toBe(true);
    expect(result.lockReason).toBe('placement_result');
    expect(result.score).toEqual({ total: null, display: '', estimated: false, sections: [] });
    expect(result.topics).toEqual([]);
    expect(result.grade).toBeNull();
    expect(result.skillReviews).toEqual([]);
    expect(result.questionCount).toBe(3);
    expect(result.correctCount).toBe(2); // javob berilganlar, to'g'rilar (1) emas
    expect(result.questions.map((q: { answered: boolean }) => q.answered)).toEqual([true, true, false]);
    for (const q of result.questions) expect(Object.keys(q).sort()).toEqual(['answered', 'id', 'n', 'sectionId', 'type']);
    expect(JSON.stringify(result)).not.toMatch(/"correct"|"right"|"explanation"|"given"|Izoh|Savol 1/);
    // bepul xulosa (paywall.freeSummary, standart yoqilgan): aniq ball emas — SAT oralig'i (100 ball kenglikda)
    expect(result.teaser.range).toMatch(/^\d{3,4}–\d{3,4}$/);
    const [lo, hi] = String(result.teaser.range).split('–').map(Number);
    expect(hi - lo).toBe(100);
  });

  it("GET /attempts/:id ham qulf; Pro bo'lgach o'sha urinish to'liq ochiladi", async () => {
    const { user, auth, attemptId } = await diagnosticDone();
    expect((await api(app, 'GET', `/api/attempts/${attemptId}`, auth)).body.locked).toBe(true);
    await proFor(user.id);
    const r = await api(app, 'GET', `/api/attempts/${attemptId}`, auth);
    expect(r.body.locked).toBe(false);
    expect(r.body.lockReason).toBeNull();
    expect(typeof r.body.score.total).toBe('number');
    expect(r.body.score.sections.length).toBeGreaterThan(0);
    expect(r.body.correctCount).toBe(1);
    expect(r.body.questions[0]).toMatchObject({ correct: true, answered: true, right: 'a', explanation: 'Izoh 1' });
    expect(r.body.topics.length).toBeGreaterThan(0);
  });

  it("Pro foydalanuvchida daraja testi darhol ochiq; mashq natijasi tekin foydalanuvchida qulf emas (faqat to'g'ri / noto'g'ri)", async () => {
    await softPaywall();
    const { result } = await diagnosticDone(true);
    expect(result.locked).toBe(false);
    expect(result.score.sections.length).toBeGreaterThan(0);

    const u = await makeUser();
    const p = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 2 });
    const s = await api(app, 'POST', `/api/tests/${p.id}/start`, u.auth, {});
    const q = s.body.sections[0].questions;
    await api(app, 'PUT', `/api/attempts/${s.body.id}/answers`, u.auth, { answers: { [q[0].id]: 'a', [q[1].id]: 'c' } });
    const r = (await api(app, 'POST', `/api/attempts/${s.body.id}/submit`, u.auth, {})).body;
    expect(r).toMatchObject({ locked: false, lockReason: null, proLocked: true, correctCount: 1 });
    expect(r.questions.map((x: { correct: boolean }) => x.correct)).toEqual([true, false]);
    expect(r.questions[0].right).toBeUndefined();
    expect(r.questions[0].explanation).toBeUndefined();
  });

  it("tekin: natija Bosh sahifa (GoalSummary), /stats va /tests orqali ham oshkor bo'lmaydi", async () => {
    await softPaywall();
    const { user, auth, goalId } = await diagnosticDone();
    const me = await api(app, 'GET', '/api/me', auth);
    const g = me.body.goals.find((x: { id: string }) => x.id === goalId);
    expect(g).toMatchObject({ lastScore: null, lastScoreDisplay: null, predicted: null, predictedDisplay: null });
    const today = await api(app, 'GET', '/api/today', auth);
    expect(today.body.goals[0].goal).toMatchObject({ lastScore: null, lastScoreDisplay: null, predicted: null });
    const stats = await api(app, 'GET', '/api/stats', auth);
    expect(stats.body.scores).toEqual([]);
    expect(stats.body.topics).toBeNull();
    expect(stats.body.testsDone).toBe(1);
    const tests = await api(app, 'GET', '/api/tests?exam=sat', auth);
    expect(tests.body.find((t: { kind: string }) => t.kind === 'diagnostic')).toMatchObject({ best: null, locked: false });

    await proFor(user.id);
    const t2 = await api(app, 'GET', '/api/today', auth);
    expect(typeof t2.body.goals[0].goal.lastScore).toBe('number');
    expect(t2.body.goals[0].goal.lastScoreDisplay).toBeTruthy();
    expect((await api(app, 'GET', '/api/stats', auth)).body.scores).toHaveLength(1);
  });
});

describe('shaxsiy reja — Pro', () => {
  it("tekin: GET /plan — locked, elementlar bo'sh, maqsad xulosasi bor; reja tuzilmaydi (2026-12-07), Pro bo'lgach darhol tuziladi va ochiladi", async () => {
    const u = await makeUser();
    await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const goalId = (await api(app, 'POST', '/api/goals', u.auth, goalBody())).body.goals[0].id;
    const r = await api(app, 'GET', `/api/plan?goalId=${goalId}`, u.auth);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ locked: true, items: [], lockedFrom: today() });
    expect(r.body.goal).toMatchObject({ id: goalId, examCode: 'sat', lastScore: null });
    expect(await prisma.planItem.count({ where: { goalId } })).toBe(0);

    await proFor(u.user.id);
    const p = await api(app, 'GET', `/api/plan?goalId=${goalId}`, u.auth);
    expect(p.body.locked).toBe(false);
    expect(p.body.lockedFrom).toBeNull();
    expect(p.body.items.length).toBeGreaterThan(10);
    expect(p.body.items.every((i: { locked: boolean }) => !i.locked)).toBe(true);
  });

  it("tekin: GET /today — har maqsad locked, items [] va nextMock null; Pro — vazifalar bor", async () => {
    const u = await makeUser();
    await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    await api(app, 'POST', '/api/goals', u.auth, goalBody());
    const r = await api(app, 'GET', '/api/today', u.auth);
    expect(r.body.goals).toHaveLength(1);
    expect(r.body.goals[0]).toMatchObject({ locked: true, items: [], nextMock: null });
    await proFor(u.user.id);
    const p = await api(app, 'GET', '/api/today', u.auth);
    expect(p.body.goals[0].locked).toBe(false);
    expect(p.body.goals[0].items.length).toBeGreaterThan(0);
    expect(p.body.goals[0].nextMock).not.toBeNull();
  });

  it("tekin: reja elementi orqali mashq boshlash — 402 pro_required", async () => {
    const u = await makeUser();
    const practice = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const goalId = (await api(app, 'POST', '/api/goals', u.auth, goalBody({ baseline: { type: 'beginner' } }))).body.goals[0].id;
    // tekin maqsadda reja yo'q; eski (Pro davridan qolgan) element orqali ham boshlab bo'lmaydi
    const item = await prisma.planItem.create({ data: { goalId, date: today(), kind: 'practice', testId: practice.id, minutes: 15 } });
    const r = await api(app, 'POST', `/api/tests/${practice.id}/start`, u.auth, { planItemId: item.id });
    expect(r.status).toBe(402);
    expect(r.body.code ?? r.body.error).toBe('pro_required');
  });
});

describe("ikkinchi yo'nalish — Pro", () => {
  it("tekin: faol maqsad bor — boshqa yo'nalish 402 direction_pro; shu yo'nalishni qayta yaratish — mumkin", async () => {
    const u = await makeUser();
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody())).status).toBe(200);
    const r = await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'ielts', variant: 'academic', target: 7 }));
    expect(r.status).toBe(402);
    expect(r.body.code ?? r.body.error).toBe('direction_pro');
    // klient /pro?exam=ielts ga yo'naltiradi
    expect(r.body.details).toEqual({ exam: 'ielts' });
    expect(await prisma.goal.count({ where: { userId: u.user.id, active: true } })).toBe(1);
    // shu yo'nalish (SAT) — eski maqsad yopilib, yangisi
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ target: 1500 }))).status).toBe(200);
    expect(await prisma.goal.count({ where: { userId: u.user.id, active: true } })).toBe(1);
  });

  it("tekin: maqsad o'chirilgach boshqa yo'nalish — mumkin (birinchi yo'nalish tekin)", async () => {
    const u = await makeUser();
    const first = await api(app, 'POST', '/api/goals', u.auth, goalBody());
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'cefr', target: 'B2' }))).status).toBe(402);
    expect((await api(app, 'DELETE', `/api/goals/${first.body.goals[0].id}`, u.auth)).status).toBe(200);
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'cefr', target: 'B2' }))).status).toBe(200);
  });

  it("imtihon Pro'si: faqat o'sha imtihon ikkinchi yo'nalish bo'ladi; 402 da imtihon kodi", async () => {
    const u = await makeUser();
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody())).status).toBe(200);
    // SAT Pro'si IELTS ni ochmaydi
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'sat', until: new Date(Date.now() + 30 * 86400_000) } });
    const r = await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'ielts', variant: 'academic', target: 7 }));
    expect(r.status).toBe(402);
    expect(r.body.details).toEqual({ exam: 'ielts' });
    // IELTS Pro'si — IELTS yo'nalishi qo'shiladi; o'sha imtihonda yana bitta maqsad (General) — mumkin
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'ielts', until: new Date(Date.now() + 30 * 86400_000) } });
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'ielts', variant: 'academic', target: 7 }))).status).toBe(200);
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'ielts', variant: 'general', target: 6.5 }))).status).toBe(200);
    // CEFR uchun Pro yo'q — 402 (cefr)
    const c = await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'cefr', target: 'B2' }));
    expect(c.status).toBe(402);
    expect(c.body.details).toEqual({ exam: 'cefr' });
    // muddati o'tgan Pro hisoblanmaydi
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'cefr', until: new Date(Date.now() - 1000) } });
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'cefr', target: 'B2' }))).status).toBe(402);
  });

  it('umumiy Pro: SAT, IELTS va CEFR — uchala yo\'nalish mumkin', async () => {
    const u = await makeUser({ pro: true });
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody())).status).toBe(200);
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'ielts', variant: 'academic', target: 7 }))).status).toBe(200);
    expect((await api(app, 'POST', '/api/goals', u.auth, goalBody({ examCode: 'cefr', target: 'B2' }))).status).toBe(200);
    expect(await prisma.goal.count({ where: { userId: u.user.id, active: true } })).toBe(3);
  });

  it("tekin: boshqa yo'nalishning daraja testi — 402 pro_required; o'z maqsadiniki — ochiq (Pro belgili bo'lsa ham)", async () => {
    const u = await makeUser();
    await api(app, 'POST', '/api/goals', u.auth, goalBody());
    const own = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic', pro: true });
    const other = await makeTest({ exam: 'ielts', subject: 'reading', kind: 'diagnostic' });
    expect((await api(app, 'POST', `/api/tests/${own.id}/start`, u.auth, {})).status).toBe(200);
    const r = await api(app, 'POST', `/api/tests/${other.id}/start`, u.auth, {});
    expect(r.status).toBe(402);
    expect(r.body.code ?? r.body.error).toBe('pro_required');
    expect(r.body.details).toEqual({ exam: 'ielts' });
    // IELTS Pro'si bor — boshqa yo'nalishning daraja testi ham ochiq
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'ielts', until: new Date(Date.now() + 86400_000) } });
    expect((await api(app, 'POST', `/api/tests/${other.id}/start`, u.auth, {})).status).toBe(200);
  });
});

describe('tekin mashq va mock chegaralari (yumshoq rejim)', () => {
  beforeEach(() => softPaywall());
  it("tekin: Toshkent kunida 3 ta mashq, 4-si — 402 practice_limit; davom etayotgani qayta ochiladi; Pro — cheksiz", async () => {
    const u = await makeUser();
    const tests = await Promise.all([1, 2, 3, 4].map(() => makeTest({ exam: 'sat', subject: 'math', kind: 'practice' })));
    for (const t of tests.slice(0, 3)) {
      const s = await api(app, 'POST', `/api/tests/${t.id}/start`, u.auth, {});
      expect(s.status).toBe(200);
      expect((await api(app, 'POST', `/api/attempts/${s.body.id}/submit`, u.auth, {})).status).toBe(200);
    }
    const r = await api(app, 'POST', `/api/tests/${tests[3].id}/start`, u.auth, {});
    expect(r.status).toBe(402);
    expect(r.body.code ?? r.body.error).toBe('practice_limit');
    // kechagi urinishlar hisobga kirmaydi
    await prisma.attempt.updateMany({ where: { userId: u.user.id }, data: { startedAt: new Date(Date.now() - 2 * 86400_000) } });
    expect((await api(app, 'POST', `/api/tests/${tests[3].id}/start`, u.auth, {})).status).toBe(200);

    const p = await makeUser({ pro: true });
    for (const t of tests) expect((await api(app, 'POST', `/api/tests/${t.id}/start`, p.auth, {})).status).toBe(200);
  });

  it("sozlama: free.practicePerDay = 1", async () => {
    await softPaywall(1);
    const u = await makeUser();
    const [a, b] = await Promise.all([1, 2].map(() => makeTest({ exam: 'sat', subject: 'math', kind: 'practice' })));
    expect((await api(app, 'POST', `/api/tests/${a.id}/start`, u.auth, {})).status).toBe(200);
    expect((await api(app, 'POST', `/api/tests/${b.id}/start`, u.auth, {})).status).toBe(402);
  });

  it("mock — faqat Pro (standart free.mocksPerMonth = 0): tekin 402 mock_limit, /tests da qulf; Pro — ochiq", async () => {
    const u = await makeUser();
    const mock = await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
    const r = await api(app, 'POST', `/api/tests/${mock.id}/start`, u.auth, {});
    expect(r.status).toBe(402);
    expect(r.body.code ?? r.body.error).toBe('mock_limit');
    expect((await api(app, 'GET', '/api/tests?exam=sat', u.auth)).body.find((t: { id: string }) => t.id === mock.id).locked).toBe(true);
    const p = await makeUser({ pro: true });
    expect((await api(app, 'POST', `/api/tests/${mock.id}/start`, p.auth, {})).status).toBe(200);
  });
});

describe('moslashuvchan qiyinlik — reja', () => {
  async function practiceWithDifficulty(topicId: string, d: 1 | 2 | 3) {
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', topicId, n: 2 });
    await prisma.question.updateMany({ where: { section: { testId: t.id } }, data: { difficulty: d } });
    return t;
  }

  it("test qiyinligi — savollar o'rtachasi (bitta so'rov)", async () => {
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 3 });
    const qs = await prisma.question.findMany({ where: { section: { testId: t.id } }, orderBy: { sort: 'asc' } });
    await prisma.question.update({ where: { id: qs[0].id }, data: { difficulty: 3 } });
    await prisma.question.update({ where: { id: qs[1].id }, data: { difficulty: 3 } });
    const m = await testDifficulties([t.id, 'yoq']);
    expect(m.get(t.id)).toBeCloseTo(8 / 3);
    expect(m.has('yoq')).toBe(false);
  });

  it("reja: boshida daraja testidagi darajadan past, oxirgi 3 hafta — qiyin mashqlar", async () => {
    const u = await makeUser({ pro: true });
    const topic = await prisma.topic.findFirstOrThrow({ where: { subject: { examCode: 'sat', slug: 'math' } }, orderBy: { sort: 'asc' } });
    const [easy, , hard] = [await practiceWithDifficulty(topic.id, 1), await practiceWithDifficulty(topic.id, 2), await practiceWithDifficulty(topic.id, 3)];
    const goalId = (await api(app, 'POST', '/api/goals', u.auth, goalBody({ examDate: addDaysStr(today(), 70), baseline: { type: 'beginner' } }))).body.goals[0].id;
    const items = await prisma.planItem.findMany({ where: { goalId, kind: 'practice' }, orderBy: { date: 'asc' } });
    expect(items.length).toBeGreaterThan(20);
    const firstWeek = items.filter((i) => i.date < addDaysStr(today(), 7));
    expect(firstWeek.every((i) => i.testId === easy.id)).toBe(true);
    const lastWeeks = items.filter((i) => i.date >= addDaysStr(today(), 70 - 21));
    expect(lastWeeks.length).toBeGreaterThan(0);
    expect(lastWeeks.every((i) => i.testId === hard.id)).toBe(true);
    // mavzu bo'yicha kuchli natija → boshlanish o'rta (bir pog'ona past)
    await prisma.attempt.create({ data: { userId: u.user.id, goalId, testId: easy.id, kind: 'diagnostic', status: 'submitted', submittedAt: new Date(), deadlineAt: new Date(), result: { topics: [{ topicId: topic.id, title: topic.title, correct: 9, total: 10 }] } } });
    await regeneratePlan(goalId);
    const again = await prisma.planItem.findMany({ where: { goalId, kind: 'practice', date: { lt: addDaysStr(today(), 7) } } });
    expect(again.length).toBeGreaterThan(0);
    expect(again.every((i) => i.testId !== easy.id && i.testId !== hard.id)).toBe(true);
  });
});

describe("savol qiyinligi — kontent va admin", () => {
  it("saveTree: difficulty saqlanadi va qaytadi; berilmasa o'zgarmaydi; 1..3 dan tashqari — xato", async () => {
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 2 });
    const full = toFull((await loadTree(t.id))!);
    expect(full.sections[0].questions.map((q) => q.difficulty)).toEqual([2, 2]);
    full.sections[0].questions[0].difficulty = 3;
    full.sections[0].questions[1].difficulty = 1;
    const saved = await saveTree(t.id, full);
    expect(saved.sections[0].questions.map((q) => q.difficulty)).toEqual([3, 1]);
    // admin muharriri difficulty yubormasa — saqlangani o'zgarmaydi; yangi savol — 2
    const without = { ...saved, sections: saved.sections.map((s) => ({ ...s, questions: [...s.questions.map(({ difficulty: _d, ...q }) => q), { type: 'single', prompt: 'Yangi', options: ['A', 'B'], correct: 'a', explanation: '', topicId: null, mediaId: null, points: 1, scored: true, domain: null }] })) };
    const again = await saveTree(t.id, without);
    expect(again.sections[0].questions.map((q) => q.difficulty)).toEqual([3, 1, 2]);
    full.sections[0].questions[0].difficulty = 4;
    await expect(saveTree(t.id, full)).rejects.toThrow();
  });

  it('seedContent: savol difficulty bazaga yoziladi (berilmasa — 2)', async () => {
    const r = await seedContent(prisma, [
      {
        exam: 'sat',
        subject: 'math',
        kind: 'practice',
        title: 'Qiyinlik sinovi',
        minutes: 10,
        topic: (await prisma.topic.findFirstOrThrow({ where: { subject: { examCode: 'sat', slug: 'math' } }, orderBy: { sort: 'asc' } })).title,
        sections: [
          {
            title: '1',
            questions: [
              { type: 'single', prompt: 'a', options: ['1', '2'], correct: 'a', explanation: '', difficulty: 3 },
              { type: 'single', prompt: 'b', options: ['1', '2'], correct: 'a', explanation: '', difficulty: 1 },
              { type: 'single', prompt: 'c', options: ['1', '2'], correct: 'a', explanation: '' },
            ],
          },
        ],
      },
    ]);
    expect(r.created).toBe(1);
    const qs = await prisma.question.findMany({ where: { section: { test: { title: 'Qiyinlik sinovi' } } }, orderBy: { sort: 'asc' } });
    expect(qs.map((q) => q.difficulty)).toEqual([3, 1, 2]);
  });
});

describe('apply-product-rules skripti', () => {
  it("yo'q yoki eski standart — yangilanadi; admin qo'ygan boshqa qiymat — saqlanadi; takror ishga tushirish — o'zgarishsiz", async () => {
    await prisma.setting.create({ data: { key: 'welcome.enabled', value: true } });
    await prisma.setting.create({ data: { key: 'free.mocksPerMonth', value: 2 } });
    const dry = await applyProductRules(prisma, { dryRun: true });
    expect(dry.map((r) => r.action)).toEqual(['updated', 'kept', 'set']);
    expect((await prisma.setting.findUnique({ where: { key: 'welcome.enabled' } }))!.value).toBe(true);

    const first = await applyProductRules(prisma);
    expect(first.map((r) => [r.key, r.action])).toEqual([
      ['welcome.enabled', 'updated'],
      ['free.mocksPerMonth', 'kept'],
      ['free.practicePerDay', 'set'],
    ]);
    const values = Object.fromEntries((await prisma.setting.findMany()).map((s) => [s.key, s.value]));
    expect(values).toMatchObject({ 'welcome.enabled': false, 'free.mocksPerMonth': 2, 'free.practicePerDay': 3 });
    expect((await applyProductRules(prisma)).map((r) => r.action)).toEqual(['unchanged', 'kept', 'unchanged']);

    await prisma.setting.update({ where: { key: 'free.mocksPerMonth' }, data: { value: 1 } });
    expect((await applyProductRules(prisma)).find((r) => r.key === 'free.mocksPerMonth')).toMatchObject({ action: 'updated', from: 1, to: 0 });
    expect((await prisma.setting.findUnique({ where: { key: 'free.mocksPerMonth' } }))!.value).toBe(0);
  });
});
