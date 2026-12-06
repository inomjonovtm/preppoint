import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import type { AdminSupportListRes, AdminSupportRow, AdminSupportThread } from '@marra/shared';
import { prisma } from '../../../db';
import { notFound } from '../../../lib/errors';
import { anyProOf } from '../../../services/subscription';
import { SUPPORT_TOPICS, supportReply } from '../../../services/support';
import { audit, idParam, paging, perm } from './helpers';

/** «Bog'lanish» — murojaatlarga javob (ruxsat: support.reply). Javob foydalanuvchiga bot orqali boradi. */

const STATUSES = ['open', 'answered', 'closed'] as const;
type Status = (typeof STATUSES)[number];
const PREVIEW = 200;

const userSelect = { id: true, firstName: true, fullName: true, username: true, telegramId: true, premiumUntil: true, proUntil: true, botBlocked: true, botStarted: true, examPasses: { select: { examCode: true, until: true } } } as const;
type TicketUser = Prisma.UserGetPayload<{ select: typeof userSelect }>;
type Ticket = { id: string; status: string; topic: string; createdAt: Date; lastMessageAt: Date; user: TicketUser };

const asStatus = (s: string): Status => ((STATUSES as readonly string[]).includes(s) ? (s as Status) : 'open');
const asTopic = (t: string): AdminSupportRow['topic'] => ((SUPPORT_TOPICS as readonly string[]).includes(t) ? (t as AdminSupportRow['topic']) : 'general');
const preview = (s: string) => {
  const chars = [...s];
  return chars.length > PREVIEW ? `${chars.slice(0, PREVIEW).join('')}…` : s;
};

function supportUser(u: TicketUser): AdminSupportRow['user'] {
  return {
    id: u.id,
    name: u.fullName || u.firstName || (u.username ? `@${u.username}` : `#${u.telegramId}`),
    username: u.username,
    telegramId: u.telegramId.toString(),
    isPro: anyProOf(u, u.examPasses),
  };
}

/** Oxirgi admin javobidan keyingi foydalanuvchi xabarlari soni (har bir murojaat uchun). */
async function unreadCounts(ids: string[]): Promise<Map<string, number>> {
  if (!ids.length) return new Map();
  const rows = await prisma.$queryRaw<{ ticket_id: string; n: number }[]>`
    SELECT m.ticket_id, count(*)::int AS n FROM support_messages m
    WHERE m.ticket_id = ANY(${ids}) AND m.author = 'user'
      AND m.created_at > COALESCE((SELECT max(a.created_at) FROM support_messages a WHERE a.ticket_id = m.ticket_id AND a.author = 'admin'), 'epoch'::timestamp)
    GROUP BY m.ticket_id`;
  return new Map(rows.map((r) => [r.ticket_id, Number(r.n)]));
}

async function lastMessages(ids: string[]): Promise<Map<string, AdminSupportRow['lastMessage']>> {
  if (!ids.length) return new Map();
  const rows = await prisma.$queryRaw<{ ticket_id: string; author: string; text: string; created_at: Date }[]>`
    SELECT DISTINCT ON (ticket_id) ticket_id, author, left(text, ${PREVIEW + 1}::int) AS text, created_at FROM support_messages
    WHERE ticket_id = ANY(${ids}) ORDER BY ticket_id, created_at DESC, id DESC`;
  return new Map(rows.map((r) => [r.ticket_id, { author: r.author === 'admin' ? 'admin' : 'user', text: preview(r.text), at: r.created_at.toISOString() }]));
}

async function rows(tickets: Ticket[]): Promise<AdminSupportRow[]> {
  const ids = tickets.map((t) => t.id);
  const [unread, last] = await Promise.all([unreadCounts(ids), lastMessages(ids)]);
  return tickets.map((t) => ({
    id: t.id,
    user: supportUser(t.user),
    topic: asTopic(t.topic),
    status: asStatus(t.status),
    lastMessage: last.get(t.id) ?? null,
    lastMessageAt: t.lastMessageAt.toISOString(),
    unread: unread.get(t.id) ?? 0,
    createdAt: t.createdAt.toISOString(),
  }));
}

async function thread(id: string): Promise<AdminSupportThread> {
  const t = await prisma.supportTicket.findUnique({ where: { id }, include: { user: { select: userSelect }, messages: { orderBy: { createdAt: 'asc' } } } });
  if (!t) throw notFound('Murojaat topilmadi');
  const adminIds = [...new Set(t.messages.map((m) => m.adminId).filter((x): x is string => !!x))];
  const admins = adminIds.length ? await prisma.adminUser.findMany({ where: { id: { in: adminIds } }, select: { id: true, name: true } }) : [];
  const nameOf = new Map(admins.map((a) => [a.id, a.name]));
  const [row] = await rows([t]);
  return {
    ...row,
    user: { ...row.user, botBlocked: t.user.botBlocked, botStarted: t.user.botStarted },
    messages: t.messages.map((m) => ({
      id: m.id,
      author: m.author === 'admin' ? 'admin' : 'user',
      adminName: m.author === 'admin' ? (m.adminId ? (nameOf.get(m.adminId) ?? null) : null) : null,
      text: m.text,
      mediaId: m.mediaId,
      at: m.createdAt.toISOString(),
    })),
  };
}

export async function adminSupportRoutes(app: FastifyInstance) {
  const guard = { preHandler: perm('support.reply') };

  app.get('/support', guard, async (req): Promise<AdminSupportListRes> => {
    const { page, pageSize } = paging(req.query);
    const { status } = z.object({ status: z.enum(STATUSES).optional().or(z.literal('').transform(() => undefined)) }).parse(req.query);
    const where: Prisma.SupportTicketWhereInput = status ? { status } : {};
    const [items, total, byStatus] = await Promise.all([
      prisma.supportTicket.findMany({ where, include: { user: { select: userSelect } }, orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
      prisma.supportTicket.count({ where }),
      prisma.supportTicket.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    const counts = { open: 0, answered: 0, closed: 0 };
    for (const r of byStatus) if ((STATUSES as readonly string[]).includes(r.status)) counts[r.status as Status] = r._count._all;
    return { items: await rows(items), total, page, pageSize, counts };
  });

  app.get('/support/:id', guard, async (req): Promise<AdminSupportThread> => thread(idParam.parse(req.params).id));

  app.post('/support/:id/reply', guard, async (req): Promise<AdminSupportThread> => {
    const { id } = idParam.parse(req.params);
    const { text } = z.object({ text: z.string().trim().min(1).max(4000) }).parse(req.body);
    const t = await prisma.supportTicket.findUnique({ where: { id }, select: { userId: true } });
    if (!t) throw notFound('Murojaat topilmadi');
    await supportReply(id, text, req.admin.id);
    await audit(req, 'reply', 'support', id, { userId: t.userId, length: [...text].length });
    return thread(id);
  });

  app.patch('/support/:id', guard, async (req): Promise<AdminSupportThread> => {
    const { id } = idParam.parse(req.params);
    const { status } = z.object({ status: z.enum(STATUSES) }).parse(req.body);
    const t = await prisma.supportTicket.findUnique({ where: { id }, select: { userId: true, status: true } });
    if (!t) throw notFound('Murojaat topilmadi');
    await prisma.supportTicket.update({ where: { id }, data: { status } });
    await audit(req, 'status', 'support', id, { userId: t.userId, status, before: t.status });
    return thread(id);
  });
}
