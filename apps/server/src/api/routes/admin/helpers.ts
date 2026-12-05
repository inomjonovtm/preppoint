import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import type { AdminPermission, AdminRole } from '@marra/shared';
import { prisma } from '../../../db';
import { badRequest, conflict, forbidden, notFound } from '../../../lib/errors';

declare module 'fastify' {
  interface FastifyRequest {
    admin: { id: string; email: string; role: AdminRole; permissions: AdminPermission[] };
  }
}

/** preHandler funksiyasi + qaysi ruxsat(lar)ni talab qilishi (testlarda tekshiriladi). */
export type PermGuard = ((req: FastifyRequest) => Promise<void>) & { permissions: AdminPermission[] };

export function perm(p: AdminPermission): PermGuard {
  const fn = async (req: FastifyRequest) => {
    if (!req.admin?.permissions.includes(p)) throw forbidden('forbidden', "Ruxsat yo'q");
  };
  return Object.assign(fn, { permissions: [p] });
}

/** Ruxsatlardan birortasi yetarli. */
export function permAny(...ps: AdminPermission[]): PermGuard {
  const fn = async (req: FastifyRequest) => {
    if (!ps.some((p) => req.admin?.permissions.includes(p))) throw forbidden('forbidden', "Ruxsat yo'q");
  };
  return Object.assign(fn, { permissions: ps });
}

/** Har bir admin harakati audit_log ga yoziladi. */
export async function audit(req: FastifyRequest, action: string, entity: string, entityId: string | null, data: unknown = {}): Promise<void> {
  await prisma.auditLog.create({ data: { actor: req.admin.email, action, entity, entityId, data: JSON.parse(JSON.stringify(data ?? {}, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))) } });
}

export function paging(q: unknown) {
  return z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), pageSize: z.coerce.number().int().min(1).max(200).default(25) }).parse(q);
}

export const idParam = z.object({ id: z.string().min(1).max(64) });


/** Prisma xatolarini HTTP xatolarga aylantiradi (P2025 → 404, P2002 → 409, P2003 → 400). */
export function mapPrismaError(e: unknown, messages: { unique?: string; fk?: string } = {}): never {
  const code = (e as { code?: string })?.code;
  if (code === 'P2025') throw notFound();
  if (code === 'P2002') throw conflict(messages.unique ?? 'Bunday yozuv allaqachon bor');
  if (code === 'P2003') throw badRequest(messages.fk ?? "Bog'liq ma'lumotlar bor");
  throw e;
}

/** Foydalanuvchi borligini tekshiradi (aks holda 404). */
export async function requireUserExists(id: string) {
  const u = await prisma.user.findUnique({ where: { id }, select: { id: true, telegramId: true, firstName: true } });
  if (!u) throw notFound('Foydalanuvchi topilmadi');
  return u;
}

/**
 * ISO yoki YYYY-MM-DD (Toshkent kuni) → Date. `endOfDay` — sana-only qiymat uchun keyingi kun boshi
 * (oraliq yuqori chegarasi `lt` bilan, shu kun ham kiradi).
 */
function dateParam(endOfDay: boolean) {
  return z
    .string()
    .max(40)
    .optional()
    .transform((v, ctx) => {
      if (!v) return undefined;
      const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(v);
      const d = dateOnly ? new Date(`${v}T00:00:00+05:00`) : new Date(v);
      if (Number.isNaN(d.getTime())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Sana noto'g'ri" });
        return z.NEVER;
      }
      return dateOnly && endOfDay ? new Date(d.getTime() + 86400_000) : d;
    });
}
export const dateQ = dateParam(false);
export const dateEndQ = dateParam(true);
