/**
 * Admin panel API shartnomasi. Barcha yo'llar `/api/admin` prefiksi bilan.
 * Kirish: email + parol (TOTP 2FA ixtiyoriy — serverda ADMIN_2FA=true). Ochiq ro'yxatdan o'tish yo'q.
 * Har bir yozuvchi admin harakati audit_log ga yoziladi.
 */

export type AdminRole = 'owner' | 'content' | 'support' | 'center';

export type AdminPermission =
  | 'users.read'
  | 'users.ban'
  | 'users.premium'
  | 'payments.refund'
  | 'analytics.read'
  /** Imtihonlar, testlar, savollar, import, imtihon sanalari. */
  | 'content.write'
  | 'admins.manage'
  | 'settings.manage'
  | 'audit.read'
  /** Bot matnlari va xabar tarqatish. */
  | 'bot.manage'
  /** Murojaatlar («Bog'lanish») — javob berish. */
  | 'support.reply'
  /** O'quv markazlarini qo'shish/tahrirlash (bosh admin). */
  | 'centers.manage'
  /** O'z markazi: o'quvchilarni tasdiqlash, 30 kunlik Pro berish, natijalarini ko'rish (role = center). */
  | 'center.own';

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  owner: ['users.read', 'users.ban', 'users.premium', 'payments.refund', 'analytics.read', 'content.write', 'admins.manage', 'settings.manage', 'audit.read', 'bot.manage', 'support.reply', 'centers.manage'],
  content: ['content.write', 'analytics.read'],
  support: ['users.read', 'support.reply'],
  center: ['center.own'],
};

export interface AdminMe {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: AdminPermission[];
  /** role = center: markaz id va nomi */
  centerId?: string | null;
  centerName?: string | null;
  /** Telegram bog'langanmi (murojaat xabarlari, markaz hisoboti shu yerga keladi). */
  telegramLinked?: boolean;
}

export const EXPORT_MAX_ROWS = 20_000;

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminAccountRow {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string | null;
  data: unknown;
  createdAt: string;
}

export interface AdminUserRef {
  id: string;
  name: string;
  telegramId: string;
}

export interface AdminPaymentRow {
  id: string;
  user: AdminUserRef;
  provider: string;
  providerTxId: string;
  plan: string;
  tier: string;
  amount: number;
  currency: string;
  status: string;
  isRecurring: boolean;
  /** Imtihon Pro'si (sat | ielts | cefr); null — umumiy Pro (eski xarid). */
  exam: string | null;
  createdAt: string;
  refundedAt: string | null;
}
export interface AdminPaymentsRes extends Paged<AdminPaymentRow> {
  totals: { currency: string; amount: number; count: number }[];
}
export interface AdminOrderRow {
  id: string;
  user: AdminUserRef;
  provider: string;
  plan: string;
  tier: string;
  amount: number;
  status: string;
  providerTxId: string | null;
  /** Buyurtmadagi imtihon va chegirma (eski buyurtmalarda — null / 0). */
  exam: string | null;
  discountPct: number;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminUserRow {
  id: string;
  telegramId: string;
  name: string;
  username: string | null;
  phone: string | null;
  isPro: boolean;
  proUntil: string | null;
  goals: string[];
  isBanned: boolean;
  createdAt: string;
  lastSeenAt: string | null;
}
export interface AdminUserDetail extends AdminUserRow {
  botStarted: boolean;
  botBlocked: boolean;
  onboardedAt: string | null;
  goalList: { id: string; exam: string; subject: string | null; target: number; examDate: string; active: boolean; progress: { done: number; total: number } }[];
  attempts: { id: string; test: string; kind: string; status: string; score: string | null; startedAt: string }[];
  payments: AdminPaymentRow[];
  orders: AdminOrderRow[];
  subscriptions: { id: string; provider: string; plan: string; status: string; source: string | null; days: number; exam: string | null; expiresAt: string; createdAt: string }[];
  /** Imtihon Pro'lari (faol va tugaganlari). */
  examPasses: { exam: string; until: string; active: boolean }[];
}

export interface AdminDashboard {
  users: number;
  newToday: number;
  active7d: number;
  activePro: number;
  revenueToday: { uzs: number; stars: number };
  revenueMonth: { uzs: number; stars: number };
  activeGoals: number;
  attemptsToday: number;
  aiCostMonth: number;
  aiBudget: number;
  contentGaps: { examCode: string; subjectSlug: string; subjectTitle: string; missing: ('diagnostic' | 'mock' | 'practice')[] }[];
  signups: { date: string; count: number }[];
}

// ───────────── Kontent (imtihonlar, testlar, savollar) ─────────────

export interface AdminTopic {
  id: string;
  title: string;
  sort: number;
}
export interface AdminSubject {
  id: string;
  examCode: string;
  slug: string;
  title: string;
  sort: number;
  active: boolean;
  /** Onboardingda ko'rsatilmaydi (masalan Milliy «Ingliz tili» → CEFR). */
  hidden: boolean;
  topics: AdminTopic[];
  tests: { published: number; draft: number };
}
export interface AdminExam {
  code: string;
  title: string;
  subjects: AdminSubject[];
}
export interface AdminTestRow {
  id: string;
  subjectId: string;
  subjectTitle: string;
  examCode: string;
  kind: string;
  title: string;
  minutes: number;
  pro: boolean;
  status: string;
  variant: string | null;
  format: string;
  questionCount: number;
  attempts: number;
  updatedAt: string;
}
export interface AdminQuestion {
  id?: string;
  type: string;
  prompt: string;
  options: unknown;
  correct: unknown;
  explanation: string;
  topicId: string | null;
  mediaId: string | null;
  points: number;
  /** false — sinov (pretest) savoli: ballga kirmaydi, o'quvchiga belgilanmaydi (SAT). */
  scored: boolean;
  /** Domen / ko'nikma yorlig'i (SAT domenlari, blueprint uchun). */
  domain: string | null;
  /**
   * Qiyinlik: 1 oson, 2 o'rta, 3 qiyin (shaxsiy reja mashqlarni shu bo'yicha tanlaydi). Server doim qaytaradi;
   * saqlashda berilmasa — mavjud savolda o'zgarmaydi, yangisida 2. Server faqat 1, 2 yoki 3 ni qabul qiladi.
   */
  difficulty?: number;
}
export interface AdminSection {
  id?: string;
  title: string;
  minutes: number | null;
  scoreKey: string | null;
  scoreTable: { raw: number; scaled: number }[];
  audioMediaId: string | null;
  /** Listening bo'limida — transkript (o'quvchiga berilmaydi; TTS shundan audio yasaydi). */
  passage: { title: string; body: string } | null;
  /** Bosqich: bir xil raqamli bo'limlar bitta taymer ostida (null — o'zi alohida bosqich). */
  stage: number | null;
  /** SAT adaptiv 2-modul varianti. */
  variant: 'easy' | 'hard' | null;
  /** Audio necha marta eshittiriladi (IELTS 1, CEFR 2). */
  audioPlays: number;
  /** Shu bo'limdan (bosqichdan) keyin tanaffus, daqiqa. */
  breakAfter: number;
  skill: 'listening' | 'reading' | 'writing' | 'speaking' | null;
  /** Matnni o'quvchidan yashirish (skill = listening bo'lsa avtomatik). */
  transcriptHidden: boolean;
  questions: AdminQuestion[];
}
export interface AdminTestFull {
  id: string;
  subjectId: string;
  examCode: string;
  kind: string;
  title: string;
  minutes: number;
  pro: boolean;
  status: string;
  variant: string | null;
  topicId: string | null;
  scoreTable: { raw: number; scaled: number }[];
  /** standard | sequential | sat_adaptive */
  format: string;
  /** { routing?: { math?: number, rw?: number }, delivery?: 'paper' | 'computer', stageTitles?: { [stage]: string } } */
  meta: Record<string, unknown>;
  sections: AdminSection[];
}
/** POST /api/admin/sections/:id/tts — bo'lim matnidan (transkript) Listening audiosi (OpenAI TTS). */
export interface AdminTtsReq {
  /** So'zlovchi → ovoz (sozlamadagi `ai.ttsVoices` ustidan). */
  voices?: Record<string, string>;
  /** Ovoz ohangi bo'yicha ko'rsatma (gpt-4o-mini-tts). */
  instructions?: string;
}
export interface AdminTtsRes {
  mediaId: string;
  url: string;
  bytes: number;
  segments: number;
  speakers: string[];
  warnings: string[];
}
export interface ImportRow {
  type: string;
  prompt: string;
  options: string[];
  correct: string;
  explanation: string;
  topic: string;
}
export interface ImportReport {
  created: number;
  errors: { row: number; message: string }[];
}
/** POST /api/admin/import/parse — Word (.docx) / Excel (.xlsx) fayldan savol qatorlari (rasmlar media sifatida saqlangan, matnda ![](media:ID)). */
export interface ImportParseRes {
  rows: ImportRow[];
  warnings: string[];
  images: number;
}
export interface AdminExamDate {
  id: string;
  examCode: string;
  subjectSlug: string | null;
  date: string;
  note: string;
}
export interface AdminAiUsage {
  month: string;
  total: number;
  budget: number;
  reviews: { done: number; failed: number; unavailable: number; queued: number };
  byDay: { date: string; cost: number; count: number }[];
  rows: { id: string; userId: string; model: string; inputTokens: number; outputTokens: number; sttSeconds: number; costUsd: number; createdAt: string }[];
}
export interface AdminBroadcast {
  id: string;
  text: string;
  status: string;
  scheduledAt: string;
  total: number;
  sent: number;
  failed: number;
  segment: { activeDays?: number; tier?: 'free' | 'pro'; exam?: string };
  createdBy: string;
  createdAt: string;
}

// ───────────────────────────── Sifat: shikoyatlar, savollar tahlili, AI generator ─────────────────────────────

export interface AdminReportRow {
  id: string;
  questionId: string;
  testId: string;
  testTitle: string;
  /** Savol matnining qisqa ko'rinishi. */
  prompt: string;
  reason: 'wrong_answer' | 'typo' | 'unclear' | 'other';
  text: string;
  status: 'open' | 'resolved' | 'rejected';
  createdAt: string;
  /** Shu savolga jami ochiq shikoyatlar. */
  openForQuestion: number;
}
/** GET /admin/tests/:id/analysis */
export interface AdminQuestionStat {
  questionId: string;
  n: number;
  type: string;
  prompt: string;
  answered: number;
  /** null — avtomatik baholanmaydigan tur yoki javob yo'q. */
  correctPct: number | null;
  /** Variant/javob → necha marta tanlangan. */
  choices: Record<string, number>;
  /** Yuqori va past 27% guruh farqi (−1..1); null — kam ma'lumot. */
  discrimination: number | null;
  reports: number;
}
export interface AdminTestAnalysis {
  testId: string;
  attempts: number;
  avgPct: number | null;
  questions: AdminQuestionStat[];
}
/** POST /admin/ai/generate — Claude bilan savollar (qoralama sifatida bo'limga qo'shiladi). */
export interface AiGenerateReq {
  sectionId: string;
  topicId?: string | null;
  count: number;
  type: 'single' | 'multi' | 'tfng' | 'ynng' | 'short';
  difficulty: 'easy' | 'medium' | 'hard';
  language: 'uz' | 'en';
  instructions?: string;
}
export interface AiGenerateRes {
  created: number;
  costUsd: number;
  questionIds: string[];
}
/** GET /admin/client-errors?page= → Paged<AdminClientErrorRow> (ilovadagi JS xatolari, eng yangisi birinchi). */
export interface AdminClientErrorRow {
  id: string;
  createdAt: string;
  userId: string | null;
  message: string;
  stack: string;
  url: string;
  userAgent: string;
}

// ───────────────────────────── Murojaatlar («Bog'lanish», ruxsat: support.reply) ─────────────────────────────

export interface AdminSupportUser {
  id: string;
  name: string;
  username: string | null;
  telegramId: string;
  isPro: boolean;
}
/**
 * GET /admin/support?status=open|answered|closed&page=&pageSize= → AdminSupportListRes (so'nggi xabar bo'yicha,
 * eng yangisi birinchi). `status` berilmasa — barchasi.
 */
export interface AdminSupportRow {
  id: string;
  user: AdminSupportUser;
  topic: 'general' | 'payment' | 'bug' | 'content' | 'suggestion';
  status: 'open' | 'answered' | 'closed';
  /** So'nggi xabar (matni 200 belgigacha qisqartirilgan). */
  lastMessage: { author: 'user' | 'admin'; text: string; at: string } | null;
  lastMessageAt: string;
  /** Oxirgi admin javobidan keyingi foydalanuvchi xabarlari soni. */
  unread: number;
  createdAt: string;
}
export interface AdminSupportListRes extends Paged<AdminSupportRow> {
  /** Holatlar bo'yicha jami (filtrdan qat'i nazar) — menyu nishonlari uchun. */
  counts: { open: number; answered: number; closed: number };
}
/**
 * GET /admin/support/:id → AdminSupportThread (barcha xabarlar, eskisidan yangisiga).
 * POST /admin/support/:id/reply { text: 1–4000 } → AdminSupportThread: javob saqlanadi, holat `answered`,
 * foydalanuvchiga bot orqali yuboriladi (botni bloklagan bo'lsa `user.botBlocked` = true).
 * PATCH /admin/support/:id { status } → AdminSupportThread.
 */
export interface AdminSupportThread extends AdminSupportRow {
  user: AdminSupportUser & { botBlocked: boolean; botStarted: boolean };
  messages: { id: string; author: 'user' | 'admin'; adminName: string | null; text: string; mediaId: string | null; at: string }[];
}

// ───────────────────────────── O'quv markazlari ─────────────────────────────

/**
 * Bosh admin (ruxsat: centers.manage):
 *  GET /admin/centers?q=&page= → Paged<AdminCenterRow>; POST /admin/centers (AdminCenterInput) → AdminCenterRow;
 *  GET /admin/centers/:id → AdminCenterDetail; PATCH /admin/centers/:id (Partial<AdminCenterInput>) → AdminCenterRow;
 *  DELETE /admin/centers/:id → { ok } (faqat a'zosi va Pro berilmagan markaz, aks holda 409 — o'rniga `active: false`);
 *  GET /admin/centers/:id/admins → AdminAccountRow[];
 *  POST /admin/centers/:id/admins { email, name, password (10+) } → { admin: AdminAccountRow, twoFactor, totpSecret?, otpauthUrl? }.
 * Markaz adminlarini o'chirish / parolini tiklash — umumiy PATCH /admin/admins/:id.
 */
export interface AdminCenterInput {
  name: string;
  city?: string;
  address?: string;
  phone?: string;
  contractNo?: string;
  /** YYYY-MM-DD (shu kun ham kiradi); null yoki bo'sh — muddatsiz. */
  contractUntil?: string | null;
  /** Bir vaqtda amaldagi markaz Pro'lari soni (0 — Pro berish o'chiq). */
  proSeats?: number;
  active?: boolean;
}
export interface AdminCenterRow {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  contractNo: string;
  contractUntil: string | null;
  proSeats: number;
  active: boolean;
  createdAt: string;
  /** Tasdiqlangan o'quvchilar. */
  members: number;
  pending: number;
  /** Hozir amaldagi Pro'lar (band o'rinlar). */
  activeGrants: number;
}
export interface AdminCenterGrantRow {
  id: string;
  userId: string;
  memberName: string;
  /** Bergan admin emaili. */
  grantedBy: string;
  startsAt: string;
  endsAt: string;
}
export interface AdminCenterDetail extends AdminCenterRow {
  /** A'zolar (ko'pi bilan 500, eng yangi so'rov birinchi). */
  memberList: AdminCenterMemberRow[];
  /** Amaldagi Pro'lar. */
  grants: AdminCenterGrantRow[];
  admins: AdminAccountRow[];
}
/**
 * Markaz admini (role = center, ruxsat: center.own; markaz har doim adminning o'z akkauntidan olinadi):
 *  GET /admin/center → AdminCenterRes;
 *  GET /admin/center/members?status=&q=&page= → Paged<AdminCenterMemberRow>;
 *  PATCH /admin/center/members/:id { status: approved|rejected|removed } → AdminCenterMemberRow
 *    (pending|rejected → approved; pending → rejected; pending|approved → removed; aks holda 409 bad_status);
 *  POST /admin/center/members/:id/pro → AdminCenterMemberRow — 30 kunlik Pro. Xatolar: 409 not_approved,
 *    403 center_inactive, 403 contract_expired, 409 no_seats, 409 already_granted (amaldagisi tugagach yana mumkin);
 *  GET /admin/center/members/:id/progress → AdminCenterProgress (faqat tasdiqlangan o'quvchi, aks holda 409 not_approved).
 * Boshqa markaz a'zosi — 404. Markaz roli faqat /admin/center*, /admin/me* va /admin/auth/* ga kira oladi — qolgani 403.
 */
export interface AdminCenterMemberRow {
  id: string;
  userId: string;
  fullName: string;
  groupName: string;
  status: 'pending' | 'approved' | 'rejected' | 'removed';
  requestedAt: string;
  decidedAt: string | null;
  /** Telegram ismi. */
  tgName: string;
  /** Telegram username (@ belgisiz). */
  username: string | null;
  /** Niqoblangan telefon: +99890*****67. */
  phone: string | null;
  isPro: boolean;
  proUntil: string | null;
  /** Markaz bergan amaldagi Pro tugashi (bo'lmasa null). */
  grantEndsAt: string | null;
  /** Quyidagilar faqat tasdiqlangan o'quvchi uchun (aks holda null / bo'sh). */
  lastSeenAt: string | null;
  goals: { exam: string; subject: string; target: number; examDate: string; lastScore: string | null }[];
  /** So'nggi 3 yakunlangan test. */
  recent: { test: string; kind: string; score: string | null; at: string }[];
}
export interface AdminCenterStats {
  /** Tasdiqlangan o'quvchilar. */
  members: number;
  pending: number;
  activeGrants: number;
  /** Pro o'rinlari (proSeats). */
  seats: number;
  contractUntil: string | null;
  active: boolean;
  /** Shartnoma muddati o'tgan (Pro berib bo'lmaydi). */
  contractExpired: boolean;
}
export interface AdminCenterRes {
  center: AdminCenterRow;
  stats: AdminCenterStats;
}
export interface AdminCenterProgress {
  member: AdminCenterMemberRow;
  goals: { id: string; exam: string; subject: string; target: number; examDate: string; daysLeft: number; lastScore: string | null; predicted: string | null }[];
  attempts: { id: string; test: string; kind: string; status: string; score: string | null; startedAt: string; submittedAt: string | null }[];
  streak: number;
  testsDone: number;
  /** So'nggi 28 kundagi faol kunlar (YYYY-MM-DD, Toshkent). */
  activeDays: string[];
  lastSeenAt: string | null;
}


/** Owner paneli «AI reja»: barcha Pro maqsadlar bo'yicha kechki hisobot (GoalDay) holati, voronka va AI xarajati. */
export interface AdminPlanHealthRow {
  goalId: string;
  userId: string;
  name: string;
  username: string | null;
  /** O'quv markazi (tasdiqlangan a'zo bo'lsa). */
  center: string | null;
  group: string | null;
  exam: string;
  donePct: number;
  missedStreak: number;
  status: 'ahead' | 'on_track' | 'behind';
  predicted: string | null;
  target: string;
  examDate: string;
  /** Shu qator olingan kechki hisobot sanasi. */
  asOf: string;
}
export interface AdminPlanHealth {
  today: string;
  stats: {
    /** Faol Pro maqsadlar (imtihon hali o'tmagan). */
    activePro: number;
    /** Kamida bitta kechki hisoboti bor maqsadlar. */
    reported: number;
    onTrack: number;
    behind: number;
    missed3: number;
    /** Bugun kechasi hisobot yozilgan maqsadlar. */
    nightlyDone: number;
    /** Bugun kechasi xato bilan tugagan maqsadlar (keyingi kecha qayta urinadi). */
    failedTonight: number;
    /** Bugungi oxirgi hisobot vaqti (ISO). */
    nightlyAt: string | null;
  };
  /** Bugungi murabbiy matnlari manbasi. */
  coach: { ai: number; template: number };
  funnel: { days: number; signups: number; diagnostics: number; paid: number };
  ai: {
    month: { chat: number; coach: number; speaking: number; tutor: number; generator: number; grading: number; total: number };
    budget: { total: number; chat: number; coach: number };
  };
  /** Eng ko'pi 100 qator; jami orqada qolganlar soni. */
  rows: AdminPlanHealthRow[];
  rowsTotal: number;
}

/** Markaz paneli «Orqada qolganlar»: rejadan orqada yoki 2+ kun dars qilmagan o'quvchilar. */
export interface CenterBehindRes {
  stats: { active: number; onTrack: number; behind: number; missed3: number };
  rows: {
    memberId: string;
    name: string;
    group: string;
    exam: string;
    donePct: number;
    /** Oxirgi bajarilgan vazifa sanasi. */
    lastActive: string | null;
    missedStreak: number;
    status: 'ahead' | 'on_track' | 'behind';
    predicted: string | null;
    target: string;
  }[];
}
