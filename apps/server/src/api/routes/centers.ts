import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { CenterMeRes, CenterView } from '@marra/shared';
import { rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { centerMe, joinCenter, leaveCenter, listCenters } from '../../services/centers';

const joinBody = z.object({
  centerId: z.string().min(1).max(64),
  fullName: z.string().trim().min(2).max(100),
  groupName: z.string().trim().max(60).default(''),
});

/** Hamkor o'quv markazlari: tanlash, a'zolik holati, chiqish. */
export async function centerRoutes(app: FastifyInstance) {
  app.get('/centers', async (req): Promise<CenterView[]> => {
    const { q } = z.object({ q: z.string().trim().max(100).optional() }).parse(req.query);
    return listCenters(q);
  });

  app.get('/center/me', async (req): Promise<CenterMeRes> => centerMe(req.userId));

  app.post('/center/join', async (req): Promise<CenterMeRes> => {
    const body = joinBody.parse(req.body);
    if (!(await hit(req.userId, 'centerJoin'))) throw rateLimited();
    return joinCenter(req.userId, body);
  });

  app.post('/center/leave', async (req): Promise<CenterMeRes> => leaveCenter(req.userId));
}
