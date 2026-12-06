import type { ExamCode, ReviewAnswerRes, ReviewNextRes, ReviewSummary } from '@marra/shared';

/** Xatolar daftari (oraliqli takrorlash). Bot va API shu funksiyalardan foydalanadi. */
export async function reviewSummary(_userId: string): Promise<ReviewSummary> {
  throw new Error('not implemented');
}
export async function nextReview(_userId: string, _opts: { exam?: ExamCode; limit?: number } = {}): Promise<ReviewNextRes> {
  throw new Error('not implemented');
}
export async function answerReview(_userId: string, _cardId: string, _answer: unknown): Promise<ReviewAnswerRes> {
  throw new Error('not implemented');
}
