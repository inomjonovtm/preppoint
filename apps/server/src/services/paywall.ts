/**
 * To'lov oynasi ma'lumoti (qattiq paywall): daraja testidan keyin — eng kuchli mavzu va «eng ko'p ball beradigan»
 * 1–2 mavzu (faqat nomlari), birinchi hafta hajmi. Ball, foiz va bashorat yuborilmaydi — ular Pro.
 */
import { diffDays, tashkentToday, type ExamCode, type PaywallRes } from '@marra/shared';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { previewWeek, testScope } from './plans';

type TopicRow = { topicId: string; correct: number; total: number };

export async function paywallTeaser(userId: string, goalId: string, today = tashkentToday()): Promise<PaywallRes> {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId, active: true } });
  if (!goal) throw notFound('Maqsad topilmadi');
  const diag = await prisma.attempt.findFirst({
    where: { userId, status: 'submitted', kind: 'diagnostic', test: testScope(goal) },
    orderBy: { submittedAt: 'desc' },
    select: { result: true },
  });
  const rows = ((diag?.result as { topics?: TopicRow[] } | null)?.topics ?? []).filter((t) => t.total > 0);
  const all = rows.reduce((s, t) => s + t.total, 0);
  const strong = [...rows].sort((a, b) => b.correct / b.total - a.correct / a.total || b.total - a.total)[0];
  // ballga eng katta hissa: (1 − aniqlik) × mavzu ulushi; to'liq to'g'ri mavzular kirmaydi
  const gain = rows
    .filter((t) => t.correct < t.total && t.topicId !== strong?.topicId)
    .map((t) => ({ id: t.topicId, v: (1 - t.correct / t.total) * (t.total / all) }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 2);
  const ids = [strong?.topicId, ...gain.map((g) => g.id)].filter((x): x is string => !!x);
  const titles = new Map((await prisma.topic.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } })).map((t) => [t.id, t.title]));
  return {
    examCode: goal.examCode as ExamCode,
    daysLeft: Math.max(0, diffDays(today, goal.examDate)),
    target: goal.target,
    diagnosticDone: !!diag,
    teaser: { strong: strong ? titles.get(strong.topicId) ?? null : null, gain: gain.map((g) => titles.get(g.id)).filter((x): x is string => !!x) },
    firstWeek: await previewWeek(goal, today),
  };
}
