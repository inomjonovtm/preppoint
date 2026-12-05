import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { CheckoutRes, Lang, OrderStatus, OrderStatusRes, PaidTier, PayProvider, PaymentReceipt, PlanId, PremiumPlan, PremiumPlansRes } from '@marra/shared';
import { badRequest, notFound, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { appLink, createStarsInvoice, setStarSubscriptionCanceled } from '../../bot/bot';
import { findStarsContract, getSubscriptionInfo, planDays, planPrice } from '../../services/subscription';
import { createOrder, enabledProviders, payUrl, planUzs, providerOpen, providerReady } from '../../services/payments';
import { loadSettings } from '../../services/settings';
import { prisma } from '../../db';
import { track } from '../../services/events';
import { currentUser } from './me';

const PROVIDERS: PayProvider[] = ['stars', 'click', 'payme', 'uzum'];
/** Eski klientlar 'plus' yuborishi mumkin — har doim Pro. */
const tierZ = z.enum(['plus', 'pro']).transform((): PaidTier => 'pro');
const planZ = z.enum(['monthly', 'yearly']);

function plan(tier: PaidTier, id: PlanId): PremiumPlan {
  const prices = Object.fromEntries(PROVIDERS.map((p) => [p, planPrice(p, tier, id)])) as Record<PayProvider, number>;
  const monthly = planPrice('stars', tier, 'monthly');
  const saving = id === 'yearly' ? Math.max(0, Math.round((1 - prices.stars / ((monthly * 365) / 30)) * 100)) : 0;
  return { tier, id, prices, stars: prices.stars, uzs: planUzs(id, tier), days: planDays(id), recurring: id === 'monthly', savingPercent: saving };
}

const DAY_MS = 86_400_000;

/** O'yinchining oxirgi to'lovlari — obuna sahifasidagi cheklar. */
export async function userReceipts(userId: string, take = 20): Promise<PaymentReceipt[]> {
  const rows = await prisma.payment.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take,
    include: { subscription: { select: { expiresAt: true } } },
  });
  const seenSub = new Set<string>();
  return rows.map((p) => {
    // bir obunaga bir nechta to'lov (Stars oylik uzaytirish) bo'lsa, tugash sanasi faqat oxirgisiga to'g'ri keladi
    const latest = !!p.subscriptionId && !seenSub.has(p.subscriptionId);
    if (p.subscriptionId) seenSub.add(p.subscriptionId);
    const to = latest && p.subscription && p.plan !== 'bonus' ? p.subscription.expiresAt : null;
    const days = p.plan === 'monthly' || p.plan === 'yearly' ? planDays(p.plan) : 0;
    const prefix = `${p.provider}:`;
    return {
      id: p.id,
      number: p.id.slice(-8).toUpperCase(),
      createdAt: p.createdAt.toISOString(),
      provider: p.provider as PayProvider,
      tier: 'pro',
      plan: p.plan,
      amount: p.amount,
      currency: p.currency === 'XTR' ? 'XTR' : 'UZS',
      status: p.status === 'refunded' ? 'refunded' : 'paid',
      refundedAt: p.refundedAt?.toISOString() ?? null,
      periodFrom: to && days ? new Date(to.getTime() - days * DAY_MS).toISOString() : null,
      periodTo: to?.toISOString() ?? null,
      txId: p.providerTxId.startsWith(prefix) ? p.providerTxId.slice(prefix.length) : p.providerTxId,
    };
  });
}

export async function premiumRoutes(app: FastifyInstance) {
  app.get('/premium/plans', async (req): Promise<PremiumPlansRes> => {
    await loadSettings();
    return {
      plans: [plan('pro', 'monthly'), plan('pro', 'yearly')],
      subscription: await getSubscriptionInfo(req.userId),
      features: [
        // kalitlar klientda tarjima qilinadi: apps/web/src/screens/Pro.tsx
        { key: 'diagnostic', min: 'free' },
        { key: 'plan_week', min: 'free' },
        { key: 'mock_month', min: 'free' },
        { key: 'plan_full', min: 'pro' },
        { key: 'mock_unlimited', min: 'pro' },
        { key: 'explanations', min: 'pro' },
        { key: 'ai_review', min: 'pro' },
        { key: 'stats_full', min: 'pro' },
      ],
      providers: enabledProviders((await currentUser(req)).telegramId),
      receipts: await userReceipts(req.userId),
    };
  });

  /** Stars hisob-havolasi: oylik — subscription_period bilan (30 kun), yillik — bir martalik. */
  app.post('/premium/invoice', async (req) => {
    const { plan, tier } = z.object({ plan: planZ, tier: tierZ.default('pro') }).parse(req.body);
    if (!(await hit(req.userId, 'payment'))) throw rateLimited();
    await loadSettings();
    if (!providerReady('stars')) throw badRequest("Stars orqali to'lov vaqtincha o'chirilgan");
    const user = await currentUser(req);
    if (plan === 'monthly') {
      const cur = await findStarsContract(user.id);
      if (cur) {
        // eski Plus shartnomasi (endi Pro hisoblanadi) → yangi Pro: ruxsat; eskisining avto-yangilanishi Pro to'lovi
        // haqiqatan o'tgandan keyin to'xtatiladi (bot: successful_payment)
        if (cur.tier === 'pro') throw badRequest('Sizda faol oylik obuna bor');
      }
    }
    const invoiceLink = await createStarsInvoice(user.id, plan, user.language as Lang, tier);
    track(user.id, 'payment_started', { plan, tier, provider: 'stars' });
    return { invoiceLink };
  });

  /** Click / Payme / Uzum: buyurtma yaratiladi va to'lov sahifasi havolasi qaytadi (bir martalik xarid). */
  app.post('/premium/checkout', async (req): Promise<CheckoutRes> => {
    const { plan, provider, tier } = z.object({ plan: planZ, tier: tierZ.default('pro'), provider: z.enum(['click', 'payme', 'uzum']) }).parse(req.body);
    if (!(await hit(req.userId, 'payment'))) throw rateLimited();
    await loadSettings();
    const user = await currentUser(req);
    if (!providerOpen(provider, user.telegramId)) throw badRequest("Bu to'lov usuli hozircha mavjud emas");
    const order = await createOrder(req.userId, plan, provider, tier);
    track(req.userId, 'payment_started', { plan, tier, provider });
    return { orderId: order.id, payUrl: payUrl(order, appLink(), user.language), amount: order.amount };
  });

  app.get('/premium/orders/:id', async (req): Promise<OrderStatusRes> => {
    const { id } = z.object({ id: z.string().min(1).max(64) }).parse(req.params);
    const o = await prisma.paymentOrder.findUnique({ where: { id }, select: { id: true, userId: true, status: true } });
    if (!o || o.userId !== req.userId) throw notFound();
    return { orderId: o.id, status: o.status as OrderStatus };
  });

  app.post('/premium/cancel', async (req) => {
    const user = await currentUser(req);
    const c = await findStarsContract(user.id);
    if (!c || !c.telegramChargeId) throw badRequest("Faol Stars obunasi yo'q");
    await setStarSubscriptionCanceled(user.telegramId, c.telegramChargeId, true);
    await prisma.subscription.update({ where: { id: c.id }, data: { status: 'cancelled_active', autoRenew: false } });
    track(user.id, 'subscription_cancelled');
    return getSubscriptionInfo(user.id);
  });

  app.post('/premium/resume', async (req) => {
    const user = await currentUser(req);
    const c = await findStarsContract(user.id);
    if (!c || !c.telegramChargeId || c.status !== 'cancelled_active') throw badRequest("Qayta yoqiladigan obuna yo'q");
    await setStarSubscriptionCanceled(user.telegramId, c.telegramChargeId, false);
    await prisma.subscription.update({ where: { id: c.id }, data: { status: 'active', autoRenew: true } });
    track(user.id, 'subscription_resumed');
    return getSubscriptionInfo(user.id);
  });
}
