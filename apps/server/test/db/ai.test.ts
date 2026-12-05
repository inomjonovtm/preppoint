import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../src/db';
import { updateSettings } from '../../src/services/settings';
import { submitAttempt } from '../../src/services/attempts';
import { processQueuedReviews, type Graders } from '../../src/services/ai/review';
import { AiFormatError, gradeWriting } from '../../src/services/ai/anthropic';
import { makeUser, resetDb, subjectId } from './helpers';

const WRITING = { band: 6.5, criteria: { ta: 6, cc: 7, lr: 6.5, gra: 6.5 }, summary: 'Yaxshi', tips: ['a', 'b', 'c'], errors: [] };

function graders(over: Partial<Graders> = {}): Graders {
  return {
    writing: vi.fn(async () => ({ result: WRITING, usage: { input: 1000, output: 500 }, model: 'claude-opus-5-5' })),
    speaking: vi.fn(async () => ({ result: { ...WRITING, criteria: { fluency: 6, lexical: 6, grammar: 6, pronunciationEstimate: 6 } }, usage: { input: 800, output: 400 }, model: 'claude-opus-5-5' })),
    transcribe: vi.fn(async () => ({ text: 'hello', seconds: 60 })),
    ...over,
  };
}

async function writingAttempt(pro: boolean) {
  const { user } = await makeUser({ pro });
  const sid = await subjectId('ielts', 'writing');
  const test = await prisma.test.create({
    data: { subjectId: sid, kind: 'practice', title: 'Writing Task 2', minutes: 40, status: 'published', sections: { create: [{ title: 'Task 2', scoreKey: 'writing', questions: { create: [{ type: 'writing', prompt: 'Discuss both views.', options: { task: 2 } }] } }] } },
    include: { sections: { include: { questions: true } } },
  });
  const q = test.sections[0].questions[0];
  const a = await prisma.attempt.create({ data: { userId: user.id, testId: test.id, kind: 'practice', deadlineAt: new Date(Date.now() + 3600_000), answers: { [q.id]: 'Some people think... '.repeat(30) } } });
  return { user, attempt: a, q };
}

beforeEach(async () => {
  await resetDb();
  await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.sttKey': 'sk-test', 'ai.enabled': true, 'ai.dailyLimit': 5, 'ai.monthlyBudgetUsd': 30 });
});

describe('AI baholash navbati', () => {
  it("Pro: yakunlanganda navbatga tushadi, ishlov berilgach «done», xarajat va jurnal yoziladi", async () => {
    const { user, attempt, q } = await writingAttempt(true);
    await submitAttempt(attempt.id, user.id);
    expect((await prisma.aiReview.findFirstOrThrow({ where: { attemptId: attempt.id } })).status).toBe('queued');
    const g = graders();
    await processQueuedReviews(g);
    const r = await prisma.aiReview.findFirstOrThrow({ where: { attemptId: attempt.id, questionId: q.id } });
    expect(r.status).toBe('done');
    expect(r.costUsd).toBeGreaterThan(0);
    expect((r.result as { band: number }).band).toBe(6.5);
    expect(await prisma.aiUsage.count({ where: { userId: user.id } })).toBe(1);
  });

  it("tekin foydalanuvchi: so'rov yuborilmaydi, sabab «free»", async () => {
    const { user, attempt } = await writingAttempt(false);
    await submitAttempt(attempt.id, user.id);
    const g = graders();
    await processQueuedReviews(g);
    const r = await prisma.aiReview.findFirstOrThrow({ where: { attemptId: attempt.id } });
    expect(r).toMatchObject({ status: 'unavailable', reason: 'free' });
    expect(g.writing).not.toHaveBeenCalled();
  });

  it("kalit yo'q — «no_key»; AI o'chiq — «off»", async () => {
    await updateSettings({ 'ai.anthropicKey': null });
    const a1 = await writingAttempt(true);
    await submitAttempt(a1.attempt.id, a1.user.id);
    expect((await prisma.aiReview.findFirstOrThrow({ where: { attemptId: a1.attempt.id } })).reason).toBe('no_key');
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.enabled': false });
    const a2 = await writingAttempt(true);
    await submitAttempt(a2.attempt.id, a2.user.id);
    expect((await prisma.aiReview.findFirstOrThrow({ where: { attemptId: a2.attempt.id } })).reason).toBe('off');
  });

  it('kunlik limit: 5 tadan keyingisi «daily»', async () => {
    await updateSettings({ 'ai.dailyLimit': 1 });
    const { user, attempt } = await writingAttempt(true);
    await submitAttempt(attempt.id, user.id);
    const sid = await subjectId('ielts', 'writing');
    const t2 = await prisma.test.create({ data: { subjectId: sid, kind: 'practice', title: 'W2', minutes: 40, status: 'published', sections: { create: [{ title: 'T', questions: { create: [{ type: 'writing', prompt: 'P' }] } }] } }, include: { sections: { include: { questions: true } } } });
    const a2 = await prisma.attempt.create({ data: { userId: user.id, testId: t2.id, kind: 'practice', deadlineAt: new Date(Date.now() + 3600_000), answers: { [t2.sections[0].questions[0].id]: 'text text text' } } });
    await submitAttempt(a2.id, user.id);
    expect((await prisma.aiReview.findFirstOrThrow({ where: { attemptId: a2.id } })).reason).toBe('daily');
  });

  it('oylik budjet tugagan — «budget»', async () => {
    await updateSettings({ 'ai.monthlyBudgetUsd': 1 });
    const { user, attempt } = await writingAttempt(true);
    await prisma.aiUsage.create({ data: { userId: user.id, reviewId: 'x', model: 'm', costUsd: 1.5 } });
    await submitAttempt(attempt.id, user.id);
    expect((await prisma.aiReview.findFirstOrThrow({ where: { attemptId: attempt.id } })).reason).toBe('budget');
  });

  it("baholovchi xato bersa — «failed», foydalanuvchiga baho chiqmaydi", async () => {
    const { user, attempt } = await writingAttempt(true);
    await submitAttempt(attempt.id, user.id);
    await processQueuedReviews(graders({ writing: vi.fn(async () => Promise.reject(new AiFormatError('bad json'))) }));
    expect((await prisma.aiReview.findFirstOrThrow({ where: { attemptId: attempt.id } })).status).toBe('failed');
  });
});

describe('gradeWriting — javob formati', () => {
  const fake = (texts: string[]) => {
    const create = vi.fn(async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: texts.shift() ?? '' }], usage: { input_tokens: 10, output_tokens: 5 }, model: 'claude-opus-5-5' }));
    return { client: { beta: { messages: { create } } } as never, create };
  };
  it("buzuq JSON bir marta qayta so'raladi, ikkinchi marta ham buzuq bo'lsa AiFormatError", async () => {
    const f = fake(['{not json', 'still bad']);
    await expect(gradeWriting(f.client, 'claude-opus-5-5', { task: 2, prompt: 'P', text: 'T', variant: 'academic' })).rejects.toBeInstanceOf(AiFormatError);
    expect(f.create).toHaveBeenCalledTimes(2);
  });
  it("to'g'ri JSON — bandlar 0.5 qadamga yaxlitlanadi", async () => {
    const f = fake([JSON.stringify({ ...WRITING, band: 6.7, criteria: { ta: 6.2, cc: 7, lr: 6.5, gra: 6.5 } })]);
    const r = await gradeWriting(f.client, 'claude-opus-5-5', { task: 2, prompt: 'P', text: 'T', variant: 'academic' });
    expect(r.result.band).toBe(6.5);
    expect(r.result.criteria.ta).toBe(6);
    expect(r.usage).toEqual({ input: 10, output: 5 });
  });
});
