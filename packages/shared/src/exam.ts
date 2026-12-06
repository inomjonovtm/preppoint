/**
 * Imtihon tiplari va ball hisoblash — server (natija) va klient (oldindan ko'rish) bir xil qoidadan foydalanadi.
 */

export type ExamCode = 'sat' | 'ielts' | 'milliy' | 'cefr';
/** Faol imtihonlar (Milliy sertifikat 2026-12-06 dan olib tashlangan; tur faqat eski kod uchun qolgan). */
export const EXAM_CODES: ExamCode[] = ['sat', 'ielts', 'cefr'];
export const isExamCode = (v: unknown): v is ExamCode => typeof v === 'string' && (EXAM_CODES as string[]).indexOf(v) >= 0;

/**
 * Test formati (Test.format):
 *  - standard     — hozirgi xatti-harakat: barcha bo'limlar birga, bitta umumiy taymer, istalgan savolga qaytish mumkin;
 *  - sequential   — bosqichlar ketma-ket: har birining o'z taymeri, yopilgan bosqichga qaytib bo'lmaydi, oraliq tanaffus;
 *  - sat_adaptive — sequential + SAT 2-modul marshrutlash (1-modul natijasiga ko'ra «easy» yoki «hard» varianti).
 */
export type TestFormat = 'standard' | 'sequential' | 'sat_adaptive';
export const TEST_FORMATS: TestFormat[] = ['standard', 'sequential', 'sat_adaptive'];
export const isTestFormat = (v: unknown): v is TestFormat => typeof v === 'string' && (TEST_FORMATS as string[]).indexOf(v) >= 0;
/** Bo'lim ko'nikmasi (CEFR, IELTS). */
export type Skill = 'listening' | 'reading' | 'writing' | 'speaking';
export const SKILLS: Skill[] = ['listening', 'reading', 'writing', 'speaking'];
export const isSkill = (v: unknown): v is Skill => typeof v === 'string' && (SKILLS as string[]).indexOf(v) >= 0;
/** SAT 2-modul varianti. */
export type ModuleVariant = 'easy' | 'hard';

export type QuestionType = 'single' | 'multi' | 'tfng' | 'ynng' | 'short' | 'matching' | 'writing' | 'speaking';
export const QUESTION_TYPES: QuestionType[] = ['single', 'multi', 'tfng', 'ynng', 'short', 'matching', 'writing', 'speaking'];
export type TestKind = 'diagnostic' | 'mock' | 'practice';

/** Xom ball → shkala jadvali qatori (raw bo'yicha o'sish tartibida). */
export interface ScoreRow {
  raw: number;
  scaled: number;
}

const norm = (v: unknown) =>
  String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/** «0.5», «.5», «1/2», «-3», «12,5» → son; tanilmasa null. */
function toNumber(v: unknown): number | null {
  const s = norm(v).replace(',', '.');
  if (!s) return null;
  const frac = /^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/.exec(s);
  if (frac) {
    const d = Number(frac[2]);
    return d === 0 ? null : Number(frac[1]) / d;
  }
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return Number(s);
}

function shortMatch(correct: unknown, given: unknown): boolean {
  if (!norm(given)) return false;
  const g = toNumber(given);
  const c = toNumber(correct);
  if (g !== null && c !== null) return Math.abs(g - c) < 1e-9;
  return norm(correct) === norm(given);
}

/**
 * Javobni tekshirish. `correct` — savoldagi to'g'ri javob, `given` — foydalanuvchiniki.
 *  single / tfng / ynng — teng satr; multi — to'plamlar teng; short — son yoki matn (bir nechta to'g'ri variant —
 *  massiv); matching — har bir juft teng; writing / speaking — avtomatik tekshirilmaydi (AI baholaydi).
 */
export function gradeAnswer(type: QuestionType, correct: unknown, given: unknown): boolean {
  switch (type) {
    case 'single':
    case 'tfng':
    case 'ynng':
      return given !== undefined && given !== null && norm(given) !== '' && norm(correct) === norm(given);
    case 'multi': {
      if (!Array.isArray(correct) || !Array.isArray(given)) return false;
      const a = new Set(correct.map(norm));
      const b = new Set(given.map(norm));
      return a.size === b.size && [...a].every((x) => b.has(x));
    }
    case 'short':
      return Array.isArray(correct) ? correct.some((c) => shortMatch(c, given)) : shortMatch(correct, given);
    case 'matching': {
      if (!correct || !given || typeof correct !== 'object' || typeof given !== 'object') return false;
      const c = correct as Record<string, unknown>;
      const g = given as Record<string, unknown>;
      const keys = Object.keys(c);
      return keys.length > 0 && keys.every((k) => norm(c[k]) === norm(g[k]));
    }
    default:
      return false;
  }
}

/** Xom ball → shkala: jadvaldagi eng yaqin pastki qator. Bo'sh jadval — 0. */
export function scaleScore(table: ScoreRow[], raw: number): number {
  const rows = [...table].sort((a, b) => a.raw - b.raw);
  if (!rows.length) return 0;
  let out = rows[0].scaled;
  for (const r of rows) if (r.raw <= raw) out = r.scaled;
  return out;
}

/** IELTS umumiy band: to'rt modul o'rtachasi, rasmiy yaxlitlash (.25 → .5, .75 → keyingi butun). */
export function ieltsOverall(bands: number[]): number {
  if (!bands.length) return 0;
  const avg = bands.reduce((s, b) => s + b, 0) / bands.length;
  return Math.floor(avg * 2 + 0.5 + 1e-9) / 2;
}

/** SAT umumiy ball: Math + Reading & Writing, har biri 200–800. */
export function satTotal(math: number, rw: number): number {
  const c = (n: number) => Math.min(800, Math.max(200, Math.round(n / 10) * 10));
  return c(math) + c(rw);
}

export type MilliyGrade = 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C';
export interface GradeThreshold {
  grade: MilliyGrade;
  min: number;
}
/** Standart chegaralar (admin panel → Sozlamalar → `milliy.grades` da o'zgartiriladi). */
export const DEFAULT_MILLIY_GRADES: GradeThreshold[] = [
  { grade: 'A+', min: 70 },
  { grade: 'A', min: 65 },
  { grade: 'B+', min: 60 },
  { grade: 'B', min: 55 },
  { grade: 'C+', min: 50 },
  { grade: 'C', min: 46 },
];

export function milliyGrade(score: number, t: GradeThreshold[]): MilliyGrade | null {
  for (const g of [...t].sort((a, b) => b.min - a.min)) if (score >= g.min) return g.grade;
  return null;
}

export const MILLIY_SUBJECTS: { slug: string; title: string }[] = [
  { slug: 'matematika', title: 'Matematika' },
  { slug: 'ona-tili', title: 'Ona tili va adabiyot' },
  { slug: 'tarix', title: 'Tarix' },
  { slug: 'ingliz-tili', title: 'Ingliz tili' },
  { slug: 'rus-tili', title: 'Rus tili' },
  { slug: 'fizika', title: 'Fizika' },
  { slug: 'kimyo', title: 'Kimyo' },
  { slug: 'biologiya', title: 'Biologiya' },
  { slug: 'geografiya', title: 'Geografiya' },
  { slug: 'huquq', title: 'Huquq' },
];

export const SAT_SECTIONS: { slug: string; title: string }[] = [
  { slug: 'math', title: 'Math' },
  { slug: 'rw', title: 'Reading & Writing' },
];

export const IELTS_MODULES: { slug: string; title: string }[] = [
  { slug: 'listening', title: 'Listening' },
  { slug: 'reading', title: 'Reading' },
  { slug: 'writing', title: 'Writing' },
  { slug: 'speaking', title: 'Speaking' },
];

export const EXAMS: { code: ExamCode; title: string; short: string; scale: { min: number; max: number; step: number } }[] = [
  { code: 'sat', title: 'SAT', short: 'SAT', scale: { min: 400, max: 1600, step: 10 } },
  { code: 'ielts', title: 'IELTS', short: 'IELTS', scale: { min: 0, max: 9, step: 0.5 } },
  { code: 'cefr', title: 'CEFR Multilevel', short: 'CEFR', scale: { min: 0, max: 75, step: 1 } },
];

/** Maqsad ball imtihon shkalasidami. */
export function validTarget(exam: ExamCode, target: number): boolean {
  const s = EXAMS.find((e) => e.code === exam)?.scale;
  if (!s) return false;
  if (!Number.isFinite(target) || target < s.min || target > s.max) return false;
  if (exam === 'ielts') return Number.isInteger(target * 2);
  if (exam === 'sat') return Number.isInteger(target / 10);
  if (exam === 'cefr') return Number.isInteger(target);
  return true;
}

/** Ballni ko'rsatish: SAT 1340, IELTS 6.5, Milliy 67.5, CEFR 58. */
export function formatScore(exam: ExamCode, v: number): string {
  if (exam === 'ielts') return v.toFixed(1);
  if (exam === 'sat' || exam === 'cefr') return String(Math.round(v));
  return (Math.round(v * 10) / 10).toString();
}

// ───────────────────────────── CEFR Multilevel (docs/EXAM_FORMATS.md §4) ─────────────────────────────

/** CEFR darajasi. `A2` — «B1 dan past» (sertifikat berilmaydi). */
export type CefrLevel = 'C1' | 'B2' | 'B1' | 'A2';
export const CEFR_LEVELS: { level: CefrLevel; min: number; max: number; label: string }[] = [
  { level: 'C1', min: 65, max: 75, label: 'C1' },
  { level: 'B2', min: 51, max: 64, label: 'B2' },
  { level: 'B1', min: 38, max: 50, label: 'B1' },
  { level: 'A2', min: 0, max: 37, label: 'B1 dan past' },
];
/** 0–75 → daraja: C1 65–75, B2 51–64, B1 38–50, aks holda A2 («B1 dan past»). */
export function cefrLevel(score: number): CefrLevel {
  for (const l of CEFR_LEVELS) if (score >= l.min) return l.level;
  return 'A2';
}
export const cefrLevelLabel = (level: CefrLevel): string => CEFR_LEVELS.find((l) => l.level === level)?.label ?? level;
/** Maqsad sifatida tanlangan daraja → eng kichik ball (B1 38, B2 51, C1 65). */
export const cefrLevelTarget = (level: 'B1' | 'B2' | 'C1'): number => CEFR_LEVELS.find((l) => l.level === level)!.min;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Bo'lakli chiziqli xarita (x o'sish tartibida). */
function piecewise(points: [number, number][], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (x <= x1) return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

/**
 * Listening / Reading: xom 0–35 → 0–75. Rasmiy taxminiy ankerlar (0–9 → 0–37, 10–17 → 38–50, 18–27 → 51–64,
 * 28–35 → 65–75), band ichida chiziqli [ilova tanlovi]. `max` 35 dan farq qilsa xom ball 35 ga proporsional keltiriladi.
 */
export function cefrListeningReadingScore(raw: number, max = 35): number {
  const r = clamp(max > 0 ? (raw * 35) / max : 0, 0, 35);
  const bands: [number, number, number, number][] = [
    [0, 9, 0, 37],
    [10, 17, 38, 50],
    [18, 27, 51, 64],
    [28, 35, 65, 75],
  ];
  // butun bo'lmagan xom ball (proporsional) — pastki butunga, so'ng band ichida
  const n = Math.floor(r + 1e-9);
  for (const [lo, hi, sLo, sHi] of bands) if (n >= lo && n <= hi) return Math.round(sLo + ((n - lo) * (sHi - sLo)) / (hi - lo));
  return 75;
}

/** CEFR Writing: xom (1.1 + 1.2 + 2 = 0–16, 0.5 qadam) → 0–75. Rasmiy jadval (2025-10 «yangi format»). */
export const CEFR_WRITING_TABLE: ScoreRow[] = (
  [
    [0, 0], [0.5, 10], [1, 14], [1.5, 17], [2, 21], [2.5, 25], [3, 28], [3.5, 31], [4, 33], [4.5, 35], [5, 37], [5.5, 38],
    [6, 40], [6.5, 41], [7, 43], [7.5, 45], [8, 47], [8.5, 48], [9, 50], [9.5, 51], [10, 53], [10.5, 55], [11, 57], [11.5, 59],
    [12, 61], [12.5, 62], [13, 63], [13.5, 64], [14, 65], [14.5, 67], [15, 69], [15.5, 72], [16, 75],
  ] as [number, number][]
).map(([raw, scaled]) => ({ raw, scaled }));
export function cefrWritingScore(raw: number): number {
  return scaleScore(CEFR_WRITING_TABLE, Math.floor(clamp(raw, 0, 16) * 2 + 1e-9) / 2);
}

/**
 * CEFR Speaking: xom 0–21 (bloklar 5 + 5 + 5 + 6) → 0–75. Rasmiy jadval topilmagan — ilova xaritasi [ilova tanlovi]:
 * bo'lakli chiziqli, monoton, 21 → 75; daraja chegaralari: 9 → 38 (B1), 14 → 51 (B2), 19 → 65 (C1).
 */
export const CEFR_SPEAKING_ANCHORS: [number, number][] = [
  [0, 0],
  [9, 38],
  [14, 51],
  [19, 65],
  [21, 75],
];
export function cefrSpeakingScore(raw: number): number {
  return Math.round(piecewise(CEFR_SPEAKING_ANCHORS, clamp(raw, 0, 21)));
}

/** Umumiy ball: mavjud ko'nikmalar o'rtachasi (rasmiy: 4 ko'nikma o'rtachasi), butun songa. Hech biri yo'q — null. */
export function cefrOverall(skills: (number | null | undefined)[]): number | null {
  const v = skills.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}

// ───────────────────────────── IELTS xom → band (docs/EXAM_FORMATS.md §2.5) ─────────────────────────────

const rows = (pairs: [number, number][]): ScoreRow[] => pairs.map(([raw, scaled]) => ({ raw, scaled }));
/** Listening (40 savol). */
export const IELTS_LISTENING_TABLE = rows([[0, 0], [1, 1], [2, 1.5], [3, 2], [4, 2.5], [6, 3], [8, 3.5], [10, 4], [13, 4.5], [16, 5], [18, 5.5], [23, 6], [26, 6.5], [30, 7], [32, 7.5], [35, 8], [37, 8.5], [39, 9]]);
/** Academic Reading (40 savol). */
export const IELTS_READING_ACADEMIC_TABLE = rows([[0, 0], [1, 1], [2, 1.5], [3, 2], [4, 2.5], [6, 3], [8, 3.5], [10, 4], [13, 4.5], [15, 5], [19, 5.5], [23, 6], [27, 6.5], [30, 7], [33, 7.5], [35, 8], [37, 8.5], [39, 9]]);
/** General Training Reading (40 savol): 2025-10 dan 35 = 7, 32–34 = 6.5. */
export const IELTS_READING_GT_TABLE = rows([[0, 0], [2, 1], [3, 1.5], [4, 2], [6, 2.5], [9, 3], [12, 3.5], [15, 4], [19, 4.5], [23, 5], [27, 5.5], [30, 6], [32, 6.5], [35, 7], [36, 7.5], [37, 8], [39, 8.5], [40, 9]]);

/** Listening / Reading xom ball → band. `max` 40 dan farq qilsa xom ball 40 ga proporsional (pastga) keltiriladi. */
export function ieltsBandFromRaw(skill: 'listening' | 'reading', raw: number, variant: string | null, max = 40): number {
  const table = skill === 'listening' ? IELTS_LISTENING_TABLE : variant === 'general' ? IELTS_READING_GT_TABLE : IELTS_READING_ACADEMIC_TABLE;
  return scaleScore(table, Math.floor(clamp(max > 0 ? (raw * 40) / max : 0, 0, 40) + 1e-9));
}

// ───────────────────────────── Digital SAT (docs/EXAM_FORMATS.md §1) ─────────────────────────────

/** 2-modul marshruti: 1-modulda shuncha (yoki ko'p) to'g'ri hisoblanadigan javob — qiyin modul [ilova tanlovi]. */
export const SAT_ROUTING_DEFAULT: Record<'math' | 'rw', number> = { math: 15, rw: 18 };
export const satRoute = (correctScored: number, threshold: number): ModuleVariant => (correctScored >= threshold ? 'hard' : 'easy');

/**
 * Yo'l bo'yicha taxminiy jadval (xom = 1- va 2-modul hisoblanadigan to'g'ri javoblari): qiyin yo'l 200–800,
 * oson yo'l 200–600 [ilova tanlovi: rasmiy IRT jadvali yo'q]. 10 ga yaxlitlangan.
 */
export function satPathTable(maxRaw: number, path: ModuleVariant): ScoreRow[] {
  const max = Math.max(1, maxRaw);
  const f = path === 'hard' ? (x: number) => 200 + 600 * Math.pow(x, 0.9) : (x: number) => 200 + 400 * Math.pow(x, 0.95);
  return Array.from({ length: max + 1 }, (_, raw) => ({ raw, scaled: Math.round(f(raw / max) / 10) * 10 }));
}

// ───────────────────────────── Milliy sertifikat (docs/EXAM_FORMATS.md §3) ─────────────────────────────

/** Taxminiy ball: vaznli foiz → 0–75 (Rasch emas, «taxminiy») [ilova tanlovi]. */
export function milliyEstimate(raw: number, max: number): number {
  return max > 0 ? Math.round(clamp((75 * raw) / max, 0, 75) * 10) / 10 : 0;
}

// ───────────────────────────── Speaking / Writing savol variantlari (Question.options) ─────────────────────────────

/**
 * Speaking savoli: `part` — qism ('1', '1.1', '1.2', '2', '3'), `prepSec` — tayyorlanish, `speakSec` — gapirish vaqti
 * (soniya), `images` — rasm media id lari, `table` — FOR / AGAINST jadvali (CEFR 3-qism), `cue` — kartochka bandlari.
 */
export interface SpeakingOptions {
  part: string;
  prepSec: number;
  speakSec: number;
  images?: string[];
  table?: { for: string[]; against: string[] };
  cue?: string[];
}
/** Writing savoli: `task` — '1' | '1.1' | '1.2' | '2' (eski testlarda 1 | 2 son), so'z chegaralari ixtiyoriy. */
export interface WritingOptions {
  task: '1' | '1.1' | '1.2' | '2' | 1 | 2;
  minWords?: number;
  maxWords?: number;
}

const strList = (v: unknown, max = 20) => Array.isArray(v) && v.length <= max && v.every((x) => typeof x === 'string' && x.trim() !== '');
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Speaking variantlari to'g'rimi. Xato bo'lsa — matn. */
export function speakingOptionsProblem(o: unknown): string | null {
  if (!isObj(o)) return 'speaking: variantlar { part, prepSec, speakSec } bo\'lsin';
  if (typeof o.part !== 'string' || !o.part.trim() || o.part.length > 10) return "speaking: «part» bo'sh";
  if (typeof o.prepSec !== 'number' || !Number.isFinite(o.prepSec) || o.prepSec < 0 || o.prepSec > 600) return 'speaking: prepSec 0–600 soniya';
  if (typeof o.speakSec !== 'number' || !Number.isFinite(o.speakSec) || o.speakSec <= 0 || o.speakSec > 900) return 'speaking: speakSec 1–900 soniya';
  if (o.images !== undefined && !strList(o.images, 4)) return "speaking: images — media id lar ro'yxati (≤ 4)";
  if (o.cue !== undefined && !strList(o.cue, 10)) return "speaking: cue — matnlar ro'yxati";
  if (o.table !== undefined) {
    const t = o.table;
    if (!isObj(t) || !strList(t.for, 6) || !strList(t.against, 6) || !(t.for as string[]).length || !(t.against as string[]).length) return 'speaking: table { for: [...], against: [...] }';
  }
  return null;
}

const TASKS = ['1', '1.1', '1.2', '2'];
/** Writing variantlari to'g'rimi. Xato bo'lsa — matn. */
export function writingOptionsProblem(o: unknown): string | null {
  if (!isObj(o)) return "writing: variantlar { task } bo'lsin";
  if (TASKS.indexOf(String(o.task)) < 0) return "writing: task — '1', '1.1', '1.2' yoki '2'";
  const words = (v: unknown) => v === undefined || (typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 2000);
  if (!words(o.minWords) || !words(o.maxWords)) return "writing: minWords / maxWords — musbat butun son";
  if (typeof o.minWords === 'number' && typeof o.maxWords === 'number' && o.minWords > o.maxWords) return 'writing: minWords > maxWords';
  return null;
}
