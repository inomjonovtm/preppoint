/**
 * REST API shartnomasi. Barcha yo'llar `/api` prefiksi bilan.
 * Autentifikatsiya: `Authorization: Bearer <JWT>` (POST /api/auth/telegram javobidan).
 * Xato javobi: HTTP 4xx/5xx + `ApiError`.
 * To'lov va obuna turlari Davra'dan o'zgarishsiz (docs/PAYMENT_PORT.md).
 */

import type { Lang, Tier, PaidTier } from './constants';
import type { CefrLevel, ExamCode, ModuleVariant, QuestionType, Skill, TestFormat } from './exam';
import type { PlanItemKind } from './planner';

export interface ApiError {
  error: string; // 'unauthorized' | 'banned' | 'pro_required' | 'mock_limit' | 'rate_limited' | 'not_found' | 'bad_request' | 'conflict' | 'finished'
  message?: string;
  details?: unknown;
}

// ───────────────────────────── Auth / Me ─────────────────────────────

export type SubscriptionStatus = 'none' | 'active' | 'cancelled_active' | 'expired' | 'refunded';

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
  lastScore: number | null;
  lastScoreDisplay: string | null;
  /** Imtihon kuniga bashorat (ball tarixi trendi; kamida 2 natija bo'lsa), aks holda null. */
  predicted: number | null;
  predictedDisplay: string | null;
  minutesPerDay: number;
  studyDays: number[];
  reminderAt: string;
  createdAt: string;
}

export interface Me {
  id: string;
  telegramId: string;
  firstName: string | null;
  fullName: string | null;
  phone: string | null;
  isPro: boolean;
  proUntil: string | null;
  subscription: SubscriptionInfo;
  onboarded: boolean;
  settings: UserSettings;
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
  free: { mocksPerMonth: number; planDays: number };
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
export interface PremiumPlansRes {
  plans: PremiumPlan[];
  subscription: SubscriptionInfo;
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
export interface CheckoutReq {
  tier: PaidTier;
  plan: PlanId;
  provider: LocalPayProvider;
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
}
export interface PlanRes {
  goal: GoalSummary;
  items: PlanItemView[];
  /** Shu sanadan boshlab qulf (tekin); Pro — null. */
  lockedFrom: string | null;
}
export interface TodayGoal {
  goal: GoalSummary;
  items: PlanItemView[];
  /** Keyingi mock sanasi (bo'lsa). */
  nextMock: string | null;
}
export interface TodayRes {
  date: string;
  goals: TodayGoal[];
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
}
export interface ResultQuestion {
  id: string;
  sectionId: string;
  n: number;
  type: QuestionType;
  prompt: string;
  options: unknown;
  /** null — avtomatik tekshirilmaydi (Writing/Speaking). */
  correct: boolean | null;
  given: unknown;
  /** Faqat Pro. */
  right?: unknown;
  explanation?: string;
  /** Savol bo'yicha AI baho (eski IELTS Writing / Speaking). Yaxlit baholanganda null — `ResultView.skillReviews`. */
  ai?: AiReviewView | null;
}

export type AiRubric = 'ielts_speaking' | 'cefr_speaking' | 'cefr_writing';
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
  grade: string | null;
  target: number | null;
  correctCount: number;
  questionCount: number;
  topics: { topicId: string; title: string; correct: number; total: number }[];
  questions: ResultQuestion[];
  /** Yaxlit AI baholar (CEFR Writing/Speaking, ketma-ket IELTS Speaking). */
  skillReviews: SkillReviewView[];
  /** Tekin: to'g'ri javob va izohlar yopiq. */
  proLocked: boolean;
}
export type AttemptRes = AttemptView | ResultView;
export interface StatsRes {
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

// ───────────────────────────── AI ustoz («Nega xato qildim?», faqat Pro) ─────────────────────────────

/** POST /tutor — attemptId (yakunlangan urinish) yoki cardId (daftar) orqali; foydalanuvchining javobi serverdan olinadi. */
export interface TutorReq {
  questionId: string;
  attemptId?: string;
  cardId?: string;
  answer?: unknown;
}
export interface TutorRes {
  /** Markdown + KaTeX (rich). */
  explanation: string;
  similar: { prompt: string; options: string[]; correct: string; explanation: string } | null;
  cached: boolean;
}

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

/** POST /api/client-error (kirishsiz, cheklangan) — ilovadagi JS xatolari jurnalga. */
export interface ClientErrorReq {
  message: string;
  stack?: string;
  url?: string;
}
