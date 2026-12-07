import { describe, expect, it } from 'vitest';
import type { GoalSummary } from '@marra/shared';
import { DEFAULT_SCHEDULE, daysLabel, examRows, readyToAdd, scheduleFrom } from '../src/components/examRows';

const goal = (examCode: 'sat' | 'ielts' | 'cefr', over: Partial<GoalSummary> = {}) =>
  ({ id: `g-${examCode}`, examCode, target: 1400, examDate: '2027-03-12', daysLeft: 95, minutesPerDay: 60, studyDays: [1, 3, 5], reminderAt: '07:30', ...over }) as GoalSummary;

describe('imtihon almashtirgich holatlari', () => {
  it("maqsadi yo'q yangi foydalanuvchi: hamma imtihonni qo'shsa bo'ladi (birinchi maqsad tekin)", () => {
    expect(examRows({ goals: [], isPro: false, proExams: [] }).map((r) => r.state)).toEqual(['add', 'add', 'add']);
  });

  it("SAT maqsadi bor, Pro yo'q: SAT — o'tish, qolganlari — Pro kerak", () => {
    const rows = examRows({ goals: [goal('sat')], isPro: false, proExams: [] });
    expect(rows.map((r) => [r.exam, r.state])).toEqual([['sat', 'goal'], ['ielts', 'pro'], ['cefr', 'pro']]);
    expect(rows[0].goal?.id).toBe('g-sat');
  });

  it("faqat IELTS Pro'si bor: IELTS qo'shiladi, CEFR — Pro kerak", () => {
    const rows = examRows({ goals: [goal('sat')], isPro: false, proExams: [{ exam: 'ielts', until: '2027-01-01T00:00:00Z' }] as never });
    expect(rows.map((r) => r.state)).toEqual(['goal', 'add', 'pro']);
  });

  it("umumiy Pro: maqsadi yo'q hamma imtihon qo'shiladi", () => {
    expect(examRows({ goals: [goal('ielts')], isPro: true, proExams: [] }).map((r) => r.state)).toEqual(['add', 'goal', 'add']);
  });
});

describe('yangi imtihon jadvali joriy rejadan', () => {
  it('tanlangan imtihonning maqsadidan oladi', () => {
    expect(scheduleFrom([goal('sat', { minutesPerDay: 20 }), goal('ielts')], 'ielts')).toEqual({ minutesPerDay: 60, studyDays: [1, 3, 5], reminderAt: '07:30' });
  });
  it("tanlangan imtihonda maqsad bo'lmasa — birinchi maqsaddan; hech biri bo'lmasa — standart", () => {
    expect(scheduleFrom([goal('sat', { minutesPerDay: 20 })], 'cefr').minutesPerDay).toBe(20);
    expect(scheduleFrom([], 'sat')).toEqual(DEFAULT_SCHEDULE);
  });
  it("noto'g'ri qiymatlar standartga qaytadi", () => {
    expect(scheduleFrom([goal('sat', { minutesPerDay: 45, studyDays: [], reminderAt: '7' })], 'sat')).toEqual(DEFAULT_SCHEDULE);
  });
});

describe('kunlar yozuvi', () => {
  it('oraliq, har kuni va ro\'yxat', () => {
    expect(daysLabel([1, 2, 3, 4, 5, 6])).toBe('Du–Sh');
    expect(daysLabel([7, 1, 2, 3, 4, 5, 6])).toBe('har kuni');
    expect(daysLabel([5, 1, 3])).toBe('Du, Ch, Ju');
    expect(daysLabel([2, 3])).toBe('Se, Ch');
  });
});

describe("to'lovdan keyingi qadam", () => {
  it("shu imtihon Pro'si bor, maqsad yo'q — qo'shishga tayyor", () => {
    expect(readyToAdd({ goals: [goal('sat')], isPro: false, proExams: [{ exam: 'ielts' }] as never }, 'ielts')).toBe(true);
  });
  it("maqsad allaqachon bor yoki Pro yo'q — yo'q", () => {
    expect(readyToAdd({ goals: [goal('ielts')], isPro: true, proExams: [] }, 'ielts')).toBe(false);
    expect(readyToAdd({ goals: [goal('sat')], isPro: false, proExams: [] }, 'cefr')).toBe(false);
  });
});
