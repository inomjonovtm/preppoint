import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import { webhookCallback } from 'grammy';
import { ZodError } from 'zod';
import { config, originAllowed } from '../config';
import { HttpError, rateLimited, unauthorized, forbidden } from '../lib/errors';
import { hit } from '../lib/rateLimit';
import { verifyUserToken, type UserToken } from '../auth/jwt';
import { sessionAlive } from '../services/sessions';
import { keys, redis } from '../redis';
import { getBot } from '../bot/bot';
import { prisma } from '../db';
import { adminRoutes, openRoutes, userRoutes } from './routes';
import { collectUserRoute, requirePro } from './paywall';
import { loadSettings, maintenanceExempt, settings } from '../services/settings';
// kun ichidagi moslashuv (mashqdan keyin) — submit hook'i ro'yxatdan o'tadi
import '../services/coachPlan';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string;
    /** Tekshirilgan foydalanuvchi tokeni (sid — joriy sessiya, «Qurilmalar»). */
    authToken: UserToken;
    adminId: string;
  }
}

/** Bloklangan foydalanuvchi ham kira oladigan yo'llar. */
const BAN_ALLOWED = new Set(['/api/me']);

export async function requireUser(req: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const h = req.headers.authorization;
  const token = h?.startsWith('Bearer ') ? h.slice(7) : null;
  const p = token ? verifyUserToken(token) : null;
  if (!p) throw unauthorized();
  req.userId = p.sub;
  if (!(await hit(p.sub, 'api'))) throw rateLimited();
  // «Qurilmalar»dan chiqarilgan sessiya / «boshqa qurilmalardan chiqish»dan oldingi eski token
  if (!(await sessionAlive(p))) throw unauthorized('Sessiya yakunlangan — qayta kiring');
  req.authToken = p;
  const banned = await redis().exists(keys.ban(p.sub));
  const url = req.routeOptions.url ?? '';
  if (banned && !(BAN_ALLOWED.has(url) && req.method === 'GET')) throw forbidden('banned', 'Hisob bloklangan');
  // texnik ishlar: ochiq turgan ilovalar ham to'xtaydi (klient 503 maintenance olib, /config ni qayta so'raydi)
  if (settings.bool('app.maintenance') && !maintenanceExempt(p.tg)) throw new HttpError(503, 'maintenance', settings.str('app.maintenanceText') || 'Texnik ishlar');
}

export async function buildApp(): Promise<FastifyInstance> {
  await loadSettings(true);
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    // req.ip — X-Forwarded-For dan olinadi. Xavfsizligi nginx'ga bog'liq: infra/nginx.conf bu sarlavhani
    // har doim `$remote_addr` bilan QAYTA YOZADI. API'ni nginx'siz internetga ochmang.
    trustProxy: true,
    bodyLimit: 256 * 1024,
  });

  await app.register(cors, { origin: (origin, cb) => cb(null, originAllowed(origin)), credentials: false });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof HttpError) return reply.status(err.status).send({ error: err.code, message: err.message, details: err.details });
    if (err instanceof ZodError) return reply.status(400).send({ error: 'bad_request', message: "Ma'lumot noto'g'ri", details: err.issues });
    const e = err as { statusCode?: number; message?: string };
    if (e.statusCode && e.statusCode < 500) return reply.status(e.statusCode).send({ error: 'bad_request', message: e.message });
    req.log.error({ err }, 'unhandled error');
    return reply.status(500).send({ error: 'internal', message: 'Server xatosi' });
  });

  app.get('/health', async () => {
    await prisma.$queryRaw`SELECT 1`;
    await redis().ping();
    return { ok: true, time: new Date().toISOString() };
  });

  // Telegram webhook: secret_token sarlavhasi grammY tomonidan tekshiriladi; token admin paneldan o'zgarishi mumkin
  if (config.BOT_MODE === 'webhook') {
    let cur: { bot: NonNullable<ReturnType<typeof getBot>>; handler: (req: never, reply: never) => Promise<unknown> } | null = null;
    app.post('/bot/webhook', async (req, reply) => {
      const bot = getBot();
      if (!bot) return reply.status(503).send({ error: 'bot_unavailable' });
      if (cur?.bot !== bot) {
        await bot.init();
        cur = { bot, handler: webhookCallback(bot, 'fastify', { secretToken: config.BOT_WEBHOOK_SECRET, onTimeout: 'return' }) as never };
      }
      return cur!.handler(req as never, reply as never);
    });
  }

  await app.register(
    async (api) => {
      for (const m of openRoutes) await api.register(m);
      await api.register(async (authed) => {
        authed.addHook('onRoute', collectUserRoute);
        authed.addHook('preHandler', requireUser);
        // qattiq paywall: ochiq ro'yxatdan tashqari — kamida bitta faol Pro
        authed.addHook('preHandler', requirePro);
        for (const m of userRoutes) await authed.register(m);
      });
      if (adminRoutes) await api.register(adminRoutes, { prefix: '/admin' });
    },
    { prefix: '/api' },
  );

  return app;
}
