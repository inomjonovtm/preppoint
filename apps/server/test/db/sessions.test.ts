import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { WEB_JWT_TTL_SEC, signUserToken } from '../../src/auth/jwt';
import { signInitData } from '../../src/auth/initData';
import { loadSettings, updateSettings } from '../../src/services/settings';
import { openSession, telegramLabel } from '../../src/services/sessions';
import { api, makeUser, resetDb } from './helpers';

/**
 * «Qurilmalar» (user_sessions): Telegram ochilishlari bitta qatorni qayta ishlatadi, bitta qurilmadan chiqarish
 * o'sha tokenni 401 qiladi, «boshqa barcha qurilmalardan chiqish» joriysini qoldirib qolganlarini va sid'siz eski
 * tokenlarni yopadi, lastSeenAt 5 daqiqada bir marta yoziladi.
 */

const BOT = '123456:' + 'B'.repeat(35);
const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const WIN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await updateSettings({ 'bot.token': BOT });
  await loadSettings(true);
});

const bearer = (t: string) => ({ authorization: `Bearer ${t}` });

async function launch(tgId: number, platform?: string, ua = IOS_UA) {
  const initData = signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: tgId, first_name: 'Ali' }) }, BOT);
  const r = await app.inject({ method: 'POST', url: '/api/auth/telegram', headers: { 'user-agent': ua }, payload: { initData, ...(platform ? { platform } : {}) } });
  expect(r.statusCode).toBe(200);
  return JSON.parse(r.body) as { token: string; user: { id: string } };
}

/** Brauzer sessiyasi (bot orqali kirishdagi kabi) — 30 kunlik token. */
async function webToken(userId: string, telegramId: bigint) {
  const sid = await openSession(userId, 'web', { ua: WIN_UA, ip: '10.0.0.9' });
  return { sid, token: signUserToken(userId, telegramId, { ttlSec: WEB_JWT_TTL_SEC, sid }) };
}

describe('Qurilmalar: Telegram sessiyasi', () => {
  it('qayta ochilishlar bitta qatorni ishlatadi, token sid oladi', async () => {
    const a = await launch(770001, 'ios');
    const b = await launch(770001, 'ios');
    const c = await launch(770001, 'ios');
    const rows = await prisma.userSession.findMany({ where: { userId: a.user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: 'telegram', label: 'Telegram · iOS', platform: 'ios', revokedAt: null });
    const sids = [a, b, c].map((x) => (jwt.decode(x.token) as { sid?: string }).sid);
    expect(new Set(sids)).toEqual(new Set([rows[0].id]));
    // boshqa qurilma — alohida qator
    await launch(770001, 'android');
    expect(await prisma.userSession.count({ where: { userId: a.user.id } })).toBe(2);
    // noto'g'ri platform kirishni to'xtatmaydi — nom UA'dan
    await launch(770001, '<script>', WIN_UA);
    expect((await prisma.userSession.findMany({ where: { userId: a.user.id } })).map((s) => s.label).sort()).toEqual(['Telegram · Android', 'Telegram · Windows', 'Telegram · iOS']);
  });

  it('bir vaqtdagi parallel kirishlar ham bitta qator yaratadi', async () => {
    await launch(770003, 'ios'); // foydalanuvchi yaratiladi
    await prisma.userSession.deleteMany({});
    const rs = await Promise.all([launch(770003, 'android'), launch(770003, 'android'), launch(770003, 'android'), launch(770003, 'android')]);
    expect(await prisma.userSession.count({ where: { userId: rs[0].user.id } })).toBe(1);
    expect(new Set(rs.map((x) => (jwt.decode(x.token) as { sid: string }).sid)).size).toBe(1);
  });

  it('nom: platforma yoki User-Agent', () => {
    expect(telegramLabel('android', '')).toBe('Telegram · Android');
    expect(telegramLabel('tdesktop', WIN_UA)).toBe('Telegram · Windows');
    expect(telegramLabel('tdesktop', '')).toBe('Telegram · Kompyuter');
    expect(telegramLabel(null, '')).toBe('Telegram');
  });

  it("chiqarilgan Telegram sessiyasidan keyin qayta ochish yangi sessiya beradi (initData — Telegram tasdig'i)", async () => {
    const a = await launch(770002, 'ios');
    const web = await webToken(a.user.id, 770002n);
    expect((await api(app, 'DELETE', `/api/me/sessions/${(jwt.decode(a.token) as { sid: string }).sid}`, bearer(web.token))).status).toBe(200);
    expect((await api(app, 'GET', '/api/me', bearer(a.token))).status).toBe(401);
    const b = await launch(770002, 'ios');
    expect((await api(app, 'GET', '/api/me', bearer(b.token))).status).toBe(200);
    expect(await prisma.userSession.count({ where: { userId: a.user.id, kind: 'telegram' } })).toBe(2);
  });
});

describe('Qurilmalar: API', () => {
  it("ro'yxat: joriysi belgilangan va birinchi, chiqarilganlar yo'q", async () => {
    const a = await launch(770010, 'android');
    const w1 = await webToken(a.user.id, 770010n);
    const w2 = await webToken(a.user.id, 770010n);
    await prisma.userSession.update({ where: { id: w2.sid }, data: { revokedAt: new Date() } });
    const r = await api(app, 'GET', '/api/me/sessions', bearer(w1.token));
    expect(r.status).toBe(200);
    expect(r.body.sessions.map((s: { id: string }) => s.id)).toEqual([w1.sid, (jwt.decode(a.token) as { sid: string }).sid]);
    expect(r.body.sessions[0]).toMatchObject({ current: true, kind: 'web', label: 'Chrome · Windows' });
    expect(r.body.sessions[1]).toMatchObject({ current: false, kind: 'telegram', label: 'Telegram · Android' });
    expect(r.body.sessions[0].ip).toBeUndefined();
  });

  it('bitta qurilmadan chiqarish: o\'sha token 401, joriysini chiqarib bo\'lmaydi, begona sessiya — 404', async () => {
    const a = await launch(770020, 'ios');
    const w = await webToken(a.user.id, 770020n);
    const tgSid = (jwt.decode(a.token) as { sid: string }).sid;
    // avval token ishlaydi (holat keshga tushadi)
    expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(200);

    expect((await api(app, 'DELETE', `/api/me/sessions/${tgSid}`, bearer(w.token))).status).toBe(200);
    expect((await api(app, 'DELETE', `/api/me/sessions/${w.sid}`, bearer(w.token))).status).toBe(400);
    expect((await api(app, 'DELETE', `/api/me/sessions/${tgSid}`, bearer(w.token))).status).toBe(404);

    // brauzerdan Telegram sessiyasi chiqarildi → Telegram tokeni, kesh bo'lsa ham, darhol 401
    expect((await api(app, 'DELETE', `/api/me/sessions/${w.sid}`, bearer(a.token))).status).toBe(401);
    // Telegram'dan brauzer sessiyasini chiqarish (yangi ochilish)
    const b = await launch(770020, 'ios');
    expect((await api(app, 'DELETE', `/api/me/sessions/${w.sid}`, bearer(b.token))).status).toBe(200);
    expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(401);
    expect((await api(app, 'GET', '/api/me', bearer(b.token))).status).toBe(200);

    // boshqa foydalanuvchi sessiyasini o'chirib bo'lmaydi va unga ta'sir qilmaydi
    const other = await launch(770021, 'ios');
    const otherSid = (jwt.decode(other.token) as { sid: string }).sid;
    expect((await api(app, 'DELETE', `/api/me/sessions/${otherSid}`, bearer(b.token))).status).toBe(404);
    expect((await api(app, 'GET', '/api/me', bearer(other.token))).status).toBe(200);

    // kesh tozalansa ham (Redis qayta ishga tushdi) bazadan rad etiladi
    await redis().del(`sess:${w.sid}`);
    expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(401);
    // hodisa asinxron yoziladi (track)
    await vi.waitFor(async () => expect(await prisma.event.count({ where: { userId: a.user.id, name: 'session_revoked' } })).toBe(2));
  });

  it('boshqa barcha qurilmalardan chiqish: joriysi qoladi, qolganlari va sid\'siz eski tokenlar 401', async () => {
    const { user, auth: legacy } = await makeUser();
    const tg = await launch(Number(user.telegramId), 'ios');
    const w1 = await webToken(user.id, user.telegramId);
    const w2 = await webToken(user.id, user.telegramId);
    for (const h of [legacy, bearer(tg.token), bearer(w1.token), bearer(w2.token)]) expect((await api(app, 'GET', '/api/me', h)).status).toBe(200);

    const r = await api(app, 'POST', '/api/me/sessions/revoke-others', bearer(w1.token), {});
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, revoked: 2 });

    expect((await api(app, 'GET', '/api/me', bearer(w1.token))).status).toBe(200);
    for (const h of [legacy, bearer(tg.token), bearer(w2.token)]) expect((await api(app, 'GET', '/api/me', h)).status).toBe(401);
    const list = await api(app, 'GET', '/api/me/sessions', bearer(w1.token));
    expect(list.body.sessions.map((s: { id: string }) => s.id)).toEqual([w1.sid]);
    await vi.waitFor(async () => expect(await prisma.event.count({ where: { userId: user.id, name: 'sessions_revoked_others' } })).toBe(1));

    // Telegram qayta ochilsa — yangi sessiya bilan ishlaydi
    const tg2 = await launch(Number(user.telegramId), 'ios');
    expect((await api(app, 'GET', '/api/me', bearer(tg2.token))).status).toBe(200);
  });

  it('joriy token eski (sid\'siz) bo\'lsa — shu qurilmaga yangi token beriladi, eskisi yopiladi', async () => {
    const { user } = await makeUser();
    const old = signUserToken(user.id, user.telegramId, { ttlSec: WEB_JWT_TTL_SEC });
    const w = await webToken(user.id, user.telegramId);
    const r = await app.inject({ method: 'POST', url: '/api/me/sessions/revoke-others', headers: { ...bearer(old), 'user-agent': WIN_UA }, payload: {} });
    expect(r.statusCode).toBe(200);
    const body = JSON.parse(r.body) as { revoked: number; token?: string };
    expect(body.revoked).toBe(1);
    expect(body.token).toBeTruthy();
    const p = jwt.decode(body.token!) as { sid: string; exp: number; iat: number };
    expect(p.exp - p.iat).toBeLessThanOrEqual(WEB_JWT_TTL_SEC);
    expect(p.exp - p.iat).toBeGreaterThan(WEB_JWT_TTL_SEC - 120);
    expect(await prisma.userSession.findUniqueOrThrow({ where: { id: p.sid } })).toMatchObject({ kind: 'web', label: 'Chrome · Windows', revokedAt: null });
    expect((await api(app, 'GET', '/api/me', bearer(old))).status).toBe(401);
    expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(401);
    const list = await api(app, 'GET', '/api/me/sessions', bearer(body.token!));
    expect(list.status).toBe(200);
    expect(list.body.sessions).toEqual([expect.objectContaining({ id: p.sid, current: true })]);
  });

  it('chiqish (POST /auth/logout) shu sessiyani yopadi', async () => {
    const { user } = await makeUser();
    const w = await webToken(user.id, user.telegramId);
    expect((await api(app, 'POST', '/api/auth/logout', bearer(w.token), {})).status).toBe(200);
    expect((await prisma.userSession.findUniqueOrThrow({ where: { id: w.sid } })).revokedAt).not.toBeNull();
    expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(401);
  });

  it('Pro\'siz foydalanuvchiga ham ochiq (qattiq paywall)', async () => {
    const { user } = await makeUser();
    const w = await webToken(user.id, user.telegramId);
    expect((await api(app, 'GET', '/api/me/sessions', bearer(w.token))).status).toBe(200);
  });
});

describe('Qurilmalar: lastSeenAt', () => {
  it("5 daqiqada bir marta yoziladi, so'rovlar buzilmaydi", async () => {
    const { user } = await makeUser();
    const w = await webToken(user.id, user.telegramId);
    const past = new Date(Date.now() - 3 * 3600_000);
    await prisma.userSession.update({ where: { id: w.sid }, data: { lastSeenAt: past } });
    await redis().del(`sess:seen:${w.sid}`);

    expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(200);
    const first = (await prisma.userSession.findUniqueOrThrow({ where: { id: w.sid } })).lastSeenAt;
    expect(first.getTime()).toBeGreaterThan(past.getTime());

    // keyingi so'rovlar 5 daqiqa ichida bazaga yozmaydi
    await prisma.userSession.update({ where: { id: w.sid }, data: { lastSeenAt: past } });
    for (let i = 0; i < 3; i++) expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(200);
    expect((await prisma.userSession.findUniqueOrThrow({ where: { id: w.sid } })).lastSeenAt.getTime()).toBe(past.getTime());
    expect(await redis().ttl(`sess:seen:${w.sid}`)).toBeGreaterThan(200);

    // belgi tugagach — yana yoziladi
    await redis().del(`sess:seen:${w.sid}`);
    expect((await api(app, 'GET', '/api/me', bearer(w.token))).status).toBe(200);
    expect((await prisma.userSession.findUniqueOrThrow({ where: { id: w.sid } })).lastSeenAt.getTime()).toBeGreaterThan(past.getTime());
  });
});
