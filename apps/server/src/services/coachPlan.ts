/**
 * Kechki AI reja (spetsifikatsiya 6): har faol Pro maqsad uchun kuniga bir marta — sur'at, yuklama, 7 kunlik oynani
 * qayta tuzish, o'zgarishlar jurnali va `GoalDay` yozuvi. Kun ichida: mashq natijasiga qarab shu kunning keyingi
 * mashqini qiyinlashtirish / osonlashtirish.
 */
import { EXAMS, addDaysStr, isoWeekday, missedStreak, nextLoadBoost, paceStatus, planChanges, planDonePct, tashkentClock, tashkentToday } from '@marra/shared';
import { Prisma, type GoalDay } from '@prisma/client';
import { prisma } from '../db';
import { log } from '../lib/log';
import { onAttemptSubmitted } from './attempts';
import { toGoalSummary } from './goalSummary';
import { ensureProStart, rebuildWindow, testDifficulties, testScope } from './plans';

const NIGHT_FROM = '00:30';
const NIGHT_UNTIL = '05:00';
const BATCH = 50;

const scaleSpan = (exam: string) => {
  const s = EXAMS.find((e) => e.code === exam)?.scale;
  return s ? s.max - s.min : 1;
};

function studyDaysBetween(from: string, until: string, studyDays: number[]): number {
  let n = 0;
  for (let d = from; d < until; d = addDaysStr(d, 1)) if (studyDays.includes(isoWeekday(d))) n++;
  return n;
}

/** Bitta maqsad: bugungi `GoalDay` (bor bo'lsa — o'sha). Pro'siz — null (proSince tozalanadi). */
export async function nightlyGoal(goalId: string, today = tashkentToday()): Promise<GoalDay | null> {
  const existing = await prisma.goalDay.findUnique({ where: { goalId_date: { goalId, date: today } } });
  if (existing) return existing;
  if (!(await ensureProStart(goalId, today))) return null;
  let goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId } });
  if (!goal.active || goal.examDate <= today) return null;

  const items = await prisma.planItem.findMany({ where: { goalId }, select: { date: true, status: true, minutes: true, source: true } });
  const donePct = planDonePct(items as never, goal.proSince, today);
  const streak = missedStreak(items as never, goal.studyDays, today, goal.proSince);
  const predicted = (await toGoalSummary(goal, today, true)).predicted;
  const status = paceStatus({ donePct, streak, predicted, target: goal.target, scaleSpan: scaleSpan(goal.examCode) });

  // yuklama: 3+ kun o'tkazilsa oshadi, 7 kun ketma-ket rejada bo'lsa kamayadi
  const recent = await prisma.goalDay.findMany({ where: { goalId }, orderBy: { date: 'desc' }, take: 7, select: { status: true } });
  let onTrackDays = status === 'behind' ? 0 : 1;
  for (const r of recent) {
    if (r.status === 'behind') break;
    onTrackDays++;
  }
  const weekAgo = addDaysStr(today, -7);
  const missedMinutes = items.filter((i) => i.status === 'missed' && i.date >= weekAgo && (!goal.proSince || i.date >= goal.proSince)).reduce((s, i) => s + i.minutes, 0);
  const remainingMinutes = goal.minutesPerDay * studyDaysBetween(today, goal.examDate, goal.studyDays);
  const boost = nextLoadBoost({ current: goal.loadBoost, streak, missedMinutes, remainingMinutes, onTrackDays });
  if (boost !== goal.loadBoost) goal = await prisma.goal.update({ where: { id: goalId }, data: { loadBoost: boost } });

  const { before, after, mastery } = await rebuildWindow(goal, today);
  const changes = planChanges(before, after, mastery);
  const yesterday = addDaysStr(today, -1);
  const minutesDone = items.filter((i) => i.date === yesterday && i.status === 'done').reduce((s, i) => s + i.minutes, 0);
  const masteryJson = Object.fromEntries(Object.entries(mastery).map(([k, v]) => [k, { m: Math.round(v.m * 1000) / 1000, n: Math.round(v.n * 10) / 10 }]));
  const data = {
    mastery: masteryJson as Prisma.InputJsonValue,
    predicted,
    planDonePct: donePct,
    minutesDone,
    status,
    missedStreak: streak,
    changes: changes as unknown as Prisma.InputJsonValue,
  };
  // parallel ishchi bir vaqtda yozsa — bittasi qoladi
  return prisma.goalDay.upsert({ where: { goalId_date: { goalId, date: today } }, create: { goalId, date: today, ...data }, update: {} });
}

/** Worker: Toshkent 00:30–05:00 oralig'ida bugungi yozuvi yo'q faol maqsadlarni 50 tadan qayta ishlaydi. */
export async function nightlyTick(now = new Date()): Promise<number> {
  const clock = tashkentClock(now);
  if (clock < NIGHT_FROM || clock >= NIGHT_UNTIL) return 0;
  const today = tashkentToday(now);
  const goals = await prisma.goal.findMany({
    where: { active: true, examDate: { gt: today }, days: { none: { date: today } }, user: { isBanned: false } },
    select: { id: true },
    take: BATCH,
  });
  let n = 0;
  for (const g of goals) {
    try {
      if (await nightlyGoal(g.id, today)) n++;
      // Pro'siz maqsad ham bugun qayta tanlanmasin
      else await prisma.goalDay.upsert({ where: { goalId_date: { goalId: g.id, date: today } }, create: { goalId: g.id, date: today, planDonePct: 100, status: 'inactive' }, update: {} });
    } catch (err) {
      log.warn({ err, goalId: g.id }, 'nightly plan failed');
    }
  }
  return n;
}

/**
 * Mashq topshirilgach: ≥ 85% — shu kunning shu mavzudagi keyingi (boshlanmagan) mashqi qiyinroq testga, ≤ 40% —
 * osonroqqa almashtiriladi. Faqat reja orqali boshlangan urinishlar.
 */
export async function adaptAfterPractice(attemptId: string): Promise<void> {
  const a = await prisma.attempt.findUnique({ where: { id: attemptId }, select: { status: true, kind: true, planItemId: true, result: true, test: { select: { topicId: true } } } });
  if (!a || a.status !== 'submitted' || a.kind !== 'practice' || !a.planItemId || !a.test.topicId) return;
  const r = (a.result ?? {}) as { correctCount?: number; questionCount?: number };
  if (!r.questionCount) return;
  const pct = (r.correctCount ?? 0) / r.questionCount;
  if (pct < 0.85 && pct > 0.4) return;
  const item = await prisma.planItem.findUnique({ where: { id: a.planItemId }, include: { goal: true } });
  if (!item) return;
  const next = await prisma.planItem.findFirst({
    where: { goalId: item.goalId, date: item.date, kind: 'practice', status: 'todo', attemptId: null, topicId: a.test.topicId, id: { not: item.id } },
    orderBy: { id: 'asc' },
  });
  if (!next?.testId) return;
  if (await prisma.attempt.count({ where: { planItemId: next.id, status: 'in_progress' } })) return;
  const pool = await prisma.test.findMany({ where: { ...testScope(item.goal), kind: 'practice', topicId: a.test.topicId }, select: { id: true } });
  const diff = await testDifficulties(pool.map((p) => p.id));
  const cur = diff.get(next.testId) ?? 2;
  const harder = pct >= 0.85;
  let best: { id: string; d: number } | null = null;
  for (const [id, d] of diff) {
    if (harder ? d <= cur + 0.01 : d >= cur - 0.01) continue;
    if (!best || (harder ? d < best.d : d > best.d)) best = { id, d };
  }
  if (best) await prisma.planItem.update({ where: { id: next.id }, data: { testId: best.id } });
}

onAttemptSubmitted(async (attempt) => {
  if (attempt.kind === 'practice') await adaptAfterPractice(attempt.id).catch((err) => log.warn({ err, attemptId: attempt.id }, 'adapt after practice failed'));
});

