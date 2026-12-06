import {
  DEFAULT_MILLIY_GRADES,
  formatScore,
  gradeAnswer,
  ieltsOverall,
  isExamCode,
  milliyGrade,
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
} from '@marra/shared';
import type { Attempt, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { HttpError, notFound } from '../lib/errors';
import { canStartTest } from './access';
import { regeneratePlan } from './plans';
import { settingJson } from './settings';
import { isProUser } from './subscription';
import { track } from './events';
import { log } from '../lib/log';

export const ABANDONED_MSG = 'Test vaqti tugadi. Birorta javob berilmagani uchun natija saqlanmadi';

/** Muddat tugagach javoblar yana shuncha vaqt qabul qilinadi (tarmoq kechikishi). */
export const GRACE_MS = 30_000;

const testInclude = {
  subject: true,
  sections: { orderBy: { sort: 'asc' }, include: { passage: true, questions: { orderBy: { sort: 'asc' }, include: { topic: { select: { title: true } } } } } },
} satisfies Prisma.TestInclude;
type FullTest = Prisma.TestGetPayload<{ include: typeof testInclude }>;

export const loadTest = (id: string) => prisma.test.findUnique({ where: { id }, include: testInclude });
export const mediaUrl = (id: string | null) => (id ? `/api/media/${id}` : null);
const examOf = (t: FullTest): ExamCode => (isExamCode(t.subject.examCode) ? t.subject.examCode : 'milliy');

/** Savolning ochiq ko'rinishi — to'g'ri javob va izohsiz (test yechish, xatolar daftari). */
export function questionPublic(q: { id: string; type: string; prompt: string; options: unknown; mediaId: string | null; points: number }, n: number): QuestionPublic {
  return { id: q.id, n, type: q.type as QuestionType, prompt: q.prompt, options: q.options, imageUrl: mediaUrl(q.mediaId), points: q.points };
}

/** Davom etayotgan urinish — savollar to'g'ri javob va izohsiz. */
function attemptView(a: Attempt, t: FullTest): AttemptView {
  let n = 0;
  return {
    status: 'in_progress',
    id: a.id,
    testId: t.id,
    title: t.title,
    kind: t.kind as AttemptView['kind'],
    examCode: examOf(t),
    deadlineAt: a.deadlineAt.toISOString(),
    serverNow: new Date().toISOString(),
    answers: (a.answers ?? {}) as Record<string, unknown>,
    sections: t.sections.map((s) => ({
      id: s.id,
      title: s.title,
      minutes: s.minutes,
      passage: s.passage ? { title: s.passage.title, body: s.passage.body } : null,
      audioUrl: mediaUrl(s.audioMediaId),
      questions: s.questions.map((q) => questionPublic(q, ++n)),
    })),
  };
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

/** Natijani hisoblaydi. `aiBands` — Writing/Speaking savollari bo'yicha AI bandlari (bo'lsa). */
export function computeResult(t: FullTest, answers: Record<string, unknown>, aiBands: Record<string, number> = {}): StoredResult {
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
  let grade: string | null = null;
  let sections: ResultView['score']['sections'];
  if (t.kind === 'practice') {
    const raw = sectionRaw.reduce((s, x) => s + x.raw, 0);
    const max = sectionRaw.reduce((s, x) => s + x.max, 0);
    total = pct(raw, max);
    sections = [];
    return { score: { total, display: `${correctCount}/${questionCount}`, estimated, sections }, grade, correctCount, questionCount, topics: [...topics.values()], marks };
  }
  if (exam === 'sat') {
    sections = sectionRaw.map((x) => {
      const v = x.table.length ? scaleScore(x.table, x.raw) : 200 + Math.round((600 * x.raw) / Math.max(1, x.max) / 10) * 10;
      return { key: x.key, title: x.title, value: v, display: String(v) };
    });
    const math = sections.find((s) => s.key === 'math')?.value;
    const rw = sections.find((s) => s.key === 'rw')?.value;
    total = math !== undefined && rw !== undefined ? satTotal(math ?? 200, rw ?? 200) : sections.reduce((s, x) => s + (x.value ?? 0), 0);
  } else if (exam === 'ielts') {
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
  } else {
    sections = sectionRaw.map((x) => {
      const v = x.table.length ? scaleScore(x.table, x.raw) : pct(x.raw, x.max);
      return { key: x.key, title: x.title, value: v, display: formatScore('milliy', v) };
    });
    total = sections.length === 1 ? sections[0].value : sections.reduce((s, x) => s + (x.value ?? 0), 0) / Math.max(1, sections.length);
    const grades = settingJson<GradeThreshold[]>('milliy.grades');
    grade = total === null ? null : milliyGrade(total, grades?.length ? grades : DEFAULT_MILLIY_GRADES);
  }
  const display = total === null ? '—' : formatScore(exam, total);
  return { score: { total, display, estimated, sections }, grade, correctCount, questionCount, topics: [...topics.values()], marks };
}

function aiView(r: { status: string; reason: string | null; result: unknown; transcript: string | null } | undefined): AiReviewView | null {
  if (!r) return null;
  const res = (r.result ?? {}) as { band?: number; criteria?: Record<string, number>; summary?: string; tips?: string[]; errors?: { quote: string; fix: string }[] };
  return { status: (r.status === 'running' ? 'queued' : r.status) as AiReviewView['status'], reason: r.reason, band: res.band ?? null, criteria: res.criteria ?? null, summary: res.summary ?? null, tips: res.tips ?? [], errors: res.errors ?? [], transcript: r.transcript };
}

async function resultView(a: Attempt, t: FullTest, isPro: boolean): Promise<ResultView> {
  const stored = a.result as unknown as StoredResult;
  const answers = (a.answers ?? {}) as Record<string, unknown>;
  const [reviews, goal] = await Promise.all([
    prisma.aiReview.findMany({ where: { attemptId: a.id } }),
    a.goalId ? prisma.goal.findUnique({ where: { id: a.goalId }, select: { target: true } }) : Promise.resolve(null),
  ]);
  let n = 0;
  const questions = t.sections.flatMap((s) =>
    s.questions.map((q) => ({
      id: q.id,
      n: ++n,
      type: q.type as QuestionType,
      prompt: q.prompt,
      options: q.options,
      correct: stored.marks[q.id] ?? null,
      given: answers[q.id] ?? null,
      ...(isPro ? { right: q.correct, explanation: q.explanation } : {}),
      ai: q.type === 'writing' || q.type === 'speaking' ? aiView(reviews.find((r) => r.questionId === q.id)) : undefined,
    })),
  );
  return {
    status: 'submitted',
    attemptId: a.id,
    testId: t.id,
    title: t.title,
    kind: t.kind as ResultView['kind'],
    examCode: examOf(t),
    submittedAt: (a.submittedAt ?? a.startedAt).toISOString(),
    score: stored.score,
    grade: stored.grade,
    target: goal?.target ?? null,
    correctCount: stored.correctCount,
    questionCount: stored.questionCount,
    topics: stored.topics,
    questions,
    proLocked: !isPro,
  };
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
  const pro = isProUser(user);
  if (a.status === 'abandoned') throw new HttpError(410, 'abandoned', ABANDONED_MSG);
  if (a.status === 'in_progress') {
    const result = computeResult(t, (a.answers ?? {}) as Record<string, unknown>);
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
  return out;
}

export async function startAttempt(userId: string, testId: string, planItemId?: string): Promise<AttemptView> {
  const [t, user] = await Promise.all([loadTest(testId), prisma.user.findUniqueOrThrow({ where: { id: userId } })]);
  if (!t || t.status !== 'published') throw notFound('Test topilmadi');
  const open = await prisma.attempt.findFirst({ where: { userId, testId, status: 'in_progress' }, orderBy: { startedAt: 'desc' } });
  if (open && !expired(open)) return attemptView(open, t);
  if (open) await closeExpired(open);

  const item = planItemId ? await prisma.planItem.findFirst({ where: { id: planItemId, testId, goal: { userId } }, include: { goal: { select: { createdAt: true, id: true } } } }) : null;
  const check = await canStartTest(user, t, item);
  if (!check.ok) throw new HttpError(402, check.reason, check.reason === 'mock_limit' ? 'Bu oy uchun tekin mock tugadi' : 'Pro kerak');
  // maqsad: reja elementidan yoki shu imtihon/fan bo'yicha faol maqsad
  const goalId =
    item?.goal.id ??
    (await prisma.goal.findFirst({ where: { userId, active: true, examCode: t.subject.examCode, OR: [{ subjectSlug: null }, { subjectSlug: t.subject.slug }] }, select: { id: true } }))?.id ??
    null;
  const allTimed = t.sections.length > 0 && t.sections.every((s) => s.minutes);
  const minutes = allTimed ? t.sections.reduce((s, x) => s + (x.minutes ?? 0), 0) : t.minutes;
  const a = await prisma.attempt.create({ data: { userId, testId, goalId, planItemId: item?.id ?? null, kind: t.kind, deadlineAt: new Date(Date.now() + minutes * 60_000) } });
  track(userId, 'test_started', { kind: t.kind, exam: t.subject.examCode });
  return attemptView(a, t);
}

export async function getAttempt(attemptId: string, userId: string): Promise<AttemptView | ResultView> {
  const a = await prisma.attempt.findFirst({ where: { id: attemptId, userId } });
  if (!a) throw notFound('Urinish topilmadi');
  if (a.status === 'in_progress' && expired(a) && (await closeExpired(a)) === 'submitted') return submitAttempt(a.id, userId);
  if (a.status === 'abandoned' || (a.status === 'in_progress' && expired(a))) throw new HttpError(410, 'abandoned', ABANDONED_MSG);
  const t = await loadTest(a.testId);
  if (!t) throw notFound('Test topilmadi');
  if (a.status === 'in_progress') return attemptView(a, t);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return resultView(a, t, isProUser(user));
}

/** Javoblarni birlashtirib saqlaydi. Muddat o'tgan bo'lsa — yakunlab 409 «finished». */
export async function saveAnswers(attemptId: string, userId: string, answers: Record<string, unknown>): Promise<{ savedAt: string }> {
  const a = await prisma.attempt.findFirst({ where: { id: attemptId, userId } });
  if (!a) throw notFound('Urinish topilmadi');
  if (a.status !== 'in_progress' || expired(a)) {
    if (a.status === 'in_progress') await closeExpired(a);
    throw new HttpError(409, 'finished', 'Test yakunlangan', { attemptId: a.id });
  }
  // atomik birlashtirish: parallel saqlashlar (savol almashganda, Speaking yuklash) bir-birining javobini o'chirmasin
  await prisma.$executeRaw`UPDATE attempts SET answers = COALESCE(answers, '{}'::jsonb) || ${JSON.stringify(answers)}::jsonb WHERE id = ${a.id} AND status = 'in_progress'`;
  return { savedAt: new Date().toISOString() };
}
