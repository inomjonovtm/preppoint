/**
 * Qattiq paywall (2026-12-07): Pro'siz foydalanuvchiga faqat kirish, onboarding, bepul daraja testi, to'lov, profil,
 * yordam va markazga qo'shilish ochiq. Qolgan har bir foydalanuvchi yo'li — 402 `pro_required`. Imtihon bo'yicha
 * aniqroq tekshiruv (test boshlash, natija, reja) xizmatlarda qoladi; bu yerda — kamida bitta faol Pro.
 * `paywall.hard` o'chirilsa — darvoza ishlamaydi (eski yumshoq rejim).
 */
import type { FastifyRequest, RouteOptions } from 'fastify';
import { prisma } from '../db';
import { HttpError } from '../lib/errors';
import { settings } from '../services/settings';
import { hasAnyPro } from '../services/subscription';

export const OPEN_ROUTES: ReadonlySet<string> = new Set([
  'GET /api/me',
  'PATCH /api/me',
  'PUT /api/me/profile',
  'POST /api/promo',
  'GET /api/me/payments',
  'GET /api/me/sessions',
  'DELETE /api/me/sessions/:id',
  'POST /api/me/sessions/revoke-others',
  'GET /api/premium/plans',
  'POST /api/premium/invoice',
  'POST /api/premium/checkout',
  'GET /api/premium/orders/:id',
  'POST /api/premium/cancel',
  'POST /api/premium/resume',
  'POST /api/goals',
  'PATCH /api/goals/:id',
  'DELETE /api/goals/:id',
  'GET /api/plan',
  'GET /api/today',
  'GET /api/exam-dates',
  'GET /api/subjects',
  'GET /api/tests',
  'POST /api/tests/:id/start',
  'GET /api/attempts/:id',
  'PUT /api/attempts/:id/answers',
  'POST /api/attempts/:id/section/next',
  'POST /api/attempts/:id/submit',
  'GET /api/referral',
  'GET /api/support',
  'POST /api/support',
  'POST /api/support/:id/close',
  'GET /api/centers',
  'GET /api/center/me',
  'POST /api/center/join',
  'POST /api/center/leave',
  'GET /api/paywall/:goalId',
]);

/** Ro'yxatdan o'tgan foydalanuvchi yo'llari (`onRoute` yig'adi) — testlar shu jadvalni aylanib chiqadi. */
export const userRouteTable: { method: string; url: string }[] = [];

export function collectUserRoute(r: RouteOptions): void {
  for (const m of [r.method].flat()) {
    const row = { method: m, url: r.url ?? '' };
    if (m !== 'HEAD' && !userRouteTable.some((x) => x.method === row.method && x.url === row.url)) userRouteTable.push(row);
  }
}

export async function requirePro(req: FastifyRequest): Promise<void> {
  if (!settings.bool('paywall.hard')) return;
  if (OPEN_ROUTES.has(`${req.method} ${req.routeOptions.url ?? ''}`)) return;
  const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { id: true, premiumUntil: true, proUntil: true } });
  if (user && (await hasAnyPro(user))) return;
  throw new HttpError(402, 'pro_required', 'Pro kerak');
}
