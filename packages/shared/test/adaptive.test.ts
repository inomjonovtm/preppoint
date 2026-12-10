import { describe, expect, it } from 'vitest';
import { DRILL_UNIT_RUN, dailyXpGoal, drillFinishXp, drillSize, drillTopicEvidence, drillTopicTotals, drillXp, focusTopics, levelBand, nextLevel, pickDrillQuestion, startLevel, type DrillCandidate, type DrillItem } from '../src/adaptive';

const cand = (id: string, over: Partial<DrillCandidate> = {}): DrillCandidate => ({ id, topicId: 't1', difficulty: 2, unit: null, seen: 0, sort: 0, ...over });
/** Takrorlanadigan «tasodif»: har doim birinchi (eng yuqori balli) nomzod. */
const first = () => 0;

describe('smart mashq: hajm va daraja', () => {
  it('hajm rejadagi daqiqadan: 5..12, berilmasa 8', () => {
    expect(drillSize()).toBe(8);
    expect(drillSize(5)).toBe(5);
    expect(drillSize(15)).toBe(10);
    expect(drillSize(60)).toBe(12);
  });

  it("boshlang'ich daraja o'zlashtirishdan; baho yo'q — osonroqdan", () => {
    expect(startLevel(undefined)).toBe(1.5);
    expect(startLevel({ m: 0.9, n: 0 })).toBe(1.5);
    expect(startLevel({ m: 0.3, n: 5 })).toBe(1);
    expect(startLevel({ m: 0.6, n: 5 })).toBeCloseTo(2, 5);
    expect(startLevel({ m: 0.95, n: 5 })).toBe(3);
  });

  it("to'g'ri javob darajani ko'taradi (ketma-ket bo'lsa tezroq), xato tushiradi; 1..3 chegarada", () => {
    expect(nextLevel(2, true, 1)).toBe(2.25);
    expect(nextLevel(2, true, 3)).toBe(2.35);
    expect(nextLevel(2, false, 0)).toBe(1.5);
    expect(nextLevel(2.9, true, 5)).toBe(3);
    expect(nextLevel(1.2, false, 0)).toBe(1);
    expect([1.2, 1.9, 2.5].map(levelBand)).toEqual([1, 2, 3]);
  });

  it("ketma-ket uchta to'g'ri javob oson darajadan qiyinga olib chiqadi, ikki xato qaytaradi", () => {
    let level = 1.5;
    let run = 0;
    for (const ok of [true, true, true]) {
      run = ok ? run + 1 : 0;
      level = nextLevel(level, ok, run);
    }
    expect(level).toBe(2.35);
    expect(levelBand(level)).toBe(3);
    level = nextLevel(nextLevel(level, false, 0), false, 0);
    expect(levelBand(level)).toBe(1);
  });

  it("XP: qiyinlik va ketma-ketlik bonusi; xato — 0; yakun bonusi", () => {
    expect(drillXp(1, true, 1)).toBe(10);
    expect(drillXp(3, true, 1)).toBe(20);
    expect(drillXp(2, true, 4)).toBe(19);
    expect(drillXp(3, true, 50)).toBe(30);
    expect(drillXp(3, false, 0)).toBe(0);
    expect(drillFinishXp(8, 8)).toBe(35);
    expect(drillFinishXp(5, 8)).toBe(20);
    expect(drillFinishXp(0, 0)).toBe(0);
    expect(dailyXpGoal(20)).toBe(80);
    expect(dailyXpGoal(5)).toBe(40);
    expect(dailyXpGoal(600)).toBe(240);
  });
});

describe('smart mashq: savol tanlash', () => {
  it("qiyinlik darajaga eng yaqin savol tanlanadi", () => {
    const candidates = [cand('easy', { difficulty: 1 }), cand('mid', { difficulty: 2 }), cand('hard', { difficulty: 3 })];
    expect(pickDrillQuestion({ candidates, used: new Set(), level: 1.1, weights: {}, rnd: first })?.id).toBe('easy');
    expect(pickDrillQuestion({ candidates, used: new Set(), level: 2.9, weights: {}, rnd: first })?.id).toBe('hard');
  });

  it("ko'rilmagan savol oldin to'g'ri yechilganidan ustun; ishlatilgan savol qaytmaydi", () => {
    const candidates = [cand('old', { seen: 2 }), cand('wrong', { seen: 1 }), cand('new', { seen: 0 })];
    expect(pickDrillQuestion({ candidates, used: new Set(), level: 2, weights: {}, rnd: first })?.id).toBe('new');
    expect(pickDrillQuestion({ candidates, used: new Set(['new']), level: 2, weights: {}, rnd: first })?.id).toBe('wrong');
    expect(pickDrillQuestion({ candidates, used: new Set(['new', 'wrong', 'old']), level: 2, weights: {}, rnd: first })).toBeNull();
  });

  it("zaif mavzu vazni katta — ko'proq tushadi", () => {
    const candidates = [...Array.from({ length: 5 }, (_, i) => cand(`a${i}`, { topicId: 'weak' })), ...Array.from({ length: 5 }, (_, i) => cand(`b${i}`, { topicId: 'strong' }))];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    let weak = 0;
    for (let i = 0; i < 300; i++) if (pickDrillQuestion({ candidates, used: new Set(), level: 2, weights: { weak: 0.8, strong: 0.2 }, rnd })?.topicId === 'weak') weak++;
    expect(weak).toBeGreaterThan(200);
  });

  it("matnli birlik boshidan boshlanadi va ketma-ket davom etadi, chegaradan keyin boshqa savolga o'tadi", () => {
    const candidates = [cand('p3', { unit: 'u1', sort: 3 }), cand('p1', { unit: 'u1', sort: 1 }), cand('p2', { unit: 'u1', sort: 2 }), cand('solo', { difficulty: 3 })];
    expect(pickDrillQuestion({ candidates, used: new Set(), level: 2, weights: {}, rnd: first })?.id).toBe('p1');
    expect(pickDrillQuestion({ candidates, used: new Set(['p1']), level: 2, weights: {}, last: { topicId: 't1', unit: 'u1', unitRun: 1 }, rnd: first })?.id).toBe('p2');
    const after = pickDrillQuestion({ candidates, used: new Set(['p1', 'p2']), level: 3, weights: {}, last: { topicId: 't1', unit: 'u1', unitRun: DRILL_UNIT_RUN }, rnd: first });
    expect(after?.id).toBe('solo');
  });

  it("diqqat mavzulari: bahosi bor eng zaiflari birinchi, yetmasa bahosizlar", () => {
    const mastery = { a: { m: 0.9, n: 4 }, b: { m: 0.3, n: 4 }, c: { m: 0.55, n: 4 }, d: { m: 0.5, n: 0 } };
    expect(focusTopics(mastery, ['a', 'b', 'c', 'd'], 3).map((f) => f.topicId)).toEqual(['b', 'c', 'd']);
    expect(focusTopics(mastery, ['a'], 3)).toEqual([{ topicId: 'a', weight: 0.15 }]);
    expect(focusTopics({}, [], 3)).toEqual([]);
  });
});

describe('smart mashq: natija va o\'zlashtirish dalili', () => {
  const items: DrillItem[] = [
    { q: '1', topicId: 't1', d: 1, kind: 'new', correct: true },
    { q: '2', topicId: 't1', d: 3, kind: 'new', correct: false },
    { q: '3', topicId: 't2', d: 3, kind: 'review', correct: true },
    { q: '2', topicId: 't1', d: 3, kind: 'retry', correct: true },
    { q: '4', topicId: 't1', d: 2, kind: 'new' },
  ];

  it("mavzular bo'yicha jami: qayta urinish va javobsiz savol kirmaydi", () => {
    expect(drillTopicTotals(items)).toEqual([
      { topicId: 't1', correct: 1, total: 2 },
      { topicId: 't2', correct: 1, total: 1 },
    ]);
  });

  it("dalil qiyinlikka qarab: qiyin savoldagi to'g'ri javob to'liq, oson savoldagisi qisman kredit", () => {
    expect(drillTopicEvidence(items)).toEqual([
      { topicId: 't1', correct: 0.95, total: 2 },
      { topicId: 't2', correct: 1, total: 1 },
    ]);
    // bir xil 70% aniqlik: qiyin darajada o'zlashtirish yuqoriroq chiqadi
    const at = (d: number): DrillItem[] => Array.from({ length: 10 }, (_, i) => ({ q: String(i), topicId: 't', d, kind: 'new' as const, correct: i < 7 }));
    const value = (d: number) => drillTopicEvidence(at(d))[0].correct / 10;
    expect(value(1)).toBeLessThan(value(2));
    expect(value(2)).toBeLessThan(value(3));
    expect(value(3)).toBeGreaterThan(0.75);
  });
});
