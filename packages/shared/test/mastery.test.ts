import { describe, expect, it } from 'vitest';
import { computeMastery, priorFromProfile, type MasteryEvidence } from '../src/mastery';
import { addDaysStr } from '../src/time';

const today = '2026-12-07';
const ev = (daysAgo: number, kind: MasteryEvidence['kind'], correct: number, total: number, topicId = 't1'): MasteryEvidence => ({
  date: addDaysStr(today, -daysAgo),
  kind,
  topics: [{ topicId, correct, total }],
});

describe("o'zlashtirish modeli", () => {
  it("dalilsiz mavzu — prior qiymati, n = 0", () => {
    const m = computeMastery(today, [], [{ topicId: 't1', value: 0.35 }]);
    expect(m.t1).toEqual({ m: 0.35, n: 0 });
  });

  it('bugun 10/10 — 0.8 dan yuqori', () => {
    const m = computeMastery(today, [ev(0, 'practice', 10, 10)], [{ topicId: 't1', value: 0.5 }]);
    expect(m.t1.m).toBeGreaterThan(0.8);
    expect(m.t1.n).toBeCloseTo(10, 5);
  });

  it("eski yomon natija yangi yaxshisidan kuchsizroq: 20 kun oldin 0/10, bugun 10/10 — 0.7 dan yuqori", () => {
    const m = computeMastery(today, [ev(20, 'practice', 0, 10), ev(0, 'practice', 10, 10)], [{ topicId: 't1', value: 0.5 }]);
    expect(m.t1.m).toBeGreaterThan(0.7);
  });

  it('mock natijasi mashqdan 1.5 barobar og\'irroq', () => {
    const m = computeMastery(today, [ev(0, 'practice', 10, 10), ev(0, 'mock', 0, 10)], []);
    // og'irliklar 10 va 15: (10·1 + 15·0 + 2·0.5) / (10 + 15 + 2) = 11/27
    expect(m.t1.m).toBeCloseTo(11 / 27, 5);
  });

  it("AI bahosi dalil sifatida qo'shiladi (og'irlik 4), bahosiz writing mavzusi n = 0 bo'lib qoladi", () => {
    const m = computeMastery(today, [], [{ topicId: 'w1', value: 0.5 }, { topicId: 'w2', value: 0.5 }], [{ topicId: 'w1', date: today, value: 0.75 }]);
    expect(m.w1.m).toBeCloseTo((2 * 0.5 + 4 * 0.75) / 6, 5);
    expect(m.w1.n).toBeCloseTo(4, 5);
    expect(m.w2.n).toBe(0);
  });

  it("noto'g'ri qiymatlar: total 0 e'tiborsiz, natija 0..1 oralig'ida", () => {
    const m = computeMastery(today, [ev(0, 'practice', 0, 0), ev(0, 'practice', 12, 10)], [{ topicId: 't1', value: 0.5 }]);
    expect(m.t1.m).toBeLessThanOrEqual(1);
    expect(m.t1.m).toBeGreaterThanOrEqual(0);
  });
});

describe('onboarding prior', () => {
  const skillOf = (id: string) => (id.startsWith('r') ? 'reading' : id.startsWith('w') ? 'writing' : null);

  it("o'z bahosi 5 → 0.8, 1 → 0.3; «qiyin» ro'yxatida bo'lsa −0.15; ma'lumot yo'q → 0.5", () => {
    const p = priorFromProfile(['r1', 'w1', 'x1'], skillOf, { reading: 5, writing: 1 }, ['reading']);
    expect(Object.fromEntries(p.map((x) => [x.topicId, x.value]))).toEqual({ r1: 0.65, w1: 0.3, x1: 0.5 });
  });

  it('pastki chegara 0.1', () => {
    const p = priorFromProfile(['w1'], skillOf, { writing: 1 }, ['writing']);
    expect(p[0].value).toBeCloseTo(0.15, 5);
    const q = priorFromProfile(['w1'], skillOf, { writing: 0 as unknown as number }, ['writing']);
    expect(q[0].value).toBeGreaterThanOrEqual(0.1);
  });
});
