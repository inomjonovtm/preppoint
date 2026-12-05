import { Redis } from 'ioredis';
import RedisMock from 'ioredis-mock';
import { config } from './config';
import { log } from './lib/log';

/**
 * Redis kalitlari:
 *  rate:{userId}:{action}  counter      rate limit (+TTL)
 *  ban:{userId}            string+TTL   tezkor ban tekshiruvi
 *  remind:{kind}:{id}      string+TTL   bir martalik eslatmalar belgisi
 */
export const isMemoryRedis = config.REDIS_URL === 'memory';

let main: Redis | null = null;

function create(): Redis {
  if (isMemoryRedis) {
    // ioredis-mock bir jarayon ichida ma'lumotni ulashadi
    return new (RedisMock as unknown as typeof Redis)();
  }
  const r = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: true });
  r.on('error', (e) => log.error({ err: e }, 'redis error'));
  return r;
}

export function redis(): Redis {
  if (!main) main = create();
  return main;
}

/** Pub/sub uchun alohida ulanish (subscriber rejimidagi ulanish boshqa buyruq bajara olmaydi). */
export function createSubscriber(): Redis {
  return create();
}

export function redisConnectionForBull(): Redis {
  return new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
}

/** Jarayonlararo boshqaruv kanali (foydalanuvchi ma'lumoti o'zgardi). */
export const CONTROL_CHANNEL = 'marra:control';
export type ControlMessage = { type: 'user_updated'; userId: string };

export async function publishControl(msg: ControlMessage): Promise<void> {
  await redis().publish(CONTROL_CHANNEL, JSON.stringify(msg));
}

export const keys = {
  rate: (userId: string, action: string) => `rate:${userId}:${action}`,
  ban: (userId: string) => `ban:${userId}`,
  remind: (kind: string, id: string) => `remind:${kind}:${id}`,
};
