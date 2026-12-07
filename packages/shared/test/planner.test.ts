import { describe, expect, it } from 'vitest';
import { buildPlan, hardPhaseStart, levelFromAccuracy, planChanges, shiftMissed, startDifficulty, targetDifficulty, type PlanInput, type PlanItemState } from '../src/planner';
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

describe('buildPlan — AI reja oynasi (2026-12-07)', () => {
  const practiceDays = (p: ReturnType<typeof buildPlan>) => {
    const m = new Map<string, number>();
    for (const i of p) if (i.kind === 'practice') m.set(i.date, (m.get(i.date) ?? 0) + 1);
    return m;
  };

  it('60 daqiqa — kuniga 4 ta mashq (chegara 3 → 4)', () => {
    const p = buildPlan({ ...base, needsDiagnostic: false, minutesPerDay: 60 });
    expect(Math.max(...practiceDays(p).values())).toBe(4);
  });

  it('yuklama 1.5 × 90 daqiqa — 120 bilan cheklanadi (kuniga ko\'pi bilan 4)', () => {
    const p = buildPlan({ ...base, needsDiagnostic: false, minutesPerDay: 90, loadBoost: 1.5 });
    expect(Math.max(...practiceDays(p).values())).toBe(4);
  });

  it("20 daqiqa × 1.5 = 30 → kuniga 2 ta", () => {
    const p = buildPlan({ ...base, needsDiagnostic: false, minutesPerDay: 20, loadBoost: 1.5 });
    expect(Math.max(...practiceDays(p).values())).toBe(2);
  });

  it("windowDays: 7 — faqat 7 kun, mock va daraja testi qo'yilmaydi", () => {
    const p = buildPlan({ ...base, windowDays: 7 });
    expect(p.every((i) => i.date < addDaysStr(base.today, 7))).toBe(true);
    expect(p.some((i) => i.kind === 'mock' || i.kind === 'diagnostic')).toBe(false);
    expect(p.length).toBeGreaterThan(0);
  });

  it("reserved: 45 daqiqa band kunda 60 daqiqalik o'quvchiga 1 ta mashq; 50 daqiqa band — mashq yo'q", () => {
    const p = buildPlan({ ...base, needsDiagnostic: false, windowDays: 7, minutesPerDay: 60, reserved: [{ date: '2026-12-07', minutes: 45 }, { date: '2026-12-08', minutes: 50 }] });
    expect(practiceDays(p).get('2026-12-07')).toBe(1);
    expect(practiceDays(p).get('2026-12-08')).toBeUndefined();
  });

  it("dueReview — o'sha kuni «due» sababli takrorlash elementi, daqiqasi band qilinadi", () => {
    const p = buildPlan({ ...base, needsDiagnostic: false, windowDays: 7, minutesPerDay: 30, dueReview: { date: '2026-12-05', minutes: 15 } });
    const day = p.filter((i) => i.date === '2026-12-05');
    expect(day.find((i) => i.kind === 'review')).toMatchObject({ testId: null, minutes: 15, reason: { code: 'due' } });
    expect(day.filter((i) => i.kind === 'practice')).toHaveLength(1);
  });

  it("quotaTopics — har 7 kunda kamida bir marta, «quota» sababi bilan; vaznli tanlovga kirmaydi", () => {
    const practice = [...base.practice, { topicId: 'wr', testId: 'p-wr', minutes: 20 }];
    const p = buildPlan({ ...base, practice, needsDiagnostic: false, quotaTopics: ['wr'], weakness: { ...base.weakness, wr: 1 } });
    for (let start = base.today; start < addDaysStr(base.examDate, -7); start = addDaysStr(start, 7)) {
      const wk = p.filter((i) => i.topicId === 'wr' && i.date >= start && i.date < addDaysStr(start, 7));
      expect(wk.length).toBe(1);
      expect(wk[0].reason).toEqual({ code: 'quota' });
    }
  });

  it("sabablar: zaif mavzu — weak (foiz bilan), kuchli va qiyinlashgan — stretch, mock/diag/eve", () => {
    const p = buildPlan({ ...base, weakness: { alg: 0.8, geo: 0.1, fun: 0.4 }, accuracy: { alg: 0.2, geo: 0.9, fun: 0.6 } });
    expect(p.find((i) => i.topicId === 'alg')!.reason).toEqual({ code: 'weak', pct: 20 });
    expect(p.filter((i) => i.topicId === 'geo').some((i) => i.reason?.code === 'stretch')).toBe(true);
    expect(p.find((i) => i.topicId === 'fun')!.reason).toEqual({ code: 'keep', pct: 60 });
    expect(p.find((i) => i.kind === 'mock')!.reason).toEqual({ code: 'mock' });
    expect(p.find((i) => i.kind === 'diagnostic')!.reason).toEqual({ code: 'diag' });
    expect(p.find((i) => i.kind === 'review')!.reason).toEqual({ code: 'eve' });
  });

  it('imtihonga 3 kun qolganda oyna yiqilmaydi, imtihon kunidan keyin element yo\'q', () => {
    const today = addDaysStr(base.examDate, -3);
    const p = buildPlan({ ...base, today, windowDays: 7 });
    expect(p.every((i) => i.date < base.examDate)).toBe(true);
  });
});

describe("planChanges — reja o'zgarishlari jurnali", () => {
  const t = (topicId: string | null, n: number) => Array.from({ length: n }, () => ({ topicId }));
  it("faqat |Δ| > 1, ko'pi bilan 3 ta, eng katta farq birinchi", () => {
    const before = [...t('a', 5), ...t('b', 1), ...t('c', 3), ...t('d', 0), ...t(null, 2)];
    const after = [...t('a', 1), ...t('b', 4), ...t('c', 4), ...t('d', 2), ...t('e', 3)];
    const ch = planChanges(before, after, { a: { m: 0.9 }, b: { m: 0.42 }, e: { m: 0.3 } });
    expect(ch).toEqual([
      { code: 'less', topicId: 'a', pct: 90 },
      { code: 'more', topicId: 'b', pct: 42 },
      { code: 'more', topicId: 'e', pct: 30 },
    ]);
  });
  it("o'zgarish yo'q — bo'sh", () => expect(planChanges(t('a', 2), t('a', 3), {})).toEqual([]));
});

describe('buildPlan — qiyinlik zinapoyasi oynada ham davom etadi', () => {
  it("rampFrom: 4 hafta oldin boshlangan rejada bugungi maqsad qiyinlik boshlang'ichdan yuqori", () => {
    const fresh = buildPlan({ ...base, needsDiagnostic: false, windowDays: 7, accuracy: { alg: 0.6, geo: 0.6, fun: 0.6 } });
    const ramped = buildPlan({ ...base, needsDiagnostic: false, windowDays: 7, accuracy: { alg: 0.6, geo: 0.6, fun: 0.6 }, rampFrom: addDaysStr(base.today, -28) });
    const avg = (p: ReturnType<typeof buildPlan>) => p.reduce((s, i) => s + (i.targetDifficulty ?? 0), 0) / p.length;
    expect(avg(ramped)).toBeGreaterThan(avg(fresh));
  });
});

describe('buildPlan — lug\'at va speaking (yangi tuzilma)', () => {
  const noDiag = { ...base, needsDiagnostic: false };
  const days = (p: ReturnType<typeof buildPlan>) => [...new Set(p.map((i) => i.date))];

  it("har o'qish kunida bitta lug'at elementi (mock kunida ham, 5 daqiqa)", () => {
    const p = buildPlan({ ...noDiag, vocab: { minutes: 10 } });
    for (const d of days(p)) expect(p.filter((i) => i.date === d && i.kind === 'vocab')).toHaveLength(1);
    const mockDay = p.find((i) => i.kind === 'mock')!.date;
    expect(p.find((i) => i.date === mockDay && i.kind === 'vocab')).toMatchObject({ minutes: 5, reason: { code: 'vocab' } });
  });

  it("speaking 7 kunda 2 ta, mock kuni va arafada yo'q; berilmasa umuman yo'q", () => {
    const p = buildPlan({ ...noDiag, speaking: { perWeek: 2, minutes: 15 } });
    for (let s = base.today; s < addDaysStr(base.examDate, -7); s = addDaysStr(s, 7)) {
      expect(p.filter((i) => i.kind === 'speaking' && i.date >= s && i.date < addDaysStr(s, 7))).toHaveLength(2);
    }
    const mockDays = new Set(p.filter((i) => i.kind === 'mock').map((i) => i.date));
    const eve = addDaysStr(base.examDate, -1);
    expect(p.some((i) => i.kind === 'speaking' && (mockDays.has(i.date) || i.date === eve))).toBe(false);
    expect(buildPlan(noDiag).some((i) => i.kind === 'speaking' || i.kind === 'vocab')).toBe(false);
  });

  it("lug'at va speaking daqiqasi mashqlardan ayiriladi: 40 − 10 − 15 → 1 mashq", () => {
    const p = buildPlan({ ...noDiag, windowDays: 7, vocab: { minutes: 10 }, speaking: { perWeek: 7, minutes: 15 } });
    const d = p.find((i) => i.kind === 'speaking')!.date;
    expect(p.filter((i) => i.date === d && i.kind === 'practice')).toHaveLength(1);
  });

  it('oyna rejimida ham lug\'at bor', () => {
    const p = buildPlan({ ...noDiag, windowDays: 7, vocab: { minutes: 10 } });
    expect(p.filter((i) => i.kind === 'vocab').length).toBeGreaterThan(0);
  });
});

describe("shiftMissed — lug'at va speaking ko'chirilmaydi", () => {
  it("o'tkazilgan lug'at/speaking — missed, nusxasiz; mashq — nusxa bilan", () => {
    const items: PlanItemState[] = [
      { id: 'v', date: '2026-12-04', kind: 'vocab', testId: null, topicId: null, minutes: 10, status: 'todo' },
      { id: 's', date: '2026-12-04', kind: 'speaking', testId: null, topicId: null, minutes: 15, status: 'todo' },
      { id: 'p', date: '2026-12-04', kind: 'practice', testId: 't', topicId: 'alg', minutes: 15, status: 'todo' },
    ];
    const out = shiftMissed(items, '2026-12-05', [1, 2, 3, 4, 5, 6, 7], '2027-01-23');
    expect(out.filter((o) => !o.id).map((o) => o.kind)).toEqual(['practice']);
    expect(out.filter((o) => o.id).every((o) => o.status === 'missed')).toBe(true);
  });
});

describe("buildPlan — oyna rejimida qisqa kunlar", () => {
  it("shortDays: mock/arafa kunida lug'at 5 daqiqa, speaking yo'q", () => {
    const p = buildPlan({ ...base, needsDiagnostic: false, windowDays: 7, vocab: { minutes: 10 }, speaking: { perWeek: 7, minutes: 15 }, shortDays: ['2026-12-07'] });
    expect(p.filter((i) => i.date === '2026-12-07').map((i) => [i.kind, i.minutes])).toEqual([['vocab', 5]]);
  });
});
