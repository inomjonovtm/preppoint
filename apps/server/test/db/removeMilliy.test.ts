import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { countMilliy, removeMilliy } from '../../scripts/remove-milliy';
import { legacyMilliy, makeTest, makeUser, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});
afterAll(async () => {
  await prisma.$disconnect();
});

/** Eski bazadagi holat: Milliy imtihoni, fan, test, maqsad, urinish va sana. */
async function legacyState() {
  await legacyMilliy();
  const test = await makeTest({ exam: 'milliy', subject: 'matematika', kind: 'practice', n: 2 });
  const { user } = await makeUser();
  await prisma.goal.create({ data: { userId: user.id, examCode: 'milliy', subjectSlug: 'matematika', target: 60, examDate: '2027-05-01', minutesPerDay: 30, studyDays: [1, 2, 3], reminderAt: '19:00' } });
  await prisma.attempt.create({ data: { userId: user.id, testId: test.id, kind: 'practice', deadlineAt: new Date(Date.now() + 3600_000) } });
  await prisma.examDate.create({ data: { examCode: 'milliy', subjectSlug: null, date: '2027-05-01', note: 'x' } });
  return user;
}

describe('remove-milliy', () => {
  it('catalog no longer seeds Milliy', async () => {
    expect(await prisma.exam.findUnique({ where: { code: 'milliy' } })).toBeNull();
    expect((await prisma.exam.findMany()).map((e) => e.code).sort()).toEqual(['cefr', 'ielts', 'sat']);
  });

  it('deletes Milliy goals, dates, tests and attempts, keeps the rest', async () => {
    const user = await legacyState();
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1400, examDate: '2027-05-01', minutesPerDay: 30, studyDays: [1], reminderAt: '19:00' } });

    expect(await countMilliy(prisma)).toEqual({ goals: 1, examDates: 1, subjects: 5, tests: 1, attempts: 1 });
    await removeMilliy(prisma);
    expect(await countMilliy(prisma)).toEqual({ goals: 0, examDates: 0, subjects: 0, tests: 0, attempts: 0 });
    expect(await prisma.exam.findUnique({ where: { code: 'milliy' } })).toBeNull();
    expect(await prisma.goal.count({ where: { examCode: 'sat' } })).toBe(1);
    expect(await prisma.test.count()).toBe(1);
    expect(await prisma.user.count()).toBe(1);
    // takror ishga tushirish xavfsiz
    await removeMilliy(prisma);
  });
});
