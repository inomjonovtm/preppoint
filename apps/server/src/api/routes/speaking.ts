import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { SpeakingAnswerRes, SpeakingHistoryRes, SpeakingSessionView, SpeakingStartRes } from '@marra/shared';
import { rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { abandonSession, answerTurn, getSession, listSessions, regradeSession, startSession } from '../../services/ai/speakingSessions';

/**
 * AI Speaking imtihoni (faqat Pro). Shartnoma: packages/shared/src/api.ts («AI Speaking» bo'limi).
 *  POST /speaking/sessions               { exam, topic? } → { session, turn }
 *  POST /speaking/sessions/:id/answer    { turnId, mime, data, seconds } → { session, turn } (turn.done — baholash fonda)
 *  POST /speaking/sessions/:id/abandon   → session
 *  POST /speaking/sessions/:id/grade     → session (baholash xato bo'lsa qayta)
 *  GET  /speaking/sessions               → tarix va kunlik limit
 *  GET  /speaking/sessions/:id           → session (faqat egasi)
 */

const id = z.string().min(1).max(40);

export async function speakingRoutes(app: FastifyInstance): Promise<void> {
  app.post('/speaking/sessions', async (req): Promise<SpeakingStartRes> => {
    if (!(await hit(req.userId, 'speaking'))) throw rateLimited();
    const b = z.object({ exam: z.enum(['ielts', 'cefr']), topic: z.string().max(60).optional() }).parse(req.body ?? {});
    return startSession(req.userId, b);
  });

  /** Javob audiosi base64 (≤ 3 MB); nginx: /api/speaking/ — 6 MB, 120 s. */
  app.post('/speaking/sessions/:id/answer', { bodyLimit: 5 * 1024 * 1024 }, async (req): Promise<SpeakingAnswerRes> => {
    const p = z.object({ id }).parse(req.params);
    if (!(await hit(req.userId, 'speaking'))) throw rateLimited();
    const b = z.object({ turnId: z.string().min(1).max(40), mime: z.string().min(1).max(80), data: z.string().min(16).max(4_500_000), seconds: z.number().min(0).max(300) }).parse(req.body);
    return answerTurn(req.userId, p.id, b);
  });

  app.post('/speaking/sessions/:id/abandon', async (req): Promise<SpeakingSessionView> => abandonSession(req.userId, z.object({ id }).parse(req.params).id));

  app.post('/speaking/sessions/:id/grade', async (req): Promise<SpeakingSessionView> => {
    const p = z.object({ id }).parse(req.params);
    if (!(await hit(req.userId, 'speaking'))) throw rateLimited();
    return regradeSession(req.userId, p.id);
  });

  app.get('/speaking/sessions', async (req): Promise<SpeakingHistoryRes> => listSessions(req.userId));

  app.get('/speaking/sessions/:id', async (req): Promise<SpeakingSessionView> => getSession(req.userId, z.object({ id }).parse(req.params).id));
}
