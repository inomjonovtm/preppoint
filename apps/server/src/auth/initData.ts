import { createHmac, timingSafeEqual } from 'node:crypto';

export interface TelegramInitUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
  is_premium?: boolean;
}

export interface ParsedInitData {
  user: TelegramInitUser;
  authDate: number;
  startParam: string | null;
  queryId: string | null;
}

export class InitDataError extends Error {}

/**
 * Telegram Mini App initData tekshiruvi (spetsifikatsiya 9-bo'lim):
 *  secret_key = HMAC_SHA256(key="WebAppData", msg=bot_token)
 *  hash == hex(HMAC_SHA256(key=secret_key, msg=data_check_string))
 *  data_check_string — hash (va signature) dan boshqa maydonlar, kalit bo'yicha tartiblangan, "\n" bilan.
 */
export function validateInitData(initData: string, botToken: string, maxAgeSec: number, nowSec = Math.floor(Date.now() / 1000)): ParsedInitData {
  if (!initData || initData.length > 4096) throw new InitDataError('initData bo\'sh yoki juda uzun');
  if (!botToken) throw new InitDataError('BOT_TOKEN sozlanmagan');
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/.test(hash)) throw new InitDataError('hash yo\'q');

  const pairs: string[] = [];
  for (const [k, v] of params.entries()) {
    if (k === 'hash') continue;
    pairs.push(`${k}=${v}`);
  }
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = createHmac('sha256', secret).update(dataCheckString).digest();
  const given = Buffer.from(hash, 'hex');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new InitDataError('hash noto\'g\'ri');

  const authDate = Number(params.get('auth_date'));
  if (!Number.isFinite(authDate) || authDate <= 0) throw new InitDataError('auth_date yo\'q');
  if (nowSec - authDate > maxAgeSec) throw new InitDataError('initData eskirgan');
  if (authDate - nowSec > 300) throw new InitDataError('auth_date kelajakda');

  const userRaw = params.get('user');
  if (!userRaw) throw new InitDataError('user yo\'q');
  let user: TelegramInitUser;
  try {
    user = JSON.parse(userRaw);
  } catch {
    throw new InitDataError('user JSON noto\'g\'ri');
  }
  if (typeof user.id !== 'number') throw new InitDataError('user.id yo\'q');

  return { user, authDate, startParam: params.get('start_param'), queryId: params.get('query_id') };
}

/** Faqat DEV_AUTH=true: "dev:<telegramId>:<ism>[:<start_param>]" */
export function parseDevInitData(initData: string): ParsedInitData | null {
  const m = /^dev:(\d{1,15}):([^:]{1,32})(?::([A-Za-z0-9_-]{1,64}))?$/.exec(initData);
  if (!m) return null;
  return {
    user: { id: Number(m[1]), first_name: m[2], username: `dev${m[1]}`, language_code: 'uz' },
    authDate: Math.floor(Date.now() / 1000),
    startParam: m[3] ?? null,
    queryId: null,
  };
}

/** Testlar uchun: to'g'ri imzolangan initData yasash. */
export function signInitData(fields: Record<string, string>, botToken: string): string {
  const pairs = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort();
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = createHmac('sha256', secret).update(pairs.join('\n')).digest('hex');
  const p = new URLSearchParams(fields);
  p.set('hash', hash);
  return p.toString();
}
