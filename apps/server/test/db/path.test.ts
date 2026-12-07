import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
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
async function setup(examCode: 'ielts' | 'sat' = 'ielts') {
  const t = await makeTest({ exam: examCode, subject: examCode === 'ielts' ? 'listening' : 'math', kind: 'practice' });
  const u = await makeUser({ pro: true });
  const g = await prisma.goal.create({
    data: { userId: u.user.id, examCode, variant: examCode === 'ielts' ? 'academic' : null, target: examCode === 'ielts' ? 7 : 1400, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '08:00', baseline: {}, proSince: addDaysStr(today, -10) },
  });
  // o'tgan kunlar: kecha hammasi bajarilgan, 2 kun oldin qisman, 3 kun oldin o'tkazilgan
  const add = (date: string, kind: string, status: string, minutes = 15, testId: string | null = null) => prisma.planItem.create({ data: { goalId: g.id, date, kind, status, minutes, testId, topicId: kind === 'practice' ? t.topicId : null } });
  await add(addDaysStr(today, -1), 'vocab', 'done', 10);
  await add(addDaysStr(today, -1), 'practice', 'done', 15, t.id);
  await add(addDaysStr(today, -2), 'vocab', 'done', 10);
  await add(addDaysStr(today, -2), 'practice', 'missed', 15, t.id);
  await add(addDaysStr(today, -3), 'practice', 'missed', 15, t.id);
  await add(today, 'vocab', 'done', 10);
  await add(today, 'practice', 'todo', 15, t.id);
  await add(addDaysStr(today, 3), 'mock', 'todo', 120);
  await add(addDaysStr(today, 9), 'practice', 'todo', 15, t.id);
  return { ...u, goal: g, t };
}

describe('/path — Reja yo\'li', () => {
  it("holatlar: done / partial / missed / today / mock / locked; foiz; bosqich", async () => {
    const { auth, goal } = await setup();
    const r = await api(app, 'GET', `/api/path?goalId=${goal.id}`, auth);
    expect(r.status).toBe(200);
    const st = Object.fromEntries(r.body.days.map((d: { date: string; state: string }) => [d.date, d.state]));
    expect(st[addDaysStr(today, -1)]).toBe('done');
    expect(st[addDaysStr(today, -2)]).toBe('partial');
    expect(st[addDaysStr(today, -3)]).toBe('missed');
    expect(st[today]).toBe('today');
    expect(st[addDaysStr(today, 3)]).toBe('mock');
    expect(st[addDaysStr(today, 9)]).toBe('locked');
    expect(r.body.days.find((d: { date: string }) => d.date === today).pct).toBe(40);
    expect(r.body.stages.map((s: { name: string }) => s.name)).toEqual(['Asos', 'Kuchaytirish', 'Qiyin bosqich', 'Imtihon']);
    expect(r.body.stage).toBe('Asos');
    expect(r.body.progressPct).toBe(14);
    expect(r.body.next).toMatchObject({ kind: 'mock', date: addDaysStr(today, 3) });
  });
});

describe('/day — kunlik topshiriq', () => {
  it("bo'limlar tartibi va foizlar", async () => {
    const { auth, goal } = await setup();
    const r = await api(app, 'GET', `/api/day?goalId=${goal.id}&date=${today}`, auth);
    expect(r.status).toBe(200);
    expect(r.body.parts.map((p: { section: string }) => p.section)).toEqual(['vocab', 'listening']);
    expect(r.body.parts.map((p: { pct: number }) => p.pct)).toEqual([100, 0]);
    expect(r.body.pct).toBe(40);
    expect(r.body.parts[1].items[0]).toMatchObject({ kind: 'practice', section: 'listening' });
  });

  it("noto'g'ri sana — 400", async () => {
    const { auth, goal } = await setup();
    expect((await api(app, 'GET', `/api/day?goalId=${goal.id}&date=xato`, auth)).status).toBe(400);
  });
});

describe("/skills — ko'nikmalar", () => {
  it("IELTS — 5 ustun (Lug'at oxirida), SAT — 3", async () => {
    const a = await setup('ielts');
    const r = await api(app, 'GET', `/api/skills?goalId=${a.goal.id}`, a.auth);
    expect(r.status).toBe(200);
    expect(r.body.skills.map((s: { key: string }) => s.key)).toEqual(['listening', 'reading', 'writing', 'speaking', 'vocab']);
    expect(r.body.skills[0].nodes.length).toBeGreaterThan(0);
    expect(Array.isArray(r.body.changes)).toBe(true);
    const b = await setup('sat');
    const s = await api(app, 'GET', `/api/skills?goalId=${b.goal.id}`, b.auth);
    expect(s.body.skills.map((x: { key: string }) => x.key)).toEqual(['math', 'rw', 'vocab']);
  });

  it("boshqa imtihon Pro'si bilan — 402", async () => {
    const { user, auth } = await makeUser();
    await prisma.examPass.create({ data: { userId: user.id, examCode: 'sat', until: new Date(Date.now() + 30 * 86400_000) } });
    const g = await prisma.goal.create({ data: { userId: user.id, examCode: 'ielts', variant: 'academic', target: 7, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5], reminderAt: '08:00', baseline: {} } });
    for (const u of [`/api/path?goalId=${g.id}`, `/api/day?goalId=${g.id}&date=${today}`, `/api/skills?goalId=${g.id}`]) expect((await api(app, 'GET', u, auth)).status).toBe(402);
  });
});
