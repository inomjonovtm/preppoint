import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday, type TutorExplainEvent } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { loadSettings, updateSettings } from '../../src/services/settings';
import { submitAttempt } from '../../src/services/attempts';
import { answerKey, tutorExplain, tutorExplainStream } from '../../src/services/tutor';
import type { AiClient } from '../../src/services/ai/anthropic';
import { makeTest, makeUser, resetDb, softPaywall, subjectId } from './helpers';

/**
 * «Nega xato?» oqimli tushuntirish (POST /tutor/stream, tutorExplainStream): bo'laklar, kesh (oqimsiz yo'l bilan
 * umumiy), smart mashq javobi (drillId), limitlar va xatoda kesh yozilmasligi. Claude — soxta oqim.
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
  await softPaywall();
  await prisma.$executeRawUnsafe('TRUNCATE tutor_cache, review_cards RESTART IDENTITY CASCADE');
  await redis().flushall();
  await loadSettings(true);
});

const today = tashkentToday();
const TEXT = "Bu savol **chiziqli tenglama**ni tekshiradi.\n1. $2x+3=11$ dan $2x=8$.\n2. Demak $x=4$.\nSiz B ni tanladingiz — bu ishorani almashtirish xatosi.\n**Maslahat:** javobni tenglamaga qo'yib tekshiring.";

type Params = { model: string; max_tokens: number; system: { type: string; text: string; cache_control?: { type: string } }[]; messages: { role: string; content: string }[]; output_config?: { effort?: string; format?: unknown }; betas?: string[]; fallbacks?: unknown; tools?: unknown };

/** Soxta oqim: matn 7 belgilik delta'lar bilan; `failAfter` — shuncha bo'lakdan keyin uziladi. */
function fakeStream(text: string, opts: { stop?: string; failAfter?: number; model?: string } = {}) {
  const calls: Params[] = [];
  const stream = vi.fn((params: Params) => {
    calls.push(JSON.parse(JSON.stringify(params)) as Params);
    const chunks = text.match(/.{1,7}/gs) ?? [];
    return {
      async *[Symbol.asyncIterator]() {
        let i = 0;
        for (const t of chunks) {
          if (opts.failAfter !== undefined && i++ >= opts.failAfter) throw new Error('socket hang up — x-api-key sk-ant-SIRLI');
          yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } };
        }
      },
      finalMessage: async () => ({ model: opts.model ?? 'claude-sonnet-5-5', stop_reason: opts.stop ?? 'end_turn', usage: { input_tokens: 900, output_tokens: 300 }, content: text ? [{ type: 'text', text }] : [] }),
    };
  });
  return { client: { beta: { messages: { stream } } } as unknown as AiClient, stream, calls };
}

/** Pro o'quvchi, SAT Math mashqi (1 savol, to'g'ri javob «a»), xato javob «b» bilan yakunlangan urinish. */
async function wrong(pro = true, given = 'b') {
  const u = await makeUser({ pro });
  const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
  const q = t.sections[0].questions[0];
  const a = await prisma.attempt.create({ data: { userId: u.user.id, testId: t.id, kind: t.kind, deadlineAt: new Date(Date.now() + 3600_000), answers: { [q.id]: given } } });
  await submitAttempt(a.id, u.user.id);
  return { ...u, t, q, a };
}

async function collect(userId: string, req: Parameters<typeof tutorExplainStream>[1], client: AiClient) {
  const deltas: string[] = [];
  const res = await tutorExplainStream(userId, req, (t) => deltas.push(t), client);
  return { res, deltas };
}

async function drillFor(userId: string, items: unknown[]) {
  const goal = await prisma.goal.create({ data: { userId, examCode: 'sat', target: 1400, examDate: addDaysStr(today, 60), minutesPerDay: 20, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '08:00', baseline: {}, proSince: today } });
  return prisma.drill.create({ data: { userId, goalId: goal.id, examCode: 'sat', size: 8, level: 2, items: items as object[] } });
}

/** SSE javobini hodisalarga ajratadi. */
const sse = (body: string): TutorExplainEvent[] =>
  body
    .split('\n\n')
    .map((c) => c.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n'))
    .filter(Boolean)
    .map((d) => JSON.parse(d) as TutorExplainEvent);

describe('AI ustoz: oqimli tushuntirish', () => {
  it("bo'laklar keladi, kesh va xarajat yoziladi; ikkinchi so'rov — keshdan, Claude chaqirilmaydi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q, a, t } = await wrong();
    const f = fakeStream(`  ${TEXT}\n`);
    const { res, deltas } = await collect(user.id, { questionId: q.id, attemptId: a.id }, f.client);
    expect(deltas.length).toBeGreaterThan(5);
    expect(deltas.join('').trim()).toBe(TEXT);
    expect(res).toEqual({ explanation: TEXT, similar: null, cached: false });

    // so'rov shakli: tez model, past effort, keshlanadigan system, oddiy matn (JSON sxemasi va vositalarsiz), qisqa javob
    const p = f.calls[0];
    expect(p.model).toBe('claude-sonnet-5-5');
    expect(p.output_config).toEqual({ effort: 'low' });
    expect(p.max_tokens).toBeLessThanOrEqual(3000);
    expect(p.system).toHaveLength(1);
    expect(p.system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(p.system[0].text).toMatch(/Maslahat/);
    expect(p.system[0].text).not.toMatch(/"similar"/);
    expect(p.tools).toBeUndefined();
    expect(p.messages).toHaveLength(1);
    expect(p.messages[0].content).toMatch(/Savol 1/);
    expect(p.messages[0].content).toMatch(/Izoh 1/);
    expect(p.messages[0].content).toMatch(/<student_answer>\nB\) B\n<\/student_answer>/);

    const cache = await prisma.tutorCache.findUniqueOrThrow({ where: { questionId_answerKey: { questionId: q.id, answerKey: answerKey('single', 'b') } } });
    expect(cache.content).toEqual({ explanation: TEXT, similar: null });
    expect(cache.model).toBe('claude-sonnet-5-5');
    const usage = await prisma.aiUsage.findMany({ where: { userId: user.id } });
    expect(usage).toHaveLength(1);
    expect(usage[0]).toMatchObject({ reviewId: `tutor:${q.id}`, model: 'claude-sonnet-5-5', inputTokens: 900, outputTokens: 300 });
    expect(usage[0].costUsd).toBeCloseTo((900 * 2 + 300 * 10) / 1_000_000, 8);

    // boshqa o'quvchi, xuddi shu xato javob (katta harf bilan) — keshdan: delta yo'q, limitga kirmaydi
    const other = await makeUser({ pro: true });
    const a2 = await prisma.attempt.create({ data: { userId: other.user.id, testId: t.id, kind: 'practice', deadlineAt: new Date(Date.now() + 3600_000), answers: { [q.id]: 'B' } } });
    await submitAttempt(a2.id, other.user.id);
    const again = await collect(other.user.id, { questionId: q.id, attemptId: a2.id }, f.client);
    expect(again.res).toEqual({ explanation: TEXT, similar: null, cached: true });
    expect(again.deltas).toEqual([]);
    expect(f.stream).toHaveBeenCalledTimes(1);
    expect(await prisma.aiUsage.count()).toBe(1);
  });

  it("sozlamadagi model ishlatiladi; Haiku'da server zaxira modeli so'ralmaydi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const one = await wrong();
    const f = fakeStream(TEXT);
    await collect(one.user.id, { questionId: one.q.id, attemptId: one.a.id }, f.client);
    expect(f.calls[0].fallbacks).toBe('default');
    expect(f.calls[0].betas).toEqual(['server-side-fallback-2026-07-01']);

    await updateSettings({ 'ai.tutorModel': 'claude-haiku-5-5' });
    const two = await wrong(true, 'c');
    const h = fakeStream(TEXT, { model: 'claude-haiku-5-5' });
    await collect(two.user.id, { questionId: two.q.id, attemptId: two.a.id }, h.client);
    expect(h.calls[0].model).toBe('claude-haiku-5-5');
    expect(h.calls[0].fallbacks).toBeUndefined();
    expect(h.calls[0].betas).toBeUndefined();
  });

  it("kesh ikkala yo'lda umumiy: oqim yozgani oqimsiz yo'lga, eski (o'xshash savolli) yozuv oqimli yo'lga beriladi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q, a } = await wrong();
    const f = fakeStream(TEXT);
    await collect(user.id, { questionId: q.id, attemptId: a.id }, f.client);
    const create = vi.fn();
    const plain = await tutorExplain(user.id, { questionId: q.id, attemptId: a.id }, { beta: { messages: { create } } } as unknown as AiClient);
    expect(plain).toEqual({ explanation: TEXT, similar: null, cached: true });
    expect(create).not.toHaveBeenCalled();

    // eski yo'l yozgan kesh (o'xshash savol bilan) — daftar kartasi orqali, javob «c»
    const similar = { prompt: 'Yangi savol', options: ['1', '2', '3', '4'], correct: 'a', explanation: 'Chunki' };
    await prisma.tutorCache.create({ data: { questionId: q.id, answerKey: answerKey('single', 'c'), content: { explanation: 'Eski tushuntirish', similar }, model: 'claude-opus-5-5' } });
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: user.id, questionId: q.id } });
    const old = await collect(user.id, { questionId: q.id, cardId: card.id, answer: ' C ' }, f.client);
    expect(old.res).toEqual({ explanation: 'Eski tushuntirish', similar, cached: true });
    expect(f.stream).toHaveBeenCalledTimes(1);
  });

  it("drillId: javob smart mashq sessiyasidagi shu savolning OXIRGI javobidan; yashirin AI bazasi savoli ham ishlaydi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user } = await makeUser({ pro: true });
    const sid = await subjectId('sat', 'math');
    // AI bazasi: nashr qilinmagan (qoralama) test
    const bank = await prisma.test.create({
      data: { subjectId: sid, kind: 'practice', status: 'draft', title: 'AI savollar bazasi', minutes: 10, pro: true, meta: { aiBank: true }, sections: { create: [{ title: 'AI', questions: { create: [{ sort: 0, type: 'single', prompt: 'AI savoli: $3x=12$', options: ['2', '3', '4', '6'], correct: 'c', explanation: 'AI izohi' }, { sort: 1, type: 'single', prompt: 'Boshqa savol', options: ['1', '2'], correct: 'a' }] } }] } },
      include: { sections: { include: { questions: { orderBy: { sort: 'asc' } } } } },
    });
    const [q, q2] = bank.sections[0].questions;
    const drill = await drillFor(user.id, [
      { q: q.id, topicId: null, d: 2, kind: 'new', given: 'a', correct: false },
      { q: q2.id, topicId: null, d: 2, kind: 'new', given: 'a', correct: true },
      { q: q.id, topicId: null, d: 2, kind: 'retry', given: 'd', correct: false },
      { q: q.id, topicId: null, d: 2, kind: 'retry' }, // hali javobsiz — hisobga olinmaydi
    ]);
    const f = fakeStream(TEXT);
    const { res } = await collect(user.id, { questionId: q.id, drillId: drill.id }, f.client);
    expect(res.cached).toBe(false);
    expect(f.calls[0].messages[0].content).toMatch(/<student_answer>\nD\) 6\n<\/student_answer>/);
    expect(f.calls[0].messages[0].content).toMatch(/AI izohi/);
    expect(await prisma.tutorCache.count({ where: { questionId: q.id, answerKey: answerKey('single', 'd') } })).toBe(1);

    // javobsiz (given yo'q, lekin tekshirilgan) — bo'sh javob sifatida
    const second = await makeUser({ pro: true });
    const blank = await drillFor(second.user.id, [{ q: q2.id, topicId: null, d: 2, kind: 'new', correct: false }]);
    const b = await collect(second.user.id, { questionId: q2.id, drillId: blank.id }, f.client);
    expect(b.res.cached).toBe(false);
    expect(f.calls[1].messages[0].content).toMatch(/left blank/);
  });

  it("drillId: begona sessiya, sessiyada yo'q yoki hali javob berilmagan savol — 404; manbasiz — 400", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q } = await wrong();
    const other = await makeUser({ pro: true });
    const f = fakeStream(TEXT);
    const pending = await drillFor(user.id, [{ q: q.id, topicId: null, d: 2, kind: 'new' }]);
    await expect(collect(user.id, { questionId: q.id, drillId: pending.id }, f.client)).rejects.toMatchObject({ status: 404 });
    const answered = await prisma.drill.update({ where: { id: pending.id }, data: { items: [{ q: q.id, topicId: null, d: 2, kind: 'new', given: 'c', correct: false }] } });
    await expect(collect(other.user.id, { questionId: q.id, drillId: answered.id }, f.client)).rejects.toMatchObject({ status: 404 });
    await expect(collect(user.id, { questionId: q.id, drillId: 'nope' }, f.client)).rejects.toMatchObject({ status: 404 });
    await expect(collect(user.id, { questionId: q.id }, f.client)).rejects.toMatchObject({ status: 400 });
    expect(f.stream).not.toHaveBeenCalled();
    expect((await collect(user.id, { questionId: q.id, drillId: answered.id }, f.client)).res.cached).toBe(false);
  });

  it("Pro emas — 402; kalitsiz / o'chirilgan / budjet tugagan — 503; kunlik limit — 429 (keshdagisi limitga kirmaydi)", async () => {
    const free = await wrong(false);
    const f = fakeStream(TEXT);
    await expect(collect(free.user.id, { questionId: free.q.id, attemptId: free.a.id }, f.client)).rejects.toMatchObject({ status: 402, code: 'pro_required' });
    const pro = await wrong(true);
    const req = { questionId: pro.q.id, attemptId: pro.a.id };
    await expect(collect(pro.user.id, req, f.client)).rejects.toMatchObject({ status: 503, code: 'ai_unavailable' });
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.enabled': false });
    await expect(collect(pro.user.id, req, f.client)).rejects.toMatchObject({ status: 503 });
    await updateSettings({ 'ai.enabled': true, 'ai.monthlyBudgetUsd': 1 });
    await prisma.aiUsage.create({ data: { userId: free.user.id, reviewId: 'x', model: 'x', costUsd: 2 } });
    await expect(collect(pro.user.id, req, f.client)).rejects.toMatchObject({ status: 503 });
    expect(f.stream).not.toHaveBeenCalled();

    await prisma.aiUsage.deleteMany();
    await updateSettings({ 'ai.tutorDailyLimit': 1 });
    await collect(pro.user.id, req, f.client);
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: pro.user.id } });
    await expect(collect(pro.user.id, { questionId: pro.q.id, cardId: card.id, answer: 'c' }, f.client)).rejects.toMatchObject({ status: 429, code: 'daily_limit' });
    expect((await collect(pro.user.id, req, f.client)).res.cached).toBe(true);
    expect(f.stream).toHaveBeenCalledTimes(1);
  });

  it("oqim o'rtasida uzilsa — 502 ai_failed (provayder matnisiz), kesh ham, xarajat ham yozilmaydi; keyingi urinish ishlaydi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q, a } = await wrong();
    const bad = fakeStream(TEXT, { failAfter: 3 });
    const deltas: string[] = [];
    const err = await tutorExplainStream(user.id, { questionId: q.id, attemptId: a.id }, (t) => deltas.push(t), bad.client).then(
      () => null,
      (e: unknown) => e as { status: number; code: string; message: string; details?: unknown },
    );
    expect(deltas).toHaveLength(3);
    expect(err).toMatchObject({ status: 502, code: 'ai_failed' });
    expect(JSON.stringify({ m: err!.message, d: err!.details })).not.toContain('SIRLI');
    expect(await prisma.tutorCache.count()).toBe(0);
    expect(await prisma.aiUsage.count()).toBe(0);

    // oqim ochilmasdan xato (masalan, 401) — xuddi shunday
    const dead = { beta: { messages: { stream: vi.fn(() => { throw new Error('401 invalid x-api-key'); }) } } } as unknown as AiClient;
    await expect(collect(user.id, { questionId: q.id, attemptId: a.id }, dead)).rejects.toMatchObject({ status: 502, code: 'ai_failed' });
    expect(await prisma.tutorCache.count()).toBe(0);

    const ok = await collect(user.id, { questionId: q.id, attemptId: a.id }, fakeStream(TEXT).client);
    expect(ok.res).toEqual({ explanation: TEXT, similar: null, cached: false });
    expect(await prisma.tutorCache.count()).toBe(1);
  });

  it("rad etilgan yoki bo'sh javob — 502, keshlanmaydi; chegarada kesilgan matn beriladi, lekin keshlanmaydi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q, a } = await wrong();
    const req = { questionId: q.id, attemptId: a.id };
    await expect(collect(user.id, req, fakeStream('Kechirasiz', { stop: 'refusal' }).client)).rejects.toMatchObject({ status: 502, code: 'ai_failed' });
    await expect(collect(user.id, req, fakeStream('').client)).rejects.toMatchObject({ status: 502, code: 'ai_failed' });
    await expect(collect(user.id, req, fakeStream('  \n ').client)).rejects.toMatchObject({ status: 502 });
    expect(await prisma.tutorCache.count()).toBe(0);

    const cut = await collect(user.id, req, fakeStream(TEXT.slice(0, 60), { stop: 'max_tokens' }).client);
    expect(cut.res).toEqual({ explanation: TEXT.slice(0, 60).trim(), similar: null, cached: false });
    expect(await prisma.tutorCache.count()).toBe(0);
  });

  it("onDelta xato bersa ham (mijoz uzilgan) javob oxirigacha yoziladi va keshga tushadi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q, a } = await wrong();
    const res = await tutorExplainStream(user.id, { questionId: q.id, attemptId: a.id }, () => { throw new Error('write after end'); }, fakeStream(TEXT).client);
    expect(res.explanation).toBe(TEXT);
    expect(await prisma.tutorCache.count()).toBe(1);
  });
});

describe('POST /api/tutor/stream', () => {
  const post = (auth: Record<string, string>, payload: unknown) => app.inject({ method: 'POST', url: '/api/tutor/stream', headers: auth, payload: payload as never });

  it("tekshiruv xatolari oqimdan oldin, oddiy JSON: 402, 400, 404, 503", async () => {
    const free = await wrong(false);
    const r402 = await post(free.auth, { questionId: free.q.id, attemptId: free.a.id });
    expect(r402.statusCode).toBe(402);
    expect(r402.headers['content-type']).toMatch(/application\/json/);
    const pro = await wrong(true);
    expect((await post(pro.auth, { questionId: pro.q.id })).statusCode).toBe(400);
    expect((await post(pro.auth, { questionId: pro.q.id, attemptId: free.a.id })).statusCode).toBe(404);
    expect((await post(pro.auth, { questionId: pro.q.id, drillId: 'nope' })).statusCode).toBe(404);
    const r503 = await post(pro.auth, { questionId: pro.q.id, attemptId: pro.a.id });
    expect(r503.statusCode).toBe(503);
    expect(JSON.parse(r503.body).error).toBe('ai_unavailable');
    expect((await post({}, { questionId: pro.q.id, attemptId: pro.a.id })).statusCode).toBe(401);
  });

  it("keshdagi javob — SSE: bitta `done` (cached: true), Claude'siz va kalitsiz ham", async () => {
    const { auth, q, a } = await wrong();
    await prisma.tutorCache.create({ data: { questionId: q.id, answerKey: answerKey('single', 'b'), content: { explanation: TEXT, similar: null }, model: 'claude-sonnet-5-5' } });
    const r = await post(auth, { questionId: q.id, attemptId: a.id });
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toMatch(/text\/event-stream/);
    expect(r.headers['x-accel-buffering']).toBe('no');
    expect(sse(r.body)).toEqual([{ type: 'done', explanation: TEXT, similar: null, cached: true }]);
    expect(await prisma.aiUsage.count()).toBe(0);
  });
});
