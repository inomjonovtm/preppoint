import { isProExam, priceKey, type LocalPayProvider, type PaidTier, type PayProvider, type PlanId, type ProExam } from '@marra/shared';
import type { PaymentOrder } from '@prisma/client';
import { prisma } from '../db';
import { log } from '../lib/log';
import { addDays } from '../lib/util';
import { publishControl } from '../redis';
import { asTier, examPrice, extendExamPass, extendPremium, extraExamDiscountPct, markRefunded, planDays, planPrice, proLabel } from './subscription';
import { settings } from './settings';
import { track } from './events';
import { notify } from './notifications';

/**
 * Mahalliy to'lovlar (Click / Payme / Uzum): bir martalik xarid (30 yoki 365 kun Premium).
 * Oqim: klient buyurtma yaratadi → to'lov tizimi sahifasida to'laydi → tizim bizning webhook'ni chaqiradi
 * (api/routes/pay.ts) → `completeOrder` Premium'ni uzaytiradi. Hammasi idempotent.
 *
 * Imtihon bo'yicha Pro (2026-12-06): buyurtma `data.exam` (sat | ielts | cefr) va `data.discountPct` ni saqlaydi; summa
 * serverda hisoblanadi (qo'shimcha imtihon chegirmasi bilan). To'langach shu imtihon Pro'si uzayadi. `data.exam` yo'q
 * eski buyurtmalar (to'lov yo'lida qolganlari) — avvalgidek umumiy Pro. Payme / Click / Uzum protokoli o'zgarmagan.
 */

/** Buyurtmadagi imtihon (eski buyurtmalarda yo'q — null). */
export function orderExam(o: Pick<PaymentOrder, 'data'>): ProExam | null {
  const e = (o.data as { exam?: unknown } | null)?.exam;
  return isProExam(e) ? e : null;
}
const orderDiscount = (o: Pick<PaymentOrder, 'data'>): number => Number((o.data as { discountPct?: unknown } | null)?.discountPct) || 0;

export const LOCAL_PROVIDERS: LocalPayProvider[] = ['click', 'payme', 'uzum'];

/**
 * Saytda (landing, Premium, shartlar) ko'rsatiladigan so'mdagi narx — mahalliy usullardagi eng arzoni.
 * Qaysi usullar hisobga olinadi (birinchi bo'sh bo'lmagani): ishga tayyor (yoqilgan + kalitlar) →
 * yoqilgan → narxi admin panelda o'zgartirilgan → hammasi. Shunda admin qaysi usulning narxini tahrirlasa ham
 * (hali birortasi ulanmagan bo'lsa ham) sayt o'sha narxni ko'rsatadi, boshqa usulning standart narxini emas.
 */
export function displayProviders(tier: PaidTier, plan: PlanId): LocalPayProvider[] {
  const ready = LOCAL_PROVIDERS.filter((p) => providerOpen(p));
  if (ready.length) return ready;
  const enabled = LOCAL_PROVIDERS.filter((p) => settings.bool(`pay.${p}.enabled`));
  if (enabled.length) return enabled;
  const edited = LOCAL_PROVIDERS.filter((p) => settings.isSet(priceKey(p, tier, plan)));
  return edited.length ? edited : LOCAL_PROVIDERS;
}

/** Mahalliy to'lov usullaridagi eng arzon narx (so'm) — ro'yxatda «…dan» ko'rsatish uchun. */
export function planUzs(plan: PlanId, tier: PaidTier = 'pro'): number {
  return Math.min(...displayProviders(tier, plan).map((p) => planPrice(p, tier, plan)));
}

/** To'lov usuli yoqilgan va kalitlari to'ldirilganmi. */
export function providerReady(p: PayProvider): boolean {
  if (!settings.bool(`pay.${p}.enabled`)) return false;
  if (p === 'stars') return true;
  if (p === 'click') return !!settings.str('pay.click.serviceId') && !!settings.str('pay.click.merchantId') && !!settings.str('pay.click.secretKey');
  if (p === 'payme') return !!settings.str('pay.payme.merchantId') && !!settings.str('pay.payme.key');
  return !!settings.str('pay.uzum.serviceId') && !!settings.str('pay.uzum.login') && !!settings.str('pay.uzum.password');
}

/** Payme test rejimi: faqat admin panelda yozilgan sinovchilar (test kartasi bilan begona odam tekin obuna olmasin). */
export function paymeTester(telegramId: bigint | string): boolean {
  return settings.str('pay.payme.testers').split(/[\s,;]+/).includes(String(telegramId));
}

/** Shu foydalanuvchiga taklif qilish mumkinmi. Foydalanuvchi berilmasa (landing, bot, shartlar) — hammaga ochiqmi. */
export function providerOpen(p: PayProvider, telegramId?: bigint | string): boolean {
  if (!providerReady(p)) return false;
  if (p !== 'payme' || !settings.bool('pay.payme.test')) return true;
  return telegramId !== undefined && paymeTester(telegramId);
}

export function enabledProviders(telegramId?: bigint | string): PayProvider[] {
  return (['stars', ...LOCAL_PROVIDERS] as PayProvider[]).filter((p) => providerOpen(p, telegramId));
}

export function payUrl(order: Pick<PaymentOrder, 'id' | 'provider' | 'amount'>, returnUrl: string, lang = 'uz'): string {
  const tiyin = order.amount * 100;
  if (order.provider === 'payme') {
    const raw = `m=${settings.str('pay.payme.merchantId')};ac.order_id=${order.id};a=${tiyin};l=${lang === 'ru' || lang === 'en' ? lang : 'uz'};c=${returnUrl}`;
    return `${settings.bool('pay.payme.test') ? 'https://test.paycom.uz' : 'https://checkout.paycom.uz'}/${Buffer.from(raw).toString('base64')}`;
  }
  if (order.provider === 'click') {
    const q = new URLSearchParams({
      service_id: settings.str('pay.click.serviceId'),
      merchant_id: settings.str('pay.click.merchantId'),
      amount: String(order.amount),
      transaction_param: order.id,
      return_url: returnUrl,
    });
    return `https://my.click.uz/services/pay?${q}`;
  }
  const q = new URLSearchParams({ serviceId: settings.str('pay.uzum.serviceId'), order_id: order.id, amount: String(tiyin) });
  return `https://www.uzumbank.uz/open-service?${q}`;
}

export async function createOrder(userId: string, plan: PlanId, provider: LocalPayProvider, exam: ProExam, tier: PaidTier = 'pro'): Promise<PaymentOrder> {
  if (!isProExam(exam)) throw new Error(`invalid exam ${String(exam)}`);
  // eski to'lanmagan buyurtmalar bekor qilinadi (bitta foydalanuvchi — bitta ochiq buyurtma)
  await prisma.paymentOrder.updateMany({ where: { userId, status: 'pending', state: 0, providerTxId: null }, data: { status: 'cancelled' } });
  // summa doim serverda: shu usul narxi − qo'shimcha imtihon chegirmasi (bo'lsa)
  const discountPct = await extraExamDiscountPct(userId, exam);
  const amount = examPrice(provider, plan, discountPct);
  return prisma.paymentOrder.create({ data: { userId, plan, tier, provider, amount, data: { prepareId: Math.floor(Math.random() * 2_000_000_000), exam, discountPct, basePrice: planPrice(provider, tier, plan) } } });
}

/**
 * Buyurtma to'landi: Premium uzayadi, payments va subscriptions ga yozuv tushadi.
 * Takroriy chaqiruv xavfsiz (allaqachon to'langan bo'lsa hech narsa o'zgarmaydi).
 */
export async function completeOrder(orderId: string, txId: string): Promise<PaymentOrder> {
  const res = await prisma.$transaction(async (tx) => {
    // qator qulflanadi: bir vaqtda kelgan bekor qilish (cancelOrder) yoki ikkinchi «perform» shu tranzaksiya tugashini kutadi
    await tx.$queryRaw`SELECT id FROM payment_orders WHERE id = ${orderId} FOR UPDATE`;
    const order = await tx.paymentOrder.findUniqueOrThrow({ where: { id: orderId } });
    if (order.status === 'paid') return { order, fresh: false, until: null as Date | null };
    if (order.status !== 'pending') throw new Error(`order ${orderId} is ${order.status}`);
    const plan = order.plan as PlanId;
    const tier = asTier(order.tier);
    const days = planDays(plan);
    // eski (imtihonsiz) buyurtma — umumiy Pro
    const exam = orderExam(order);
    const sub = await tx.subscription.create({
      data: { userId: order.userId, provider: order.provider, plan, tier, status: 'active', expiresAt: addDays(new Date(), days), autoRenew: false, days, exam },
    });
    const pay = await tx.payment.create({
      data: {
        userId: order.userId,
        subscriptionId: sub.id,
        provider: order.provider,
        providerTxId: `${order.provider}:${txId}`,
        plan,
        tier,
        amount: order.amount,
        currency: 'UZS',
        status: 'paid',
        exam,
        rawPayload: { orderId: order.id, txId, exam, discountPct: orderDiscount(order) },
      },
    });
    const until = exam ? await extendExamPass(tx, order.userId, exam, days) : await extendPremium(tx, order.userId, days, tier);
    await tx.subscription.update({ where: { id: sub.id }, data: { expiresAt: until } });
    const updated = await tx.paymentOrder.update({ where: { id: order.id }, data: { status: 'paid', providerTxId: txId, paymentId: pay.id, performTime: order.performTime ?? new Date() } });
    return { order: updated, fresh: true, until };
  });
  if (res.fresh && res.until) {
    const { order } = res;
    const exam = orderExam(order);
    track(order.userId, 'payment_completed', { plan: order.plan, tier: order.tier, provider: order.provider, uzs: order.amount, exam, discountPct: orderDiscount(order) });
    try {
      await publishControl({ type: 'user_updated', userId: order.userId });
      await notify({ userId: order.userId, kind: 'payment_success', text: 'payment_success', params: { until: res.until.toISOString().slice(0, 10), tier: proLabel(exam) }, openApp: { label: 'btn_open' } });
    } catch (err) {
      log.warn({ err, orderId }, 'post-payment effects failed');
    }
  }
  return res.order;
}

/**
 * To'lanmagan buyurtmani bekor qilish. Faqat `pending` buyurtma bekor bo'ladi (shartli yangilash): shu orada to'lov
 * o'tib ulgurgan bo'lsa hech narsa o'zgarmaydi va joriy (`paid`) buyurtma qaytadi — chaqiruvchi `refundOrder` ga o'tishi kerak.
 */
export async function cancelOrder(orderId: string, data: { state?: number; reason?: number | null } = {}): Promise<PaymentOrder> {
  await prisma.paymentOrder.updateMany({ where: { id: orderId, status: 'pending' }, data: { status: 'cancelled', cancelTime: new Date(), ...data } });
  return prisma.paymentOrder.findUniqueOrThrow({ where: { id: orderId } });
}

/** To'langan buyurtmani qaytarish: Premium muddati qisqaradi. */
export async function refundOrder(orderId: string, data: { state?: number; reason?: number | null } = {}): Promise<PaymentOrder> {
  const order = await prisma.paymentOrder.findUniqueOrThrow({ where: { id: orderId } });
  if (order.status === 'refunded') return order;
  if (order.paymentId) {
    const r = await markRefunded(order.paymentId);
    if (r) {
      track(r.userId, 'payment_refunded', { by: order.provider });
      await publishControl({ type: 'user_updated', userId: r.userId }).catch(() => undefined);
    }
  }
  return prisma.paymentOrder.update({ where: { id: orderId }, data: { status: 'refunded', cancelTime: new Date(), ...data } });
}
