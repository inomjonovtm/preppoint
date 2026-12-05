import { RATE_LIMITS } from '@marra/shared';
import { keys, redis } from '../redis';

export type RateAction = keyof typeof RATE_LIMITS;

/** Belgilangan oynada so'rovlar sonini cheklaydi. true = ruxsat. */
export async function hit(subject: string, action: RateAction): Promise<boolean> {
  const [max, windowSec] = RATE_LIMITS[action];
  const key = keys.rate(subject, action);
  const r = redis();
  const n = await r.incr(key);
  if (n === 1) await r.expire(key, windowSec);
  // INCR va EXPIRE atomik emas: orada uzilish bo'lsa hisoblagich TTL'siz qolib, abadiy cheklab qo'yardi — tiklaymiz
  else if (n > max && (await r.ttl(key)) === -1) await r.expire(key, windowSec);
  return n <= max;
}
