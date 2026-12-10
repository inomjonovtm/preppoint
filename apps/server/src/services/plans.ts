import { EXAMS, addDaysStr, buildPlan, isoWeekday, missedStreak, paceStatus, planDonePct, shiftMissed, tashkentToday, type PaceItem, type PlanReason, type Section, type TodayGoal, type PlanItemDraft, type PlanItemState, type PlanItemView, type PlanPractice, type PlanRes, type TodayRes, type TopicMastery } from '@marra/shared';
import { Prisma, type Goal, type PlanItem } from '@prisma/client';
import { goalMastery, PRODUCTIVE_SKILLS, skillOfTopic } from './goalMastery';
import { speakingAvailable } from './ai/budget';
import { coachTemplate } from './coach';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { planLockDate } from './access';
import { toGoalSummary } from './goalSummary';
import { activeExamPasses, examProOf, hasExamPro } from './subscription';
import { DRILL_MIN_TOPIC_QUESTIONS, drillTopicCounts } from './drillPool';

/** Maqsadga tegishli nashr qilingan testlar: imtihon (+ Milliy fani, + IELTS turi). */
export function testScope(goal: Pick<Goal, 'examCode' | 'subjectSlug' | 'variant'>): Prisma.TestWhereInput {
  return {
    status: 'published',
    subject: { examCode: goal.examCode, ...(goal.subjectSlug ? { slug: goal.subjectSlug } : {}) },
    ...(goal.variant ? { OR: [{ variant: null }, { variant: goal.variant }] } : {}),
  };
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

const DAY_WINDOW = 7;
const isProtected = (i: Pick<PlanItem, 'status' | 'attemptId' | 'source'>) => i.status !== 'todo' || !!i.attemptId || i.source !== 'plan';

/** Rejaning umumiy kirishi: testlar havzasi, o'zlashtirishdan zaiflik/aniqlik va bahosiz (kvota) mavzular. */
async function planContext(goal: Goal, today: string) {
  const scope = testScope(goal);
  const [diag, mocks, practice, diagDone, { mastery, topics }] = await Promise.all([
    prisma.test.findFirst({ where: { ...scope, kind: 'diagnostic' }, orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }], select: { id: true } }),
    prisma.test.findMany({ where: { ...scope, kind: 'mock' }, orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }], select: { id: true } }),
    prisma.test.findMany({ where: { ...scope, kind: 'practice', topicId: { not: null } }, orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }], select: { id: true, topicId: true, minutes: true } }),
    prisma.attempt.count({ where: { goalId: goal.id, status: 'submitted', kind: 'diagnostic' } }),
    goalMastery(goal, today),
  ]);
  // har mavzuning barcha mashq testlari qiyinligi bilan: reja mavzu bo'yicha maqsad qiyinlikka eng yaqinini tanlaydi
  const difficulty = await testDifficulties(practice.map((p) => p.id));
  const pool: PlanPractice[] = practice
    .filter((p) => p.topicId && difficulty.has(p.id))
    .map((p) => ({ topicId: p.topicId!, testId: p.id, minutes: Math.min(30, Math.max(5, p.minutes)), difficulty: difficulty.get(p.id) }));
  const weakness: Record<string, number> = {};
  const accuracy: Record<string, number> = {};
  for (const [id, t] of Object.entries(mastery)) {
    weakness[id] = 1 - t.m;
    if (t.n > 0) accuracy[id] = t.m;
  }
  // AI Speaking ishlasa — speaking topshirig'i (IELTS/CEFR), Speaking mavzulari kvotasi o'rniga
  const speaking = (goal.examCode === 'ielts' || goal.examCode === 'cefr') && (await speakingAvailable());
  // Writing / Speaking bahosi yo'q — vaznli tanlovdan tashqari, haftasiga bir marta
  const quotaTopics = topics.filter((t) => t.skill && PRODUCTIVE_SKILLS.has(t.skill) && !(mastery[t.id]?.n > 0) && !(speaking && t.skill === 'speaking')).map((t) => t.id);
  const speakingIds = new Set(speaking ? topics.filter((t) => t.skill === 'speaking').map((t) => t.id) : []);
  const baseline = (goal.baseline ?? {}) as { type?: string };
  return {
    mastery,
    input: {
      examDate: goal.examDate,
      minutesPerDay: goal.minutesPerDay,
      studyDays: goal.studyDays,
      needsDiagnostic: baseline.type === 'unknown' && diagDone === 0,
      diagnosticTestId: diag?.id ?? null,
      mockTestIds: mocks.map((m) => m.id),
      practice: speakingIds.size ? pool.filter((p) => !speakingIds.has(p.topicId)) : pool,
      weakness,
      vocab: { minutes: goal.minutesPerDay >= 40 ? 10 : 5 },
      ...(speaking ? { speaking: { perWeek: 2, minutes: 15 } } : {}),
      accuracy,
      quotaTopics,
      loadBoost: goal.loadBoost,
    },
  };
}

/** Kunda allaqachon (bajarilgan / surilgan) lug'at yoki speaking bo'lsa — yangisi qo'shilmaydi. */
function withoutDailyDuplicates(drafts: PlanItemDraft[], kept: Pick<PlanItem, 'date' | 'kind'>[]): PlanItemDraft[] {
  const has = new Set(kept.filter((i) => i.kind === 'vocab' || i.kind === 'speaking').map((i) => `${i.date}:${i.kind}`));
  return drafts.filter((d) => !((d.kind === 'vocab' || d.kind === 'speaking') && has.has(`${d.date}:${d.kind}`)));
}

const toRow = (goalId: string, d: PlanItemDraft) => ({ goalId, date: d.date, kind: d.kind, testId: d.testId, topicId: d.topicId, minutes: d.minutes, reason: d.reason ? (d.reason as unknown as Prisma.InputJsonValue) : Prisma.JsonNull });

/**
 * To'liq rejani bugundan (bugun bajarilgan vazifa bo'lsa — ertadan) imtihongacha qayta tuzadi — faqat shu imtihon
 * Pro'si bo'lsa (Pro'siz maqsadda reja yo'q). Bajarilgan, urinishga bog'langan, o'tkazilgan nusxa va o'quvchi surgan
 * elementlarga tegilmaydi.
 */
export async function regeneratePlan(goalId: string, today = tashkentToday()): Promise<void> {
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId } });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: goal.userId }, select: { id: true, premiumUntil: true, proUntil: true } });
  const replaceable = { goalId, date: { gte: today }, status: 'todo', attemptId: null, source: 'plan' } satisfies Prisma.PlanItemWhereInput;
  if (!(await hasExamPro(user, goal.examCode))) {
    await prisma.planItem.deleteMany({ where: replaceable });
    return;
  }
  const doneToday = await prisma.planItem.count({ where: { goalId, date: today, status: 'done' } });
  const start = doneToday ? addDaysStr(today, 1) : today;
  const [ctx, kept] = await Promise.all([
    planContext(goal, start),
    prisma.planItem.findMany({ where: { goalId, date: { gte: start }, status: 'todo', source: { not: 'plan' } }, select: { date: true, minutes: true, kind: true } }),
  ]);
  const drafts = withoutDailyDuplicates(buildPlan({ ...ctx.input, today: start, rampFrom: goal.proSince ?? start, reserved: kept }), kept);
  // boshlangan (davom etayotgan urinishli) vazifa o'chirilmaydi — topshirilganda shu elementga yoziladi
  const started = (await prisma.attempt.findMany({ where: { planItemId: { not: null }, status: 'in_progress', goalId }, select: { planItemId: true } })).map((a) => a.planItemId!);
  await prisma.$transaction([prisma.planItem.deleteMany({ where: { ...replaceable, id: { notIn: started } } }), prisma.planItem.createMany({ data: drafts.map((d) => toRow(goalId, d)) })]);
}

/**
 * Kechki qayta tuzish: faqat keyingi 7 kun. Mock, daraja testi, imtihon arafasi va himoyalangan elementlar joyida
 * qoladi; ularning daqiqasi kun yuklamasidan ayiriladi. Xatolar daftarida bugun muddati kelgan kartalar bo'lsa —
 * bugun takrorlash. Eski va yangi oyna (o'zgarishlar jurnali uchun) qaytariladi.
 */
export async function rebuildWindow(goal: Goal, today = tashkentToday()): Promise<{ before: PlanItem[]; after: PlanItemDraft[]; mastery: Record<string, TopicMastery> }> {
  const end = addDaysStr(today, DAY_WINDOW);
  const eve = addDaysStr(goal.examDate, -1);
  const [existing, due, ctx] = await Promise.all([
    prisma.planItem.findMany({ where: { goalId: goal.id, date: { gte: today, lt: end } } }),
    prisma.reviewCard.count({ where: { userId: goal.userId, examCode: goal.examCode, dueOn: { lte: today } } }),
    planContext(goal, today),
  ]);
  // boshlangan (davom etayotgan urinishli) vazifa ham himoyalangan — topshirilganda shu elementga yoziladi
  const started = new Set((await prisma.attempt.findMany({ where: { planItemId: { in: existing.map((i) => i.id) }, status: 'in_progress' }, select: { planItemId: true } })).map((a) => a.planItemId));
  // qayta tuziladigan: himoyalanmagan mashq, lug'at, speaking va (arafadan boshqa) takrorlash
  const REBUILT = new Set(['practice', 'vocab', 'speaking']);
  const before = existing.filter((i) => !isProtected(i) && !started.has(i.id) && (REBUILT.has(i.kind) || (i.kind === 'review' && i.date !== eve)));
  const replace = new Set(before.map((i) => i.id));
  const kept = existing.filter((i) => !replace.has(i.id) && i.status !== 'missed');
  const reserved = kept.map((i) => ({ date: i.date, minutes: i.minutes }));
  // mock / daraja testi / arafa kunlari — faqat qisqa lug'at (yangi mashq va speaking yo'q)
  const shortDays = [...new Set(kept.filter((i) => i.kind === 'mock' || i.kind === 'diagnostic' || (i.kind === 'review' && i.date === eve)).map((i) => i.date))];
  const dueReview = due > 0 && goal.studyDays.includes(isoWeekday(today)) && today < goal.examDate ? { date: today, minutes: Math.min(15, Math.max(5, due)) } : null;
  const after = withoutDailyDuplicates(buildPlan({ ...ctx.input, today, windowDays: DAY_WINDOW, needsDiagnostic: false, rampFrom: goal.proSince ?? today, reserved, dueReview, shortDays }), kept);
  await prisma.$transaction([prisma.planItem.deleteMany({ where: { id: { in: [...replace] } } }), prisma.planItem.createMany({ data: after.map((d) => toRow(goal.id, d)) })]);
  return { before, after, mastery: ctx.mastery };
}

/** Bazaga yozmasdan: Pro ochilsa birinchi 7 kunda nechta vazifa va necha daqiqa bo'lardi (to'lov oynasi uchun). */
export async function previewWeek(goal: Goal, today = tashkentToday()): Promise<{ count: number; minutes: number }> {
  const ctx = await planContext(goal, today);
  const drafts = buildPlan({ ...ctx.input, today, windowDays: DAY_WINDOW, needsDiagnostic: false, loadBoost: 1 });
  return { count: drafts.length, minutes: drafts.reduce((s, d) => s + d.minutes, 0) };
}

/**
 * Shu imtihon Pro'si bormi — va Pro holatini maqsadga yozadi: Pro ochilgan (proSince yo'q) — `proSince = bugun` va
 * reja tuziladi; Pro tugagan — `proSince = null` (sur'at va nazorat keyingi Pro kunidan qayta boshlanadi).
 */
export async function ensureProStart(goalId: string, today = tashkentToday()): Promise<boolean> {
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId }, include: { user: { select: { id: true, premiumUntil: true, proUntil: true } } } });
  const pro = await hasExamPro(goal.user, goal.examCode);
  if (pro && !goal.proSince) {
    const claimed = await prisma.goal.updateMany({ where: { id: goalId, proSince: null }, data: { proSince: today } });
    if (claimed.count) {
      // Pro uzilishidan qolgan o'tgan vazifalar — o'tkazilgan, nusxasiz (yangi reja bugundan)
      await prisma.planItem.updateMany({ where: { goalId, date: { lt: today }, status: 'todo' }, data: { status: 'missed' } });
      await regeneratePlan(goalId, today);
    }
  } else if (!pro && goal.proSince) {
    await prisma.goal.update({ where: { id: goalId }, data: { proSince: null } });
  }
  return pro;
}

/** O'tib ketgan bajarilmaganlar → «missed», nusxasi («carried») keyingi bo'sh o'qish kuniga (faqat Pro maqsadlarda). */
export async function applyShiftMissed(goalId: string, today = tashkentToday()): Promise<number> {
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: goalId }, include: { items: true, user: { select: { id: true, premiumUntil: true, proUntil: true } } } });
  if (!(await hasExamPro(goal.user, goal.examCode))) return 0;
  const states: PlanItemState[] = goal.items.map((i) => ({ id: i.id, date: i.date, kind: i.kind as PlanItemState['kind'], testId: i.testId, topicId: i.topicId, minutes: i.minutes, status: i.status as PlanItemState['status'] }));
  const out = shiftMissed(states, today, goal.studyDays, goal.examDate);
  const missed = out.filter((o) => o.id && o.status === 'missed' && goal.items.find((i) => i.id === o.id)?.status === 'todo').map((o) => o.id);
  const copies = out.filter((o) => !o.id);
  await prisma.$transaction([
    prisma.planItem.updateMany({ where: { id: { in: missed } }, data: { status: 'missed' } }),
    prisma.planItem.createMany({ data: copies.map((c) => ({ goalId, date: c.date, kind: c.kind, testId: c.testId, topicId: c.topicId, minutes: c.minutes, source: 'carried' })) }),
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
    if (i.kind === 'vocab') return "Lug'at: kunlik so'zlar";
    if (i.kind === 'speaking') return 'Speaking: AI imtihonchi';
    if (i.kind === 'mock') return t.get(i.testId ?? '') ?? "To'liq mock";
    return (i.topicId && p.get(i.topicId)) || t.get(i.testId ?? '') || 'Mashq';
  };
}

/** Bo'lim: lug'at/speaking turi, mashq — mavzu ko'nikmasidan (SAT — umumiy test). */
async function sectionsFor(items: PlanItem[], examCode: string): Promise<(i: PlanItem) => Section> {
  const ids = [...new Set(items.map((i) => i.topicId).filter((x): x is string => !!x))];
  const rows = ids.length ? await prisma.topic.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, subject: { select: { slug: true } } } }) : [];
  const skill = new Map(rows.map((t) => [t.id, skillOfTopic(examCode, t.subject.slug, t.title)]));
  return (i) => {
    if (i.kind === 'vocab' || i.kind === 'speaking' || i.kind === 'mock' || i.kind === 'review') return i.kind;
    if (i.kind === 'diagnostic') return 'diag';
    const sk = i.topicId ? skill.get(i.topicId) : null;
    return sk === 'listening' || sk === 'reading' || sk === 'writing' || sk === 'speaking' ? sk : 'test';
  };
}

function toView(i: PlanItem, title: string, lockFrom: string | null, section: Section = 'test', smart = false): PlanItemView {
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
    reason: (i.reason as PlanReason | null) ?? null,
    section,
    ...(smart ? { smart: true } : {}),
  };
}

/**
 * Smart mashqqa yaroqli elementlar: avtomatik tekshiriladigan savoli yetarli mavzudagi mashqlar. Bunday vazifa tayyor
 * test o'rniga moslashuvchan qisqa sessiyani ochadi (services/drills.ts).
 */
async function smartFor(items: PlanItem[], goal: Pick<Goal, 'examCode' | 'subjectSlug' | 'variant'>): Promise<(i: PlanItem) => boolean> {
  const ids = [...new Set(items.filter((i) => i.kind === 'practice' && i.topicId).map((i) => i.topicId!))];
  const counts = await drillTopicCounts(goal, ids);
  return (i) => i.kind === 'practice' && !!i.topicId && (counts.get(i.topicId) ?? 0) >= DRILL_MIN_TOPIC_QUESTIONS;
}

/** Reja elementlari ko'rinishi (nom, bo'lim, sabab) — id bo'yicha. */
export async function itemViews(items: PlanItem[], goal: Pick<Goal, 'examCode' | 'subjectSlug' | 'variant'>): Promise<Map<string, PlanItemView>> {
  const [title, sec, smart] = await Promise.all([titlesFor(items), sectionsFor(items, goal.examCode), smartFor(items, goal)]);
  return new Map(items.map((i) => [i.id, toView(i, title(i), null, sec(i), smart(i))]));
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
  // to'lovdan keyin birinchi ochilishda reja darhol tuziladi
  if (pro && !goal.proSince) await ensureProStart(goal.id);
  if (!pro) return { goal: await toGoalSummary(goal, tashkentToday(), false), items: [], lockedFrom, locked: true };
  const items = await prisma.planItem.findMany({ where: { goalId }, orderBy: [{ date: 'asc' }, { kind: 'asc' }] });
  const [title, sec, smart] = await Promise.all([titlesFor(items), sectionsFor(items, goal.examCode), smartFor(items, goal)]);
  return { goal: await toGoalSummary(goal, tashkentToday(), true), items: items.map((i) => toView(i, title(i), lockedFrom, sec(i), smart(i))), lockedFrom, locked: false };
}

export async function todayView(userId: string, today = tashkentToday()): Promise<TodayRes> {
  const [goals, user, passes] = await Promise.all([prisma.goal.findMany({ where: { userId, active: true }, orderBy: { createdAt: 'asc' } }), prisma.user.findUniqueOrThrow({ where: { id: userId } }), activeExamPasses(userId)]);
  const out: TodayRes = { date: today, goals: [] };
  for (const goal of goals) {
    // har maqsad — o'z imtihoni bo'yicha Pro
    if (!examProOf(user, passes, goal.examCode)) {
      out.goals.push({ goal: await toGoalSummary(goal, today, false), items: [], nextMock: null, locked: true, coach: null, pace: null });
      continue;
    }
    if (!goal.proSince) await ensureProStart(goal.id, today);
    const [items, next] = await Promise.all([
      prisma.planItem.findMany({ where: { goalId: goal.id, date: today }, orderBy: { kind: 'asc' } }),
      prisma.planItem.findFirst({ where: { goalId: goal.id, kind: 'mock', status: 'todo', date: { gte: today } }, orderBy: { date: 'asc' }, select: { date: true } }),
    ]);
    const [title, sec, smart] = await Promise.all([titlesFor(items), sectionsFor(items, goal.examCode), smartFor(items, goal)]);
    const summary = await toGoalSummary(goal, today, true);
    const { coach, pace } = await goalPulse(goal, today, summary.predicted, items, title);
    out.goals.push({ goal: summary, items: items.map((i) => toView(i, title(i), null, sec(i), smart(i))), nextMock: next?.date ?? null, locked: false, coach, pace });
  }
  return out;
}

/**
 * Murabbiy va sur'at: bugungi kechki yozuvdan (`GoalDay`); hali bo'lmasa — jonli hisob va shablon matn (AI chaqirilmaydi).
 */
async function goalPulse(goal: Goal, today: string, predicted: number | null, todayItems: PlanItem[], title: (i: PlanItem) => string): Promise<Pick<TodayGoal, 'coach' | 'pace'>> {
  // sur'at — har doim jonli (bugun bajarilgan vazifa darhol hisobga olinadi); murabbiy matni — kechki yozuvdan
  const day = await prisma.goalDay.findUnique({ where: { goalId_date: { goalId: goal.id, date: today } }, select: { coachText: true } });
  const items = await prisma.planItem.findMany({ where: { goalId: goal.id }, select: { date: true, status: true } });
  const donePct = planDonePct(items as PaceItem[], goal.proSince, today);
  const streak = missedStreak(items as PaceItem[], goal.studyDays, today, goal.proSince);
  const span = (EXAMS.find((e) => e.code === goal.examCode)?.scale.max ?? 1) - (EXAMS.find((e) => e.code === goal.examCode)?.scale.min ?? 0);
  const status = paceStatus({ donePct, streak, predicted, target: goal.target, scaleSpan: span });
  const weak = todayItems.map((i) => ({ i, r: i.reason as PlanReason | null })).filter((x) => x.r?.code === 'weak' && x.r.pct !== undefined).sort((a, b) => a.r!.pct! - b.r!.pct!)[0];
  const text = day?.coachText ?? coachTemplate({ name: '', streak, ...(weak ? { focus: { topic: title(weak.i), pct: weak.r!.pct! } } : {}) });
  return { coach: { text }, pace: { donePct, status, missedStreak: streak } };
}

/** Bot /reja va eslatmalar uchun: bugungi bajarilmagan vazifalar (maqsad yo'q — null). */
export async function todayList(userId: string, today = tashkentToday()): Promise<{ title: string; minutes: number }[] | null> {
  const t = await todayView(userId, today);
  if (!t.goals.length) return null;
  return t.goals.flatMap((g) => g.items.filter((i) => i.status === 'todo' && !i.locked).map((i) => ({ title: `${g.goal.subjectTitle}: ${i.title}`, minutes: i.minutes })));
}
