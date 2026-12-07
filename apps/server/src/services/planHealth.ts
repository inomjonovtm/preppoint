/**
 * Owner paneli «AI reja»: barcha faol Pro maqsadlar bo'yicha kechki hisobot (GoalDay) holati — har maqsadning
 * eng oxirgi hisobotidan (qayta hisoblamaydi, shuning uchun arzon), 30 kunlik voronka va shu oydagi AI xarajati turlari.
 */
import { EXAMS, addDaysStr, tashkentDayStartOf, tashkentMonth, tashkentToday, type AdminPlanHealth, type AdminPlanHealthRow } from '@marra/shared';
import { prisma } from '../db';
import { settings } from './settings';

const ROWS_LIMIT = 100;
const FUNNEL_DAYS = 30;
const cents = (n: number) => Math.round(n * 100) / 100;

/** AiUsage.reviewId → xarajat turi. */
export function usageKind(reviewId: string): keyof AdminPlanHealth['ai']['month'] {
  if (reviewId === 'chat') return 'chat';
  if (reviewId === 'coach') return 'coach';
  if (reviewId.startsWith('speaking:')) return 'speaking';
  if (reviewId.startsWith('tutor:')) return 'tutor';
  if (reviewId.startsWith('gen:')) return 'generator';
  return 'grading';
}

const fmtScore = (exam: string, v: number) => (exam === 'ielts' ? v.toFixed(1) : String(Math.round(v)));

export async function planHealth(now = new Date()): Promise<AdminPlanHealth> {
  const today = tashkentToday(now);
  const goals = await prisma.goal.findMany({
    where: { active: true, examDate: { gt: today }, proSince: { not: null }, user: { isBanned: false } },
    select: { id: true, userId: true, examCode: true, target: true, examDate: true, user: { select: { firstName: true, username: true } } },
  });
  const ids = goals.map((g) => g.id);
  const days = ids.length
    ? await prisma.goalDay.findMany({ where: { goalId: { in: ids }, date: { lte: today } }, orderBy: [{ goalId: 'asc' }, { date: 'desc' }], distinct: ['goalId'] })
    : [];
  const dayOf = new Map(days.map((d) => [d.goalId, d]));
  const tonight = days.filter((d) => d.date === today);

  const flagged = goals.filter((g) => {
    const d = dayOf.get(g.id);
    return d && (d.status === 'behind' || d.missedStreak >= 2);
  });
  const members = flagged.length
    ? await prisma.centerMember.findMany({ where: { userId: { in: flagged.map((g) => g.userId) }, status: 'approved' }, include: { center: { select: { name: true } } } })
    : [];
  const memberOf = new Map(members.map((m) => [m.userId, m]));
  const rows: AdminPlanHealthRow[] = flagged.map((g) => {
    const d = dayOf.get(g.id)!;
    const m = memberOf.get(g.userId);
    return {
      goalId: g.id,
      userId: g.userId,
      name: m?.fullName.trim() || g.user.firstName?.trim() || "O'quvchi",
      username: g.user.username ?? null,
      center: m?.center.name ?? null,
      group: m?.groupName || null,
      exam: EXAMS.find((e) => e.code === g.examCode)?.short ?? g.examCode.toUpperCase(),
      donePct: d.planDonePct,
      missedStreak: d.missedStreak,
      status: d.status as AdminPlanHealthRow['status'],
      predicted: d.predicted == null ? null : fmtScore(g.examCode, d.predicted),
      target: fmtScore(g.examCode, g.target),
      examDate: g.examDate,
      asOf: d.date,
    };
  });
  rows.sort((a, b) => b.missedStreak - a.missedStreak || a.donePct - b.donePct || a.name.localeCompare(b.name));

  const behind = days.filter((d) => d.status === 'behind' || d.missedStreak >= 2).length;
  const nightlyAt = tonight.reduce<Date | null>((a, d) => (!a || d.createdAt > a ? d.createdAt : a), null);

  // Voronka: oxirgi 30 kunda ro'yxatdan o'tganlar → ulardan daraja testini topshirganlar → to'laganlar
  const since = tashkentDayStartOf(addDaysStr(today, -(FUNNEL_DAYS - 1)));
  const cohort = { createdAt: { gte: since } };
  const [signups, diagnostics, paid, usage] = await Promise.all([
    prisma.user.count({ where: cohort }),
    prisma.user.count({ where: { ...cohort, attempts: { some: { kind: 'diagnostic', status: 'submitted' } } } }),
    prisma.user.count({ where: { ...cohort, payments: { some: { status: 'paid' } } } }),
    prisma.aiUsage.groupBy({ by: ['reviewId'], where: { createdAt: { gte: tashkentDayStartOf(`${tashkentMonth(now)}-01`) } }, _sum: { costUsd: true } }),
  ]);
  const month = { chat: 0, coach: 0, speaking: 0, tutor: 0, generator: 0, grading: 0, total: 0 };
  for (const u of usage) {
    const c = u._sum.costUsd ?? 0;
    month[usageKind(u.reviewId)] += c;
    month.total += c;
  }
  for (const k of Object.keys(month) as (keyof typeof month)[]) month[k] = cents(month[k]);

  return {
    today,
    stats: {
      activePro: goals.length,
      reported: days.length,
      onTrack: days.length - behind,
      behind,
      missed3: days.filter((d) => d.missedStreak >= 3).length,
      nightlyDone: tonight.length,
      nightlyAt: nightlyAt?.toISOString() ?? null,
    },
    coach: { ai: tonight.filter((d) => d.coachSource === 'ai').length, template: tonight.filter((d) => d.coachSource !== 'ai').length },
    funnel: { days: FUNNEL_DAYS, signups, diagnostics, paid },
    ai: { month, budget: { total: settings.num('ai.monthlyBudgetUsd'), chat: settings.num('tutor.monthlyBudgetUsd'), coach: settings.num('coach.monthlyBudgetUsd') } },
    rows: rows.slice(0, ROWS_LIMIT),
  };
}
