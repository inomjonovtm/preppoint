/**
 * SAT Math v2 — savol shablonlari uchun umumiy vositalar (satMockMath.ts va satPracticeMath.ts shu yerdan foydalanadi).
 *
 * Shablon (Tpl) urug'li tasodif bilan qoralama (draft) yasaydi: savol matni (inglizcha, imtihon kabi), o'zbekcha yechim,
 * to'g'ri javob va umumiy xatolardan kelib chiqqan chalg'ituvchilar. Har qoralamada `verify` — javobning mustaqil
 * tekshiruvi (masalan, topilgan qiymatni tenglamaga qo'yish). `assemble()` qoralamalarni SeedQuestion ga aylantiradi:
 *  - son variantlari o'sish tartibida (SAT kabi), to'g'ri javob harfi A–D bo'yicha muvozanatlanadi;
 *  - SPR (short) javoblari uchun Bluebook qoidalari bo'yicha barcha qabul qilinadigan ko'rinishlar (3/4, 0.75, .75);
 *  - har savol uchun tekshiruv yozuvi CHECKS ga tushadi (scripts/check-sat-math.ts uni qayta tekshiradi).
 *
 * Bu fayl test emas: default eksport — bo'sh ro'yxat.
 */
import type { SeedQuestion, SeedTest } from '../types';
import { int, nz, pick, rng, type Rng } from '../gen';

export { int, nz, pick, rng };
export type { Rng };

export const T1 = 'Algebra: chiziqli tenglamalar';
export const T2 = 'Algebra: tengsizliklar va sistemalar';
export const T3 = 'Murakkab matematika: kvadrat va darajali funksiyalar';
export const T4 = "Ma'lumotlar tahlili: foiz, nisbat, statistika";
export const T5 = 'Geometriya va trigonometriya';
export type Topic = typeof T1 | typeof T2 | typeof T3 | typeof T4 | typeof T5;
export const TOPICS: Topic[] = [T1, T2, T3, T4, T5];
export const DOMAIN: Record<Topic, string> = {
  [T1]: 'algebra',
  [T2]: 'algebra',
  [T3]: 'advanced_math',
  [T4]: 'problem_solving',
  [T5]: 'geometry_trig',
};
export type Diff = 1 | 2 | 3;
export type Mode = 'mc' | 'spr';

/** Variant qiymati: son yoki (son, ko'rinish) — masalan { v: 8.66, t: '$5\\sqrt{3}$' }. */
export type V = number | { v: number; t: string };

/** Son javobli qoralama: MC (o'sish tartibidagi variantlar) yoki SPR bo'lishi mumkin. */
export interface NumDraft {
  kind: 'num';
  prompt: string;
  expl: string;
  ans: V;
  /** Umumiy xatolardan chalg'ituvchilar (ustuvorlik tartibida); to'g'ri javobga tenglari tashlanadi. */
  wrong: V[];
  /** Mustaqil tekshiruv natijasi (javob boshqa usul bilan tasdiqlangan). */
  verify: boolean;
  /** Variant ko'rinishi (standart: butun yoki \\frac). */
  fmt?: (v: number) => string;
  /** Chalg'ituvchi yetmasa to'ldirish qadami. */
  step?: number;
  /** true — to'g'ri javob butun bo'lsa ham kasr chalg'ituvchilar qoldiriladi. */
  keepFrac?: boolean;
}
/** Matnli variantlar (ifoda, nuqta, talqin): tartib erkin. */
export interface TxtDraft {
  kind: 'txt';
  prompt: string;
  expl: string;
  correct: string;
  wrong: string[];
  verify: boolean;
  /** Har chalg'ituvchi haqiqatan noto'g'ri ekanining tekshiruvi. */
  wrongOk?: boolean[];
}
export type Draft = NumDraft | TxtDraft;

export interface Tpl {
  id: string;
  topic: Topic;
  diff: Diff;
  /** Qo'llab-quvvatlanadigan turlar (birinchisi — afzal). */
  modes: Mode[];
  make: (r: Rng, mode: Mode) => Draft;
}
export const tpl = (id: string, topic: Topic, diff: Diff, modes: Mode[], make: Tpl['make']): Tpl => ({ id, topic, diff, modes, make });

// ───────────────────────────── Sonlar va ko'rinish ─────────────────────────────

const EPS = 1e-9;
export const eq = (a: number, b: number) => Math.abs(a - b) < EPS * Math.max(1, Math.abs(a), Math.abs(b));
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** Son → [surat, maxraj] (maxraj ≤ 1000) yoki null. */
export function toFrac(v: number): [number, number] | null {
  for (let q = 1; q <= 1000; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9) return [p, q];
  }
  return null;
}
/** Oddiy son yozuvi: butun yoki 4 xonagacha o'nli. */
export const dec = (v: number) => {
  const s = (Math.round(v * 10000) / 10000).toString();
  return s === '-0' ? '0' : s;
};
/** LaTeX: butun, \\frac{p}{q} yoki o'nli (qavssiz, $ siz). */
export function tex(v: number): string {
  const f = toFrac(v);
  if (!f) return dec(v);
  const [p, q] = f;
  if (q === 1) return Math.abs(p) >= 10000 ? bigTex(p) : String(p);
  return `${p < 0 ? '-' : ''}\\frac{${Math.abs(p)}}{${q}}`;
}
/** Oddiy matn: «3/4» yoki «12». */
export function plainFrac(v: number): string {
  const f = toFrac(v);
  if (!f) return dec(v);
  return f[1] === 1 ? String(f[0]) : `${f[0]}/${f[1]}`;
}
/** Manfiy sonni qavsga oladi (o'rniga qo'yish uchun). */
export const par = (v: number) => (v < 0 ? `(${tex(v)})` : tex(v));
/** Pul: \$12 yoki \$12.50 (matnda; rich.ts \$ ni dollar belgisiga aylantiradi). */
export const usd = (v: number) => `\\$${Number.isInteger(v) ? v.toLocaleString('en-US') : v.toFixed(2)}`;
/** Katta sonlar vergul bilan (matn uchun): 12,600. KaTeX ichida {,} ishlatiladi. */
export const big = (v: number) => v.toLocaleString('en-US');
export const bigTex = (v: number) => v.toLocaleString('en-US').replace(/,/g, '{,}');

/** Ko'phad: [a, b, c] → «ax^2 + bx + c» (nol hadlar tashlanadi, 1 koeffitsient yozilmaydi). */
export function poly(cs: number[], v = 'x'): string {
  const n = cs.length - 1;
  let s = '';
  cs.forEach((c, i) => {
    if (c === 0) return;
    const p = n - i;
    const mono = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
    const abs = Math.abs(c);
    const coef = p > 0 && abs === 1 ? '' : tex(abs);
    if (!s) s = (c < 0 ? '-' : '') + coef + mono;
    else s += (c < 0 ? ' - ' : ' + ') + coef + mono;
  });
  return s || '0';
}
export const lin = (a: number, b: number, v = 'x') => poly([a, b], v);
/** «+ 5» / «- 5» (birinchi bo'lmagan had). */
export const sgn = (b: number) => (b < 0 ? `- ${tex(-b)}` : `+ ${tex(b)}`);
/** (x - p) ko'rinishidagi ko'paytuvchi. */
export const fac = (p: number, v = 'x') => (p === 0 ? v : `(${v} ${sgn(-p)})`);
/** Ko'phad qiymati. */
export const pv = (cs: number[], x: number) => cs.reduce((s, c) => s * x + c, 0);

// ───────────────────────────── Tekshiruv yordamchilari ─────────────────────────────

const SAMPLES = [-2.37, -0.61, 0.73, 1.91, 3.29];
/** Ikki funksiya bir xilmi (bir nechta nuqtada). */
export const same = (f: (x: number) => number, g: (x: number) => number) => SAMPLES.every((x) => eq(f(x), g(x)));
/** Ifoda variantlari: to'g'ri variant haqiqatga teng, chalg'ituvchilar teng emas. */
export function fx(truth: (x: number) => number, correct: (x: number) => number, wrongs: ((x: number) => number)[]): { verify: boolean; wrongOk: boolean[] } {
  return { verify: same(truth, correct), wrongOk: wrongs.map((w) => !same(truth, w)) };
}
/** Ikki o'zgaruvchili ifodalar uchun. */
export function fxy(truth: (x: number, y: number) => number, correct: (x: number, y: number) => number, wrongs: ((x: number, y: number) => number)[]): { verify: boolean; wrongOk: boolean[] } {
  const pts = [[1.3, -0.7], [2.9, 1.7], [-1.1, 2.3]];
  const s = (f: (x: number, y: number) => number) => pts.every(([x, y]) => eq(truth(x, y), f(x, y)));
  return { verify: s(correct), wrongOk: wrongs.map((w) => !s(w)) };
}

/** Son javobli qoralama. */
export const num = (d: Omit<NumDraft, 'kind'>): NumDraft => ({ kind: 'num', ...d });
/** Matnli qoralama. */
export const txt = (d: Omit<TxtDraft, 'kind'>): TxtDraft => ({ kind: 'txt', ...d });

// ───────────────────────────── SPR ko'rinishlari ─────────────────────────────

/**
 * SPR qabul qilinadigan ko'rinishlar (docs/EXAM_FORMATS.md §1.3): musbat — 5 belgigacha, manfiy — 6.
 * Kasr; aniq o'nli; sig'masa — 4-xonada kesilgan va yaxlitlangan o'nli (0 bilan va 0 siz).
 * 2/3 → ['2/3', '.6666', '.6667', '0.666', '0.667'].
 */
export function sprForms(v: number): string[] {
  const neg = v < 0;
  const lim = neg ? 6 : 5;
  const a = Math.abs(v);
  const sign = neg ? '-' : '';
  const out: string[] = [];
  const add = (s: string) => {
    if (s.length <= lim && !out.includes(s)) out.push(s);
  };
  const f = toFrac(v);
  if (f && f[1] === 1) return [String(f[0])];
  if (f) add(`${f[0]}/${f[1]}`);
  let q = f ? f[1] : 0;
  while (q && q % 2 === 0) q /= 2;
  while (q && q % 5 === 0) q /= 5;
  const exact = f !== null && q === 1;
  const ip = Math.floor(a);
  for (const lead of ip === 0 ? ['0', ''] : [String(ip)]) {
    const room = lim - sign.length - lead.length - 1;
    if (exact) {
      const s = a.toFixed(10).replace(/0+$/, '');
      const body = lead === '' ? s.slice(1) : s;
      if (sign.length + body.length <= lim) {
        add(sign + body);
        continue;
      }
    }
    if (room < 1) continue;
    const k = 10 ** room;
    for (const x of [Math.floor(a * k + 1e-9) / k, Math.round(a * k) / k]) {
      let s = x.toFixed(room);
      if (lead === '') s = s.replace(/^0/, '');
      add(sign + s);
    }
  }
  if (!out.length) out.push(dec(v));
  return out;
}

// ───────────────────────────── Tekshiruv reyestri ─────────────────────────────

export interface CheckRec {
  id: string;
  topic: Topic;
  diff: Diff;
  mode: Mode;
  /** Son javob (agar bor bo'lsa) — SPR / MC tekshiruvi uchun. */
  truth: number | null;
  /** MC: variantlarning son qiymatlari (son javobli savollarda). */
  values: number[] | null;
  problems: string[];
  fillers: number;
}
/** Savol matni → tekshiruv yozuvi. */
export const CHECKS = new Map<string, CheckRec>();
/** Barcha fayllar bo'yicha takrorlanmas savol matnlari. */
const SEEN = new Set<string>();

const valOf = (x: V) => (typeof x === 'number' ? x : x.v);
const showOf = (x: V, fmt?: (v: number) => string) => (typeof x === 'number' ? `$${fmt ? fmt(x) : tex(x)}$` : x.t);

function lint(text: string, where: string, out: string[]) {
  if (/undefined|NaN|Infinity|\[object/.test(text)) out.push(`${where}: buzilgan qiymat`);
  if (/\+ -|- -|\+ \+/.test(text)) out.push(`${where}: ishora takrori`);
  const dollars = (text.replace(/\\\$/g, '').match(/\$/g) ?? []).length;
  if (dollars % 2) out.push(`${where}: $ juft emas`);
  if (/\p{Extended_Pictographic}/u.test(text)) out.push(`${where}: emoji`);
}

export interface Pending {
  tpl: Tpl;
  mode: Mode;
  draft: Draft;
  scored?: boolean;
}

/** Shablondan bitta qoralama: takrorlanmas matn chiqquncha qayta urinadi. */
export function draw(t: Tpl, r: Rng, mode: Mode, scored = true): Pending {
  if (!t.modes.includes(mode)) mode = t.modes[0];
  for (let i = 0; i < 60; i++) {
    const draft = t.make(r, mode);
    if (!draft.prompt || SEEN.has(draft.prompt)) continue;
    if (mode === 'spr' && (draft.kind !== 'num' || typeof draft.ans !== 'number')) continue;
    // MC son variantlari: to'g'ri javobdan farqli chalg'ituvchi yetarli bo'lishi kerak
    SEEN.add(draft.prompt);
    return { tpl: t, mode, draft, scored };
  }
  throw new Error(`Shablon ${t.id}: takrorlanmas savol chiqmadi`);
}

type Letter = 'a' | 'b' | 'c' | 'd';
const LETTERS: Letter[] = ['a', 'b', 'c', 'd'];
export type LetterCount = Record<Letter, number>;
export const newCount = (): LetterCount => ({ a: 0, b: 0, c: 0, d: 0 });

interface NumPlan {
  below: number[];
  above: number[];
}
function numCandidates(d: NumDraft): { ans: number; cands: V[] } {
  const ans = valOf(d.ans);
  const intAns = Number.isInteger(ans) && !d.keepFrac;
  const cands: V[] = [];
  for (const w0 of d.wrong) {
    // javob butun bo'lsa, kasr chiqqan xato natija yaxlitlanadi (o'quvchi kalkulyator natijasini yaxlitlagandek)
    const w: V = intAns && typeof w0 === 'number' && Number.isFinite(w0) && !Number.isInteger(w0) ? Math.round(w0) : w0;
    const v = valOf(w);
    if (!Number.isFinite(v) || eq(v, ans)) continue;
    if (intAns && typeof w === 'number' && Math.abs(v) > 50 * Math.max(10, Math.abs(ans))) continue;
    if (cands.some((c) => eq(valOf(c), v))) continue;
    if (typeof w !== 'number' && cands.some((c) => typeof c !== 'number' && c.t === w.t)) continue;
    cands.push(w);
  }
  return { ans, cands };
}
function feasible(p: Pending): number[] {
  if (p.mode === 'spr') return [];
  const d = p.draft;
  if (d.kind === 'txt') return [0, 1, 2, 3];
  const { ans, cands } = numCandidates(d);
  const below = cands.filter((c) => valOf(c) < ans).length;
  const above = cands.length - below;
  const ok = [0, 1, 2, 3].filter((k) => below >= k && above >= 3 - k);
  return ok.length ? ok : [0, 1, 2, 3];
}

function finalize(p: Pending, target: number): SeedQuestion {
  const { tpl: t, mode, draft: d } = p;
  const problems: string[] = [];
  if (!d.verify) problems.push('mustaqil tekshiruv (verify) muvaffaqiyatsiz');
  lint(d.prompt, 'savol', problems);
  lint(d.expl, 'izoh', problems);
  const base = { prompt: d.prompt, explanation: d.expl, topic: t.topic, domain: DOMAIN[t.topic], difficulty: t.diff, ...(p.scored === false ? { scored: false } : {}) };
  let q: SeedQuestion;
  let truth: number | null = null;
  let values: number[] | null = null;
  let fillers = 0;
  if (mode === 'spr') {
    if (d.kind !== 'num' || typeof d.ans !== 'number') throw new Error(`${t.id}: SPR faqat son javobli qoralamada`);
    truth = d.ans;
    q = { type: 'short', ...base, correct: sprForms(d.ans) };
  } else if (d.kind === 'txt') {
    const ws = [...new Set(d.wrong)].filter((w) => w !== d.correct);
    if (ws.length < 3) problems.push("matnli chalg'ituvchilar 3 tadan kam");
    (d.wrongOk ?? []).forEach((ok, i) => !ok && problems.push(`${i + 1}-chalg'ituvchi ham to'g'ri chiqdi`));
    const opts = ws.slice(0, 3);
    opts.splice(target, 0, d.correct);
    q = { type: 'single', ...base, options: opts, correct: LETTERS[target] };
  } else {
    const { ans, cands } = numCandidates(d);
    truth = ans;
    const below = cands.filter((c) => valOf(c) < ans);
    const above = cands.filter((c) => valOf(c) > ans);
    const pickB = below.slice(0, target);
    const pickA = above.slice(0, 3 - target);
    const a = Math.abs(ans);
    const step = d.step ?? (Number.isInteger(ans) ? (a < 20 ? 1 : a < 60 ? 2 : a < 200 ? 5 : a < 1000 ? 10 : 100) : 1 / (toFrac(ans)?.[1] ?? 10));
    const used = [ans, ...cands.map(valOf)];
    let k = 1;
    while (pickB.length < target) {
      const v = ans - step * k++;
      if (!used.some((u) => eq(u, v))) (pickB.push(v), fillers++);
    }
    k = 1;
    while (pickA.length < 3 - target) {
      const v = ans + step * k++;
      if (!used.some((u) => eq(u, v))) (pickA.push(v), fillers++);
    }
    if (fillers && typeof d.ans !== 'number') problems.push("ko'rinishli javobga to'ldiruvchi chalg'ituvchi qo'shildi");
    const all = [...pickB, d.ans, ...pickA].sort((x, y) => valOf(x) - valOf(y));
    values = all.map(valOf);
    const opts = all.map((x) => showOf(x, d.fmt));
    if (new Set(opts).size !== 4) problems.push('variantlar takrorlangan');
    const idx = all.indexOf(d.ans);
    q = { type: 'single', ...base, options: opts, correct: LETTERS[idx] };
  }
  CHECKS.set(d.prompt, { id: t.id, topic: t.topic, diff: t.diff, mode, truth, values, problems, fillers });
  return q;
}

/**
 * Qoralamalarni savollarga aylantiradi. MC to'g'ri javob harflari: avval imkoni kam savollar, so'ng
 * umumiy (fayl bo'yicha) va test ichidagi hisob eng kam harf tanlanadi.
 */
export function assemble(ps: Pending[], total: LetterCount): SeedQuestion[] {
  const local = newCount();
  const targets = new Map<number, number>();
  const order = ps.map((p, i) => ({ i, f: feasible(p) })).filter((x) => x.f.length).sort((a, b) => a.f.length - b.f.length || a.i - b.i);
  for (const { i, f } of order) {
    const best = [...f].sort((x, y) => total[LETTERS[x]] + local[LETTERS[x]] * 2 - (total[LETTERS[y]] + local[LETTERS[y]] * 2) || x - y)[0];
    targets.set(i, best);
    total[LETTERS[best]]++;
    local[LETTERS[best]]++;
  }
  return ps.map((p, i) => finalize(p, targets.get(i) ?? 0));
}

/** Aralashtirish (urug'li). */
export function shuffle<T>(r: Rng, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ───────────────────────────── Kontekst nomlari ─────────────────────────────

export const NAMES = ['Aziz', 'Malika', 'Dilnoza', 'Sardor', 'Kamola', 'Jasur', 'Nodira', 'Timur', 'Elena', 'Marcus', 'Priya', 'Omar', 'Laylo', 'Bekzod', 'Sofia', 'Daniel'];

const empty: SeedTest[] = [];
export default empty;
