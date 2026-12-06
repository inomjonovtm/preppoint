import type { FastifyInstance } from 'fastify';

/**
 * O'quvchi funksiyalari (foydalanuvchi tokeni bilan):
 *  /review/summary, /review/next, /review/:cardId/answer — xatolar daftari
 *  /tutor — AI ustoz (Pro)
 *  /referral — taklif havolasi
 *  /questions/:id/report — savol shikoyati
 *  /vocab/decks, /vocab/decks/:id/next, /vocab/words/:wordId/grade — lug'at
 * Shartnoma: packages/shared/src/api.ts («Xatolar daftari» bo'limidan pastda).
 */
export async function learnRoutes(_app: FastifyInstance): Promise<void> {}
