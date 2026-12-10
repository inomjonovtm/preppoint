import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { DrillAnswerRes, DrillHomeRes, DrillView } from '@marra/shared';
import { badRequest, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { answerDrill, drillHome, finishDrill, getDrill, startDrill } from '../../services/drills';
// AI savollar bazasi: sessiya yakuni hook'i shu modul yuklanganda ro'yxatdan o'tadi
import '../../services/aiQuestions';

const idZ = z.object({ id: z.string().min(1).max(40) });
const ANSWER_MAX = 20 * 1024;

/** Smart mashq (moslashuvchan qisqa sessiya) — faqat Pro (darvoza + imtihon Pro'si xizmatda tekshiriladi). */
export async function drillRoutes(app: FastifyInstance) {
  app.get('/drills/home', async (req): Promise<DrillHomeRes> => {
    const { goalId } = z.object({ goalId: z.string().min(1).max(40) }).parse(req.query);
    return drillHome(req.userId, goalId);
  });

  app.post('/drills', async (req): Promise<DrillView> => {
    const b = z.object({ goalId: z.string().min(1).max(40).optional(), planItemId: z.string().min(1).max(40).optional(), topicId: z.string().min(1).max(40).optional() }).parse(req.body);
    if (!b.goalId && !b.planItemId) throw badRequest('goalId yoki planItemId kerak');
    if (!(await hit(req.userId, 'answers'))) throw rateLimited();
    return startDrill(req.userId, b);
  });

  app.get('/drills/:id', async (req): Promise<DrillView> => getDrill(req.userId, idZ.parse(req.params).id));

  app.post('/drills/:id/answer', async (req): Promise<DrillAnswerRes> => {
    const { id } = idZ.parse(req.params);
    if (!(await hit(req.userId, 'answers'))) throw rateLimited();
    const b = z.object({ questionId: z.string().min(1).max(40), answer: z.unknown(), ms: z.number().min(0).max(3_600_000).optional() }).parse(req.body);
    if (JSON.stringify(b.answer ?? null).length > ANSWER_MAX) throw badRequest('Javob juda katta');
    return answerDrill(req.userId, id, { questionId: b.questionId, answer: b.answer, ms: b.ms });
  });

  /** O'quvchi sessiyani o'zi tugatdi. */
  app.post('/drills/:id/finish', async (req): Promise<DrillView> => finishDrill(req.userId, idZ.parse(req.params).id));
}
