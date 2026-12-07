import jwt from 'jsonwebtoken';
import type { AdminRole } from '@marra/shared';
import { config } from '../config';

export interface UserToken {
  sub: string; // user id
  tg: string; // telegram id
  typ: 'user';
  /** Sessiya id si (user_sessions) — «Qurilmalar»dan chiqarilsa token yaroqsiz. Eski tokenlarda yo'q. */
  sid?: string;
  /** Berilgan / tugash vaqti (sek, jsonwebtoken qo'yadi): sid'siz eski tokenlar «boshqa qurilmalardan chiqish» chegarasi bilan solishtiriladi. */
  iat?: number;
  exp?: number;
}

export interface AdminToken {
  sub: string; // admin id
  role: AdminRole;
  typ: 'admin';
  /**
   * Token avlodi (Redis'dagi `admin:tokgen:<id>` bilan solishtiriladi). Parol almashtirilganda yoki admin
   * o'chirilganda avlod oshiriladi — o'g'irlangan eski tokenlar 12 soat kutmasdan yaroqsiz bo'ladi.
   * Eski tokenlarda yo'q — 0 deb olinadi.
   */
  gen?: number;
}

/** Brauzer sessiyasi (parolsiz kirish, Telegram bot orqali) — 30 kun; Mini App tokeni — JWT_TTL_SEC (har ochilishda yangilanadi). */
export const WEB_JWT_TTL_SEC = 30 * 86400;

/**
 * `ttlSec` — boshqa muddat (brauzer uchun WEB_JWT_TTL_SEC). `sid` — kirish sessiyasi (services/sessions.ts):
 * requireUser har so'rovda sessiya bekor qilinmaganini tekshiradi («Qurilmalar» → «Chiqish»).
 */
export function signUserToken(userId: string, telegramId: bigint | string, opts: { ttlSec?: number; sid?: string } = {}): string {
  const payload: UserToken = { sub: userId, tg: String(telegramId), typ: 'user', ...(opts.sid ? { sid: opts.sid } : {}) };
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: opts.ttlSec ?? config.JWT_TTL_SEC,
    algorithm: 'HS256',
  });
}

export function verifyUserToken(token: string): UserToken | null {
  try {
    const p = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }) as UserToken;
    return p.typ === 'user' && typeof p.sub === 'string' ? p : null;
  } catch {
    return null;
  }
}

export function signAdminToken(adminId: string, role: AdminRole, gen = 0): string {
  return jwt.sign({ sub: adminId, role, typ: 'admin', gen } satisfies AdminToken, config.ADMIN_JWT_SECRET, {
    expiresIn: 12 * 3600,
    algorithm: 'HS256',
  });
}

export function verifyAdminToken(token: string): AdminToken | null {
  try {
    const p = jwt.verify(token, config.ADMIN_JWT_SECRET, { algorithms: ['HS256'] }) as AdminToken;
    return p.typ === 'admin' && typeof p.sub === 'string' ? p : null;
  } catch {
    return null;
  }
}
