/**
 * REST API shartnomasi. Barcha yo'llar `/api` prefiksi bilan.
 * Autentifikatsiya: `Authorization: Bearer <JWT>` (POST /api/auth/telegram javobidan).
 * Xato javobi: HTTP 4xx/5xx + `ApiError`.
 * To'lov va obuna turlari Davra'dan o'zgarishsiz (docs/PAYMENT_PORT.md).
 */

import type { Lang, Tier, PaidTier } from './constants';
import type { CefrLevel, ExamCode, ModuleVariant, QuestionType, Skill, TestFormat } from './exam';
import type { PlanItemKind, PlanReason } from './planner';

export interface ApiError {
  error: string; // 'unauthorized' | 'banned' | 'pro_required' | 'mock_limit' | 'rate_limited' | 'not_found' | 'bad_request' | 'conflict' | 'finished'
  message?: string;
  details?: unknown;
}

// ───────────────────────────── Auth / Me ─────────────────────────────

export type SubscriptionStatus = 'none' | 'active' | 'cancelled_active' | 'expired' | 'refunded';

/**
 * Imtihon bo'yicha Pro (2026-12-06): yangi xarid bitta imtihonni ochadi (ExamPass). Umumiy Pro (`Me.isPro`) — barcha
 * imtihonlar (eski obunalar, bonuslar). Faqat shu imtihonlar sotiladi.
 */
export const PRO_EXAMS = ['sat', 'ielts', 'cefr'] as const;
export type ProExam = (typeof PRO_EXAMS)[number];
export const isProExam = (v: unknown): v is ProExam => typeof v === 'string' && (PRO_EXAMS as readonly string[]).indexOf(v) >= 0;
export const PRO_EXAM_TITLE: Record<ProExam, string> = { sat: 'SAT', ielts: 'IELTS', cefr: 'CEFR Multilevel' };
/** Faol imtihon Pro'si. */
export interface ExamPassView {
  exam: ProExam;
  /** Tugash vaqti (ISO). */
  until: string;
}

/**
 * Qo'shimcha imtihon chegirmasi qo'llangan narx: so'm — butun yuzlikkacha yaxlitlanadi (kamida 1000, asl narxdan oshmaydi),
 * Stars — yuqoriga butun songa. Server buyurtma summasini ham, klient ko'rsatadigan narxni ham shu bilan hisoblaydi.
 */
export function discountedPrice(amount: number, pct: number, stars: boolean): number {
  const p = Math.min(90, Math.max(0, Math.floor(Number(pct) || 0)));
  if (!p) return amount;
  const raw = (amount * (100 - p)) / 100;
  if (stars) return Math.max(1, Math.ceil(raw));
  return Math.min(amount, Math.max(1000, Math.round(raw / 100) * 100));
}

/** Foydalanuvchida shu imtihon uchun Pro bormi (umumiy Pro yoki imtihon Pro'si). */
export function meHasExamPro(me: Pick<Me, 'isPro' | 'proExams'>, exam: string | null | undefined): boolean {
  return me.isPro || (!!exam && (me.proExams ?? []).some((p) => p.exam === exam));
}
/** Birorta Pro bormi (imtihonga bog'liq bo'lmagan joylar uchun: menyu, profil belgisi). */
export const meHasAnyPro = (me: Pick<Me, 'isPro' | 'proExams'>): boolean => me.isPro || (me.proExams ?? []).length > 0;

export interface SubscriptionInfo {
  status: SubscriptionStatus;
  /** Har qanday pullik obuna bor (tier !== 'free'). */
  isPremium: boolean;
  /** Joriy daraja: free | pro. */
  tier: Tier;
  /** Pro tugash vaqti (ISO). */
  proExpiresAt: string | null;
  /** Premium tugash vaqti (ISO) — barcha manbalar (Stars, yillik, bonus) bo'yicha eng kechi. */
  expiresAt: string | null;
  /** Stars obunasi avtomatik uzaytiriladimi. */
  autoRenew: boolean;
  /** Joriy Stars obunasi bormi (bekor qilish/qayta yoqish tugmasi uchun). */
  hasStarsSubscription: boolean;
  plan: 'monthly' | 'yearly' | 'bonus' | null;
}

export interface UserSettings {
  notifications: {
    /** Kunlik reja eslatmasi va mock kuni xabarlari. */
    reminders: boolean;
    /** Pro tugashi haqida eslatmalar. */
    premium: boolean;
  };
}

/** Maqsadning qisqa ko'rinishi (Bosh sahifa, profil). */
export interface GoalSummary {
  id: string;
  examCode: ExamCode;
  subjectSlug: string | null;
  subjectTitle: string;
  variant: string | null;
  target: number;
  examDate: string;
  daysLeft: number;
  /** So'nggi daraja testi / mock balli. Tekin foydalanuvchida doim null (natija — Pro). */
  lastScore: number | null;
  /** Tekin — null. */
  lastScoreDisplay: string | null;
  /** Imtihon kuniga bashorat (ball tarixi trendi; kamida 2 natija bo'lsa), aks holda null. Tekin — doim null. */
  predicted: number | null;
  /** Tekin — null. */
  predictedDisplay: string | null;
  minutesPerDay: number;
  studyDays: number[];
  reminderAt: string;
  createdAt: string;
}

/**
 * Birinchi kirishdagi «o'zingiz haqingizda» javoblari (User.settings.profile). PUT /me/profile → { profile }:
 * berilgan maydonlar almashtiriladi, `exams` imtihon bo'yicha qo'shib boriladi. AI ustoz va reja shu ma'lumotdan foydalanishi mumkin.
 */
export interface UserProfile {
  /** Nega tayyorlanmoqda. */
  why?: 'abroad' | 'grant' | 'local' | 'work' | 'growth';
  /** Qayerga: mamlakat/hudud yoki OTM turi (qisqa kalit, masalan `usa`, `uk`, `state_uni`). */
  where?: string;
  /** Qaysi vaqtda o'qish qulay — eslatma soatini taklif qiladi. */
  studyTime?: 'morning' | 'afternoon' | 'evening' | 'night';
  /** Biz haqimizda qayerdan eshitgan. */
  heardFrom?: 'telegram' | 'instagram' | 'friends' | 'center' | 'youtube' | 'search' | 'other';
  exams?: Partial<
    Record<
      'sat' | 'ielts' | 'cefr',
      {
        /** O'z bahosi 1–5, ko'nikma kaliti bo'yicha (`math`, `rw`, `listening`, `reading`, `writing`, `speaking`). */
        selfRating?: Record<string, number>;
        /** Eng qiyin ko'nikma/mavzu kalitlari. */
        weak?: string[];
        /** Oldin topshirganmi va natijasi (imtihon shkalasida). */
        tookBefore?: boolean;
        prevScore?: number | null;
      }
    >
  >;
  updatedAt?: string;
}

export interface Me {
  id: string;
  telegramId: string;
  firstName: string | null;
  fullName: string | null;
  phone: string | null;
  /** Umumiy Pro (barcha imtihonlar): eski obunalar, bonuslar. Imtihon bo'yicha tekshiruv — `meHasExamPro`. */
  isPro: boolean;
  proUntil: string | null;
  /** Faol imtihon Pro'lari (yangi xaridlar). Umumiy Pro bu ro'yxatga kirmaydi. */
  proExams: ExamPassView[];
  subscription: SubscriptionInfo;
  onboarded: boolean;
  settings: UserSettings;
  /** Onboarding javoblari; hali javob bermagan bo'lsa null. */
  profile: UserProfile | null;
  goals: GoalSummary[];
  /** Yangi foydalanuvchiga berilgan sovg'a Pro (bo'lsa). */
  welcomeGift: { days: number; expiresAt: string } | null;
  ban: { reason: string; until: string | null } | null;
  createdAt: string;
}

export interface AuthTelegramReq {
  initData: string;
}
export interface AuthTelegramRes {
  token: string;
  expiresIn: number;
  user: Me;
  isNew: boolean;
  startParam: string | null;
  /** Texnik ishlar paytida ham ilovadan foydalana oladi. */
  maintenanceBypass?: boolean;
}

/**
 * Brauzerda kirish (parolsiz, Telegram bot orqali): POST /auth/web/start → bot havolasi;
 * foydalanuvchi botda «Tasdiqlash»ni bosadi; sayt GET /auth/web/poll?token= bilan kutadi.
 */
export interface WebLoginStartRes {
  /** Bir martalik kirish tokeni (5 daqiqa). Faqat shu brauzerda saqlanadi, hech qayerga yozilmaydi. */
  token: string;
  /** https://t.me/<bot>?start=login_<token> */
  botUrl: string;
  expiresAt: string;
}
export type WebLoginPollRes =
  | { status: 'pending' }
  | { status: 'expired' }
  | { status: 'cancelled' }
  | { status: 'ok'; token: string; expiresIn: number; user: Me };

export interface UpdateMeReq {
  settings?: { notifications?: Partial<UserSettings['notifications']> };
}

export interface AppConfig {
  appName: string;
  botUsername: string;
  miniAppShortName: string;
  minAge: number;
  supportUsername: string | null;
  /** Texnik ishlar: matn bo'lsa ilova yopiq. */
  maintenance: string | null;
  /** Obuna narxlari so'mda (landing va shartlarda). */
  plansUzs?: { pro: { monthly: number; yearly: number } };
  plansStars?: { pro: { monthly: number; yearly: number } };
  payMethods?: PayProvider[];
  /** Tekin foydalanuvchi chegaralari (Pro oynasida ko'rsatish uchun). */
  free: { mocksPerMonth: number; planDays: number; practicePerDay: number };
  /** Ochiq sahifalar analitikasi (admin sozlamasi; null — o'chiq). */
  analytics?: { yandexMetrica: number | null };
  /** AI qismlari hozir ishlay oladimi (yoqilgan va kalit bor): ochiq sahifalar «tez orada» belgisini shunga qarab qo'yadi. */
  ai?: { tutor: boolean; writing: boolean; speaking: boolean };
}

// ───────────────────────────── Premium (Davra'dan) ─────────────────────────────

export type PlanId = 'monthly' | 'yearly';
export type { Tier, PaidTier, Lang };
/** To'lov usullari: Telegram Stars va mahalliy to'lov tizimlari. */
export type PayProvider = 'stars' | 'click' | 'payme' | 'uzum';
export type LocalPayProvider = Exclude<PayProvider, 'stars'>;
export interface PremiumPlan {
  /** Daraja: har doim pro. */
  tier: PaidTier;
  /** Muddat: monthly | yearly. */
  id: PlanId;
  /** Har bir to'lov usuli uchun narx (Stars — yulduz, qolganlari — so'm). */
  prices: Record<PayProvider, number>;
  stars: number;
  /** Click/Payme/Uzum uchun eng arzon narx (so'm). */
  uzs: number;
  days: number;
  recurring: boolean;
  /** Oylik narxga nisbatan tejash, %. */
  savingPercent: number;
}
/** Pro sahifasi: bitta imtihon holati va narxi. */
export interface ExamProStatus {
  exam: ProExam;
  /** Shu imtihon Pro'si tugash vaqti (ISO) — faol bo'lsa; umumiy Pro bu yerga kirmaydi. */
  until: string | null;
  /** Shu imtihonni sotib olishda qo'llanadigan chegirma, % (0 — to'liq narx). */
  discountPct: number;
  /** Shu imtihonning faol Stars oylik obunasi (bekor qilish / qayta yoqish tugmasi uchun). */
  stars: { autoRenew: boolean } | null;
}
export interface PremiumPlansRes {
  plans: PremiumPlan[];
  subscription: SubscriptionInfo;
  /** Imtihonlar bo'yicha Pro holati va chegirma (narx = plans[].prices → `discountedPrice`). */
  exams: ExamProStatus[];
  /** Umumiy Pro (barcha imtihonlar) tugash vaqti — faol bo'lsa. */
  allExamsUntil: string | null;
  /** Admin sozlamasi: qo'shimcha imtihon chegirmasi, %. */
  extraExamDiscountPct: number;
  /** Imkoniyatlar jadvali: `min` — qaysi darajadan boshlab ochiq. */
  features: { key: string; min: Tier }[];
  /** Yoqilgan to'lov usullari (admin panel → Sozlamalar). */
  providers: PayProvider[];
  /** Foydalanuvchining to'lovlari (cheklar), eng yangisi birinchi. */
  receipts: PaymentReceipt[];
}
/** Obuna sahifasidagi to'lov cheki. */
export interface PaymentReceipt {
  id: string;
  /** Qisqa chek raqami (ko'rsatish uchun). */
  number: string;
  createdAt: string;
  provider: PayProvider;
  tier: PaidTier;
  plan: string;
  /** Qaysi imtihon Pro'si; null — umumiy Pro (eski xarid). */
  exam: ProExam | null;
  amount: number;
  currency: 'UZS' | 'XTR';
  status: 'paid' | 'refunded';
  refundedAt: string | null;
  /** Shu to'lov ochgan obuna davri (bo'lsa). */
  periodFrom: string | null;
  periodTo: string | null;
  /** To'lov tizimidagi tranzaksiya raqami. */
  txId: string;
}
/** Profil → «Obuna»: faol Pro (imtihon bo'yicha yoki umumiy) va uning manbasi. */
export type ProSource = 'payme' | 'click' | 'uzum' | 'stars' | 'bonus' | 'center' | 'admin' | 'referral' | 'promo' | 'welcome';
export interface MyProRow {
  /** null — umumiy Pro («Barcha imtihonlar»). */
  exam: ProExam | null;
  /** «IELTS» yoki «Barcha imtihonlar». */
  examTitle: string;
  until: string;
  daysLeft: number;
  source: ProSource;
}
/** To'lov cheki (faqat foydalanuvchining o'zi; to'lov tizimi xom ma'lumotlarisiz). */
export interface MyReceipt {
  id: string;
  /** Qisqa chek raqami (to'lov id sining oxiri). */
  number: string;
  /** To'lov tizimidagi tranzaksiya raqami — faqat oxirgi 6 belgisi («••••a1b2c3»). */
  txMasked: string;
  createdAt: string;
  exam: ProExam | null;
  examTitle: string;
  plan: 'monthly' | 'yearly' | string;
  amount: number;
  currency: 'UZS' | 'XTR';
  provider: PayProvider;
  /** Qo'llangan qo'shimcha imtihon chegirmasi, % (0 — yo'q). */
  discountPct: number;
  status: 'paid' | 'refunded';
  refundedAt: string | null;
  periodFrom: string | null;
  periodTo: string | null;
}
export interface MyPaymentsRes {
  /** Faol Pro'lar (bo'lmasa — bo'sh). Faqat birinchi sahifada to'ldiriladi. */
  active: MyProRow[];
  items: MyReceipt[];
  /** Keyingi sahifa: GET /me/payments?cursor=… (null — tugadi). */
  nextCursor: string | null;
}

export interface CheckoutReq {
  tier: PaidTier;
  plan: PlanId;
  provider: LocalPayProvider;
  /** Qaysi imtihon uchun Pro. Summa serverda hisoblanadi (chegirma bilan). */
  exam: ProExam;
}
export interface CheckoutRes {
  orderId: string;
  /** To'lov tizimi sahifasi — brauzerda ochiladi. */
  payUrl: string;
  amount: number;
}
export type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'refunded';
export interface OrderStatusRes {
  orderId: string;
  status: OrderStatus;
}
export interface CreateInvoiceReq {
  tier: PaidTier;
  plan: PlanId;
  exam: ProExam;
}
export interface CreateInvoiceRes {
  invoiceLink: string;
}

export interface RedeemPromoReq {
  code: string;
}
export interface RedeemPromoRes {
  reward: { type: 'premium_days'; days: number };
}

// ───────────────────────────── Maqsad va reja ─────────────────────────────

export type GoalBaseline = { type: 'unknown' } | { type: 'score'; value: number } | { type: 'beginner' };

export interface CreateGoalsReq {
  examCode: ExamCode;
  /** Milliy: bir nechta fan (har biriga alohida maqsad). SAT/IELTS — berilmaydi. */
  subjectSlugs?: string[];
  /** IELTS: academic | general */
  variant?: 'academic' | 'general';
  /**
   * Maqsad ball imtihon shkalasida (EXAMS[].scale). CEFR: 0–75 yoki daraja ('B1' | 'B2' | 'C1' — server eng kichik
   * ballga aylantiradi: 38 / 51 / 65). CEFR da `subjectSlugs` ixtiyoriy (standart — ['ingliz-tili']).
   */
  target: number | 'B1' | 'B2' | 'C1';
  examDate: string;
  minutesPerDay: 20 | 40 | 60 | 90;
  studyDays: number[];
  reminderAt: string;
  baseline: GoalBaseline;
}
export interface CreateGoalsRes {
  goals: GoalSummary[];
}
export type UpdateGoalReq = Partial<Pick<CreateGoalsReq, 'target' | 'examDate' | 'minutesPerDay' | 'studyDays' | 'reminderAt'>>;


/** Kunlik topshiriq bo'limi: lug'at, ko'nikma (mavzudan), umumiy test, mock, takrorlash, daraja testi. */
export type Section = 'vocab' | 'listening' | 'reading' | 'writing' | 'speaking' | 'test' | 'mock' | 'review' | 'diag';

export interface PlanItemView {
  id: string;
  date: string;
  kind: PlanItemKind;
  title: string;
  minutes: number;
  status: 'todo' | 'done' | 'missed';
  testId: string | null;
  attemptId: string | null;
  /** Tekin foydalanuvchi uchun Pro kerak. */
  locked: boolean;
  /** Nega shu vazifa (AI reja); eski elementlarda — null. */
  reason: PlanReason | null;
  section: Section;
  /**
   * Smart mashq: tayyor test o'rniga shu mavzu bo'yicha moslashuvchan qisqa sessiya ochiladi (POST /drills,
   * `planItemId` bilan). Eski klientlar e'tiborsiz qoldiradi va `testId` ni boshlaydi.
   */
  smart?: boolean;
}
export interface PlanRes {
  /** Maqsad xulosasi — reja qulf bo'lsa ham beriladi. */
  goal: GoalSummary;
  /** Qulf (tekin) — bo'sh ro'yxat. */
  items: PlanItemView[];
  /** Shu sanadan boshlab qulf: tekin — maqsad yaratilgan kun (butun reja), Pro — null. */
  lockedFrom: string | null;
  /** true — shaxsiy reja faqat Pro (tekin foydalanuvchi): `items` bo'sh, `goal` bor. */
  locked: boolean;
}
export interface TodayGoal {
  goal: GoalSummary;
  /** Qulf (tekin) — bo'sh ro'yxat. */
  items: PlanItemView[];
  /** Keyingi mock sanasi (bo'lsa). Qulf — null. */
  nextMock: string | null;
  /** true — shaxsiy reja faqat Pro (tekin foydalanuvchi): `items` bo'sh, `nextMock` null. */
  locked: boolean;
  /** Murabbiy matni (kechki yozuvdan yoki shablon). Qulf — null. */
  coach: { text: string } | null;
  /** Reja sur'ati. Qulf — null. */
  pace: { donePct: number; status: 'ahead' | 'on_track' | 'behind'; missedStreak: number } | null;
}

/** «Darajangiz»: mavzular o'zlashtirishi, hafta va reja o'zgarishlari. */
export interface ProgressRes {
  /** pct — 0..100 yoki null (baho yo'q: Writing / Speaking AI bahosisiz); trend14 — 14 kun oldingiga nisbatan (foiz punkt). */
  topics: { topicId: string; title: string; pct: number | null; trend14: number | null }[];
  week: { date: string; state: 'done' | 'partial' | 'missed' | 'todo' | 'mock' | 'rest' }[];
  changes: { date: string; code: 'less' | 'more'; topic: string; pct: number }[];
}
export interface TodayRes {
  date: string;
  goals: TodayGoal[];
}

/** To'lov oynasi (qattiq paywall): daraja testidan keyingi xulosa — ball va foizlar yuborilmaydi. */
export interface PaywallRes {
  examCode: ExamCode;
  daysLeft: number;
  target: number;
  diagnosticDone: boolean;
  /** strong — eng kuchli mavzu nomi; gain — eng ko'p ball beradigan 1–2 mavzu nomi. */
  teaser: { strong: string | null; gain: string[] };
  /** Birinchi 7 kun: vazifalar soni va jami daqiqa. */
  firstWeek: { count: number; minutes: number };
}
export interface ExamDateView {
  date: string;
  note: string;
}

// ───────────────────────────── Testlar va urinishlar ─────────────────────────────

export interface SubjectView {
  id: string;
  examCode: ExamCode;
  slug: string;
  title: string;
  testCount: number;
  /**
   * Onboardingda ko'rsatilmaydi (yangi maqsad yaratib bo'lmaydi), lekin mavjud maqsadlar va testlar uchun ro'yxatda
   * qoladi. Masalan Milliy «Ingliz tili» — chet tili milliy sertifikati CEFR Multilevel: `steerTo: 'cefr'`.
   */
  hidden: boolean;
  /** Yashirin fan o'rniga taklif qilinadigan imtihon (bo'lsa). */
  steerTo: ExamCode | null;
}
export interface TestCard {
  id: string;
  subjectId: string;
  title: string;
  kind: 'diagnostic' | 'mock' | 'practice';
  minutes: number;
  questionCount: number;
  pro: boolean;
  /** Tekin foydalanuvchi uchun Pro kerak (pro test). */
  locked: boolean;
  best: string | null;
  lastAttemptId: string | null;
  inProgressAttemptId: string | null;
  /** Mashq bog'langan mavzu (mock / daraja testi — null). */
  topicId: string | null;
  topicTitle: string | null;
  /** Mashq darajasi: 1 oson, 2 o'rta, 3 qiyin (sarlavhadan yoki savollar o'rtacha qiyinligidan); boshqa turlar — null. */
  level: 1 | 2 | 3 | null;
}
/**
 * Test yechilayotganda savol — to'g'ri javob va izohsiz.
 * `options` turiga qarab:
 *  - single/multi: string[]; matching: { left: string[], right: string[] }; tfng/ynng/short: [];
 *  - speaking: SpeakingOptions ({ part, prepSec, speakSec, images?, table?, cue? }) + server qo'shadigan
 *    `imageUrls: string[]` (images media id lari → `/api/media/<id>`). Eski testlarda [] (taymersiz);
 *  - writing: WritingOptions ({ task: '1' | '1.1' | '1.2' | '2', minWords?, maxWords? }); eski testlarda { task: 1 | 2 }.
 */
export interface QuestionPublic {
  id: string;
  n: number;
  type: QuestionType;
  prompt: string;
  options: unknown;
  imageUrl: string | null;
  points: number;
}
export interface SectionPublic {
  id: string;
  title: string;
  minutes: number | null;
  /** Listening bo'limida (skill = listening yoki transcriptHidden) — har doim null: transkript o'quvchiga berilmaydi. */
  passage: { title: string; body: string } | null;
  audioUrl: string | null;
  /** Audio necha marta eshittiriladi (IELTS 1, CEFR 2). */
  audioPlays: number;
  /** Bosqich raqami (null — bo'lim o'zi alohida bosqich). */
  stage: number | null;
  skill: Skill | null;
  questions: QuestionPublic[];
}

/**
 * Ketma-ket test (format ≠ standard) bosqichi. Bosqich — bitta taymer ostidagi bo'limlar guruhi: bir xil `stage`
 * raqamli bo'limlar (masalan CEFR Listening 1–6-qismlar) yoki `stage = null` bo'lsa bitta bo'lim. SAT adaptiv
 * 2-modulida bosqich 1-modul yopilgach tanlangan variant bo'limlaridan iborat.
 */
export interface FlowStep {
  index: number;
  stage: number | null;
  title: string;
  skill: Skill | null;
  scoreKey: string | null;
  minutes: number;
  questionCount: number;
  /** Shu bosqichdan keyingi tanaffus (daqiqa). */
  breakAfter: number;
  state: 'done' | 'current' | 'locked';
}
export interface AttemptFlow {
  /** `break` — tanaffus: `sections` bo'sh, `breakUntil` gacha kutiladi (yoki POST /section/next bilan o'tkazib yuboriladi). */
  phase: 'section' | 'break';
  /** Joriy bosqich indeksi (`steps[step]`). */
  step: number;
  stepCount: number;
  /** Joriy bosqich muddati (ISO). Tanaffusda — tanaffusdan keyingi bosqich muddati. Taymer shunga qarab yuradi. */
  sectionDeadline: string;
  breakUntil: string | null;
  steps: FlowStep[];
}
export interface AttemptView {
  status: 'in_progress';
  id: string;
  testId: string;
  title: string;
  kind: 'diagnostic' | 'mock' | 'practice';
  examCode: ExamCode;
  format: TestFormat;
  /** Umumiy yuqori chegara. standard — test taymeri; boshqa formatlarda taymer `flow.sectionDeadline` bo'yicha. */
  deadlineAt: string;
  serverNow: string;
  /** standard — barcha bo'limlar; boshqa formatlar — faqat joriy bosqich bo'limlari (tanaffusda bo'sh). */
  sections: SectionPublic[];
  /** standard — null. */
  flow: AttemptFlow | null;
  answers: Record<string, unknown>;
}
/** POST /attempts/:id/section/next — joriy bosqichni yopish (ixtiyoriy: oxirgi javoblar bilan birga). */
export interface SectionNextReq {
  /** Yopilayotgan bosqich indeksi (`flow.step`). Berilsa va joriy bosqich boshqa bo'lsa — hech narsa o'zgarmaydi (idempotent). */
  step?: number;
  /** Joriy bosqich savollariga javoblar — yopishdan oldin saqlanadi. */
  answers?: Record<string, unknown>;
}
export interface AiReviewView {
  /** unavailable sababi (`reason`): free | off | no_key | daily | budget. */
  status: 'queued' | 'done' | 'failed' | 'unavailable';
  reason: string | null;
  band: number | null;
  criteria: Record<string, number> | null;
  summary: string | null;
  tips: string[];
  errors: { quote: string; fix: string }[];
  transcript: string | null;
  /**
   * Milliy sertifikat yozma ishi (savol bo'yicha): milliy_written — masala qismlari (namunaviy yechim va M/A sxemasi
   * bo'yicha), milliy_essay — insho, 12 mezon × 0–2. Boshqa imtihonlarda bu maydonlar yo'q.
   */
  rubric?: AiRubric | null;
  /** Qismlar / mezonlar (Milliy). */
  parts?: { key: string; label: string; score: number; max: number; feedback: string | null }[];
  /** Rubrika shkalasidagi ball va maksimum: insho 0–24, masala 0–q.points (Milliy). Yaxlit baholashda — xom ball. */
  raw?: number | null;
  max?: number | null;
  /** Testdagi ulushi: savol balli shkalasida (Milliy). `band` ham shu son. */
  points?: number | null;
  pointsMax?: number | null;
  /** Qo'llangan rasmiy qoida (insho): empty | cyrillic | only_intro | short | off_topic | copied. */
  rule?: string | null;
}
/**
 * Natijadagi savol. Qulf natijada (`ResultView.locked`) faqat `id`, `n`, `type`, `sectionId`, `answered` beriladi —
 * matn, javob, belgi (to'g'ri / noto'g'ri), to'g'ri javob va izoh yo'q.
 */
export interface ResultQuestion {
  id: string;
  sectionId: string;
  n: number;
  type: QuestionType;
  /** Javob berilganmi (bo'sh emas). Har doim beriladi. */
  answered: boolean;
  /** Qulf natijada yo'q. */
  prompt?: string;
  /** Qulf natijada yo'q. */
  options?: unknown;
  /** true / false — avtomatik tekshirildi; null — tekshirilmaydi (Writing/Speaking). Qulf natijada yo'q. */
  correct?: boolean | null;
  /** Qulf natijada yo'q. */
  given?: unknown;
  /** Faqat Pro. */
  right?: unknown;
  explanation?: string;
  /** Savol bo'yicha AI baho (eski IELTS Writing / Speaking, Milliy yozma ishlar). Yaxlit baholanganda null — `ResultView.skillReviews`. */
  ai?: AiReviewView | null;
}

export type AiRubric = 'ielts_speaking' | 'cefr_speaking' | 'cefr_writing' | 'milliy_written' | 'milliy_essay';
/**
 * Ko'nikma bo'yicha yaxlit AI baho (bitta imtihonchi kabi): IELTS Speaking (FC, LR, GRA, P — P transkriptdan taxminiy),
 * CEFR Speaking (bloklar 1.1 / 1.2 / 2 / 3 = 5 / 5 / 5 / 6), CEFR Writing (vazifalar 1.1 / 1.2 / 2 = 5 / 5 / 6).
 * `band` — IELTS bandi yoki CEFR 0–75 ball.
 */
export interface SkillReviewView extends AiReviewView {
  skill: 'writing' | 'speaking';
  rubric: AiRubric;
  /** Mezon / blok / vazifa ballari. */
  parts: { key: string; label: string; score: number; max: number; feedback: string | null }[];
  /** CEFR: xom ball va maksimum (Speaking 21, Writing 16), 0–75 ball va daraja. IELTS: null. */
  raw: number | null;
  max: number | null;
  scaled: number | null;
  level: CefrLevel | null;
}

/** Natijadagi bo'lim / ko'nikma balli. */
export interface ScoreSection {
  key: string;
  title: string;
  value: number | null;
  display: string;
  /** scored — hisoblangan; pending — AI baholamoqda; not_graded — baholanmadi (AI yo'q / javob yo'q). */
  status?: 'scored' | 'pending' | 'not_graded';
  /** Xom ball (SAT da berilmaydi — sinov savollari yashirin). */
  raw?: number | null;
  max?: number | null;
  /** CEFR ko'nikma darajasi. */
  level?: CefrLevel | null;
  /** SAT: 2-modul yo'li. */
  route?: ModuleVariant | null;
}
export interface ResultView {
  status: 'submitted';
  attemptId: string;
  testId: string;
  title: string;
  kind: 'diagnostic' | 'mock' | 'practice';
  examCode: ExamCode;
  submittedAt: string;
  format: TestFormat;
  score: {
    total: number | null;
    display: string;
    /** Taxminiy (SAT — rasmiy IRT emas, Milliy — Rasch emas, ko'nikma yetishmasa ham). */
    estimated: boolean;
    sections: ScoreSection[];
    /** CEFR: umumiy daraja va yozuvi («B1 dan past»). */
    level?: CefrLevel | null;
    levelLabel?: string | null;
    /** Izoh: «taxminiy» va h.k. */
    note?: string | null;
  };
  /** Qulf — null. */
  grade: string | null;
  target: number | null;
  /**
   * To'g'ri javoblar soni. Qulf natijada — javob berilgan savollar soni («N ta savolga javob berdingiz»), to'g'rilar
   * soni oshkor qilinmaydi.
   */
  correctCount: number;
  questionCount: number;
  /** Qulf — bo'sh. */
  topics: { topicId: string; title: string; correct: number; total: number }[];
  questions: ResultQuestion[];
  /** Yaxlit AI baholar (CEFR Writing/Speaking, ketma-ket IELTS Speaking). Qulf — bo'sh. */
  skillReviews: SkillReviewView[];
  /** Tekin: to'g'ri javob va izohlar yopiq (faqat to'g'ri / noto'g'ri belgisi). */
  proLocked: boolean;
  /**
   * true — natija butunlay yopiq (tekin foydalanuvchining daraja testi): `score` =
   * `{ total: null, display: '', estimated: false, sections: [] }`, `topics` = [], `grade` = null, savollarda faqat
   * `{ id, n, type, sectionId, answered }`. Pro bo'lgach shu urinish ochiladi. Pro yoki daraja testi bo'lmagan test — false.
   */
  locked: boolean;
  /** Qulf sababi: `placement_result` — daraja testi natijasi Pro. Qulf bo'lmasa null. */
  lockReason: 'placement_result' | null;
  /**
   * Qulf natijadagi bepul xulosa (sozlama `paywall.freeSummary`): taxminiy oraliq («Band 5.5–6.5», «1150–1250»,
   * «taxminan B2») va eng zaif mavzu. Aniq ball, bo'limlar, tahlil va reja — Pro. Qulf bo'lmasa yoki o'chiq — null.
   */
  teaser?: { range: string | null; weakTopic: string | null } | null;
  /** AI tahlil (keshdagisi, Pro). Hali yaratilmagan, tekin yoki qulf — null / yo'q. Yaratish: POST /attempts/:id/analysis. */
  analysis?: AttemptAnalysis | null;
}
/**
 * Yakunlangan urinishning AI tahlili (Ustoz Nur, Pro): umumiy xulosa, kuchli tomonlar, zaif joylar (mavzu, sabab,
 * nima qilish kerak) va keyingi qadamlar. O'zbekcha, «siz» shaklida; bir marta yaratilib urinishda saqlanadi.
 */
export interface AttemptAnalysis {
  summary: string;
  strengths: string[];
  weaknesses: { topic: string; why: string; action: string }[];
  nextSteps: string[];
  generatedAt: string;
}
export type AttemptRes = AttemptView | ResultView;
/** GET /attempts/recent — so'nggi yakunlangan testlar (AI bo'limidagi «Test tahlili» qatori). */
export interface RecentAttempt {
  id: string;
  title: string;
  kind: 'diagnostic' | 'mock' | 'practice';
  submittedAt: string;
  /** AI tahlil tayyor (keshda bor). */
  analysis: boolean;
}
export interface StatsRes {
  /** Daraja testi va mock ballari. Tekin — bo'sh ro'yxat (natijalar Pro). */
  scores: { date: string; value: number; display: string; kind: string }[];
  /** Tekin — null (Pro). */
  topics: { title: string; accuracy: number; total: number }[] | null;
  streak: number;
  testsDone: number;
  /** Shu ISO haftada ishlatilmagan «muzlatish» (bir kun o'tkazib yuborilsa ketma-ketlik uzilmaydi): 0 yoki 1. */
  freezesLeft: number;
  /** So'nggi 28 kun: faol kunlar (test yoki takrorlash) va muzlatish bilan qoplangan kunlar. */
  activeDays: string[];
  frozenDays: string[];
}

// ───────────────────────────── Xatolar daftari (oraliqli takrorlash) ─────────────────────────────
// Xato qilingan savollar yakunlashda daftarga tushadi; 1, 3, 7, 14, 30 kundan keyin qayta so'raladi (qutilar 0..5).

export interface ReviewSummary {
  /** Bugun takrorlanishi kerak. */
  due: number;
  total: number;
  /** 5-qutiga yetgan (o'zlashtirilgan). */
  mastered: number;
  byExam: { examCode: ExamCode; due: number }[];
}
export interface ReviewItem {
  cardId: string;
  examCode: ExamCode;
  subjectTitle: string;
  topicTitle: string | null;
  box: number;
  lapses: number;
  question: QuestionPublic;
  passage: { title: string; body: string } | null;
  audioUrl: string | null;
}
/** GET /review/next?exam=&limit= */
export interface ReviewNextRes {
  items: ReviewItem[];
  due: number;
}
/** POST /review/:cardId/answer */
export interface ReviewAnswerReq {
  answer: unknown;
}
export interface ReviewAnswerRes {
  correct: boolean;
  /** To'g'ri javob va izoh — faqat Pro; tekin — null va proLocked: true. */
  right: unknown | null;
  explanation: string | null;
  proLocked: boolean;
  box: number;
  nextDue: string | null;
  mastered: boolean;
}

// ───────────────────────────── Smart mashq (moslashuvchan qisqa sessiya, faqat Pro) ─────────────────────────────
// Savollar bazadan (va AI yozgan qo'shimcha savollardan) o'quvchi darajasiga qarab bittalab tanlanadi; javob darhol
// tekshiriladi, qiyinlik har javobdan keyin o'zgaradi. Natija mavzular o'zlashtirishiga va rejaga yoziladi.

export interface DrillQuestion {
  question: QuestionPublic;
  topicId: string | null;
  topicTitle: string | null;
  difficulty: 1 | 2 | 3;
  /** new — yangi savol; review — xatolar daftaridan (muddati kelgan); retry — shu sessiyadagi xato, qayta. */
  kind: 'new' | 'review' | 'retry';
  /** AI yozgan savol (bazadagi testlardan emas). */
  ai: boolean;
  passage: { title: string; body: string } | null;
  audioUrl: string | null;
}
export interface DrillTopicResult {
  topicId: string;
  title: string;
  correct: number;
  total: number;
  /** O'zlashtirish foizi: sessiyadan oldin va keyin (baho yo'q bo'lsa — null). */
  before: number | null;
  after: number | null;
}
export interface DrillResult {
  correct: number;
  total: number;
  xp: number;
  minutes: number;
  /** Daraja (1..3): boshida va oxirida. */
  levelFrom: number;
  levelTo: number;
  topics: DrillTopicResult[];
  /** Xatolar daftariga tushgan savollar soni. */
  mistakes: number;
  /** Rejadagi vazifa bajarildi deb belgilandi. */
  planDone: boolean;
  /** Bugungi XP (shu sessiya bilan) va kunlik maqsad. */
  xpToday: number;
  xpGoal: number;
}
export interface DrillView {
  id: string;
  goalId: string;
  examCode: ExamCode;
  status: 'active' | 'done';
  /** Sarlavha: mavzu nomi yoki «Zaif joylar». */
  title: string;
  /** Rejalashtirilgan savollar soni (qayta urinishlar bilan biroz oshishi mumkin). */
  size: number;
  answered: number;
  correct: number;
  /** Ketma-ket to'g'ri javoblar. */
  run: number;
  level: number;
  xp: number;
  current: DrillQuestion | null;
  result: DrillResult | null;
}
/** POST /drills — `planItemId` (rejadagi mashq) yoki `topicId` (bitta mavzu); ikkalasi ham yo'q — zaif joylar aralashmasi. */
export interface DrillStartReq {
  /** Rejadagi vazifa (planItemId) berilsa — ixtiyoriy. */
  goalId?: string;
  planItemId?: string;
  topicId?: string;
}
/** POST /drills/:id/answer */
export interface DrillAnswerReq {
  questionId: string;
  answer: unknown;
  /** Savolga ketgan vaqt (ms) — ixtiyoriy. */
  ms?: number;
}
export interface DrillAnswerRes {
  correct: boolean;
  right: unknown;
  explanation: string;
  /** Shu javob uchun XP. */
  xp: number;
  level: number;
  /** Qiyinlik pog'onasi o'zgardimi: 1 — qiyinlashdi, -1 — osonlashdi. */
  levelMove: -1 | 0 | 1;
  run: number;
  answered: number;
  size: number;
  next: DrillQuestion | null;
  /** Oxirgi savol bo'lsa — yakun. */
  result: DrillResult | null;
}
/** GET /drills/home?goalId= — bosh sahifadagi «Smart mashq» kartasi. */
export interface DrillHomeRes {
  /** Keyingi sessiya nimaga qaratiladi (eng zaif mavzular). */
  focus: { topicId: string; title: string; pct: number | null }[];
  size: number;
  minutes: number;
  /** Tugallanmagan sessiya (davom ettirish). */
  activeId: string | null;
  xpToday: number;
  xpGoal: number;
  xpTotal: number;
  /** Bugun yechilgan savollar va aniqlik (smart mashqlarda). */
  today: { answered: number; correct: number };
  /** Savol bazasi yetarli (aks holda karta ko'rsatilmaydi). */
  available: boolean;
}

// ───────────────────────────── AI ustoz («Nega xato qildim?», faqat Pro) ─────────────────────────────

/**
 * POST /tutor (oqimsiz, eski mijozlar) va POST /tutor/stream (SSE). Javob manbai — bittasi shart:
 *  attemptId — yakunlangan urinish (javob serverdan); drillId — smart mashq (javob sessiyadagi shu savolning oxirgi
 *  javobidan); cardId — xatolar daftari kartasi (javob `answer` da keladi, daftarda saqlanmaydi).
 */
export interface TutorReq {
  questionId: string;
  attemptId?: string;
  cardId?: string;
  /** Smart mashq sessiyasi (Drill.id): o'quvchining javobi serverda sessiyadan olinadi. */
  drillId?: string;
  /** Faqat cardId bilan. */
  answer?: unknown;
}
export interface TutorRes {
  /** Markdown + KaTeX (rich). */
  explanation: string;
  /** O'xshash savol — faqat oqimsiz yo'l yozgan (eski) javoblarda; oqimli yo'lda doim null (mashqni smart mashq beradi). */
  similar: { prompt: string; options: string[]; correct: string; explanation: string } | null;
  cached: boolean;
}
/**
 * POST /tutor/stream hodisalari (SSE, `data: <json>`). Tekshiruv xatolari (400/402/404/429/503) — oqimdan oldin, oddiy JSON.
 *  delta — tushuntirish matnining navbatdagi bo'lagi (Markdown + KaTeX, yarim yozilgan bo'lishi mumkin);
 *  done — to'liq matn (keshdan bo'lsa delta'siz, darhol; `cached: true`); error — oqim o'rtasidagi xato (kesh yozilmaydi).
 */
export type TutorExplainEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; explanation: string; similar: TutorRes['similar']; cached: boolean }
  | { type: 'error'; code: string; message: string };

// ───────────────────────────── Ustoz Nur chati ─────────────────────────────

/** Chatdagi savol kartasi. `result` — javob berilgandan keyin (to'g'ri javob va izoh bilan). */
export interface TutorQuizCard {
  question: QuestionPublic;
  examCode: ExamCode;
  subject: string;
  topic: string | null;
  /** Savol matnga (Reading) tegishli bo'lsa — matn. */
  passage: { title: string; body: string } | null;
  result: { given: unknown; correct: boolean; right: unknown; explanation: string } | null;
}
/** To'liq test kartasi («Boshlash» — mavjud test oynasi). */
export interface TutorTestCard {
  testId: string;
  title: string;
  questions: number;
  minutes: number;
}
export interface TutorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  kind: 'text' | 'quiz' | 'test' | 'answer';
  /** Markdown + KaTeX (rich) — text va answer uchun. */
  text: string;
  at: string;
  quiz?: TutorQuizCard;
  test?: TutorTestCard;
}
/** Ustoz Nur uslubi: do'stona, qattiqqo'l, murabbiy. Javob matni va ovozi shunga moslashadi. */
export type TutorPersona = 'friend' | 'strict' | 'coach';
export interface TutorChatState {
  messages: TutorChatMessage[];
  left: number;
  available: boolean;
  /** Ovozli rejim hozir ishlay oladimi: AI yoqilgan, OpenAI kaliti bor, ustoz mavjud, budjet ichida. */
  voice: { stt: boolean; tts: boolean };
  /** Foydalanuvchi tanlagan uslub (standart — 'friend'). */
  persona: TutorPersona;
}
/** POST /tutor/chat/stream — matn yoki kartadagi javob. */
export interface TutorStreamReq {
  exam?: ExamCode;
  text?: string;
  answer?: { quizId: string; value: unknown };
  /** Xabar ovoz bilan yuborilgan — javob qisqa, og'zaki uslubda (jadval, uzun ro'yxatlarsiz). */
  voice?: boolean;
}
/** PUT /tutor/persona — so'rov va javob. */
export interface TutorPersonaReq {
  persona: TutorPersona;
}
/** POST /tutor/voice/stt — so'rov tanasi audio (audio/webm|ogg|mp4|mpeg, ≤ 3 MB). Bo'sh matn — 422. */
export interface TutorSttRes {
  text: string;
}
/** POST /tutor/voice/tts — javob tanasi audio/mpeg. */
export interface TutorTtsReq {
  /** 1..1500 belgi; markdown/LaTeX belgilari serverda tozalanadi. */
  text: string;
}
/**
 * Oqim hodisalari (SSE, `data: <json>`):
 *  user — saqlangan o'quvchi xabari; card — yangilangan savol kartasi (javob tekshirildi);
 *  delta — javob matnining navbatdagi bo'lagi; item — tayyor karta (savol/test), joriy matn pufagi yopiladi;
 *  done — saqlangan assistant xabarlari va bugun qolgan xabarlar; error — xato (oldin saqlanganlar qoladi).
 */
export type TutorStreamEvent =
  | { type: 'user'; message: TutorChatMessage }
  | { type: 'card'; message: TutorChatMessage }
  | { type: 'delta'; text: string }
  | { type: 'item'; message: TutorChatMessage }
  | { type: 'done'; messages: TutorChatMessage[]; left: number }
  | { type: 'error'; code: string; message: string };

// ───────────────────────────── Taklif (referral) ─────────────────────────────

/** GET /referral */
export interface ReferralRes {
  link: string;
  code: string;
  invited: number;
  rewarded: number;
  rewardDays: number;
  enabled: boolean;
}

// ───────────────────────────── Savol shikoyati ─────────────────────────────

export type ReportReason = 'wrong_answer' | 'typo' | 'unclear' | 'other';
/** POST /questions/:id/report — bir foydalanuvchi bir savolga bir marta (qayta yuborsa yangilanadi). */
export interface ReportReq {
  reason: ReportReason;
  text?: string;
}

// ───────────────────────────── Lug'at kartochkalari ─────────────────────────────

export interface VocabDeckView {
  id: string;
  examCode: ExamCode;
  slug: string;
  title: string;
  level: string;
  total: number;
  learned: number;
  due: number;
  /** Boshlangan, lekin hali o'rganilmagan (0–2-qutilar). */
  learning: number;
}
export interface VocabCard {
  wordId: string;
  word: string;
  pos: string;
  ipa: string;
  meaningUz: string;
  meaningEn: string;
  example: string;
  box: number;
  isNew: boolean;
}
/** GET /vocab/decks → VocabDeckView[]; GET /vocab/decks/:id/next?limit= */
export interface VocabNextRes {
  deck: VocabDeckView;
  cards: VocabCard[];
}
/** POST /vocab/words/:wordId/grade */
export interface VocabGradeReq {
  knew: boolean;
}
export interface VocabGradeRes {
  box: number;
  nextDue: string;
}

/**
 * Lug'at mashqlari. `mixed` — qolgan turlar aralashmasi (server har bir so'z uchun tur tanlaydi).
 * match — juftlash, en_uz — tarjimasini top, uz_en — teskari, spell — yozib ko'r, gap — gapni to'ldir.
 */
export type VocabPracticeMode = 'match' | 'en_uz' | 'uz_en' | 'spell' | 'gap' | 'mixed';
export type VocabPracticeKind = Exclude<VocabPracticeMode, 'mixed'>;
/** «Mening so'zlarim» filtri: learned — 3-qutidan yuqori, learning — undan past, difficult — ko'p xato qilinganlar. */
export type VocabWordFilter = 'all' | 'learned' | 'learning' | 'difficult';

export interface VocabPracticeOption {
  /** Tasodifiy kalit — to'g'ri javob kalit yoki tartibdan bilinmaydi. */
  key: string;
  text: string;
}
export interface VocabPracticeItem {
  /** Shifrlangan bir martalik belgi: javob tekshiruvi va Leitner yangilanishi shu orqali. */
  token: string;
  kind: VocabPracticeKind;
  /** en_uz, match — inglizcha so'z; uz_en, spell — o'zbekcha ma'no; gap — bo'sh joyli gap. */
  prompt: string;
  pos: string;
  /** Talaffuz (javobni oshkor qilmaydigan turlarda; aks holda ''). */
  ipa: string;
  /** spell — misol gap, so'z o'rnida «_____» ('' — misol yo'q). */
  context: string;
  /** Tanlov variantlari (spell — bo'sh). match — guruhdagi barcha ma'nolar (bir xil ro'yxat). */
  options: VocabPracticeOption[];
  /** match — bir ekranda juftlanadigan guruh raqami. */
  group?: number;
  /** spell — harflar o'rni: harf «•», bo'sh joy/defis/apostrof o'zi ("•••• ••"). */
  shape?: string;
  /** spell — ovoz chiqarib o'qish va «Harf ochish» uchun (kodlangan: base64(teskari satr)). */
  say?: string;
}
/** GET /vocab/practice?deck=<id>|all&mode=&limit=&filter=&q=&ids= */
export interface VocabPracticeRes {
  /** deck=all — null. */
  deck: VocabDeckView | null;
  mode: VocabPracticeMode;
  items: VocabPracticeItem[];
}
/** POST /vocab/practice/answer — answer: variant kaliti yoki (spell) yozilgan so'z. hints — ochilgan harflar soni. */
export interface VocabPracticeAnswerReq {
  token: string;
  answer: string;
  hints?: number;
}
export interface VocabPracticeAnswerRes {
  correct: boolean;
  /** To'g'ri javob: variant kaliti yoki (spell) so'zning o'zi. */
  right: string;
  box: number;
  nextDue: string;
  /** false — belgi avval ishlatilgan: javob tekshirildi, lekin jadval o'zgarmadi. */
  graded: boolean;
  /** spell — bitta harf farqi (xato, lekin yengilroq: bir quti pastga). */
  near?: boolean;
  word: VocabCard;
}
/** GET /vocab/my?filter=&q=&page= — foydalanuvchi ko'rgan barcha so'zlar. */
export interface VocabMyWord extends VocabCard {
  deckId: string;
  deckTitle: string;
  examCode: ExamCode;
  seen: number;
  knew: number;
  misses: number;
  dueOn: string;
}
export interface VocabMyRes {
  items: VocabMyWord[];
  total: number;
  page: number;
  pageSize: number;
  /** Qidiruv (q) hisobga olingan holda har bir filtr bo'yicha soni. */
  counts: Record<VocabWordFilter, number>;
}
/** GET /vocab/summary — kunlik maqsad halqasi va ketma-ketlik. */
export interface VocabSummary {
  /** Kunlik maqsad (so'z). */
  goal: number;
  /** Bugun mashq qilingan turli so'zlar. */
  today: number;
  /** Lug'at bilan ketma-ket faol kunlar. */
  streak: number;
  seen: number;
  learned: number;
  learning: number;
  difficult: number;
  due: number;
}

/** POST /api/client-error (kirishsiz, cheklangan) — ilovadagi JS xatolari jurnalga. */
export interface ClientErrorReq {
  message: string;
  stack?: string;
  url?: string;
}

// ───────────────────────────── Bog'lanish (murojaatlar) ─────────────────────────────

/** Murojaat mavzusi. */
export type SupportTopic = 'general' | 'payment' | 'bug' | 'content' | 'suggestion';
/**
 * Murojaat holati: `open` — foydalanuvchi yozgan, javob kutilmoqda; `answered` — admin javob bergan;
 * `closed` — yopilgan (foydalanuvchi yoki admin). Yopilgandan keyin yozilsa — yangi murojaat ochiladi.
 */
export type SupportStatus = 'open' | 'answered' | 'closed';
export interface SupportMessageView {
  author: 'user' | 'admin';
  text: string;
  /** ISO vaqt. */
  at: string;
}
/** GET /support → SupportThread[] — foydalanuvchining so'nggi 10 murojaati (eng yangisi birinchi, xabarlar eskisidan yangisiga). */
export interface SupportThread {
  id: string;
  status: SupportStatus;
  topic: SupportTopic;
  /** ISO vaqt. */
  lastMessageAt: string;
  messages: SupportMessageView[];
}
/**
 * POST /support → SupportWriteRes. Ochiq yoki javob berilgan murojaatga qo'shiladi, bo'lmasa yangisi ochiladi
 * (`topic` faqat yangi murojaatda hisobga olinadi); holat yana `open`. Matn 1–2000 belgi; cheklangan (429).
 * POST /support/:id/close → { ok: true } — «Hal bo'ldi» (boshqaning murojaati — 404).
 * Admin javobi bot orqali keladi; tugmasi ilovani `startapp=support` bilan ochadi.
 */
export interface SupportWriteReq {
  text: string;
  topic?: SupportTopic;
}
export interface SupportWriteRes {
  ticketId: string;
}

// ───────────────────────────── Hamkor o'quv markazlari ─────────────────────────────

/** O'quvchining markazdagi a'zolik holati: `pending` — markaz admini tasdig'ini kutmoqda. */
export type CenterMemberStatus = 'pending' | 'approved' | 'rejected' | 'removed';
/** GET /centers?q= → CenterView[] — faol hamkor markazlar (nom yoki shahar bo'yicha qidiruv, ko'pi bilan 50). */
export interface CenterView {
  id: string;
  name: string;
  city: string;
}
/**
 * GET /center/me → CenterMeRes. POST /center/join va POST /center/leave ham shuni qaytaradi.
 * Markaz bildirishnomalari (tasdiq, rad, Pro) bot orqali keladi; tugmasi ilovani `startapp=center` bilan ochadi.
 */
export interface CenterMeRes {
  /** Bitta o'quvchi — bitta markaz. Chiqib ketgan (leave) bo'lsa — null; markaz chiqargan bo'lsa — status `removed`. */
  membership: { centerId: string; centerName: string; status: CenterMemberStatus; fullName: string; groupName: string } | null;
  /** Markaz bergan hozir amaldagi Pro (har biri 30 kun), yo'q bo'lsa null. */
  proGrant: { endsAt: string } | null;
}
/**
 * POST /center/join → CenterMeRes. Yangi `pending` a'zolik yaratadi yoki avvalgisini (kutilayotgan, rad etilgan,
 * chiqarilgan) almashtiradi. Boshqa markazda tasdiqlangan bo'lsa — 409 `already_member` (avval POST /center/leave).
 * O'sha markazda allaqachon tasdiqlangan bo'lsa — o'zgarishsiz qaytadi. Faol bo'lmagan markaz — 404. Cheklangan (429).
 */
export interface CenterJoinReq {
  centerId: string;
  /** Markaz tanishi uchun ism-familiya (2–100 belgi). */
  fullName: string;
  /** Guruh nomi yoki o'qituvchi (0–60 belgi). */
  groupName: string;
}

// ───────────────────────────── AI Speaking (AI imtihonchi, faqat Pro) ─────────────────────────────
// PrepPoint'ning o'z AI imtihonchisi: savolni ovoz bilan beradi (TTS), nomzod ovoz bilan javob beradi (STT), oxirida
// rasmiy rubrika bo'yicha baho va o'zbekcha hisobot. Yo'llar: /api/speaking/* (apps/server/src/api/routes/speaking.ts).
// Xatolar: 402 pro_required · 503 ai_unavailable (details.reason: off | no_key | budget | session_cap)
// · 429 daily_limit · 409 active_session (details.id) / stale_turn / busy / not_active · 502 ai_failed / stt_failed.

export type SpeakingExam = 'ielts' | 'cefr';
/** active — javob kutilmoqda · grading — baholanmoqda · done — baho tayyor · failed — baholash xatosi · abandoned — tashlab ketilgan. */
export type SpeakingStatus = 'active' | 'grading' | 'done' | 'failed' | 'abandoned';

/** Rasm kartasi. Hozircha PrepPoint rasm yaratmaydi: matnli tavsif («Rasm tavsifi»); admin rasm yuklasa `url`. */
export interface SpeakingImage {
  title: string;
  /** Ingliz tilida, 2–4 gapli jonli tavsif. */
  description: string;
  url: string | null;
}
/** CEFR 8-savol: fikr va FOR / AGAINST jadvali (3 tadan). */
export interface SpeakingTable {
  statement: string;
  for: string[];
  against: string[];
}
/** IELTS 2-qism kartasi: «Describe …» + «You should say:» bandlari (oxirgisi «and explain …»). */
export interface SpeakingCue {
  topic: string;
  bullets: string[];
}

/** Imtihonchining navbatdagi savoli (javob kutilmoqda). */
export interface SpeakingTurnView {
  id: string;
  /** IELTS: '1' | '2' | '3'; CEFR: '1.1' | '1.2' | '2' | '3'. */
  part: string;
  /** Nomzodning nechanchi javobi (1 dan). CEFR'da — savol raqami 1–8. */
  n: number;
  /** Imtihonchi aytgan matn (ovozi `audioUrl`). */
  text: string;
  /** Imtihonchi ovozi (`/api/media/:id`, mp3). TTS ishlamasa null — klient matnni ko'rsatadi. */
  audioUrl: string | null;
  /** Tayyorlanish (soniya): IELTS 2-qism va CEFR 7–8-savol — 60, qolganlari 0. */
  prepSec: number;
  /** Gapirish uchun ajratilgan vaqt (soniya) — tugasa yozish avtomatik to'xtaydi. */
  speakSec: number;
  /** CEFR 4–7-savol rasmlari. */
  images?: SpeakingImage[];
  /** CEFR 7-savol: rasm bilan birga ko'rsatiladigan 3 ta savol. */
  questions?: string[];
  /** CEFR 8-savol jadvali. */
  table?: SpeakingTable;
  /** IELTS 2-qism kartasi. */
  cue?: SpeakingCue;
  /** Qaydlar maydoni ko'rsatilsinmi (IELTS 2-qism tayyorlanishi). */
  notes?: boolean;
  done: false;
}
/** Imtihon tugadi: imtihonchining yakunlovchi so'zi; baholash fonda (sessiya `grading`). */
export interface SpeakingDoneTurn {
  id: string;
  part: string;
  text: string;
  audioUrl: string | null;
  done: true;
}

/** Transkript qatori: savol, nomzod javobi (STT) va javobdagi tuzatishlar (natija tayyor bo'lsa). */
export interface SpeakingTranscriptItem {
  part: string;
  n: number;
  question: string;
  answer: string;
  seconds: number;
  speakSec: number;
  /** `answer` ichida uchraydigan xatolar (`quote` — javobdagi aynan bo'lak) va tuzatilgan varianti. */
  marks: { quote: string; fix: string }[];
}

export interface SpeakingCriterion {
  /** IELTS: fluency | lexical | grammar | pronunciationEstimate; CEFR: p11 | p12 | p2 | p3. */
  key: string;
  label: string;
  score: number;
  max: number;
  feedback: string | null;
}
/** Ustuvor yaxshilash: nomzodning o'z gaplaridan misol va tuzatilgan varianti. */
export interface SpeakingImprovement {
  title: string;
  why: string;
  examples: { quote: string; fix: string }[];
}
export interface SpeakingResult {
  exam: SpeakingExam;
  /** IELTS: umumiy band 0–9 (0.5 qadam); CEFR: 0–75. */
  score: number;
  /** «6.5» yoki «52 / 75». */
  display: string;
  /** CEFR darajasi (IELTS'da null). */
  level: CefrLevel | null;
  /** CEFR xom ball (0–21) va maksimum; IELTS'da null. */
  raw: number | null;
  max: number | null;
  criteria: SpeakingCriterion[];
  /** Imtihonchi xulosasi (o'zbekcha). */
  summary: string;
  strengths: string[];
  /** Aynan 3 ta ustuvor yaxshilash. */
  improvements: SpeakingImprovement[];
  /** Ballni oshiradigan so'z va iboralar. */
  vocabulary: { phrase: string; meaning: string; example: string }[];
  /** Talaffuz bo'yicha izohlar — transkriptdan taxminiy. */
  pronunciation: string[];
  pronunciationEstimated: true;
  tips: string[];
  gradedAt: string;
}

export interface SpeakingPartInfo {
  part: string;
  label: string;
}
export interface SpeakingSessionView {
  id: string;
  exam: SpeakingExam;
  status: SpeakingStatus;
  /** Nomzod tanlagan mavzu (bo'lsa). */
  topic: string | null;
  createdAt: string;
  updatedAt: string;
  /** Qismlar (yuqoridagi progress uchun). */
  parts: SpeakingPartInfo[];
  /** Javob berilgan savollar va jami (IELTS'da taxminiy). */
  progress: { answered: number; total: number };
  /** Javob kutilayotgan savol (faqat `active`). */
  current: SpeakingTurnView | null;
  /** Yakunlovchi so'z (`grading` / `done` / `failed`). */
  closing: SpeakingDoneTurn | null;
  transcript: SpeakingTranscriptItem[];
  result: SpeakingResult | null;
}

/** POST /speaking/sessions — `topic` ixtiyoriy mavzu istagi (≤ 60 belgi). */
export interface SpeakingStartReq {
  exam: SpeakingExam;
  topic?: string;
}
export interface SpeakingStartRes {
  session: SpeakingSessionView;
  turn: SpeakingTurnView;
}
/** POST /speaking/sessions/:id/answer — yozilgan javob (base64, ≤ 3 MB). Takror yuborilsa (tarmoq xatosi) — joriy holat qaytadi. */
export interface SpeakingAnswerReq {
  turnId: string;
  mime: string;
  data: string;
  seconds: number;
}
export interface SpeakingAnswerRes {
  session: SpeakingSessionView;
  turn: SpeakingTurnView | SpeakingDoneTurn;
}
export interface SpeakingHistoryItem {
  id: string;
  exam: SpeakingExam;
  status: SpeakingStatus;
  createdAt: string;
  /** Natija bo'lsa: «6.5» / «52 / 75». */
  display: string | null;
  level: CefrLevel | null;
}
/** GET /speaking/sessions — tarix (oxirgi 30 ta) va bugungi limit. */
export interface SpeakingHistoryRes {
  items: SpeakingHistoryItem[];
  perDay: number;
  usedToday: number;
  /** Davom etayotgan sessiya (bo'lsa). */
  activeId: string | null;
}

// ───────────────────────────── Yangi tuzilma: Reja yo'li, kun, ko'nikmalar ─────────────────────────────

export type PathDayState = 'done' | 'partial' | 'missed' | 'today' | 'todo' | 'mock' | 'locked';
export interface PathDay {
  date: string;
  state: PathDayState;
  /** Bajarilgan daqiqa / kun daqiqasi, 0..100. */
  pct: number;
  minutes: number;
  sections: Section[];
}
export interface PathRes {
  examCode: ExamCode;
  /** Bosqichlar: Asos, Kuchaytirish, Qiyin bosqich, Imtihon. */
  stages: { name: string; from: string; to: string }[];
  stage: string;
  /** Butun reja: o'tgan kun / jami kun, 0..100. */
  progressPct: number;
  /** Rejaning nechanchi kuni (1 dan) va jami kun. */
  dayNo: number;
  totalDays: number;
  /** O'tgan 7 kun + kelgusi 14 kun (o'qish kunlari). */
  days: PathDay[];
  /** Keyingi bosqich: eng yaqin mock yoki bosqich boshlanishi. */
  next: { kind: 'mock' | 'stage'; date: string; label: string } | null;
}
export interface DayPart {
  section: Section;
  pct: number;
  minutes: number;
  items: PlanItemView[];
}
export interface DayRes {
  date: string;
  dayNo: number;
  pct: number;
  parts: DayPart[];
  coach: string | null;
}
export interface SkillNode {
  topicId: string;
  title: string;
  pct: number | null;
  state: 'mastered' | 'today' | 'ahead';
}
export interface SkillsRes {
  /** IELTS/CEFR: listening, reading, writing, speaking, vocab; SAT: math, rw, vocab. */
  skills: { key: string; name: string; pct: number | null; nodes: SkillNode[] }[];
  changes: ProgressRes['changes'];
  week: ProgressRes['week'];
}
