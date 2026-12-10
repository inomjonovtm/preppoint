import { PERSONAS, chatState, runTurn, sendChat, startTurn, viewOf } from '../../services/tutorChat';
import { STT_MAX_BYTES, TTS_MAX_CHARS, setPersona, voiceStt, voiceTts } from '../../services/tutorVoice';
import { markVocabDone } from '../../services/planDone';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ReferralRes, ReviewAnswerRes, ReviewNextRes, ReviewSummary, TutorChatState, TutorExplainEvent, TutorPersonaReq, TutorRes, TutorStreamEvent, TutorSttRes, VocabDeckView, VocabGradeRes, VocabMyRes, VocabNextRes, VocabPracticeAnswerRes, VocabPracticeRes, VocabSummary } from '@marra/shared';
import { HttpError, badRequest, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
// xatolar daftari: modul yuklanganda yakunlash hook'i (onAttemptSubmitted) ro'yxatdan o'tadi
import { answerReview, nextReview, reviewSummary } from '../../services/review';
import { tutorExplain, tutorExplainPrepare } from '../../services/tutor';
import { referralInfo } from '../../services/referral';
import { reportQuestion } from '../../services/reports';
import { answerVocabPractice, gradeVocab, vocabDecks, vocabMy, vocabNext, vocabPractice, vocabSummary } from '../../services/vocab';

/**
 * O'quvchi funksiyalari (foydalanuvchi tokeni bilan):
 *  /review/summary, /review/next, /review/:cardId/answer — xatolar daftari
 *  /tutor, /tutor/stream — AI ustoz «Nega xato?» (Pro): oqimsiz JSON va oqimli (SSE) tushuntirish
 *  /tutor/chat, /tutor/chat/stream — Ustoz Nur chati; /tutor/persona — uslub; /tutor/voice/stt, /tutor/voice/tts — ovozli rejim
 *  /referral — taklif havolasi
 *  /questions/:id/report — savol shikoyati
 *  /vocab/decks, /vocab/decks/:id/next, /vocab/words/:wordId/grade — lug'at kartochkalari
 *  /vocab/practice, /vocab/practice/answer, /vocab/my, /vocab/summary — lug'at mashqlari, «Mening so'zlarim» (bepul)
 * Shartnoma: packages/shared/src/api.ts («Xatolar daftari» bo'limidan pastda).
 */

const id = z.string().min(1).max(40);
const exam = z.enum(['sat', 'ielts', 'milliy', 'cefr']);
/** Javob (savol turiga ko'ra satr, massiv yoki obyekt) — hajmi cheklanadi. */
const ANSWER_MAX = 10_000;
const answerZ = z.unknown().refine((v) => v === undefined || JSON.stringify(v).length <= ANSWER_MAX, 'Javob juda katta');
/** Ovozli xabar turlari (MediaRecorder: Chrome/Android — webm, Firefox — ogg, Safari/iOS — mp4), «;codecs=…» bilan ham. */
const AUDIO_CT = /^audio\/(webm|ogg|mp4|mpeg|x-m4a|aac)(\s*;.*)?$/i;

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
  const tutorBody = z.object({ questionId: id, attemptId: id.optional(), cardId: id.optional(), drillId: id.optional(), answer: answerZ.optional() });
  const tutorReq = (body: unknown) => {
    const b = tutorBody.parse(body ?? {});
    if (!b.attemptId && !b.cardId && !b.drillId) throw badRequest('attemptId, drillId yoki cardId kerak');
    return b;
  };
  /** Oqimsiz javob (eski ilova nusxalari; yangi ilova — oqim ochilmasa zaxira sifatida). */
  app.post('/tutor', async (req): Promise<TutorRes> => {
    if (!(await hit(req.userId, 'tutor'))) throw rateLimited();
    return tutorExplain(req.userId, tutorReq(req.body));
  });
  /**
   * «Nega xato?» oqim bilan (SSE, TutorExplainEvent): tushuntirish so'zma-so'z keladi. Tekshiruv xatolari
   * (400/402/404/429/503) — oqimdan oldin, oddiy JSON. Keshda bo'lsa — bitta `done`. Mijoz uzilsa ham javob oxirigacha
   * yoziladi va keshga tushadi (qisqa, xarajati allaqachon qilingan — qayta ochilganda darhol chiqadi).
   */
  app.post('/tutor/stream', async (req, reply) => {
    if (!(await hit(req.userId, 'tutor'))) throw rateLimited();
    const job = await tutorExplainPrepare(req.userId, tutorReq(req.body));
    reply.hijack();
    reply.raw.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no', connection: 'keep-alive' });
    const open = () => !reply.raw.writableEnded && !reply.raw.destroyed;
    const emit = (e: TutorExplainEvent) => {
      if (open()) reply.raw.write(`data: ${JSON.stringify(e)}\n\n`);
    };
    const ping = setInterval(() => open() && reply.raw.write(': ping\n\n'), 15_000);
    try {
      const r = await job.run((text) => emit({ type: 'delta', text }));
      emit({ type: 'done', explanation: r.explanation, similar: r.similar, cached: r.cached });
    } catch (err) {
      // provayder xato matni foydalanuvchiga chiqmaydi (xizmat allaqachon logga yozgan)
      if (!(err instanceof HttpError)) req.log.warn({ err }, 'tutor explain stream failed');
      emit({ type: 'error', code: err instanceof HttpError ? err.code : 'ai_failed', message: err instanceof HttpError && err.message ? err.message : "AI javob bera olmadi. Qayta urinib ko'ring" });
    } finally {
      clearInterval(ping);
      reply.raw.end();
    }
  });

  // ───────── Taklif ─────────
  /** AI ustoz (Ustoz Nur) chati: tarix, bugungi qolgan xabar va mavjudligi; yangi xabar. */
  app.get('/tutor/chat', async (req): Promise<TutorChatState> => chatState(req.userId));
  /**
   * Oqimli javob (SSE): `text` — yangi xabar, `answer` — kartadagi javob (tekshiriladi, keyin ustoz izohlaydi).
   * Tekshiruv xatolari (402/429/503/409) — oqimdan oldin, oddiy JSON. nginx buferlamasin: X-Accel-Buffering: no.
   */
  app.post('/tutor/chat/stream', async (req, reply) => {
    if (!(await hit(req.userId, 'tutor'))) throw rateLimited();
    const b = z
      .object({ exam: exam.optional(), text: z.string().trim().min(1).max(2000).optional(), answer: z.object({ quizId: id, value: answerZ }).optional(), voice: z.boolean().optional() })
      .refine((x) => !!x.text !== !!x.answer, 'text yoki answer — bittasi')
      .parse(req.body ?? {});
    const turn = await startTurn(req.userId, b);
    const ac = new AbortController();
    // so'rov tanasi o'qilgach req 'close' allaqachon bo'lgan — mijoz uzilishini javob oqimidan bilamiz
    reply.raw.on('close', () => {
      if (!reply.raw.writableFinished) ac.abort();
    });
    reply.hijack();
    reply.raw.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no', connection: 'keep-alive' });
    const emit = (e: TutorStreamEvent) => {
      if (!reply.raw.writableEnded) reply.raw.write(`data: ${JSON.stringify(e)}\n\n`);
    };
    const ping = setInterval(() => !reply.raw.writableEnded && reply.raw.write(': ping\n\n'), 15_000);
    try {
      try {
        const userView = await viewOf(turn.userMessage);
        if (userView) emit({ type: 'user', message: userView });
        if (turn.card) {
          const card = await viewOf(turn.card);
          if (card) emit({ type: 'card', message: card });
        }
      } catch (err) {
        req.log.warn({ err }, 'tutor stream start failed');
      }
      if (reply.raw.destroyed) ac.abort();
      await runTurn(turn, emit, { signal: ac.signal });
    } catch (err) {
      req.log.warn({ err }, 'tutor stream failed');
      emit({ type: 'error', code: 'ai_failed', message: "Ustoz javob bera olmadi. Qayta urinib ko'ring" });
    } finally {
      clearInterval(ping);
      reply.raw.end();
    }
  });
  app.post('/tutor/chat', async (req) => {
    if (!(await hit(req.userId, 'tutor'))) throw rateLimited();
    const { text } = z.object({ text: z.string().trim().min(1).max(1000) }).parse(req.body ?? {});
    return sendChat(req.userId, text);
  });

  /** Ustoz uslubi (do'stona / qattiqqo'l / murabbiy) — User.settings.tutorPersona. */
  app.put('/tutor/persona', async (req): Promise<TutorPersonaReq> => {
    const { persona } = z.object({ persona: z.enum(PERSONAS) }).parse(req.body ?? {});
    return setPersona(req.userId, persona);
  });

  /**
   * Ovozli rejim: STT — so'rov tanasi xom audio (≤ 3 MB, ~60 s) → { text }; bo'sh matn — 422. Audio tahlilchisi faqat
   * shu ichki kontekstda. nginx: /api/tutor/voice/ — 3 MB.
   */
  await app.register(async (voice) => {
    voice.addContentTypeParser(AUDIO_CT, { parseAs: 'buffer' }, (_req, body, done) => done(null, body));
    voice.post('/tutor/voice/stt', { bodyLimit: STT_MAX_BYTES }, async (req): Promise<TutorSttRes> => {
      if (!(await hit(req.userId, 'tutorStt'))) throw rateLimited();
      if (!Buffer.isBuffer(req.body)) throw new HttpError(415, 'unsupported_media', 'Audio kerak (audio/webm, audio/ogg, audio/mp4, audio/mpeg)');
      return voiceStt(req.userId, req.body, String(req.headers['content-type'] ?? 'audio/webm'));
    });
  });
  /** TTS — { text } (1..1500) → audio/mpeg; uslub ovozi, bir xil matn ~1 soat keshda. */
  app.post('/tutor/voice/tts', async (req, reply) => {
    if (!(await hit(req.userId, 'tutorTts'))) throw rateLimited();
    const { text } = z.object({ text: z.string().min(1).max(TTS_MAX_CHARS) }).parse(req.body ?? {});
    const { audio, cached } = await voiceTts(req.userId, text);
    return reply.header('content-type', 'audio/mpeg').header('cache-control', 'private, no-store').header('x-tts-cache', cached ? 'hit' : 'miss').send(audio);
  });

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
    const r = await gradeVocab(req.userId, wordId, knew);
    // rejadagi bugungi lug'at topshirig'i — kunlik maqsadga yetsa bajarildi
    await markVocabDone(req.userId).catch(() => undefined);
    return r;
  });

  const vocabFilter = z.enum(['all', 'learned', 'learning', 'difficult']);
  const vocabQ = z.string().max(60).optional();

  app.get('/vocab/practice', async (req): Promise<VocabPracticeRes> => {
    const q = z
      .object({
        deck: z.union([z.literal('all'), id]).default('all'),
        mode: z.enum(['match', 'en_uz', 'uz_en', 'spell', 'gap', 'mixed']).default('mixed'),
        limit: z.coerce.number().int().min(2).max(20).default(10),
        filter: vocabFilter.optional(),
        q: vocabQ,
        ids: z
          .string()
          .max(50 * 41)
          .optional()
          .transform((s) => (s ? s.split(',').filter(Boolean) : undefined))
          .pipe(z.array(id).max(50).optional()),
      })
      .parse(req.query);
    return vocabPractice(req.userId, q);
  });

  app.post('/vocab/practice/answer', async (req): Promise<VocabPracticeAnswerRes> => {
    if (!(await hit(req.userId, 'vocab'))) throw rateLimited();
    const b = z.object({ token: z.string().min(20).max(1000), answer: z.string().max(200), hints: z.number().int().min(0).max(40).optional() }).parse(req.body ?? {});
    const r = await answerVocabPractice(req.userId, b.token, b.answer, b.hints ?? 0);
    await markVocabDone(req.userId).catch(() => undefined);
    return r;
  });

  app.get('/vocab/my', async (req): Promise<VocabMyRes> => {
    const q = z.object({ filter: vocabFilter.default('all'), q: vocabQ, page: z.coerce.number().int().min(1).max(1000).default(1) }).parse(req.query);
    return vocabMy(req.userId, q);
  });

  app.get('/vocab/summary', async (req): Promise<VocabSummary> => vocabSummary(req.userId));
}
