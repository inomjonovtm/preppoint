import { describe, expect, it } from 'vitest';
import { GRACE_MS, buildSteps, closeCurrent, currentSectionIds, flowView, initProgress, isFinished, onBreak, questionNumbers, routeFor, skipBreak, syncProgress, takenSectionIds, upperBoundMs, type SectionLike, type TestLike } from '../src/services/examFlow';

/** n ta savol: to'g'ri javob — "a"; `pretest` — oxirgi shuncha savol hisoblanmaydi. */
function sec(id: string, sort: number, o: Partial<SectionLike> & { n?: number; pretest?: number } = {}): SectionLike {
  const n = o.n ?? 3;
  return {
    id,
    title: o.title ?? id,
    sort,
    minutes: o.minutes ?? 10,
    stage: o.stage ?? null,
    variant: o.variant ?? null,
    breakAfter: o.breakAfter ?? 0,
    skill: o.skill ?? null,
    scoreKey: o.scoreKey ?? null,
    questions: Array.from({ length: n }, (_, i) => ({ id: `${id}-q${i + 1}`, type: 'single', correct: 'a', scored: i < n - (o.pretest ?? 0), points: 1 })),
  };
}

/** SAT: RW M1 (27, 2 pretest) → RW M2 easy/hard → 10 daqiqa tanaffus → Math M1 (22) → Math M2 easy/hard. */
function sat(): TestLike {
  return {
    format: 'sat_adaptive',
    meta: {},
    minutes: 134,
    sections: [
      sec('rw1', 0, { stage: 1, scoreKey: 'rw', minutes: 32, n: 27, pretest: 2, title: 'Reading and Writing — Module 1' }),
      sec('rw2e', 1, { stage: 2, scoreKey: 'rw', minutes: 32, n: 27, variant: 'easy', breakAfter: 10, title: 'Reading and Writing — Module 2 (easy)' }),
      sec('rw2h', 2, { stage: 2, scoreKey: 'rw', minutes: 32, n: 27, variant: 'hard', breakAfter: 10, title: 'Reading and Writing — Module 2 (hard)' }),
      sec('m1', 3, { stage: 3, scoreKey: 'math', minutes: 35, n: 22, pretest: 2 }),
      sec('m2e', 4, { stage: 4, scoreKey: 'math', minutes: 35, n: 22, variant: 'easy' }),
      sec('m2h', 5, { stage: 4, scoreKey: 'math', minutes: 35, n: 22, variant: 'hard' }),
    ],
  };
}
/** Birinchi `k` ta savolga to'g'ri, qolganlariga xato javob. */
const answersFor = (s: SectionLike, k: number) => Object.fromEntries(s.questions.map((q, i) => [q.id, i < k ? 'a' : 'b']));

const T0 = Date.parse('2026-12-06T10:00:00Z');
const MIN = 60_000;

describe('bosqichlar', () => {
  it("SAT: 4 bosqich, adaptiv bosqichlar marshrutgacha bo'sh, nomida variant ko'rinmaydi", () => {
    const steps = buildSteps(sat());
    expect(steps.map((s) => [s.key, s.adaptive, s.minutes, s.breakAfter])).toEqual([
      ['rw', false, 32, 0],
      ['rw', true, 32, 10],
      ['math', false, 35, 0],
      ['math', true, 35, 0],
    ]);
    expect(steps[1].sectionIds).toEqual([]);
    expect(steps[1].title).toBe('Reading and Writing — Module 2');
  });
  it("bir xil stage — bitta bosqich (CEFR Listening qismlari), nomi ko'nikma; stage = null — alohida", () => {
    const t: TestLike = { format: 'sequential', meta: {}, minutes: 165, sections: [sec('p1', 0, { stage: 1, skill: 'listening', minutes: 45 }), sec('p2', 1, { stage: 1, skill: 'listening', minutes: 0 }), sec('r', 2, { skill: 'reading', minutes: 60 })] };
    const steps = buildSteps(t);
    expect(steps).toHaveLength(2);
    expect(steps[0]).toMatchObject({ title: 'Listening', sectionIds: ['p1', 'p2'], minutes: 45, key: 'listening' });
    expect(steps[1]).toMatchObject({ sectionIds: ['r'], minutes: 60 });
  });
  it('yuqori chegara: bosqichlar + tanaffus + imtiyoz', () => {
    expect(upperBoundMs(buildSteps(sat()))).toBe((32 + 32 + 10 + 35 + 35) * MIN + 5 * GRACE_MS);
  });
});

describe('SAT marshruti (chegara atrofida)', () => {
  const route = (rwCorrect: number) => {
    const t = sat();
    const p = initProgress(t, T0);
    return routeFor(p, 1, t, answersFor(t.sections[0], rwCorrect));
  };
  it('RW: 17 → easy, 18 → hard, 19 → hard', () => {
    expect(route(17).variant).toBe('easy');
    expect(route(18).variant).toBe('hard');
    expect(route(19)).toMatchObject({ variant: 'hard', threshold: 18, correct: 19 });
  });
  it("sinov (pretest) savollari hisobga olinmaydi", () => {
    const t = sat();
    const p = initProgress(t, T0);
    // 17 ta hisoblanadigan + 2 ta sinov savoli to'g'ri — baribir 17
    const a = { ...answersFor(t.sections[0], 17), 'rw1-q26': 'a', 'rw1-q27': 'a' };
    expect(routeFor(p, 1, t, a)).toMatchObject({ variant: 'easy', correct: 17 });
  });
  it('Math: 14 → easy, 15 → hard; Test.meta.routing chegarani almashtiradi', () => {
    const t = sat();
    let p = initProgress(t, T0);
    p = closeCurrent(p, t, {}, T0 + MIN, 'manual');
    p = closeCurrent(p, t, {}, T0 + 2 * MIN, 'manual');
    p = skipBreak(p, T0 + 3 * MIN);
    expect(routeFor(p, 3, t, answersFor(t.sections[3], 14)).variant).toBe('easy');
    expect(routeFor(p, 3, t, answersFor(t.sections[3], 15)).variant).toBe('hard');
    t.meta = { routing: { math: 16 } };
    expect(routeFor(p, 3, t, answersFor(t.sections[3], 15)).variant).toBe('easy');
  });
  it('1-modul yopilganda tanlangan variant bosqichga yoziladi, route saqlanadi', () => {
    const t = sat();
    const p = closeCurrent(initProgress(t, T0), t, answersFor(t.sections[0], 20), T0 + 5 * MIN, 'manual');
    expect(p.steps[1]).toMatchObject({ sectionIds: ['rw2h'], variant: 'hard' });
    expect(p.route).toEqual({ rw: 'hard' });
    expect(p.done).toEqual(['rw1']);
    expect(p.sectionDeadline).toBe(new Date(T0 + 5 * MIN + 32 * MIN).toISOString());
    expect([...takenSectionIds(p)!]).toEqual(['rw1', 'rw2h', 'm1']);
  });
});

describe('tanaffus va avtomatik o\'tish', () => {
  it("2-moduldan keyin 10 daqiqa tanaffus: savollar berilmaydi, keyingi taymer tanaffusdan keyin boshlanadi", () => {
    const t = sat();
    let p = closeCurrent(initProgress(t, T0), t, {}, T0 + MIN, 'manual');
    p = closeCurrent(p, t, {}, T0 + 2 * MIN, 'manual');
    expect(p.current).toBe(2);
    expect(onBreak(p, T0 + 3 * MIN)).toBe(true);
    expect(currentSectionIds(p, T0 + 3 * MIN)).toEqual([]);
    expect(flowView(t, p, T0 + 3 * MIN)).toMatchObject({ phase: 'break', step: 2, breakUntil: new Date(T0 + 12 * MIN).toISOString() });
    expect(p.sectionDeadline).toBe(new Date(T0 + 12 * MIN + 35 * MIN).toISOString());
    // tanaffus tugagach — o'z-o'zidan Math 1-modul
    expect(currentSectionIds(p, T0 + 12 * MIN + 1)).toEqual(['m1']);
    // o'tkazib yuborish — hozirdan
    const s = skipBreak(p, T0 + 4 * MIN);
    expect(onBreak(s, T0 + 4 * MIN)).toBe(false);
    expect(s.sectionDeadline).toBe(new Date(T0 + 4 * MIN + 35 * MIN).toISOString());
    expect(s.rev).toBe(p.rev + 1);
  });

  it("muddat + imtiyoz o'tgach bosqich yopiladi; imtiyoz ichida — yo'q", () => {
    const t = sat();
    const p = initProgress(t, T0);
    expect(syncProgress(p, t, {}, T0 + 32 * MIN + GRACE_MS).changed).toBe(false);
    const r = syncProgress(p, t, answersFor(t.sections[0], 25), T0 + 32 * MIN + GRACE_MS + 1);
    expect(r.changed).toBe(true);
    expect(r.progress.current).toBe(1);
    expect(r.progress.steps[1].variant).toBe('hard');
    // keyingi bosqich eski muddat + imtiyozdan boshlanadi
    expect(r.progress.sectionDeadline).toBe(new Date(T0 + 32 * MIN + GRACE_MS + 32 * MIN).toISOString());
  });

  it("o'quvchi qaytmasa — zanjir oxirigacha yopiladi (deterministik)", () => {
    const t = sat();
    const r = syncProgress(initProgress(t, T0), t, {}, T0 + 10 * 3600_000);
    expect(isFinished(r.progress)).toBe(true);
    expect(r.progress.steps.map((s) => s.variant)).toEqual([null, 'easy', null, 'easy']);
    expect(r.progress.rev).toBe(4);
  });
});

describe('raqamlash', () => {
  it("savol raqamlari tanlangan yo'l bo'yicha, marshrutgacha birinchi variant soni zaxira", () => {
    const t = sat();
    const p = initProgress(t, T0);
    const n0 = questionNumbers(t, p);
    expect(n0.get('rw1-q1')).toBe(1);
    expect(n0.get('m1-q1')).toBe(55);
    const p2 = closeCurrent(p, t, answersFor(t.sections[0], 27), T0 + MIN, 'manual');
    const n1 = questionNumbers(t, p2);
    expect(n1.get('rw2h-q1')).toBe(28);
    expect(n1.has('rw2e-q1')).toBe(false);
    expect(n1.get('m1-q1')).toBe(55);
  });
});
