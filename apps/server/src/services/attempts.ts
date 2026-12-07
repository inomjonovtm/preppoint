import {
  DEFAULT_MILLIY_GRADES,
  cefrLevel,
  cefrLevelLabel,
  cefrListeningReadingScore,
  cefrOverall,
  formatScore,
  gradeAnswer,
  ieltsBandFromRaw,
  ieltsOverall,
  isExamCode,
  milliyEstimate,
  milliyGrade,
  satPathTable,
  satTotal,
  scaleScore,
  type AiReviewView,
  type AttemptView,
  type ExamCode,
  type GradeThreshold,
  type QuestionPublic,
  type QuestionType,
  type ResultView,
  type ScoreRow,
  type ScoreSection,
  type SectionPublic,
  type SkillReviewView,
} from '@marra/shared';
import type { Attempt, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { HttpError, notFound } from '../lib/errors';
import { START_MESSAGES, canStartTest, resultLocked } from './access';
import { regeneratePlan } from './plans';
import { settingJson, settings } from './settings';
import { hasExamPro } from './subscription';
import { track } from './events';
import { log } from '../lib/log';
import { GRACE_MS, closeCurrent, currentSectionIds, flowView, formatOf, initProgress, isFinished, onBreak, questionNumbers, skipBreak, syncProgress, takenSectionIds, upperBoundMs, type ExamProgress } from './examFlow';

export { GRACE_MS };
export const ABANDONED_MSG = 'Test vaqti tugadi. Birorta javob berilmagani uchun natija saqlanmadi';

const testInclude = {
  subject: true,
  sections: { orderBy: { sort: 'asc' }, include: { passage: true, questions: { orderBy: { sort: 'asc' }, include: { topic: { select: { title: true } } } } } },
} satisfies Prisma.TestInclude;
export type FullTest = Prisma.TestGetPayload<{ include: typeof testInclude }>;
type FullSection = FullTest['sections'][number];

export const loadTest = (id: string) => prisma.test.findUnique({ where: { id }, include: testInclude });
export const mediaUrl = (id: string | null) => (id ? `/api/media/${id}` : null);
const examOf = (t: FullTest): ExamCode => (isExamCode(t.subject.examCode) ? t.subject.examCode : 'milliy');

/** Bo'lim matni o'quvchiga berilmaydi: Listening transkripti (skill = listening yoki transcriptHidden). */
export const transcriptHidden = (s: { skill?: string | null; transcriptHidden?: boolean | null }): boolean => !!s.transcriptHidden || s.skill === 'listening';

/** Savolning ochiq ko'rinishi — to'g'ri javob va izohsiz (test yechish, xatolar daftari). */
export function questionPublic(q: { id: string; type: string; prompt: string; options: unknown; mediaId: string | null; points: number }, n: number): QuestionPublic {
  let options = q.options;
  // Speaking: rasm media id lari → URL (pleyer uchun)
  if (q.type === 'speaking' && options && typeof options === 'object' && !Array.isArray(options)) {
    const images = (options as { images?: unknown }).images;
    options = { ...(options as object), imageUrls: Array.isArray(images) ? images.map((id) => mediaUrl(String(id))) : [] };
  }
  return { id: q.id, n, type: q.type as QuestionType, prompt: q.prompt, options, imageUrl: mediaUrl(q.mediaId), points: q.points };
}

function sectionPublic(s: FullSection, num: (qid: string) => number): SectionPublic {
  return {
    id: s.id,
    title: s.title,
    minutes: s.minutes,
    passage: s.passage && !transcriptHidden(s) ? { title: s.passage.title, body: s.passage.body } : null,
    audioUrl: mediaUrl(s.audioMediaId),
    audioPlays: s.audioPlays,
    stage: s.stage,
    skill: (s.skill as SectionPublic['skill']) ?? null,
    questions: s.questions.map((q) => questionPublic(q, num(q.id))),
  };
}

/** Ketma-ket test holati (standard yoki eski urinish — null). */
function progressOf(a: Pick<Attempt, 'progress'>, t: FullTest): ExamProgress | null {
  return formatOf(t) !== 'standard' && a.progress && typeof a.progress === 'object' ? (a.progress as unknown as ExamProgress) : null;
}
const answersOf = (a: Pick<Attempt, 'answers'>) => (a.answers ?? {}) as Record<string, unknown>;

/** Davom etayotgan urinish — savollar to'g'ri javob va izohsiz. Ketma-ket testda faqat joriy bosqich savollari. */
function attemptView(a: Attempt, t: FullTest, now = Date.now()): AttemptView {
  const base = {
    status: 'in_progress' as const,
    id: a.id,
    testId: t.id,
    title: t.title,
    kind: t.kind as AttemptView['kind'],
    examCode: examOf(t),
    format: formatOf(t),
    deadlineAt: a.deadlineAt.toISOString(),
    serverNow: new Date(now).toISOString(),
    answers: answersOf(a),
  };
  const p = progressOf(a, t);
  if (!p) {
    let n = 0;
    return { ...base, flow: null, sections: t.sections.map((s) => sectionPublic(s, () => ++n)) };
  }
  const nums = questionNumbers(t, p);
  const ids = currentSectionIds(p, now);
  const sections = ids.map((id) => t.sections.find((s) => s.id === id)).filter((s): s is FullSection => !!s);
  return { ...base, flow: flowView(t, p, now), sections: sections.map((s) => sectionPublic(s, (qid) => nums.get(qid) ?? 0)) };
}

interface StoredResult {
  score: ResultView['score'];
  grade: string | null;
  correctCount: number;
  questionCount: number;
  topics: ResultView['topics'];
  marks: Record<string, boolean | null>;
}

const IELTS_KEYS: Record<string, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const SAT_KEYS: Record<string, string> = { math: 'Math', rw: 'Reading & Writing' };

/** Yaxlit AI bahosi (ko'nikma bo'yicha): IELTS — band, CEFR — 0–75. */
export interface AiSkillScore {
  score: number;
  raw?: number | null;
  max?: number | null;
}
export interface ResultOpts {
  /** Ketma-ket test holati: natijaga faqat tanlangan yo'l bo'limlari kiradi, SAT marshruti ball jadvalini tanlaydi. */
  progress?: unknown;
  aiSkills?: Partial<Record<'writing' | 'speaking', AiSkillScore>>;
}

/**
 * Natijani hisoblaydi. `aiBands` — savol bo'yicha AI bandlari (eski IELTS Writing / Speaking), `opts.aiSkills` —
 * ko'nikma bo'yicha yaxlit baholar (CEFR Writing / Speaking, ketma-ket IELTS Speaking).
 * standard SAT / IELTS testlari — avvalgidek (legacyResult); Milliy, CEFR va ketma-ket formatlar — engineResult.
 */
export function computeResult(t: FullTest, answers: Record<string, unknown>, aiBands: Record<string, number> = {}, opts: ResultOpts = {}): StoredResult {
  const exam = examOf(t);
  const format = formatOf(t);
  const p = format === 'standard' ? null : ((opts.progress ?? null) as ExamProgress | null);
  const taken = takenSectionIds(p);
  const sections = taken ? t.sections.filter((s) => taken.has(s.id)) : t.sections;
  if (format === 'standard' && (exam === 'sat' || exam === 'ielts')) return legacyResult(t, answers, aiBands);
  return engineResult(t, sections, answers, aiBands, opts, p);
}

/** Avvalgi hisoblash (standard SAT / IELTS) — o'zgarishsiz. */
function legacyResult(t: FullTest, answers: Record<string, unknown>, aiBands: Record<string, number>): StoredResult {
  const exam = examOf(t);
  const marks: Record<string, boolean | null> = {};
  const topics = new Map<string, { topicId: string; title: string; correct: number; total: number }>();
  let correctCount = 0;
  let questionCount = 0;
  const sectionRaw: { key: string; title: string; raw: number; max: number; table: ScoreRow[]; manual: number[] }[] = [];
  for (const s of t.sections) {
    const key = s.scoreKey ?? 'all';
    let sec = sectionRaw.find((x) => x.key === key);
    if (!sec) {
      const table = ((s.scoreTable as unknown as ScoreRow[] | null)?.length ? s.scoreTable : t.scoreTable) as unknown as ScoreRow[];
      sec = { key, title: SAT_KEYS[key] ?? IELTS_KEYS[key] ?? s.title, raw: 0, max: 0, table: table ?? [], manual: [] };
      sectionRaw.push(sec);
    }
    for (const q of s.questions) {
      const type = q.type as QuestionType;
      if (type === 'writing' || type === 'speaking') {
        marks[q.id] = null;
        if (aiBands[q.id] !== undefined) {
          sec.manual.push(aiBands[q.id]);
          // IELTS Writing: Task 2 bandi Task 1 dan ikki baravar og'ir
          if (type === 'writing' && Number((q.options as { task?: unknown } | null)?.task) !== 1) sec.manual.push(aiBands[q.id]);
        }
        continue;
      }
      const ok = gradeAnswer(type, q.correct, answers[q.id]);
      marks[q.id] = ok;
      questionCount++;
      sec.max += q.points;
      if (ok) {
        correctCount++;
        sec.raw += q.points;
      }
      if (q.topicId) {
        const tp = topics.get(q.topicId) ?? { topicId: q.topicId, title: q.topic?.title ?? '', correct: 0, total: 0 };
        tp.total++;
        if (ok) tp.correct++;
        topics.set(q.topicId, tp);
      }
    }
  }

  const pct = (raw: number, max: number) => (max ? Math.round((raw / max) * 1000) / 10 : 0);
  let total: number | null;
  let estimated = false;
  let sections: ResultView['score']['sections'];
  if (t.kind === 'practice') {
    const raw = sectionRaw.reduce((s, x) => s + x.raw, 0);
    const max = sectionRaw.reduce((s, x) => s + x.max, 0);
    total = pct(raw, max);
    sections = [];
    return { score: { total, display: `${correctCount}/${questionCount}`, estimated, sections }, grade: null, correctCount, questionCount, topics: [...topics.values()], marks };
  }
  if (exam === 'sat') {
    sections = sectionRaw.map((x) => {
      const v = x.table.length ? scaleScore(x.table, x.raw) : 200 + Math.round((600 * x.raw) / Math.max(1, x.max) / 10) * 10;
      return { key: x.key, title: x.title, value: v, display: String(v) };
    });
    const math = sections.find((s) => s.key === 'math')?.value;
    const rw = sections.find((s) => s.key === 'rw')?.value;
    total = math !== undefined && rw !== undefined ? satTotal(math ?? 200, rw ?? 200) : sections.reduce((s, x) => s + (x.value ?? 0), 0);
  } else {
    sections = sectionRaw.map((x) => {
      let v: number | null;
      if (x.manual.length) v = ieltsOverall(x.manual);
      else if (x.max) v = x.table.length ? scaleScore(x.table, x.raw) : Math.round((9 * x.raw) / x.max * 2) / 2;
      else v = null;
      return { key: x.key, title: x.title, value: v, display: v === null ? '—' : v.toFixed(1) };
    });
    const bands = sections.map((s) => s.value).filter((v): v is number => v !== null);
    estimated = bands.length < sections.length;
    total = bands.length ? ieltsOverall(bands) : null;
  }
  const display = total === null ? '—' : formatScore(exam, total);
  return { score: { total, display, estimated, sections }, grade: null, correctCount, questionCount, topics: [...topics.values()], marks };
}

const NOT_GRADED = 'baholanmadi';
/** Yozma javob berilganmi (AI navbatiga ham shu shart bilan tushadi — ai/review.ts). */
const isWrittenAnswer = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
const hasTable = (x: unknown): x is ScoreRow[] => Array.isArray(x) && x.length > 0;

/** Milliy, CEFR va ketma-ket formatlar: ko'nikma / bo'lim ballari, SAT yo'l jadvallari, taxminiy belgilari. */
function engineResult(t: FullTest, sections: FullSection[], answers: Record<string, unknown>, aiBands: Record<string, number>, opts: ResultOpts, p: ExamProgress | null): StoredResult {
  const exam = examOf(t);
  const marks: Record<string, boolean | null> = {};
  const topics = new Map<string, { topicId: string; title: string; correct: number; total: number }>();
  let correctCount = 0;
  let questionCount = 0;
  type Agg = { key: string; title: string; raw: number; max: number; table: ScoreRow[]; manual: number[]; secs: FullSection[] };
  const aggs: Agg[] = [];
  // Milliy yozma ishlar (O-2): AI ballari (savol balli shkalasida) xom ballga qo'shiladi. Javobsiz — 0 (maksimumga
  // kiradi); javob bor, lekin AI bahosi yo'q (navbatda / mavjud emas / xato) — ballga kirmaydi, «Yozma ishlar» qatori
  // `not_graded` (natija ko'rinishida navbatda bo'lsa — `pending`).
  const written = { n: 0, raw: 0, max: 0, ungraded: 0 };
  for (const s of sections) {
    const key = (exam === 'sat' ? s.scoreKey : s.skill ?? s.scoreKey) ?? 'all';
    let g = aggs.find((x) => x.key === key);
    if (!g) {
      g = { key, title: SAT_KEYS[key] ?? IELTS_KEYS[key] ?? s.title, raw: 0, max: 0, table: [], manual: [], secs: [] };
      aggs.push(g);
    }
    g.secs.push(s);
    if (!g.table.length && hasTable(s.scoreTable)) g.table = s.scoreTable;
    for (const q of s.questions) {
      const type = q.type as QuestionType;
      if (type === 'writing' || type === 'speaking') {
        marks[q.id] = null;
        if (exam === 'milliy' && type === 'writing') {
          if (q.scored === false) continue;
          written.n++;
          const ai = aiBands[q.id];
          if (ai !== undefined) {
            written.max += q.points;
            written.raw += Math.min(q.points, Math.max(0, Number.isFinite(ai) ? ai : 0));
          } else if (!isWrittenAnswer(answers[q.id])) written.max += q.points;
          else written.ungraded++;
          continue;
        }
        if (aiBands[q.id] !== undefined) {
          g.manual.push(aiBands[q.id]);
          if (type === 'writing' && Number((q.options as { task?: unknown } | null)?.task) !== 1) g.manual.push(aiBands[q.id]);
        }
        continue;
      }
      const ok = gradeAnswer(type, q.correct, answers[q.id]);
      marks[q.id] = ok;
      questionCount++;
      if (ok) correctCount++;
      // sinov (pretest) savollari ballga kirmaydi
      if (q.scored !== false) {
        g.max += q.points;
        if (ok) g.raw += q.points;
      }
      if (q.topicId) {
        const tp = topics.get(q.topicId) ?? { topicId: q.topicId, title: q.topic?.title ?? '', correct: 0, total: 0 };
        tp.total++;
        if (ok) tp.correct++;
        topics.set(q.topicId, tp);
      }
    }
  }
  const topicList = [...topics.values()];
  const pct = (raw: number, max: number) => (max ? Math.round((raw / max) * 1000) / 10 : 0);
  if (t.kind === 'practice' && questionCount > 0) {
    const raw = aggs.reduce((s, x) => s + x.raw, 0) + written.raw;
    const max = aggs.reduce((s, x) => s + x.max, 0) + written.max;
    return { score: { total: pct(raw, max), display: `${correctCount}/${questionCount}`, estimated: false, sections: [] }, grade: null, correctCount, questionCount, topics: topicList, marks };
  }
  const testTable = hasTable(t.scoreTable) ? t.scoreTable : null;
  let total: number | null = null;
  let estimated = false;
  let grade: string | null = null;
  let note: string | null = null;
  let level: ResultView['score']['level'] = null;
  let out: ScoreSection[];

  if (exam === 'sat') {
    out = aggs.map((x): ScoreSection => {
      const route = p?.route[x.key] ?? null;
      const m2 = route ? x.secs.find((s) => s.variant === route && hasTable(s.scoreTable)) : undefined;
      const table = (m2?.scoreTable as ScoreRow[] | undefined) ?? (x.table.length ? x.table : null) ?? testTable ?? satPathTable(x.max, route ?? 'hard');
      const v = Math.min(800, Math.max(200, Math.round(scaleScore(table, x.raw) / 10) * 10));
      return { key: x.key, title: x.title, value: v, display: String(v), status: 'scored', route };
    });
    const math = out.find((s) => s.key === 'math')?.value;
    const rw = out.find((s) => s.key === 'rw')?.value;
    total = math != null && rw != null ? satTotal(math, rw) : out.reduce((s, x) => s + (x.value ?? 0), 0);
    estimated = true;
    note = "Taxminiy ball: rasmiy IRT jadvali e'lon qilinmagan";
  } else if (exam === 'ielts') {
    out = aggs.map((x): ScoreSection => {
      let v: number | null = null;
      if (x.key === 'speaking' && opts.aiSkills?.speaking) v = opts.aiSkills.speaking.score;
      else if (x.manual.length) v = ieltsOverall(x.manual);
      else if (x.max) v = x.table.length ? scaleScore(x.table, x.raw) : testTable ? scaleScore(testTable, x.raw) : x.key === 'listening' || x.key === 'reading' ? ieltsBandFromRaw(x.key, x.raw, t.variant, x.max) : Math.round(((9 * x.raw) / x.max) * 2) / 2;
      return { key: x.key, title: x.title, value: v, display: v === null ? NOT_GRADED : v.toFixed(1), status: v === null ? 'not_graded' : 'scored', ...(x.max ? { raw: x.raw, max: x.max } : {}) };
    });
    const bands = out.map((s) => s.value).filter((v): v is number => v !== null);
    estimated = bands.length < out.length;
    total = bands.length ? ieltsOverall(bands) : null;
  } else if (exam === 'cefr') {
    out = aggs.map((x): ScoreSection => {
      let v: number | null = null;
      if (x.key === 'writing' || x.key === 'speaking') v = opts.aiSkills?.[x.key]?.score ?? null;
      else if (x.max) v = x.table.length ? scaleScore(x.table, x.raw) : cefrListeningReadingScore(x.raw, x.max);
      const ai = x.key === 'writing' || x.key === 'speaking' ? opts.aiSkills?.[x.key] : undefined;
      return {
        key: x.key,
        title: x.title,
        value: v,
        display: v === null ? NOT_GRADED : String(Math.round(v)),
        status: v === null ? 'not_graded' : 'scored',
        raw: ai ? ai.raw ?? null : x.max ? x.raw : null,
        max: ai ? ai.max ?? null : x.max ? x.max : null,
        level: v === null ? null : cefrLevel(v),
      };
    });
    total = cefrOverall(out.map((s) => s.value));
    estimated = out.some((s) => s.value === null) || out.length < 4;
    level = total === null ? null : cefrLevel(total);
    if (estimated && total !== null) note = "Taxminiy: umumiy ball baholangan ko'nikmalar o'rtachasi";
  } else {
    // Milliy: admin ball jadvali bo'lsa — jadval; aks holda vaznli foiz → 0–75 (taxminiy)
    const tabled = aggs.some((x) => x.table.length) || !!testTable;
    out = aggs.map((x): ScoreSection => {
      const table = x.table.length ? x.table : testTable;
      const v = tabled && table ? scaleScore(table, x.raw) : milliyEstimate(x.raw, x.max);
      return { key: x.key, title: x.title, value: v, display: formatScore('milliy', v), status: 'scored', raw: x.raw, max: x.max };
    });
    const autoMax = aggs.reduce((s, x) => s + x.max, 0);
    if (tabled) {
      total = out.length === 1 ? out[0].value : out.reduce((s, x) => s + (x.value ?? 0), 0) / Math.max(1, out.length);
      // jadvalli testda yozma ishlar xom ball ulushiga ko'ra qo'shiladi
      if (written.max > 0) total = Math.round((((total ?? 0) * autoMax + milliyEstimate(written.raw, written.max) * written.max) / (autoMax + written.max)) * 10) / 10;
    } else total = milliyEstimate(aggs.reduce((s, x) => s + x.raw, 0) + written.raw, autoMax + written.max);
    if (written.n) {
      const st = written.ungraded ? 'not_graded' : 'scored';
      const v = written.max ? milliyEstimate(written.raw, written.max) : null;
      out.push({ key: 'written', title: 'Yozma ishlar', value: v, display: st === 'scored' && v !== null ? formatScore('milliy', v) : NOT_GRADED, status: st, raw: Math.round(written.raw * 100) / 100, max: written.max });
    }
    estimated = true;
    note = 'taxminiy';
    const grades = settingJson<GradeThreshold[]>('milliy.grades');
    grade = total === null ? null : milliyGrade(total, grades?.length ? grades : DEFAULT_MILLIY_GRADES);
  }
  const display = total === null ? '—' : formatScore(exam, total);
  return {
    score: { total, display, estimated, sections: out, ...(exam === 'cefr' ? { level, levelLabel: level ? cefrLevelLabel(level) : null } : {}), note },
    grade,
    correctCount,
    questionCount,
    topics: topicList,
    marks,
  };
}

type ReviewRow = { questionId: string; status: string; reason: string | null; result: unknown; transcript: string | null; scope?: string; rubric?: string | null; kind?: string };

function aiView(r: ReviewRow | undefined): AiReviewView | null {
  if (!r) return null;
  const res = (r.result ?? {}) as { band?: number; scaled?: number; criteria?: Record<string, number>; summary?: string; tips?: string[]; errors?: { quote: string; fix: string }[] };
  const base: AiReviewView = { status: (r.status === 'running' ? 'queued' : r.status) as AiReviewView['status'], reason: r.reason, band: res.band ?? res.scaled ?? null, criteria: res.criteria ?? null, summary: res.summary ?? null, tips: res.tips ?? [], errors: res.errors ?? [], transcript: r.transcript };
  if (r.scope === 'skill' || (r.rubric !== 'milliy_written' && r.rubric !== 'milliy_essay')) return base;
  // Milliy yozma ish: qismlar / mezonlar, rubrika shkalasidagi ball (insho 0–24) va savol bali
  const m = (r.result ?? {}) as { parts?: AiReviewView['parts']; raw?: number; max?: number; points?: number; pointsMax?: number; rule?: string | null };
  return { ...base, rubric: r.rubric, parts: m.parts ?? [], raw: m.raw ?? null, max: m.max ?? null, points: m.points ?? null, pointsMax: m.pointsMax ?? null, rule: m.rule ?? null };
}

/** Yaxlit (ko'nikma bo'yicha) AI baholar → ResultView.skillReviews. */
function skillReviewView(r: ReviewRow): SkillReviewView {
  const base = aiView(r)!;
  const res = (r.result ?? {}) as { parts?: SkillReviewView['parts']; raw?: number; max?: number; scaled?: number; level?: SkillReviewView['level'] };
  return { ...base, skill: r.kind === 'speaking' ? 'speaking' : 'writing', rubric: (r.rubric ?? 'ielts_speaking') as SkillReviewView['rubric'], parts: res.parts ?? [], raw: res.raw ?? null, max: res.max ?? null, scaled: res.scaled ?? null, level: res.level ?? null };
}

/**
 * Tekin daraja testi natijasidagi bepul xulosa: aniq ball emas — taxminiy oraliq (IELTS ±0.5 band, SAT ±50 ball,
 * CEFR — daraja) va eng zaif mavzu (kamida 2 savolli mavzular ichida eng past ulush). Ball bo'lmasa — oraliq null.
 */
export function placementTeaser(exam: string, score: ResultView['score'], topics: ResultView['topics']): NonNullable<ResultView['teaser']> {
  const v = score.total;
  let range: string | null = null;
  if (v !== null && Number.isFinite(v)) {
    if (exam === 'ielts') {
      const b = Math.round(v * 2) / 2;
      range = `Band ${Math.max(0, b - 0.5).toFixed(1)}–${Math.min(9, b + 0.5).toFixed(1)}`;
    } else if (exam === 'sat') {
      const c = Math.min(1550, Math.max(450, Math.round(v / 50) * 50));
      range = `${c - 50}–${c + 50}`;
    } else if (exam === 'cefr' && score.level) {
      range = `taxminan ${score.levelLabel ?? score.level}`;
    }
  }
  const weak = topics
    .filter((x) => x.total >= 2)
    .map((x) => ({ title: x.title, k: x.correct / x.total }))
    .sort((a, b) => a.k - b.k)[0];
  return { range, weakTopic: weak && weak.k < 1 ? weak.title : null };
}

/**
 * Qulf natija (tekin foydalanuvchining daraja testi): ball, mavzular, belgilar, matn va javoblar yo'q — faqat qaysi
 * savollarga javob berilgani. `correctCount` — javob berilganlar soni («N ta savolga javob berdingiz»).
 */
function lockedResultView(a: Attempt, t: FullTest, stored: StoredResult, target: number | null): ResultView {
  const answers = answersOf(a);
  const p = progressOf(a, t);
  const taken = takenSectionIds(p);
  const nums = p ? questionNumbers(t, p) : null;
  let n = 0;
  const questions = t.sections
    .filter((s) => !taken || taken.has(s.id))
    .flatMap((s) => s.questions.map((q) => ({ id: q.id, n: nums ? nums.get(q.id) ?? ++n : ++n, type: q.type as QuestionType, sectionId: s.id, answered: answered(answers[q.id]) })));
  return {
    status: 'submitted',
    attemptId: a.id,
    testId: t.id,
    title: t.title,
    kind: t.kind as ResultView['kind'],
    examCode: examOf(t),
    format: formatOf(t),
    submittedAt: (a.submittedAt ?? a.startedAt).toISOString(),
    score: { total: null, display: '', estimated: false, sections: [] },
    grade: null,
    target,
    correctCount: questions.filter((q) => q.answered).length,
    questionCount: stored.questionCount,
    topics: [],
    questions,
    skillReviews: [],
    proLocked: true,
    locked: true,
    lockReason: 'placement_result',
    teaser: settings.bool('paywall.freeSummary') ? placementTeaser(examOf(t), stored.score, stored.topics ?? []) : null,
  };
}

async function resultView(a: Attempt, t: FullTest, isPro: boolean): Promise<ResultView> {
  const stored = a.result as unknown as StoredResult;
  if (resultLocked(t.kind, isPro)) {
    const goal = a.goalId ? await prisma.goal.findUnique({ where: { id: a.goalId }, select: { target: true } }) : null;
    return lockedResultView(a, t, stored, goal?.target ?? null);
  }
  const answers = answersOf(a);
  const [reviews, goal] = await Promise.all([
    prisma.aiReview.findMany({ where: { attemptId: a.id } }),
    a.goalId ? prisma.goal.findUnique({ where: { id: a.goalId }, select: { target: true } }) : Promise.resolve(null),
  ]);
  const p = progressOf(a, t);
  const taken = takenSectionIds(p);
  const nums = p ? questionNumbers(t, p) : null;
  let n = 0;
  const questionReviews = reviews.filter((r) => r.scope !== 'skill');
  const skillReviews = reviews.filter((r) => r.scope === 'skill');
  const questions = t.sections
    .filter((s) => !taken || taken.has(s.id))
    .flatMap((s) =>
      s.questions.map((q) => ({
        id: q.id,
        sectionId: s.id,
        n: nums ? nums.get(q.id) ?? ++n : ++n,
        type: q.type as QuestionType,
        answered: answered(answers[q.id]),
        prompt: q.prompt,
        options: q.options,
        correct: stored.marks[q.id] ?? null,
        given: answers[q.id] ?? null,
        ...(isPro ? { right: q.correct, explanation: q.explanation } : {}),
        ai: q.type === 'writing' || q.type === 'speaking' ? aiView(questionReviews.find((r) => r.questionId === q.id)) : undefined,
      })),
    );
  // AI hali baholayotgan ko'nikma — «baholanmoqda»
  const sections = (stored.score.sections ?? []).map((s) => {
    // Milliy yozma ishlar: biror savol AI navbatida — «baholanmoqda»
    if (s.key === 'written' && examOf(t) === 'milliy') {
      const busy = s.status === 'not_graded' && questionReviews.some((r) => r.kind === 'writing' && (r.status === 'queued' || r.status === 'running'));
      return busy ? { ...s, status: 'pending' as const, display: 'baholanmoqda' } : s;
    }
    if (s.value !== null || (s.key !== 'writing' && s.key !== 'speaking')) return s;
    const r = skillReviews.find((x) => x.kind === s.key);
    return r && (r.status === 'queued' || r.status === 'running') ? { ...s, status: 'pending' as const, display: 'baholanmoqda' } : s;
  });
  return {
    status: 'submitted',
    attemptId: a.id,
    testId: t.id,
    title: t.title,
    kind: t.kind as ResultView['kind'],
    examCode: examOf(t),
    format: formatOf(t),
    submittedAt: (a.submittedAt ?? a.startedAt).toISOString(),
    score: { ...stored.score, sections },
    grade: stored.grade,
    target: goal?.target ?? null,
    correctCount: stored.correctCount,
    questionCount: stored.questionCount,
    topics: stored.topics,
    questions,
    skillReviews: skillReviews.map(skillReviewView),
    proLocked: !isPro,
    locked: false,
    lockReason: null,
    teaser: null,
    analysis: isPro ? analysisOf(a.aiAnalysis) : null,
  };
}

/** Saqlangan AI tahlil (services/testAnalysis.ts yozadi); buzuq yoki yo'q — null. */
function analysisOf(v: unknown): ResultView['analysis'] {
  const x = v as NonNullable<ResultView['analysis']> | null;
  return x && typeof x === 'object' && typeof x.summary === 'string' && Array.isArray(x.strengths) && Array.isArray(x.weaknesses) && Array.isArray(x.nextSteps) ? x : null;
}

/** Urinish yakunlangach (AI baholash navbatga qo'yish va h.k.) — boshqa modullar ro'yxatdan o'tkazadi. */
type SubmitHook = (attempt: Attempt, test: FullTest, isPro: boolean) => Promise<void>;
const submitHooks: SubmitHook[] = [];
export function onAttemptSubmitted(h: SubmitHook): void {
  submitHooks.push(h);
}

/** Yakunlash — idempotent: shartli `in_progress → submitted`, ikkinchi chaqiruv tayyor natijani qaytaradi. */
export async function submitAttempt(attemptId: string, userId: string): Promise<ResultView> {
  const a = await prisma.attempt.findFirst({ where: { id: attemptId, userId } });
  if (!a) throw notFound('Urinish topilmadi');
  const [t, user] = await Promise.all([loadTest(a.testId), prisma.user.findUniqueOrThrow({ where: { id: userId } })]);
  if (!t) throw notFound('Test topilmadi');
  // shu testning imtihoni uchun Pro (umumiy Pro yoki imtihon Pro'si)
  const pro = await hasExamPro(user, t.subject.examCode);
  if (a.status === 'abandoned') throw new HttpError(410, 'abandoned', ABANDONED_MSG);
  if (a.status === 'in_progress') {
    const result = computeResult(t, answersOf(a), {}, { progress: a.progress });
    const done = await prisma.attempt.updateMany({ where: { id: a.id, status: 'in_progress' }, data: { status: 'submitted', submittedAt: new Date(), result: result as unknown as Prisma.InputJsonValue } });
    if (done.count === 1) {
      const fresh = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
      if (a.planItemId) await prisma.planItem.updateMany({ where: { id: a.planItemId }, data: { status: 'done', attemptId: a.id } });
      track(userId, 'test_submitted', { kind: t.kind, exam: t.subject.examCode, score: result.score.total });
      for (const h of submitHooks) await h(fresh, t, pro);
      if (a.goalId && (t.kind === 'mock' || t.kind === 'diagnostic')) await regeneratePlan(a.goalId).catch(() => undefined);
    }
  }
  const final = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
  return resultView(final, t, pro);
}

const expired = (a: Attempt, now = Date.now()) => a.deadlineAt.getTime() + GRACE_MS < now;

const answered = (v: unknown) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0) && !(typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length === 0);
const hasAnyAnswer = (answers: unknown) => Object.values((answers ?? {}) as Record<string, unknown>).some(answered);

/**
 * Muddati o'tgan urinishni yopish. Birorta javob berilmagan bo'lsa — «abandoned»: 0 ball yozilmaydi, reja qayta
 * tuzilmaydi, statistika va tekin mock limitiga kirmaydi (foydalanuvchi testni ochib, chiqib ketgan). Aks holda
 * odatdagidek yakunlanadi.
 */
export async function closeExpired(a: Attempt): Promise<'abandoned' | 'submitted'> {
  if (!hasAnyAnswer(a.answers)) {
    const r = await prisma.attempt.updateMany({ where: { id: a.id, status: 'in_progress' }, data: { status: 'abandoned' } });
    if (r.count) track(a.userId, 'test_abandoned', { kind: a.kind });
    return 'abandoned';
  }
  await submitAttempt(a.id, a.userId);
  return 'submitted';
}

/** Holatni shartli yangilash: `progress.rev` o'zgarmagan bo'lsagina (parallel so'rovlar bitta bosqichni ikki marta yopmaydi). */
async function casProgress(id: string, rev: number, next: ExamProgress): Promise<boolean> {
  const r = await prisma.attempt.updateMany({ where: { id, status: 'in_progress', progress: { path: ['rev'], equals: rev } }, data: { progress: next as unknown as Prisma.InputJsonValue } });
  return r.count === 1;
}

/**
 * Ketma-ket test: muddati (+ imtiyoz) o'tgan bosqichlarni yopadi. Hammasi yopilsa — urinish yakunlanadi (javobsiz —
 * abandoned). Har o'qish, saqlash va ishchi aylanishida chaqiriladi.
 */
async function syncAttempt(a: Attempt, t: FullTest, depth = 0): Promise<Attempt> {
  const p = progressOf(a, t);
  if (!p || a.status !== 'in_progress') return a;
  const { progress, changed } = syncProgress(p, t, answersOf(a), Date.now());
  if (!changed) return a;
  if (!(await casProgress(a.id, p.rev, progress))) {
    const fresh = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
    return depth > 3 ? fresh : syncAttempt(fresh, t, depth + 1);
  }
  if (isFinished(progress)) await closeExpired({ ...a, progress: progress as unknown as Prisma.JsonValue });
  return prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
}

/** Ishchi: vaqti (+ imtiyoz) o'tgan barcha ochiq urinishlarni yopadi — natija va reja foydalanuvchi qaytmasa ham yangilanadi. */
export async function closeExpiredAttempts(limit = 200): Promise<{ abandoned: number; submitted: number }> {
  const due = await prisma.attempt.findMany({ where: { status: 'in_progress', deadlineAt: { lt: new Date(Date.now() - GRACE_MS) } }, orderBy: { deadlineAt: 'asc' }, take: limit });
  const out = { abandoned: 0, submitted: 0 };
  for (const a of due) {
    try {
      out[await closeExpired(a)]++;
    } catch (err) {
      log.warn({ err, attempt: a.id }, 'close expired attempt failed');
    }
  }
  // ketma-ket testlar: bosqich muddati o'tgan — keyingi bosqichga (oxirgisi bo'lsa — yakunlash)
  const stale = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM attempts WHERE status = 'in_progress' AND progress IS NOT NULL AND progress->>'sectionDeadline' IS NOT NULL
      AND (progress->>'sectionDeadline')::timestamptz < ${new Date(Date.now() - GRACE_MS)} LIMIT ${limit}`;
  for (const { id } of stale) {
    try {
      const a = await prisma.attempt.findUniqueOrThrow({ where: { id } });
      const t = await loadTest(a.testId);
      if (!t) continue;
      const s = await syncAttempt(a, t);
      if (s.status === 'submitted' || s.status === 'abandoned') out[s.status]++;
    } catch (err) {
      log.warn({ err, attempt: id }, 'advance expired section failed');
    }
  }
  return out;
}

export async function startAttempt(userId: string, testId: string, planItemId?: string): Promise<AttemptView> {
  const [t, user] = await Promise.all([loadTest(testId), prisma.user.findUniqueOrThrow({ where: { id: userId } })]);
  if (!t || t.status !== 'published') throw notFound('Test topilmadi');
  const open = await prisma.attempt.findFirst({ where: { userId, testId, status: 'in_progress' }, orderBy: { startedAt: 'desc' } });
  if (open && !expired(open)) {
    const s = await syncAttempt(open, t);
    if (s.status === 'in_progress') return attemptView(s, t);
  } else if (open) await closeExpired(open);

  const item = planItemId ? await prisma.planItem.findFirst({ where: { id: planItemId, testId, goal: { userId } }, include: { goal: { select: { createdAt: true, id: true } } } }) : null;
  const check = await canStartTest(user, t, item);
  // 402: klient shu imtihonning Pro sahifasiga yo'naltiradi (/pro?exam=…)
  if (!check.ok) throw new HttpError(402, check.reason, START_MESSAGES[check.reason], { exam: t.subject.examCode });
  // maqsad: reja elementidan yoki shu imtihon/fan bo'yicha faol maqsad
  const goalId =
    item?.goal.id ??
    (await prisma.goal.findFirst({ where: { userId, active: true, examCode: t.subject.examCode, OR: [{ subjectSlug: null }, { subjectSlug: t.subject.slug }] }, select: { id: true } }))?.id ??
    null;
  const now = Date.now();
  let deadlineAt: Date;
  let progress: ExamProgress | null = null;
  if (formatOf(t) !== 'standard') {
    progress = initProgress(t, now);
    deadlineAt = new Date(now + upperBoundMs(progress.steps));
  } else {
    const allTimed = t.sections.length > 0 && t.sections.every((s) => s.minutes);
    const minutes = allTimed ? t.sections.reduce((s, x) => s + (x.minutes ?? 0), 0) : t.minutes;
    deadlineAt = new Date(now + minutes * 60_000);
  }
  const a = await prisma.attempt.create({
    data: { userId, testId, goalId, planItemId: item?.id ?? null, kind: t.kind, deadlineAt, ...(progress ? { progress: progress as unknown as Prisma.InputJsonValue } : {}) },
  });
  track(userId, 'test_started', { kind: t.kind, exam: t.subject.examCode });
  return attemptView(a, t);
}

export async function getAttempt(attemptId: string, userId: string): Promise<AttemptView | ResultView> {
  let a = await prisma.attempt.findFirst({ where: { id: attemptId, userId } });
  if (!a) throw notFound('Urinish topilmadi');
  if (a.status === 'in_progress' && expired(a) && (await closeExpired(a)) === 'submitted') return submitAttempt(a.id, userId);
  if (a.status === 'abandoned' || (a.status === 'in_progress' && expired(a))) throw new HttpError(410, 'abandoned', ABANDONED_MSG);
  const t = await loadTest(a.testId);
  if (!t) throw notFound('Test topilmadi');
  if (a.status === 'in_progress') {
    a = await syncAttempt(a, t);
    if (a.status === 'abandoned') throw new HttpError(410, 'abandoned', ABANDONED_MSG);
    if (a.status === 'in_progress') return attemptView(a, t);
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return resultView(a, t, await hasExamPro(user, t.subject.examCode));
}

const finished = (a: Attempt) => new HttpError(409, 'finished', 'Test yakunlangan', { attemptId: a.id });

/** Ketma-ket test: javoblar faqat joriy bosqich savollariga (tanaffusda — hech biriga). */
function assertWritable(p: ExamProgress, t: FullTest, a: Attempt, keys: string[]): void {
  if (onBreak(p)) throw new HttpError(409, 'on_break', 'Hozir tanaffus', { attemptId: a.id, step: p.current });
  const ids = new Set(currentSectionIds(p));
  const allowed = new Set(t.sections.filter((s) => ids.has(s.id)).flatMap((s) => s.questions.map((q) => q.id)));
  const bad = keys.filter((k) => !allowed.has(k));
  if (bad.length) throw new HttpError(409, 'section_closed', "Bu bo'lim yopilgan yoki hali ochilmagan", { attemptId: a.id, step: p.current, questionIds: bad.slice(0, 20) });
}

/** Javoblarni shartli yozish: bosqich (rev) o'zgarmagan bo'lsagina. */
async function writeAnswers(a: Attempt, p: ExamProgress | null, answers: Record<string, unknown>): Promise<void> {
  // atomik birlashtirish: parallel saqlashlar (savol almashganda, Speaking yuklash) bir-birining javobini o'chirmasin
  if (!p) {
    await prisma.$executeRaw`UPDATE attempts SET answers = COALESCE(answers, '{}'::jsonb) || ${JSON.stringify(answers)}::jsonb WHERE id = ${a.id} AND status = 'in_progress'`;
    return;
  }
  const n = await prisma.$executeRaw`UPDATE attempts SET answers = COALESCE(answers, '{}'::jsonb) || ${JSON.stringify(answers)}::jsonb WHERE id = ${a.id} AND status = 'in_progress' AND (progress->>'rev')::int = ${p.rev}`;
  if (!n) throw new HttpError(409, 'section_closed', "Bo'lim yopildi — sahifani yangilang", { attemptId: a.id });
}

/** Javoblarni birlashtirib saqlaydi. Muddat o'tgan bo'lsa — yakunlab 409 «finished». Ketma-ket testda faqat joriy bosqich. */
export async function saveAnswers(attemptId: string, userId: string, answers: Record<string, unknown>): Promise<{ savedAt: string }> {
  const a = await prisma.attempt.findFirst({ where: { id: attemptId, userId } });
  if (!a) throw notFound('Urinish topilmadi');
  if (a.status !== 'in_progress' || expired(a)) {
    if (a.status === 'in_progress') await closeExpired(a);
    throw finished(a);
  }
  if (a.progress) {
    const t = await loadTest(a.testId);
    const p0 = t ? progressOf(a, t) : null;
    if (t && p0) {
      const s = await syncAttempt(a, t);
      if (s.status !== 'in_progress') throw finished(a);
      const p = progressOf(s, t)!;
      assertWritable(p, t, s, Object.keys(answers));
      await writeAnswers(s, p, answers);
      return { savedAt: new Date().toISOString() };
    }
  }
  await writeAnswers(a, null, answers);
  return { savedAt: new Date().toISOString() };
}

/**
 * POST /attempts/:id/section/next — joriy bosqichni yopadi (javoblar saqlanib qoladi), adaptiv marshrutni tanlaydi,
 * tanaffusni boshlaydi; tanaffusda — tanaffusni o'tkazib yuboradi; oxirgi bosqichda — testni yakunlaydi (ResultView).
 * `step` berilsa va joriy bosqich boshqa bo'lsa — hech narsa o'zgarmaydi (takroriy bosish). Parallel so'rovlardan
 * faqat bittasi bosqichni yopadi (progress.rev bo'yicha shartli yangilash).
 */
export async function nextSection(attemptId: string, userId: string, body: { step?: number; answers?: Record<string, unknown> } = {}): Promise<AttemptView | ResultView> {
  let a = await prisma.attempt.findFirst({ where: { id: attemptId, userId } });
  if (!a) throw notFound('Urinish topilmadi');
  const t = await loadTest(a.testId);
  if (!t) throw notFound('Test topilmadi');
  if (a.status === 'submitted') return getAttempt(a.id, userId);
  if (a.status === 'abandoned') throw new HttpError(410, 'abandoned', ABANDONED_MSG);
  if (!progressOf(a, t)) throw new HttpError(400, 'not_sequential', "Bu test bosqichlarga bo'lingan emas");
  if (expired(a)) return getAttempt(a.id, userId);
  a = await syncAttempt(a, t);
  if (a.status !== 'in_progress') return getAttempt(a.id, userId);
  let p = progressOf(a, t)!;
  if (body.step !== undefined && body.step !== p.current) return attemptView(a, t);
  const now = Date.now();
  if (body.answers && Object.keys(body.answers).length) {
    assertWritable(p, t, a, Object.keys(body.answers));
    await writeAnswers(a, p, body.answers);
    a = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
    p = progressOf(a, t)!;
  }
  const next = onBreak(p, now) ? skipBreak(p, now) : closeCurrent(p, t, answersOf(a), now, 'manual');
  if (!(await casProgress(a.id, p.rev, next))) return getAttempt(a.id, userId);
  if (isFinished(next)) return submitAttempt(a.id, userId);
  track(userId, 'section_next', { step: next.current });
  return attemptView(await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } }), t);
}
