import { redis } from '../redis';
import { reviewSummary } from '../services/review';
import { log } from '../lib/log';

/**
 * Botdagi «Takrorlash» holati (Redis `botreview:<telegramId>`): joriy karta, uning xabari va sessiya hisobi.
 * Test yechish holatidan alohida, lekin bir xil foydalanuvchi qulfi (botQuiz.withLock) ishlatiladi.
 */
export interface ReviewState {
  v: 1;
  card: string;
  qid: string;
  type: string;
  nOpts: number;
  msg?: number;
  mk?: 't' | 'p';
  base?: string;
  multi: string[];
  answered: boolean;
  /** Shu sessiyada: to'g'ri javoblar / jami. */
  right: number;
  total: number;
}

const TTL_SEC = 86400;
const key = (tg: number | bigint | string) => `botreview:${tg}`;

export async function loadReviewState(tg: number | bigint | string): Promise<ReviewState | null> {
  try {
    const raw = await redis().get(key(tg));
    const s = raw ? (JSON.parse(raw) as ReviewState) : null;
    return s?.v === 1 && typeof s.card === 'string' ? s : null;
  } catch {
    return null;
  }
}

export async function saveReviewState(tg: number | bigint | string, s: ReviewState): Promise<void> {
  await redis().set(key(tg), JSON.stringify(s), 'EX', TTL_SEC);
}

export async function clearReviewState(tg: number | bigint | string): Promise<void> {
  await redis().del(key(tg)).catch(() => undefined);
}

/** Bugun takrorlanadigan savollar soni («Takrorlash (N)» tugmasi uchun). Xato bo'lsa — 0 (tugma ko'rsatilmaydi). */
export async function reviewDue(userId: string): Promise<number> {
  try {
    return (await reviewSummary(userId)).due;
  } catch (err) {
    if (!/not implemented/.test((err as Error).message ?? '')) log.warn({ err }, 'review summary failed');
    return 0;
  }
}
