import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { authenticator } from 'otplib';
import type { Prisma, AdminUser } from '@prisma/client';
import { EXPORT_MAX_ROWS, type AdminAccountRow, type AdminMe, type AdminRole, type AuditEntry, type Paged } from '@marra/shared';
import { ROLE_PERMISSIONS } from '@marra/shared';
import { prisma } from '../../../db';
import { config } from '../../../config';
import { HttpError, badRequest, forbidden, notFound, rateLimited, unauthorized } from '../../../lib/errors';
import { audit, dateEndQ, dateQ, idParam, mapPrismaError, paging, perm } from './helpers';
import { hit } from '../../../lib/rateLimit';
import { redis } from '../../../redis';
import { signAdminToken, verifyAdminToken } from '../../../auth/jwt';
import { adminUserRoutes } from './users';
import { adminContentRoutes } from './content';
import { adminPlatformRoutes } from './platform';
import { adminInsightRoutes } from './insights';
import { adminQualityRoutes } from './quality';
import { adminSupportRoutes } from './support';
import { adminCenterRoutes, centerRoleAllows } from './centers';

authenticator.options = { window: 1 };

const ROLES = ['owner', 'content', 'support'] as const;
/** Topilmagan email uchun ham bcrypt ishlasin (javob vaqti bo'yicha emailni aniqlab bo'lmasin). */
const DUMMY_HASH = bcrypt.hashSync('marra-dummy-password', 12);
/** Bitta email uchun ketma-ket muvaffaqiyatsiz urinishlar: shundan keyin LOCK_SEC ga bloklanadi. */
const MAX_FAILS = 8;
const LOCK_SEC = 15 * 60;
const failKey = (email: string) => `adminfail:${email}`;

/**
 * Admin tokenlari avlodi: parol almashtirilganda, admin o'chirilganda yoki roli o'zgarganda oshiriladi —
 * avvalgi (masalan, o'g'irlangan) tokenlar darhol 401 oladi. Redis ma'lumoti yo'qolsa avlod 0 ga qaytadi:
 * oshirilgan avlodli tokenlar ham yaroqsiz bo'ladi (qayta kirish kerak) — xavfsiz tomonga.
 */
const genKey = (adminId: string) => `admin:tokgen:${adminId}`;
export async function adminTokenGen(adminId: string): Promise<number> {
  return Number(await redis().get(genKey(adminId))) || 0;
}
export async function revokeAdminTokens(adminId: string): Promise<number> {
  return redis().incr(genKey(adminId));
}

async function requireAdmin(req: FastifyRequest, _reply: FastifyReply) {
  const h = req.headers.authorization;
  const p = h?.startsWith('Bearer ') ? verifyAdminToken(h.slice(7)) : null;
  if (!p) throw unauthorized();
  const a = await prisma.adminUser.findUnique({ where: { id: p.sub } });
  if (!a || !a.isActive) throw unauthorized();
  if ((p.gen ?? 0) !== (await adminTokenGen(a.id))) throw unauthorized('Sessiya yakunlangan — qayta kiring');
  const role = a.role as AdminRole;
  req.admin = { id: a.id, email: a.email, role, permissions: ROLE_PERMISSIONS[role] ?? [] };
  // o'quv markaz admini: faqat /center* va /me* (ruxsatsiz yo'llar ham, kelajakdagilari ham — yopiq)
  if (role === 'center' && !centerRoleAllows(req.routeOptions.url ?? '')) throw forbidden('forbidden', "Ruxsat yo'q");
}

/** Admin profili; markaz admini uchun markaz id va nomi ham. */
async function adminMe(a: AdminUser): Promise<AdminMe> {
  const role = a.role as AdminRole;
  const center = role === 'center' && a.centerId ? await prisma.learningCenter.findUnique({ where: { id: a.centerId }, select: { id: true, name: true } }) : null;
  return { id: a.id, email: a.email, name: a.name, role, permissions: ROLE_PERMISSIONS[role] ?? [], centerId: center?.id ?? null, centerName: center?.name ?? null, telegramLinked: a.telegramId !== null };
}

function accountRow(a: AdminUser): AdminAccountRow {
  return { id: a.id, email: a.email, name: a.name, role: a.role as AdminRole, isActive: a.isActive, createdAt: a.createdAt.toISOString(), lastLoginAt: a.lastLoginAt?.toISOString() ?? null };
}

const auditQuery = z.object({
  actor: z.string().trim().max(200).optional(),
  action: z.string().trim().max(60).optional(),
  entity: z.string().trim().max(60).optional(),
  entityId: z.string().trim().max(64).optional(),
  /** Shu foydalanuvchiga oid barcha yozuvlar (entity=user yoki data.userId/targetId). */
  userId: z.string().trim().max(64).optional(),
  from: dateQ,
  /** YYYY-MM-DD — shu kun ham kiradi. */
  to: dateEndQ,
});

export function buildAuditWhere(q: z.infer<typeof auditQuery>): Prisma.AuditLogWhereInput {
  const and: Prisma.AuditLogWhereInput[] = [];
  if (q.actor) and.push({ actor: { contains: q.actor, mode: 'insensitive' } });
  if (q.action) and.push({ action: { contains: q.action, mode: 'insensitive' } });
  if (q.entity) and.push({ entity: q.entity });
  if (q.entityId) and.push({ entityId: q.entityId });
  if (q.userId) {
    and.push({
      OR: [{ entity: 'user', entityId: q.userId }, { data: { path: ['userId'], equals: q.userId } }, { data: { path: ['targetId'], equals: q.userId } }],
    });
  }
  if (q.from) and.push({ createdAt: { gte: q.from } });
  if (q.to) and.push({ createdAt: { lt: q.to } });
  return and.length ? { AND: and } : {};
}

const toAudit = (a: { id: string; actor: string; action: string; entity: string; entityId: string | null; data: unknown; createdAt: Date }): AuditEntry => ({ ...a, createdAt: a.createdAt.toISOString() });

export async function adminRoutes(app: FastifyInstance) {
  app.post('/auth/login', async (req) => {
    if (!(await hit(`admin:${req.ip}`, 'auth'))) throw rateLimited();
    const body = z
      .object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200), totp: z.string().regex(/^\d{6}$/).optional().or(z.literal('')) })
      .parse(req.body);
    const email = body.email.toLowerCase();
    // akkaunt bo'yicha blok: IP almashtirib parol tanlashga yo'l qo'ymaydi
    const fk = failKey(email);
    if (Number((await redis().get(fk)) ?? 0) >= MAX_FAILS) {
      if ((await redis().ttl(fk)) === -1) await redis().expire(fk, LOCK_SEC);
      throw rateLimited();
    }
    const failed = async (reason: string, adminId: string | null) => {
      const n = await redis().incr(fk);
      // TTL'siz qolgan hisoblagich (INCR dan keyin EXPIRE bajarilmay qolgan) akkauntni abadiy bloklamasin
      if (n === 1 || (await redis().ttl(fk)) === -1) await redis().expire(fk, LOCK_SEC);
      // audit jurnali noma'lum emaillar bilan to'lib ketmasin: faqat mavjud akkauntlar yoziladi
      if (adminId) await prisma.auditLog.create({ data: { actor: email, action: 'login_failed', entity: 'admin', entityId: adminId, data: { ip: req.ip, reason } } });
    };
    const a = await prisma.adminUser.findUnique({ where: { email } });
    const okPass = await bcrypt.compare(body.password, a && a.isActive ? a.passwordHash : DUMMY_HASH);
    if (!a || !a.isActive || !okPass) {
      await failed(!a ? 'unknown_email' : !a.isActive ? 'inactive' : 'bad_password', a?.id ?? null);
      throw new HttpError(401, 'invalid_credentials', "Email yoki parol noto'g'ri");
    }
    // 2FA faqat ADMIN_2FA=true bo'lsa so'raladi (standart: o'chiq — email + parol yetarli)
    if (config.ADMIN_2FA) {
      if (!body.totp) throw new HttpError(401, 'totp_required', '2FA kodini kiriting');
      if (!authenticator.check(body.totp, a.totpSecret)) {
        await failed('bad_totp', a.id);
        throw new HttpError(401, 'invalid_totp', "2FA kodi noto'g'ri");
      }
    }
    await redis().del(fk);
    await prisma.adminUser.update({ where: { id: a.id }, data: { lastLoginAt: new Date() } });
    await prisma.auditLog.create({ data: { actor: a.email, action: 'login', entity: 'admin', entityId: a.id, data: { ip: req.ip } } });
    const role = a.role as AdminRole;
    const admin: AdminMe = await adminMe(a);
    return { token: signAdminToken(a.id, role, await adminTokenGen(a.id)), admin };
  });

  await app.register(async (secured) => {
    secured.addHook('preHandler', requireAdmin);

    secured.get('/me', async (req): Promise<AdminMe> => {
      const a = await prisma.adminUser.findUniqueOrThrow({ where: { id: req.admin.id } });
      return adminMe(a);
    });

    /** O'z parolini o'zgartirish (har qanday rol). */
    secured.post('/me/password', async (req) => {
      if (!(await hit(`admin-pw:${req.admin.id}`, 'auth'))) throw rateLimited();
      const body = z.object({ currentPassword: z.string().min(1).max(200), newPassword: z.string().min(10).max(200) }).parse(req.body);
      const a = await prisma.adminUser.findUniqueOrThrow({ where: { id: req.admin.id } });
      if (!(await bcrypt.compare(body.currentPassword, a.passwordHash))) throw new HttpError(400, 'invalid_credentials', "Joriy parol noto'g'ri");
      if (body.currentPassword === body.newPassword) throw badRequest('Yangi parol eskisidan farq qilsin');
      await prisma.adminUser.update({ where: { id: a.id }, data: { passwordHash: await bcrypt.hash(body.newPassword, 12) } });
      // boshqa qurilmalardagi (yoki o'g'irlangan) sessiyalar yopiladi; joriy sessiyaga yangi token
      const gen = await revokeAdminTokens(a.id);
      await audit(req, 'change_password', 'admin', a.id);
      return { ok: true, token: signAdminToken(a.id, req.admin.role, gen) };
    });

    /**
     * O'z 2FA sirini (qayta) yaratish. ADMIN_2FA keyin yoqilsa ham adminlar tashqarida qolmasligi uchun:
     * avval har bir admin shu yerdan sirni authenticator ilovasiga qo'shadi, keyin .env da ADMIN_2FA=true qilinadi.
     */
    secured.post('/me/totp', async (req) => {
      if (!(await hit(`admin-pw:${req.admin.id}`, 'auth'))) throw rateLimited();
      const body = z.object({ currentPassword: z.string().min(1).max(200) }).parse(req.body);
      const a = await prisma.adminUser.findUniqueOrThrow({ where: { id: req.admin.id } });
      if (!(await bcrypt.compare(body.currentPassword, a.passwordHash))) throw new HttpError(400, 'invalid_credentials', "Joriy parol noto'g'ri");
      const totpSecret = authenticator.generateSecret();
      await prisma.adminUser.update({ where: { id: a.id }, data: { totpSecret } });
      await audit(req, 'totp_reset', 'admin', a.id);
      return { totpSecret, otpauthUrl: authenticator.keyuri(a.email, 'PrepPoint Admin', totpSecret), enforced: config.ADMIN_2FA };
    });

    // ── Adminlar (faqat owner) ──
    secured.get('/admins', { preHandler: perm('admins.manage') }, async () => {
      const rows = await prisma.adminUser.findMany({ orderBy: { createdAt: 'asc' } });
      return rows.map(accountRow);
    });

    secured.post('/admins', { preHandler: perm('admins.manage') }, async (req) => {
      const body = z.object({ email: z.string().trim().email().max(200), name: z.string().trim().min(1).max(100), role: z.enum(ROLES), password: z.string().min(10).max(200) }).parse(req.body);
      const totpSecret = authenticator.generateSecret();
      let a: AdminUser;
      try {
        a = await prisma.adminUser.create({
          data: { email: body.email.toLowerCase(), name: body.name, role: body.role, passwordHash: await bcrypt.hash(body.password, 12), totpSecret },
        });
      } catch (e) {
        mapPrismaError(e, { unique: 'Bu email bilan admin allaqachon bor' });
      }
      await audit(req, 'create', 'admin', a.id, { email: a.email, role: a.role });
      const admin = accountRow(a);
      // TOTP siri baribir saqlanadi — keyinroq ADMIN_2FA yoqilsa ishlatiladi; faqat yoqilganda ko'rsatamiz
      if (!config.ADMIN_2FA) return { admin, twoFactor: false };
      return { admin, twoFactor: true, totpSecret, otpauthUrl: authenticator.keyuri(a.email, 'PrepPoint Admin', totpSecret) };
    });

    secured.patch('/admins/:id', { preHandler: perm('admins.manage') }, async (req) => {
      const { id } = idParam.parse(req.params);
      const body = z
        .object({ role: z.enum(ROLES).optional(), isActive: z.boolean().optional(), name: z.string().trim().min(1).max(100).optional(), password: z.string().min(10).max(200).optional() })
        .parse(req.body ?? {});
      const target = await prisma.adminUser.findUnique({ where: { id } });
      if (!target) throw notFound('Admin topilmadi');
      if (id === req.admin.id && ((body.role && body.role !== target.role) || body.isActive === false)) throw forbidden('forbidden', "O'zingizning rolingizni o'zgartira yoki o'zingizni o'chira olmaysiz");
      if (id === req.admin.id && body.password) throw badRequest("O'z parolingizni «Parolni o'zgartirish» orqali almashtiring");
      // kamida bitta faol owner qolishi shart
      const losesOwner = target.role === 'owner' && target.isActive && ((body.role && body.role !== 'owner') || body.isActive === false);
      if (losesOwner) {
        const owners = await prisma.adminUser.count({ where: { role: 'owner', isActive: true } });
        if (owners <= 1) throw badRequest("Kamida bitta faol owner qolishi kerak");
      }
      const data: Prisma.AdminUserUpdateInput = {};
      if (body.role !== undefined) data.role = body.role;
      if (body.isActive !== undefined) data.isActive = body.isActive;
      if (body.name !== undefined) data.name = body.name;
      if (body.password) data.passwordHash = await bcrypt.hash(body.password, 12);
      const a = await prisma.adminUser.update({ where: { id }, data });
      // parol tiklangan, o'chirilgan yoki roli o'zgargan admin — mavjud tokenlari darhol yaroqsiz
      if (body.password || body.isActive === false || (body.role !== undefined && body.role !== target.role)) await revokeAdminTokens(id);
      const { password, ...rest } = body;
      await audit(req, 'update', 'admin', id, { ...rest, ...(password ? { passwordReset: true } : {}), before: { role: target.role, isActive: target.isActive, name: target.name } });
      return accountRow(a);
    });

    secured.get('/audit', { preHandler: perm('audit.read') }, async (req): Promise<Paged<AuditEntry>> => {
      const { page, pageSize } = paging(req.query);
      const where = buildAuditWhere(auditQuery.parse(req.query));
      const [items, total] = await Promise.all([
        prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
        prisma.auditLog.count({ where }),
      ]);
      return { items: items.map(toAudit), total, page, pageSize };
    });

    secured.get('/audit/export', { preHandler: perm('audit.read') }, async (req) => {
      const q = auditQuery.parse(req.query);
      const items = await prisma.auditLog.findMany({ where: buildAuditWhere(q), orderBy: { createdAt: 'desc' }, take: EXPORT_MAX_ROWS });
      await audit(req, 'export', 'audit', null, { filters: q, count: items.length });
      return { items: items.map(toAudit), truncated: items.length >= EXPORT_MAX_ROWS };
    });

    await secured.register(adminUserRoutes);
    await secured.register(adminContentRoutes);
    await secured.register(adminPlatformRoutes);
    await secured.register(adminInsightRoutes);
    await secured.register(adminQualityRoutes);
    await secured.register(adminSupportRoutes);
    await secured.register(adminCenterRoutes);
  });
}
