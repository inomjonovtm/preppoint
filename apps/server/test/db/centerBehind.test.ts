import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { signAdminToken } from '../../src/auth/jwt';
import { bindCenterAdmin, centerDigestTick } from '../../src/services/centers';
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
});

const today = tashkentToday();
let n = 0;
const center = (name = `Markaz ${++n}`) => prisma.learningCenter.create({ data: { name, proSeats: 5 } });
async function centerAdmin(centerId: string, telegramId?: bigint) {
  const a = await prisma.adminUser.create({ data: { email: `c${++n}@marra.test`, name: 'Admin', role: 'center', centerId, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X', telegramId: telegramId ?? null } });
  return { a, h: { authorization: `Bearer ${signAdminToken(a.id, 'center')}` } };
}
async function owner() {
  const a = await prisma.adminUser.create({ data: { email: `o${++n}@marra.test`, name: 'O', role: 'owner', passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { authorization: `Bearer ${signAdminToken(a.id, 'owner')}` };
}

/** Markaz o'quvchisi: Pro, SAT maqsadi, `missed` kun o'tkazgan (undan oldin bir kun bajarilgan). */
async function student(centerId: string, missed: number, status: 'approved' | 'pending' = 'approved', name = `O'quvchi ${++n}`) {
  const test = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
  const { user } = await makeUser({ pro: true });
  const member = await prisma.centerMember.create({ data: { centerId, userId: user.id, status, fullName: name, groupName: '11-guruh' } });
  const goal = await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1400, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: {}, proSince: addDaysStr(today, -10) } });
  await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -(missed + 1)), kind: 'practice', testId: test.id, minutes: 15, status: 'done' } });
  for (let k = 1; k <= missed; k++) await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -k), kind: 'practice', testId: test.id, minutes: 15, status: 'missed' } });
  return { user, member, goal };
}

describe('markaz: orqada qolganlar', () => {
  it("faqat o'z markazining tasdiqlangan a'zolari; 2+ kun yoki orqada; raqamlar", async () => {
    const c = await center();
    const other = await center();
    const { h } = await centerAdmin(c.id);
    const lazy = await student(c.id, 3, 'approved', 'Aziza');
    await student(c.id, 0);
    await student(c.id, 4, 'pending');
    await student(other.id, 5);
    const r = await api(app, 'GET', '/api/admin/center/behind', h);
    expect(r.status).toBe(200);
    expect(r.body.rows.map((x: { memberId: string }) => x.memberId)).toEqual([lazy.member.id]);
    expect(r.body.rows[0]).toMatchObject({ name: 'Aziza', group: '11-guruh', exam: 'SAT', missedStreak: 3, target: '1400' });
    expect(r.body.stats).toMatchObject({ active: 2, behind: 1, missed3: 1, onTrack: 1 });
  });

  it("owner har markazni ko'radi", async () => {
    const c = await center();
    await student(c.id, 2);
    const r = await api(app, 'GET', `/api/admin/centers/${c.id}/behind`, await owner());
    expect(r.status).toBe(200);
    expect(r.body.rows).toHaveLength(1);
  });

  it("eslatma: kuniga bir marta (ikkinchisi 429), audit yoziladi; boshqa markaz a'zosi — 404", async () => {
    const c = await center();
    const other = await center();
    const { h } = await centerAdmin(c.id);
    const s = await student(c.id, 2);
    const foreign = await student(other.id, 2);
    expect((await api(app, 'POST', `/api/admin/center/members/${s.member.id}/nudge`, h, {})).status).toBe(200);
    expect((await api(app, 'POST', `/api/admin/center/members/${s.member.id}/nudge`, h, {})).status).toBe(429);
    expect((await api(app, 'POST', `/api/admin/center/members/${foreign.member.id}/nudge`, h, {})).status).toBe(404);
    expect(await prisma.auditLog.count({ where: { action: 'nudge' } })).toBe(1);
  });
});

describe('markaz admini Telegram va kunlik hisobot', () => {
  it('havola tokeni bilan bog\'lash; token bir martalik', async () => {
    const c = await center();
    const { a, h } = await centerAdmin(c.id);
    const r = await api(app, 'POST', '/api/admin/me/telegram-link', h, {});
    expect(r.status).toBe(200);
    const token = /cadm_([A-Za-z0-9]+)/.exec(r.body.url)![1];
    expect(await bindCenterAdmin(token, 777n)).toBe('center');
    expect((await prisma.adminUser.findUniqueOrThrow({ where: { id: a.id } })).telegramId).toBe(777n);
    expect(await bindCenterAdmin(token, 778n)).toBeNull();
    expect(await bindCenterAdmin('soxta', 778n)).toBeNull();
  });

  it("07:00 hisobot: faqat 3+ kun o'tkazganlar, Telegram ulangan adminga, kuniga bir marta; Telegram'siz — yuborilmaydi", async () => {
    const c = await center('Cambridge LC');
    const noTg = await center();
    await centerAdmin(c.id, 555n);
    await centerAdmin(noTg.id);
    await student(c.id, 3, 'approved', 'Aziza');
    await student(c.id, 2, 'approved', 'Jasur');
    await student(noTg.id, 5);
    const sent: { chat: string; text: string }[] = [];
    const send = async (chat: string, text: string) => void sent.push({ chat, text });
    const at7 = new Date(`${today}T02:05:00Z`);
    expect(await centerDigestTick(at7, send)).toBe(1);
    expect(await centerDigestTick(at7, send)).toBe(0);
    expect(sent).toHaveLength(1);
    expect(sent[0].chat).toBe('555');
    expect(sent[0].text).toContain('Aziza');
    expect(sent[0].text).not.toContain('Jasur');
  });
});
