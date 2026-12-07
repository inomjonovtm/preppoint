/**
 * Owner paneli «AI reja»: barcha faol Pro maqsadlar bo'yicha kechki hisobot (GoalDay) holati — har maqsadning
 * eng oxirgi hisobotidan (qayta hisoblamaydi, shuning uchun arzon), 30 kunlik voronka va shu oydagi AI xarajati turlari.
 */
import { EXAMS, addDaysStr, tashkentDayStartOf, tashkentMonth, tashkentToday, type AdminPlanHealth, type AdminPlanHealthRow } from '@marra/shared';
import { prisma } from '../db';
import { settings } from './settings';

/** Sur'at holatlari (coachPlan.PACE_STATUSES bilan bir xil; kechki xato/nofaol belgilar — 'error' | 'inactive' — bunga kirmaydi). */
const PACE = ['ahead', 'on_track', 'behind'];
const ROWS_LIMIT = 100;
const FUNNEL_DAYS = 30;
const cents = (n: number) => Math.round(n * 100) / 100;
const fmtScore = (exam: string, v: number) => (exam === 'ielts' ? v.toFixed(1) : String(Math.round(v)));

type LatestDay = { goalId: string; date: string; planDonePct: number; status: string; missedStreak: number; predicted: number | null };

export async function planHealth(now = new Date()): Promise<AdminPlanHealth> {
  const today = tashkentToday(now);
  const goals = await prisma.goal.findMany({
    where: { active: true, examDate: { gt: today }, proSince: { not: null }, user: { isBanned: false } },
    select: { id: true, userId: true, examCode: true, target: true, examDate: true, user: { select: { firstName: true, username: true } } },
  });
  const ids = goals.map((g) => g.id);
  // Har maqsadning eng oxirgi haqiqiy hisoboti (xato/nofaol belgilar va joriy Pro davridan oldingilar emas) —
  // DISTINCT ON bazada, faqat kerakli ustunlar (mastery/changes JSON yuklanmaydi)
  const [latest, tonight] = ids.length
    ? await Promise.all([
        prisma.$queryRaw<LatestDay[]>`
          SELECT DISTINCT ON (d.goal_id) d.goal_id AS "goalId", d.date, d.plan_done_pct AS "planDonePct", d.status,
                 d.missed_streak AS "missedStreak", d.predicted
          FROM goal_days d JOIN goals g ON g.id = d.goal_id
          WHERE d.goal_id = ANY(${ids}) AND d.date <= ${today} AND d.date >= g.pro_since
            AND d.status = ANY(${PACE})
          ORDER BY d.goal_id, d.date DESC`,
        prisma.goalDay.findMany({ where: { goalId: { in: ids }, date: today }, select: { status: true, coachSource: true, createdAt: true } }),
      ])
    : [[], []];
  const dayOf = new Map(latest.map((d) => [d.goalId, d]));
  const isPace = (s: string) => PACE.includes(s);
  const tonightOk = tonight.filter((d) => isPace(d.status));
  const flaggedDay = (d: LatestDay) => d.status === 'behind' || d.missedStreak >= 2;

  const flagged = goals.filter((g) => {
    const d = dayOf.get(g.id);
    return !!d && flaggedDay(d);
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

  const nightlyAt = tonightOk.reduce<Date | null>((a, d) => (!a || d.createdAt > a ? d.createdAt : a), null);

  // Voronka: oxirgi 30 kunda ro'yxatdan o'tganlar → ulardan daraja testini topshirganlar → ulardan to'laganlar
  const since = tashkentDayStartOf(addDaysStr(today, -(FUNNEL_DAYS - 1)));
  const cohort = { createdAt: { gte: since } };
  const diag = { attempts: { some: { kind: 'diagnostic', status: 'submitted' } } };
  const monthFrom = tashkentDayStartOf(`${tashkentMonth(now)}-01`);
  const [signups, diagnostics, paid, usage] = await Promise.all([
    prisma.user.count({ where: cohort }),
    prisma.user.count({ where: { ...cohort, ...diag } }),
    prisma.user.count({ where: { ...cohort, ...diag, payments: { some: { status: 'paid' } } } }),
    // xarajat turlari bazada guruhlanadi (har sharh/sessiya alohida guruh bo'lib ketmaydi)
    prisma.$queryRaw<{ kind: keyof AdminPlanHealth['ai']['month']; cost: number }[]>`
      SELECT CASE WHEN review_id = 'chat' THEN 'chat'
                  WHEN review_id = 'coach' THEN 'coach'
                  WHEN review_id LIKE 'speaking:%' THEN 'speaking'
                  WHEN review_id LIKE 'tutor:%' THEN 'tutor'
                  WHEN review_id LIKE 'gen:%' THEN 'generator'
                  ELSE 'grading' END AS kind,
             COALESCE(SUM(cost_usd), 0)::float8 AS cost
      FROM ai_usage WHERE created_at >= ${monthFrom} GROUP BY 1`,
  ]);
  const month = { chat: 0, coach: 0, speaking: 0, tutor: 0, generator: 0, grading: 0, total: 0 };
  for (const u of usage) {
    month[u.kind] += Number(u.cost);
    month.total += Number(u.cost);
  }
  for (const k of Object.keys(month) as (keyof typeof month)[]) month[k] = cents(month[k]);

  const behind = latest.filter(flaggedDay).length;
  return {
    today,
    stats: {
      activePro: goals.length,
      reported: latest.length,
      onTrack: latest.length - behind,
      behind,
      missed3: latest.filter((d) => d.missedStreak >= 3).length,
      nightlyDone: tonightOk.length,
      failedTonight: tonight.filter((d) => d.status === 'error').length,
      nightlyAt: nightlyAt?.toISOString() ?? null,
    },
    coach: { ai: tonightOk.filter((d) => d.coachSource === 'ai').length, template: tonightOk.filter((d) => d.coachSource !== 'ai').length },
    funnel: { days: FUNNEL_DAYS, signups, diagnostics, paid },
    ai: { month, budget: { total: settings.num('ai.monthlyBudgetUsd'), chat: settings.num('tutor.monthlyBudgetUsd'), coach: settings.num('coach.monthlyBudgetUsd') } },
    rows: rows.slice(0, ROWS_LIMIT),
    rowsTotal: rows.length,
  };
}
