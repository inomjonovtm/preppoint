/**
 * «Darajangiz» ekrani: mavzular o'zlashtirishi (oxirgi kechki yozuvdan, bo'lmasa jonli), 14 kunlik o'zgarish,
 * joriy hafta kalendari va so'nggi 7 kundagi reja o'zgarishlari.
 */
import { addDaysStr, isoWeekday, tashkentToday, type ProgressRes, type TopicMastery } from '@marra/shared';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { goalMastery, goalTopics } from './goalMastery';

type MasteryJson = Record<string, TopicMastery>;

export async function progressView(userId: string, goalId: string, today = tashkentToday()): Promise<ProgressRes> {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId, active: true } });
  if (!goal) throw notFound('Maqsad topilmadi');
  const [latest, old, recent, topics] = await Promise.all([
    prisma.goalDay.findFirst({ where: { goalId, status: { not: 'inactive' } }, orderBy: { date: 'desc' } }),
    prisma.goalDay.findFirst({ where: { goalId, status: { not: 'inactive' }, date: { lte: addDaysStr(today, -14) } }, orderBy: { date: 'desc' }, select: { mastery: true } }),
    prisma.goalDay.findMany({ where: { goalId, date: { gt: addDaysStr(today, -7) } }, orderBy: { date: 'desc' }, select: { date: true, changes: true } }),
    goalTopics(goal),
  ]);
  const now: MasteryJson = latest ? (latest.mastery as unknown as MasteryJson) : (await goalMastery(goal, today)).mastery;
  const before = (old?.mastery ?? null) as unknown as MasteryJson | null;
  const pctOf = (m: MasteryJson | null, id: string) => (m?.[id] && m[id].n > 0 ? Math.round(m[id].m * 100) : null);
  const title = new Map(topics.map((t) => [t.id, t.title]));

  // joriy hafta: dushanbadan yakshanbagacha
  const monday = addDaysStr(today, 1 - isoWeekday(today));
  const days = Array.from({ length: 7 }, (_, k) => addDaysStr(monday, k));
  const items = await prisma.planItem.findMany({ where: { goalId, date: { gte: days[0], lte: days[6] } }, select: { date: true, kind: true, status: true } });
  const week = days.map((date) => {
    const its = items.filter((i) => i.date === date);
    const done = its.filter((i) => i.status === 'done').length;
    let state: ProgressRes['week'][number]['state'];
    if (!goal.studyDays.includes(isoWeekday(date))) state = 'rest';
    else if (its.length && done === its.length) state = 'done';
    else if (done > 0) state = 'partial';
    else if (date < today) state = 'missed';
    else if (its.some((i) => i.kind === 'mock')) state = 'mock';
    else state = 'todo';
    return { date, state };
  });

  const changes = recent.flatMap((d) =>
    ((d.changes ?? []) as { code: 'less' | 'more'; topicId: string; pct: number }[])
      .filter((c) => title.has(c.topicId))
      .map((c) => ({ date: d.date, code: c.code, topic: title.get(c.topicId)!, pct: c.pct })),
  );

  return {
    topics: topics.map((t) => {
      const pct = pctOf(now, t.id);
      const was = pctOf(before, t.id);
      return { topicId: t.id, title: t.title, pct, trend14: pct !== null && was !== null ? pct - was : null };
    }),
    week,
    changes: changes.slice(0, 10),
  };
}
