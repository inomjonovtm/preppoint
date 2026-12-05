import { z } from 'zod';
import { AUTH_DEFAULTS, PREMIUM_DEFAULTS } from '@marra/shared';

const bool = (def: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase())));
const int = (def: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : Number.parseInt(v, 10)))
    .pipe(z.number().int());

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.string().default('info'),

  DATABASE_URL: z.string().min(1),
  /** "memory" — Redis'siz ishlab chiqish rejimi (faqat `dev:all` bitta jarayonda). */
  REDIS_URL: z.string().default('memory'),

  API_PORT: int(3000),
  HOST: z.string().default('0.0.0.0'),
  /** Mini App ochiladigan HTTPS manzil (BotFather'da ham shu). */
  PUBLIC_URL: z.string().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:5174'),

  JWT_SECRET: z.string().min(16),
  ADMIN_JWT_SECRET: z.string().min(16),
  JWT_TTL_SEC: int(AUTH_DEFAULTS.jwtTtlSec),
  INIT_DATA_MAX_AGE_SEC: int(AUTH_DEFAULTS.initDataMaxAgeSec),
  /** Faqat ishlab chiqish: initData o'rniga "dev:<telegramId>:<ism>" qabul qilinadi. */
  DEV_AUTH: bool(false),
  /** Admin kirishida 2FA (TOTP) kodi so'ralsinmi. O'chiq bo'lsa — faqat email + parol. */
  ADMIN_2FA: bool(false),

  BOT_TOKEN: z.string().default(''),
  BOT_USERNAME: z.string().default('marra_bot'),
  MINI_APP_SHORT_NAME: z.string().default('app'),
  /** webhook | polling | off */
  BOT_MODE: z.enum(['webhook', 'polling', 'off']).default('off'),
  BOT_WEBHOOK_SECRET: z.string().default(''),
  SUPPORT_USERNAME: z.string().default(''),

  PREMIUM_MONTHLY_STARS: int(PREMIUM_DEFAULTS.monthlyStars),
  PREMIUM_YEARLY_STARS: int(PREMIUM_DEFAULTS.yearlyStars),
  /** Test uchun: Stars obunasini sinash (Telegram test muhitida 300 soniya). */
  STARS_SUBSCRIPTION_PERIOD_SEC: int(PREMIUM_DEFAULTS.subscriptionPeriodSec),


  SENTRY_DSN: z.string().default(''),
  /** Huquqiy matnlar (oferta, maxfiylik) uchun. */
  LEGAL_OPERATOR: z.string().default(''),
  LEGAL_CONTACT: z.string().default(''),
  PUBLIC_API_URL: z.string().default(''),

});

export type Config = z.infer<typeof schema>;

function load(): Config {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Muhit o'zgaruvchilari noto'g'ri:\n${issues}\n.env.example ga qarang.`);
  }
  const c = parsed.data;
  checkConfig(c);
  return c;
}

/**
 * Xavfsizlik tekshiruvlari (testlarda alohida chaqiriladi).
 * DEV_AUTH — «dev:<telegramId>:<ism>» bilan ISTALGAN hisobga parolsiz kirish: u faqat lokal ishlab chiqishda bo'lishi mumkin.
 * NODE_ENV unutilgan (masalan pm2/systemd bilan qo'lda ishga tushirilgan) server ham ochiq qolmasin: webhook rejimi —
 * internetga chiqarilgan bot belgisi, u bilan DEV_AUTH ishga tushmaydi.
 */
export function checkConfig(c: Config): void {
  if (c.DEV_AUTH && c.BOT_MODE === 'webhook') throw new Error('DEV_AUTH webhook rejimida (internetga ochiq serverda) yoqilishi mumkin emas');
  if (c.NODE_ENV === 'production') {
    if (c.DEV_AUTH) throw new Error('DEV_AUTH productionda yoqilishi mumkin emas');
    if (c.REDIS_URL === 'memory') throw new Error('Productionda REDIS_URL kerak');
    if (c.BOT_MODE === 'webhook' && c.BOT_WEBHOOK_SECRET.length < 16) throw new Error('BOT_WEBHOOK_SECRET kamida 16 belgi bo\'lsin');
    if (!c.BOT_TOKEN) throw new Error('BOT_TOKEN kerak');
    // .env.example dagi namunaviy qiymatlar bilan ishga tushmaydi: aks holda har kim token yasay oladi
    const placeholder = (v: string) => /change[-_ ]?me|example|secret123|password/i.test(v);
    for (const k of ['JWT_SECRET', 'ADMIN_JWT_SECRET'] as const) {
      if (c[k].length < 32) throw new Error(`${k} productionda kamida 32 belgi bo'lsin`);
      if (placeholder(c[k])) throw new Error(`${k} namunaviy qiymatda qolgan — tasodifiy sir kiriting`);
    }
    if (c.JWT_SECRET === c.ADMIN_JWT_SECRET) throw new Error("JWT_SECRET va ADMIN_JWT_SECRET har xil bo'lsin");
    if (c.BOT_MODE === 'webhook' && placeholder(c.BOT_WEBHOOK_SECRET)) throw new Error('BOT_WEBHOOK_SECRET namunaviy qiymatda qolgan');
  }
}

export const config = load();
export const isProd = config.NODE_ENV === 'production';
export const corsOrigins = config.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
/** Devda: localhost va lokal tarmoq (bir Wi‑Fi'dagi telefonlar) manzillari. */
const DEV_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;
export const originAllowed = (o: string | undefined): boolean => !o || corsOrigins.includes(o) || (!isProd && DEV_ORIGIN.test(o));
