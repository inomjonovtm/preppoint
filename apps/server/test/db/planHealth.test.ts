import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { signAdminToken } from '../../src/auth/jwt';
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
  await prisma.$executeRawUnsafe('TRUNCATE learning_centers, admin_users, audit_log, goal_days CASCADE');
});

const today = tashkentToday();
let n = 0;
async function admin(role: 'owner' | 'content' | 'support') {
  const a = await prisma.adminUser.create({ data: { email: `${role}${++n}@marra.test`, name: 'A', role, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { authorization: `Bearer ${signAdminToken(a.id, role)}` };
}

/** Pro SAT maqsadi va uning eng oxirgi kechki hisoboti (GoalDay). */
async function proGoal(o: { name: string; status: 'ahead' | 'on_track' | 'behind'; missed: number; donePct?: number; date?: string; centerId?: string; coach?: 'ai' | 'template' }) {
  const { user } = await makeUser({ pro: true });
  await prisma.user.update({ where: { id: user.id }, data: { firstName: o.name } });
  const goal = await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1400, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: {}, proSince: addDaysStr(today, -10) } });
  await prisma.goalDay.create({ data: { goalId: goal.id, date: addDaysStr(today, -2), planDonePct: 90, status: 'on_track', missedStreak: 0 } });
  await prisma.goalDay.create({ data: { goalId: goal.id, date: o.date ?? today, planDonePct: o.donePct ?? 40, status: o.status, missedStreak: o.missed, predicted: 1180, coachSource: o.coach ?? 'template' } });
  if (o.centerId) await prisma.centerMember.create({ data: { centerId: o.centerId, userId: user.id, status: 'approved', fullName: `${o.name} (markaz)`, groupName: '11-A' } });
  return { user, goal };
}

describe('admin: AI reja holati', () => {
  it("KPI va orqada qolganlar — har maqsadning eng oxirgi kechki hisobotidan; markaz nomi va guruhi", async () => {
    const c = await prisma.learningCenter.create({ data: { name: 'Sirius', proSeats: 5 } });
    const aziza = await proGoal({ name: 'Aziza', status: 'behind', missed: 3, donePct: 35, centerId: c.id, coach: 'ai' });
    await proGoal({ name: 'Bek', status: 'on_track', missed: 0 });
    await proGoal({ name: 'Eski', status: 'behind', missed: 5, date: addDaysStr(today, -1) });
    await proGoal({ name: 'Ikki kun', status: 'on_track', missed: 2 });
    // Pro'siz maqsad hisobga kirmaydi
    const { user: free } = await makeUser();
    await prisma.goal.create({ data: { userId: free.id, examCode: 'sat', target: 1300, examDate: addDaysStr(today, 30), minutesPerDay: 30, studyDays: [1, 2, 3], reminderAt: '19:00', baseline: {} } });
    // hisobot hali yo'q Pro maqsad — faol, lekin holati noma'lum
    const { user: fresh } = await makeUser({ pro: true });
    await prisma.goal.create({ data: { userId: fresh.id, examCode: 'ielts', target: 7, examDate: addDaysStr(today, 40), minutesPerDay: 40, studyDays: [1, 2, 3], reminderAt: '19:00', baseline: {}, proSince: today } });

    const r = await api(app, 'GET', '/api/admin/plan-health', await admin('owner'));
    expect(r.status).toBe(200);
    expect(r.body.stats).toMatchObject({ activePro: 5, reported: 4, onTrack: 1, behind: 3, missed3: 2, nightlyDone: 3 });
    expect(r.body.coach).toEqual({ ai: 1, template: 2 });
    expect(r.body.rows.map((x: { name: string }) => x.name)).toEqual(['Eski', 'Aziza (markaz)', 'Ikki kun']);
    expect(r.body.rows[1]).toMatchObject({ userId: aziza.user.id, center: 'Sirius', group: '11-A', exam: 'SAT', missedStreak: 3, donePct: 35, status: 'behind', predicted: '1180', target: '1400', asOf: today });
    expect(r.body.rows[0].asOf).toBe(addDaysStr(today, -1));
  });

  it("AI xarajati shu oy turlari bo'yicha va 30 kunlik voronka (ro'yxat → daraja testi → to'lov)", async () => {
    const { user: a } = await makeUser();
    const { user: b } = await makeUser();
    await makeUser();
    const usage = (reviewId: string, costUsd: number) => prisma.aiUsage.create({ data: { userId: a.id, reviewId, model: 'm', costUsd } });
    await usage('chat', 0.5);
    await usage('coach', 0.25);
    await usage('speaking:s1', 1);
    await usage('tutor:q1', 0.1);
    await usage('gen:sec1', 2);
    await usage('rev_abc', 0.75);
    const diag = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    for (const u of [a, b]) await prisma.attempt.create({ data: { userId: u.id, testId: diag.id, kind: 'diagnostic', status: 'submitted', deadlineAt: new Date(), submittedAt: new Date() } });
    await prisma.payment.create({ data: { userId: a.id, provider: 'payme', providerTxId: 'payme:t1', plan: 'monthly', amount: 34900, currency: 'UZS', status: 'paid', rawPayload: {} } });

    const r = await api(app, 'GET', '/api/admin/plan-health', await admin('owner'));
    expect(r.status).toBe(200);
    expect(r.body.ai.month).toEqual({ chat: 0.5, coach: 0.25, speaking: 1, tutor: 0.1, generator: 2, grading: 0.75, total: 4.6 });
    expect(r.body.funnel).toEqual({ days: 30, signups: 3, diagnostics: 2, paid: 1 });
  });

  it("voronka: daraja testisiz to'laganlar «testdan keyin to'lov»ga kirmaydi (100% dan oshmaydi)", async () => {
    const { user: direct } = await makeUser();
    await prisma.payment.create({ data: { userId: direct.id, provider: 'payme', providerTxId: 'payme:t2', plan: 'monthly', amount: 34900, currency: 'UZS', status: 'paid', rawPayload: {} } });
    const r = await api(app, 'GET', '/api/admin/plan-health', await admin('owner'));
    expect(r.body.funnel).toEqual({ days: 30, signups: 1, diagnostics: 0, paid: 0 });
  });

  it("xato/nofaol kechki belgilar va Pro'dan oldingi hisobotlar hisobga olinmaydi; bugungi xatolar alohida sanaladi", async () => {
    // kecha orqada (4 kun), bugun kechasi ish xato bilan tugagan — o'quvchi ro'yxatdan tushib qolmasin
    const lazy = await proGoal({ name: 'Lola', status: 'behind', missed: 4, date: addDaysStr(today, -1) });
    await prisma.goalDay.create({ data: { goalId: lazy.goal.id, date: today, planDonePct: 100, status: 'error' } });
    // Pro qayta boshlangan: proSince bugun, eski davrdagi «orqada» hisobot ko'rinmasin
    const back = await proGoal({ name: 'Qaytgan', status: 'behind', missed: 6, date: addDaysStr(today, -1) });
    await prisma.goal.update({ where: { id: back.goal.id }, data: { proSince: today } });
    const r = await api(app, 'GET', '/api/admin/plan-health', await admin('owner'));
    expect(r.body.rows.map((x: { name: string }) => x.name)).toEqual(['Lola']);
    expect(r.body.rows[0]).toMatchObject({ missedStreak: 4, asOf: addDaysStr(today, -1) });
    expect(r.body.stats).toMatchObject({ activePro: 2, reported: 1, behind: 1, onTrack: 0, nightlyDone: 0, failedTonight: 1 });
    expect(r.body.coach).toEqual({ ai: 0, template: 0 });
    expect(r.body.rowsTotal).toBe(1);
  });

  it("ism-familiyalar bor — kontent admini ko'rmaydi (403), qo'llab-quvvatlash ko'radi", async () => {
    expect((await api(app, 'GET', '/api/admin/plan-health', await admin('content'))).status).toBe(403);
    expect((await api(app, 'GET', '/api/admin/plan-health', await admin('support'))).status).toBe(200);
  });
});
