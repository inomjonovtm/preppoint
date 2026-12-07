import { beforeEach, describe, expect, it } from 'vitest';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { prisma } from '../../src/db';
import { regeneratePlan, todayView } from '../../src/services/plans';
import { markSpeakingDone, markVocabDone } from '../../src/services/planDone';
import { goalMastery } from '../../src/services/goalMastery';
import { loadSettings, updateSettings } from '../../src/services/settings';
import { makeTest, makeUser, resetDb } from './helpers';

const today = tashkentToday();
const goal = (userId: string, examCode: string, over: Record<string, unknown> = {}) =>
  prisma.goal.create({ data: { userId, examCode, variant: examCode === 'ielts' ? 'academic' : null, target: examCode === 'ielts' ? 7 : 1400, examDate: addDaysStr(today, 40), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '08:00', baseline: {}, proSince: today, ...over } });

beforeEach(async () => {
  await resetDb();
  await prisma.$executeRawUnsafe('TRUNCATE speaking_sessions, events CASCADE');
  await loadSettings(true);
});

describe("bo'limlar", () => {
  it("IELTS listening mashqi — listening, lug'at — vocab; SAT mashqi — test", async () => {
    await makeTest({ exam: 'ielts', subject: 'listening', kind: 'practice' });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const { user } = await makeUser({ pro: true });
    for (const g of [await goal(user.id, 'ielts'), await goal(user.id, 'sat')]) await regeneratePlan(g.id, today);
    const t = await todayView(user.id);
    const ielts = t.goals.find((g) => g.goal.examCode === 'ielts')!.items;
    const sat = t.goals.find((g) => g.goal.examCode === 'sat')!.items;
    expect(ielts.find((i) => i.kind === 'practice')!.section).toBe('listening');
    expect(ielts.find((i) => i.kind === 'vocab')!.section).toBe('vocab');
    expect(sat.find((i) => i.kind === 'practice')!.section).toBe('test');
  });
});

describe('speaking — faqat AI Speaking ishlay olsa', () => {
  it("kalitsiz — speaking elementi yo'q; kalit bilan — bor, Speaking mavzu kvotasi o'rnida", async () => {
    await makeTest({ exam: 'ielts', subject: 'reading', kind: 'practice' });
    const sp = await makeTest({ exam: 'ielts', subject: 'speaking', kind: 'practice' });
    const { user } = await makeUser({ pro: true });
    const g = await goal(user.id, 'ielts');
    await regeneratePlan(g.id, today);
    expect(await prisma.planItem.count({ where: { goalId: g.id, kind: 'speaking' } })).toBe(0);
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.sttKey': 'sk-test' });
    await regeneratePlan(g.id, today);
    expect(await prisma.planItem.count({ where: { goalId: g.id, kind: 'speaking' } })).toBeGreaterThan(0);
    expect(await prisma.planItem.count({ where: { goalId: g.id, testId: sp.id } })).toBe(0);
  });
});

describe('bajarildi belgilash', () => {
  it("lug'at: bugun 19 so'z — todo, 20 — done", async () => {
    const { user } = await makeUser({ pro: true });
    const g = await goal(user.id, 'sat');
    const item = await prisma.planItem.create({ data: { goalId: g.id, date: today, kind: 'vocab', minutes: 10 } });
    for (let i = 0; i < 19; i++) await prisma.event.create({ data: { userId: user.id, name: 'vocab_answer', props: { w: `w${i}` } } });
    await markVocabDone(user.id, today);
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('todo');
    await prisma.event.create({ data: { userId: user.id, name: 'vocab_new', props: { wordId: 'w19' } } });
    await markVocabDone(user.id, today);
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('done');
  });

  it('speaking: sessiya yakunlansa bugungi speaking elementi done (boshqa imtihonniki emas)', async () => {
    const { user } = await makeUser({ pro: true });
    const g = await goal(user.id, 'ielts');
    const item = await prisma.planItem.create({ data: { goalId: g.id, date: today, kind: 'speaking', minutes: 15 } });
    await markSpeakingDone(user.id, 'cefr', today);
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('todo');
    await markSpeakingDone(user.id, 'ielts', today);
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('done');
  });

  it("yakunlangan Speaking sessiyasi bahosi Speaking mavzulari o'zlashtirishiga kiradi", async () => {
    const { user } = await makeUser({ pro: true });
    const g = await goal(user.id, 'ielts');
    // haqiqiy saqlanadigan shakl (buildResult): { exam, score, display, … }
    await prisma.speakingSession.create({ data: { userId: user.id, examCode: 'ielts', status: 'done', result: { exam: 'ielts', score: 6.5, display: '6.5' } } });
    const { mastery, topics } = await goalMastery(g, today);
    const speakingTopics = topics.filter((t) => t.skill === 'speaking');
    expect(speakingTopics.length).toBeGreaterThan(0);
    for (const t of speakingTopics) expect(mastery[t.id].n).toBeGreaterThan(0);
  });
});

describe("kechki oyna qayta tuzish ikki kecha ketma-ket", () => {
  it("har kunda aynan bitta lug'at, mashqlar yo'qolmaydi; mock kunida lug'at 5 daqiqa", async () => {
    await makeTest({ exam: 'ielts', subject: 'reading', kind: 'practice' });
    const { user } = await makeUser({ pro: true });
    const g = await goal(user.id, 'ielts');
    await regeneratePlan(g.id, today);
    const mockDay = addDaysStr(today, 3);
    await prisma.planItem.deleteMany({ where: { goalId: g.id, date: mockDay } });
    await prisma.planItem.create({ data: { goalId: g.id, date: mockDay, kind: 'mock', minutes: 120 } });
    const { rebuildWindow } = await import('../../src/services/plans');
    for (const d of [today, addDaysStr(today, 1)]) await rebuildWindow(await prisma.goal.findUniqueOrThrow({ where: { id: g.id } }), d);
    const items = await prisma.planItem.findMany({ where: { goalId: g.id, date: { gte: addDaysStr(today, 1), lt: addDaysStr(today, 8) } } });
    const dates = [...new Set(items.map((i) => i.date))];
    for (const d of dates) expect(items.filter((i) => i.date === d && i.kind === 'vocab')).toHaveLength(1);
    expect(items.filter((i) => i.kind === 'practice').length).toBeGreaterThan(3);
    expect(items.find((i) => i.date === mockDay && i.kind === 'vocab')!.minutes).toBe(5);
  });

  it("AI Speaking yo'qolsa — kelgusi speaking elementlari olib tashlanadi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.sttKey': 'sk-test' });
    await makeTest({ exam: 'ielts', subject: 'reading', kind: 'practice' });
    const { user } = await makeUser({ pro: true });
    const g = await goal(user.id, 'ielts');
    await regeneratePlan(g.id, today);
    expect(await prisma.planItem.count({ where: { goalId: g.id, kind: 'speaking', date: { lt: addDaysStr(today, 7) } } })).toBeGreaterThan(0);
    await updateSettings({ 'ai.enabled': false });
    const { rebuildWindow } = await import('../../src/services/plans');
    await rebuildWindow(await prisma.goal.findUniqueOrThrow({ where: { id: g.id } }), today);
    expect(await prisma.planItem.count({ where: { goalId: g.id, kind: 'speaking', date: { gte: today, lt: addDaysStr(today, 7) } } })).toBe(0);
  });
});
