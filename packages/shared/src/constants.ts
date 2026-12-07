/**
 * Platforma standart qiymatlari. Server ularni .env yoki admin sozlamalari orqali o'zgartira oladi.
 */

export const APP_NAME = 'PrepPoint';

/**
 * Interfeys faqat o'zbekcha. `Lang` turi to'lov kodi (Davra'dan o'zgarishsiz ko'chirilgan: Payme sahifasi tili,
 * Stars invoys matnlari) bilan moslik uchun saqlangan.
 */
export type Lang = 'uz' | 'ru' | 'en';
export const LANGS: Lang[] = ['uz'];
export const isLang = (v: unknown): v is Lang => v === 'uz' || v === 'ru' || v === 'en';
export function pickLang<T>(lang: Lang | string | undefined, uz: T, ru: T, en?: T): T {
  return lang === 'ru' ? ru : lang === 'en' ? (en ?? uz) : uz;
}

/** Obuna darajalari: free va Pro (bitta pullik daraja). */
export type Tier = 'free' | 'pro';
export type PaidTier = Exclude<Tier, 'free'>;
export const TIER_RANK: Record<Tier, number> = { free: 0, pro: 1 };
export const asPaidTier = (_v?: unknown): PaidTier => 'pro';
export const tierAtLeast = (have: Tier | undefined, need: Tier): boolean => TIER_RANK[have ?? 'free'] >= TIER_RANK[need];

export const PREMIUM_DEFAULTS = {
  /** 30 kunlik avtomatik Stars obunasi narxi. */
  monthlyStars: 250,
  /** Yillik tarif: bir martalik xarid (Stars obunasi faqat 30 kun bo'ladi). */
  yearlyStars: 2000,
  /** Telegram faqat 2592000 soniyani (30 kun) qabul qiladi. */
  subscriptionPeriodSec: 2_592_000,
  monthlyDays: 30,
  yearlyDays: 365,
  /** Muddat tugashiga necha kun qolganda eslatma yuboriladi. */
  expiryReminderDays: 3,
} as const;

export const AUTH_DEFAULTS = {
  /** Bir soatdan eski initData rad etiladi. */
  initDataMaxAgeSec: 3600,
  jwtTtlSec: 24 * 3600,
} as const;

/** Platformaning yosh chegarasi. */
export const MIN_AGE = 16;

/** [so'rovlar soni, oyna soniyalarda] — foydalanuvchi bo'yicha. */
export const RATE_LIMITS = {
  auth: [20, 60],
  // kirish: IP bo'yicha faqat yuqori chegara — operator NAT'i ortida yuzlab foydalanuvchi bitta IP'da (asosiy cheklov — Telegram id bo'yicha)
  authIp: [3000, 60],
  api: [120, 60],
  /** Pro to'lovi boshlash (Stars invoys, Click/Payme/Uzum buyurtma) — Davra'dagi `roomCreate` bilan bir xil chegara. */
  payment: [10, 60],
  /** Test javoblarini saqlash (har 5 soniyada avtomatik). */
  answers: [60, 60],
  /** Speaking ovoz yozuvi yuklash. */
  upload: [30, 3600],
  /** Ilova xatolari hisoboti. */
  clientError: [30, 3600],
  /** Xatolar daftari javoblari. */
  review: [120, 60],
  /** Lug'at kartochkasi baholash. */
  vocab: [240, 60],
  /** Savol shikoyati. */
  report: [20, 3600],
  /** AI ustoz so'rovi (kunlik limit alohida — ai.tutorDailyLimit). */
  tutor: [10, 60],
  /** Ustoz Nur ovozli rejimi: ovozni matnga o'girish (har bir ovozli xabar). */
  tutorStt: [60, 3600],
  /** Ustoz Nur ovozli rejimi: javobni ovozda o'qish (keshdan qayta tinglash ham hisoblanadi). */
  tutorTts: [120, 3600],
  /** AI Speaking imtihoni: boshlash va javob yuklash (kunlik limit alohida — ai.speakingPerDay). */
  speaking: [60, 3600],
  /** «Bog'lanish» — murojaat xabari (ilovadan). */
  support: [30, 3600],
  /** O'quv markaziga a'zolik so'rovi. */
  centerJoin: [10, 3600],
  /** Brauzerda kirish: yangi kirish so'rovi (IP bo'yicha; NAT ortida bir nechta odam bo'lishi mumkin). */
  webLoginStart: [20, 600],
  /** Brauzerda kirish: holatni so'rash — bitta token bo'yicha (sayt har 2 soniyada so'raydi = daqiqasiga 30). */
  webLoginPoll: [90, 60],
  /** Brauzerda kirish: holatni so'rash — IP bo'yicha yuqori chegara. */
  webLoginPollIp: [1200, 60],
  /** Brauzerda kirish: botda havola ochish va tasdiqlash — Telegram foydalanuvchisi bo'yicha. */
  webLoginBot: [20, 600],
} as const satisfies Record<string, readonly [number, number]>;
