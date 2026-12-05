/**
 * Imtihon tiplari va ball hisoblash — server (natija) va klient (oldindan ko'rish) bir xil qoidadan foydalanadi.
 */

export type ExamCode = 'sat' | 'ielts' | 'milliy';
export const EXAM_CODES: ExamCode[] = ['sat', 'ielts', 'milliy'];
export const isExamCode = (v: unknown): v is ExamCode => v === 'sat' || v === 'ielts' || v === 'milliy';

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
  { code: 'milliy', title: 'Milliy sertifikat', short: 'Milliy', scale: { min: 0, max: 100, step: 0.1 } },
];

/** Maqsad ball imtihon shkalasidami. */
export function validTarget(exam: ExamCode, target: number): boolean {
  const s = EXAMS.find((e) => e.code === exam)!.scale;
  if (!Number.isFinite(target) || target < s.min || target > s.max) return false;
  if (exam === 'ielts') return Number.isInteger(target * 2);
  if (exam === 'sat') return Number.isInteger(target / 10);
  return true;
}

/** Ballni ko'rsatish: SAT 1340, IELTS 6.5, Milliy 67.5. */
export function formatScore(exam: ExamCode, v: number): string {
  if (exam === 'ielts') return v.toFixed(1);
  if (exam === 'sat') return String(Math.round(v));
  return (Math.round(v * 10) / 10).toString();
}
