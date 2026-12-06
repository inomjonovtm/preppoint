import type { ExamPassView, PaidTier, PayProvider, PlanId, ProExam, SubscriptionInfo, SubscriptionStatus, Tier } from '@marra/shared';
import { discountedPrice, isProExam, priceKey, PRO_EXAM_TITLE, tierAtLeast } from '@marra/shared';
import { PREMIUM_DEFAULTS } from '@marra/shared';
import type { Subscription } from '@prisma/client';
import { settings } from './settings';
import { prisma, type Tx } from '../db';
import { addDays, DAY_MS } from '../lib/util';

/**
 * Premium modeli (2026-12 dan):
 *  - Bitta pullik daraja — Pro. Avvalgi Plus olib tashlandi: uning imkoniyatlari (tezkor o'yin, xonaga qo'shilish,
 *    turnirlar) endi hammaga tekin.
 *  - users.pro_until — Pro muddati; users.premium_until u bilan doim teng yuritiladi (eski kod va hisobotlar uchun).
 *    Eski Plus yozuvlari ham Pro hisoblanadi (migratsiya qolgan Plus kunlarini Pro'ga o'tkazadi).
 *  - Har bir to'lov yoki bonus muddatga kun qo'shadi: max(now, until) + N kun.
 *    Shu tufayli referal/turnir bonuslari Stars obunasi bilan ustma-ust tushib yo'qolmaydi.
 *  - subscriptions jadvali — shartnomalar tarixi va Stars obunasi holati
 *    (none | active | cancelled_active | expired | refunded).
 *
 * Imtihon bo'yicha Pro (2026-12-06 dan):
 *  - yangi xaridlar (Payme, Click, Uzum, Stars) bitta imtihonni ochadi — exam_passes (user, imtihon) muddati uzayadi;
 *  - umumiy Pro (pro_until) saqlanadi va barcha imtihonlarni ochadi: eski obunalar, eski (imtihonsiz) buyurtmalar,
 *    bonuslar (admin, referal, promokod, o'quv markazi, sovg'a);
 *  - tekshiruv: `hasExamPro` (imtihon ma'lum joylar), `hasAnyPro` (imtihonsiz joylar: lug'at, bot menyusi);
 *  - qo'shimcha imtihon chegirmasi — `extraExamDiscountPct`.
 */

type TierFields = { premiumUntil: Date | null; proUntil?: Date | null };

/** Amaldagi Pro muddati (ikki ustundan kattasi). */
export function proUntilOf(u: TierFields): Date | null {
  const a = u.proUntil ?? null;
  const b = u.premiumUntil ?? null;
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

/** Pro obunasi bormi. */
export function isPremiumUser(u: TierFields, now = new Date()): boolean {
  return tierOf(u, now) !== 'free';
}

export function tierOf(u: TierFields, now = new Date()): Tier {
  const until = proUntilOf(u);
  return until && until.getTime() > now.getTime() ? 'pro' : 'free';
}

export const isProUser = (u: TierFields, now = new Date()): boolean => tierOf(u, now) === 'pro';
export const hasTier = (u: TierFields, need: Tier): boolean => tierAtLeast(tierOf(u), need);

// ───────────────────────── Imtihon bo'yicha Pro ─────────────────────────

type ProUser = TierFields & { id: string };
type PassRow = { examCode: string; until: Date };

/** Faol imtihon Pro'lari (tugash vaqti bo'yicha emas, imtihon tartibida). */
export async function activeExamPasses(userId: string, now = new Date()): Promise<PassRow[]> {
  return prisma.examPass.findMany({ where: { userId, until: { gt: now } }, select: { examCode: true, until: true }, orderBy: { examCode: 'asc' } });
}

/** Sinxron tekshiruv: umumiy Pro yoki shu imtihonning faol Pro'si (yozuvlar oldindan o'qilgan bo'lsa). */
export function examProOf(u: TierFields, passes: PassRow[], exam: string | null | undefined, now = new Date()): boolean {
  if (isProUser(u, now)) return true;
  return !!exam && passes.some((p) => p.examCode === exam && p.until.getTime() > now.getTime());
}

/** Sinxron: umumiy Pro yoki birorta faol imtihon Pro'si. */
export function anyProOf(u: TierFields, passes: PassRow[], now = new Date()): boolean {
  return isProUser(u, now) || passes.some((p) => p.until.getTime() > now.getTime());
}

/** Shu imtihon uchun Pro bormi: umumiy Pro (barcha imtihonlar) yoki shu imtihonning faol Pro'si. */
export async function hasExamPro(u: ProUser, exam: string | null | undefined, now = new Date()): Promise<boolean> {
  if (isProUser(u, now)) return true;
  if (!exam) return false;
  const p = await prisma.examPass.findUnique({ where: { userId_examCode: { userId: u.id, examCode: exam } }, select: { until: true } });
  return !!p && p.until.getTime() > now.getTime();
}

/** Birorta Pro bormi (imtihonga bog'liq bo'lmagan joylar: lug'at, bot, profil belgisi). */
export async function hasAnyPro(u: ProUser, now = new Date()): Promise<boolean> {
  if (isProUser(u, now)) return true;
  return (await prisma.examPass.count({ where: { userId: u.id, until: { gt: now } } })) > 0;
}

/** /api/me va admin uchun ko'rinish. */
export const passViews = (passes: PassRow[]): ExamPassView[] =>
  passes.filter((p) => isProExam(p.examCode)).map((p) => ({ exam: p.examCode as ProExam, until: p.until.toISOString() }));

/** Imtihon Pro'siga kun qo'shadi: max(now, until) + N kun (extendPremium kabi). Foydalanuvchi qatori qulflanadi. */
export async function extendExamPass(tx: Tx, userId: string, exam: ProExam, days: number): Promise<Date> {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  const cur = await tx.examPass.findUnique({ where: { userId_examCode: { userId, examCode: exam } }, select: { until: true } });
  const now = new Date();
  const until = addDays(cur && cur.until > now ? cur.until : now, days);
  await tx.examPass.upsert({ where: { userId_examCode: { userId, examCode: exam } }, create: { userId, examCode: exam, until }, update: { until } });
  return until;
}

/** Qaytarilgan xarid: shu imtihon Pro'si N kunga qisqaradi (hozirdan oldinga emas) — shortenPremium kabi. */
export async function shortenExamPass(tx: Tx, userId: string, exam: string, days: number): Promise<void> {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  const cur = await tx.examPass.findUnique({ where: { userId_examCode: { userId, examCode: exam } }, select: { until: true } });
  if (!cur) return;
  const until = new Date(Math.max(Date.now(), cur.until.getTime() - days * DAY_MS));
  await tx.examPass.update({ where: { userId_examCode: { userId, examCode: exam } }, data: { until } });
}

/** Admin: imtihon Pro'siga bonus kunlar (audit — chaqiruvchida). */
export async function grantExamPassDays(userId: string, exam: ProExam, days: number, source: 'admin'): Promise<Date> {
  return prisma.$transaction(async (tx) => {
    const until = await extendExamPass(tx, userId, exam, days);
    await tx.subscription.create({ data: { userId, provider: 'bonus', plan: 'bonus', tier: 'pro', source, status: 'active', expiresAt: until, days, autoRenew: false, exam } });
    return until;
  });
}

/** Admin sozlamasi: qo'shimcha imtihon chegirmasi (0–90 %). */
export function extraExamDiscountSetting(): number {
  return Math.min(90, Math.max(0, Math.floor(settings.num('pay.extraExamDiscountPct') || 0)));
}

/**
 * Shu imtihonni sotib olishdagi chegirma, %. Chegirma — foydalanuvchi boshqa imtihon uchun pul to'lagan bo'lsa
 * (qaytarilmagan; imtihonsiz eski to'lov ham hisoblanadi) yoki boshqa imtihonning Pro'si hozir faol bo'lsa.
 * Faqat bonus (sovg'a, referal, promokod) bilan olingan umumiy Pro hisoblanmaydi. Shu imtihonni uzaytirish — to'liq narx.
 */
export async function extraExamDiscountPct(userId: string, exam: ProExam, now = new Date()): Promise<number> {
  const pct = extraExamDiscountSetting();
  if (!pct) return 0;
  const [paid, pass] = await Promise.all([
    prisma.payment.findFirst({ where: { userId, status: 'paid', OR: [{ exam: null }, { exam: { not: exam } }] }, select: { id: true } }),
    prisma.examPass.findFirst({ where: { userId, examCode: { not: exam }, until: { gt: now } }, select: { id: true } }),
  ]);
  return paid || pass ? pct : 0;
}

/** Imtihon Pro'si narxi (chegirma bilan). Summa doim serverda hisoblanadi. */
export function examPrice(provider: PayProvider, plan: PlanId, discountPct: number): number {
  return discountedPrice(planPrice(provider, 'pro', plan), discountPct, provider === 'stars');
}

/** Har qanday tashqi/eski qiymat (shu jumladan 'plus') — Pro. */
export const asTier = (_v?: unknown): PaidTier => 'pro';

/** Daraja nomi foydalanuvchiga ko'rsatish uchun (bot xabarlari, Stars invoysi) — hamma tilda bir xil. */
export const tierName = (_t?: PaidTier | string): string => 'Pro';

/** Xabarlar va invoys uchun: «Pro · IELTS» (imtihon Pro'si) yoki «Pro» (umumiy). */
export const proLabel = (exam: string | null | undefined): string => (isProExam(exam) ? `${tierName()} · ${PRO_EXAM_TITLE[exam]}` : tierName());

export function planDays(plan: PlanId): number {
  return plan === 'yearly' ? PREMIUM_DEFAULTS.yearlyDays : PREMIUM_DEFAULTS.monthlyDays;
}

/** Narx: har bir to'lov usuli va muddat uchun alohida (admin panel → Sozlamalar). */
export function planPrice(provider: PayProvider, _tier: PaidTier | string, plan: PlanId): number {
  return settings.num(priceKey(provider, 'pro', plan));
}

export function planStars(plan: PlanId, _tier?: PaidTier | string): number {
  return planPrice('stars', 'pro', plan);
}

/** Pro'ga kun qo'shadi va yangi tugash vaqtini qaytaradi (ikkala ustun bir xil yuritiladi). */
export async function extendPremium(tx: Tx, userId: string, days: number, _tier?: PaidTier | string): Promise<Date> {
  // qator qulflanadi: to'lov va bonus (referal, turnir) bir vaqtda kelsa, biri ikkinchisining kunlarini o'chirib yubormaydi
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  const u = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { premiumUntil: true, proUntil: true } });
  const now = new Date();
  const cur = proUntilOf(u);
  const until = addDays(cur && cur > now ? cur : now, days);
  await tx.user.update({ where: { id: userId }, data: { premiumUntil: until, proUntil: until } });
  return until;
}

export async function shortenPremium(tx: Tx, userId: string, days: number, _tier?: PaidTier | string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  const u = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { premiumUntil: true, proUntil: true } });
  const cur = proUntilOf(u);
  if (!cur) return;
  const until = new Date(Math.max(Date.now(), cur.getTime() - days * DAY_MS));
  await tx.user.update({ where: { id: userId }, data: { premiumUntil: until, proUntil: until } });
}

/** Bonus kunlar (referal, promokod, turnir, admin) — Pro kunlari. */
export async function grantBonusDays(userId: string, days: number, source: 'referral' | 'promo' | 'admin' | 'tournament' | 'quest' | 'spin' | 'welcome', tx?: Tx, _tier?: PaidTier | string): Promise<Date> {
  const run = async (t: Tx) => {
    const until = await extendPremium(t, userId, days);
    await t.subscription.create({
      data: { userId, provider: 'bonus', plan: 'bonus', tier: 'pro', source, status: 'active', expiresAt: until, days, autoRenew: false },
    });
    return until;
  };
  return tx ? run(tx) : prisma.$transaction(run);
}

function latestStars(subs: Subscription[]): Subscription | undefined {
  return subs
    .filter((s) => s.provider === 'stars' && s.plan === 'monthly')
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
}

export async function getSubscriptionInfo(userId: string): Promise<SubscriptionInfo> {
  const [user, subs] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { premiumUntil: true, proUntil: true } }),
    prisma.subscription.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 20 }),
  ]);
  return buildSubscriptionInfo(user, subs);
}

export function buildSubscriptionInfo(user: TierFields, subs: Subscription[], now = new Date()): SubscriptionInfo {
  const premiumUntil = proUntilOf(user);
  const tier = tierOf(user, now);
  const isPremium = tier !== 'free';
  const stars = latestStars(subs);
  const starsLive = stars && (stars.status === 'active' || stars.status === 'cancelled_active') && stars.expiresAt > now;

  let status: SubscriptionStatus;
  if (starsLive) status = stars!.status as SubscriptionStatus;
  else if (isPremium) status = 'active';
  else if (subs.length === 0) status = 'none';
  else status = subs[0].status === 'refunded' ? 'refunded' : 'expired';

  let plan: SubscriptionInfo['plan'] = null;
  if (starsLive) plan = 'monthly';
  else if (isPremium) {
    const live = subs.find((s) => (s.status === 'active' || s.status === 'cancelled_active') && s.expiresAt > now);
    plan = (live?.plan as SubscriptionInfo['plan']) ?? 'bonus';
  }

  return {
    status,
    isPremium,
    tier,
    proExpiresAt: tier === 'pro' ? premiumUntil!.toISOString() : null,
    expiresAt: isPremium ? premiumUntil!.toISOString() : null,
    autoRenew: !!starsLive && stars!.status === 'active' && stars!.autoRenew,
    hasStarsSubscription: !!starsLive,
    plan,
  };
}

/** Muddati o'tgan shartnomalarni expired qiladi (worker davriy chaqiradi). */
export async function expireSubscriptions(): Promise<number> {
  const graceMs = 6 * 3600_000; // Telegram yangilash kechikishi uchun
  const r = await prisma.subscription.updateMany({
    where: { status: { in: ['active', 'cancelled_active'] }, expiresAt: { lt: new Date(Date.now() - graceMs) } },
    data: { status: 'expired', autoRenew: false },
  });
  return r.count;
}

export interface StarsPaymentInput {
  userId: string;
  tier: PaidTier;
  plan: PlanId;
  /** Imtihon Pro'si (invoys payload'idan); null — eski imtihonsiz invoys: umumiy Pro. */
  exam: ProExam | null;
  /** Invoys yaratilganda qo'llangan chegirma, % (ma'lumot uchun). */
  discountPct: number;
  chargeId: string;
  amount: number;
  currency: string;
  isRecurring: boolean;
  isFirstRecurring: boolean;
  subscriptionExpiresAt: Date | null;
  raw: unknown;
}

export type PaymentOutcome =
  | { duplicate: true }
  | {
      duplicate: false;
      premiumUntil: Date;
      renewal: boolean;
      /** Plus → Pro: avto-yangilanishi to'xtatilishi kerak bo'lgan eski oylik shartnoma (Telegram chaqiruvi — bot tomonda). */
      superseded: { id: string; telegramChargeId: string } | null;
    };

/**
 * successful_payment ishlovi — idempotent: provider_tx_id (telegram_payment_charge_id) unique.
 */
export async function applyStarsPayment(p: StarsPaymentInput): Promise<PaymentOutcome> {
  return prisma.$transaction(async (tx) => {
    const exists = await tx.payment.findUnique({ where: { providerTxId: p.chargeId } });
    if (exists) return { duplicate: true } as const;

    const days = planDays(p.plan);
    const renewal = p.plan === 'monthly' && p.isRecurring && !p.isFirstRecurring;
    let subscriptionId: string;
    // Pro oylik obunasi yangi sotib olindi: hali avto-yangilanayotgan pastroq darajali (Plus) shartnoma bo'lsa — to'xtatiladi
    // faqat eski (imtihonsiz) xaridlarda: imtihon Pro'si boshqa shartnomani to'xtatmaydi
    const old =
      p.plan === 'monthly' && p.tier === 'pro' && !renewal && !p.exam
        ? await tx.subscription.findFirst({
            where: { userId: p.userId, provider: 'stars', plan: 'monthly', status: 'active', tier: { not: 'pro' }, telegramChargeId: { not: null }, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: 'desc' },
            select: { id: true, telegramChargeId: true },
          })
        : null;
    const superseded = old?.telegramChargeId ? { id: old.id, telegramChargeId: old.telegramChargeId } : null;

    if (p.plan === 'monthly') {
      const expiresAt = p.subscriptionExpiresAt ?? addDays(new Date(), days);
      const current = renewal
        ? await tx.subscription.findFirst({
            // shu imtihonning (eski invoysda — imtihonsiz) shartnomasi uzaytiriladi
            where: { userId: p.userId, provider: 'stars', plan: 'monthly', status: { in: ['active', 'cancelled_active', 'expired'] }, exam: p.exam },
            orderBy: { createdAt: 'desc' },
          })
        : null;
      if (current) {
        await tx.subscription.update({ where: { id: current.id }, data: { status: 'active', tier: p.tier, expiresAt, autoRenew: true, days: current.days + days } });
        subscriptionId = current.id;
      } else {
        const s = await tx.subscription.create({
          data: { userId: p.userId, provider: 'stars', plan: 'monthly', tier: p.tier, status: 'active', expiresAt, telegramChargeId: p.chargeId, autoRenew: p.isRecurring, days, exam: p.exam },
        });
        subscriptionId = s.id;
      }
    } else {
      const s = await tx.subscription.create({
        data: { userId: p.userId, provider: 'stars', plan: 'yearly', tier: p.tier, status: 'active', expiresAt: addDays(new Date(), days), telegramChargeId: p.chargeId, autoRenew: false, days, exam: p.exam },
      });
      subscriptionId = s.id;
    }

    await tx.payment.create({
      data: {
        userId: p.userId,
        subscriptionId,
        provider: 'stars',
        providerTxId: p.chargeId,
        plan: p.plan,
        tier: p.tier,
        amount: p.amount,
        currency: p.currency,
        status: 'paid',
        isRecurring: p.isRecurring,
        exam: p.exam,
        rawPayload: { ...(p.raw as object), exam: p.exam, discountPct: p.discountPct },
      },
    });
    // imtihon Pro'si — shu imtihonga; eski (imtihonsiz) invoys — umumiy Pro
    const premiumUntil = p.exam ? await extendExamPass(tx, p.userId, p.exam, days) : await extendPremium(tx, p.userId, days, p.tier);
    // yillik shartnoma muddati Pro tugash vaqti bilan mos bo'lsin
    if (p.plan === 'yearly') await tx.subscription.update({ where: { id: subscriptionId }, data: { expiresAt: premiumUntil } });
    return { duplicate: false, premiumUntil, renewal, superseded } as const;
  });
}

/** Qaytarishdan keyin ma'lumotlar bazasini yangilash (Bot API chaqiruvi alohida). */
export async function markRefunded(paymentId: string): Promise<{ userId: string; telegramChargeId: string | null; subscriptionId: string | null } | null> {
  return prisma.$transaction(async (tx) => {
    const pay = await tx.payment.findUnique({ where: { id: paymentId }, include: { subscription: true } });
    if (!pay || pay.status === 'refunded') return null;
    await tx.payment.update({ where: { id: pay.id }, data: { status: 'refunded', refundedAt: new Date() } });
    // imtihon Pro'si xaridi — o'sha imtihon qisqaradi; eski (imtihonsiz) — umumiy Pro
    if (pay.exam) await shortenExamPass(tx, pay.userId, pay.exam, planDays(pay.plan as PlanId));
    else await shortenPremium(tx, pay.userId, planDays(pay.plan as PlanId), asTier(pay.tier));
    if (pay.subscription) {
      await tx.subscription.update({ where: { id: pay.subscription.id }, data: { status: 'refunded', autoRenew: false } });
    }
    return { userId: pay.userId, telegramChargeId: pay.subscription?.telegramChargeId ?? null, subscriptionId: pay.subscriptionId };
  });
}

/**
 * Faol Stars oylik shartnomasi. `exam`: berilmasa — istalgani (eng yangisi), null — imtihonsiz (eski umumiy Pro),
 * imtihon kodi — shu imtihonniki.
 */
export async function findStarsContract(userId: string, exam?: string | null) {
  return prisma.subscription.findFirst({
    where: { userId, provider: 'stars', plan: 'monthly', status: { in: ['active', 'cancelled_active'] }, expiresAt: { gt: new Date() }, ...(exam !== undefined ? { exam } : {}) },
    orderBy: { createdAt: 'desc' },
  });
}

/** Admin: Premium'ni to'liq bekor qilish. */
export async function revokePremium(userId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { premiumUntil: new Date(), proUntil: new Date() } });
    // imtihon Pro'lari ham yopiladi
    await tx.examPass.updateMany({ where: { userId, until: { gt: new Date() } }, data: { until: new Date() } });
    await tx.subscription.updateMany({
      where: { userId, status: { in: ['active', 'cancelled_active'] } },
      data: { status: 'expired', autoRenew: false, expiresAt: new Date() },
    });
  });
}
