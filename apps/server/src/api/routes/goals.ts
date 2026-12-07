import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { EXAM_CODES, tashkentToday, type ExamCode, type CreateGoalsRes, type ExamDateView, type GoalSummary, type DayRes, type PathRes, type PaywallRes, type PlanRes, type ProgressRes, type SkillsRes, type TodayRes } from '@marra/shared';
import { prisma } from '../../db';
import { createGoals, deleteGoal, updateGoal } from '../../services/goals';
import { paywallTeaser } from '../../services/paywall';
import { progressView } from '../../services/progress';
import { dayView, pathView, skillsView } from '../../services/path';
import { planView, todayView } from '../../services/plans';

export async function goalRoutes(app: FastifyInstance) {
  app.post('/goals', async (req): Promise<CreateGoalsRes> => createGoals(req.userId, req.body));

  app.patch('/goals/:id', async (req): Promise<GoalSummary> => {
    const { id } = z.object({ id: z.string().min(1).max(40) }).parse(req.params);
    return updateGoal(req.userId, id, req.body);
  });

  app.delete('/goals/:id', async (req) => {
    const { id } = z.object({ id: z.string().min(1).max(40) }).parse(req.params);
    await deleteGoal(req.userId, id);
    return { ok: true };
  });

  app.get('/plan', async (req): Promise<PlanRes> => {
    const { goalId } = z.object({ goalId: z.string().min(1).max(40) }).parse(req.query);
    return planView(req.userId, goalId);
  });

  app.get('/today', async (req): Promise<TodayRes> => todayView(req.userId));

  /** «Darajangiz»: mavzular, hafta, reja o'zgarishlari (Pro — darvoza). */
  app.get('/goals/:id/progress', async (req): Promise<ProgressRes> => {
    const { id } = z.object({ id: z.string().min(1).max(40) }).parse(req.params);
    return progressView(req.userId, id);
  });

  /** Yangi tuzilma: Reja yo'li, kunlik topshiriq, ko'nikmalar (shu imtihon Pro'si). */
  const goalQ = z.object({ goalId: z.string().min(1).max(40) });
  app.get('/path', async (req): Promise<PathRes> => pathView(req.userId, goalQ.parse(req.query).goalId));
  app.get('/day', async (req): Promise<DayRes> => {
    const q = goalQ.extend({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.query);
    return dayView(req.userId, q.goalId, q.date);
  });
  app.get('/skills', async (req): Promise<SkillsRes> => skillsView(req.userId, goalQ.parse(req.query).goalId));

  /** To'lov oynasi: daraja testidan keyingi xulosa (ball va foizlarsiz) va birinchi hafta hajmi. */
  app.get('/paywall/:goalId', async (req): Promise<PaywallRes> => {
    const { goalId } = z.object({ goalId: z.string().min(1).max(40) }).parse(req.params);
    return paywallTeaser(req.userId, goalId);
  });

  /** Rasmiy imtihon sanalari (onboarding kalendari uchun) — bugundan keyingilar. */
  app.get('/exam-dates', async (req): Promise<ExamDateView[]> => {
    const { exam, subject } = z.object({ exam: z.enum(EXAM_CODES as [ExamCode, ...ExamCode[]]), subject: z.string().max(40).optional() }).parse(req.query);
    const rows = await prisma.examDate.findMany({
      where: { examCode: exam, date: { gt: tashkentToday() }, ...(subject ? { OR: [{ subjectSlug: null }, { subjectSlug: subject }] } : {}) },
      orderBy: { date: 'asc' },
      take: 60,
    });
    return rows.map((r) => ({ date: r.date, note: r.note }));
  });
}
