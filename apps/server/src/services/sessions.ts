import type { SessionKind, SessionView } from '@marra/shared';
import { prisma } from '../db';
import { redis } from '../redis';
import { log } from '../lib/log';
import { WEB_JWT_TTL_SEC, type UserToken } from '../auth/jwt';
import { describeUa } from './webLogin';

/**
 * Kirish sessiyalari («Qurilmalar», user_sessions jadvali).
 *
 *  - Telegram (POST /auth/telegram, har Mini App ochilishi): (foydalanuvchi, 'telegram', qurilma matni) bo'yicha
 *    BITTA faol yozuv — qayta ochilganda o'sha yozuv yangilanadi (lastSeenAt), yangi qator yaratilmaydi.
 *  - Brauzer (botda tasdiqlangan kirish): har kirish — yangi 'web' sessiya.
 *  - Token `sid` olib yuradi. requireUser → sessionAlive(): sessiya holati Redis'da 60 soniya keshlanadi
 *    (`sess:<sid>` = userId yoki '-'), chiqarilganda kesh darhol '-' ga yoziladi. lastSeenAt — sessiyaga 5 daqiqada
 *    ko'pi bilan bir marta (`sess:seen:<sid>` NX belgisi).
 *  - Eski (sid'siz) tokenlar ishlayveradi, faqat «boshqa barcha qurilmalardan chiqish»dan keyin — `sess:cutoff:<userId>`
 *    (sekund) dan oldin berilganlari rad etiladi. Belgi eng uzun token muddati (30 kun) davomida saqlanadi: undan
 *    keyin sid'siz token qolmaydi.
 */

const STATE_TTL_SEC = 60;
const SEEN_EVERY_SEC = 300;
const GONE = '-';

const k = {
  state: (sid: string) => `sess:${sid}`,
  seen: (sid: string) => `sess:seen:${sid}`,
  cutoff: (userId: string) => `sess:cutoff:${userId}`,
};

const TG_PLATFORM: Record<string, string> = {
  ios: 'iOS',
  android: 'Android',
  android_x: 'Android',
  macos: 'macOS',
  weba: 'Web',
  webk: 'Web',
  web: 'Web',
  unigram: 'Windows',
};

/** Klient yuborgan Telegram platformasi (WebApp.platform): faqat qisqa lotin so'z, aks holda null. */
export function cleanPlatform(v: unknown): string | null {
  return typeof v === 'string' && /^[a-z_]{2,24}$/i.test(v) && v.toLowerCase() !== 'unknown' ? v.toLowerCase() : null;
}

/** Brauzer: «Chrome · Windows». */
export const webLabel = (ua: string): string => describeUa(ua);

/** Telegram: «Telegram · iOS»; kompyuter ilovasi (tdesktop) va noma'lum platforma — tizim User-Agent'dan. */
export function telegramLabel(platform: string | null, ua: string): string {
  const known = platform ? TG_PLATFORM[platform] : undefined;
  if (known) return `Telegram · ${known}`;
  const os = describeUa(ua).split(' · ')[1];
  if (os && !os.startsWith("noma'lum")) return `Telegram · ${os}`;
  return platform === 'tdesktop' ? 'Telegram · Kompyuter' : 'Telegram';
}

const clip = (s: string | null | undefined, n: number) => (s ? s.slice(0, n) : null);

/**
 * Mini App ochilishi: shu qurilmaning faol sessiyasi qayta ishlatiladi (bo'lmasa yaratiladi). Sessiya id si qaytadi.
 * Ilova bir vaqtda ikki marta kirishi mumkin (parallel 401 → login) — ikki qator bo'lmasligi uchun
 * (foydalanuvchi, qurilma) bo'yicha tranzaksiya ichidagi advisory lock.
 */
export async function openTelegramSession(userId: string, meta: { platform: string | null; ua: string; ip: string }): Promise<string> {
  const label = telegramLabel(meta.platform, meta.ua);
  const ip = clip(meta.ip, 64);
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 AS ok FROM pg_advisory_xact_lock(hashtext(${`tgsess:${userId}:${label}`}))`;
    const cur = await tx.userSession.findFirst({ where: { userId, kind: 'telegram', label, revokedAt: null }, orderBy: { lastSeenAt: 'desc' }, select: { id: true } });
    if (cur) {
      await tx.userSession.update({ where: { id: cur.id }, data: { lastSeenAt: new Date(), ip, ...(meta.platform ? { platform: meta.platform } : {}) } });
      return cur.id;
    }
    const s = await tx.userSession.create({ data: { userId, kind: 'telegram', label, platform: meta.platform, ip } });
    return s.id;
  });
}

/** Brauzerda kirish (yoki eski tokenni sessiyaga o'tkazish): har safar yangi sessiya. */
export async function openSession(userId: string, kind: SessionKind, meta: { ua: string; ip: string; platform?: string | null }): Promise<string> {
  const label = kind === 'web' ? webLabel(meta.ua) : telegramLabel(meta.platform ?? null, meta.ua);
  const s = await prisma.userSession.create({ data: { userId, kind, label, platform: meta.platform ?? null, ip: clip(meta.ip, 64) } });
  return s.id;
}

/** Sessiya faolligi: 5 daqiqada ko'pi bilan bir marta yoziladi. Xato so'rovni to'xtatmaydi. */
async function touch(sid: string): Promise<void> {
  try {
    const first = await redis().set(k.seen(sid), '1', 'EX', SEEN_EVERY_SEC, 'NX');
    if (first !== 'OK') return;
    await prisma.userSession.updateMany({ where: { id: sid, revokedAt: null }, data: { lastSeenAt: new Date() } });
  } catch (err) {
    log.warn({ err }, 'session touch failed');
  }
}

/**
 * Token hali amal qiladimi: sid bo'lsa — sessiya mavjud, shu foydalanuvchiniki va chiqarilmagan; sid'siz eski
 * token — «boshqa qurilmalardan chiqish» chegarasidan keyin berilgan bo'lishi kerak.
 */
export async function sessionAlive(p: UserToken): Promise<boolean> {
  const r = redis();
  if (p.sid) {
    let v = await r.get(k.state(p.sid));
    if (v === null) {
      const s = await prisma.userSession.findUnique({ where: { id: p.sid }, select: { userId: true, revokedAt: true } });
      v = s && !s.revokedAt ? s.userId : GONE;
      await r.set(k.state(p.sid), v, 'EX', STATE_TTL_SEC);
    }
    if (v !== p.sub) return false;
    await touch(p.sid);
    return true;
  }
  const cut = await r.get(k.cutoff(p.sub));
  return !(cut && (p.iat ?? 0) <= Number(cut));
}

/** Ro'yxat: joriy sessiya birinchi (u hozir faol), qolganlari oxirgi faollik bo'yicha; muddati o'tgan brauzer sessiyalari ko'rsatilmaydi. */
export async function listSessions(userId: string, currentSid: string | null): Promise<SessionView[]> {
  const webAlive = new Date(Date.now() - WEB_JWT_TTL_SEC * 1000);
  const rows = await prisma.userSession.findMany({
    where: { userId, revokedAt: null, OR: [{ kind: 'telegram' }, { createdAt: { gte: webAlive } }, ...(currentSid ? [{ id: currentSid }] : [])] },
    orderBy: { lastSeenAt: 'desc' },
    take: 50,
  });
  const now = new Date().toISOString();
  const views = rows.map<SessionView>((s) => ({
    id: s.id,
    kind: s.kind === 'web' ? 'web' : 'telegram',
    label: s.label,
    platform: s.platform,
    createdAt: s.createdAt.toISOString(),
    lastSeenAt: s.id === currentSid ? now : s.lastSeenAt.toISOString(),
    current: s.id === currentSid,
  }));
  return [...views.filter((v) => v.current), ...views.filter((v) => !v.current)];
}

/** Bitta sessiyadan chiqarish (faqat o'z sessiyasi). Topilmasa / allaqachon chiqarilgan bo'lsa — false. */
export async function revokeSession(userId: string, id: string): Promise<{ kind: string } | null> {
  const s = await prisma.userSession.findFirst({ where: { id, userId, revokedAt: null }, select: { id: true, kind: true } });
  if (!s) return null;
  await prisma.userSession.update({ where: { id: s.id }, data: { revokedAt: new Date() } });
  await redis().set(k.state(s.id), GONE, 'EX', STATE_TTL_SEC);
  return { kind: s.kind };
}

/** `keepId` dan boshqa barcha sessiyalar chiqariladi va sid'siz eski tokenlar uchun chegara qo'yiladi. Soni qaytadi. */
export async function revokeOtherSessions(userId: string, keepId: string | null): Promise<number> {
  const rows = await prisma.userSession.findMany({ where: { userId, revokedAt: null, ...(keepId ? { id: { not: keepId } } : {}) }, select: { id: true } });
  const ids = rows.map((x) => x.id);
  if (ids.length) {
    await prisma.userSession.updateMany({ where: { id: { in: ids } }, data: { revokedAt: new Date() } });
    const m = redis().multi();
    for (const id of ids) m.set(k.state(id), GONE, 'EX', STATE_TTL_SEC);
    await m.exec();
  }
  await redis().set(k.cutoff(userId), String(Math.floor(Date.now() / 1000)), 'EX', WEB_JWT_TTL_SEC);
  return ids.length;
}
