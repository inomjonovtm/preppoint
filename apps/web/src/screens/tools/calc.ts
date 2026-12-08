/**
 * Bepul kalkulyatorlar (IELTS / SAT / CEFR) uchun sof yordamchilar. Ball qoidalari — @marra/shared (exam.ts),
 * bu yerda faqat kalkulyatorga xos qismlar: kiritishni tozalash, yaxlitlash izohi, SAT yo'li va maqsad.
 */
import {
  SAT_ROUTING_DEFAULT,
  cefrLevel,
  cefrListeningReadingScore,
  cefrOverall,
  ieltsBandFromRaw,
  ieltsOverall,
  satPathTable,
  satRoute,
  satTotal,
  scaleScore,
  type CefrLevel,
  type ModuleVariant,
} from '@marra/shared';

// ───────────────────────────── kiritish ─────────────────────────────

/** «6,5», « 12 », «.5» → son; bo'sh yoki noto'g'ri — null. */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (!t || !/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Qadamga moslash va oraliqqa siqish (0.5 qadamli bandlar uchun ham). */
export function clampStep(v: number, min: number, max: number, step = 1): number {
  if (!Number.isFinite(v)) return min;
  const snapped = Math.round((v - min) / step) * step + min;
  return Math.round(Math.min(max, Math.max(min, snapped)) * 100) / 100;
}

// ───────────────────────────── IELTS ─────────────────────────────

export type IeltsSkill = 'listening' | 'reading' | 'writing' | 'speaking';
export type ReadingVariant = 'academic' | 'general';
/** Yaxlitlash holati: aniq, .25 → yarim band, .75 → butun band, eng yaqin yarim bandga yuqoriga / pastga. */
export type RoundingCase = 'exact' | 'q25' | 'q75' | 'up' | 'down';

export interface IeltsCalc {
  mean: number;
  overall: number;
  rounding: RoundingCase;
}

export function ieltsCalc(bands: number[]): IeltsCalc {
  const mean = bands.length ? bands.reduce((s, b) => s + b, 0) / bands.length : 0;
  const overall = ieltsOverall(bands);
  return { mean, overall, rounding: roundingCase(mean, overall) };
}

export function roundingCase(mean: number, overall: number): RoundingCase {
  if (Math.abs(mean - overall) < 1e-9) return 'exact';
  const frac = mean - Math.floor(mean);
  if (Math.abs(frac - 0.25) < 1e-9) return 'q25';
  if (Math.abs(frac - 0.75) < 1e-9) return 'q75';
  return overall > mean ? 'up' : 'down';
}

/** Band: doim bitta kasr (6 → «6.0»). */
export const fmtBand = (b: number) => b.toFixed(1);
/** O'rtacha: 3 tagacha kasr, ortiqcha nolsiz, kamida bitta kasr (6.375, 6.25, 6.5, 6.0). */
export function fmtMean(n: number): string {
  const s = (Math.round(n * 1000) / 1000).toFixed(3).replace(/0+$/, '');
  return s.endsWith('.') ? `${s}0` : s;
}

/** Listening / Reading xom ball (0–40) → band — shared jadvallari orqali. */
export const ieltsRawBand = (skill: 'listening' | 'reading', raw: number, variant: ReadingVariant) => ieltsBandFromRaw(skill, raw, variant);

/** Shu band (yoki undan yuqori) uchun kerak bo'lgan eng kam to'g'ri javob (0–40). Erishib bo'lmasa — 40. */
export function ieltsRawForBand(skill: 'listening' | 'reading', band: number, variant: ReadingVariant): number {
  for (let r = 0; r <= 40; r++) if (ieltsBandFromRaw(skill, r, variant) >= band - 1e-9) return r;
  return 40;
}

// ───────────────────────────── Digital SAT ─────────────────────────────

export type SatSection = 'rw' | 'math';
/** Moduldagi savollar (sinov savollari bilan): RW 27, Math 22. */
export const SAT_MODULE_Q: Record<SatSection, number> = { rw: 27, math: 22 };

/**
 * Bo'lim balli (200–800, 10 qadam) — server (attempts.ts, engineResult) bilan bir xil: yo'l jadvali satPathTable,
 * scaleScore, 10 ga yaxlitlash va 200–800 ga siqish. Kalkulyatorda sinov savollari ajratilmaydi: xom = 1- va 2-modul
 * to'g'ri javoblari yig'indisi, maksimum = 2 × modul savollari.
 */
export function satSectionScore(section: SatSection, raw: number, path: ModuleVariant): number {
  const max = SAT_MODULE_Q[section] * 2;
  const v = scaleScore(satPathTable(max, path), clampStep(raw, 0, max));
  return Math.min(800, Math.max(200, Math.round(v / 10) * 10));
}

export interface SatSectionCalc {
  route: ModuleVariant;
  threshold: number;
  raw: number;
  max: number;
  score: number;
}

/** 1-modul natijasi bo'yicha 2-modul yo'li (SAT_ROUTING_DEFAULT) va bo'lim balli. */
export function satSection(section: SatSection, m1: number, m2: number): SatSectionCalc {
  const q = SAT_MODULE_Q[section];
  const a = clampStep(m1, 0, q);
  const b = clampStep(m2, 0, q);
  const threshold = SAT_ROUTING_DEFAULT[section];
  const route = satRoute(a, threshold);
  return { route, threshold, raw: a + b, max: 2 * q, score: satSectionScore(section, a + b, route) };
}

export interface SatCalc {
  rw: SatSectionCalc;
  math: SatSectionCalc;
  total: number;
}

export function satCalc(rw1: number, rw2: number, m1: number, m2: number): SatCalc {
  const rw = satSection('rw', rw1, rw2);
  const math = satSection('math', m1, m2);
  return { rw, math, total: satTotal(math.score, rw.score) };
}

/**
 * Bo'limda `target` ballga erishish uchun eng kam jami to'g'ri javob. Ikkala yo'l tekshiriladi: oson yo'l faqat
 * 1-modul chegaradan past bo'lganda mumkin (jami ≤ chegara − 1 + modul), qiyin yo'l — jami ≥ chegara. Erishib
 * bo'lmasa — null.
 */
export function satNeeded(section: SatSection, target: number): { raw: number; path: ModuleVariant } | null {
  const q = SAT_MODULE_Q[section];
  const thr = SAT_ROUTING_DEFAULT[section];
  for (let r = 0; r <= 2 * q; r++) {
    if (r <= thr - 1 + q && satSectionScore(section, r, 'easy') >= target) return { raw: r, path: 'easy' };
    if (r >= thr && satSectionScore(section, r, 'hard') >= target) return { raw: r, path: 'hard' };
  }
  return null;
}

/** Umumiy maqsadni bo'limlarga teng bo'lish (10 qadam, yig'indisi = maqsad): 1410 → RW 710, Math 700. */
export function satSplitTarget(total: number): { rw: number; math: number } {
  const t = clampStep(total, 400, 1600, 10);
  const rw = Math.min(800, Math.max(200, Math.ceil(t / 20) * 10));
  return { rw, math: Math.min(800, Math.max(200, t - rw)) };
}

// ───────────────────────────── CEFR Multilevel ─────────────────────────────

export interface CefrCalc {
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
  overall: number;
  level: CefrLevel;
}

/** Listening / Reading — to'g'ri javoblar (0–35), Writing / Speaking — tayyor 0–75 ball. */
export function cefrCalc(lRaw: number, rRaw: number, writing: number, speaking: number): CefrCalc {
  const listening = cefrListeningReadingScore(clampStep(lRaw, 0, 35));
  const reading = cefrListeningReadingScore(clampStep(rRaw, 0, 35));
  const w = clampStep(writing, 0, 75);
  const s = clampStep(speaking, 0, 75);
  const overall = cefrOverall([listening, reading, w, s]) ?? 0;
  return { listening, reading, writing: w, speaking: s, overall, level: cefrLevel(overall) };
}

/** 0–75 ball → daraja chizig'idagi joy (0–100 %). */
export const cefrBarPct = (score: number) => Math.round((Math.min(75, Math.max(0, score)) / 75) * 1000) / 10;
