import { speakingOptionsProblem, writingOptionsProblem, type SpeakingOptions } from '@marra/shared';
import { VARIANT_LABEL, type EQ, type ES, type ET } from './model';

/**
 * Imtihon andozasi (blueprint) — apps/server/prisma/content/blueprints.ts qoidalarining admin nusxasi
 * (u fayl seed turlariga bog'langan, shuning uchun bu yerda muharrir daraxti uchun qayta yozilgan).
 * Faqat to'liq mock (kind = mock, nomida «(qisqa)» yo'q) tekshiriladi. Nashrni to'xtatmaydi — server ham to'xtatmaydi.
 * Qoidalar o'zgarsa, ikkala faylni birga yangilang.
 */

export interface BpIssue {
  text: string;
  /** Blok kaliti — bosilganda shu blokka o'tadi. */
  sk?: string;
  /** Savol kaliti. */
  qk?: string;
  /** Test sozlamalari. */
  test?: boolean;
  /** Eslatma (ogohlantirish), xato emas. */
  soft?: boolean;
}
export interface BpReport {
  /** «SAT», «IELTS», «CEFR», «Milliy · matematika» yoki null (tekshirilmaydi). */
  name: string | null;
  /** Nima uchun tekshirilmaydi (name = null bo'lsa). */
  skip?: string;
  issues: BpIssue[];
}

interface PartSpec {
  label: string;
  count: number;
  kinds: { type: string; options?: number }[];
  ranges?: { from: number; to: number; type: string; options?: number }[];
}

// ───────────── Andozalar (server bilan bir xil) ─────────────
export const SAT_DOMAINS = {
  rw: ['craft_structure', 'information_ideas', 'standard_conventions', 'expression_ideas'],
  math: ['algebra', 'advanced_math', 'problem_solving', 'geometry_trig'],
} as const;
export const DOMAIN_LABEL: Record<string, string> = {
  craft_structure: 'Craft and Structure',
  information_ideas: 'Information and Ideas',
  standard_conventions: 'Standard English Conventions',
  expression_ideas: 'Expression of Ideas',
  algebra: 'Algebra',
  advanced_math: 'Advanced Math',
  problem_solving: 'Problem-Solving and Data Analysis',
  geometry_trig: 'Geometry and Trigonometry',
};

const SAT = {
  modules: [
    { key: 'rw', module: 1, questions: 27, pretest: 2, minutes: 32, breakAfter: 0 },
    { key: 'rw', module: 2, questions: 27, pretest: 2, minutes: 32, breakAfter: 10 },
    { key: 'math', module: 1, questions: 22, pretest: 2, minutes: 35, breakAfter: 0 },
    { key: 'math', module: 2, questions: 22, pretest: 2, minutes: 35, breakAfter: 0 },
  ],
  totalMinutes: 134,
  mathSingleShare: [0.6, 0.9] as [number, number],
};

const IELTS = {
  order: ['listening', 'reading', 'writing', 'speaking'],
  listening: { parts: 4, perPart: 10, audioPlays: 1, minutes: [30, 40] as [number, number] },
  reading: { passages: 3, questions: 40, minutes: 60 },
  writing: { minutes: 60, tasks: [{ task: '1', minWords: 150 }, { task: '2', minWords: 250 }] },
  speaking: { part1: [4, 12] as [number, number], part2: 1, part3: [3, 8] as [number, number], part2Prep: 60, part2Speak: 120 },
};

const CEFR = {
  order: ['listening', 'reading', 'writing', 'speaking'],
  listening: {
    minutes: 45,
    audioPlays: 2,
    parts: [
      { label: '1-qism', count: 8, kinds: [{ type: 'single', options: 3 }] },
      { label: '2-qism', count: 6, kinds: [{ type: 'short' }] },
      { label: '3-qism', count: 4, kinds: [{ type: 'single', options: 6 }] },
      { label: '4-qism', count: 5, kinds: [{ type: 'single', options: 8 }] },
      { label: '5-qism', count: 6, kinds: [{ type: 'single', options: 3 }] },
      { label: '6-qism', count: 6, kinds: [{ type: 'short' }] },
    ] as PartSpec[],
  },
  reading: {
    minutes: 60,
    parts: [
      { label: '1-qism', count: 6, kinds: [{ type: 'short' }] },
      { label: '2-qism', count: 8, kinds: [{ type: 'single', options: 10 }] },
      { label: '3-qism', count: 6, kinds: [{ type: 'single', options: 8 }] },
      { label: '4-qism', count: 9, kinds: [], ranges: [{ from: 1, to: 4, type: 'single', options: 4 }, { from: 5, to: 9, type: 'tfng' }] },
      { label: '5-qism', count: 6, kinds: [], ranges: [{ from: 1, to: 4, type: 'short' }, { from: 5, to: 6, type: 'single', options: 4 }] },
    ] as PartSpec[],
  },
  writing: { minutes: 60, tasks: ['1.1', '1.2', '2'] },
  speaking: {
    minutes: [10, 20] as [number, number],
    questions: [
      { part: '1.1', prepSec: 0, speakSec: 30 },
      { part: '1.1', prepSec: 0, speakSec: 30 },
      { part: '1.1', prepSec: 0, speakSec: 30 },
      { part: '1.2', prepSec: 0, speakSec: 45, images: 2 },
      { part: '1.2', prepSec: 0, speakSec: 30 },
      { part: '1.2', prepSec: 0, speakSec: 30 },
      { part: '2', prepSec: 60, speakSec: 120, images: 1 },
      { part: '3', prepSec: 60, speakSec: 120, table: true },
    ] as { part: string; prepSec: number; speakSec: number; images?: number; table?: boolean }[],
  },
};

/** Speaking qismi uchun andoza vaqtlari (muharrir qism tanlanganda taklif qiladi). */
export function speakingDefaults(exam: string, part: string): { prepSec: number; speakSec: number } {
  if (exam === 'cefr') return part === '2' || part === '3' ? { prepSec: 60, speakSec: 120 } : { prepSec: 0, speakSec: 30 };
  if (part === '2') return { prepSec: IELTS.speaking.part2Prep, speakSec: IELTS.speaking.part2Speak };
  return { prepSec: 0, speakSec: part === '3' ? 60 : 30 };
}
/** Writing topshirig'i uchun so'z chegaralari (andoza). */
export function writingDefaults(exam: string, task: string): { minWords?: number; maxWords?: number } {
  if (exam === 'cefr') return task === '1.1' ? { minWords: 50 } : task === '1.2' ? { minWords: 120, maxWords: 150 } : { minWords: 180, maxWords: 200 };
  if (exam === 'ielts') return { minWords: task === '1' ? 150 : 250 };
  return {};
}

type MilliyTask = 'Y1' | 'Y2' | 'Oab' | 'O1' | 'O2';
interface MilliySpec {
  tasks: number;
  minutes: number | [number, number];
  ranges: [number, number, MilliyTask][];
}
const STD: [number, number, MilliyTask][] = [
  [1, 32, 'Y1'],
  [33, 35, 'Y2'],
  [36, 45, 'Oab'],
];
const MILLIY: Record<string, MilliySpec> = {
  matematika: { tasks: 45, minutes: 150, ranges: STD },
  'ona-tili': { tasks: 45, minutes: 180, ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 44, 'Oab'], [45, 45, 'O2']] },
  'rus-tili': { tasks: 45, minutes: 180, ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 44, 'Oab'], [45, 45, 'O2']] },
  tarix: { tasks: 45, minutes: 90, ranges: STD },
  kimyo: { tasks: 43, minutes: [100, 80], ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 40, 'O1'], [41, 43, 'O2']] },
  biologiya: { tasks: 43, minutes: [100, 80], ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 40, 'O1'], [41, 43, 'O2']] },
  fizika: { tasks: 45, minutes: 150, ranges: STD },
  geografiya: { tasks: 45, minutes: 150, ranges: STD },
  huquq: { tasks: 45, minutes: 90, ranges: [[1, 35, 'Y1'], [36, 45, 'O1']] },
};

// ───────────── Yordamchilar ─────────────
const TYPE_UZ: Record<string, string> = { single: 'bitta javob', multi: 'bir nechta', tfng: 'T/F/NG', ynng: 'Y/N/NG', short: 'qisqa javob', matching: 'moslashtirish', writing: 'writing', speaking: 'speaking' };
const optCount = (q: EQ) => (Array.isArray(q.options) ? q.options.length : -1);
const fits = (q: EQ, k: { type: string; options?: number }) => q.type === k.type && (k.options === undefined || optCount(q) === k.options);
const kindText = (k: { type: string; options?: number }) => (k.options ? `${TYPE_UZ[k.type] ?? k.type} (${k.options} variant)` : TYPE_UZ[k.type] ?? k.type);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const minutesOf = (g: ES[]) => sum(g.map((s) => s.minutes ?? 0));
const skillOf = (s: ES) => s.skill ?? s.scoreKey;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const SKILL_T: Record<string, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };

/** Bosqichlar: bir xil stage — bitta guruh, stage yo'q — alohida (server bilan bir xil). */
function groups(t: ET): ES[][] {
  const out = new Map<string, ES[]>();
  t.sections.forEach((s) => {
    const k = s.stage === null ? `x${s._k}` : `s${s.stage}`;
    out.set(k, [...(out.get(k) ?? []), s]);
  });
  return [...out.values()];
}

class Out {
  issues: BpIssue[] = [];
  constructor(private prefix: string) {}
  err(text: string, at: { sk?: string; qk?: string; test?: boolean } = {}) {
    this.issues.push({ text: `${this.prefix}: ${text}`, ...at });
  }
  warn(text: string, at: { sk?: string; qk?: string; test?: boolean } = {}) {
    this.issues.push({ text: `${this.prefix}: ${text}`, ...at, soft: true });
  }
}

/** «27 o'rniga 25 savol» — kerak / bor. */
const vs = (want: number | string, have: number | string, unit: string) => `${want} o'rniga ${have} ${unit}`;

function checkParts(o: Out, where: string, sections: ES[], parts: PartSpec[]) {
  if (sections.length !== parts.length) o.err(`${where} ${vs(parts.length, sections.length, "qism (blok)")}`, { sk: sections[0]?._k });
  parts.forEach((p, i) => {
    const s = sections[i];
    if (!s) return;
    if (s.questions.length !== p.count) o.err(`${where} ${p.label} ${vs(p.count, s.questions.length, 'savol')}`, { sk: s._k });
    s.questions.forEach((q, j) => {
      const n = j + 1;
      const r = p.ranges?.find((x) => n >= x.from && n <= x.to);
      const allowed = r ? [r] : p.kinds;
      if (allowed.length && !allowed.some((k) => fits(q, k)))
        o.err(`${where} ${p.label}, ${n}-savol ${allowed.map(kindText).join(' yoki ')} bo'lsin (hozir: ${TYPE_UZ[q.type] ?? q.type}${optCount(q) >= 0 ? `, ${optCount(q)} variant` : ''})`, { qk: q._k });
    });
  });
}

function checkOrder(o: Out, order: string[], gs: ES[][]) {
  const seq = gs.map((g) => skillOf(g[0]));
  if (seq.join(',') !== order.join(','))
    o.err(`bosqichlar tartibi ${order.map((x) => SKILL_T[x]).join(' → ')} bo'lsin (hozir: ${seq.map((x) => (x ? SKILL_T[x] ?? x : "ko'nikmasiz")).join(' → ') || "bo'sh"})`, { sk: gs[0]?.[0]?._k });
  for (const g of gs) if (new Set(g.map(skillOf)).size > 1) o.err(`bitta bosqichda turli ko'nikmalar: ${g.map((s) => s.title).join(', ')}`, { sk: g[0]._k });
}
const bySkill = (gs: ES[][], skill: string) => gs.find((g) => skillOf(g[0]) === skill) ?? [];

// ───────────── SAT ─────────────
function checkSat(t: ET, o: Out) {
  if (t.format !== 'sat_adaptive') o.err("format «SAT adaptiv» bo'lsin", { test: true });
  const gs = groups(t);
  if (gs.length !== 4) o.err(`4 ta bosqich kerak (RW 1, RW 2, Math 1, Math 2) — ${vs(4, gs.length, 'bosqich')}`, { test: true });
  SAT.modules.forEach((m, i) => {
    const g = gs[i];
    if (!g) return;
    const where = `${m.key === 'rw' ? 'RW' : 'Math'} modul ${m.module}`;
    const variants = m.module === 2 ? (['easy', 'hard'] as const) : ([null] as const);
    for (const v of variants) {
      const secs = g.filter((s) => s.variant === v);
      const label = v ? `${where} (${VARIANT_LABEL[v].toLowerCase()})` : where;
      if (!secs.length) {
        o.err(`${label} bloki yo'q`, { sk: g[0]._k });
        continue;
      }
      const sk = secs[0]._k;
      if (secs.some((s) => s.scoreKey !== m.key)) o.err(`${label}: ball kaliti «${m.key === 'rw' ? 'Reading & Writing' : 'Math'}» bo'lsin`, { sk });
      const qs = secs.flatMap((s) => s.questions);
      if (qs.length !== m.questions) o.err(`${label} ${vs(m.questions, qs.length, 'savol')}`, { sk });
      const pre = qs.filter((q) => q.scored === false).length;
      if (pre !== m.pretest) o.err(`${label} ${vs(m.pretest, pre, 'pretest savol')}`, { sk });
      if (minutesOf(secs) !== m.minutes) o.err(`${label} ${vs(m.minutes, minutesOf(secs), 'daqiqa')}`, { sk });
      const brk = Math.max(0, ...secs.map((s) => s.breakAfter));
      if (m.breakAfter !== brk) o.err(`${label}: keyin ${m.breakAfter ? `${m.breakAfter} daqiqa tanaffus` : "tanaffus yo'q"} bo'lsin (hozir: ${brk})`, { sk });
      const domains: readonly string[] = SAT_DOMAINS[m.key as 'rw' | 'math'];
      const noDomain = qs.filter((q) => !q.domain || !domains.includes(q.domain));
      if (noDomain.length) o.err(`${label}: ${noDomain.length} ta savolda domen yo'q yoki boshqa bo'limniki`, { qk: noDomain[0]._k });
      const badType = qs.filter((q) => (m.key === 'rw' ? !fits(q, { type: 'single', options: 4 }) : !fits(q, { type: 'single', options: 4 }) && q.type !== 'short'));
      if (badType.length) o.err(`${label}: ${badType.length} ta savol ${m.key === 'rw' ? 'bitta javob (4 variant)' : 'bitta javob (4 variant) yoki qisqa javob (SPR)'} emas`, { qk: badType[0]._k });
      if (m.key === 'rw') {
        const odd = qs.filter((q) => {
          const w = q.prompt.split(/\s+/).filter(Boolean).length;
          return w < 25 || w > 200;
        });
        if (odd.length) o.warn(`${label}: ${odd.length} ta savol matni 25–150 so'zli emas`, { qk: odd[0]._k });
      }
      if (m.key === 'math' && qs.length) {
        const share = qs.filter((q) => q.type === 'single').length / qs.length;
        if (share < SAT.mathSingleShare[0] || share > SAT.mathSingleShare[1]) o.warn(`${label}: bitta javobli savollar ${Math.round(share * 100)}% (~75% kutiladi)`, { sk });
      }
    }
    if (m.module === 2 && g.some((s) => !s.variant)) o.err(`${where}: har blokda variant (oson yoki qiyin) bo'lsin`, { sk: g.find((s) => !s.variant)?._k });
    if (m.module === 1 && g.some((s) => s.variant)) o.err(`${where}: 1-modulda variant bo'lmaydi`, { sk: g.find((s) => s.variant)?._k });
  });
  if (t.minutes !== SAT.totalMinutes) o.warn(`test vaqti ${vs(SAT.totalMinutes, t.minutes, 'daqiqa')}`, { test: true });
}

// ───────────── IELTS ─────────────
const spk = (q: EQ) => q.options as SpeakingOptions | undefined;
function checkIelts(t: ET, o: Out) {
  const bp = IELTS;
  if (t.format !== 'sequential') o.err("format «Ketma-ket» bo'lsin", { test: true });
  if (t.variant !== 'academic' && t.variant !== 'general') o.err('IELTS turi (Academic yoki General) tanlanmagan', { test: true });
  const gs = groups(t);
  checkOrder(o, bp.order, gs);
  const L = bySkill(gs, 'listening');
  if (L.length !== bp.listening.parts) o.err(`Listening ${vs(bp.listening.parts, L.length, 'qism')}`, { sk: L[0]?._k });
  L.forEach((s, i) => {
    if (s.questions.length !== bp.listening.perPart) o.err(`Listening ${i + 1}-qism ${vs(bp.listening.perPart, s.questions.length, 'savol')}`, { sk: s._k });
    if (s.audioPlays !== bp.listening.audioPlays) o.err(`Listening ${i + 1}-qism: audio ${bp.listening.audioPlays} marta eshittirilsin (hozir: ${s.audioPlays})`, { sk: s._k });
    if (!s.passage?.body.trim()) o.err(`Listening ${i + 1}-qism: transkript yo'q (TTS uchun)`, { sk: s._k });
  });
  const lm = minutesOf(L);
  if (L.length && (lm < bp.listening.minutes[0] || lm > bp.listening.minutes[1])) o.err(`Listening ${vs(bp.listening.minutes.join('–'), lm, 'daqiqa')}`, { sk: L[0]._k });
  const R = bySkill(gs, 'reading');
  if (R.length !== bp.reading.passages) o.err(`Reading ${vs(bp.reading.passages, R.length, 'matn (blok)')}`, { sk: R[0]?._k });
  const rq = sum(R.map((s) => s.questions.length));
  if (rq !== bp.reading.questions) o.err(`Reading ${vs(bp.reading.questions, rq, 'savol')}`, { sk: R[0]?._k });
  if (R.length && minutesOf(R) !== bp.reading.minutes) o.err(`Reading ${vs(bp.reading.minutes, minutesOf(R), 'daqiqa')}`, { sk: R[0]._k });
  R.forEach((s, i) => !s.passage?.body.trim() && o.err(`Reading ${i + 1}-matn: passage yo'q`, { sk: s._k }));
  const W = bySkill(gs, 'writing');
  const wq = W.flatMap((s) => s.questions);
  if (W.length && minutesOf(W) !== bp.writing.minutes) o.err(`Writing ${vs(bp.writing.minutes, minutesOf(W), 'daqiqa')}`, { sk: W[0]._k });
  if (wq.length !== 2 || wq.some((q) => q.type !== 'writing')) o.err(`Writing: 2 ta writing savoli (Task 1, Task 2) kerak, hozir ${wq.length} ta`, { sk: W[0]?._k });
  bp.writing.tasks.forEach((task, i) => {
    const q = wq[i];
    if (!q) return;
    const w = q.options as { task?: unknown; minWords?: unknown } | undefined;
    if (String(w?.task) !== task.task) o.err(`Writing ${i + 1}-savol: topshiriq Task ${task.task} bo'lsin`, { qk: q._k });
    if (w?.minWords !== task.minWords) o.warn(`Writing Task ${task.task}: kamida ${task.minWords} so'z belgilansin`, { qk: q._k });
  });
  const S = bySkill(gs, 'speaking').flatMap((s) => s.questions);
  const part = (p: string) => S.filter((q) => String(spk(q)?.part) === p);
  const [p1, p2, p3] = [part('1'), part('2'), part('3')];
  const badS = S.find((q) => q.type !== 'speaking' || speakingOptionsProblem(q.options));
  if (badS) o.err('Speaking: har savol speaking turida, qism va vaqtlari bilan bo\'lsin', { qk: badS._k });
  if (p1.length < bp.speaking.part1[0] || p1.length > bp.speaking.part1[1]) o.err(`Speaking Part 1: ${bp.speaking.part1.join('–')} ta savol kerak, hozir ${p1.length}`, { qk: p1[0]?._k });
  if (p2.length !== bp.speaking.part2) o.err(`Speaking Part 2: bitta kartochka savoli kerak, hozir ${p2.length}`, { qk: p2[0]?._k });
  else {
    const so = spk(p2[0])!;
    if (so.prepSec !== bp.speaking.part2Prep || so.speakSec !== bp.speaking.part2Speak) o.err(`Speaking Part 2: tayyorlanish ${bp.speaking.part2Prep} s, gapirish ${bp.speaking.part2Speak} s bo'lsin`, { qk: p2[0]._k });
    if (!so.cue?.length) o.warn("Speaking Part 2: kartochka bandlari (cue) yo'q", { qk: p2[0]._k });
  }
  if (p3.length < bp.speaking.part3[0] || p3.length > bp.speaking.part3[1]) o.err(`Speaking Part 3: ${bp.speaking.part3.join('–')} ta savol kerak, hozir ${p3.length}`, { qk: p3[0]?._k });
}

// ───────────── CEFR ─────────────
function checkCefr(t: ET, o: Out) {
  const bp = CEFR;
  if (t.format !== 'sequential') o.err("format «Ketma-ket» bo'lsin", { test: true });
  const gs = groups(t);
  checkOrder(o, bp.order, gs);
  const L = bySkill(gs, 'listening');
  checkParts(o, 'Listening', L, bp.listening.parts);
  if (L.length && minutesOf(L) !== bp.listening.minutes) o.err(`Listening ${vs(bp.listening.minutes, minutesOf(L), 'daqiqa')}`, { sk: L[0]._k });
  L.forEach((s, i) => {
    if (s.audioPlays !== bp.listening.audioPlays) o.err(`Listening ${i + 1}-qism: audio ${bp.listening.audioPlays} marta eshittirilsin (hozir: ${s.audioPlays})`, { sk: s._k });
    if (!s.passage?.body.trim()) o.err(`Listening ${i + 1}-qism: transkript yo'q (TTS uchun)`, { sk: s._k });
  });
  const R = bySkill(gs, 'reading');
  checkParts(o, 'Reading', R, bp.reading.parts);
  if (R.length && minutesOf(R) !== bp.reading.minutes) o.err(`Reading ${vs(bp.reading.minutes, minutesOf(R), 'daqiqa')}`, { sk: R[0]._k });
  R.forEach((s, i) => !s.passage?.body.trim() && o.err(`Reading ${i + 1}-qism: passage yo'q`, { sk: s._k }));
  const W = bySkill(gs, 'writing');
  const wq = W.flatMap((s) => s.questions);
  if (W.length && minutesOf(W) !== bp.writing.minutes) o.err(`Writing ${vs(bp.writing.minutes, minutesOf(W), 'daqiqa')}`, { sk: W[0]._k });
  if (wq.length !== 3 || wq.some((q) => q.type !== 'writing')) o.err(`Writing: 3 ta writing savoli (1.1, 1.2, 2) kerak, hozir ${wq.length} ta`, { sk: W[0]?._k });
  bp.writing.tasks.forEach((task, i) => {
    const q = wq[i];
    if (!q) return;
    if (String((q.options as { task?: unknown } | undefined)?.task) !== task) o.err(`Writing ${i + 1}-savol: topshiriq ${task} bo'lsin`, { qk: q._k });
    const p = writingOptionsProblem(q.options);
    if (p) o.err(`Writing ${i + 1}-savol: ${p}`, { qk: q._k });
  });
  const S = bySkill(gs, 'speaking');
  const sq = S.flatMap((s) => s.questions);
  const ms = minutesOf(S);
  if (S.length && (ms < bp.speaking.minutes[0] || ms > bp.speaking.minutes[1])) o.err(`Speaking ${vs(bp.speaking.minutes.join('–'), ms, 'daqiqa')}`, { sk: S[0]._k });
  if (sq.length !== bp.speaking.questions.length) o.err(`Speaking ${vs(bp.speaking.questions.length, sq.length, 'savol')}`, { sk: S[0]?._k });
  bp.speaking.questions.forEach((spec, i) => {
    const q = sq[i];
    if (!q) return;
    const where = `Speaking ${i + 1}-savol`;
    if (q.type !== 'speaking') return void o.err(`${where}: speaking turida bo'lsin`, { qk: q._k });
    const p = speakingOptionsProblem(q.options);
    if (p) return void o.err(`${where}: ${p}`, { qk: q._k });
    const so = q.options as SpeakingOptions;
    if (so.part !== spec.part) o.err(`${where}: qism ${spec.part} bo'lsin (hozir: ${so.part})`, { qk: q._k });
    if (so.prepSec !== spec.prepSec || so.speakSec !== spec.speakSec) o.err(`${where}: ${spec.prepSec} / ${spec.speakSec} s o'rniga ${so.prepSec} / ${so.speakSec} s (tayyorlanish / gapirish)`, { qk: q._k });
    if (spec.images && (so.images?.length ?? 0) !== spec.images) o.err(`${where} ${vs(spec.images, so.images?.length ?? 0, 'rasm')}`, { qk: q._k });
    if (spec.table && (so.table?.for.length !== 3 || so.table?.against.length !== 3)) o.err(`${where}: FOR / AGAINST jadvali (3 + 3 band) kerak`, { qk: q._k });
  });
}

// ───────────── Milliy ─────────────
/** Topshiriqlar: a) / b) ochiq topshiriqlari ketma-ket ikki qisqa javobli savol sifatida sanaladi (bazada «sub» yo'q). */
function milliyTasks(qs: EQ[], spec: MilliySpec): EQ[][] {
  const tasks: EQ[][] = [];
  for (let i = 0; i < qs.length; i++) {
    const n = tasks.length + 1;
    const type = spec.ranges.find(([a, b]) => n >= a && n <= b)?.[2];
    if (type === 'Oab' && qs[i].type === 'short' && qs[i + 1]?.type === 'short') {
      tasks.push([qs[i], qs[i + 1]]);
      i++;
    } else tasks.push([qs[i]]);
  }
  return tasks;
}
function checkMilliy(t: ET, spec: MilliySpec, o: Out) {
  const two = Array.isArray(spec.minutes);
  const want = two ? 'sequential' : 'standard';
  if (t.format !== want) o.err(`format «${two ? 'Ketma-ket' : 'Oddiy'}» bo'lsin`, { test: true });
  const qs = t.sections.flatMap((s) => s.questions);
  const tasks = milliyTasks(qs, spec);
  if (tasks.length !== spec.tasks) o.err(vs(spec.tasks, tasks.length, 'topshiriq'), { test: true });
  const bad: { n: number; msg: string; qk: string }[] = [];
  tasks.forEach((task, i) => {
    const n = i + 1;
    const type = spec.ranges.find(([a, b]) => n >= a && n <= b)?.[2];
    if (!type) return;
    const q = task[0];
    const no = (msg: string) => bad.push({ n, msg, qk: q._k });
    if (type === 'Y1' && !(task.length === 1 && fits(q, { type: 'single', options: 4 }))) no('bitta javob (4 variant)');
    if (type === 'Y2' && !(task.length === 1 && q.type === 'matching')) no('moslashtirish');
    if (type === 'O1' && !(task.length === 1 && q.type === 'short')) no('qisqa javob');
    if (type === 'O2' && !(task.length === 1 && q.type === 'writing')) no('yozma javob (writing)');
    if (type === 'Oab' && !(task.length === 2 && task.every((x) => x.type === 'short'))) no('a) va b) — ikki qisqa javob');
  });
  // Bir xil xatoli ketma-ket topshiriqlar bitta qatorga jamlanadi.
  for (let i = 0; i < bad.length; ) {
    let j = i;
    while (j + 1 < bad.length && bad[j + 1].n === bad[j].n + 1 && bad[j + 1].msg === bad[i].msg) j++;
    o.err(`${bad[i].n === bad[j].n ? `${bad[i].n}-topshiriq` : `${bad[i].n}–${bad[j].n}-topshiriqlar`} ${bad[i].msg} bo'lsin`, { qk: bad[i].qk });
    i = j + 1;
  }
  if (two) {
    const [m1, m2] = spec.minutes as [number, number];
    const gs = groups(t);
    if (gs.length !== 2) o.err(`2 ta blok (bosqich) kerak: 1–40 (${m1} daq.) va 41–43 (${m2} daq.)`, { test: true });
    else {
      if (minutesOf(gs[0]) !== m1) o.err(`1-blok ${vs(m1, minutesOf(gs[0]), 'daqiqa')}`, { sk: gs[0][0]._k });
      if (minutesOf(gs[1]) !== m2) o.err(`2-blok ${vs(m2, minutesOf(gs[1]), 'daqiqa')}`, { sk: gs[1][0]._k });
      const first = sum(gs[0].map((s) => s.questions.length));
      const firstTasks = tasks.reduce((n, task, i) => (i < 40 ? n + task.length : n), 0);
      if (first !== firstTasks) o.err("1-blokda 1–40-topshiriqlar, 2-blokda 41–43 bo'lsin", { sk: gs[0][0]._k });
    }
  } else if (t.minutes !== spec.minutes) o.err(`vaqt ${vs(spec.minutes as number, t.minutes, 'daqiqa')}`, { test: true });
  const m = qs.find((q) => q.type === 'matching' && !(q.options && !Array.isArray(q.options) && 'left' in (q.options as object)));
  if (m) o.warn("moslashtirish variantlari chap / o'ng ro'yxat bo'lsin", { qk: m._k });
}

/** To'liq mockni imtihon andozasiga solishtiradi. `subjectSlug` — Milliy fani (AdminSubject.slug). */
export function checkBlueprint(t: ET, subjectSlug: string | undefined): BpReport {
  if (t.kind !== 'mock') return { name: null, skip: 'Andoza faqat to\'liq mock testlar uchun tekshiriladi', issues: [] };
  if (/\(qisqa\)/i.test(t.title)) return { name: null, skip: "Nomida «(qisqa)» bor — qisqartirilgan mock andozaga solishtirilmaydi", issues: [] };
  if (t.examCode === 'sat') {
    const o = new Out('SAT');
    checkSat(t, o);
    return { name: 'SAT', issues: o.issues };
  }
  if (t.examCode === 'ielts') {
    const o = new Out('IELTS');
    checkIelts(t, o);
    return { name: 'IELTS', issues: o.issues };
  }
  if (t.examCode === 'cefr') {
    const o = new Out('CEFR');
    checkCefr(t, o);
    return { name: 'CEFR', issues: o.issues };
  }
  if (!subjectSlug) return { name: null, skip: 'Fan yuklanmoqda…', issues: [] };
  const spec = MILLIY[subjectSlug];
  if (!spec)
    return subjectSlug === 'ingliz-tili'
      ? { name: null, skip: "Milliy «Ingliz tili» mocklari CEFR Multilevel sifatida yoziladi", issues: [] }
      : { name: null, skip: `Milliy «${subjectSlug}» fani uchun andoza yo'q`, issues: [] };
  const o = new Out(`Milliy ${cap(subjectSlug.replace(/-/g, ' '))}`);
  checkMilliy(t, spec, o);
  return { name: `Milliy · ${subjectSlug.replace(/-/g, ' ')}`, issues: o.issues };
}
