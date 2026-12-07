import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { canStartTest } from '../../src/services/access';
import { loadSettings } from '../../src/services/settings';
import { api, makeTest, makeUser, resetDb, softPaywall } from './helpers';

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
  examDate: addDaysStr(today(), 40),
  minutesPerDay: 40,
  studyDays: [1, 2, 3, 4, 5, 6, 7],
  reminderAt: '19:00',
  baseline: { type: 'unknown' },
  ...over,
});

describe('POST /api/goals', () => {
  it("imtihon sanasi bugun yoki o'tgan — 400; 400 kundan uzoq — 400", async () => {
    const { auth } = await makeUser();
    expect((await api(app, 'POST', '/api/goals', auth, goalBody({ examDate: today() }))).status).toBe(400);
    expect((await api(app, 'POST', '/api/goals', auth, goalBody({ examDate: addDaysStr(today(), -3) }))).status).toBe(400);
    expect((await api(app, 'POST', '/api/goals', auth, goalBody({ examDate: addDaysStr(today(), 401) }))).status).toBe(400);
  });

  it("ertangi imtihon — 200, shoshilinch reja; foydalanuvchi ro'yxatdan o'tgan deb belgilanadi", async () => {
    const { user, auth } = await makeUser({ pro: true }); // reja — faqat Pro
    await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    const r = await api(app, 'POST', '/api/goals', auth, goalBody({ examDate: addDaysStr(today(), 1) }));
    expect(r.status).toBe(200);
    expect(r.body.goals).toHaveLength(1);
    const items = await prisma.planItem.findMany({ where: { goalId: r.body.goals[0].id } });
    // shoshilinch reja: daraja testi va (har o'qish kunidagi) lug'at
    expect(items.map((i) => i.kind).sort()).toEqual(['diagnostic', 'vocab']);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).onboardedAt).toBeInstanceOf(Date);
  });

  it("SAT va IELTS — 2 ta maqsad (Pro: ikkinchi yo'nalish); Milliy — 400; noto'g'ri maqsad ball — 400", async () => {
    const { auth } = await makeUser({ pro: true });
    expect((await api(app, 'POST', '/api/goals', auth, goalBody())).status).toBe(200);
    const r = await api(app, 'POST', '/api/goals', auth, goalBody({ examCode: 'ielts', variant: 'academic', target: 7 }));
    expect(r.status).toBe(200);
    expect(r.body.goals.map((g: { examCode: string }) => g.examCode)).toEqual(['ielts']);
    expect(await prisma.goal.count({ where: { active: true } })).toBe(2);
    expect((await api(app, 'POST', '/api/goals', auth, goalBody({ examCode: 'milliy', subjectSlugs: ['matematika'], target: 70 }))).status).toBe(400);
    expect((await api(app, 'POST', '/api/goals', auth, goalBody({ examCode: 'ielts', variant: 'academic', target: 9.3 }))).status).toBe(400);
    expect((await api(app, 'POST', '/api/goals', auth, goalBody({ studyDays: [] }))).status).toBe(400);
  });
});

describe('GET /api/plan — tekin va Pro', () => {
  async function setup(pro: boolean) {
    const u = await makeUser({ pro });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const r = await api(app, 'POST', '/api/goals', u.auth, goalBody());
    return { ...u, goalId: r.body.goals[0].id as string };
  }

  it("tekin: shaxsiy reja to'liq qulf (2026-12-06 dan Pro) — elementlar yo'q, maqsad xulosasi bor", async () => {
    const { auth, goalId } = await setup(false);
    const r = await api(app, 'GET', `/api/plan?goalId=${goalId}`, auth);
    expect(r.status).toBe(200);
    expect(r.body.locked).toBe(true);
    expect(r.body.lockedFrom).toBe(today());
    expect(r.body.items).toEqual([]);
    expect(r.body.goal.id).toBe(goalId);
  });

  it('Pro: qulf yo\'q', async () => {
    const { auth, goalId } = await setup(true);
    const r = await api(app, 'GET', `/api/plan?goalId=${goalId}`, auth);
    expect(r.body.locked).toBe(false);
    expect(r.body.lockedFrom).toBeNull();
    expect(r.body.items.every((i: { locked: boolean }) => !i.locked)).toBe(true);
  });

  it("boshqa foydalanuvchining rejasi ko'rinmaydi", async () => {
    const { goalId } = await setup(false);
    const other = await makeUser();
    expect((await api(app, 'GET', `/api/plan?goalId=${goalId}`, other.auth)).status).toBe(404);
  });

  it('maqsad sanasi o\'zgarsa reja qayta tuziladi', async () => {
    const { auth, goalId } = await setup(true);
    const newDate = addDaysStr(today(), 12);
    expect((await api(app, 'PATCH', `/api/goals/${goalId}`, auth, { examDate: newDate })).status).toBe(200);
    const items = await prisma.planItem.findMany({ where: { goalId } });
    expect(items.every((i) => i.date < newDate)).toBe(true);
  });
});

describe('canStartTest — tekin mock chegarasi (yumshoq rejim)', () => {
  beforeEach(() => softPaywall());
  it("standart: mock — faqat Pro (free.mocksPerMonth = 0)", async () => {
    const { user } = await makeUser();
    const mock = await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
    expect(await canStartTest(user, mock, null)).toEqual({ ok: false, reason: 'mock_limit' });
    const pro = await makeUser({ pro: true });
    expect(await canStartTest(pro.user, mock, null)).toEqual({ ok: true });
  });

  it("free.mocksPerMonth = 1: daraja testi doim ochiq; shu oyda 1-mock ok, 2-mock — mock_limit; keyingi oy — ok; Pro test — pro_required", async () => {
    await prisma.setting.create({ data: { key: 'free.mocksPerMonth', value: 1 } });
    await loadSettings(true);
    const { user } = await makeUser();
    const diag = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    const mock = await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
    const proTest = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', pro: true });
    const now = new Date('2026-12-10T10:00:00Z');
    expect(await canStartTest(user, diag, null, now)).toEqual({ ok: true });
    expect(await canStartTest(user, mock, null, now)).toEqual({ ok: true });
    await prisma.attempt.create({ data: { userId: user.id, testId: mock.id, kind: 'mock', startedAt: now, deadlineAt: now } });
    expect(await canStartTest(user, mock, null, now)).toEqual({ ok: false, reason: 'mock_limit' });
    expect(await canStartTest(user, mock, null, new Date('2027-01-02T10:00:00Z'))).toEqual({ ok: true });
    expect(await canStartTest(user, proTest, null, now)).toEqual({ ok: false, reason: 'pro_required' });
  });
});
