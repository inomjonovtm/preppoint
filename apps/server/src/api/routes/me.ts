import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Me } from '@marra/shared';
import { prisma } from '../../db';
import { notFound } from '../../lib/errors';
import { readSettings, toMe } from '../../services/users';
import { redeemPromo } from '../../services/promo';

export async function currentUser(req: FastifyRequest) {
  const u = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!u) throw notFound('Foydalanuvchi topilmadi');
  return u;
}

export async function meRoutes(app: FastifyInstance) {
  app.get('/me', async (req): Promise<Me> => toMe(await currentUser(req)));

  /** Bildirishnoma sozlamalari. */
  app.patch('/me', async (req): Promise<Me> => {
    const body = z.object({ settings: z.object({ notifications: z.object({ reminders: z.boolean().optional(), premium: z.boolean().optional() }).optional() }).optional() }).parse(req.body);
    const user = await currentUser(req);
    const cur = readSettings(user.settings);
    const next = { notifications: { ...cur.notifications, ...(body.settings?.notifications ?? {}) } };
    return toMe(await prisma.user.update({ where: { id: user.id }, data: { settings: next } }));
  });

  app.post('/promo', async (req) => {
    const { code } = z.object({ code: z.string().min(1).max(40) }).parse(req.body);
    return redeemPromo(req.userId, code);
  });
}
