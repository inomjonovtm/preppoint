import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { loadSettings, updateSettings } from '../../src/services/settings';
import { submitAttempt } from '../../src/services/attempts';
import { analysisTestHooks, attemptAnalysis } from '../../src/services/testAnalysis';
import { api, makeTest, makeUser, resetDb } from './helpers';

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
  analysisTestHooks.auto = false;
  analysisTestHooks.client = undefined;
});

const OUT = {
  summary: "Natijangiz 2/4: maqsadgacha hali yo'l bor.",
  strengths: ['Savol 1: to\'g\'ri'],
  weaknesses: [{ topic: 'Algebra', why: 'Tenglamada ishorani adashtirdingiz', action: 'Algebra mashqini qayta yeching' }],
  nextSteps: ['Xatolar daftaridagi 2 ta savolni takrorlang'],
};

/** Claude soxta mijozi: navbatdagi matnlarni qaytaradi. */
function fakeClient(texts: string[]) {
  const create = vi.fn(async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: texts.shift() ?? '' }], usage: { input_tokens: 2000, output_tokens: 600 }, model: 'claude-opus-5-5' }));
  return { client: { beta: { messages: { create } } } as never, create };
}

type T = Awaited<ReturnType<typeof makeTest>>;
async function solve(userId: string, test: T, answers: Record<string, unknown>) {
  const a = await prisma.attempt.create({ data: { userId, testId: test.id, kind: test.kind, deadlineAt: new Date(Date.now() + 3600_000), answers: answers as object } });
  await submitAttempt(a.id, userId);
  return a;
}
const qs = (t: T) => t.sections[0].questions.sort((a, b) => a.sort - b.sort);

async function mockAttempt(pro = true, kind: 'mock' | 'diagnostic' | 'practice' = 'mock') {
  const u = await makeUser({ pro });
  const t = await makeTest({ exam: 'sat', subject: 'math', kind, n: 4 });
  const [q1, q2, q3] = qs(t);
  // 1 — to'g'ri, 2 — xato, 3 — xato, 4 — bo'sh
  const a = await solve(u.user.id, t, { [q1.id]: 'a', [q2.id]: 'b', [q3.id]: 'c' });
  return { ...u, t, a };
}

describe('AI tahlil (POST /attempts/:id/analysis)', () => {
  it("yaratadi, xarajatni yozadi va keshlaydi: ikkinchi so'rov Claude'ni chaqirmaydi, natija sahifasida ko'rinadi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, auth, a } = await mockAttempt();
    const f = fakeClient([JSON.stringify(OUT)]);
    const r = await attemptAnalysis(a.id, user.id, f.client);
    expect(r).toMatchObject(OUT);
    expect(typeof r.generatedAt).toBe('string');
    expect(f.create).toHaveBeenCalledTimes(1);
    const sent = JSON.stringify((f.create.mock.calls[0] as unknown[])[0]);
    expect(sent).toMatch(/Savol 2/); // xato savol promptda
    expect(sent).toMatch(/left blank: 1/);
    expect(await prisma.aiUsage.count({ where: { userId: user.id, reviewId: `analysis:${a.id}` } })).toBe(1);

    // keshdan (API orqali) — model chaqirilmaydi
    const again = await api(app, 'POST', `/api/attempts/${a.id}/analysis`, auth);
    expect(again.status).toBe(200);
    expect(again.body).toEqual(r);
    expect(f.create).toHaveBeenCalledTimes(1);
    expect(await prisma.aiUsage.count({ where: { userId: user.id } })).toBe(1);

    // natija sahifasi keshdagi tahlilni darhol beradi
    const res = await api(app, 'GET', `/api/attempts/${a.id}`, auth);
    expect(res.body.analysis).toEqual(r);
  });

  it("Pro emas — 402; tahlil yo'q natijada analysis = null", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const free = await mockAttempt(false, 'practice');
    const r = await api(app, 'POST', `/api/attempts/${free.a.id}/analysis`, free.auth);
    expect(r.status).toBe(402);
    expect(r.body.error).toBe('pro_required');
    await expect(attemptAnalysis(free.a.id, free.user.id, fakeClient([]).client)).rejects.toMatchObject({ status: 402 });
    const pro = await mockAttempt(true);
    expect((await api(app, 'GET', `/api/attempts/${pro.a.id}`, pro.auth)).body.analysis).toBeNull();
    // begona urinish — 404
    expect((await api(app, 'POST', `/api/attempts/${free.a.id}/analysis`, pro.auth)).status).toBe(404);
  });

  it("AI o'chiq yoki kalitsiz — 503 ai_unavailable", async () => {
    const { auth, a } = await mockAttempt();
    const r = await api(app, 'POST', `/api/attempts/${a.id}/analysis`, auth);
    expect(r.status).toBe(503);
    expect(r.body.error).toBe('ai_unavailable');
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.enabled': false });
    const r2 = await api(app, 'POST', `/api/attempts/${a.id}/analysis`, auth);
    expect(r2.status).toBe(503);
    expect(r2.body.details).toMatchObject({ reason: 'off' });
  });

  it('tekin daraja testi (qulf natija) — 402, Claude chaqirilmaydi', async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, a } = await mockAttempt(false, 'diagnostic');
    const f = fakeClient([JSON.stringify(OUT)]);
    await expect(attemptAnalysis(a.id, user.id, f.client)).rejects.toMatchObject({ status: 402, code: 'pro_required', details: { reason: 'placement_result' } });
    expect(f.create).not.toHaveBeenCalled();
  });

  it('Pro yakunlaganda — fonda yaratiladi (yakunlash kutmaydi)', async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const f = fakeClient([JSON.stringify(OUT)]);
    analysisTestHooks.auto = true;
    analysisTestHooks.client = f.client;
    const { a } = await mockAttempt();
    await analysisTestHooks.last;
    const row = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id }, select: { aiAnalysis: true } });
    expect(row.aiAnalysis).toMatchObject(OUT);
    expect(f.create).toHaveBeenCalledTimes(1);
  });

  it("fon xatosi yakunlashni buzmaydi (AI javob bermasa ham natija qaytadi)", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const create = vi.fn(async () => {
      throw new Error('network');
    });
    analysisTestHooks.auto = true;
    analysisTestHooks.client = { beta: { messages: { create } } } as never;
    const { a } = await mockAttempt();
    await analysisTestHooks.last;
    const row = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id }, select: { status: true, aiAnalysis: true } });
    expect(row.status).toBe('submitted');
    expect(row.aiAnalysis).toBeNull();
  });
});
