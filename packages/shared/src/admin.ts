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
  subscriptions: { id: string; provider: string; plan: string; status: string; source: string | null; days: number; expiresAt: string; createdAt: string }[];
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

