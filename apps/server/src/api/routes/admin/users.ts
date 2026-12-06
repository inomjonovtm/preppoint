import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { EXPORT_MAX_ROWS, PRO_EXAMS, formatScore, isExamCode, type AdminUserDetail, type AdminUserRow, type Paged } from '@marra/shared';
import { prisma } from '../../../db';
import { log } from '../../../lib/log';
import { HttpError, badRequest, conflict, notFound } from '../../../lib/errors';
import { publishControl, redis } from '../../../redis';
import { anyProOf, grantBonusDays, grantExamPassDays, markRefunded, proLabel, proUntilOf, revokePremium } from '../../../services/subscription';
import { refundStars, setStarSubscriptionCanceled, stopStarsRenewal } from '../../../bot/bot';
import { notify } from '../../../services/notifications';
import { track } from '../../../services/events';
import { syncBanCache } from '../../../services/users';
import { scoreOf } from '../../../services/goalSummary';
import { audit, idParam, paging, perm, requireUserExists } from './helpers';
import { orderRow, paymentRow, userInclude, userRef } from './platform';

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  tier: z.enum(['free', 'pro']).optional(),
  exam: z.enum(['sat', 'ielts', 'milliy', 'cefr']).optional(),
  banned: z.enum(['true', 'false']).optional(),
});

function whereOf(q: z.infer<typeof listQuery>): Prisma.UserWhereInput {
  const and: Prisma.UserWhereInput[] = [];
  if (q.q) {
    const digits = q.q.replace(/\D/g, '');
    and.push({
      OR: [
        { firstName: { contains: q.q, mode: 'insensitive' } },
        { fullName: { contains: q.q, mode: 'insensitive' } },
        { username: { contains: q.q.replace(/^@/, ''), mode: 'insensitive' } },
        ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
        ...(/^\d{3,15}$/.test(q.q) ? [{ telegramId: BigInt(q.q) }] : []),
        { id: q.q },
      ],
    });
  }
  const now = new Date();
  // Pro — umumiy Pro yoki birorta faol imtihon Pro'si
  if (q.tier === 'pro') and.push({ OR: [{ proUntil: { gt: now } }, { premiumUntil: { gt: now } }, { examPasses: { some: { until: { gt: now } } } }] });
  if (q.tier === 'free') and.push({ AND: [{ OR: [{ proUntil: null }, { proUntil: { lte: now } }] }, { OR: [{ premiumUntil: null }, { premiumUntil: { lte: now } }] }, { examPasses: { none: { until: { gt: now } } } }] });
  if (q.exam) and.push({ goals: { some: { active: true, examCode: q.exam } } });
  if (q.banned) and.push({ isBanned: q.banned === 'true' });
  return and.length ? { AND: and } : {};
}

type ListUser = Prisma.UserGetPayload<{ include: { goals: { where: { active: true }; select: { examCode: true; subjectSlug: true } }; examPasses: { select: { examCode: true; until: true } } } }>;
function row(u: ListUser): AdminUserRow {
  const until = proUntilOf(u);
  return {
    ...userRef(u),
    username: u.username,
    phone: u.phone,
    // umumiy Pro yoki birorta imtihon Pro'si; `proUntil` — umumiy Pro muddati (imtihonlar — tafsilotda)
    isPro: anyProOf(u, u.examPasses),
    proUntil: until?.toISOString() ?? null,
    goals: u.goals.map((g) => (g.subjectSlug ? `${g.examCode}:${g.subjectSlug}` : g.examCode)),
    isBanned: u.isBanned,
    createdAt: u.createdAt.toISOString(),
    lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
  };
}
const goalsInclude = { goals: { where: { active: true }, select: { examCode: true, subjectSlug: true } }, examPasses: { select: { examCode: true, until: true } } } as const;

export async function adminUserRoutes(app: FastifyInstance) {
  app.get('/users', { preHandler: perm('users.read') }, async (req): Promise<Paged<AdminUserRow>> => {
    const { page, pageSize } = paging(req.query);
    const where = whereOf(listQuery.parse(req.query));
    const [items, total] = await Promise.all([prisma.user.findMany({ where, include: goalsInclude, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), prisma.user.count({ where })]);
    return { items: items.map(row), total, page, pageSize };
  });

  app.get('/users/export', { preHandler: perm('users.read') }, async (req) => {
    const q = listQuery.parse(req.query);
    const items = await prisma.user.findMany({ where: whereOf(q), include: goalsInclude, orderBy: { createdAt: 'desc' }, take: EXPORT_MAX_ROWS });
    await audit(req, 'export', 'users', null, { filters: q, count: items.length });
    return { items: items.map(row), truncated: items.length >= EXPORT_MAX_ROWS };
  });

  app.get('/users/:id', { preHandler: perm('users.read') }, async (req): Promise<AdminUserDetail> => {
    const { id } = idParam.parse(req.params);
    const u = await prisma.user.findUnique({ where: { id }, include: goalsInclude });
    if (!u) throw notFound('Foydalanuvchi topilmadi');
    const [goals, attempts, payments, orders, subs] = await Promise.all([
      prisma.goal.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' }, include: { items: { select: { status: true } } } }),
      prisma.attempt.findMany({ where: { userId: id }, orderBy: { startedAt: 'desc' }, take: 30, include: { test: { select: { title: true, subject: { select: { examCode: true } } } } } }),
      prisma.payment.findMany({ where: { userId: id }, include: userInclude, orderBy: { createdAt: 'desc' }, take: 50 }),
      prisma.paymentOrder.findMany({ where: { userId: id }, include: userInclude, orderBy: { createdAt: 'desc' }, take: 50 }),
      prisma.subscription.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);
    return {
      ...row(u),
      botStarted: u.botStarted,
      botBlocked: u.botBlocked,
      onboardedAt: u.onboardedAt?.toISOString() ?? null,
      goalList: goals.map((g) => ({ id: g.id, exam: g.examCode, subject: g.subjectSlug, target: g.target, examDate: g.examDate, active: g.active, progress: { done: g.items.filter((i) => i.status === 'done').length, total: g.items.length } })),
      attempts: attempts.map((a) => {
        const s = scoreOf(a.result);
        const exam = isExamCode(a.test.subject.examCode) ? a.test.subject.examCode : 'milliy';
        return { id: a.id, test: a.test.title, kind: a.kind, status: a.status, score: s === null ? null : formatScore(exam, s), startedAt: a.startedAt.toISOString() };
      }),
      payments: payments.map(paymentRow),
      orders: orders.map(orderRow),
      subscriptions: subs.map((s) => ({ id: s.id, provider: s.provider, plan: s.plan, status: s.status, source: s.source, days: s.days, exam: s.exam, expiresAt: s.expiresAt.toISOString(), createdAt: s.createdAt.toISOString() })),
      examPasses: [...u.examPasses].sort((a, b) => a.examCode.localeCompare(b.examCode)).map((p) => ({ exam: p.examCode, until: p.until.toISOString(), active: p.until.getTime() > Date.now() })),
    };
  });

  app.post('/users/:id/ban', { preHandler: perm('users.ban') }, async (req) => {
    const { id } = idParam.parse(req.params);
    const { reason } = z.object({ reason: z.string().trim().max(300).default('') }).parse(req.body ?? {});
    await requireUserExists(id);
    await syncBanCache(id, true, reason);
    // Telegram har oy pul yechmasin
    const renewalStopped = await stopStarsRenewal(id);
    await audit(req, 'ban', 'user', id, { reason, renewalStopped });
    return { ok: true };
  });
  app.post('/users/:id/unban', { preHandler: perm('users.ban') }, async (req) => {
    const { id } = idParam.parse(req.params);
    await requireUserExists(id);
    await syncBanCache(id, false);
    await audit(req, 'unban', 'user', id);
    return { ok: true };
  });

  app.post('/users/:id/premium', { preHandler: perm('users.premium') }, async (req) => {
    const { id } = idParam.parse(req.params);
    const { days } = z.object({ days: z.number().int().min(1).max(3650) }).parse(req.body);
    await requireUserExists(id);
    const until = await grantBonusDays(id, days, 'admin');
    await publishControl({ type: 'user_updated', userId: id });
    await audit(req, 'grant_premium', 'user', id, { days, until });
    return { ok: true, premiumUntil: until.toISOString() };
  });
  /** Imtihon Pro'siga N kun (bonus). */
  app.post('/users/:id/exam-pass', { preHandler: perm('users.premium') }, async (req) => {
    const { id } = idParam.parse(req.params);
    const { exam, days } = z.object({ exam: z.enum(PRO_EXAMS as unknown as ['sat', 'ielts', 'cefr']), days: z.number().int().min(1).max(3650) }).parse(req.body);
    await requireUserExists(id);
    const until = await grantExamPassDays(id, exam, days, 'admin');
    await publishControl({ type: 'user_updated', userId: id });
    await audit(req, 'grant_exam_pass', 'user', id, { exam, days, until });
    return { ok: true, exam, until: until.toISOString() };
  });
  app.delete('/users/:id/premium', { preHandler: perm('users.premium') }, async (req) => {
    const { id } = idParam.parse(req.params);
    const u = await prisma.user.findUnique({ where: { id }, select: { premiumUntil: true, proUntil: true, examPasses: { select: { examCode: true, until: true } } } });
    if (!u) throw notFound('Foydalanuvchi topilmadi');
    if (!anyProOf(u, u.examPasses)) throw badRequest("Foydalanuvchida faol obuna yo'q");
    // avval avto-yangilanish: aks holda keyingi oylik to'lov obunani qaytarib beradi
    await stopStarsRenewal(id);
    await revokePremium(id);
    await publishControl({ type: 'user_updated', userId: id });
    await audit(req, 'revoke_premium', 'user', id, { previousUntil: u.premiumUntil?.toISOString() ?? null, examPasses: u.examPasses.filter((p) => p.until > new Date()).map((p) => ({ exam: p.examCode, until: p.until.toISOString() })) });
    return { ok: true };
  });

  app.post('/users/:id/message', { preHandler: perm('users.premium') }, async (req) => {
    const { id } = idParam.parse(req.params);
    const { text } = z.object({ text: z.string().trim().min(1).max(3500) }).parse(req.body);
    const u = await prisma.user.findUnique({ where: { id }, select: { botStarted: true, botBlocked: true } });
    if (!u) throw notFound('Foydalanuvchi topilmadi');
    if (!u.botStarted || u.botBlocked) throw badRequest(u.botBlocked ? 'Foydalanuvchi botni bloklagan' : "Foydalanuvchi botni ishga tushirmagan — xabar yuborib bo'lmaydi");
    const esc = text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
    await notify({ userId: id, kind: 'admin_message', text: { raw: esc }, openApp: { label: 'btn_open' } });
    await audit(req, 'message', 'user', id, { text });
    return { ok: true };
  });

  /** Stars qaytarish: refundStarPayment → bazada refunded, Pro muddati qisqaradi (Davra'dagi bilan bir xil). */
  app.post('/payments/:id/refund', { preHandler: perm('payments.refund') }, async (req) => {
    const { id } = idParam.parse(req.params);
    const pay = await prisma.payment.findUnique({ where: { id }, include: { user: true, subscription: true } });
    if (!pay) throw notFound("To'lov topilmadi");
    if (pay.status === 'refunded') throw conflict("To'lov allaqachon qaytarilgan");
    if (pay.status !== 'paid') throw badRequest(`To'lov holati: ${pay.status} — qaytarib bo'lmaydi`);
    if (pay.provider !== 'stars') throw badRequest("Faqat Stars to'lovlari qaytariladi");
    // ikki marta bosish yoki ikki admin bir vaqtda — Telegram'ga takroriy so'rov ketmasin
    const lockKey = `lock:refund:${id}`;
    const locked = await redis().set(lockKey, req.admin.email, 'EX', 120, 'NX');
    if (locked !== 'OK') throw conflict("Bu to'lov hozir qaytarilmoqda");
    try {
      try {
        await refundStars(pay.user.telegramId, pay.providerTxId);
      } catch (err) {
        const msg = (err as Error)?.message ?? '';
        log.warn({ err, paymentId: id }, 'refundStarPayment failed');
        if (/BOT_TOKEN/.test(msg)) throw new HttpError(503, 'bot_unavailable', "Bot sozlanmagan — Stars'ni qaytarib bo'lmaydi");
        const desc = (err as { description?: string })?.description ?? msg;
        throw new HttpError(502, 'telegram_error', `Telegram rad etdi: ${desc.slice(0, 200)}`);
      }
      const r = await markRefunded(pay.id);
      // oylik obunaning qolgan avtomatik yechib olishlarini to'xtatish
      if (pay.subscription?.telegramChargeId && pay.subscription.plan === 'monthly') {
        await setStarSubscriptionCanceled(pay.user.telegramId, pay.subscription.telegramChargeId, true).catch((err) => log.warn({ err }, 'cancel after refund failed'));
      }
      track(pay.userId, 'payment_refunded', { by: 'admin', amount: pay.amount });
      await publishControl({ type: 'user_updated', userId: pay.userId });
      await notify({ userId: pay.userId, kind: 'refund_done', text: 'refund_done', params: { amount: pay.amount, tier: proLabel(pay.exam) } }).catch((err) => log.warn({ err }, 'refund notify failed'));
      await audit(req, 'refund', 'payment', id, { amount: pay.amount, currency: pay.currency, userId: pay.userId, providerTxId: pay.providerTxId, ok: !!r });
      return { ok: true };
    } finally {
      await redis().del(lockKey).catch(() => undefined);
    }
  });
}
