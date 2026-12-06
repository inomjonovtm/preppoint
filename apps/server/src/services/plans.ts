import { addDaysStr, buildPlan, shiftMissed, tashkentToday, type PlanItemState, type PlanItemView, type PlanPractice, type PlanRes, type TodayRes } from '@marra/shared';
import type { Goal, PlanItem, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { planLockDate } from './access';
import { toGoalSummary } from './goalSummary';
import { activeExamPasses, examProOf, hasExamPro } from './subscription';

/** Maqsadga tegishli nashr qilingan testlar: imtihon (+ Milliy fani, + IELTS turi). */
export function testScope(goal: Pick<Goal, 'examCode' | 'subjectSlug' | 'variant'>): Prisma.TestWhereInput {
  return {
    status: 'published',
    subject: { examCode: goal.examCode, ...(goal.subjectSlug ? { slug: goal.subjectSlug } : {}) },
    ...(goal.variant ? { OR: [{ variant: null }, { variant: goal.variant }] } : {}),
  };
}

/** Oxirgi daraja testi yoki mock natijasidan mavzular aniqligi (0..1); zaiflik — 1 − aniqlik. */
async function accuracyOf(goalId: string): Promise<Record<string, number>> {
  const last = await prisma.attempt.findFirst({ where: { goalId, status: 'submitted', kind: { in: ['mock', 'diagnostic'] } }, orderBy: { submittedAt: 'desc' }, select: { result: true } });
  const topics = (last?.result as { topics?: { topicId: string; correct: number; total: number }[] } | null)?.topics ?? [];
  return Object.fromEntries(topics.filter((t) => t.total > 0).map((t) => [t.topicId, t.correct / t.total]));
}

/**
 * Testlar qiyinligi (1..3): savollar `difficulty` sining o'rtachasi — bitta guruhlangan so'rov bilan (keshsiz: saveTree
 * yoki seed savol qiyinligini o'zgartirsa, keyingi reja darhol hisobga oladi). Savolsiz test — ro'yxatda yo'q.
 */
export async function testDifficulties(testIds: string[]): Promise<Map<string, number>> {
  if (!testIds.length) return new Map();
  const rows = await prisma.$queryRaw<{ test_id: string; d: number }[]>`
    SELECT s.test_id, AVG(q.difficulty)::float8 AS d FROM questions q JOIN test_sections s ON s.id = q.section_id
    WHERE s.test_id = ANY(${testIds}) GROUP BY s.test_id`;
  return new Map(rows.map((r) => [r.test_id, Number(r.d)]));
}

/**
 * Rejani bugundan (bugun bajarilgan vazifa bo'lsa — ertadan) qayta tuzadi. O'tgan, bajarilgan va urinishga
 * bog'langan elementlarga tegilmaydi.
 */
export async function regeneratePlan(goalId: string, today = tashkentToday()): Promise<void> {
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId } });
  const scope = testScope(goal);
  const [diag, mocks, practice, diagDone, doneToday] = await Promise.all([
    prisma.test.findFirst({ where: { ...scope, kind: 'diagnostic' }, orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }], select: { id: true } }),
    prisma.test.findMany({ where: { ...scope, kind: 'mock' }, orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }], select: { id: true } }),
    prisma.test.findMany({ where: { ...scope, kind: 'practice', topicId: { not: null } }, orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }], select: { id: true, topicId: true, minutes: true } }),
    prisma.attempt.count({ where: { goalId, status: 'submitted', kind: 'diagnostic' } }),
    prisma.planItem.count({ where: { goalId, date: today, status: 'done' } }),
  ]);
  const baseline = (goal.baseline ?? {}) as { type?: string };
  const start = doneToday ? addDaysStr(today, 1) : today;
  // har mavzuning barcha mashq testlari qiyinligi bilan: reja mavzu bo'yicha maqsad qiyinlikka eng yaqinini tanlaydi
  const [difficulty, accuracy] = await Promise.all([testDifficulties(practice.map((p) => p.id)), accuracyOf(goalId)]);
  const pool: PlanPractice[] = practice
    .filter((p) => p.topicId && difficulty.has(p.id))
    .map((p) => ({ topicId: p.topicId!, testId: p.id, minutes: Math.min(30, Math.max(5, p.minutes)), difficulty: difficulty.get(p.id) }));
  const drafts = buildPlan({
    today: start,
    examDate: goal.examDate,
    minutesPerDay: goal.minutesPerDay,
    studyDays: goal.studyDays,
    needsDiagnostic: baseline.type === 'unknown' && diagDone === 0,
    diagnosticTestId: diag?.id ?? null,
    mockTestIds: mocks.map((m) => m.id),
    practice: pool,
    weakness: Object.fromEntries(Object.entries(accuracy).map(([k, v]) => [k, 1 - v])),
    accuracy,
  });
  await prisma.$transaction([
    prisma.planItem.deleteMany({ where: { goalId, date: { gte: today }, status: 'todo', attemptId: null } }),
    prisma.planItem.createMany({ data: drafts.map((d) => ({ goalId, date: d.date, kind: d.kind, testId: d.testId, topicId: d.topicId, minutes: d.minutes })) }),
  ]);
}

/** O'tib ketgan bajarilmaganlar → «missed», nusxasi keyingi bo'sh o'qish kuniga (worker har kuni chaqiradi). */
export async function applyShiftMissed(goalId: string, today = tashkentToday()): Promise<number> {
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId }, include: { items: true } });
  const states: PlanItemState[] = goal.items.map((i) => ({ id: i.id, date: i.date, kind: i.kind as PlanItemState['kind'], testId: i.testId, topicId: i.topicId, minutes: i.minutes, status: i.status as PlanItemState['status'] }));
  const out = shiftMissed(states, today, goal.studyDays, goal.examDate);
  const missed = out.filter((o) => o.id && o.status === 'missed' && goal.items.find((i) => i.id === o.id)?.status === 'todo').map((o) => o.id);
  const copies = out.filter((o) => !o.id);
  await prisma.$transaction([
    prisma.planItem.updateMany({ where: { id: { in: missed } }, data: { status: 'missed' } }),
    prisma.planItem.createMany({ data: copies.map((c) => ({ goalId, date: c.date, kind: c.kind, testId: c.testId, topicId: c.topicId, minutes: c.minutes })) }),
  ]);
  return missed.length;
}

/** Reja elementlari nomlari: mashq — mavzu nomi, mock/daraja testi — test nomi. */
async function titlesFor(items: PlanItem[]): Promise<(i: PlanItem) => string> {
  const testIds = [...new Set(items.map((i) => i.testId).filter((x): x is string => !!x))];
  const topicIds = [...new Set(items.map((i) => i.topicId).filter((x): x is string => !!x))];
  const [tests, topics] = await Promise.all([
    prisma.test.findMany({ where: { id: { in: testIds } }, select: { id: true, title: true } }),
    prisma.topic.findMany({ where: { id: { in: topicIds } }, select: { id: true, title: true } }),
  ]);
  const t = new Map(tests.map((x) => [x.id, x.title]));
  const p = new Map(topics.map((x) => [x.id, x.title]));
  return (i) => {
    if (i.kind === 'diagnostic') return 'Daraja testi';
    if (i.kind === 'review') return 'Takrorlash: zaif mavzular';
    if (i.kind === 'mock') return t.get(i.testId ?? '') ?? "To'liq mock";
    return (i.topicId && p.get(i.topicId)) || t.get(i.testId ?? '') || 'Mashq';
  };
}

function toView(i: PlanItem, title: string, lockFrom: string | null): PlanItemView {
  return {
    id: i.id,
    date: i.date,
    kind: i.kind as PlanItemView['kind'],
    title,
    minutes: i.minutes,
    status: i.status as PlanItemView['status'],
    testId: i.testId,
    attemptId: i.attemptId,
    locked: !!lockFrom && i.date >= lockFrom && i.kind !== 'diagnostic',
  };
}

async function ownGoal(userId: string, goalId: string) {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId, active: true } });
  if (!goal) throw notFound('Maqsad topilmadi');
  return goal;
}

/** Shaxsiy reja — Pro. Tekin: `locked: true`, elementlar bo'sh, maqsad xulosasi bor (reja fonda tuzilib turadi). */
export async function planView(userId: string, goalId: string): Promise<PlanRes> {
  const [goal, user] = await Promise.all([ownGoal(userId, goalId), prisma.user.findUniqueOrThrow({ where: { id: userId } })]);
  // shu maqsad imtihoni uchun Pro
  const pro = await hasExamPro(user, goal.examCode);
  const lockedFrom = planLockDate(goal, pro);
  if (!pro) return { goal: await toGoalSummary(goal, tashkentToday(), false), items: [], lockedFrom, locked: true };
  const items = await prisma.planItem.findMany({ where: { goalId }, orderBy: [{ date: 'asc' }, { kind: 'asc' }] });
  const title = await titlesFor(items);
  return { goal: await toGoalSummary(goal, tashkentToday(), true), items: items.map((i) => toView(i, title(i), lockedFrom)), lockedFrom, locked: false };
}

export async function todayView(userId: string, today = tashkentToday()): Promise<TodayRes> {
  const [goals, user, passes] = await Promise.all([prisma.goal.findMany({ where: { userId, active: true }, orderBy: { createdAt: 'asc' } }), prisma.user.findUniqueOrThrow({ where: { id: userId } }), activeExamPasses(userId)]);
  const out: TodayRes = { date: today, goals: [] };
  for (const goal of goals) {
    // har maqsad — o'z imtihoni bo'yicha Pro
    if (!examProOf(user, passes, goal.examCode)) {
      out.goals.push({ goal: await toGoalSummary(goal, today, false), items: [], nextMock: null, locked: true });
      continue;
    }
    const [items, next] = await Promise.all([
      prisma.planItem.findMany({ where: { goalId: goal.id, date: today }, orderBy: { kind: 'asc' } }),
      prisma.planItem.findFirst({ where: { goalId: goal.id, kind: 'mock', status: 'todo', date: { gte: today } }, orderBy: { date: 'asc' }, select: { date: true } }),
    ]);
    const title = await titlesFor(items);
    out.goals.push({ goal: await toGoalSummary(goal, today, true), items: items.map((i) => toView(i, title(i), null)), nextMock: next?.date ?? null, locked: false });
  }
  return out;
}

/** Bot /reja va eslatmalar uchun: bugungi bajarilmagan vazifalar (maqsad yo'q — null). */
export async function todayList(userId: string, today = tashkentToday()): Promise<{ title: string; minutes: number }[] | null> {
  const t = await todayView(userId, today);
  if (!t.goals.length) return null;
  return t.goals.flatMap((g) => g.items.filter((i) => i.status === 'todo' && !i.locked).map((i) => ({ title: `${g.goal.subjectTitle}: ${i.title}`, minutes: i.minutes })));
}
