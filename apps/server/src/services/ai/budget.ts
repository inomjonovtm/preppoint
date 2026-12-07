import type { AppConfig } from '@marra/shared';
import { tashkentDayStartOf, tashkentMonth, tashkentToday } from '@marra/shared';
import { prisma } from '../../db';
import { settings } from '../settings';

export type SpendCheck = 'ok' | 'free' | 'off' | 'no_key' | 'daily' | 'budget';

/** AI baholashga ruxsat: Pro, yoqilgan, kalit bor, kunlik limit va oylik budjet ichida. */
export async function canSpend(userId: string, isPro: boolean, kind: 'writing' | 'speaking', now = new Date()): Promise<SpendCheck> {
  if (!isPro) return 'free';
  if (!settings.bool('ai.enabled')) return 'off';
  if (!settings.str('ai.anthropicKey') || (kind === 'speaking' && !settings.str('ai.sttKey'))) return 'no_key';
  const dayStart = tashkentDayStartOf(tashkentToday(now));
  const today = await prisma.aiReview.count({ where: { attempt: { userId }, status: { in: ['queued', 'done', 'failed'] }, createdAt: { gte: dayStart } } });
  if (today >= settings.num('ai.dailyLimit')) return 'daily';
  if ((await monthSpend(now)) >= settings.num('ai.monthlyBudgetUsd')) return 'budget';
  return 'ok';
}

/** Joriy Toshkent oyidagi jami AI xarajati ($). */
export async function monthSpend(now = new Date()): Promise<number> {
  const from = tashkentDayStartOf(`${tashkentMonth(now)}-01`);
  const agg = await prisma.aiUsage.aggregate({ where: { createdAt: { gte: from } }, _sum: { costUsd: true } });
  return agg._sum.costUsd ?? 0;
}

/** AI Speaking imtihonchi ishlay oladimi (rejaga speaking topshirig'ini qo'yish uchun): yoqilgan, ikkala kalit, budjet. */
export async function speakingAvailable(now = new Date()): Promise<boolean> {
  if (!settings.bool('ai.enabled') || !settings.str('ai.anthropicKey') || !settings.str('ai.sttKey')) return false;
  return (await monthSpend(now)) < settings.num('ai.monthlyBudgetUsd');
}

/**
 * AI qismlarining holati (budjet hisobga olinmaydi — u oy oxirida vaqtincha tugashi mumkin, va'da emas):
 * Ustoz Nur va Writing — Anthropic kaliti; Speaking — qo'shimcha nutqni matnga o'giruvchi (STT) kaliti.
 */
export function aiStatus(): NonNullable<AppConfig['ai']> {
  const on = settings.bool('ai.enabled') && !!settings.str('ai.anthropicKey');
  return { tutor: on && settings.num('tutor.chatPerDay') > 0, writing: on, speaking: on && !!settings.str('ai.sttKey') };
}
