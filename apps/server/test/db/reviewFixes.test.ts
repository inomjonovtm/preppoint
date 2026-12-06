import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { closeExpiredAttempts, computeResult, loadTest, onAttemptSubmitted } from '../../src/services/attempts';
import { api, makeTest, makeUser, resetDb, subjectId } from './helpers';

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

async function started(n = 3) {
  const u = await makeUser({ pro: true });
  const test = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic', n });
  const r = await api(app, 'POST', `/api/tests/${test.id}/start`, u.auth, {});
  return { ...u, test, attempt: r.body };
}

describe('yakuniy tekshiruv topilmalari', () => {
  it('tashlab ketilgan (abandoned) urinishni yakunlash — 410, 500 emas', async () => {
    const { auth, attempt } = await started();
    await prisma.attempt.update({ where: { id: attempt.id }, data: { deadlineAt: new Date(Date.now() - 120_000) } });
    await closeExpiredAttempts();
    const r = await api(app, 'POST', `/api/attempts/${attempt.id}/submit`, auth, {});
    expect(r.status).toBe(410);
    expect(r.body.error).toBe('abandoned');
  });

  it("parallel saqlashlarda javoblar yo'qolmaydi (atomik birlashtirish)", async () => {
    const { auth, attempt } = await started(10);
    const qs = attempt.sections[0].questions as { id: string }[];
    const rs = await Promise.all(qs.map((q) => api(app, 'PUT', `/api/attempts/${attempt.id}/answers`, auth, { answers: { [q.id]: 'a' } })));
    expect(rs.every((r) => r.status === 200)).toBe(true);
    const a = await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(Object.keys(a.answers as object)).toHaveLength(10);
  });

  it("ishchi bitta urinishda xato bo'lsa ham qolganlarini yopadi", async () => {
    const bad = await started();
    const good = await started();
    for (const s of [bad, good]) {
      const q = s.attempt.sections[0].questions[0].id;
      await api(app, 'PUT', `/api/attempts/${s.attempt.id}/answers`, s.auth, { answers: { [q]: 'a' } });
    }
    await prisma.attempt.update({ where: { id: bad.attempt.id }, data: { deadlineAt: new Date(Date.now() - 300_000) } });
    await prisma.attempt.update({ where: { id: good.attempt.id }, data: { deadlineAt: new Date(Date.now() - 120_000) } });
    onAttemptSubmitted(async (a) => {
      if (a.id === bad.attempt.id) throw new Error('hook failed');
    });
    const r = await closeExpiredAttempts();
    expect(r.submitted).toBeGreaterThanOrEqual(1);
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: good.attempt.id } })).status).toBe('submitted');
  });

  it("reja elementi boshqa testga tegishli bo'lsa — urinishga bog'lanmaydi", async () => {
    const u = await makeUser({ pro: true });
    const t1 = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const t2 = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    const goal = await prisma.goal.create({ data: { userId: u.user.id, examCode: 'sat', subjectSlug: null, target: 1400, examDate: '2027-03-01', minutesPerDay: 30, studyDays: [1, 2, 3, 4, 5], reminderAt: '19:00' } });
    const item = await prisma.planItem.create({ data: { goalId: goal.id, date: '2026-12-06', kind: 'practice', minutes: 15, testId: t1.id } });
    const r = await api(app, 'POST', `/api/tests/${t2.id}/start`, u.auth, { planItemId: item.id });
    expect(r.status).toBe(200);
    const a = await prisma.attempt.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(a.planItemId).toBeNull();
  });

  it('IELTS Writing: Task 2 ikki baravar og\'ir (T1 5.0, T2 7.0 → 6.5)', async () => {
    const sid = await subjectId('ielts', 'reading');
    const created = await prisma.test.create({
      data: {
        subjectId: sid,
        kind: 'mock',
        title: 'W',
        minutes: 60,
        status: 'published',
        sections: {
          create: [
            { title: 'Writing Task 1', sort: 0, scoreKey: 'writing', questions: { create: [{ type: 'writing', prompt: 'T1', options: { task: 1 } }] } },
            { title: 'Writing Task 2', sort: 1, scoreKey: 'writing', questions: { create: [{ type: 'writing', prompt: 'T2', options: { task: 2 } }] } },
          ],
        },
      },
      include: { sections: { include: { questions: true } } },
    });
    const [q1, q2] = created.sections.sort((a, b) => a.sort - b.sort).map((s) => s.questions[0].id);
    const t = (await loadTest(created.id))!;
    const r = computeResult(t, {}, { [q1]: 5, [q2]: 7 });
    expect(r.score.sections.find((s) => s.key === 'writing')?.value).toBe(6.5);
  });
});
