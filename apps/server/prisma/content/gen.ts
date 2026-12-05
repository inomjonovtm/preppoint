/**
 * Matematik savol generatorlari uchun yordamchilar: urug'li tasodif (kontent har safar bir xil chiqadi),
 * variantlarni aralashtirish va takrorlanmaydigan chalg'ituvchilar.
 */
import type { SeedQuestion } from './types';

export type Rng = () => number;

/** mulberry32 — kichik deterministik PRNG. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T>(r: Rng, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
export const nz = (r: Rng, lo: number, hi: number) => {
  let v = 0;
  while (v === 0) v = int(r, lo, hi);
  return v;
};

/** Son → matn: butun bo'lsa butun, aks holda kasr ko'rinishi (a/b) yoki o'nli. */
export const num = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000));

/**
 * Bitta to'g'ri javobli savol: to'g'ri qiymat + chalg'ituvchilar (takrorlar va to'g'ri javobga tenglari tashlanadi,
 * yetmasa ±qadam bilan to'ldiriladi), keyin aralashtiriladi.
 */
export function mcq(r: Rng, q: { prompt: string; correct: string; distractors: string[]; explanation: string; topic: string; fill?: (k: number) => string }): SeedQuestion {
  const seen = new Set([q.correct]);
  const ds: string[] = [];
  for (const d of q.distractors) if (!seen.has(d)) (seen.add(d), ds.push(d));
  let k = 1;
  while (ds.length < 3) {
    const extra = q.fill ? q.fill(k) : `${q.correct}${'′'.repeat(k)}`;
    k++;
    if (!seen.has(extra)) (seen.add(extra), ds.push(extra));
  }
  const options = [q.correct, ...ds.slice(0, 3)];
  // Fisher–Yates
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { type: 'single', prompt: q.prompt, options, correct: 'abcd'[options.indexOf(q.correct)], explanation: q.explanation, topic: q.topic };
}

/** Raqamli javob (SAT «student-produced response» yoki qisqa javob). */
export const shortQ = (q: { prompt: string; answer: string | string[]; explanation: string; topic: string }): SeedQuestion => ({ type: 'short', prompt: q.prompt, correct: q.answer, explanation: q.explanation, topic: q.topic });

/** Generatorlarni aylantirib n ta savol tuzadi (har mavzudan navbat bilan). */
export function build(r: Rng, gens: { topic: string; make: ((r: Rng) => SeedQuestion)[] }[], n: number, only?: string): SeedQuestion[] {
  const pool = only ? gens.filter((g) => g.topic === only) : gens;
  const out: SeedQuestion[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < n && guard++ < n * 50) {
    const g = pool[out.length % pool.length];
    const q = pick(r, g.make)(r);
    if (seen.has(q.prompt)) continue;
    seen.add(q.prompt);
    out.push(q);
  }
  return out;
}
