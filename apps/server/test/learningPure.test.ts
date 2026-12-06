import { describe, expect, it } from 'vitest';
import { computeStreak } from '../src/services/streak';
import { predictScore } from '../src/services/goalSummary';
import { scheduleReview } from '../src/services/review';
import { scheduleVocab } from '../src/services/vocab';
import { answerKey } from '../src/services/tutor';

// 2026-12-06 — yakshanba, 2026-12-07 — dushanba (yangi ISO hafta)
describe('ketma-ketlik va muzlatish (computeStreak)', () => {
  it("bo'sh — 0, muzlatish bor", () => {
    expect(computeStreak([], '2026-12-10')).toEqual({ streak: 0, freezesLeft: 1, frozenDays: [] });
  });
  it('uzluksiz kunlar', () => {
    expect(computeStreak(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'], '2026-12-10')).toEqual({ streak: 4, freezesLeft: 1, frozenDays: [] });
  });
  it("bugun hali faol bo'lmasa ketma-ketlik uzilmaydi", () => {
    expect(computeStreak(['2026-12-08', '2026-12-09'], '2026-12-10').streak).toBe(2);
  });
  it("bitta o'tkazilgan kun avtomatik muzlatiladi (haftada bitta)", () => {
    expect(computeStreak(['2026-12-07', '2026-12-09', '2026-12-10'], '2026-12-10')).toEqual({ streak: 3, freezesLeft: 0, frozenDays: ['2026-12-08'] });
  });
  it("bir haftada ketma-ket ikki kun o'tkazilsa — uziladi, muzlatish sarflanmaydi", () => {
    expect(computeStreak(['2026-12-07', '2026-12-10'], '2026-12-10')).toEqual({ streak: 1, freezesLeft: 1, frozenDays: [] });
  });
  it('bir haftada ikkinchi bo\'shliq — uziladi', () => {
    expect(computeStreak(['2026-12-07', '2026-12-09', '2026-12-11'], '2026-12-11')).toEqual({ streak: 1, freezesLeft: 0, frozenDays: ['2026-12-08'] });
  });
  it('hafta chegarasidagi ikki kun — har biri o\'z haftasining muzlatishi bilan', () => {
    expect(computeStreak(['2026-12-05', '2026-12-08'], '2026-12-08')).toEqual({ streak: 2, freezesLeft: 0, frozenDays: ['2026-12-06', '2026-12-07'] });
  });
  it("kecha o'tkazilgan (bugun hali faol emas) — muzlatiladi", () => {
    expect(computeStreak(['2026-12-07', '2026-12-08'], '2026-12-10')).toEqual({ streak: 2, freezesLeft: 0, frozenDays: ['2026-12-09'] });
  });
  it("oxirgi faollikdan keyin ikki kun o'tgan — 0", () => {
    expect(computeStreak(['2026-12-07'], '2026-12-10').streak).toBe(0);
  });
});

describe('ball bashorati (predictScore)', () => {
  const today = '2026-12-06';
  it('2 tadan kam natija — null', () => {
    expect(predictScore('sat', [], '2027-03-01', today)).toBeNull();
    expect(predictScore('sat', [{ date: '2026-11-01', value: 1000 }], '2027-03-01', today)).toBeNull();
  });
  it("SAT: o'sish trendi so'ndiriladi va joriy ball + chegara bilan cheklanadi, 10 ga yaxlitlanadi", () => {
    const p = predictScore('sat', [{ date: '2026-11-01', value: 1000 }, { date: '2026-11-15', value: 1100 }, { date: '2026-12-01', value: 1200 }], '2027-05-01', today)!;
    expect(p).toBe(1350);
    const top = predictScore('sat', [{ date: '2026-11-01', value: 1500 }, { date: '2026-12-01', value: 1580 }], '2027-05-01', today)!;
    expect(top).toBeLessThanOrEqual(1600);
    expect(top % 10).toBe(0);
  });
  it('IELTS: 0.5 qadam, 9 dan oshmaydi, joriy + 1.0 dan oshmaydi', () => {
    const p = predictScore('ielts', [{ date: '2026-10-01', value: 5.5 }, { date: '2026-11-01', value: 6 }, { date: '2026-12-01', value: 6.5 }], '2027-06-01', today)!;
    expect(Number.isInteger(p * 2)).toBe(true);
    expect(p).toBeGreaterThan(6.5);
    expect(p).toBeLessThanOrEqual(7.5);
    const hi = predictScore('ielts', [{ date: '2026-11-01', value: 8 }, { date: '2026-12-01', value: 9 }], '2027-06-01', today)!;
    expect(hi).toBe(9);
  });
  it('Milliy: 0–100', () => {
    const p = predictScore('milliy', [{ date: '2026-11-01', value: 60 }, { date: '2026-11-08', value: 92 }], '2027-05-01', today)!;
    expect(p).toBeLessThanOrEqual(100);
    expect(p).toBeLessThanOrEqual(92 + 15);
  });
  it('pasayish ham chegaralanadi', () => {
    const p = predictScore('sat', [{ date: '2026-11-01', value: 1300 }, { date: '2026-11-08', value: 900 }], '2027-05-01', today)!;
    expect(p).toBeGreaterThanOrEqual(400);
    expect(p).toBeGreaterThanOrEqual(900 - 150);
  });
  it("imtihon oxirgi natija kuni — trend qo'shilmaydi", () => {
    expect(predictScore('sat', [{ date: '2026-11-01', value: 1000 }, { date: '2026-12-01', value: 1100 }], '2026-12-01', today)).toBe(1100);
  });
  it("bir kunda bir nechta natija — trend yo'q, o'rtacha", () => {
    expect(predictScore('ielts', [{ date: '2026-12-01', value: 6 }, { date: '2026-12-01', value: 7 }], '2027-03-01', today)).toBe(6.5);
  });
});

describe('takrorlash jadvali', () => {
  const d = '2026-12-06';
  it('xatolar daftari: 1, 3, 7, 14, 30 kun; 5-quti — o\'zlashtirilgan', () => {
    expect(scheduleReview(0, true, d)).toEqual({ box: 1, dueOn: '2026-12-09', mastered: false });
    expect(scheduleReview(3, true, d)).toEqual({ box: 4, dueOn: '2027-01-05', mastered: false });
    expect(scheduleReview(4, true, d)).toEqual({ box: 5, dueOn: null, mastered: true });
    expect(scheduleReview(2, false, d)).toEqual({ box: 0, dueOn: '2026-12-07', mastered: false });
  });
  it("lug'at: 1, 2, 4, 7, 15, 30 kun", () => {
    expect(scheduleVocab(0, true, d)).toEqual({ box: 1, dueOn: '2026-12-08' });
    expect(scheduleVocab(4, true, d)).toEqual({ box: 5, dueOn: '2027-01-05' });
    expect(scheduleVocab(5, true, d)).toEqual({ box: 5, dueOn: '2027-01-05' });
    expect(scheduleVocab(3, false, d)).toEqual({ box: 0, dueOn: '2026-12-07' });
  });
});

describe('AI ustoz keshi kaliti', () => {
  it('javob normallashtiriladi', () => {
    expect(answerKey('multi', ['C', 'a'])).toBe(answerKey('multi', ['a', 'c']));
    expect(answerKey('short', ' Colour ')).toBe(answerKey('short', 'colour'));
    expect(answerKey('matching', { 2: 'b', 1: 'A' })).toBe(answerKey('matching', { 1: 'a', 2: 'B' }));
    expect(answerKey('single', 'b')).not.toBe(answerKey('single', 'c'));
    expect(answerKey('single', undefined)).toBe(answerKey('single', null));
  });
});
