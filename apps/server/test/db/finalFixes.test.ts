/** Yakuniy kod sharhi topilmalari (2026-12-07) — har biri tuzatishdan oldin yiqilgan. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { signAdminToken } from '../../src/auth/jwt';
import { goalStreak, controlTick, type ControlMessage } from '../../src/services/control';
import { ensureProStart, regeneratePlan } from '../../src/services/plans';
import { nightlyGoal, nightlyTick } from '../../src/services/coachPlan';
import { dueReminders } from '../../src/services/reminders';
import { loadSettings, settings } from '../../src/services/settings';
import { startAttempt } from '../../src/services/attempts';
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
  await prisma.$executeRawUnsafe('TRUNCATE learning_centers, admin_users, audit_log CASCADE');
  await loadSettings(true);
});

const today = tashkentToday();
const ALL = [1, 2, 3, 4, 5, 6, 7];
const goalData = (userId: string, over: Record<string, unknown> = {}) => ({ userId, examCode: 'sat', target: 1400, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: ALL, reminderAt: '19:00', baseline: {}, ...over });

/** `missed` kun o'tkazgan (undan oldin bajarilgan) Pro maqsad. */
async function lazyGoal(missed: number, over: Record<string, unknown> = {}) {
  const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
  const { user } = await makeUser({ pro: true });
  await prisma.user.update({ where: { id: user.id }, data: { botStarted: true } });
  const goal = await prisma.goal.create({ data: goalData(user.id, { proSince: addDaysStr(today, -10), ...over }) });
  await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -(missed + 1)), kind: 'practice', testId: t.id, minutes: 15, status: 'done' } });
  for (let k = 1; k <= missed; k++) await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -k), kind: 'practice', testId: t.id, minutes: 15, status: 'missed' } });
  return { user, goal, t };
}

describe('#1 boshqa imtihon Pro\'si bilan darajalar ochilmaydi', () => {
  it("SAT Pro + tekin IELTS maqsad: IELTS progress — 402 pro_required", async () => {
    const { user, auth } = await makeUser();
    await prisma.examPass.create({ data: { userId: user.id, examCode: 'sat', until: new Date(Date.now() + 30 * 86400_000) } });
    const ielts = await prisma.goal.create({ data: { ...goalData(user.id), examCode: 'ielts', variant: 'academic', target: 7 } });
    const r = await api(app, 'GET', `/api/goals/${ielts.id}/progress`, auth);
    expect(r.status).toBe(402);
    expect(r.body.error).toBe('pro_required');
  });
});

describe('#2 bugun dars qilgan — zanjir 0', () => {
  it('kechki yozuvda 2 bo\'lsa ham, bugun vazifa bajarilgan — goalStreak 0 va nazorat xabari yo\'q', async () => {
    const { goal, t } = await lazyGoal(2);
    await nightlyGoal(goal.id, today);
    await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', testId: t.id, minutes: 15, status: 'done' } });
    const g = await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } });
    expect(await goalStreak(g, today)).toBe(0);
    const sent: ControlMessage[] = [];
    await controlTick(new Date(`${today}T14:01:00Z`), async (m) => void sent.push(m));
    expect(sent).toHaveLength(0);
  });

  it("/today sur'ati ham bugungi bajarilgan vazifani hisobga oladi", async () => {
    const { user, goal, t } = await lazyGoal(2);
    await nightlyGoal(goal.id, today);
    await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', testId: t.id, minutes: 15, status: 'done' } });
    const auth = { authorization: `Bearer ${(await import('../../src/auth/jwt')).signUserToken(user.id, user.telegramId)}` };
    const g = (await api(app, 'GET', '/api/today', auth)).body.goals[0];
    expect(g.pace.missedStreak).toBe(0);
  });
});

describe('#3 Pro qayta ochilganda eski vazifalar to\'planmaydi', () => {
  it("Pro uzilishidan qolgan o'tgan «todo» lar — missed, nusxasiz", async () => {
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const { user } = await makeUser({ pro: true });
    const goal = await prisma.goal.create({ data: goalData(user.id) });
    for (const k of [20, 15, 10, 5]) await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -k), kind: 'practice', testId: t.id, minutes: 15 } });
    await ensureProStart(goal.id, today);
    expect(await prisma.planItem.count({ where: { goalId: goal.id, date: { lt: today }, status: 'todo' } })).toBe(0);
    expect(await prisma.planItem.count({ where: { goalId: goal.id, source: 'carried' } })).toBe(0);
  });
});

describe('#4 kechki ish: faqat Pro maqsadlar, bitta tick ichida hammasi', () => {
  it("tekin maqsad tanlanmaydi (yozuv ham yo'q); 60 ta Pro maqsad bitta tick'da", async () => {
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const free = await makeUser();
    await prisma.goal.create({ data: goalData(free.user.id) });
    const { user } = await makeUser({ pro: true });
    for (let i = 0; i < 60; i++) await prisma.goal.create({ data: goalData(user.id, { proSince: today }) });
    const n = await nightlyTick(new Date(`${today}T19:40:00Z`.replace(today, addDaysStr(today, -1))));
    expect(n).toBe(60);
    expect(await prisma.goalDay.count({ where: { goal: { userId: free.user.id } } })).toBe(0);
  }, 120_000);

  it("yiqilgan maqsad keyingi tick'da qayta tanlanmaydi (xato belgisi)", async () => {
    const { user } = await makeUser({ pro: true });
    const bad = await prisma.goal.create({ data: goalData(user.id, { proSince: today, studyDays: [] }) });
    await prisma.$executeRawUnsafe(`UPDATE goals SET exam_date = 'xato' WHERE id = '${bad.id}'`);
    const at = new Date(`${addDaysStr(today, -1)}T19:40:00Z`);
    await nightlyTick(at);
    await nightlyTick(new Date(at.getTime() + 300_000));
    const rows = await prisma.goalDay.findMany({ where: { goalId: bad.id } });
    expect(rows.map((r) => r.status)).toEqual(['error']);
  });
});

describe('#5 markaz hisoboti har tick qayta hisoblanmaydi', () => {
  it("07:xx — markaz bir marta tekshiriladi (orqada qolgan yo'q bo'lsa ham)", async () => {
    const c = await prisma.learningCenter.create({ data: { name: 'M', proSeats: 1 } });
    await prisma.adminUser.create({ data: { email: 'a@x.test', name: 'A', role: 'center', centerId: c.id, passwordHash: await bcrypt.hash('x', 4), totpSecret: 'X', telegramId: 9n } });
    const { centerDigestTick } = await import('../../src/services/centers');
    const at = new Date(`${today}T02:05:00Z`);
    await centerDigestTick(at, async () => undefined);
    expect(await redis().exists(`remind:center-digest:${c.id}:${today}`)).toBe(1);
  });
});

describe('#6 murabbiy uchun alohida arzon model', () => {
  it("coach.model sozlamasi bor, standarti Haiku; ai.model emas", () => {
    expect(settings.str('coach.model')).toBe('claude-haiku-5-5');
  });
});

describe('regraded: ertalabki eslatma, yuklama, boshlangan vazifa, markaz eslatmasi', () => {
  it("4 kun o'tkazgan (nazorat xabari yo'q kun) — oddiy ertalabki eslatma boradi", async () => {
    const { user, goal, t } = await lazyGoal(4);
    await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', testId: t.id, minutes: 15 } });
    const due = (await dueReminders(new Date(`${today}T14:01:00Z`))).map((d) => d.userId);
    expect(due).toContain(user.id);
  });

  it("yuklama kamayishi har 7 kunda bir marta (har kecha emas)", async () => {
    const { user } = await makeUser({ pro: true });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const goal = await prisma.goal.create({ data: goalData(user.id, { proSince: addDaysStr(today, -20), loadBoost: 1.3 }) });
    await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -1), kind: 'practice', minutes: 15, status: 'done' } });
    for (let k = 1; k <= 8; k++) await prisma.goalDay.create({ data: { goalId: goal.id, date: addDaysStr(today, -k), planDonePct: 100, status: 'on_track' } });
    await nightlyGoal(goal.id, today);
    // 8 ta oldingi + bugungi = 9 kun rejada: 7 ga karrali emas — o'zgarmaydi
    expect((await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } })).loadBoost).toBe(1.3);
  });

  it('regeneratePlan boshlangan (davom etayotgan) vazifani o\'chirmaydi', async () => {
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const { user } = await makeUser({ pro: true });
    const goal = await prisma.goal.create({ data: goalData(user.id, { proSince: today }) });
    const item = await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, 1), kind: 'practice', testId: t.id, minutes: 15 } });
    await startAttempt(user.id, t.id, item.id);
    await regeneratePlan(goal.id, today);
    expect(await prisma.planItem.findUnique({ where: { id: item.id } })).not.toBeNull();
  });

  it("markaz eslatmasi: o'quvchi bildirishnomani o'chirgan — 409", async () => {
    const c = await prisma.learningCenter.create({ data: { name: 'M', proSeats: 1 } });
    const a = await prisma.adminUser.create({ data: { email: 'c@x.test', name: 'C', role: 'center', centerId: c.id, passwordHash: await bcrypt.hash('x', 4), totpSecret: 'X' } });
    const { user } = await makeUser({ pro: true });
    await prisma.user.update({ where: { id: user.id }, data: { settings: { notifications: { reminders: false } } } });
    const m = await prisma.centerMember.create({ data: { centerId: c.id, userId: user.id, status: 'approved', fullName: 'A' } });
    const r = await api(app, 'POST', `/api/admin/center/members/${m.id}/nudge`, { authorization: `Bearer ${signAdminToken(a.id, 'center')}` }, {});
    expect(r.status).toBe(409);
  });
});
