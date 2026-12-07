import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { prisma } from '../../src/db';
import { loadSettings, updateSettings } from '../../src/services/settings';
import { coachTemplate, coachText, sameNumbers, type CoachFacts } from '../../src/services/coach';
import { nightlyGoal } from '../../src/services/coachPlan';
import type { AiClient } from '../../src/services/ai/anthropic';
import { makeTest, makeUser, resetDb } from './helpers';

const facts: CoachFacts = { name: 'Aziza', yesterday: { topic: 'Grammatika', correct: 10, total: 12 }, focus: { topic: "So'z ma'nosi", pct: 48 }, nextMock: 'Shanba', streak: 0 };

/** Soxta Claude: `text` qaytaradi. */
function fakeClient(text: string): AiClient {
  return {
    beta: {
      messages: {
        create: vi.fn(async () => ({ model: 'claude-test', stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 50 }, content: [{ type: 'text', text: JSON.stringify({ text }) }] })),
      },
    },
  } as unknown as AiClient;
}

beforeEach(async () => {
  await resetDb();
  await loadSettings(true);
});

describe('murabbiy matni', () => {
  it('shablon: kechagi natija, bugungi urg\'u va foiz, mock kuni', () => {
    const t = coachTemplate(facts);
    expect(t).toContain('10/12');
    expect(t).toContain("So'z ma'nosi");
    expect(t).toContain('48%');
    expect(t).toContain('Shanba');
  });

  it("2+ kun o'tkazilgan — shablon qisqa 20 daqiqani taklif qiladi", () => {
    expect(coachTemplate({ name: 'Aziza', streak: 2 })).toContain('20 daqiqa');
  });

  it('sameNumbers: chiqishdagi barcha raqamlar kirishda bor', () => {
    expect(sameNumbers('a 48 b 10/12', 'Siz 48% va 10/12')).toBe(true);
    expect(sameNumbers('a 48 b 10/12', 'Siz 72% va 10/12')).toBe(false);
  });

  it("kalit yo'q — shablon", async () => {
    expect(await coachText(facts)).toEqual({ text: coachTemplate(facts), source: 'template' });
  });

  it("AI to'g'ri raqamlar bilan — «ai», xarajat yoziladi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const out = await coachText(facts, fakeClient("Aziza, kecha grammatikada 10/12 — zo'r! Bugun so'z ma'nosi: 48%, birga ko'taramiz. Shanba mock."), 'u1');
    expect(out.source).toBe('ai');
    expect(await prisma.aiUsage.count({ where: { userId: 'u1' } })).toBe(1);
  });

  it("AI raqamni buzsa (48 o'rniga 72) — shablon", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const out = await coachText(facts, fakeClient("Bugun so'z ma'nosi: 72%."), 'u1');
    expect(out).toEqual({ text: coachTemplate(facts), source: 'template' });
  });

  it("coach.ai o'chiq — kalit bo'lsa ham shablon", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'coach.ai': false });
    const c = fakeClient('x');
    expect((await coachText(facts, c, 'u1')).source).toBe('template');
  });
});

describe('kechki yozuvda murabbiy matni', () => {
  it('GoalDay.coachText va coachSource yoziladi', async () => {
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const { user } = await makeUser({ pro: true });
    const today = tashkentToday();
    const goal = await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1400, examDate: addDaysStr(today, 40), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '08:00', baseline: {} } });
    const day = await nightlyGoal(goal.id, today);
    expect(day!.coachText).toBeTruthy();
    expect(day!.coachSource).toBe('template');
  });
});
