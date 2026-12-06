import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Me, UserProfile } from '@marra/shared';
import { prisma } from '../../db';
import { badRequest, notFound, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { readSettings, toMe } from '../../services/users';
import { mergeProfile, readProfile } from '../../services/profile';
import { redeemPromo } from '../../services/promo';

export async function currentUser(req: FastifyRequest) {
  const u = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!u) throw notFound('Foydalanuvchi topilmadi');
  return u;
}

const settingsObject = (raw: unknown): Record<string, unknown> => (raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});

export async function meRoutes(app: FastifyInstance) {
  app.get('/me', async (req): Promise<Me> => toMe(await currentUser(req)));

  /** Bildirishnoma sozlamalari. */
  app.patch('/me', async (req): Promise<Me> => {
    const body = z.object({ settings: z.object({ notifications: z.object({ reminders: z.boolean().optional(), premium: z.boolean().optional() }).optional() }).optional() }).parse(req.body);
    const user = await currentUser(req);
    const cur = readSettings(user.settings);
    // settings ichidagi boshqa maydonlar (profile) saqlanib qoladi
    const next = { ...settingsObject(user.settings), notifications: { ...cur.notifications, ...(body.settings?.notifications ?? {}) } };
    return toMe(await prisma.user.update({ where: { id: user.id }, data: { settings: next as object } }));
  });

  /**
   * Onboarding javoblari → User.settings.profile. Berilgan maydonlar almashtiriladi, `exams` imtihon bo'yicha
   * birlashtiriladi; noma'lum kalit yoki 4 KB dan katta profil — 400.
   */
  app.put('/me/profile', { bodyLimit: 8192 }, async (req): Promise<{ profile: UserProfile }> => {
    const user = await currentUser(req);
    const profile = mergeProfile(readProfile(user.settings), req.body);
    await prisma.user.update({ where: { id: user.id }, data: { settings: { ...settingsObject(user.settings), profile } as object } });
    return { profile };
  });

  app.post('/promo', async (req) => {
    // promokodlarni terib topishga qarshi: foydalanuvchiga soatiga 20 urinish (umumiy `api` cheklovi daqiqasiga 120 edi)
    if (!(await hit(`promo:${req.userId}`, 'report'))) throw rateLimited();
    const { code } = z.object({ code: z.string().min(1).max(40) }).parse(req.body);
    try {
      return await redeemPromo(req.userId, code);
    } catch (e) {
      // bir vaqtda ikki so'rov: (promo, user) unique — ikkinchisi 500 emas, tushunarli xato oladi
      if ((e as { code?: string })?.code === 'P2002') throw badRequest('Siz bu promokoddan foydalangansiz');
      throw e;
    }
  });
}
