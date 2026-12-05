import { EXAMS, diffDays, formatScore, isExamCode, tashkentToday, type ExamCode, type GoalSummary } from '@marra/shared';
import type { Goal } from '@prisma/client';
import { prisma } from '../db';

/** Natija JSON idan umumiy ball (Attempt.result.score.total). */
export function scoreOf(result: unknown): number | null {
  const v = (result as { score?: { total?: unknown } } | null)?.score?.total;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export async function subjectTitleOf(goal: Pick<Goal, 'examCode' | 'subjectSlug' | 'variant'>): Promise<string> {
  if (goal.examCode === 'ielts') return goal.variant === 'general' ? 'IELTS General' : 'IELTS Academic';
  if (goal.examCode === 'sat' || !goal.subjectSlug) return EXAMS.find((e) => e.code === goal.examCode)?.title ?? goal.examCode;
  const s = await prisma.subject.findUnique({ where: { examCode_slug: { examCode: goal.examCode, slug: goal.subjectSlug } }, select: { title: true } });
  return s?.title ?? goal.subjectSlug;
}

export async function toGoalSummary(goal: Goal, today = tashkentToday()): Promise<GoalSummary> {
  const last = await prisma.attempt.findFirst({
    where: { goalId: goal.id, status: 'submitted', kind: { in: ['mock', 'diagnostic'] } },
    orderBy: { submittedAt: 'desc' },
    select: { result: true },
  });
  const exam: ExamCode = isExamCode(goal.examCode) ? goal.examCode : 'milliy';
  const lastScore = scoreOf(last?.result);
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
    minutesPerDay: goal.minutesPerDay,
    studyDays: goal.studyDays,
    reminderAt: goal.reminderAt,
    createdAt: goal.createdAt.toISOString(),
  };
}

/** Foydalanuvchining faol maqsadlari (Bosh sahifa, profil). */
export async function goalSummaries(userId: string): Promise<GoalSummary[]> {
  const goals = await prisma.goal.findMany({ where: { userId, active: true }, orderBy: { createdAt: 'asc' } });
  return Promise.all(goals.map((g) => toGoalSummary(g)));
}
