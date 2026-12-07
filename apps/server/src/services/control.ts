/**
 * Kunlik nazorat (spetsifikatsiya 7): o'tkazilgan o'qish kunlari bo'yicha bot xabarlari — 2 kun: qisqa variant
 * taklifi, 3 kun: eskalatsiya (yuklama oshgan, markazga hisobot), 4+ kun: har 3 o'qish kunida eslatma. Kechqurun
 * (21:00) — kun yakuni. Reja xabarlari foydalanuvchiga kuniga ko'pi bilan 3 ta (ertalab, kechki, nazorat).
 */
import { addDaysStr, diffDays, isoWeekday, missedStreak, tashkentClock, tashkentToday, type PaceItem } from '@marra/shared';
import type { Goal } from '@prisma/client';
import { prisma } from '../db';
import { log } from '../lib/log';
import { keys, redis } from '../redis';
import { toGoalSummary } from './goalSummary';
import { renderText } from './notifications';
import { activeExamPasses, examProOf } from './subscription';
import { readSettings } from './users';

export type PlanMessageKind = 'morning' | 'evening' | 'control' | 'center';
export interface ControlMessage {
  userId: string;
  kind: 'nudge' | 'escalate' | 'repeat' | 'evening' | 'center';
  text: string;
  buttons?: { text: string; data: string }[];
}
export type ControlSender = (m: ControlMessage) => Promise<void>;

const DAY_TTL = 36 * 3600;
const DAILY_CAP = 3;
const WINDOW_MIN = 5;
const SHORT_MINUTES = 20;
const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const once = async (key: string) => (await redis().set(key, '1', 'EX', DAY_TTL, 'NX')) === 'OK';

/** Reja xabari yuborilishi mumkinmi: har tur kuniga bir marta (markaz eslatmasi — nazorat o'rnida), jami ≤ 3. */
export async function planMessageAllowed(userId: string, kind: PlanMessageKind, today: string): Promise<boolean> {
  const slot = kind === 'center' ? 'control' : kind;
  if (!(await once(keys.remind(`plan-${slot}`, `${userId}:${today}`)))) return false;
  const countKey = keys.remind('plan-count', `${userId}:${today}`);
  const n = await redis().incr(countKey);
  if (n === 1) await redis().expire(countKey, DAY_TTL);
  return n <= DAILY_CAP;
}

/** Bot orqali yuborish (tugmalar — callback). Bot o'chiq yoki foydalanuvchi bloklagan — jim o'tkaziladi. */
export const botSender: ControlSender = async (m) => {
  const user = await prisma.user.findUnique({ where: { id: m.userId }, select: { telegramId: true, botStarted: true, botBlocked: true, isBanned: true } });
  if (!user || !user.botStarted || user.botBlocked || user.isBanned) return;
  const { getBot } = await import('../bot/bot');
  const bot = getBot();
  if (!bot) return;
  const reply_markup = m.buttons?.length ? { inline_keyboard: [m.buttons.map((b) => ({ text: b.text, callback_data: b.data }))] } : undefined;
  await bot.api.sendMessage(user.telegramId.toString(), m.text, { parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup }).catch((err) => log.warn({ err, userId: m.userId, kind: m.kind }, 'control message failed'));
};

/** Bugungi ketma-ket o'tkazilgan o'qish kunlari: kechki yozuvdan, bo'lmasa jonli hisob. */
export async function goalStreak(goal: Goal, today: string): Promise<number> {
  // bugun biror vazifa bajarilgan — zanjir uzildi (kechki yozuv 00:30 dagi holat)
  if (await prisma.planItem.count({ where: { goalId: goal.id, date: today, status: 'done' } })) return 0;
  const day = await prisma.goalDay.findUnique({ where: { goalId_date: { goalId: goal.id, date: today } }, select: { missedStreak: true, status: true } });
  if (day && ['ahead', 'on_track', 'behind'].includes(day.status)) return day.missedStreak;
  const items = await prisma.planItem.findMany({ where: { goalId: goal.id }, select: { date: true, status: true } });
  return missedStreak(items as PaceItem[], goal.studyDays, today, goal.proSince);
}

/** Shu zanjirda bugun nazorat xabari ketadimi: 2 — qisqa variant, 3 — eskalatsiya, 6, 9… — takror; aks holda null. */
export function controlKindFor(streak: number): 'nudge' | 'escalate' | 'repeat' | null {
  return streak === 2 ? 'nudge' : streak === 3 ? 'escalate' : streak >= 4 && (streak - 3) % 3 === 0 ? 'repeat' : null;
}

const shortButtons = (goalId: string) => [
  { text: renderText('uz', 'btn_ctl_short'), data: `ctl:s:${goalId}` },
  { text: renderText('uz', 'btn_ctl_later'), data: `ctl:l:${goalId}` },
];

async function proGoalsOf(userIds: string[]) {
  return prisma.goal.findMany({
    where: { userId: { in: userIds }, active: true, proSince: { not: null } },
    include: { user: { select: { id: true, firstName: true, settings: true, premiumUntil: true, proUntil: true } } },
  });
}

/** Har daqiqa: eslatma soati oynasidagi Pro maqsadlar — o'tkazilgan kunlarga qarab nazorat xabari. */
export async function controlTick(now = new Date(), send: ControlSender = botSender): Promise<number> {
  const today = tashkentToday(now);
  const nowMin = minutesOf(tashkentClock(now));
  const inWindow = (hhmm: string) => (nowMin - minutesOf(hhmm) + 1440) % 1440 < WINDOW_MIN;
  const goals = await prisma.goal.findMany({
    where: { active: true, examDate: { gt: today }, proSince: { not: null }, studyDays: { has: isoWeekday(today) }, user: { botStarted: true, botBlocked: false, isBanned: false } },
    include: { user: { select: { id: true, firstName: true, settings: true, premiumUntil: true, proUntil: true } } },
  });
  let sent = 0;
  for (const goal of goals) {
    if (!inWindow(goal.reminderAt) || !readSettings(goal.user.settings).notifications.reminders) continue;
    if (!examProOf(goal.user, await activeExamPasses(goal.userId), goal.examCode)) continue;
    const streak = await goalStreak(goal, today);
    const kind = controlKindFor(streak);
    if (!kind) continue;
    if (!(await once(keys.remind('ctl', `${goal.id}:${today}`)))) continue;
    if (!(await planMessageAllowed(goal.userId, 'control', today))) continue;
    const name = goal.user.firstName?.trim() || "Do'stim";
    let text: string;
    if (kind === 'escalate') {
      const member = await prisma.centerMember.findUnique({ where: { userId: goal.userId }, select: { status: true, center: { select: { name: true } } } });
      const center = member?.status === 'approved' ? renderText('uz', 'ctl_escalate_center', { center: member.center.name }) : '';
      text = renderText('uz', 'ctl_escalate', { days: streak, minutes: Math.min(120, Math.round(goal.minutesPerDay * goal.loadBoost)), center });
    } else {
      text = renderText('uz', kind === 'nudge' ? 'ctl_nudge' : 'ctl_repeat', { name, days: streak, left: diffDays(today, goal.examDate) });
    }
    await send({ userId: goal.userId, kind, text, buttons: kind === 'escalate' ? undefined : shortButtons(goal.id) });
    sent++;
  }
  return sent;
}

/** 21:00–21:59: bugun biror vazifa bajarganlarga kun yakuni (foydalanuvchiga bir marta). */
export async function eveningTick(now = new Date(), send: ControlSender = botSender): Promise<number> {
  if (Number(tashkentClock(now).slice(0, 2)) !== 21) return 0;
  const today = tashkentToday(now);
  const doneRows = await prisma.planItem.findMany({ where: { date: today, status: 'done', goal: { active: true, proSince: { not: null }, user: { botStarted: true, botBlocked: false, isBanned: false } } }, select: { goal: { select: { userId: true } } }, distinct: ['goalId'] });
  const userIds = [...new Set(doneRows.map((r) => r.goal.userId))];
  let sent = 0;
  for (const userId of userIds) {
    if (!(await once(keys.remind('evening', `${userId}:${today}`)))) continue;
    const goals = await proGoalsOf([userId]);
    if (!goals.length || !readSettings(goals[0].user.settings).notifications.reminders) continue;
    const items = await prisma.planItem.findMany({ where: { goalId: { in: goals.map((g) => g.id) }, date: today }, select: { status: true, minutes: true } });
    const done = items.filter((i) => i.status === 'done');
    if (!done.length || !(await planMessageAllowed(userId, 'evening', today))) continue;
    const summary = await toGoalSummary(goals[0], today, true);
    const predicted = summary.predictedDisplay ? renderText('uz', 'evening_predicted', { value: summary.predictedDisplay }) : '';
    const text = renderText('uz', 'evening_summary', { done: done.length, total: items.length, minutes: done.reduce((s, i) => s + i.minutes, 0), predicted });
    await send({ userId, kind: 'evening', text });
    sent++;
  }
  return sent;
}

function nextStudyDay(goal: Pick<Goal, 'studyDays' | 'examDate'>, today: string): string | null {
  for (let d = addDaysStr(today, 1), k = 0; d < goal.examDate && k < 14; d = addDaysStr(d, 1), k++) if (goal.studyDays.includes(isoWeekday(d))) return d;
  return null;
}

async function todayTodo(goalId: string, today: string) {
  const items = await prisma.planItem.findMany({ where: { goalId, date: today, status: 'todo', attemptId: null }, orderBy: [{ minutes: 'asc' }, { id: 'asc' }] });
  const started = new Set((await prisma.attempt.findMany({ where: { planItemId: { in: items.map((i) => i.id) }, status: 'in_progress' }, select: { planItemId: true } })).map((a) => a.planItemId));
  return items.filter((i) => !started.has(i.id));
}

/** «20 daqiqa»: bugun ≤ 20 daqiqa qoladi (kamida bitta vazifa), qolgani keyingi o'qish kuniga («deferred»). Qolgan daqiqa. */
export async function shortenToday(goalId: string, today = tashkentToday()): Promise<number> {
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId } });
  const items = await todayTodo(goalId, today);
  const next = nextStudyDay(goal, today);
  let total = 0;
  const move: string[] = [];
  for (const i of items) {
    if (total === 0 || total + i.minutes <= SHORT_MINUTES) total += i.minutes;
    else move.push(i.id);
  }
  if (next && move.length) await prisma.planItem.updateMany({ where: { id: { in: move } }, data: { date: next, source: 'deferred' } });
  return total;
}

/** «Ertaga»: bugungi vazifalar keyingi o'qish kuniga («deferred»); bugun o'tkazilgan kun hisoblanadi. */
export async function postponeToday(goalId: string, today = tashkentToday()): Promise<void> {
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId } });
  const next = nextStudyDay(goal, today);
  if (!next) return;
  const items = await todayTodo(goalId, today);
  await prisma.planItem.updateMany({ where: { id: { in: items.map((i) => i.id) } }, data: { date: next, source: 'deferred' } });
}
