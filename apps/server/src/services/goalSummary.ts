import { EXAMS, diffDays, formatScore, isExamCode, tashkentToday, type ExamCode, type GoalSummary } from '@marra/shared';
import type { Goal } from '@prisma/client';
import { prisma } from '../db';
import { activeExamPasses, examProOf, hasExamPro } from './subscription';

/** Natija JSON idan umumiy ball (Attempt.result.score.total). */
export function scoreOf(result: unknown): number | null {
  const v = (result as { score?: { total?: unknown } } | null)?.score?.total;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export async function subjectTitleOf(goal: Pick<Goal, 'examCode' | 'subjectSlug' | 'variant'>): Promise<string> {
  if (goal.examCode === 'ielts') return goal.variant === 'general' ? 'IELTS General' : 'IELTS Academic';
  if (goal.examCode === 'cefr' && (!goal.subjectSlug || goal.subjectSlug === 'ingliz-tili')) return 'CEFR Multilevel';
  if (goal.examCode === 'sat' || !goal.subjectSlug) return EXAMS.find((e) => e.code === goal.examCode)?.title ?? goal.examCode;
  const s = await prisma.subject.findUnique({ where: { examCode_slug: { examCode: goal.examCode, slug: goal.subjectSlug } }, select: { title: true } });
  return s?.title ?? goal.subjectSlug;
}

/** Bashorat: so'nggi natijalardan ko'pi bilan shunchasi trendga kiradi. */
const PREDICT_WINDOW = 6;
/** Kunlik trend so'nish koeffitsiyenti: uzoq muddatda o'sish ~1/(1−φ) ≈ 33 kunlik trend bilan cheklanadi. */
const PREDICT_DAMPING = 0.97;
/** Joriy balldan ortiq (yoki kam) bashorat qilinmaydi. */
const PREDICT_CAP: Record<ExamCode, number> = { sat: 150, ielts: 1, milliy: 15, cefr: 10 };

function clampToScale(exam: ExamCode, v: number): number {
  const s = EXAMS.find((e) => e.code === exam)!.scale;
  const c = Math.min(s.max, Math.max(s.min, v));
  if (exam === 'sat') return Math.min(s.max, Math.max(s.min, Math.round(c / 10) * 10));
  if (exam === 'ielts') return Math.min(s.max, Math.max(s.min, Math.round(c * 2) / 2));
  if (exam === 'cefr') return Math.round(c);
  return Math.round(c * 10) / 10;
}

/**
 * Imtihon kuniga bashorat: so'nggi natijalar bo'yicha chiziqli trend (eng kichik kvadratlar), so'ndirilgan holda
 * oxirgi natija kunidan imtihon kunigacha davom ettiriladi. Natija joriy ball ± chegara va imtihon shkalasi bilan
 * cheklanadi. 2 tadan kam natija — null.
 */
export function predictScore(exam: ExamCode, history: { date: string; value: number }[], examDate: string, _today = tashkentToday()): number | null {
  const pts = history.filter((h) => Number.isFinite(h.value)).slice(-PREDICT_WINDOW);
  if (pts.length < 2) return null;
  const first = pts[0].date;
  const xs = pts.map((p) => diffDays(first, p.date));
  const ys = pts.map((p) => p.value);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const slope = sxx > 0 ? xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx : 0;
  const lastX = xs[xs.length - 1];
  const base = my + slope * (lastX - mx);
  const h = Math.max(0, diffDays(pts[pts.length - 1].date, examDate));
  const phi = PREDICT_DAMPING;
  const gain = slope * ((phi * (1 - phi ** h)) / (1 - phi));
  const current = ys[ys.length - 1];
  const cap = PREDICT_CAP[exam];
  const raw = Math.min(current + cap, Math.max(current - cap, base + gain));
  return clampToScale(exam, raw);
}

/**
 * Maqsad xulosasi. Ball va bashorat — faqat Pro (tekin foydalanuvchida daraja testi natijasi Bosh sahifa orqali ham
 * oshkor bo'lmasin): `pro` berilmasa maqsad egasining shu imtihon uchun Pro'si o'qiladi.
 */
export async function toGoalSummary(goal: Goal, today = tashkentToday(), pro?: boolean): Promise<GoalSummary> {
  const isPro = pro ?? (await hasExamPro(await prisma.user.findUniqueOrThrow({ where: { id: goal.userId }, select: { id: true, premiumUntil: true, proUntil: true } }), goal.examCode));
  const history = isPro
    ? await prisma.attempt.findMany({
        where: { goalId: goal.id, status: 'submitted', kind: { in: ['mock', 'diagnostic'] } },
        orderBy: { submittedAt: 'asc' },
        select: { result: true, submittedAt: true },
      })
    : [];
  const exam: ExamCode = isExamCode(goal.examCode) ? goal.examCode : 'milliy';
  const scores = history.flatMap((a) => {
    const v = scoreOf(a.result);
    return v === null || !a.submittedAt ? [] : [{ date: tashkentToday(a.submittedAt), value: v }];
  });
  const lastScore = isPro ? scoreOf(history[history.length - 1]?.result) : null;
  const predicted = isPro ? predictScore(exam, scores, goal.examDate, today) : null;
  return {
    id: goal.id,
    examCode: exam,
    subjectSlug: goal.subjectSlug,
    subjectTitle: await subjectTitleOf(goal),
    variant: goal.variant,
    target: goal.target,
    examDate: goal.examDate,
    daysLeft: Math.max(0, diffDays(today, goal.examDate)),
    lastScore,
    lastScoreDisplay: lastScore === null ? null : formatScore(exam, lastScore),
    predicted,
    predictedDisplay: predicted === null ? null : formatScore(exam, predicted),
    minutesPerDay: goal.minutesPerDay,
    studyDays: goal.studyDays,
    reminderAt: goal.reminderAt,
    createdAt: goal.createdAt.toISOString(),
  };
}

/** Foydalanuvchining faol maqsadlari (Bosh sahifa, profil). */
export async function goalSummaries(userId: string): Promise<GoalSummary[]> {
  const [goals, user, passes] = await Promise.all([
    prisma.goal.findMany({ where: { userId, active: true }, orderBy: { createdAt: 'asc' } }),
    prisma.user.findUnique({ where: { id: userId }, select: { premiumUntil: true, proUntil: true } }),
    activeExamPasses(userId),
  ]);
  // har maqsad — o'z imtihoni bo'yicha Pro
  return Promise.all(goals.map((g) => toGoalSummary(g, tashkentToday(), !!user && examProOf(user, passes, g.examCode))));
}
