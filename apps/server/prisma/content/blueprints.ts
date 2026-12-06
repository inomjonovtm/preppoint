import { speakingOptionsProblem, writingOptionsProblem, type SpeakingOptions } from '@marra/shared';
import type { SeedQuestion, SeedSection, SeedTest } from './types';

/**
 * Imtihon blueprintlari — docs/EXAM_FORMATS.md («Implementation notes») bo'yicha 1:1 mocklar tuzilishi.
 * `checkBlueprint(test)` — mock (kind = mock, nomida «(qisqa)» yo'q) shu jadvalga mosligini tekshiradi:
 * bosqichlar, savollar soni (modul / qism bo'yicha), vaqtlar, adaptiv variantlar, savol turlari va variantlar soni,
 * Speaking taymerlari, Milliy topshiriqlar raqamlari bo'yicha turlari.
 * Ishlatish: `npx tsx scripts/check-content.ts prisma/content/<fayl>.ts` (yoki argumentsiz — barcha seed testlari).
 */

export interface BlueprintReport {
  blueprint: string | null;
  errors: string[];
  warnings: string[];
}

/** Bitta qism / modul talabi. */
interface PartSpec {
  label: string;
  count: number;
  /** Savol turi va variantlar soni: masalan { type: 'single', options: 3 }; bir nechta — har savol birortasiga mos. */
  kinds: { type: SeedQuestion['type']; options?: number }[];
  /** Savollar oralig'i bo'yicha turlar (1 dan, qism ichida): masalan CEFR Reading 4-qism 1–4 single, 5–9 tfng. */
  ranges?: { from: number; to: number; type: SeedQuestion['type']; options?: number }[];
}

// ───────────────────────────── Digital SAT ─────────────────────────────

export const SAT_DOMAINS = {
  rw: ['craft_structure', 'information_ideas', 'standard_conventions', 'expression_ideas'],
  math: ['algebra', 'advanced_math', 'problem_solving', 'geometry_trig'],
} as const;

export const SAT_BLUEPRINT = {
  format: 'sat_adaptive' as const,
  /** [ball kaliti, savollar, shundan pretest, daqiqa] — RW M1, RW M2 (easy + hard), tanaffus 10, Math M1, Math M2 (easy + hard). */
  modules: [
    { key: 'rw', module: 1, questions: 27, pretest: 2, minutes: 32 },
    { key: 'rw', module: 2, questions: 27, pretest: 2, minutes: 32, breakAfter: 10 },
    { key: 'math', module: 1, questions: 22, pretest: 2, minutes: 35 },
    { key: 'math', module: 2, questions: 22, pretest: 2, minutes: 35 },
  ],
  totalMinutes: 134,
  /** Math: ~75% single (4 variant), ~25% short (SPR). */
  mathSingleShare: [0.6, 0.9] as [number, number],
};

// ───────────────────────────── IELTS ─────────────────────────────

export const IELTS_BLUEPRINT = {
  format: 'sequential' as const,
  order: ['listening', 'reading', 'writing', 'speaking'] as const,
  listening: { parts: 4, perPart: 10, audioPlays: 1, minutes: [30, 40] as [number, number] },
  reading: { passages: 3, questions: 40, minutes: 60 },
  writing: { minutes: 60, tasks: [{ task: '1', minWords: 150 }, { task: '2', minWords: 250 }] },
  speaking: { part1: [4, 12] as [number, number], part2: 1, part3: [3, 8] as [number, number], part2Prep: 60, part2Speak: 120 },
};

// ───────────────────────────── CEFR Multilevel ─────────────────────────────

export const CEFR_BLUEPRINT = {
  format: 'sequential' as const,
  order: ['listening', 'reading', 'writing', 'speaking'] as const,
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
  /** Speaking: 8 savol — qism, tayyorlanish, gapirish (soniya), rasm soni, jadval. */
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

// ───────────────────────────── Milliy sertifikat ─────────────────────────────

/** Topshiriq turi: Y1 — single (4 variant); Y2 — matching; Oab — ikki short (a, b); O1 — short; O2 — writing. */
export type MilliyTaskType = 'Y1' | 'Y2' | 'Oab' | 'O1' | 'O2';
export interface MilliySpec {
  tasks: number;
  /** standard: bitta taymer; ikki blok (kimyo, biologiya) — sequential, [1-blok, 2-blok] daqiqa. */
  minutes: number | [number, number];
  ranges: [number, number, MilliyTaskType][];
}
const STD: [number, number, MilliyTaskType][] = [
  [1, 32, 'Y1'],
  [33, 35, 'Y2'],
  [36, 45, 'Oab'],
];
export const MILLIY_BLUEPRINT: Record<string, MilliySpec> = {
  matematika: { tasks: 45, minutes: 150, ranges: STD },
  'ona-tili': { tasks: 45, minutes: 180, ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 44, 'Oab'], [45, 45, 'O2']] },
  'rus-tili': { tasks: 45, minutes: 180, ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 44, 'Oab'], [45, 45, 'O2']] },
  tarix: { tasks: 45, minutes: 90, ranges: STD },
  kimyo: { tasks: 43, minutes: [100, 80], ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 40, 'O1'], [41, 43, 'O2']] },
  biologiya: { tasks: 43, minutes: [100, 80], ranges: [[1, 32, 'Y1'], [33, 35, 'Y2'], [36, 40, 'O1'], [41, 43, 'O2']] },
  fizika: { tasks: 45, minutes: 150, ranges: STD },
  geografiya: { tasks: 45, minutes: 150, ranges: STD },
  // huquq: 33–35 vaziyatli yopiq (single), 36–45 qisqa javob (a/b yo'q)
  huquq: { tasks: 45, minutes: 90, ranges: [[1, 35, 'Y1'], [36, 45, 'O1']] },
};

// ───────────────────────────── Tekshiruv ─────────────────────────────

const optCount = (q: SeedQuestion) => (Array.isArray(q.options) ? q.options.length : -1);
const fits = (q: SeedQuestion, k: { type: SeedQuestion['type']; options?: number }) => q.type === k.type && (k.options === undefined || optCount(q) === k.options);
const kindText = (k: { type: string; options?: number }) => (k.options ? `${k.type} (${k.options} variant)` : k.type);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Bosqichlar (bir xil stage — bitta guruh, stage yo'q — alohida), sort tartibida. */
function stageGroups(t: SeedTest): SeedSection[][] {
  const out = new Map<string, SeedSection[]>();
  t.sections.forEach((s, i) => {
    const k = s.stage === undefined ? `x${i}` : `s${s.stage}`;
    out.set(k, [...(out.get(k) ?? []), s]);
  });
  return [...out.values()];
}
const skillOf = (s: SeedSection) => s.skill ?? s.scoreKey;

function checkParts(where: string, sections: SeedSection[], parts: PartSpec[], errs: string[]) {
  if (sections.length !== parts.length) errs.push(`${where}: ${parts.length} ta qism (bo'lim) kerak, bor: ${sections.length}`);
  parts.forEach((p, i) => {
    const s = sections[i];
    if (!s) return;
    const qs = s.questions;
    if (qs.length !== p.count) errs.push(`${where} ${p.label}: ${p.count} ta savol kerak, bor: ${qs.length}`);
    qs.forEach((q, j) => {
      const n = j + 1;
      const r = p.ranges?.find((x) => n >= x.from && n <= x.to);
      const allowed = r ? [r] : p.kinds;
      if (allowed.length && !allowed.some((k) => fits(q, k))) errs.push(`${where} ${p.label} ${n}-savol: ${allowed.map(kindText).join(' yoki ')} bo'lsin (bor: ${q.type}${optCount(q) >= 0 ? `, ${optCount(q)} variant` : ''})`);
    });
  });
}

function checkOrder(t: SeedTest, order: readonly string[], groups: SeedSection[][], errs: string[]) {
  const seq = groups.map((g) => skillOf(g[0]));
  if (seq.join(',') !== order.join(',')) errs.push(`Bosqichlar tartibi ${order.join(' → ')} bo'lsin (bor: ${seq.map((x) => x ?? '?').join(' → ')})`);
  for (const g of groups) if (new Set(g.map(skillOf)).size > 1) errs.push(`Bitta bosqichda turli ko'nikmalar: ${g.map((s) => s.title).join(', ')}`);
}

const groupBySkill = (groups: SeedSection[][], skill: string) => groups.find((g) => skillOf(g[0]) === skill) ?? [];
const minutesOf = (g: SeedSection[]) => sum(g.map((s) => s.minutes ?? 0));

function checkSat(t: SeedTest, errs: string[], warns: string[]) {
  const bp = SAT_BLUEPRINT;
  if (t.format !== bp.format) errs.push(`format '${bp.format}' bo'lsin`);
  const groups = stageGroups(t);
  if (groups.length !== 4) errs.push(`4 ta bosqich kerak (RW M1, RW M2, Math M1, Math M2), bor: ${groups.length}`);
  bp.modules.forEach((m, i) => {
    const g = groups[i];
    if (!g) return;
    const where = `${m.key.toUpperCase()} ${m.module}-modul`;
    const variants = m.module === 2 ? (['easy', 'hard'] as const) : ([undefined] as const);
    for (const v of variants) {
      const secs = g.filter((s) => s.variant === v);
      const label = v ? `${where} (${v})` : where;
      if (!secs.length) {
        errs.push(`${label}: bo'lim yo'q`);
        continue;
      }
      if (secs.some((s) => s.scoreKey !== m.key)) errs.push(`${label}: scoreKey '${m.key}' bo'lsin`);
      const qs = secs.flatMap((s) => s.questions);
      if (qs.length !== m.questions) errs.push(`${label}: ${m.questions} ta savol kerak, bor: ${qs.length}`);
      const pre = qs.filter((q) => q.scored === false).length;
      if (pre !== m.pretest) errs.push(`${label}: ${m.pretest} ta sinov (scored: false) savoli kerak, bor: ${pre}`);
      if (minutesOf(secs) !== m.minutes) errs.push(`${label}: ${m.minutes} daqiqa kerak, bor: ${minutesOf(secs)}`);
      const brk = Math.max(0, ...secs.map((s) => s.breakAfter ?? 0));
      if ((m.breakAfter ?? 0) !== brk) errs.push(`${label}: breakAfter ${m.breakAfter ?? 0} bo'lsin (bor: ${brk})`);
      const domains: readonly string[] = SAT_DOMAINS[m.key as 'rw' | 'math'];
      qs.forEach((q, j) => {
        if (!q.domain || !domains.includes(q.domain)) errs.push(`${label} ${j + 1}-savol: domain ${domains.join(' | ')} bo'lsin`);
        if (m.key === 'rw' && !fits(q, { type: 'single', options: 4 })) errs.push(`${label} ${j + 1}-savol: single (4 variant) bo'lsin`);
        if (m.key === 'math' && !fits(q, { type: 'single', options: 4 }) && q.type !== 'short') errs.push(`${label} ${j + 1}-savol: single (4 variant) yoki short (SPR) bo'lsin`);
        if (m.key === 'rw') {
          const words = q.prompt.split(/\s+/).filter(Boolean).length;
          if (words < 25 || words > 200) warns.push(`${label} ${j + 1}-savol: matn ${words} so'z (RW: 25–150 so'zli matn + savol)`);
        }
      });
      if (m.key === 'math' && qs.length) {
        const share = qs.filter((q) => q.type === 'single').length / qs.length;
        if (share < bp.mathSingleShare[0] || share > bp.mathSingleShare[1]) warns.push(`${label}: single ulushi ${Math.round(share * 100)}% (~75% kutiladi)`);
      }
    }
    if (m.module === 2 && g.some((s) => !s.variant)) errs.push(`${where}: barcha bo'limlarda variant (easy | hard) bo'lsin`);
    if (m.module === 1 && g.some((s) => s.variant)) errs.push(`${where}: 1-modulda variant bo'lmaydi`);
  });
  if (t.minutes !== bp.totalMinutes) warns.push(`Test vaqti ${bp.totalMinutes} daqiqa bo'lsin (bor: ${t.minutes})`);
}

function checkIelts(t: SeedTest, errs: string[], warns: string[]) {
  const bp = IELTS_BLUEPRINT;
  if (t.format !== bp.format) errs.push(`format '${bp.format}' bo'lsin`);
  if (t.variant !== 'academic' && t.variant !== 'general') errs.push("variant 'academic' yoki 'general' bo'lsin");
  const groups = stageGroups(t);
  checkOrder(t, bp.order, groups, errs);
  const L = groupBySkill(groups, 'listening');
  if (L.length !== bp.listening.parts) errs.push(`Listening: ${bp.listening.parts} ta qism kerak, bor: ${L.length}`);
  L.forEach((s, i) => {
    if (s.questions.length !== bp.listening.perPart) errs.push(`Listening ${i + 1}-qism: ${bp.listening.perPart} ta savol kerak, bor: ${s.questions.length}`);
    if ((s.audioPlays ?? 1) !== bp.listening.audioPlays) errs.push(`Listening ${i + 1}-qism: audioPlays ${bp.listening.audioPlays}`);
    if (!s.transcript?.trim()) errs.push(`Listening ${i + 1}-qism: transcript yo'q (TTS uchun)`);
  });
  const lm = minutesOf(L);
  if (L.length && (lm < bp.listening.minutes[0] || lm > bp.listening.minutes[1])) errs.push(`Listening: ${bp.listening.minutes.join('–')} daqiqa (kompyuter 30 + 2, qog'oz 30 + 10), bor: ${lm}`);
  const R = groupBySkill(groups, 'reading');
  if (R.length !== bp.reading.passages) errs.push(`Reading: ${bp.reading.passages} ta matn (bo'lim) kerak, bor: ${R.length}`);
  const rq = sum(R.map((s) => s.questions.length));
  if (rq !== bp.reading.questions) errs.push(`Reading: ${bp.reading.questions} ta savol kerak, bor: ${rq}`);
  if (R.length && minutesOf(R) !== bp.reading.minutes) errs.push(`Reading: ${bp.reading.minutes} daqiqa kerak, bor: ${minutesOf(R)}`);
  R.forEach((s, i) => !s.passage?.body.trim() && errs.push(`Reading ${i + 1}-matn: passage yo'q`));
  const W = groupBySkill(groups, 'writing');
  const wq = W.flatMap((s) => s.questions);
  if (W.length && minutesOf(W) !== bp.writing.minutes) errs.push(`Writing: ${bp.writing.minutes} daqiqa kerak, bor: ${minutesOf(W)}`);
  if (wq.length !== 2 || wq.some((q) => q.type !== 'writing')) errs.push('Writing: 2 ta writing savoli (Task 1, Task 2) kerak');
  bp.writing.tasks.forEach((task, i) => {
    const o = wq[i]?.options as { task?: unknown; minWords?: unknown } | undefined;
    if (wq[i] && String(o?.task) !== task.task) errs.push(`Writing ${i + 1}-savol: options.task '${task.task}'`);
    if (wq[i] && o?.minWords !== task.minWords) warns.push(`Writing Task ${task.task}: minWords ${task.minWords}`);
  });
  const S = groupBySkill(groups, 'speaking').flatMap((s) => s.questions);
  const byPart = (p: string) => S.filter((q) => String((q.options as SpeakingOptions | undefined)?.part) === p);
  const [p1, p2, p3] = [byPart('1'), byPart('2'), byPart('3')];
  if (S.some((q) => q.type !== 'speaking' || speakingOptionsProblem(q.options))) errs.push("Speaking: har savol speaking turida, options { part: '1' | '2' | '3', prepSec, speakSec }");
  if (p1.length < bp.speaking.part1[0] || p1.length > bp.speaking.part1[1]) errs.push(`Speaking Part 1: ${bp.speaking.part1.join('–')} ta savol, bor: ${p1.length}`);
  if (p2.length !== bp.speaking.part2) errs.push(`Speaking Part 2: bitta kartochka savoli, bor: ${p2.length}`);
  else {
    const o = p2[0].options as SpeakingOptions;
    if (o.prepSec !== bp.speaking.part2Prep || o.speakSec !== bp.speaking.part2Speak) errs.push(`Speaking Part 2: prepSec ${bp.speaking.part2Prep}, speakSec ${bp.speaking.part2Speak}`);
    if (!o.cue?.length) warns.push("Speaking Part 2: cue (kartochka bandlari) yo'q");
  }
  if (p3.length < bp.speaking.part3[0] || p3.length > bp.speaking.part3[1]) errs.push(`Speaking Part 3: ${bp.speaking.part3.join('–')} ta savol, bor: ${p3.length}`);
}

function checkCefr(t: SeedTest, errs: string[], warns: string[]) {
  const bp = CEFR_BLUEPRINT;
  if (t.format !== bp.format) errs.push(`format '${bp.format}' bo'lsin`);
  const groups = stageGroups(t);
  checkOrder(t, bp.order, groups, errs);
  const L = groupBySkill(groups, 'listening');
  checkParts('Listening', L, bp.listening.parts, errs);
  if (L.length && minutesOf(L) !== bp.listening.minutes) errs.push(`Listening: ${bp.listening.minutes} daqiqa (javob varag'i bilan), bor: ${minutesOf(L)}`);
  L.forEach((s, i) => {
    if ((s.audioPlays ?? 1) !== bp.listening.audioPlays) errs.push(`Listening ${i + 1}-qism: audioPlays ${bp.listening.audioPlays} (audio ikki marta)`);
    if (!s.transcript?.trim()) errs.push(`Listening ${i + 1}-qism: transcript yo'q (TTS uchun)`);
  });
  const R = groupBySkill(groups, 'reading');
  checkParts('Reading', R, bp.reading.parts, errs);
  if (R.length && minutesOf(R) !== bp.reading.minutes) errs.push(`Reading: ${bp.reading.minutes} daqiqa, bor: ${minutesOf(R)}`);
  R.forEach((s, i) => !s.passage?.body.trim() && errs.push(`Reading ${i + 1}-qism: passage yo'q`));
  const W = groupBySkill(groups, 'writing');
  const wq = W.flatMap((s) => s.questions);
  if (W.length && minutesOf(W) !== bp.writing.minutes) errs.push(`Writing: ${bp.writing.minutes} daqiqa, bor: ${minutesOf(W)}`);
  if (wq.length !== 3 || wq.some((q) => q.type !== 'writing')) errs.push('Writing: 3 ta writing savoli (1.1, 1.2, 2) kerak');
  bp.writing.tasks.forEach((task, i) => {
    const q = wq[i];
    if (!q) return;
    if (String((q.options as { task?: unknown } | undefined)?.task) !== task) errs.push(`Writing ${i + 1}-savol: options.task '${task}'`);
    const p = writingOptionsProblem(q.options);
    if (p) errs.push(`Writing ${i + 1}-savol: ${p}`);
  });
  const S = groupBySkill(groups, 'speaking');
  const sq = S.flatMap((s) => s.questions);
  const ms = minutesOf(S);
  if (S.length && (ms < bp.speaking.minutes[0] || ms > bp.speaking.minutes[1])) errs.push(`Speaking: bosqich vaqti ${bp.speaking.minutes.join('–')} daqiqa, bor: ${ms}`);
  if (sq.length !== bp.speaking.questions.length) errs.push(`Speaking: ${bp.speaking.questions.length} ta savol kerak, bor: ${sq.length}`);
  bp.speaking.questions.forEach((spec, i) => {
    const q = sq[i];
    if (!q) return;
    const where = `Speaking ${i + 1}-savol`;
    if (q.type !== 'speaking') return void errs.push(`${where}: speaking turida bo'lsin`);
    const p = speakingOptionsProblem(q.options);
    if (p) return void errs.push(`${where}: ${p}`);
    const o = q.options as SpeakingOptions;
    if (o.part !== spec.part) errs.push(`${where}: part '${spec.part}' (bor: '${o.part}')`);
    if (o.prepSec !== spec.prepSec || o.speakSec !== spec.speakSec) errs.push(`${where}: prepSec ${spec.prepSec}, speakSec ${spec.speakSec} (bor: ${o.prepSec} / ${o.speakSec})`);
    // rasmlarni admin keyin yuklaydi: qoralama mockda — ogohlantirish, nashrga tayyorida — xato
    if (spec.images && (o.images?.length ?? 0) !== spec.images) (t.draft ? warns : errs).push(`${where}: ${spec.images} ta rasm (images) kerak`);
    if (spec.table && (o.table?.for.length !== 3 || o.table?.against.length !== 3)) errs.push(`${where}: FOR / AGAINST jadvali (3 + 3 band) kerak`);
  });
}

/** Milliy: topshiriqlarni sanash (b) qismi oldingi topshiriqqa tegishli) va raqamlar bo'yicha turlar. */
function checkMilliy(t: SeedTest, spec: MilliySpec, errs: string[], warns: string[]) {
  const two = Array.isArray(spec.minutes);
  const want = two ? 'sequential' : 'standard';
  if ((t.format ?? 'standard') !== want) errs.push(`format '${want}' bo'lsin`);
  const qs = t.sections.flatMap((s) => s.questions);
  const tasks: SeedQuestion[][] = [];
  for (const q of qs) {
    if (q.sub === 'b' && tasks.length && tasks[tasks.length - 1][0].sub === 'a' && tasks[tasks.length - 1].length === 1) tasks[tasks.length - 1].push(q);
    else tasks.push([q]);
  }
  if (tasks.length !== spec.tasks) errs.push(`${spec.tasks} ta topshiriq kerak, bor: ${tasks.length}`);
  tasks.forEach((task, i) => {
    const n = i + 1;
    const type = spec.ranges.find(([a, b]) => n >= a && n <= b)?.[2];
    if (!type) return;
    const q = task[0];
    const bad = (msg: string) => errs.push(`${n}-topshiriq: ${msg}`);
    if (type === 'Y1' && !(task.length === 1 && fits(q, { type: 'single', options: 4 }))) bad('single (4 variant) bo\'lsin');
    if (type === 'Y2' && !(task.length === 1 && q.type === 'matching')) bad("matching bo'lsin");
    if (type === 'O1' && !(task.length === 1 && q.type === 'short')) bad("short (qisqa javob) bo'lsin");
    if (type === 'O2' && !(task.length === 1 && q.type === 'writing')) bad("writing (yozma javob) bo'lsin");
    if (type === 'Oab' && !(task.length === 2 && task.every((x) => x.type === 'short') && task[0].sub === 'a' && task[1].sub === 'b')) bad("ikki short savol: sub 'a' va sub 'b'");
  });
  if (two) {
    const [m1, m2] = spec.minutes as [number, number];
    const groups = stageGroups(t);
    if (groups.length !== 2) errs.push(`2 ta blok (bosqich) kerak: 1–40 (${m1} daq.) va 41–43 (${m2} daq.)`);
    else {
      if (minutesOf(groups[0]) !== m1) errs.push(`1-blok: ${m1} daqiqa, bor: ${minutesOf(groups[0])}`);
      if (minutesOf(groups[1]) !== m2) errs.push(`2-blok: ${m2} daqiqa, bor: ${minutesOf(groups[1])}`);
      const first = sum(groups[0].map((s) => s.questions.length));
      const firstTasks = tasks.reduce((n, task, i) => (i < 40 ? n + task.length : n), 0);
      if (first !== firstTasks) errs.push('1-blokda 1–40-topshiriqlar, 2-blokda 41–43 bo\'lsin');
    }
  } else if (t.minutes !== spec.minutes) errs.push(`Vaqt ${spec.minutes} daqiqa bo'lsin (bor: ${t.minutes})`);
  if (qs.some((q) => q.type === 'matching' && !(q.options && !Array.isArray(q.options) && 'left' in q.options))) warns.push('matching variantlari { left, right } bo\'lsin');
}

/** Mock blueprint tekshiruvi. Mock bo'lmasa yoki nomida «(qisqa)» bo'lsa — tekshirilmaydi (blueprint: null). */
export function checkBlueprint(t: SeedTest): BlueprintReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (t.kind !== 'mock' || /\(qisqa\)/.test(t.title)) return { blueprint: null, errors, warnings };
  if (t.exam === 'sat') {
    checkSat(t, errors, warnings);
    return { blueprint: 'sat', errors, warnings };
  }
  if (t.exam === 'ielts') {
    checkIelts(t, errors, warnings);
    return { blueprint: 'ielts', errors, warnings };
  }
  if (t.exam === 'cefr') {
    checkCefr(t, errors, warnings);
    return { blueprint: 'cefr', errors, warnings };
  }
  const spec = MILLIY_BLUEPRINT[t.subject];
  if (!spec) {
    errors.push(t.subject === 'ingliz-tili' ? "Milliy «Ingliz tili» mocklari CEFR Multilevel (exam: 'cefr') sifatida yoziladi" : `Milliy «${t.subject}» uchun blueprint yo'q`);
    return { blueprint: null, errors, warnings };
  }
  checkMilliy(t, spec, errors, warnings);
  return { blueprint: `milliy/${t.subject}`, errors, warnings };
}
