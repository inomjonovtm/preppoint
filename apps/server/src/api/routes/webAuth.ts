import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { WebLoginPollRes, WebLoginStartRes } from '@marra/shared';
import { prisma } from '../../db';
import { HttpError, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { WEB_JWT_TTL_SEC, signUserToken, verifyUserToken } from '../../auth/jwt';
import { botUsername, loadSettings } from '../../services/settings';
import { syncBanCache, toMe } from '../../services/users';
import { describeUa, loginId, pollWebLogin, startWebLogin } from '../../services/webLogin';
import { track } from '../../services/events';
import { openSession, revokeSession } from '../../services/sessions';

/**
 * Brauzerda parolsiz kirish (services/webLogin.ts):
 *  POST /auth/web/start  — kirish so'rovi (IP bo'yicha cheklangan) → { token, botUrl, expiresAt };
 *  GET  /auth/web/poll   — { status: pending | expired | cancelled | ok } ; ok — JWT (30 kun) faqat bir marta;
 *  POST /auth/logout     — token sessiyasi (sid) yopiladi («Qurilmalar»dan yo'qoladi), klient tokenni o'zi o'chiradi;
 *                          token bo'lsa `web_logout` hodisasi yoziladi.
 * Tokenlar loglanmaydi: poll so'rovi yo'li Fastify logida faqat `req.url` sifatida chiqmasligi uchun
 * `logLevel: 'warn'` (muvaffaqiyatli so'rovlar loglanmaydi).
 */
export async function webAuthRoutes(app: FastifyInstance) {
  app.post('/auth/web/start', { logLevel: 'warn' }, async (req): Promise<WebLoginStartRes> => {
    if (!(await hit(`wls:${req.ip}`, 'webLoginStart'))) throw rateLimited();
    await loadSettings();
    const bot = botUsername();
    if (!bot) throw new HttpError(503, 'bot_unavailable', 'Telegram bot hozircha sozlanmagan');
    const { token, expiresAt } = await startWebLogin({ ua: String(req.headers['user-agent'] ?? ''), ip: req.ip });
    return { token, botUrl: `https://t.me/${bot}?start=login_${token}`, expiresAt: expiresAt.toISOString() };
  });

  app.get('/auth/web/poll', { logLevel: 'warn' }, async (req): Promise<WebLoginPollRes> => {
    if (!(await hit(`wlpi:${req.ip}`, 'webLoginPollIp'))) throw rateLimited();
    const { token } = z.object({ token: z.string().min(1).max(64) }).parse(req.query);
    // bitta token bo'yicha cheklov (xeshi bo'yicha — xom token Redis kalitiga ham yozilmaydi)
    if (!(await hit(`wlp:${loginId(token)}`, 'webLoginPoll'))) throw rateLimited();
    const r = await pollWebLogin(token);
    if (r.status !== 'ok') return r;
    const user = await prisma.user.findUnique({ where: { id: r.userId } });
    if (!user) return { status: 'expired' };
    if (user.isBanned) await syncBanCache(user.id, true);
    await prisma.event.create({ data: { userId: user.id, name: 'web_login', props: { browser: describeUa(r.ua), ua: r.ua.slice(0, 300), ip: req.ip } } });
    // har brauzer kirishi — yangi «web» sessiya (Qurilmalar)
    const sid = await openSession(user.id, 'web', { ua: r.ua || String(req.headers['user-agent'] ?? ''), ip: req.ip });
    return { status: 'ok', token: signUserToken(user.id, user.telegramId, { ttlSec: WEB_JWT_TTL_SEC, sid }), expiresIn: WEB_JWT_TTL_SEC, user: await toMe(user) };
  });

  app.post('/auth/logout', { logLevel: 'warn' }, async (req) => {
    if (!(await hit(`authip:${req.ip}`, 'authIp'))) throw rateLimited();
    const h = req.headers.authorization;
    const p = h?.startsWith('Bearer ') ? verifyUserToken(h.slice(7)) : null;
    if (p?.sid) await revokeSession(p.sub, p.sid);
    if (p) track(p.sub, 'web_logout');
    return { ok: true };
  });
}
