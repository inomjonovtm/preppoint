import { tashkentDayStart } from '@marra/shared';
import { prisma } from '../db';
import { log } from '../lib/log';
import { DAY_MS } from '../lib/util';
import { settings } from './settings';
import { grantBonusDays } from './subscription';
import { track } from './events';

/**
 * Yangi foydalanuvchiga sovg'a Pro (admin panel → Sozlamalar → «Yangi foydalanuvchiga sovg'a Pro»).
 *  - Faqat birinchi ro'yxatdan o'tishda (Mini App yoki bot — qaysi biri birinchi bo'lsa), bir marta.
 *  - Bir martalik kafolati — `welcome_grants` jadvalidagi Telegram ID kaliti: parallel so'rovlar ham,
 *    hisob o'chirilib qayta yaratilishi ham ikkinchi sovg'a bermaydi.
 *  - Kunlar boshqa bonuslar kabi qo'shiladi (`grantBonusDays` → mavjud muddat qisqarmaydi, uzayadi).
 */

/** Hozir sovg'a beriladimi va necha kun. 0 — o'chiq yoki aksiya oynasidan tashqarida. */
export function welcomeDays(now = new Date()): number {
  if (!settings.bool('welcome.enabled')) return 0;
  const days = Math.max(0, Math.floor(settings.num('welcome.days')));
  if (!days) return 0;
  const from = tashkentDayStart(settings.str('welcome.startsAt'));
  if (from && now < from) return 0;
  const to = tashkentDayStart(settings.str('welcome.endsAt'));
  // tugash sanasi ham kiradi: shu kunning oxirigacha
  if (to && now.getTime() >= to.getTime() + DAY_MS) return 0;
  return days;
}

export interface WelcomeOutcome {
  days: number;
  until: Date;
}

/**
 * Yangi yaratilgan hisobga sovg'a beradi (bitta tranzaksiya). Qaytaradi: berilgan bo'lsa natija, aks holda null
 * (o'chiq, aksiyadan tashqarida yoki shu Telegram ID allaqachon olgan).
 */
export async function grantWelcomePro(user: { id: string; telegramId: bigint }, now = new Date()): Promise<WelcomeOutcome | null> {
  const days = welcomeDays(now);
  if (!days) return null;
  const out = await prisma.$transaction(async (tx) => {
    // birinchi bo'lib «band qilinadi»: ON CONFLICT DO NOTHING — ikkinchi urinish tranzaksiyani buzmay 0 qaytaradi
    const ins = await tx.welcomeGrant.createMany({ data: [{ telegramId: user.telegramId, userId: user.id, days, tier: 'pro', expiresAt: now }], skipDuplicates: true });
    if (!ins.count) return null;
    const until = await grantBonusDays(user.id, days, 'welcome', tx, 'pro');
    await tx.welcomeGrant.update({ where: { telegramId: user.telegramId }, data: { expiresAt: until } });
    return { days, until };
  });
  if (out) track(user.id, 'welcome_pro', { days });
  return out;
}

/** Ro'yxatdan o'tishni hech qachon buzmaydi: xato bo'lsa log va null. */
export async function safeGrantWelcomePro(user: { id: string; telegramId: bigint }): Promise<WelcomeOutcome | null> {
  try {
    return await grantWelcomePro(user);
  } catch (err) {
    log.error({ err, userId: user.id }, 'welcome pro grant failed');
    return null;
  }
}

/** Foydalanuvchining hali tugamagan sovg'a Pro si (ilova kartasi va bot xabari uchun). Xato bo'lsa — null. */
export async function activeWelcomeGift(userId: string, now = new Date()): Promise<{ days: number; expiresAt: Date } | null> {
  try {
    const g = await prisma.welcomeGrant.findUnique({ where: { userId }, select: { days: true, expiresAt: true } });
    return g && g.expiresAt > now ? g : null;
  } catch {
    return null;
  }
}

/**
 * Bosh sahifa kartasi uchun: hali tugamagan yoki yaqinda (14 kun ichida) tugagan sovg'a.
 * Tugagan bo'lsa ilova bir marta «Sovg'a tugadi — nima qoldi, nima yopildi» kartasini ko'rsatadi,
 * shunda o'yinchi jimgina «faqat bot» holatiga tushib qolmaydi.
 */
export const WELCOME_ENDED_WINDOW_DAYS = 14;
export async function recentWelcomeGift(userId: string, now = new Date()): Promise<{ days: number; expiresAt: Date } | null> {
  try {
    const g = await prisma.welcomeGrant.findUnique({ where: { userId }, select: { days: true, expiresAt: true } });
    return g && g.expiresAt.getTime() > now.getTime() - WELCOME_ENDED_WINDOW_DAYS * DAY_MS ? g : null;
  } catch {
    return null;
  }
}
