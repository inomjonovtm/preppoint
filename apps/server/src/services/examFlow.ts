import {
  SAT_ROUTING_DEFAULT,
  gradeAnswer,
  isSkill,
  isTestFormat,
  satRoute,
  type AttemptFlow,
  type FlowStep,
  type ModuleVariant,
  type QuestionType,
  type Skill,
  type TestFormat,
} from '@marra/shared';

/**
 * Ketma-ket va adaptiv testlar oqimi — sof funksiyalar (baza yo'q, vaqt parametr sifatida). DB qismi — attempts.ts.
 *
 * Bosqich (step) — bitta taymer ostidagi bo'limlar guruhi:
 *  - bir xil `stage` raqamli bo'limlar bitta bosqich (masalan CEFR Listening 1–6-qismlar); `stage = null` — bo'lim
 *    o'zi alohida bosqich. Bosqichlar bo'limlar `sort` tartibida (guruhning birinchi bo'limi bo'yicha).
 *  - bosqich vaqti — bo'limlari `minutes` yig'indisi; tanaffus — `breakAfter` (eng kattasi).
 *  - sat_adaptive: `variant` (easy | hard) bo'limlari bor bosqich adaptiv. U shu `scoreKey` li oldingi bosqich (1-modul)
 *    yopilganda tanlanadi: hisoblanadigan (scored) savollardagi to'g'ri javoblar ≥ chegara → hard, aks holda easy.
 *    Chegara: `Test.meta.routing[scoreKey]`, standart SAT_ROUTING_DEFAULT (math 15, rw 18).
 *
 * Holat (Attempt.progress) har o'zgarishda `rev` +1 — saqlash shartli (`progress.rev` teng bo'lsa), parallel so'rovlar
 * bitta bosqichni ikki marta yopmaydi.
 */

/** Muddat tugagach javoblar yana shuncha vaqt qabul qilinadi (tarmoq kechikishi). */
export const GRACE_MS = 30_000;

export interface ProgressStep {
  stage: number | null;
  title: string;
  /** Ball kaliti (SAT: math | rw; IELTS/CEFR: ko'nikma) — marshrut shu bo'yicha. */
  key: string | null;
  skill: Skill | null;
  /** SAT adaptiv 2-modul: bo'limlar marshrutdan keyin tanlanadi. */
  adaptive: boolean;
  /** Bosqich bo'limlari (adaptiv — marshrutgacha bo'sh). */
  sectionIds: string[];
  /** Daqiqa (adaptiv — marshrutgacha variantlarning eng kattasi). */
  minutes: number;
  breakAfter: number;
  variant: ModuleVariant | null;
}

export interface ExamProgress {
  v: 1;
  /** Har o'zgarishda +1 (shartli yangilash). */
  rev: number;
  steps: ProgressStep[];
  /** Joriy bosqich indeksi; `steps.length` — hammasi yopilgan. */
  current: number;
  /** Joriy bosqich muddati (ISO); yakunlangach null. */
  sectionDeadline: string | null;
  /** Tanaffus tugash vaqti (ISO) — shu vaqtgacha joriy bosqich savollari berilmaydi. */
  breakUntil: string | null;
  /** Yopilgan bo'lim id lari. */
  done: string[];
  /** Marshrut: scoreKey → easy | hard. */
  route: Record<string, ModuleVariant>;
}

interface QLike {
  id: string;
  type: string;
  correct: unknown;
  scored: boolean;
  points: number;
}
export interface SectionLike {
  id: string;
  title: string;
  sort: number;
  minutes: number | null;
  stage: number | null;
  variant: string | null;
  breakAfter: number;
  skill: string | null;
  scoreKey: string | null;
  questions: QLike[];
}
export interface TestLike {
  format: string;
  meta: unknown;
  minutes: number;
  sections: SectionLike[];
}

export const formatOf = (t: { format?: string | null }): TestFormat => (isTestFormat(t.format) ? t.format : 'standard');
export const isSequential = (t: { format?: string | null }): boolean => formatOf(t) !== 'standard';

const SKILL_TITLE: Record<Skill, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const VARIANT_SUFFIX = /\s*[([]?\s*(easy|hard|oson|qiyin)\s*[)\]]?\s*$/i;

interface Meta {
  routing?: Record<string, number>;
  stageTitles?: Record<string, string>;
}
const metaOf = (t: TestLike): Meta => (t.meta && typeof t.meta === 'object' && !Array.isArray(t.meta) ? (t.meta as Meta) : {});
const variantOf = (v: string | null): ModuleVariant | null => (v === 'easy' || v === 'hard' ? v : null);
const sumMinutes = (ss: SectionLike[]) => ss.reduce((n, s) => n + (s.minutes ?? 0), 0);

/** Bo'limlarni bosqichlarga guruhlaydi (sort tartibida). */
function groups(t: TestLike): SectionLike[][] {
  const out = new Map<string, SectionLike[]>();
  for (const s of [...t.sections].sort((a, b) => a.sort - b.sort)) {
    const k = s.stage === null || s.stage === undefined ? `x:${s.id}` : `s:${s.stage}`;
    const g = out.get(k);
    if (g) g.push(s);
    else out.set(k, [s]);
  }
  return [...out.values()];
}

export function buildSteps(t: TestLike): ProgressStep[] {
  const adaptiveFormat = formatOf(t) === 'sat_adaptive';
  const meta = metaOf(t);
  const gs = groups(t);
  const steps = gs.map((g): ProgressStep => {
    const first = g[0];
    const adaptive = adaptiveFormat && g.some((s) => variantOf(s.variant));
    const metaTitle = first.stage !== null ? meta.stageTitles?.[String(first.stage)] : undefined;
    const skill = isSkill(first.skill) ? first.skill : null;
    const title = metaTitle ?? (g.length > 1 && skill && !adaptive ? SKILL_TITLE[skill] : adaptive ? first.title.replace(VARIANT_SUFFIX, '') : first.title);
    const minutes = adaptive ? Math.max(...(['easy', 'hard'] as const).map((v) => sumMinutes(g.filter((s) => s.variant === v)))) : sumMinutes(g);
    return {
      stage: first.stage,
      title,
      key: first.scoreKey ?? skill ?? null,
      skill,
      adaptive,
      sectionIds: adaptive ? [] : g.map((s) => s.id),
      minutes,
      breakAfter: Math.max(0, ...g.map((s) => s.breakAfter ?? 0)),
      variant: null,
    };
  });
  // vaqti berilmagan bosqich — test vaqtining teng ulushi
  const fallback = Math.max(1, Math.round(t.minutes / Math.max(1, steps.length)));
  for (const s of steps) if (!(s.minutes > 0)) s.minutes = fallback;
  return steps;
}

const iso = (ms: number) => new Date(ms).toISOString();
const ms = (s: string | null) => (s ? new Date(s).getTime() : NaN);

/** Umumiy yuqori chegara (daqiqa emas, ms): bosqichlar + tanaffuslar + har bosqichga imtiyoz. */
export function upperBoundMs(steps: ProgressStep[]): number {
  return steps.reduce((n, s, i) => n + s.minutes * 60_000 + (i < steps.length - 1 ? s.breakAfter * 60_000 : 0) + GRACE_MS, GRACE_MS);
}

/** Adaptiv bosqich uchun marshrut: oldingi shu kalitli bosqichdagi hisoblanadigan to'g'ri javoblar. */
export function routeFor(p: ExamProgress, idx: number, t: TestLike, answers: Record<string, unknown>): { variant: ModuleVariant; correct: number; threshold: number } {
  const step = p.steps[idx];
  const prev = [...p.steps.slice(0, idx)].reverse().find((s) => s.key === step.key && s.sectionIds.length);
  const ids = new Set(prev?.sectionIds ?? []);
  const qs = t.sections.filter((s) => ids.has(s.id)).flatMap((s) => s.questions.filter((q) => q.scored !== false));
  const correct = qs.filter((q) => gradeAnswer(q.type as QuestionType, q.correct, answers[q.id])).length;
  const key = step.key ?? '';
  const m = metaOf(t).routing?.[key];
  const threshold = typeof m === 'number' && Number.isFinite(m) ? m : (SAT_ROUTING_DEFAULT as Record<string, number>)[key] ?? Math.ceil(qs.length * 0.6);
  return { variant: prev ? satRoute(correct, threshold) : 'hard', correct, threshold };
}

function applyRoute(p: ExamProgress, idx: number, t: TestLike, answers: Record<string, unknown>): void {
  const step = p.steps[idx];
  if (!step.adaptive || step.sectionIds.length) return;
  const { variant } = routeFor(p, idx, t, answers);
  const group = groups(t).find((g) => g[0].stage === step.stage && g.some((s) => variantOf(s.variant))) ?? [];
  let chosen = group.filter((s) => s.variant === variant);
  let v: ModuleVariant = variant;
  if (!chosen.length) {
    // kontent xatosi: bitta variant yo'q — boshqasi beriladi
    v = variant === 'hard' ? 'easy' : 'hard';
    chosen = group.filter((s) => s.variant === v);
  }
  step.sectionIds = chosen.map((s) => s.id);
  step.variant = v;
  step.minutes = sumMinutes(chosen) || step.minutes;
  if (step.key) p.route[step.key] = v;
}

const clone = (p: ExamProgress): ExamProgress => JSON.parse(JSON.stringify(p)) as ExamProgress;

export function initProgress(t: TestLike, now = Date.now()): ExamProgress {
  const p: ExamProgress = { v: 1, rev: 0, steps: buildSteps(t), current: 0, sectionDeadline: null, breakUntil: null, done: [], route: {} };
  if (!p.steps.length) return { ...p, current: 0 };
  applyRoute(p, 0, t, {});
  p.sectionDeadline = iso(now + p.steps[0].minutes * 60_000);
  return p;
}

export const isFinished = (p: ExamProgress): boolean => p.current >= p.steps.length;
export const onBreak = (p: ExamProgress, now = Date.now()): boolean => !isFinished(p) && !!p.breakUntil && now < ms(p.breakUntil);
/** Joriy bosqich bo'limlari (tanaffusda va yakunlangach — bo'sh). */
export const currentSectionIds = (p: ExamProgress, now = Date.now()): string[] => (isFinished(p) || onBreak(p, now) ? [] : p.steps[p.current].sectionIds);

/**
 * Joriy bosqichni yopadi: bo'limlar «done», keyingi adaptiv bosqich marshrutlanadi, tanaffus (bo'lsa) boshlanadi.
 * `manual` — o'quvchi o'zi o'tdi (keyingisi hozirdan); `expired` — muddat + imtiyoz o'tdi (keyingisi o'sha paytdan:
 * o'quvchi qaytmasa ham bosqichlar zanjiri deterministik).
 */
export function closeCurrent(p0: ExamProgress, t: TestLike, answers: Record<string, unknown>, now: number, mode: 'manual' | 'expired'): ExamProgress {
  const p = clone(p0);
  if (isFinished(p)) return p;
  const cur = p.steps[p.current];
  p.done = [...new Set([...p.done, ...cur.sectionIds])];
  const start = mode === 'manual' ? now : ms(p.sectionDeadline) + GRACE_MS;
  const next = p.current + 1;
  p.current = next;
  p.rev++;
  if (next >= p.steps.length) {
    p.sectionDeadline = null;
    p.breakUntil = null;
    return p;
  }
  applyRoute(p, next, t, answers);
  const brk = cur.breakAfter > 0 ? cur.breakAfter * 60_000 : 0;
  p.breakUntil = brk ? iso(start + brk) : null;
  p.sectionDeadline = iso(start + brk + p.steps[next].minutes * 60_000);
  return p;
}

/** Tanaffusni o'tkazib yuborish: joriy bosqich hozirdan boshlanadi. */
export function skipBreak(p0: ExamProgress, now: number): ExamProgress {
  const p = clone(p0);
  p.breakUntil = null;
  p.sectionDeadline = iso(now + p.steps[p.current].minutes * 60_000);
  p.rev++;
  return p;
}

/** Muddati (+ imtiyoz) o'tgan bosqichlarni ketma-ket yopadi. */
export function syncProgress(p0: ExamProgress, t: TestLike, answers: Record<string, unknown>, now = Date.now()): { progress: ExamProgress; changed: boolean } {
  let p = p0;
  let changed = false;
  for (let guard = 0; guard < 100 && !isFinished(p); guard++) {
    if (onBreak(p, now)) break;
    if (!(now > ms(p.sectionDeadline) + GRACE_MS)) break;
    p = closeCurrent(p, t, answers, now, 'expired');
    changed = true;
  }
  return { progress: p, changed };
}

/** Natijaga kiradigan bo'limlar: standard — hammasi (null); aks holda tanlangan yo'l (marshrutlanmagan variantlarsiz). */
export function takenSectionIds(p: ExamProgress | null): Set<string> | null {
  if (!p) return null;
  return new Set(p.steps.flatMap((s) => s.sectionIds));
}

/** Savol raqamlari (1, 2, …) bosqichlar tartibida; marshrutlanmagan adaptiv bosqich uchun birinchi variant soni zaxiralanadi. */
export function questionNumbers(t: TestLike, p: ExamProgress): Map<string, number> {
  const byId = new Map(t.sections.map((s) => [s.id, s]));
  const out = new Map<string, number>();
  let n = 0;
  for (const step of p.steps) {
    if (!step.sectionIds.length && step.adaptive) {
      n += stepQuestionCount(t, step);
      continue;
    }
    for (const id of step.sectionIds) for (const q of byId.get(id)?.questions ?? []) out.set(q.id, ++n);
  }
  return out;
}

function stepQuestionCount(t: TestLike, step: ProgressStep): number {
  if (step.sectionIds.length) return t.sections.filter((s) => step.sectionIds.includes(s.id)).reduce((n, s) => n + s.questions.length, 0);
  const g = groups(t).find((x) => x[0].stage === step.stage && x.some((s) => variantOf(s.variant))) ?? [];
  const first = variantOf(g.find((s) => variantOf(s.variant))?.variant ?? null);
  return g.filter((s) => s.variant === first).reduce((n, s) => n + s.questions.length, 0);
}

/** Klientga: bosqichlar ro'yxati (faqat metama'lumot — keyingi bosqich savollari berilmaydi). */
export function flowView(t: TestLike, p: ExamProgress, now = Date.now()): AttemptFlow {
  const steps: FlowStep[] = p.steps.map((s, index) => ({
    index,
    stage: s.stage,
    title: s.title,
    skill: s.skill,
    scoreKey: s.key,
    minutes: s.minutes,
    questionCount: stepQuestionCount(t, s),
    breakAfter: s.breakAfter,
    state: index < p.current ? 'done' : index === p.current ? 'current' : 'locked',
  }));
  const brk = onBreak(p, now);
  return { phase: brk ? 'break' : 'section', step: p.current, stepCount: p.steps.length, sectionDeadline: p.sectionDeadline ?? iso(now), breakUntil: brk ? p.breakUntil : null, steps };
}
