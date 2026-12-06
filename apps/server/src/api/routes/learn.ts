import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ReferralRes, ReviewAnswerRes, ReviewNextRes, ReviewSummary, TutorRes, VocabDeckView, VocabGradeRes, VocabNextRes } from '@marra/shared';
import { badRequest, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
// xatolar daftari: modul yuklanganda yakunlash hook'i (onAttemptSubmitted) ro'yxatdan o'tadi
import { answerReview, nextReview, reviewSummary } from '../../services/review';
import { tutorExplain } from '../../services/tutor';
import { referralInfo } from '../../services/referral';
import { reportQuestion } from '../../services/reports';
import { gradeVocab, vocabDecks, vocabNext } from '../../services/vocab';

/**
 * O'quvchi funksiyalari (foydalanuvchi tokeni bilan):
 *  /review/summary, /review/next, /review/:cardId/answer — xatolar daftari
 *  /tutor — AI ustoz (Pro)
 *  /referral — taklif havolasi
 *  /questions/:id/report — savol shikoyati
 *  /vocab/decks, /vocab/decks/:id/next, /vocab/words/:wordId/grade — lug'at
 * Shartnoma: packages/shared/src/api.ts («Xatolar daftari» bo'limidan pastda).
 */

const id = z.string().min(1).max(40);
const exam = z.enum(['sat', 'ielts', 'milliy', 'cefr']);
/** Javob (savol turiga ko'ra satr, massiv yoki obyekt) — hajmi cheklanadi. */
const ANSWER_MAX = 10_000;
const answerZ = z.unknown().refine((v) => v === undefined || JSON.stringify(v).length <= ANSWER_MAX, 'Javob juda katta');

export async function learnRoutes(app: FastifyInstance): Promise<void> {
  // ───────── Xatolar daftari ─────────
  app.get('/review/summary', async (req): Promise<ReviewSummary> => reviewSummary(req.userId));

  app.get('/review/next', async (req): Promise<ReviewNextRes> => {
    const q = z.object({ exam: exam.optional(), limit: z.coerce.number().int().min(1).max(20).default(10) }).parse(req.query);
    return nextReview(req.userId, { exam: q.exam, limit: q.limit });
  });

  app.post('/review/:cardId/answer', async (req): Promise<ReviewAnswerRes> => {
    const { cardId } = z.object({ cardId: id }).parse(req.params);
    if (!(await hit(req.userId, 'review'))) throw rateLimited();
    const { answer } = z.object({ answer: answerZ }).parse(req.body ?? {});
    return answerReview(req.userId, cardId, answer);
  });

  // ───────── AI ustoz (Pro) ─────────
  app.post('/tutor', async (req): Promise<TutorRes> => {
    if (!(await hit(req.userId, 'tutor'))) throw rateLimited();
    const b = z.object({ questionId: id, attemptId: id.optional(), cardId: id.optional(), answer: answerZ.optional() }).parse(req.body ?? {});
    if (!b.attemptId && !b.cardId) throw badRequest('attemptId yoki cardId kerak');
    return tutorExplain(req.userId, b);
  });

  // ───────── Taklif ─────────
  app.get('/referral', async (req): Promise<ReferralRes> => referralInfo(req.userId));

  // ───────── Savol shikoyati ─────────
  app.post('/questions/:id/report', async (req) => {
    const p = z.object({ id }).parse(req.params);
    if (!(await hit(req.userId, 'report'))) throw rateLimited();
    const b = z.object({ reason: z.enum(['wrong_answer', 'typo', 'unclear', 'other']), text: z.string().max(1000).optional() }).parse(req.body ?? {});
    await reportQuestion(req.userId, p.id, b);
    return { ok: true };
  });

  // ───────── Lug'at ─────────
  app.get('/vocab/decks', async (req): Promise<VocabDeckView[]> => vocabDecks(req.userId));

  app.get('/vocab/decks/:id/next', async (req): Promise<VocabNextRes> => {
    const p = z.object({ id }).parse(req.params);
    const { limit } = z.object({ limit: z.coerce.number().int().min(1).max(50).default(20) }).parse(req.query);
    return vocabNext(req.userId, p.id, limit);
  });

  app.post('/vocab/words/:wordId/grade', async (req): Promise<VocabGradeRes> => {
    const { wordId } = z.object({ wordId: id }).parse(req.params);
    if (!(await hit(req.userId, 'vocab'))) throw rateLimited();
    const { knew } = z.object({ knew: z.boolean() }).parse(req.body ?? {});
    return gradeVocab(req.userId, wordId, knew);
  });
}
