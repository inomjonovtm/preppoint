import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { authenticator } from 'otplib';
import type { AdminUser, Prisma } from '@prisma/client';
import {
  addDaysStr,
  formatScore,
  isExamCode,
  tashkentDayStart,
  tashkentToday,
  type AdminAccountRow,
  type AdminCenterDetail,
  type AdminCenterMemberRow,
  type AdminCenterProgress,
  type CenterBehindRes,
  type AdminCenterRes,
  type AdminCenterRow,
  type AdminRole,
  type Paged,
} from '@marra/shared';
import { prisma } from '../../../db';
import { config } from '../../../config';
import { HttpError, notFound } from '../../../lib/errors';
import { computeStreak } from '../../../services/streak';
import { scoreOf } from '../../../services/goalSummary';
import { centerBehind, centerTelegramLink, nudgeMember, centerGoalProgress, centerMemberOf, centerOfAdmin, centerRow, centerRows, centerStats, decideMember, grantCenterPro, memberInclude, memberRow, memberRows } from '../../../services/centers';
import { audit, idParam, mapPrismaError, paging, perm } from './helpers';

/**
 * O'quv markazlari.
 *  - Bosh admin (centers.manage): /centers — markazlar, ularning adminlari.
 *  - Markaz admini (role = center, center.own): /center — faqat o'z markazi; markaz id si har doim adminning
 *    bazadagi akkauntidan olinadi, klientdan kelgan id ishlatilmaydi.
 */

/**
 * Markaz roli kira oladigan admin yo'llari: /admin/center*, /admin/me* (profil, parol). /admin/auth/* — kirishsiz.
 * Qolgan hamma narsa (kelajakda qo'shiladiganlari ham) — 403 (requireAdmin da tekshiriladi).
 */
export function centerRoleAllows(routeUrl: string): boolean {
  return /^(\/api)?\/admin\/(center|me)(\/|$)/.test(routeUrl);
}

const dayStr = z
  .string()
  .trim()
  .max(10)
  .nullable()
  .optional()
  .refine((v) => !v || !!tashkentDayStart(v), { message: "Sana «YYYY-MM-DD» ko'rinishida bo'lsin" })
  .transform((v) => (v ? v : null));

const centerFields = {
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().max(80),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(40),
  contractNo: z.string().trim().max(60),
  contractUntil: dayStr,
  proSeats: z.number().int().min(0).max(100_000),
  active: z.boolean(),
};
const createBody = z.object({
  ...centerFields,
  city: centerFields.city.default(''),
  address: centerFields.address.default(''),
  phone: centerFields.phone.default(''),
  contractNo: centerFields.contractNo.default(''),
  proSeats: centerFields.proSeats.default(0),
  active: centerFields.active.default(true),
});
const updateBody = z.object(centerFields).partial();

const memberStatus = z.enum(['pending', 'approved', 'rejected', 'removed']);

function accountRow(a: AdminUser): AdminAccountRow {
  return { id: a.id, email: a.email, name: a.name, role: a.role as AdminRole, isActive: a.isActive, createdAt: a.createdAt.toISOString(), lastLoginAt: a.lastLoginAt?.toISOString() ?? null };
}

function memberWhere(centerId: string, q: { status?: string; q?: string }): Prisma.CenterMemberWhereInput {
  const and: Prisma.CenterMemberWhereInput[] = [{ centerId }];
  if (q.status) and.push({ status: q.status });
  if (q.q) {
    const s = q.q.replace(/^@/, '');
    and.push({ OR: [{ fullName: { contains: q.q, mode: 'insensitive' } }, { groupName: { contains: q.q, mode: 'insensitive' } }, { user: { username: { contains: s, mode: 'insensitive' } } }] });
  }
  return { AND: and };
}

async function membersPage(centerId: string, query: unknown): Promise<Paged<AdminCenterMemberRow>> {
  const { page, pageSize } = paging(query);
  const q = z.object({ status: memberStatus.optional().or(z.literal('').transform(() => undefined)), q: z.string().trim().max(100).optional() }).parse(query);
  const where = memberWhere(centerId, q);
  const [items, total] = await Promise.all([
    prisma.centerMember.findMany({ where, include: memberInclude, orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
    prisma.centerMember.count({ where }),
  ]);
  return { items: await memberRows(items), total, page, pageSize };
}

async function centerDetail(id: string): Promise<AdminCenterDetail> {
  const c = await prisma.learningCenter.findUnique({ where: { id } });
  if (!c) throw notFound('Markaz topilmadi');
  const now = new Date();
  const [[row], members, grants, admins] = await Promise.all([
    centerRows([c]),
    prisma.centerMember.findMany({ where: { centerId: id }, include: memberInclude, orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }], take: 500 }),
    prisma.centerProGrant.findMany({ where: { centerId: id, endsAt: { gt: now } }, orderBy: { endsAt: 'asc' } }),
    prisma.adminUser.findMany({ where: { role: 'center', centerId: id }, orderBy: { createdAt: 'asc' } }),
  ]);
  const memberList = await memberRows(members, now);
  const nameOf = new Map(memberList.map((m) => [m.userId, m.fullName || m.tgName]));
  return {
    ...row,
    memberList,
    grants: grants.map((g) => ({ id: g.id, userId: g.userId, memberName: nameOf.get(g.userId) ?? '—', grantedBy: g.grantedBy, startsAt: g.startsAt.toISOString(), endsAt: g.endsAt.toISOString() })),
    admins: admins.map(accountRow),
  };
}

export async function adminCenterRoutes(app: FastifyInstance) {
  // ───────────── Bosh admin: markazlar ─────────────
  const manage = { preHandler: perm('centers.manage') };

  app.get('/centers', manage, async (req): Promise<Paged<AdminCenterRow>> => {
    const { page, pageSize } = paging(req.query);
    const { q } = z.object({ q: z.string().trim().max(100).optional() }).parse(req.query);
    const where: Prisma.LearningCenterWhereInput = q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { city: { contains: q, mode: 'insensitive' } }, { contractNo: { contains: q, mode: 'insensitive' } }] } : {};
    const [items, total] = await Promise.all([
      prisma.learningCenter.findMany({ where, orderBy: [{ active: 'desc' }, { name: 'asc' }], skip: (page - 1) * pageSize, take: pageSize }),
      prisma.learningCenter.count({ where }),
    ]);
    return { items: await centerRows(items), total, page, pageSize };
  });

  app.post('/centers', manage, async (req): Promise<AdminCenterRow> => {
    const body = createBody.parse(req.body);
    const c = await prisma.learningCenter.create({ data: body });
    await audit(req, 'create', 'center', c.id, body);
    return centerRow(c, { members: 0, pending: 0, activeGrants: 0 });
  });

  app.get('/centers/:id', manage, async (req): Promise<AdminCenterDetail> => centerDetail(idParam.parse(req.params).id));

  app.patch('/centers/:id', manage, async (req): Promise<AdminCenterRow> => {
    const { id } = idParam.parse(req.params);
    const body = updateBody.parse(req.body ?? {});
    const before = await prisma.learningCenter.findUnique({ where: { id } });
    if (!before) throw notFound('Markaz topilmadi');
    const c = await prisma.learningCenter.update({ where: { id }, data: body });
    await audit(req, 'update', 'center', id, { ...body, before: { name: before.name, proSeats: before.proSeats, contractUntil: before.contractUntil, active: before.active } });
    return (await centerRows([c]))[0];
  });

  app.delete('/centers/:id', manage, async (req) => {
    const { id } = idParam.parse(req.params);
    const c = await prisma.learningCenter.findUnique({ where: { id }, include: { _count: { select: { members: true, grants: true } } } });
    if (!c) throw notFound('Markaz topilmadi');
    if (c._count.members || c._count.grants) throw new HttpError(409, 'has_members', "Markazda o'quvchilar yoki berilgan Pro bor — o'chirish o'rniga faolsizlantiring");
    await prisma.$transaction([
      // markaz adminlari darhol kira olmay qoladi (requireAdmin har so'rovda isActive ni tekshiradi)
      prisma.adminUser.updateMany({ where: { role: 'center', centerId: id }, data: { isActive: false } }),
      prisma.learningCenter.delete({ where: { id } }),
    ]);
    await audit(req, 'delete', 'center', id, { name: c.name });
    return { ok: true };
  });

  app.get('/centers/:id/admins', manage, async (req): Promise<AdminAccountRow[]> => {
    const { id } = idParam.parse(req.params);
    if (!(await prisma.learningCenter.findUnique({ where: { id }, select: { id: true } }))) throw notFound('Markaz topilmadi');
    const rows = await prisma.adminUser.findMany({ where: { role: 'center', centerId: id }, orderBy: { createdAt: 'asc' } });
    return rows.map(accountRow);
  });

  app.post('/centers/:id/admins', manage, async (req) => {
    const { id } = idParam.parse(req.params);
    const body = z.object({ email: z.string().trim().email().max(200), name: z.string().trim().min(1).max(100), password: z.string().min(10).max(200) }).parse(req.body);
    if (!(await prisma.learningCenter.findUnique({ where: { id }, select: { id: true } }))) throw notFound('Markaz topilmadi');
    const totpSecret = authenticator.generateSecret();
    let a: AdminUser;
    try {
      a = await prisma.adminUser.create({
        data: { email: body.email.toLowerCase(), name: body.name, role: 'center', centerId: id, passwordHash: await bcrypt.hash(body.password, 12), totpSecret },
      });
    } catch (e) {
      mapPrismaError(e, { unique: 'Bu email bilan admin allaqachon bor' });
    }
    await audit(req, 'create', 'admin', a.id, { email: a.email, role: 'center', centerId: id });
    const admin = accountRow(a);
    if (!config.ADMIN_2FA) return { admin, twoFactor: false };
    return { admin, twoFactor: true, totpSecret, otpauthUrl: authenticator.keyuri(a.email, 'PrepPoint Admin', totpSecret) };
  });

  /** Owner: istalgan markazning «Orqada qolganlar» ro'yxati. */
  app.get('/centers/:id/behind', manage, async (req): Promise<CenterBehindRes> => {
    const { id } = idParam.parse(req.params);
    if (!(await prisma.learningCenter.findUnique({ where: { id }, select: { id: true } }))) throw notFound('Markaz topilmadi');
    return centerBehind(id);
  });

  // ───────────── Markaz admini: faqat o'z markazi ─────────────
  const own = { preHandler: perm('center.own') };

  app.get('/center', own, async (req): Promise<AdminCenterRes> => {
    const c = await centerOfAdmin(req.admin.id);
    const { row, stats } = await centerStats(c);
    return { center: row, stats };
  });

  app.get('/center/members', own, async (req): Promise<Paged<AdminCenterMemberRow>> => {
    const c = await centerOfAdmin(req.admin.id);
    return membersPage(c.id, req.query);
  });

  app.patch('/center/members/:id', own, async (req): Promise<AdminCenterMemberRow> => {
    const { id } = idParam.parse(req.params);
    const { status } = z.object({ status: z.enum(['approved', 'rejected', 'removed']) }).parse(req.body);
    const c = await centerOfAdmin(req.admin.id);
    const m = await centerMemberOf(c.id, id);
    const { before } = await decideMember(c.id, id, status, req.admin.email);
    await audit(req, 'member_status', 'center', c.id, { memberId: id, userId: m.userId, status, before });
    return memberRow(id);
  });

  app.post('/center/members/:id/pro', own, async (req): Promise<AdminCenterMemberRow> => {
    const { id } = idParam.parse(req.params);
    const c = await centerOfAdmin(req.admin.id);
    const g = await grantCenterPro(c.id, id, req.admin.email);
    await audit(req, 'grant_pro', 'center', c.id, { memberId: id, userId: g.userId, grantId: g.grantId, days: 30, endsAt: g.endsAt.toISOString(), proUntil: g.proUntil.toISOString() });
    return memberRow(id);
  });

  /** Orqada qolganlar: rejadan orqada yoki 2+ kun dars qilmagan tasdiqlangan a'zolar. */
  app.get('/center/behind', own, async (req): Promise<CenterBehindRes> => centerBehind((await centerOfAdmin(req.admin.id)).id));

  /** O'quvchiga bot orqali eslatma — kuniga bir marta. */
  app.post('/center/members/:id/nudge', own, async (req) => {
    const { id } = idParam.parse(req.params);
    const c = await centerOfAdmin(req.admin.id);
    await nudgeMember(c.id, id);
    await audit(req, 'nudge', 'center', c.id, { memberId: id });
    return { ok: true };
  });

  /**
   * Admin Telegram'ini bog'lash: bir martalik bot havolasi. Har qanday rol — markaz admini kunlik hisobotni,
   * egasi va qo'llab-quvvatlash yangi murojaatlarni shu Telegram'ga oladi (bot/support.ts).
   */
  app.post('/me/telegram-link', async (req) => centerTelegramLink(req.admin.id));

  app.get('/center/members/:id/progress', own, async (req): Promise<AdminCenterProgress> => {
    const { id } = idParam.parse(req.params);
    const c = await centerOfAdmin(req.admin.id);
    const m = await centerMemberOf(c.id, id);
    if (m.status !== 'approved') throw new HttpError(409, 'not_approved', "O'quvchi tasdiqlanmagan");
    const userId = m.userId;
    const today = tashkentToday();
    const [member, goals, attempts, testsDone, days] = await Promise.all([
      memberRow(id),
      centerGoalProgress(userId, today),
      prisma.attempt.findMany({ where: { userId }, orderBy: { startedAt: 'desc' }, take: 30, include: { test: { select: { title: true, subject: { select: { examCode: true } } } } } }),
      prisma.attempt.count({ where: { userId, status: 'submitted' } }),
      prisma.$queryRaw<{ d: string }[]>`
        SELECT DISTINCT to_char(submitted_at + interval '5 hours', 'YYYY-MM-DD') AS d FROM attempts WHERE user_id = ${userId} AND status = 'submitted' AND submitted_at IS NOT NULL
        UNION
        SELECT DISTINCT to_char(created_at + interval '5 hours', 'YYYY-MM-DD') AS d FROM events WHERE user_id = ${userId} AND name IN ('review_answer', 'drill_answer')`,
    ]);
    const active = days.map((r) => r.d);
    const from = addDaysStr(today, -27);
    return {
      member,
      goals,
      attempts: attempts.map((a) => {
        const exam = isExamCode(a.test.subject.examCode) ? a.test.subject.examCode : 'milliy';
        const s = a.status === 'submitted' ? scoreOf(a.result) : null;
        return { id: a.id, test: a.test.title, kind: a.kind, status: a.status, score: s === null ? null : formatScore(exam, s), startedAt: a.startedAt.toISOString(), submittedAt: a.submittedAt?.toISOString() ?? null };
      }),
      streak: computeStreak(active, today).streak,
      testsDone,
      activeDays: active.filter((d) => d >= from && d <= today).sort(),
      lastSeenAt: member.lastSeenAt,
    };
  });
}
