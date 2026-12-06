import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { api, makeTest, makeUser, resetDb } from './helpers';
import { closeExpiredAttempts } from '../../src/services/attempts';
import { loadSettings } from '../../src/services/settings';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
});

const satTable = [
  { raw: 0, scaled: 200 },
  { raw: 2, scaled: 600 },
  { raw: 3, scaled: 800 },
];

async function started(pro = false, kind: 'diagnostic' | 'practice' = 'diagnostic') {
  const u = await makeUser({ pro });
  const test = await makeTest({ exam: 'sat', subject: 'math', kind, n: 3, scoreKey: 'math', scoreTable: satTable });
  const r = await api(app, 'POST', `/api/tests/${test.id}/start`, u.auth, {});
  expect(r.status).toBe(200);
  return { ...u, test, attempt: r.body };
}

describe('test yechish', () => {
  it("boshlanganda javob va izoh klientga yuborilmaydi", async () => {
    const { attempt } = await started();
    const raw = JSON.stringify(attempt);
    expect(raw).not.toMatch(/"correct"|"explanation"|Izoh 1/);
    expect(attempt.sections[0].questions).toHaveLength(3);
    expect(attempt.status).toBe('in_progress');
  });

  it('qayta boshlansa — o\'sha urinish, saqlangan javoblar bilan', async () => {
    const { auth, test, attempt } = await started();
    const q = attempt.sections[0].questions;
    expect((await api(app, 'PUT', `/api/attempts/${attempt.id}/answers`, auth, { answers: { [q[0].id]: 'a' } })).status).toBe(200);
    const again = await api(app, 'POST', `/api/tests/${test.id}/start`, auth, {});
    expect(again.body.id).toBe(attempt.id);
    expect(again.body.answers[q[0].id]).toBe('a');
  });

  it('ball SAT jadvali bo\'yicha: 2 ta to\'g\'ri → Math 600', async () => {
    const { auth, attempt } = await started(true);
    const q = attempt.sections[0].questions;
    await api(app, 'PUT', `/api/attempts/${attempt.id}/answers`, auth, { answers: { [q[0].id]: 'a', [q[1].id]: 'a', [q[2].id]: 'b' } });
    const r = await api(app, 'POST', `/api/attempts/${attempt.id}/submit`, auth, {});
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('submitted');
    expect(r.body.score.sections[0]).toMatchObject({ key: 'math', value: 600 });
    expect(r.body.correctCount).toBe(2);
    expect(r.body.topics[0]).toMatchObject({ correct: 2, total: 3 });
  });

  it("tekin: natijada to'g'ri javob va izoh yo'q; Pro: bor", async () => {
    const free = await started(false);
    const rf = await api(app, 'POST', `/api/attempts/${free.attempt.id}/submit`, free.auth, {});
    expect(rf.body.proLocked).toBe(true);
    expect(rf.body.questions.every((q: Record<string, unknown>) => !('right' in q) && !('explanation' in q))).toBe(true);
    const pro = await started(true);
    const rp = await api(app, 'POST', `/api/attempts/${pro.attempt.id}/submit`, pro.auth, {});
    expect(rp.body.proLocked).toBe(false);
    expect(rp.body.questions[0]).toMatchObject({ right: 'a', explanation: 'Izoh 1' });
  });

  it('ikki marta parallel yakunlash — natija bitta', async () => {
    const { auth, attempt } = await started(true);
    const [a, b] = await Promise.all([api(app, 'POST', `/api/attempts/${attempt.id}/submit`, auth, {}), api(app, 'POST', `/api/attempts/${attempt.id}/submit`, auth, {})]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.body.submittedAt).toBe(b.body.submittedAt);
    expect(a.body.score).toEqual(b.body.score);
  });

  it("vaqt tugagan urinish ochilganda saqlangan javoblar bilan avtomatik yakunlanadi; javob saqlash — 409", async () => {
    const { auth, attempt } = await started(true);
    const q = attempt.sections[0].questions;
    await api(app, 'PUT', `/api/attempts/${attempt.id}/answers`, auth, { answers: { [q[0].id]: 'a' } });
    await prisma.attempt.update({ where: { id: attempt.id }, data: { deadlineAt: new Date(Date.now() - 120_000) } });
    const put = await api(app, 'PUT', `/api/attempts/${attempt.id}/answers`, auth, { answers: { [q[1].id]: 'a' } });
    expect(put.status).toBe(409);
    expect(put.body.error).toBe('finished');
    const g = await api(app, 'GET', `/api/attempts/${attempt.id}`, auth);
    expect(g.body.status).toBe('submitted');
    expect(g.body.correctCount).toBe(1);
  });

  it("boshqa foydalanuvchining urinishi — 404", async () => {
    const { attempt } = await started();
    const other = await makeUser();
    expect((await api(app, 'GET', `/api/attempts/${attempt.id}`, other.auth)).status).toBe(404);
  });

  it("reja elementidan boshlangan test yakunlansa element «bajarildi»", async () => {
    const u = await makeUser({ pro: true });
    await makeTest({ exam: 'milliy', subject: 'matematika', kind: 'diagnostic' });
    const g = await api(app, 'POST', '/api/goals', u.auth, { examCode: 'milliy', subjectSlugs: ['matematika'], target: 70, examDate: addDaysStr(tashkentToday(), 30), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: { type: 'unknown' } });
    const item = await prisma.planItem.findFirstOrThrow({ where: { goalId: g.body.goals[0].id, kind: 'diagnostic' } });
    const s = await api(app, 'POST', `/api/tests/${item.testId}/start`, u.auth, { planItemId: item.id });
    await api(app, 'POST', `/api/attempts/${s.body.id}/submit`, u.auth, {});
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('done');
  });

  it("tekin foydalanuvchi Pro testni boshlay olmaydi — 402 pro_required", async () => {
    const u = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', pro: true });
    const r = await api(app, 'POST', `/api/tests/${t.id}/start`, u.auth, {});
    expect(r.status).toBe(402);
    expect(r.body.error).toBe('pro_required');
  });

  it("javobsiz tashlab ketilgan urinish 0 ball bilan yakunlanmaydi — «abandoned», qayta boshlash yangi urinish beradi", async () => {
    const { auth, test, attempt } = await started(true);
    await prisma.attempt.update({ where: { id: attempt.id }, data: { deadlineAt: new Date(Date.now() - 120_000) } });
    const again = await api(app, 'POST', `/api/tests/${test.id}/start`, auth, {});
    expect(again.status).toBe(200);
    expect(again.body.id).not.toBe(attempt.id);
    const old = await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(old.status).toBe('abandoned');
    expect(old.result).toBeNull();
    const g = await api(app, 'GET', `/api/attempts/${attempt.id}`, auth);
    expect(g.status).toBe(410);
    expect(g.body.error).toBe('abandoned');
  });

  it("vaqti o'tgan urinishlarni ishchi yopadi: javobsiz — abandoned, javobli — submitted, muddati o'tmagan — tegilmaydi", async () => {
    const a = await started(true);
    const b = await started(true);
    const c = await started(true);
    const q = b.attempt.sections[0].questions;
    await api(app, 'PUT', `/api/attempts/${b.attempt.id}/answers`, b.auth, { answers: { [q[0].id]: 'a' } });
    await prisma.attempt.updateMany({ where: { id: { in: [a.attempt.id, b.attempt.id] } }, data: { deadlineAt: new Date(Date.now() - 120_000) } });
    const r = await closeExpiredAttempts();
    expect(r).toEqual({ abandoned: 1, submitted: 1 });
    const st = async (id: string) => (await prisma.attempt.findUniqueOrThrow({ where: { id } })).status;
    expect(await st(a.attempt.id)).toBe('abandoned');
    expect(await st(b.attempt.id)).toBe('submitted');
    expect(await st(c.attempt.id)).toBe('in_progress');
  });

  it("javobsiz tashlab ketilgan mock tekin oylik limitni yemaydi", async () => {
    // 2026-12-06 dan standart 0 (mock — Pro); admin tekin mock bersa limit shunday ishlaydi
    await prisma.setting.create({ data: { key: 'free.mocksPerMonth', value: 1 } });
    await loadSettings(true);
    const u = await makeUser();
    const mock = await makeTest({ exam: 'sat', subject: 'math', kind: 'mock', n: 2 });
    const first = await api(app, 'POST', `/api/tests/${mock.id}/start`, u.auth, {});
    expect(first.status).toBe(200);
    await prisma.attempt.update({ where: { id: first.body.id }, data: { deadlineAt: new Date(Date.now() - 120_000) } });
    await closeExpiredAttempts();
    const second = await api(app, 'POST', `/api/tests/${mock.id}/start`, u.auth, {});
    expect(second.status).toBe(200);
    await prisma.setting.deleteMany({ where: { key: 'free.mocksPerMonth' } });
    await loadSettings(true);
  });
});
