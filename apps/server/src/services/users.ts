import type { Me, UserSettings } from '@marra/shared';
import type { User } from '@prisma/client';
import { prisma } from '../db';
import { keys, redis } from '../redis';
import { activeExamPasses, buildSubscriptionInfo, isProUser, passViews, proUntilOf } from './subscription';
import type { TelegramInitUser } from '../auth/initData';
import { recentWelcomeGift, safeGrantWelcomePro } from './welcome';
import { goalSummaries } from './goalSummary';
import { readProfile } from './profile';

export const DEFAULT_SETTINGS: UserSettings = {
  notifications: { reminders: true, premium: true },
};

export function readSettings(raw: unknown): UserSettings {
  const s = (raw ?? {}) as Partial<UserSettings>;
  return { notifications: { ...DEFAULT_SETTINGS.notifications, ...(s.notifications ?? {}) } };
}

/**
 * Telegram ma'lumotlari bilan foydalanuvchini topadi yoki yaratadi. Yangi hisobga sovg'a Pro beriladi
 * (admin sozlamasi `welcome.*`). Parallel ikki so'rov ikkinchi hisob yaratmaydi (telegram_id unique).
 */
export async function findOrCreateTelegramUser(tg: TelegramInitUser): Promise<{ user: User; isNew: boolean }> {
  const telegramId = BigInt(tg.id);
  const existing = await prisma.user.findUnique({ where: { telegramId } });
  if (existing) {
    const user = await prisma.user.update({
      where: { id: existing.id },
      data: { username: tg.username ?? null, firstName: tg.first_name ?? null, lastName: tg.last_name ?? null, lastSeenAt: new Date() },
    });
    return { user, isNew: false };
  }
  try {
    const user = await prisma.user.create({
      data: {
        telegramId,
        username: tg.username ?? null,
        firstName: tg.first_name ?? null,
        lastName: tg.last_name ?? null,
        language: 'uz',
        settings: DEFAULT_SETTINGS as object,
        lastSeenAt: new Date(),
      },
    });
    // yangi foydalanuvchiga sovg'a Pro (admin sozlamasi): muddatlar yangilangan hisob qaytadi
    const gift = await safeGrantWelcomePro(user);
    if (gift) return { user: (await prisma.user.findUnique({ where: { id: user.id } })) ?? user, isNew: true };
    return { user, isNew: true };
  } catch {
    // parallel so'rov allaqachon yaratgan bo'lishi mumkin
    const user = await prisma.user.findUniqueOrThrow({ where: { telegramId } });
    return { user, isNew: false };
  }
}

/** Ban holatini Redis'ga yozadi (har so'rovda tezkor tekshiruv uchun). */
export async function syncBanCache(userId: string, banned: boolean, reason = ''): Promise<void> {
  if (banned) await redis().set(keys.ban(userId), JSON.stringify({ reason }), 'EX', 10 * 365 * 86400);
  else await redis().del(keys.ban(userId));
  await prisma.user.update({ where: { id: userId }, data: { isBanned: banned } });
}

export async function toMe(user: User): Promise<Me> {
  const [subs, gift, goals, passes] = await Promise.all([
    prisma.subscription.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
    recentWelcomeGift(user.id),
    goalSummaries(user.id),
    activeExamPasses(user.id),
  ]);
  const until = proUntilOf(user);
  const pro = isProUser(user);
  return {
    id: user.id,
    telegramId: user.telegramId.toString(),
    firstName: user.firstName,
    fullName: user.fullName,
    phone: user.phone,
    isPro: pro,
    proUntil: pro && until ? until.toISOString() : null,
    proExams: passViews(passes),
    subscription: buildSubscriptionInfo(user, subs),
    onboarded: !!user.onboardedAt,
    settings: readSettings(user.settings),
    profile: readProfile(user.settings),
    goals,
    welcomeGift: gift ? { days: gift.days, expiresAt: gift.expiresAt.toISOString() } : null,
    ban: user.isBanned ? { reason: '', until: null } : null,
    createdAt: user.createdAt.toISOString(),
  };
}
