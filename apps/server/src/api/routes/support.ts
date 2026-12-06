import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { SupportThread, SupportWriteRes } from '@marra/shared';
import { rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { SUPPORT_TOPICS, supportClose, supportThreads, supportWrite } from '../../services/support';

const writeBody = z.object({
  text: z.string().trim().min(1).max(2000),
  topic: z.enum(SUPPORT_TOPICS).optional(),
});
const idParam = z.object({ id: z.string().min(1).max(64) });

/** «Bog'lanish»: foydalanuvchi murojaatlari (admin javobi bot orqali keladi). */
export async function supportRoutes(app: FastifyInstance) {
  app.get('/support', async (req): Promise<SupportThread[]> => supportThreads(req.userId));

  app.post('/support', async (req): Promise<SupportWriteRes> => {
    const body = writeBody.parse(req.body);
    if (!(await hit(req.userId, 'support'))) throw rateLimited();
    const { ticketId } = await supportWrite(req.userId, body.text, { topic: body.topic });
    return { ticketId };
  });

  app.post('/support/:id/close', async (req) => {
    const { id } = idParam.parse(req.params);
    await supportClose(req.userId, id);
    return { ok: true };
  });
}
