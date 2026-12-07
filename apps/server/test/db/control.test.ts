import { beforeEach, describe, expect, it } from 'vitest';
import { addDaysStr, isoWeekday } from '@marra/shared';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { controlTick, eveningTick, planMessageAllowed, postponeToday, shortenToday, type ControlMessage } from '../../src/services/control';
import { missedStreak } from '@marra/shared';
import { makeTest, makeUser, resetDb } from './helpers';

// 2026-12-07 — dushanba. 14:00Z = Toshkentda 19:00
const NOW = new Date('2026-12-07T14:01:00Z');
const today = '2026-12-07';
const ALL = [1, 2, 3, 4, 5, 6, 7];

let sent: ControlMessage[];
const send = async (m: ControlMessage) => void sent.push(m);

async function setup(missedDays: number, opts: { notifications?: boolean } = {}) {
  const practice = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
  const { user } = await makeUser({ pro: true });
  await prisma.user.update({ where: { id: user.id }, data: { botStarted: true, settings: opts.notifications === false ? { notifications: { reminders: false } } : {} } });
  const goal = await prisma.goal.create({
    data: { userId: user.id, examCode: 'sat', target: 1400, examDate: '2027-02-20', minutesPerDay: 40, studyDays: ALL, reminderAt: '19:00', baseline: {}, proSince: addDaysStr(today, -10) },
  });
  await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -(missedDays + 1)), kind: 'practice', testId: practice.id, minutes: 15, status: 'done' } });
  for (let k = 1; k <= missedDays; k++) await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -k), kind: 'practice', testId: practice.id, minutes: 15, status: 'missed' } });
  for (const m of [25, 15, 10]) await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', testId: practice.id, minutes: m } });
  return { user, goal, practice };
}

beforeEach(async () => {
  await resetDb();
  await redis().flushall();
  sent = [];
});

describe('nazorat xabarlari', () => {
  it("2 kun o'tkazilgan — eslatma soatida bitta qisqa variant taklifi (ikki tugma), ikkinchi tick — yo'q", async () => {
    const { user, goal } = await setup(2);
    await controlTick(NOW, send);
    await controlTick(new Date(NOW.getTime() + 60_000), send);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ userId: user.id, kind: 'nudge' });
    expect(sent[0].buttons!.map((b) => b.data)).toEqual([`ctl:s:${goal.id}`, `ctl:l:${goal.id}`]);
  });

  it("3 kun — eskalatsiya xabari", async () => {
    await setup(3);
    await controlTick(NOW, send);
    expect(sent.map((m) => m.kind)).toEqual(['escalate']);
  });

  it("4 va 5 kun — yo'q; 6 kun — takroriy eslatma (har 3 o'qish kunida)", async () => {
    for (const [days, want] of [[4, []], [5, []], [6, ['repeat']]] as const) {
      await resetDb();
      await redis().flushall();
      sent = [];
      await setup(days);
      await controlTick(NOW, send);
      expect(sent.map((m) => m.kind)).toEqual(want);
    }
  });

  it("1 kun — nazorat yo'q; eslatma soatidan tashqarida — yo'q", async () => {
    await setup(1);
    await controlTick(NOW, send);
    await setup(2);
    await controlTick(new Date('2026-12-07T10:00:00Z'), send);
    expect(sent).toHaveLength(0);
  });

  it("bildirishnomalar o'chiq — yuborilmaydi", async () => {
    await setup(2, { notifications: false });
    await controlTick(NOW, send);
    expect(sent).toHaveLength(0);
  });

  it('kuniga reja xabarlari ko\'pi bilan 3 ta, bir tur — bir marta', async () => {
    expect(await planMessageAllowed('u1', 'morning', today)).toBe(true);
    expect(await planMessageAllowed('u1', 'morning', today)).toBe(false);
    expect(await planMessageAllowed('u1', 'evening', today)).toBe(true);
    expect(await planMessageAllowed('u1', 'control', today)).toBe(true);
    expect(await planMessageAllowed('u1', 'center', today)).toBe(false);
    expect(await planMessageAllowed('u2', 'control', today)).toBe(true);
  });
});

describe('qisqa variant va ertaga', () => {
  it("shortenToday: 50 daqiqadan ≤ 20 qoladi, qolgani ertangi o'qish kuniga «deferred»", async () => {
    const { goal } = await setup(2);
    await shortenToday(goal.id, today);
    const left = await prisma.planItem.findMany({ where: { goalId: goal.id, date: today, status: 'todo' } });
    expect(left.reduce((s, i) => s + i.minutes, 0)).toBeLessThanOrEqual(20);
    expect(left.length).toBeGreaterThan(0);
    const moved = await prisma.planItem.findMany({ where: { goalId: goal.id, date: addDaysStr(today, 1), source: 'deferred' } });
    expect(moved.length).toBe(3 - left.length);
  });

  it("postponeToday: hammasi ertaga, bugun — o'tkazilgan kun hisoblanadi", async () => {
    const { goal } = await setup(0);
    await postponeToday(goal.id, today);
    expect(await prisma.planItem.count({ where: { goalId: goal.id, date: today } })).toBe(0);
    expect(await prisma.planItem.count({ where: { goalId: goal.id, date: addDaysStr(today, 1), source: 'deferred' } })).toBe(3);
    const items = await prisma.planItem.findMany({ where: { goalId: goal.id }, select: { date: true, status: true } });
    expect(missedStreak(items as never, ALL, addDaysStr(today, 1), addDaysStr(today, -10))).toBe(1);
    expect(isoWeekday(today)).toBe(1);
  });
});

describe('kechki yakun', () => {
  it("bugun bajarilgan bo'lsa 21:00 da bitta yakun; bajarilmagan — yo'q", async () => {
    const a = await setup(0);
    const b = await setup(0);
    await prisma.planItem.updateMany({ where: { goalId: a.goal.id, date: today, minutes: 25 }, data: { status: 'done' } });
    const at21 = new Date('2026-12-07T16:05:00Z');
    await eveningTick(at21, send);
    await eveningTick(new Date(at21.getTime() + 300_000), send);
    expect(sent.map((m) => [m.userId, m.kind])).toEqual([[a.user.id, 'evening']]);
    expect(sent[0].text).toContain('1/3');
    expect(b).toBeTruthy();
  });
});

describe('ertalabki eslatma va nazorat', () => {
  it("2+ kun o'tkazgan foydalanuvchi oddiy ertalabki eslatma olmaydi (uning o'rniga nazorat xabari)", async () => {
    const { dueReminders } = await import('../../src/services/reminders');
    const lazy = await setup(2);
    const ok = await setup(0);
    const due = (await dueReminders(NOW)).map((d) => d.userId);
    expect(due).toContain(ok.user.id);
    expect(due).not.toContain(lazy.user.id);
  });

  it("ertalabki eslatma kunlik reja xabari sifatida hisoblanadi", async () => {
    const { sendDailyReminders } = await import('../../src/services/reminders');
    const { user } = await setup(0);
    await sendDailyReminders(NOW);
    expect(await planMessageAllowed(user.id, 'morning', today)).toBe(false);
  });
});
