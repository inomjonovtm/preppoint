import { addDaysStr, tashkentMonth, tashkentToday, tashkentDayStartOf } from '@marra/shared';
import { prisma } from '../db';
import { settings } from './settings';
import { isProUser } from './subscription';

/**
 * Tekin va Pro chegarasi (spetsifikatsiya 7.6):
 *  - daraja testi har doim ochiq;
 *  - reja: tekin — maqsad yaratilgan kundan `free.planDays` kun, Pro — to'liq;
 *  - to'liq mock: tekin — Toshkent oyida `free.mocksPerMonth` ta;
 *  - `pro` belgili test — faqat Pro.
 */

type TierUser = { id: string; premiumUntil: Date | null; proUntil?: Date | null };

/** Shu sanadan boshlab reja elementlari qulf (tekin). Pro — null. */
export function planLockDate(goal: { createdAt: Date }, isPro: boolean): string | null {
  if (isPro) return null;
  return addDaysStr(tashkentToday(goal.createdAt), Math.max(1, settings.num('free.planDays')));
}

export type StartCheck = { ok: true } | { ok: false; reason: 'pro_required' | 'mock_limit' };

export async function canStartTest(user: TierUser, test: { id: string; kind: string; pro: boolean }, planItem: { date: string; goal: { createdAt: Date } } | null, now = new Date()): Promise<StartCheck> {
  if (test.kind === 'diagnostic') return { ok: true };
  if (isProUser(user, now)) return { ok: true };
  if (test.pro) return { ok: false, reason: 'pro_required' };
  if (planItem) {
    const lock = planLockDate(planItem.goal, false);
    if (lock && planItem.date >= lock) return { ok: false, reason: 'pro_required' };
  }
  if (test.kind === 'mock') {
    const month = tashkentMonth(now);
    const from = tashkentDayStartOf(`${month}-01`);
    const used = await prisma.attempt.count({ where: { userId: user.id, kind: 'mock', status: { not: 'abandoned' }, startedAt: { gte: from, lte: now } } });
    if (used >= settings.num('free.mocksPerMonth')) return { ok: false, reason: 'mock_limit' };
  }
  return { ok: true };
}
