import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { redis } from '../redis';

/**
 * Brauzerda parolsiz kirish (Telegram bot orqali).
 *
 *  1) Sayt: POST /api/auth/web/start → 32 baytli tasodifiy token (base64url, 43 belgi) va bot havolasi
 *     `t.me/<bot>?start=login_<token>`. Redis'da faqat tokenning sha256 xeshi kalit sifatida saqlanadi
 *     (`weblogin:<id>`, id = base64url(sha256(token))), 5 daqiqa. Xom token hech qayerga yozilmaydi va loglanmaydi.
 *  2) Bot: `/start login_<token>` — havolani ochgan Telegram foydalanuvchisi `opener` sifatida bir marta qayd
 *     etiladi (HSETNX). Boshqa hisob o'sha havolani ocholmaydi. Xabarda qurilma (brauzer · tizim) va vaqt,
 *     «Tasdiqlash» / «Bekor qilish» tugmalari (callback'da xom token emas, id).
 *  3) Tasdiqlash: faqat `opener` bosa oladi; qaror bir marta (HSETNX `decision`).
 *  4) Sayt: GET /api/auth/web/poll?token= — tasdiqlangan bo'lsa yozuv DEL qilinadi va DEL ni birinchi bo'lib
 *     bajargan so'rovgina JWT oladi (bir martalik). Muddati o'tgan / bekor qilingan — mos holat.
 *
 * Yozuv maydonlari (Redis hash): h (id — doimiy vaqtda solishtiriladi), ua, ip, at, exp (ms), opener, decision
 * ('ok:<userId>' | 'cancel').
 */

export const WEB_LOGIN_TTL_SEC = 300;
/** Tasdiqlangandan keyin sayt tokenni olib ketishi uchun qolgan vaqt (5 daqiqa oxirida tasdiqlansa ham). */
const CONFIRMED_GRACE_SEC = 120;
export const LOGIN_PAYLOAD = /^login_([A-Za-z0-9_-]{43})$/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

const key = (id: string) => `weblogin:${id}`;

/** Token → yozuv id si (sha256, base64url, 43 belgi). */
export function loginId(token: string): string {
  return createHash('sha256').update(token).digest('base64url');
}

function sameId(a: string | undefined, b: string): boolean {
  if (!a) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

type Rec = { h?: string; ua?: string; ip?: string; at?: string; exp?: string; opener?: string; decision?: string };

async function load(id: string): Promise<Rec | null> {
  const r = (await redis().hgetall(key(id))) as Rec;
  if (!r || !sameId(r.h, id)) return null;
  // Redis TTL asosiy cheklov; `exp` — qo'shimcha (soat siljishi, TTL'siz qolgan yozuv)
  if (Number(r.exp) < Date.now()) {
    await redis().del(key(id));
    return null;
  }
  return r;
}

export async function startWebLogin(meta: { ua: string; ip: string }): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString('base64url');
  const id = loginId(token);
  const now = Date.now();
  const expiresAt = new Date(now + WEB_LOGIN_TTL_SEC * 1000);
  const r = redis();
  await r.hset(key(id), { h: id, ua: meta.ua.slice(0, 400), ip: meta.ip.slice(0, 64), at: String(now), exp: String(expiresAt.getTime()) });
  await r.expire(key(id), WEB_LOGIN_TTL_SEC);
  return { token, expiresAt };
}

export type OpenResult = { kind: 'ok'; id: string; ua: string; at: Date } | { kind: 'expired' } | { kind: 'used' };

/** Botda havola ochildi: ochgan Telegram foydalanuvchisi bir marta bog'lanadi. */
export async function openWebLogin(token: string, tgId: string): Promise<OpenResult> {
  if (!TOKEN.test(token)) return { kind: 'expired' };
  const id = loginId(token);
  const rec = await load(id);
  if (!rec) return { kind: 'expired' };
  if (rec.decision) return { kind: 'used' };
  const set = await redis().hsetnx(key(id), 'opener', tgId);
  if (!set && (await redis().hget(key(id), 'opener')) !== tgId) return { kind: 'used' };
  return { kind: 'ok', id, ua: rec.ua ?? '', at: new Date(Number(rec.at)) };
}

export type DecideResult = 'ok' | 'cancelled' | 'expired' | 'used' | 'forbidden';

/** «Tasdiqlash» / «Bekor qilish» — faqat havolani ochgan foydalanuvchi, bir marta. */
export async function decideWebLogin(id: string, tgId: string, decision: { confirm: true; userId: string } | { confirm: false }): Promise<{ status: DecideResult; ua?: string }> {
  if (!TOKEN.test(id)) return { status: 'expired' };
  const rec = await load(id);
  if (!rec) return { status: 'expired' };
  if (rec.opener !== tgId) return { status: 'forbidden' };
  if (rec.decision) return { status: 'used' };
  const value = decision.confirm ? `ok:${decision.userId}` : 'cancel';
  if (!(await redis().hsetnx(key(id), 'decision', value))) return { status: 'used' };
  if (decision.confirm) {
    const exp = Math.max(Number(rec.exp), Date.now() + CONFIRMED_GRACE_SEC * 1000);
    await redis().hset(key(id), 'exp', String(exp));
    await redis().expire(key(id), Math.ceil((exp - Date.now()) / 1000));
    return { status: 'ok', ua: rec.ua ?? '' };
  }
  return { status: 'cancelled' };
}

export type PollResult = { status: 'pending' } | { status: 'expired' } | { status: 'cancelled' } | { status: 'ok'; userId: string; ua: string; ip: string };

/** Sayt holatni so'raydi. Tasdiqlangan bo'lsa — yozuv o'chiriladi, natija faqat bir marta qaytadi. */
export async function pollWebLogin(token: string): Promise<PollResult> {
  if (!TOKEN.test(token)) return { status: 'expired' };
  const id = loginId(token);
  const rec = await load(id);
  if (!rec) return { status: 'expired' };
  if (!rec.decision) return { status: 'pending' };
  // DEL ni birinchi bajargan so'rov oladi — parallel ikki so'rovdan faqat bittasi
  const won = (await redis().del(key(id))) === 1;
  if (!won) return { status: 'expired' };
  if (rec.decision === 'cancel') return { status: 'cancelled' };
  return { status: 'ok', userId: rec.decision.slice(3), ua: rec.ua ?? '', ip: rec.ip ?? '' };
}

/** «Chrome · Windows» — User-Agent'dan taxminiy brauzer va tizim (botdagi tasdiqlash xabari uchun). */
export function describeUa(ua: string): string {
  const s = ua || '';
  const browser =
    /YaBrowser\//.test(s) ? 'Yandex Browser'
    : /Edg(e|A|iOS)?\//.test(s) ? 'Edge'
    : /OPR\/|Opera/.test(s) ? 'Opera'
    : /SamsungBrowser\//.test(s) ? 'Samsung Internet'
    : /Firefox\/|FxiOS\//.test(s) ? 'Firefox'
    : /Chrome\/|CriOS\//.test(s) ? 'Chrome'
    : /Safari\//.test(s) && /Version\//.test(s) ? 'Safari'
    : "Noma'lum brauzer";
  const os =
    /Windows NT/.test(s) ? 'Windows'
    : /iPhone/.test(s) ? 'iPhone'
    : /iPad/.test(s) ? 'iPad'
    : /Android/.test(s) ? 'Android'
    : /CrOS/.test(s) ? 'ChromeOS'
    : /Mac OS X|Macintosh/.test(s) ? 'macOS'
    : /Linux/.test(s) ? 'Linux'
    : "noma'lum tizim";
  return `${browser} · ${os}`;
}

/** Toshkent vaqti «14:05». */
export function tashkentTime(d: Date): string {
  const x = new Date(d.getTime() + 5 * 3600_000);
  return `${String(x.getUTCHours()).padStart(2, '0')}:${String(x.getUTCMinutes()).padStart(2, '0')}`;
}
