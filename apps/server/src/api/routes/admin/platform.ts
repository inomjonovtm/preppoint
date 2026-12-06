import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import type { AdminOrderRow, AdminPaymentRow, AdminPaymentsRes, AdminSettingsRes, AdminUserRef, Paged } from '@marra/shared';
import { prisma } from '../../../db';
import { config } from '../../../config';
import { adminSettingValues, updateSettings } from '../../../services/settings';
import { botStatus, getBot } from '../../../bot/bot';
import { audit, dateEndQ, dateQ, paging, perm } from './helpers';

/** Davra'dagi kabi: sozlamalar (to'lov tizimlari kalitlari, narxlar), barcha to'lovlar va buyurtmalar. */

export const userRef = (u: { id: string; firstName: string | null; fullName?: string | null; username: string | null; telegramId: bigint }): AdminUserRef => ({
  id: u.id,
  name: u.fullName || u.firstName || (u.username ? `@${u.username}` : `#${u.telegramId}`),
  telegramId: u.telegramId.toString(),
});
const userSelect = { id: true, firstName: true, fullName: true, username: true, telegramId: true } as const;

export function paymentRow(p: Prisma.PaymentGetPayload<{ include: { user: { select: typeof userSelect } } }>): AdminPaymentRow {
  return {
    id: p.id,
    user: userRef(p.user),
    provider: p.provider,
    providerTxId: p.providerTxId,
    plan: p.plan,
    tier: p.tier,
    amount: p.amount,
    currency: p.currency,
    status: p.status,
    isRecurring: p.isRecurring,
    exam: p.exam,
    createdAt: p.createdAt.toISOString(),
    refundedAt: p.refundedAt?.toISOString() ?? null,
  };
}

export function orderRow(o: Prisma.PaymentOrderGetPayload<{ include: { user: { select: typeof userSelect } } }>): AdminOrderRow {
  const d = (o.data ?? {}) as { exam?: unknown; discountPct?: unknown };
  return { id: o.id, user: userRef(o.user), provider: o.provider, plan: o.plan, tier: o.tier, amount: o.amount, status: o.status, providerTxId: o.providerTxId, exam: typeof d.exam === 'string' ? d.exam : null, discountPct: Number(d.discountPct) || 0, createdAt: o.createdAt.toISOString(), paidAt: o.status === 'paid' ? (o.performTime ?? o.updatedAt).toISOString() : null };
}
export const userInclude = { user: { select: userSelect } } as const;

export async function adminPlatformRoutes(app: FastifyInstance) {
  const publicApiUrl = () => (config.PUBLIC_API_URL || config.PUBLIC_URL).replace(/\/$/, '');

  app.get('/settings', { preHandler: perm('settings.manage') }, async (): Promise<AdminSettingsRes> => ({ values: await adminSettingValues(), publicApiUrl: publicApiUrl(), bot: await botStatus() }));

  app.put('/settings', { preHandler: perm('settings.manage') }, async (req): Promise<AdminSettingsRes> => {
    const { values } = z.object({ values: z.record(z.union([z.number(), z.boolean(), z.string().max(500), z.null()])) }).parse(req.body);
    const changed = await updateSettings(values);
    await audit(req, 'update', 'settings', null, { changed, values: Object.fromEntries(Object.entries(values).filter(([k]) => changed.includes(k) && !/secret|key|password|token/i.test(k))) });
    if (changed.includes('bot.token')) getBot();
    return { values: await adminSettingValues(), publicApiUrl: publicApiUrl(), bot: await botStatus() };
  });

  const payQuery = z.object({
    provider: z.enum(['stars', 'click', 'payme', 'uzum']).optional(),
    status: z.enum(['paid', 'refunded']).optional(),
    q: z.string().trim().max(100).optional(),
    from: dateQ,
    to: dateEndQ,
  });
  app.get('/payments', { preHandler: perm('users.read') }, async (req): Promise<AdminPaymentsRes> => {
    const { page, pageSize } = paging(req.query);
    const q = payQuery.parse(req.query);
    const and: Prisma.PaymentWhereInput[] = [];
    if (q.provider) and.push({ provider: q.provider });
    if (q.status) and.push({ status: q.status });
    if (q.from) and.push({ createdAt: { gte: q.from } });
    if (q.to) and.push({ createdAt: { lt: q.to } });
    if (q.q) and.push({ OR: [{ providerTxId: { contains: q.q } }, { user: { firstName: { contains: q.q, mode: 'insensitive' } } }, { user: { phone: { contains: q.q } } }, { userId: q.q }] });
    const where: Prisma.PaymentWhereInput = and.length ? { AND: and } : {};
    const [items, total, sums] = await Promise.all([
      prisma.payment.findMany({ where, include: userInclude, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.payment.count({ where }),
      prisma.payment.groupBy({ by: ['currency'], where: { AND: [where, { status: 'paid' }] }, _sum: { amount: true }, _count: { _all: true } }),
    ]);
    return { items: items.map(paymentRow), total, page, pageSize, totals: sums.map((s) => ({ currency: s.currency, amount: s._sum.amount ?? 0, count: s._count._all })) };
  });

  app.get('/orders', { preHandler: perm('users.read') }, async (req): Promise<Paged<AdminOrderRow>> => {
    const { page, pageSize } = paging(req.query);
    const q = z.object({ status: z.enum(['pending', 'paid', 'cancelled', 'refunded']).optional(), provider: z.enum(['click', 'payme', 'uzum']).optional() }).parse(req.query);
    const where: Prisma.PaymentOrderWhereInput = { ...(q.status ? { status: q.status } : {}), ...(q.provider ? { provider: q.provider } : {}) };
    const [items, total] = await Promise.all([
      prisma.paymentOrder.findMany({ where, include: userInclude, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.paymentOrder.count({ where }),
    ]);
    return { items: items.map(orderRow), total, page, pageSize };
  });
}
