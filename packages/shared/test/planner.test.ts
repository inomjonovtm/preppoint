import { describe, expect, it } from 'vitest';
import { buildPlan, hardPhaseStart, levelFromAccuracy, shiftMissed, startDifficulty, targetDifficulty, type PlanInput, type PlanItemState } from '../src/planner';
import { addDaysStr, diffDays, isoWeekday } from '../src/time';

const base: PlanInput = {
  today: '2026-12-05',
  examDate: '2027-01-23',
  minutesPerDay: 40,
  studyDays: [1, 2, 3, 4, 5, 6],
  needsDiagnostic: true,
  diagnosticTestId: 'diag',
  mockTestIds: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
  practice: [
    { topicId: 'alg', testId: 'p-alg', minutes: 15 },
    { topicId: 'geo', testId: 'p-geo', minutes: 15 },
    { topicId: 'fun', testId: 'p-fun', minutes: 15 },
  ],
  weakness: { alg: 0.9, geo: 0.1 },
};

describe('buildPlan — 49 kunlik reja', () => {
  const plan = buildPlan(base);
  const mocks = plan.filter((i) => i.kind === 'mock');

  it('birinchi element — bugun daraja testi', () => {
    expect(plan[0]).toMatchObject({ date: '2026-12-05', kind: 'diagnostic', testId: 'diag' });
  });
  it("oxirgi mock imtihondan 3–4 kun oldin", () => {
    expect(['2027-01-19', '2027-01-20']).toContain(mocks.at(-1)!.date);
  });
  it("yakshanba (o'qilmaydigan kun) ga hech narsa tushmaydi", () => {
    expect(plan.every((i) => isoWeekday(i.date) !== 7)).toBe(true);
  });
  it("mocklar orasi: imtihondan 21 kun oldingacha ≤ 10 kun, oxirgi 3 haftada ≤ 7 kun", () => {
    const cut = addDaysStr(base.examDate, -21);
    for (let i = 1; i < mocks.length; i++) {
      const gap = diffDays(mocks[i - 1].date, mocks[i].date);
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThanOrEqual(mocks[i - 1].date < cut ? 10 : 7);
    }
  });
  it("mocklar tartib bilan berilgan testlardan; daraja testidan kamida 3 kun keyin", () => {
    expect(mocks.map((m) => m.testId)).toEqual(['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].slice(0, mocks.length));
    expect(diffDays('2026-12-05', mocks[0].date)).toBeGreaterThanOrEqual(3);
  });
  it('imtihondan oldingi kun — takrorlash', () => {
    expect(plan.find((i) => i.date === '2027-01-22')).toMatchObject({ kind: 'review' });
  });
  it("mashq kunlarida kuniga 2 ta vazifa (40 daqiqa / 15), zaif mavzu ko'proq", () => {
    const byDay = new Map<string, number>();
    for (const i of plan.filter((x) => x.kind === 'practice')) byDay.set(i.date, (byDay.get(i.date) ?? 0) + 1);
    expect([...byDay.values()].every((n) => n === 2)).toBe(true);
    const count = (t: string) => plan.filter((i) => i.topicId === t).length;
    expect(count('alg')).toBeGreaterThan(count('geo'));
    expect(count('geo')).toBeGreaterThan(0);
  });
  it('bir xil kirish — bir xil reja', () => {
    expect(buildPlan(base)).toEqual(plan);
  });
  it('hech bir element imtihon kunida yoki undan keyin emas', () => {
    expect(plan.every((i) => i.date >= base.today && i.date < base.examDate)).toBe(true);
  });
});

describe('buildPlan — chegaralar', () => {
  it("imtihon 5 kundan keyin: shoshilinch reja — daraja testi va 1 mock", () => {
    const p = buildPlan({ ...base, examDate: addDaysStr(base.today, 5), studyDays: [1, 2, 3, 4, 5, 6, 7] });
    expect(p.filter((i) => i.kind === 'diagnostic')).toHaveLength(1);
    expect(p.filter((i) => i.kind === 'mock')).toHaveLength(1);
    expect(p.find((i) => i.kind === 'mock')!.date <= addDaysStr(base.today, 2)).toBe(true);
  });
  it('imtihon bugun yoki o\'tgan — bo\'sh reja', () => {
    expect(buildPlan({ ...base, examDate: base.today })).toEqual([]);
    expect(buildPlan({ ...base, examDate: '2026-12-01' })).toEqual([]);
  });
  it("mock testlari yo'q — o'sha kunlar mashq bilan to'ladi", () => {
    const p = buildPlan({ ...base, mockTestIds: [] });
    expect(p.some((i) => i.kind === 'mock')).toBe(false);
    expect(p.filter((i) => i.kind === 'practice').length).toBeGreaterThan(50);
  });
  it("daraja testi kerak emas — birinchi kun mashq", () => {
    const p = buildPlan({ ...base, needsDiagnostic: false });
    expect(p.some((i) => i.kind === 'diagnostic')).toBe(false);
    expect(p[0].date).toBe('2026-12-05');
  });
  it('mock testlari kam bo\'lsa oxirgisi takrorlanadi', () => {
    const p = buildPlan({ ...base, mockTestIds: ['m1', 'm2'] });
    const ids = p.filter((i) => i.kind === 'mock').map((i) => i.testId);
    expect(ids.slice(0, 2)).toEqual(['m1', 'm2']);
    expect(ids.slice(2).every((x) => x === 'm2')).toBe(true);
  });
});

describe('shiftMissed', () => {
  const item = (id: string, date: string, kind: PlanItemState['kind'], status: PlanItemState['status'] = 'todo'): PlanItemState => ({ id, date, kind, status, testId: 't', topicId: kind === 'practice' ? 'alg' : null, minutes: 15 });
  it("kechagi bajarilmagan mashq — «o'tkazib yuborilgan» va bugunga yangi nusxa", () => {
    const out = shiftMissed([item('a', '2026-12-04', 'practice'), item('b', '2026-12-05', 'practice')], '2026-12-05', [1, 2, 3, 4, 5, 6], '2027-01-23');
    expect(out.find((i) => i.id === 'a')!.status).toBe('missed');
    const copy = out.find((i) => i.id === '' && i.kind === 'practice');
    expect(copy).toMatchObject({ date: '2026-12-05', status: 'todo', topicId: 'alg' });
  });
  it("bir kunga bittadan ortiq ko'chmaydi; yakshanbaga ko'chmaydi", () => {
    const out = shiftMissed([item('a', '2026-12-03', 'practice'), item('b', '2026-12-04', 'mock')], '2026-12-05', [1, 2, 3, 4, 5, 6], '2027-01-23');
    const copies = out.filter((i) => i.id === '');
    expect(copies.map((c) => c.date).sort()).toEqual(['2026-12-05', '2026-12-07']);
  });
  it("bajarilgan va kelajakdagi elementlar o'zgarmaydi; imtihondan keyinga ko'chmaydi", () => {
    const out = shiftMissed([item('a', '2026-12-04', 'practice', 'done'), item('b', '2027-01-22', 'practice')], '2027-01-23', [1, 2, 3, 4, 5, 6], '2027-01-23');
    expect(out.find((i) => i.id === 'a')!.status).toBe('done');
    expect(out.find((i) => i.id === 'b')!.status).toBe('missed');
    expect(out.some((i) => i.id === '')).toBe(false);
  });
});

describe('buildPlan — moslashuvchan qiyinlik', () => {
  // har mavzuda oson / o'rta / qiyin mashq testi
  const tiered = (topicId: string) => [1, 2, 3].map((d) => ({ topicId, testId: `${topicId}-${d}`, minutes: 15, difficulty: d }));
  const input: PlanInput = {
    ...base,
    today: '2026-12-07',
    examDate: '2027-02-28', // 83 kun
    studyDays: [1, 2, 3, 4, 5, 6, 7],
    needsDiagnostic: false,
    mockTestIds: ['m1'],
    practice: [...tiered('alg'), ...tiered('geo')],
    weakness: { alg: 0.7, geo: 0.1 },
    accuracy: { alg: 0.3, geo: 0.9 },
  };
  const plan = buildPlan(input);
  const practice = plan.filter((i) => i.kind === 'practice');
  const diffOf = (testId: string | null) => Number(testId!.split('-')[1]);
  const week = (n: number) => practice.filter((i) => Math.floor(diffDays(input.today, i.date) / 7) === n);

  it("daraja: < 50% — 1, < 80% — 2, aks holda 3; boshlanish — bir pog'ona past (ma'lumot yo'q — oson)", () => {
    expect([0, 0.49, 0.5, 0.79, 0.8, 1].map(levelFromAccuracy)).toEqual([1, 1, 2, 2, 3, 3]);
    expect([undefined, 0.3, 0.6, 0.9].map(startDifficulty)).toEqual([1, 1, 1, 2]);
  });

  it("qiyin bosqich: imtihondan 21 kun oldin; qisqa rejada — muddatning 40% idan keyin", () => {
    expect(hardPhaseStart('2026-12-07', '2027-02-28')).toBe('2027-02-07');
    expect(hardPhaseStart('2026-12-07', '2026-12-17')).toBe('2026-12-11');
  });

  it("zinapoya hafta sayin ko'tariladi, hafta ichida o'zgarmaydi, qiyin bosqichda — 3", () => {
    const hard = hardPhaseStart(input.today, input.examDate);
    expect(targetDifficulty(1, input.today, hard, '2026-12-07')).toBe(1);
    expect(targetDifficulty(1, input.today, hard, '2026-12-13')).toBe(1);
    const w = [0, 7, 14, 21, 28, 35, 42, 49, 56, 63].map((n) => targetDifficulty(1, input.today, hard, addDaysStr(input.today, n)));
    for (let i = 1; i < w.length; i++) expect(w[i]).toBeGreaterThanOrEqual(w[i - 1]);
    expect(w.at(-1)).toBe(3);
  });

  it("1-hafta: har mavzu foydalanuvchi darajasidan bir pog'ona pastda — zaif mavzu oson, kuchli mavzu o'rta", () => {
    const w0 = week(0);
    expect(w0.filter((i) => i.topicId === 'alg').every((i) => diffOf(i.testId) === 1)).toBe(true);
    expect(w0.filter((i) => i.topicId === 'geo').every((i) => diffOf(i.testId) === 2)).toBe(true);
  });

  it("oxirgi 3 hafta — faqat qiyin mashqlar (va mock)", () => {
    const hard = addDaysStr(input.examDate, -21);
    const late = practice.filter((i) => i.date >= hard);
    expect(late.length).toBeGreaterThan(20);
    expect(late.every((i) => diffOf(i.testId) === 3 && i.targetDifficulty === 3)).toBe(true);
    expect(plan.some((i) => i.kind === 'mock' && i.date >= hard)).toBe(true);
  });

  it("o'rtacha qiyinlik haftadan haftaga kamaymaydi", () => {
    const avg = (xs: typeof practice) => xs.reduce((s, i) => s + diffOf(i.testId), 0) / xs.length;
    const avgs = Array.from({ length: 11 }, (_, n) => week(n)).filter((w) => w.length).map(avg);
    for (let i = 1; i < avgs.length; i++) expect(avgs[i]).toBeGreaterThanOrEqual(avgs[i - 1] - 1e-9);
    expect(avgs[0]).toBeLessThan(2);
    expect(avgs.at(-1)).toBe(3);
  });

  it("zaif mavzu ko'proq mashq qilinadi", () => {
    const count = (t: string) => practice.filter((i) => i.topicId === t).length;
    expect(count('alg')).toBeGreaterThan(count('geo') * 1.5);
  });

  it("kerakli qiyinlikdagi test yo'q — eng yaqini; qiyinligi berilmagan test o'rta hisoblanadi", () => {
    const p = buildPlan({ ...input, practice: [{ topicId: 'alg', testId: 'only-easy', minutes: 15, difficulty: 1 }, { topicId: 'geo', testId: 'geo-x', minutes: 15 }] });
    const pr = p.filter((i) => i.kind === 'practice');
    expect(pr.filter((i) => i.topicId === 'alg').every((i) => i.testId === 'only-easy')).toBe(true);
    expect(pr.filter((i) => i.topicId === 'geo').every((i) => i.testId === 'geo-x')).toBe(true);
    expect(pr.length).toBeGreaterThan(100);
  });

  it("bir xil qiyinlikdagi testlar navbat bilan beriladi", () => {
    const p = buildPlan({ ...input, practice: [{ topicId: 'alg', testId: 'a1', minutes: 15, difficulty: 3 }, { topicId: 'alg', testId: 'a2', minutes: 15, difficulty: 3 }] });
    const ids = p.filter((i) => i.kind === 'practice').map((i) => i.testId);
    const a1 = ids.filter((x) => x === 'a1').length;
    expect(Math.abs(a1 - (ids.length - a1))).toBeLessThanOrEqual(1);
  });
});
