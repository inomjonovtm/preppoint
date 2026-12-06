import type { RedeemPromoRes } from '@marra/shared';
import { prisma } from '../db';
import { badRequest, notFound } from '../lib/errors';
import { grantBonusDays } from './subscription';
import { track } from './events';

/** Promokod: Pro kunlari (Davra'dagi mexanizm; kosmetika va XP mukofotlari PrepPoint'da yo'q). */
export async function redeemPromo(userId: string, rawCode: string): Promise<RedeemPromoRes> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) throw badRequest("Promokod noto'g'ri");
  return prisma.$transaction(async (tx) => {
    const promo = await tx.promoCode.findFirst({ where: { code: { equals: code, mode: 'insensitive' } } });
    if (!promo || !promo.isActive || promo.rewardType !== 'premium_days') throw notFound('Promokod topilmadi');
    if (promo.expiresAt && promo.expiresAt < new Date()) throw badRequest('Promokod muddati tugagan');
    const used = await tx.promoRedemption.findUnique({ where: { promoId_userId: { promoId: promo.id, userId } } });
    if (used) throw badRequest('Siz bu promokoddan foydalangansiz');
    // atomik limit tekshiruvi
    const inc = await tx.promoCode.updateMany({ where: { id: promo.id, usedCount: { lt: promo.maxUses } }, data: { usedCount: { increment: 1 } } });
    if (!inc.count) throw badRequest('Promokod limiti tugagan');
    await tx.promoRedemption.create({ data: { promoId: promo.id, userId } });
    await grantBonusDays(userId, promo.rewardValue, 'promo', tx);
    track(userId, 'promo_redeemed', { code });
    return { reward: { type: 'premium_days', days: promo.rewardValue } };
  });
}
