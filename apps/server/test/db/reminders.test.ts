import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { dueReminders, shiftAllMissed } from '../../src/services/reminders';
import { makeUser, resetDb } from './helpers';

// 2026-12-05 — shanba (Toshkent). 14:02Z = Toshkentda 19:02.
const at = (iso: string) => new Date(iso);

async function goalWithToday(opts: { studyDays?: number[]; status?: string; reminderAt?: string; date?: string } = {}) {
  const { user } = await makeUser({ pro: true }); // reja va eslatmalar — faqat Pro
  await prisma.user.update({ where: { id: user.id }, data: { botStarted: true } });
  const goal = await prisma.goal.create({
    data: { userId: user.id, examCode: 'sat', target: 1400, examDate: '2027-01-20', minutesPerDay: 40, studyDays: opts.studyDays ?? [1, 2, 3, 4, 5, 6], reminderAt: opts.reminderAt ?? '19:00', baseline: { type: 'unknown' }, proSince: '2026-12-01' },
  });
  await prisma.planItem.create({ data: { goalId: goal.id, date: opts.date ?? '2026-12-05', kind: 'practice', minutes: 15, status: opts.status ?? 'todo' } });
  return { user, goal };
}

beforeEach(async () => {
  await resetDb();
  await redis().flushall();
});

describe('dueReminders', () => {
  it("eslatma soati o'tgan 5 daqiqalik oynada — tanlanadi, ikkinchi marta yo'q", async () => {
    const { user } = await goalWithToday();
    expect((await dueReminders(at('2026-12-05T14:02:00Z'))).map((d) => d.userId)).toEqual([user.id]);
    expect(await dueReminders(at('2026-12-05T14:03:00Z'))).toEqual([]);
  });
  it('soatdan oldin — tanlanmaydi', async () => {
    await goalWithToday();
    expect(await dueReminders(at('2026-12-05T13:58:00Z'))).toEqual([]);
  });
  it("o'qish kuni emas (shanba ro'yxatda yo'q) — tanlanmaydi", async () => {
    await goalWithToday({ studyDays: [1, 2, 3, 4, 5] });
    expect(await dueReminders(at('2026-12-05T14:02:00Z'))).toEqual([]);
  });
  it("bugungi vazifalar bajarilgan — tanlanmaydi", async () => {
    await goalWithToday({ status: 'done' });
    expect(await dueReminders(at('2026-12-05T14:02:00Z'))).toEqual([]);
  });
  it("eslatmalar o'chirilgan foydalanuvchi — tanlanmaydi", async () => {
    const { user } = await goalWithToday();
    await prisma.user.update({ where: { id: user.id }, data: { settings: { notifications: { reminders: false, premium: true } } } });
    expect(await dueReminders(at('2026-12-05T14:02:00Z'))).toEqual([]);
  });
});

describe('shiftAllMissed', () => {
  it("kechagi bajarilmagan vazifa — «missed» va bugunga nusxa; kuniga bir marta", async () => {
    const { goal } = await goalWithToday({ date: '2026-12-04' });
    expect(await shiftAllMissed(at('2026-12-04T19:10:00Z'))).toBe(1); // Toshkentda 2026-12-05 00:10
    expect(await shiftAllMissed(at('2026-12-04T19:20:00Z'))).toBe(0);
    const items = await prisma.planItem.findMany({ where: { goalId: goal.id }, orderBy: { date: 'asc' } });
    expect(items.map((i) => [i.date, i.status])).toEqual([
      ['2026-12-04', 'missed'],
      ['2026-12-05', 'todo'],
    ]);
  });
});
