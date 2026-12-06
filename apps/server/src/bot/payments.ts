import type { Bot } from 'grammy';
import { discountedPrice, isLang, isProExam, type Lang, type PaidTier, type PlanId, type ProExam } from '@marra/shared';
import { config } from '../config';
import { prisma } from '../db';
import { log } from '../lib/log';
import { publishControl } from '../redis';
import { applyStarsPayment, asTier, markRefunded, planStars, proLabel } from '../services/subscription';
import { track } from '../services/events';
import { notify } from '../services/notifications';
import { botText, fillText } from '../services/botContent';
import type { BotTextKey } from './texts';

/**
 * Telegram Stars to'lovi — Davra `bot/bot.ts` dagi ishlovchilar va API funksiyalari, mantig'i o'zgarishsiz
 * (docs/PAYMENT_PORT.md). Farq: `checkAchievements` chaqiruvi yo'q; invoys narxi nomi «PrepPoint Pro».
 */

const t = (lang: Lang, key: BotTextKey, params?: Record<string, string | number>) => fillText(botText(lang, key), params);

interface InvoicePayload {
  u: string; // user id
  p: PlanId;
  /** daraja: har doim pro */
  t?: PaidTier;
  /** Imtihon Pro'si (sat | ielts | cefr); eski invoyslarda yo'q — umumiy Pro. */
  e?: ProExam;
  /** Invoys yaratilganda qo'llangan qo'shimcha imtihon chegirmasi, % (summa shu bilan hisoblangan). */
  d?: number;
  n: string; // nonce
}

export function parseInvoicePayload(s: string): InvoicePayload | null {
  try {
    const p = JSON.parse(s) as InvoicePayload;
    if (p.e !== undefined && !isProExam(p.e)) return null;
    if (p.d !== undefined && !(Number.isInteger(p.d) && p.d >= 0 && p.d <= 90)) return null;
    if (typeof p.u === 'string' && (p.p === 'monthly' || p.p === 'yearly')) return p;
  } catch {
    /* noop */
  }
  return null;
}

/** Invoys summasi (Stars): narx − invoysdagi chegirma. Payload'ni faqat server yaratadi (createInvoiceLink). */
export const invoiceStars = (p: Pick<InvoicePayload, 'p' | 't' | 'd'>): number => discountedPrice(planStars(p.p, asTier(p.t)), p.d ?? 0, true);

/** pre_checkout_query (10 soniya ichida javob), successful_payment, refunded_payment — hech qachon to'silmaydi. */
export function setupPaymentHandlers(b: Bot): void {
  b.on('pre_checkout_query', async (ctx) => {
    const q = ctx.preCheckoutQuery;
    try {
      const payload = parseInvoicePayload(q.invoice_payload);
      const user = payload && (await prisma.user.findUnique({ where: { id: payload.u } }));
      const ok =
        !!payload &&
        !!user &&
        user.telegramId === BigInt(q.from.id) &&
        !user.isBanned &&
        q.currency === 'XTR' &&
        q.total_amount === invoiceStars(payload);
      if (ok) await ctx.answerPreCheckoutQuery(true);
      else await ctx.answerPreCheckoutQuery(false, { error_message: botText(isLang(user?.language) ? user.language : 'uz', 'precheckout_error') });
    } catch (err) {
      log.error({ err }, 'pre_checkout failed');
      await ctx.answerPreCheckoutQuery(false, { error_message: botText('uz', 'precheckout_error') }).catch(() => {});
    }
  });

  b.on('message:successful_payment', async (ctx) => {
    const sp = ctx.message.successful_payment;
    const payload = parseInvoicePayload(sp.invoice_payload);
    if (!payload) {
      log.error({ payload: sp.invoice_payload }, 'unknown invoice payload');
      return;
    }
    const user = await prisma.user.findUnique({ where: { id: payload.u } });
    if (!user || user.telegramId !== BigInt(ctx.from.id)) {
      log.error({ payload }, 'payment user mismatch');
      return;
    }
    const outcome = await applyStarsPayment({
      userId: user.id,
      tier: asTier(payload.t),
      plan: payload.p,
      exam: payload.e ?? null,
      discountPct: payload.d ?? 0,
      chargeId: sp.telegram_payment_charge_id,
      amount: sp.total_amount,
      currency: sp.currency,
      isRecurring: !!sp.is_recurring,
      isFirstRecurring: !!sp.is_first_recurring,
      subscriptionExpiresAt: sp.subscription_expiration_date ? new Date(sp.subscription_expiration_date * 1000) : null,
      raw: sp,
    });
    if (outcome.duplicate) return;
    // eski oylik shartnoma (Plus davridan) — yangi Pro to'lovi o'tgach avto-yangilanishi to'xtatiladi
    if (outcome.superseded) {
      const old = outcome.superseded;
      try {
        await setStarSubscriptionCanceled(user.telegramId, old.telegramChargeId, true);
        await prisma.subscription.update({ where: { id: old.id }, data: { status: 'cancelled_active', autoRenew: false } });
      } catch (err) {
        log.error({ err, userId: user.id, subscriptionId: old.id }, 'cancel superseded stars subscription failed');
      }
    }
    track(user.id, 'payment_completed', { plan: payload.p, tier: asTier(payload.t), stars: sp.total_amount, renewal: outcome.renewal, exam: payload.e ?? null, discountPct: payload.d ?? 0 });
    await publishControl({ type: 'user_updated', userId: user.id });
    const until = outcome.premiumUntil.toISOString().slice(0, 10);
    await notify({ userId: user.id, kind: 'payment_success', text: outcome.renewal ? 'payment_renewed' : 'payment_success', params: { until, tier: proLabel(payload.e) }, openApp: { label: 'btn_open' } });
  });

  // Telegram tomonidan qaytarilgan to'lov (Bot API 7.10+)
  b.on('message:refunded_payment', async (ctx) => {
    const rp = ctx.message.refunded_payment;
    const pay = await prisma.payment.findUnique({ where: { providerTxId: rp.telegram_payment_charge_id } });
    if (pay) {
      await markRefunded(pay.id);
      track(pay.userId, 'payment_refunded', { by: 'telegram' });
      await publishControl({ type: 'user_updated', userId: pay.userId });
    }
  });
}

// ───────────────────────── Stars to'lov API ─────────────────────────

let current: () => Bot | null = () => null;
/** bot.ts joriy botni beradi (token admin paneldan almashishi mumkin). */
export function setPaymentBot(get: () => Bot | null): void {
  current = get;
}

export async function createStarsInvoice(userId: string, plan: PlanId, lang: Lang, tier: PaidTier, exam: ProExam, discountPct: number): Promise<string> {
  const b = current();
  if (!b) throw new Error('BOT_TOKEN sozlanmagan');
  if (!isProExam(exam)) throw new Error('invalid exam');
  // payload ≤ 128 bayt: {"u":<cuid>,"p":"monthly","t":"pro","e":"ielts","d":30,"n":<8>} ≈ 95
  const payload: InvoicePayload = { u: userId, p: plan, t: tier, e: exam, d: discountPct, n: Math.random().toString(36).slice(2, 10) };
  const amount = invoiceStars(payload);
  const name = proLabel(exam);
  return b.api.raw.createInvoiceLink({
    title: t(lang, plan === 'monthly' ? 'invoice_title_monthly' : 'invoice_title_yearly', { tier: name }).slice(0, 32),
    description: t(lang, 'invoice_desc_pro').slice(0, 255),
    payload: JSON.stringify(payload),
    currency: 'XTR',
    prices: [{ label: `PrepPoint ${name}`, amount }],
    ...(plan === 'monthly' ? { subscription_period: config.STARS_SUBSCRIPTION_PERIOD_SEC } : {}),
  });
}

export async function setStarSubscriptionCanceled(telegramUserId: bigint, chargeId: string, canceled: boolean): Promise<void> {
  const b = current();
  if (!b) throw new Error('BOT_TOKEN sozlanmagan');
  await b.api.raw.editUserStarSubscription({ user_id: Number(telegramUserId), telegram_payment_charge_id: chargeId, is_canceled: canceled });
}

/**
 * Foydalanuvchining faol Stars obunasidagi avto-yangilanishni to'xtatadi (ban yoki admin obunani bekor qilganda):
 * aks holda Telegram undan har oy pul yechishda davom etadi. Xato tashlamaydi — natijani qaytaradi.
 */
export async function stopStarsRenewal(userId: string): Promise<boolean> {
  try {
    // imtihon bo'yicha Pro: bir nechta oylik shartnoma bo'lishi mumkin — hammasi to'xtatiladi
    const list = await prisma.subscription.findMany({
      where: { userId, provider: 'stars', plan: 'monthly', telegramChargeId: { not: null }, autoRenew: true },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { telegramId: true } } },
    });
    let stopped = false;
    for (const c of list) {
      if (!c.telegramChargeId) continue;
      try {
        await setStarSubscriptionCanceled(c.user.telegramId, c.telegramChargeId, true);
        await prisma.subscription.update({ where: { id: c.id }, data: { autoRenew: false, ...(c.status === 'active' ? { status: 'cancelled_active' } : {}) } });
        stopped = true;
      } catch (err) {
        log.warn({ err, userId, subscriptionId: c.id }, 'stop stars renewal failed');
      }
    }
    return stopped;
  } catch (err) {
    log.warn({ err, userId }, 'stop stars renewal failed');
    return false;
  }
}

export async function refundStars(telegramUserId: bigint, chargeId: string): Promise<void> {
  const b = current();
  if (!b) throw new Error('BOT_TOKEN sozlanmagan');
  await b.api.raw.refundStarPayment({ user_id: Number(telegramUserId), telegram_payment_charge_id: chargeId });
}
