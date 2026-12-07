import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { RevokeOthersRes, SessionsRes } from '@marra/shared';
import { prisma } from '../../db';
import { badRequest, notFound } from '../../lib/errors';
import { WEB_JWT_TTL_SEC, signUserToken } from '../../auth/jwt';
import { listSessions, openSession, revokeOtherSessions, revokeSession } from '../../services/sessions';
import { track } from '../../services/events';

/**
 * «Qurilmalar» (services/sessions.ts):
 *  GET    /me/sessions               — faol sessiyalar, joriysi `current: true`;
 *  DELETE /me/sessions/:id           — bitta qurilmadan chiqarish (joriy — 400, shu qurilmadan «Chiqish» tugmasi bor);
 *  POST   /me/sessions/revoke-others — joriydan boshqa hammasi + sid'siz eski tokenlar. Joriy token eski (sid'siz)
 *                                      bo'lsa, shu qurilmaga sessiya ochilib yangi token qaytariladi (qolgan muddat bilan).
 */
export async function sessionRoutes(app: FastifyInstance) {
  app.get('/me/sessions', async (req): Promise<SessionsRes> => ({ sessions: await listSessions(req.userId, req.authToken.sid ?? null) }));

  app.delete('/me/sessions/:id', async (req) => {
    const { id } = z.object({ id: z.string().min(1).max(40) }).parse(req.params);
    if (id === req.authToken.sid) throw badRequest("Shu qurilmadan chiqish uchun Profil → «Chiqish» tugmasini bosing");
    const s = await revokeSession(req.userId, id);
    if (!s) throw notFound('Sessiya topilmadi');
    track(req.userId, 'session_revoked', { kind: s.kind, ip: req.ip });
    return { ok: true };
  });

  app.post('/me/sessions/revoke-others', async (req): Promise<RevokeOthersRes> => {
    const t = req.authToken;
    let sid = t.sid ?? null;
    let token: string | undefined;
    if (!sid) {
      const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { telegramId: true } });
      if (!user) throw notFound('Foydalanuvchi topilmadi');
      // eski token: 30 kunlik — brauzer, qisqasi — Mini App
      const life = (t.exp ?? 0) - (t.iat ?? 0);
      const kind = life >= WEB_JWT_TTL_SEC ? 'web' : 'telegram';
      sid = await openSession(req.userId, kind, { ua: String(req.headers['user-agent'] ?? ''), ip: req.ip });
      const left = Math.max(60, (t.exp ?? 0) - Math.floor(Date.now() / 1000));
      token = signUserToken(req.userId, user.telegramId, { ttlSec: left, sid });
    }
    const revoked = await revokeOtherSessions(req.userId, sid);
    track(req.userId, 'sessions_revoked_others', { count: revoked, ip: req.ip });
    return { ok: true, revoked, ...(token ? { token } : {}) };
  });
}
