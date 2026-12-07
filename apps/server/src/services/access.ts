import { tashkentDayStartOf, tashkentMonth, tashkentToday } from '@marra/shared';
import { prisma } from '../db';
import { settings } from './settings';
import { hasExamPro } from './subscription';

/**
 * Tekin va Pro chegarasi (mahsulot qoidalari, 2026-12-06):
 *  - tekin: bitta yo'nalish (maqsad) va uning daraja testi — test o'zi tekin, natijasi Pro (`resultLocked`);
 *  - shaxsiy reja — faqat Pro (tekin foydalanuvchida reja tuziladi, lekin ko'rinmaydi: Pro bo'lgach darhol ochiladi);
 *  - ikkinchi yo'nalish — faqat Pro (`goals.ts`: 402 `direction_pro`);
 *  - mashq testlari: tekin — Toshkent kunida `free.practicePerDay` ta (natijada faqat to'g'ri / noto'g'ri);
 *  - to'liq mock: tekin — Toshkent oyida `free.mocksPerMonth` ta (standart 0 — faqat Pro);
 *  - `pro` belgili test — faqat Pro (maqsad imtihonining daraja testidan tashqari).
 * «Pro» — shu imtihon uchun Pro (2026-12-06 dan): umumiy Pro yoki testning imtihoni Pro'si (`hasExamPro`).
 */

type TierUser = { id: string; premiumUntil: Date | null; proUntil?: Date | null };

/** Reja qulfi boshlanadigan sana: tekin — maqsad yaratilgan kun (butun reja qulf), Pro — null. */
export function planLockDate(goal: { createdAt: Date }, isPro: boolean): string | null {
  return isPro ? null : tashkentToday(goal.createdAt);
}

/** Daraja testi natijasi tekin foydalanuvchiga yopiq (ball, mavzular, belgilar). */
export const resultLocked = (testKind: string, isPro: boolean): boolean => testKind === 'diagnostic' && !isPro;

export type StartReason = 'pro_required' | 'mock_limit' | 'practice_limit';
export type StartCheck = { ok: true } | { ok: false; reason: StartReason };

export const START_MESSAGES: Record<StartReason, string> = {
  pro_required: 'Pro kerak',
  mock_limit: "To'liq mocklar — Pro",
  practice_limit: 'Bugungi tekin mashqlar tugadi',
};

type StartTest = { id: string; kind: string; pro: boolean; variant?: string | null; subject?: { examCode: string; slug: string } };

/** Test foydalanuvchining faol maqsadlaridan biriga tegishlimi (imtihon, fan, IELTS turi). Maqsad yo'q — null. */
async function matchesActiveGoal(userId: string, subject: { examCode: string; slug: string }, variant: string | null): Promise<boolean | null> {
  const goals = await prisma.goal.findMany({ where: { userId, active: true }, select: { examCode: true, subjectSlug: true, variant: true } });
  if (!goals.length) return null;
  return goals.some((g) => g.examCode === subject.examCode && (!g.subjectSlug || g.subjectSlug === subject.slug) && (!variant || !g.variant || g.variant === variant));
}

/** Toshkent kuni / oyida boshlangan (tashlab ketilmagan) urinishlar soni. */
const usedSince = (userId: string, kind: string, from: Date, now: Date) =>
  prisma.attempt.count({ where: { userId, kind, status: { not: 'abandoned' }, startedAt: { gte: from, lte: now } } });

/**
 * Testni boshlash mumkinmi. Daraja testi — Pro yoki maqsad imtihoni bo'yicha har doim (maqsad hali yo'q bo'lsa ham);
 * boshqa yo'nalishning daraja testi tekin foydalanuvchiga — `pro_required` (ikkinchi yo'nalish Pro).
 */
export async function canStartTest(user: TierUser, test: StartTest, planItem: { date: string; goal: { createdAt: Date } } | null, now = new Date()): Promise<StartCheck> {
  const pro = await hasExamPro(user, test.subject?.examCode, now);
  if (test.kind === 'diagnostic') {
    if (pro || !test.subject) return { ok: true };
    return (await matchesActiveGoal(user.id, test.subject, test.variant ?? null)) === false ? { ok: false, reason: 'pro_required' } : { ok: true };
  }
  if (pro) return { ok: true };
  // qattiq paywall: daraja testidan boshqa hamma narsa — shu imtihon Pro'si (bot testlari ham shu yerdan o'tadi)
  if (settings.bool('paywall.hard')) return { ok: false, reason: 'pro_required' };
  if (test.pro) return { ok: false, reason: 'pro_required' };
  // shaxsiy reja — Pro: reja elementi orqali boshlash tekin foydalanuvchiga yopiq
  if (planItem) return { ok: false, reason: 'pro_required' };
  if (test.kind === 'mock') {
    const limit = settings.num('free.mocksPerMonth');
    if (limit <= 0 || (await usedSince(user.id, 'mock', tashkentDayStartOf(`${tashkentMonth(now)}-01`), now)) >= limit) return { ok: false, reason: 'mock_limit' };
  }
  if (test.kind === 'practice') {
    const limit = settings.num('free.practicePerDay');
    if (limit <= 0 || (await usedSince(user.id, 'practice', tashkentDayStartOf(tashkentToday(now)), now)) >= limit) return { ok: false, reason: 'practice_limit' };
  }
  return { ok: true };
}
