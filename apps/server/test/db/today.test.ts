import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { nightlyGoal } from '../../src/services/coachPlan';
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
  await redis().flushall();
  const { loadSettings } = await import('../../src/services/settings');
  await loadSettings(true);
});

const today = tashkentToday();
const body = (examCode: string, over: Record<string, unknown> = {}) => ({ examCode, target: examCode === 'sat' ? 1400 : examCode === 'ielts' ? 7 : 60, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: { type: 'beginner' }, ...(examCode === 'ielts' ? { variant: 'academic' } : {}), ...over });

async function satPro() {
  await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
  await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
  const u = await makeUser();
  const until = new Date(Date.now() + 30 * 86400_000);
  await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'sat', until } });
  const goalId = (await api(app, 'POST', '/api/goals', u.auth, body('sat'))).body.goals[0].id as string;
  return { ...u, goalId };
}

describe('/today — murabbiy, sur\'at va sabablar', () => {
  it("Pro maqsad: vazifalarda sabab, murabbiy matni va sur'at bor (kechki yozuvdan)", async () => {
    const { auth, goalId } = await satPro();
    await nightlyGoal(goalId, today);
    const r = await api(app, 'GET', '/api/today', auth);
    const g = r.body.goals[0];
    expect(g.locked).toBe(false);
    expect(g.items.length).toBeGreaterThan(0);
    expect(g.items.every((i: { reason: unknown }) => i.reason !== undefined)).toBe(true);
    expect(g.items.some((i: { reason: { code: string } | null }) => i.reason?.code)).toBe(true);
    expect(g.coach.text.length).toBeGreaterThan(5);
    expect(g.pace).toMatchObject({ donePct: 100, status: expect.any(String), missedStreak: 0 });
  });

  it("kechki yozuv hali yo'q — jonli hisob va shablon matn", async () => {
    const { auth } = await satPro();
    const g = (await api(app, 'GET', '/api/today', auth)).body.goals[0];
    expect(g.coach.text.length).toBeGreaterThan(5);
    expect(g.pace.donePct).toBe(100);
  });

  it("ikki maqsad, biri tekin (IELTS) — u locked, coach va pace null", async () => {
    const { auth, user } = await satPro();
    // ikkinchi yo'nalish tekin foydalanuvchiga yopiq (direction_pro) — maqsad bazaga bevosita
    await prisma.goal.create({ data: { userId: user.id, examCode: 'ielts', variant: 'academic', target: 7, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: {} } });
    const goals = (await api(app, 'GET', '/api/today', auth)).body.goals as { goal: { examCode: string }; locked: boolean; coach: unknown; pace: unknown }[];
    const ielts = goals.find((g) => g.goal.examCode === 'ielts')!;
    expect(ielts).toMatchObject({ locked: true, coach: null, pace: null });
    expect(goals.find((g) => g.goal.examCode === 'sat')!.locked).toBe(false);
  });
});

describe('/goals/:id/progress', () => {
  it("mavzular foizi, hafta kalendari (7 kun), o'zgarishlar; bahosiz Writing — pct null", async () => {
    const { auth, goalId } = await satPro();
    await nightlyGoal(goalId, today);
    const r = await api(app, 'GET', `/api/goals/${goalId}/progress`, auth);
    expect(r.status).toBe(200);
    expect(r.body.topics.length).toBe(9);
    expect(r.body.topics.every((t: { pct: number | null }) => t.pct === null || (t.pct >= 0 && t.pct <= 100))).toBe(true);
    expect(r.body.week).toHaveLength(7);
    expect(Array.isArray(r.body.changes)).toBe(true);
  });

  it('IELTS: Writing mavzulari bahosiz — pct null', async () => {
    await makeTest({ exam: 'ielts', subject: 'reading', kind: 'practice' });
    const u = await makeUser({ pro: true });
    const goalId = (await api(app, 'POST', '/api/goals', u.auth, body('ielts'))).body.goals[0].id;
    const r = await api(app, 'GET', `/api/goals/${goalId}/progress`, u.auth);
    const writing = r.body.topics.filter((t: { title: string }) => t.title.startsWith('Task'));
    expect(writing.length).toBeGreaterThan(0);
    expect(writing.every((t: { pct: number | null }) => t.pct === null)).toBe(true);
  });

  it('tekin — 402; boshqaning maqsadi — 404', async () => {
    const { goalId } = await satPro();
    const free = await makeUser();
    expect((await api(app, 'GET', `/api/goals/${goalId}/progress`, free.auth)).status).toBe(402);
    const other = await makeUser({ pro: true });
    expect((await api(app, 'GET', `/api/goals/${goalId}/progress`, other.auth)).status).toBe(404);
  });
});
