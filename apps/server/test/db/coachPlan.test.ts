import { beforeEach, describe, expect, it } from 'vitest';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { prisma } from '../../src/db';
import { applyShiftMissed, ensureProStart, regeneratePlan } from '../../src/services/plans';
import { adaptAfterPractice, nightlyGoal } from '../../src/services/coachPlan';
import { saveAnswers, startAttempt, submitAttempt } from '../../src/services/attempts';
import { makeTest, makeUser, resetDb } from './helpers';

const today = tashkentToday();
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

async function satGoal(userId: string, over: Record<string, unknown> = {}) {
  return prisma.goal.create({
    data: { userId, examCode: 'sat', target: 1400, examDate: addDaysStr(today, 60), minutesPerDay: 40, studyDays: ALL_DAYS, reminderAt: '08:00', baseline: { type: 'beginner' }, ...over },
  });
}

async function content() {
  await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
  await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
  return makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
}

async function setPro(userId: string, on: boolean) {
  const until = on ? new Date(Date.now() + 30 * 86400_000) : new Date(Date.now() - 86400_000);
  await prisma.user.update({ where: { id: userId }, data: { premiumUntil: until, proUntil: until } });
}

beforeEach(async () => {
  await resetDb();
});

describe("reja faqat Pro'da", () => {
  it("tekin maqsad: reja elementi yo'q, o'tkazilganlarni siljitish ham ishlamaydi", async () => {
    await content();
    const { user } = await makeUser();
    const goal = await satGoal(user.id);
    await regeneratePlan(goal.id);
    expect(await prisma.planItem.count({ where: { goalId: goal.id } })).toBe(0);
    await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -1), kind: 'practice', minutes: 15 } });
    expect(await applyShiftMissed(goal.id, today)).toBe(0);
    expect(await prisma.planItem.count({ where: { goalId: goal.id } })).toBe(1);
  });

  it("Pro ochilgach ensureProStart: proSince = bugun, reja tuziladi; Pro tugasa — proSince null", async () => {
    await content();
    const { user } = await makeUser();
    const goal = await satGoal(user.id);
    await setPro(user.id, true);
    expect(await ensureProStart(goal.id, today)).toBe(true);
    const g = await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } });
    expect(g.proSince).toBe(today);
    expect(await prisma.planItem.count({ where: { goalId: goal.id } })).toBeGreaterThan(5);
    await setPro(user.id, false);
    expect(await ensureProStart(goal.id, today)).toBe(false);
    expect((await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } })).proSince).toBeNull();
  });

  it("o'tkazilgan nusxa «carried» manbasi bilan yaratiladi", async () => {
    await content();
    const { user } = await makeUser({ pro: true });
    const goal = await satGoal(user.id, { proSince: addDaysStr(today, -3) });
    await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -1), kind: 'practice', minutes: 15 } });
    expect(await applyShiftMissed(goal.id, today)).toBe(1);
    expect(await prisma.planItem.count({ where: { goalId: goal.id, source: 'carried', status: 'todo' } })).toBe(1);
  });
});

describe('kechki qayta tuzish', () => {
  it("GoalDay yoziladi, ikkinchi chaqiruv takrorlamaydi; vazifalarda sabab bor", async () => {
    await content();
    const { user } = await makeUser({ pro: true });
    const goal = await satGoal(user.id);
    await ensureProStart(goal.id, today);
    const d1 = await nightlyGoal(goal.id, today);
    const d2 = await nightlyGoal(goal.id, today);
    expect(d1).not.toBeNull();
    expect(d2!.id).toBe(d1!.id);
    expect(await prisma.goalDay.count({ where: { goalId: goal.id } })).toBe(1);
    expect(d1).toMatchObject({ planDonePct: 100, missedStreak: 0 });
    const practice = await prisma.planItem.findFirstOrThrow({ where: { goalId: goal.id, kind: 'practice', date: { gte: today } } });
    expect(practice.reason).toMatchObject({ code: expect.any(String) });
  });

  it("himoyalangan elementlar qoladi: bajarilgan, carried, deferred va mock", async () => {
    const practice = await content();
    const { user } = await makeUser({ pro: true });
    const goal = await satGoal(user.id);
    await ensureProStart(goal.id, today);
    const keep = await Promise.all(
      (['carried', 'deferred'] as const).map((source) => prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, 1), kind: 'practice', testId: practice.id, minutes: 15, source } })),
    );
    const mock = await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, 2), kind: 'mock', minutes: 120 } });
    const done = await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', testId: practice.id, minutes: 15, status: 'done' } });
    await nightlyGoal(goal.id, today);
    const ids = new Set((await prisma.planItem.findMany({ where: { goalId: goal.id }, select: { id: true } })).map((x) => x.id));
    for (const k of [...keep, mock, done]) expect(ids.has(k.id)).toBe(true);
  });

  it("3 kun o'tkazilgan — zanjir 3, yuklama oshadi, holat «behind»", async () => {
    const practice = await content();
    const { user } = await makeUser({ pro: true });
    const goal = await satGoal(user.id, { proSince: addDaysStr(today, -5) });
    await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -4), kind: 'practice', testId: practice.id, minutes: 15, status: 'done' } });
    for (const k of [1, 2, 3]) await prisma.planItem.create({ data: { goalId: goal.id, date: addDaysStr(today, -k), kind: 'practice', testId: practice.id, minutes: 30, status: 'missed' } });
    const day = await nightlyGoal(goal.id, today);
    expect(day).toMatchObject({ missedStreak: 3, status: 'behind', planDonePct: 25 });
    expect((await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } })).loadBoost).toBeGreaterThan(1);
  });

  it("Pro tugagan maqsad — null, proSince tozalanadi", async () => {
    await content();
    const { user } = await makeUser();
    const goal = await satGoal(user.id, { proSince: addDaysStr(today, -10) });
    expect(await nightlyGoal(goal.id, today)).toBeNull();
    expect((await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } })).proSince).toBeNull();
  });
});

describe('kun ichidagi moslashuv', () => {
  it("mashqda 100% — shu kunning shu mavzudagi keyingi mashqi qiyinroq testga almashadi", async () => {
    const easy = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 3 });
    const hard = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 3 });
    await prisma.question.updateMany({ where: { section: { testId: easy.id } }, data: { difficulty: 1 } });
    await prisma.question.updateMany({ where: { section: { testId: hard.id } }, data: { difficulty: 3 } });
    const { user } = await makeUser({ pro: true });
    const goal = await satGoal(user.id, { proSince: today });
    const first = await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', testId: easy.id, topicId: easy.topicId, minutes: 15 } });
    const next = await prisma.planItem.create({ data: { goalId: goal.id, date: today, kind: 'practice', testId: easy.id, topicId: easy.topicId, minutes: 15 } });
    const a = await startAttempt(user.id, easy.id, first.id);
    const answers = Object.fromEntries(easy.sections[0].questions.map((q) => [q.id, 'a']));
    await saveAnswers(a.id, user.id, answers);
    await submitAttempt(a.id, user.id);
    await adaptAfterPractice(a.id);
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: next.id } })).testId).toBe(hard.id);
  });
});
