import { EXAMS, addDaysStr, isoWeekday, tashkentClock, tashkentToday } from '@marra/shared';
import { prisma } from '../db';
import { examProOf } from './subscription';
import { keys, redis } from '../redis';
import { escapeHtml } from '../lib/util';
import { notify } from './notifications';
import { applyShiftMissed, todayList } from './plans';
import { readSettings } from './users';
import { track } from './events';
import { controlKindFor, goalStreak, planMessageAllowed } from './control';

/**
 * Bot eslatmalari (worker har 5 daqiqada chaqiradi). Vaqtlar — Toshkent:
 *  - kunlik reja: foydalanuvchi tanlagan soatda, o'qish kunida, bugun bajarilmagan vazifa bo'lsa, kuniga bir marta;
 *  - 00:00–00:59: o'tib ketgan vazifalar «missed» va keyingi kunga (kuniga bir marta);
 *  - 08:00–08:59: bugun mock kuni bo'lsa;
 *  - 18:00–18:59: ertaga imtihon bo'lsa.
 */

const WINDOW_MIN = 5;
const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

async function once(key: string, ttlSec: number): Promise<boolean> {
  return (await redis().set(key, '1', 'EX', ttlSec, 'NX')) === 'OK';
}

/** Hozir eslatma yuborilishi kerak bo'lgan foydalanuvchilar (va belgi qo'yiladi — qayta tanlanmaydi). */
export async function dueReminders(now = new Date()): Promise<{ userId: string; goalIds: string[] }[]> {
  const today = tashkentToday(now);
  const nowMin = minutesOf(tashkentClock(now));
  const inWindow = (hhmm: string) => {
    const diff = (nowMin - minutesOf(hhmm) + 1440) % 1440;
    return diff >= 0 && diff < WINDOW_MIN;
  };
  const wd = isoWeekday(today);
  const goals = await prisma.goal.findMany({
    where: { active: true, examDate: { gt: today }, studyDays: { has: wd }, user: { botStarted: true, botBlocked: false, isBanned: false } },
    include: { user: { select: { settings: true } } },
  });
  const byUser = new Map<string, string[]>();
  for (const g of goals) {
    if (!inWindow(g.reminderAt) || !readSettings(g.user.settings).notifications.reminders) continue;
    const todo = await prisma.planItem.count({ where: { goalId: g.id, date: today, status: 'todo' } });
    if (!todo) continue;
    // nazorat xabari ketadigan kun (2, 3, 6, 9… kun o'tkazilgan) — oddiy eslatma o'rniga o'sha (control.ts)
    if (g.proSince && controlKindFor(await goalStreak(g, today))) continue;
    byUser.set(g.userId, [...(byUser.get(g.userId) ?? []), g.id]);
  }
  const out: { userId: string; goalIds: string[] }[] = [];
  for (const [userId, goalIds] of byUser) if (await once(keys.remind('daily', `${userId}:${today}`), 36 * 3600)) out.push({ userId, goalIds });
  return out;
}

export async function sendDailyReminders(now = new Date()): Promise<number> {
  const due = await dueReminders(now);
  for (const d of due) {
    const today = tashkentToday(now);
    const items = (await todayList(d.userId, today)) ?? [];
    if (!items.length) continue;
    if (!(await planMessageAllowed(d.userId, 'morning', today))) continue;
    const list = items.map((i) => `• ${escapeHtml(i.title)} — ${i.minutes} daqiqa`).join('\n');
    const minutes = items.reduce((s, i) => s + i.minutes, 0);
    // kechki AI yozuvidagi murabbiy matni (bo'lsa) — xabar boshida
    const coach = (await prisma.goalDay.findFirst({ where: { goalId: { in: d.goalIds }, date: today, coachText: { not: null } }, select: { coachText: true } }))?.coachText;
    await notify({ userId: d.userId, kind: 'reminder', text: coach ? 'reminder_today_coach' : 'reminder_today', params: { list, minutes, ...(coach ? { coach } : {}) }, openApp: { label: 'btn_open' } });
    track(d.userId, 'reminder_sent', { kind: 'daily' });
  }
  return due.length;
}

/** Yarim tundan keyin: barcha faol maqsadlarda o'tib ketgan vazifalarni siljitish (kuniga bir marta). */
export async function shiftAllMissed(now = new Date()): Promise<number> {
  const today = tashkentToday(now);
  if (!(await once(keys.remind('shift', today), 36 * 3600))) return 0;
  const goals = await prisma.goal.findMany({ where: { active: true, examDate: { gte: today } }, select: { id: true } });
  let n = 0;
  for (const g of goals) n += await applyShiftMissed(g.id, today);
  return n;
}

async function mockMorning(now: Date): Promise<void> {
  const today = tashkentToday(now);
  if (!(await once(keys.remind('mock-morning', today), 36 * 3600))) return;
  const items = await prisma.planItem.findMany({ where: { date: today, kind: 'mock', status: 'todo', goal: { active: true } }, select: { minutes: true, testId: true, goal: { select: { userId: true, examCode: true, user: { select: { settings: true, premiumUntil: true, proUntil: true, examPasses: { select: { examCode: true, until: true } } } } } } } });
  for (const i of items) {
    if (!readSettings(i.goal.user.settings).notifications.reminders) continue;
    // tekin foydalanuvchining rejasi yopiq — mock eslatmasi ham yuborilmaydi
    if (!examProOf(i.goal.user, i.goal.user.examPasses, i.goal.examCode)) continue;
    // mock kuni xabari — shu kunning ertalabki reja xabari (kunlik eslatma alohida ketmaydi)
    if (!(await planMessageAllowed(i.goal.userId, 'morning', today))) continue;
    const title = i.testId ? (await prisma.test.findUnique({ where: { id: i.testId }, select: { title: true } }))?.title ?? "To'liq mock" : "To'liq mock";
    await notify({ userId: i.goal.userId, kind: 'reminder', text: 'reminder_mock', params: { title, minutes: i.minutes }, openApp: { label: 'btn_open' } }, { dedupeKey: `mock:${today}:${i.goal.userId}` });
  }
}

async function examEve(now: Date): Promise<void> {
  const today = tashkentToday(now);
  if (!(await once(keys.remind('exam-eve', today), 36 * 3600))) return;
  const goals = await prisma.goal.findMany({ where: { active: true, examDate: addDaysStr(today, 1) }, select: { userId: true, examCode: true, user: { select: { settings: true } } } });
  for (const g of goals) {
    if (!readSettings(g.user.settings).notifications.reminders) continue;
    const exam = EXAMS.find((e) => e.code === g.examCode)?.title ?? g.examCode;
    await notify({ userId: g.userId, kind: 'reminder', text: 'reminder_exam_eve', params: { exam }, openApp: { label: 'btn_open' } }, { dedupeKey: `eve:${today}:${g.userId}:${g.examCode}` });
  }
}

/** Worker ishi: har 5 daqiqada. */
export async function remindersTick(now = new Date()): Promise<void> {
  const hour = Number(tashkentClock(now).slice(0, 2));
  if (hour === 0) await shiftAllMissed(now);
  if (hour === 8) await mockMorning(now);
  if (hour === 18) await examEve(now);
  await sendDailyReminders(now);
}
