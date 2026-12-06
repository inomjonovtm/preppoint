import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { PRO_EXAMS, PRO_EXAM_TITLE, isProExam, type CheckoutRes, type MyPaymentsRes, type MyProRow, type MyReceipt, type ProSource, type ExamProStatus, type Lang, type OrderStatus, type OrderStatusRes, type PaidTier, type PayProvider, type PaymentReceipt, type PlanId, type PremiumPlan, type PremiumPlansRes, type ProExam } from '@marra/shared';
import { badRequest, notFound, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { appLink, createStarsInvoice, setStarSubscriptionCanceled } from '../../bot/bot';
import { activeExamPasses, extraExamDiscountPct, extraExamDiscountSetting, findStarsContract, getSubscriptionInfo, isProUser, planDays, planPrice, proUntilOf } from '../../services/subscription';
import { createOrder, enabledProviders, payUrl, planUzs, providerOpen, providerReady } from '../../services/payments';
import { loadSettings } from '../../services/settings';
import { prisma } from '../../db';
import { track } from '../../services/events';
import { currentUser } from './me';

const PROVIDERS: PayProvider[] = ['stars', 'click', 'payme', 'uzum'];
/** Eski klientlar 'plus' yuborishi mumkin — har doim Pro. */
const tierZ = z.enum(['plus', 'pro']).transform((): PaidTier => 'pro');
const planZ = z.enum(['monthly', 'yearly']);
/** Faqat sotiladigan imtihonlar (Milliy sertifikat yo'q). */
const examZ = z.enum(PRO_EXAMS as unknown as [ProExam, ...ProExam[]]);

/** Har imtihon: faol Pro'si, chegirma va Stars oylik shartnomasi. */
async function examStatuses(userId: string): Promise<ExamProStatus[]> {
  const now = new Date();
  const [passes, contracts] = await Promise.all([
    activeExamPasses(userId, now),
    prisma.subscription.findMany({ where: { userId, provider: 'stars', plan: 'monthly', status: { in: ['active', 'cancelled_active'] }, expiresAt: { gt: now }, exam: { not: null } }, orderBy: { createdAt: 'desc' } }),
  ]);
  return Promise.all(
    PRO_EXAMS.map(async (exam) => {
      const pass = passes.find((p) => p.examCode === exam);
      const c = contracts.find((x) => x.exam === exam);
      return { exam, until: pass ? pass.until.toISOString() : null, discountPct: await extraExamDiscountPct(userId, exam, now), stars: c?.telegramChargeId ? { autoRenew: c.status === 'active' && c.autoRenew } : null };
    }),
  );
}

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
      exam: isProExam(p.exam) ? p.exam : null,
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

const ALL_EXAMS = 'Barcha imtihonlar';
const examTitle = (e: string | null | undefined): string => (isProExam(e) ? PRO_EXAM_TITLE[e] : ALL_EXAMS);
const PAY_SOURCES = new Set(['payme', 'click', 'uzum', 'stars']);
const BONUS_SOURCES = new Set(['admin', 'referral', 'promo', 'welcome']);

/** Faol Pro'lar va manbasi: imtihon Pro'lari va umumiy Pro (bo'lsa). */
async function activePro(userId: string, now = new Date()): Promise<MyProRow[]> {
  const [user, passes, subs, center] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { premiumUntil: true, proUntil: true } }),
    activeExamPasses(userId, now),
    prisma.subscription.findMany({ where: { userId, status: { in: ['active', 'cancelled_active'] }, expiresAt: { gt: now } }, orderBy: { createdAt: 'desc' }, select: { provider: true, source: true, exam: true } }),
    prisma.centerProGrant.findFirst({ where: { userId, endsAt: { gt: now } }, select: { id: true } }),
  ]);
  const days = (d: Date) => Math.max(0, Math.ceil((d.getTime() - now.getTime()) / DAY_MS));
  const sourceOf = (exam: string | null): ProSource => {
    const s = subs.find((x) => x.exam === exam);
    if (s && PAY_SOURCES.has(s.provider)) return s.provider as ProSource;
    if (exam === null && center) return 'center';
    if (s?.source && BONUS_SOURCES.has(s.source)) return s.source as ProSource;
    return 'bonus';
  };
  const out: MyProRow[] = [];
  const global = proUntilOf(user);
  if (isProUser(user, now) && global) out.push({ exam: null, examTitle: ALL_EXAMS, until: global.toISOString(), daysLeft: days(global), source: sourceOf(null) });
  for (const p of passes) if (isProExam(p.examCode)) out.push({ exam: p.examCode, examTitle: examTitle(p.examCode), until: p.until.toISOString(), daysLeft: days(p.until), source: sourceOf(p.examCode) });
  return out;
}

/** Profil cheklari: faqat o'z to'lovlari, xom ma'lumot (rawPayload) va to'liq tranzaksiya raqamisiz. */
async function myReceipts(userId: string, cursor: string | undefined, take = 20): Promise<{ items: MyReceipt[]; nextCursor: string | null }> {
  const rows = await prisma.payment.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, subscriptionId: true, provider: true, providerTxId: true, plan: true, exam: true, amount: true, currency: true, status: true, createdAt: true, refundedAt: true, rawPayload: true, subscription: { select: { expiresAt: true } } },
  });
  const page = rows.slice(0, take);
  // bir obunaga bir nechta to'lov (Stars oylik) — davr oxiri faqat eng yangisiga (userReceipts kabi)
  const latestBySub = new Map<string, string>();
  if (page.some((p) => p.subscriptionId)) {
    const subIds = [...new Set(page.map((p) => p.subscriptionId).filter((x): x is string => !!x))];
    const latest = await prisma.payment.findMany({ where: { userId, subscriptionId: { in: subIds } }, orderBy: { createdAt: 'desc' }, select: { id: true, subscriptionId: true } });
    for (const l of latest) if (l.subscriptionId && !latestBySub.has(l.subscriptionId)) latestBySub.set(l.subscriptionId, l.id);
  }
  const items = page.map((p): MyReceipt => {
    const prefix = `${p.provider}:`;
    const tx = p.providerTxId.startsWith(prefix) ? p.providerTxId.slice(prefix.length) : p.providerTxId;
    const to = p.subscriptionId && latestBySub.get(p.subscriptionId) === p.id && p.subscription ? p.subscription.expiresAt : null;
    const days = p.plan === 'monthly' || p.plan === 'yearly' ? planDays(p.plan) : 0;
    // rawPayload'dan faqat chegirma foizi o'qiladi — o'zi javobga chiqmaydi
    const pct = Number((p.rawPayload as { discountPct?: unknown } | null)?.discountPct);
    return {
      id: p.id,
      number: p.id.slice(-8).toUpperCase(),
      txMasked: tx ? `••••${tx.slice(-6)}` : '',
      createdAt: p.createdAt.toISOString(),
      exam: isProExam(p.exam) ? p.exam : null,
      examTitle: examTitle(p.exam),
      plan: p.plan,
      amount: p.amount,
      currency: p.currency === 'XTR' ? 'XTR' : 'UZS',
      provider: p.provider as MyReceipt['provider'],
      discountPct: Number.isInteger(pct) && pct > 0 && pct <= 90 ? pct : 0,
      status: p.status === 'refunded' ? 'refunded' : 'paid',
      refundedAt: p.refundedAt?.toISOString() ?? null,
      periodFrom: to && days ? new Date(to.getTime() - days * DAY_MS).toISOString() : null,
      periodTo: to?.toISOString() ?? null,
    };
  });
  return { items, nextCursor: rows.length > take ? page[page.length - 1].id : null };
}

export async function premiumRoutes(app: FastifyInstance) {
  /** Profil → «Obuna»: faol Pro'lar va cheklar (20 tadan, `cursor` — oldingi javobdagi `nextCursor`). */
  app.get('/me/payments', async (req): Promise<MyPaymentsRes> => {
    const { cursor } = z.object({ cursor: z.string().min(1).max(40).optional() }).parse(req.query);
    if (cursor && !(await prisma.payment.findFirst({ where: { id: cursor, userId: req.userId }, select: { id: true } }))) throw notFound();
    const [active, page] = await Promise.all([cursor ? Promise.resolve([]) : activePro(req.userId), myReceipts(req.userId, cursor)]);
    return { active, ...page };
  });

  app.get('/premium/plans', async (req): Promise<PremiumPlansRes> => {
    await loadSettings();
    const user = await currentUser(req);
    const global = proUntilOf(user);
    return {
      plans: [plan('pro', 'monthly'), plan('pro', 'yearly')],
      subscription: await getSubscriptionInfo(req.userId),
      exams: await examStatuses(req.userId),
      allExamsUntil: isProUser(user) && global ? global.toISOString() : null,
      extraExamDiscountPct: extraExamDiscountSetting(),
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
      providers: enabledProviders(user.telegramId),
      receipts: await userReceipts(req.userId),
    };
  });

  /** Stars hisob-havolasi: oylik — subscription_period bilan (30 kun), yillik — bir martalik. */
  app.post('/premium/invoice', async (req) => {
    const { plan, tier, exam } = z.object({ plan: planZ, tier: tierZ.default('pro'), exam: examZ }).parse(req.body);
    if (!(await hit(req.userId, 'payment'))) throw rateLimited();
    await loadSettings();
    if (!providerReady('stars')) throw badRequest("Stars orqali to'lov vaqtincha o'chirilgan");
    const user = await currentUser(req);
    if (plan === 'monthly') {
      // shu imtihonning oylik obunasi bor — ikkinchisi kerak emas
      if (await findStarsContract(user.id, exam)) throw badRequest('Bu imtihon uchun faol oylik obuna bor');
      // eski umumiy (barcha imtihonlar) oylik Pro obunasi avto-uzayib turibdi — imtihon obunasi ortiqcha
      const legacy = await findStarsContract(user.id, null);
      if (legacy && legacy.tier === 'pro') throw badRequest('Sizda barcha imtihonlar uchun faol oylik obuna bor');
    }
    // chegirma serverda hisoblanadi va invoysga (payload + summa) yoziladi
    const discountPct = await extraExamDiscountPct(user.id, exam);
    const invoiceLink = await createStarsInvoice(user.id, plan, user.language as Lang, tier, exam, discountPct);
    track(user.id, 'payment_started', { plan, tier, provider: 'stars', exam, discountPct });
    return { invoiceLink };
  });

  /** Click / Payme / Uzum: buyurtma yaratiladi va to'lov sahifasi havolasi qaytadi (bir martalik xarid). */
  app.post('/premium/checkout', async (req): Promise<CheckoutRes> => {
    const { plan, provider, tier, exam } = z.object({ plan: planZ, tier: tierZ.default('pro'), provider: z.enum(['click', 'payme', 'uzum']), exam: examZ }).parse(req.body);
    if (!(await hit(req.userId, 'payment'))) throw rateLimited();
    await loadSettings();
    const user = await currentUser(req);
    if (!providerOpen(provider, user.telegramId)) throw badRequest("Bu to'lov usuli hozircha mavjud emas");
    const order = await createOrder(req.userId, plan, provider, exam, tier);
    track(req.userId, 'payment_started', { plan, tier, provider, exam, discountPct: (order.data as { discountPct?: number }).discountPct ?? 0 });
    return { orderId: order.id, payUrl: payUrl(order, appLink(), user.language), amount: order.amount };
  });

  app.get('/premium/orders/:id', async (req): Promise<OrderStatusRes> => {
    const { id } = z.object({ id: z.string().min(1).max(64) }).parse(req.params);
    const o = await prisma.paymentOrder.findUnique({ where: { id }, select: { id: true, userId: true, status: true } });
    if (!o || o.userId !== req.userId) throw notFound();
    return { orderId: o.id, status: o.status as OrderStatus };
  });

  // body.exam: shu imtihonning Stars obunasi; berilmasa — eng yangisi (eski klientlar)
  const contractExam = (body: unknown): ProExam | undefined => z.object({ exam: examZ.optional() }).parse(body ?? {}).exam;

  app.post('/premium/cancel', async (req) => {
    const user = await currentUser(req);
    const c = await findStarsContract(user.id, contractExam(req.body));
    if (!c || !c.telegramChargeId) throw badRequest("Faol Stars obunasi yo'q");
    await setStarSubscriptionCanceled(user.telegramId, c.telegramChargeId, true);
    await prisma.subscription.update({ where: { id: c.id }, data: { status: 'cancelled_active', autoRenew: false } });
    track(user.id, 'subscription_cancelled');
    return getSubscriptionInfo(user.id);
  });

  app.post('/premium/resume', async (req) => {
    const user = await currentUser(req);
    const c = await findStarsContract(user.id, contractExam(req.body));
    if (!c || !c.telegramChargeId || c.status !== 'cancelled_active') throw badRequest("Qayta yoqiladigan obuna yo'q");
    await setStarSubscriptionCanceled(user.telegramId, c.telegramChargeId, false);
    await prisma.subscription.update({ where: { id: c.id }, data: { status: 'active', autoRenew: true } });
    track(user.id, 'subscription_resumed');
    return getSubscriptionInfo(user.id);
  });
}
