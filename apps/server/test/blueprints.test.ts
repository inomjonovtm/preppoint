import { describe, expect, it } from 'vitest';
import { checkBlueprint } from '../prisma/content/blueprints';
import type { SeedQuestion, SeedSection, SeedTest } from '../prisma/content/types';
import { checkSeedTest } from '../scripts/check-content';

const single = (n: number, extra: Partial<SeedQuestion> = {}): SeedQuestion => ({ type: 'single', prompt: 'Q', options: Array.from({ length: n }, (_, i) => `o${i}`), correct: 'a', explanation: 'e', ...extra });
const short = (extra: Partial<SeedQuestion> = {}): SeedQuestion => ({ type: 'short', prompt: 'Q', correct: 'x', explanation: 'e', ...extra });
const tfng = (): SeedQuestion => ({ type: 'tfng', prompt: 'Q', correct: 'true', explanation: 'e' });
const times = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

function cefrMock(): SeedTest {
  const L = (count: number, q: () => SeedQuestion, minutes = 0): SeedSection => ({ title: 'L', stage: 1, skill: 'listening', audioPlays: 2, minutes, transcript: 'A: hi\nB: hello', questions: times(count, q) });
  const R = (questions: SeedQuestion[], minutes = 0): SeedSection => ({ title: 'R', stage: 2, skill: 'reading', minutes, passage: { title: 'T', body: 'text' }, questions });
  const sp = (part: string, prepSec: number, speakSec: number, extra: object = {}): SeedQuestion => ({ type: 'speaking', prompt: 'S', explanation: '', options: { part, prepSec, speakSec, ...extra } });
  return {
    exam: 'cefr',
    subject: 'ingliz-tili',
    kind: 'mock',
    title: 'CEFR mock #1',
    minutes: 180,
    format: 'sequential',
    draft: true,
    sections: [
      L(8, () => single(3), 45),
      L(6, () => short()),
      L(4, () => single(6)),
      L(5, () => single(8)),
      L(6, () => single(3)),
      L(6, () => short()),
      R(times(6, () => short()), 60),
      R(times(8, () => single(10))),
      R(times(6, () => single(8))),
      R([...times(4, () => single(4)), ...times(5, () => tfng())]),
      R([...times(4, () => short()), ...times(2, () => single(4))]),
      {
        title: 'W',
        stage: 3,
        skill: 'writing',
        minutes: 60,
        questions: ['1.1', '1.2', '2'].map((task) => ({ type: 'writing', prompt: 'W', explanation: '', options: { task } }) as SeedQuestion),
      },
      {
        title: 'S',
        stage: 4,
        skill: 'speaking',
        minutes: 15,
        questions: [
          sp('1.1', 0, 30),
          sp('1.1', 0, 30),
          sp('1.1', 0, 30),
          sp('1.2', 0, 45, { images: ['m1', 'm2'] }),
          sp('1.2', 0, 30),
          sp('1.2', 0, 30),
          sp('2', 60, 120, { images: ['m3'] }),
          sp('3', 60, 120, { table: { for: ['a', 'b', 'c'], against: ['d', 'e', 'f'] } }),
        ],
      },
    ],
  };
}

function satMock(): SeedTest {
  const mod = (key: 'rw' | 'math', stage: number, n: number, minutes: number, variant?: 'easy' | 'hard', breakAfter?: number): SeedSection => ({
    title: `${key} ${stage}`,
    stage,
    variant,
    breakAfter,
    scoreKey: key,
    minutes,
    questions: times(n, (i) =>
      key === 'rw'
        ? single(4, { prompt: 'word '.repeat(40), domain: 'craft_structure', scored: i < n - 2 })
        : i % 4 === 3
          ? short({ domain: 'algebra', scored: i < n - 2 })
          : single(4, { domain: 'algebra', scored: i < n - 2 }),
    ),
  });
  return {
    exam: 'sat',
    subject: 'math',
    kind: 'mock',
    title: 'SAT mock #3',
    minutes: 134,
    format: 'sat_adaptive',
    sections: [mod('rw', 1, 27, 32), mod('rw', 2, 27, 32, 'easy', 10), mod('rw', 2, 27, 32, 'hard', 10), mod('math', 3, 22, 35), mod('math', 4, 22, 35, 'easy'), mod('math', 4, 22, 35, 'hard')],
  };
}

function milliyMath(): SeedTest {
  const qs: SeedQuestion[] = [
    ...times(32, () => single(4)),
    ...times(3, () => ({ type: 'matching', prompt: 'M', options: { left: ['1', '2'], right: ['A', 'B'] }, correct: { '1': 'A', '2': 'B' }, explanation: 'e' }) as SeedQuestion),
    ...times(10, () => [short({ sub: 'a' }), short({ sub: 'b' })]).flat(),
  ];
  return { exam: 'milliy', subject: 'matematika', kind: 'mock', title: 'Matematika: mock #3', minutes: 150, sections: [{ title: 'Test', questions: qs }] };
}

describe('CEFR blueprint', () => {
  it("to'g'ri mock — xatosiz", () => {
    expect(checkBlueprint(cefrMock())).toEqual({ blueprint: 'cefr', errors: [], warnings: [] });
    expect(checkSeedTest(cefrMock()).errors).toEqual([]);
  });
  it('Listening qism soni (8/6/4/5/6/6) va variantlar soni', () => {
    const t = cefrMock();
    t.sections[0].questions.pop();
    t.sections[2].questions[0] = single(5);
    const e = checkBlueprint(t).errors;
    expect(e).toContain('Listening 1-qism: 8 ta savol kerak, bor: 7');
    expect(e.some((x) => x.startsWith('Listening 3-qism 1-savol: single (6 variant)'))).toBe(true);
  });
  it("Reading 4-qism: 1–4 single (4 variant), 5–9 tfng; audio ikki marta; vaqtlar", () => {
    const t = cefrMock();
    t.sections[9].questions[6] = single(4);
    t.sections[1].audioPlays = 1;
    t.sections[6].minutes = 50;
    const e = checkBlueprint(t).errors;
    expect(e.some((x) => x.startsWith('Reading 4-qism 7-savol: tfng'))).toBe(true);
    expect(e).toContain('Listening 2-qism: audioPlays 2 (audio ikki marta)');
    expect(e).toContain('Reading: 60 daqiqa, bor: 50');
  });
  it('Speaking: 8 savol, taymerlar, rasmlar va FOR / AGAINST jadvali', () => {
    const t = cefrMock();
    const s = t.sections[12].questions;
    s[3] = { ...s[3], options: { part: '1.2', prepSec: 60, speakSec: 120 } };
    s[7] = { ...s[7], options: { part: '3', prepSec: 60, speakSec: 120 } };
    // qoralama mockda rasm yo'qligi — faqat ogohlantirish (rasmlarni admin keyin yuklaydi)
    expect(checkBlueprint({ ...t, draft: true }).warnings).toContain('Speaking 4-savol: 2 ta rasm (images) kerak');
    t.draft = false;
    const e = checkBlueprint(t).errors;
    expect(e).toContain('Speaking 4-savol: prepSec 0, speakSec 45 (bor: 60 / 120)');
    expect(e).toContain('Speaking 4-savol: 2 ta rasm (images) kerak');
    expect(e).toContain('Speaking 8-savol: FOR / AGAINST jadvali (3 + 3 band) kerak');
  });
  it("tartib L → R → W → S va Listening draft bo'lishi kerak", () => {
    const t = cefrMock();
    t.sections.reverse();
    expect(checkBlueprint(t).errors.some((x) => x.startsWith('Bosqichlar tartibi'))).toBe(true);
    const p = cefrMock();
    p.draft = false;
    expect(checkSeedTest(p).errors.some((x) => x.includes('draft: true'))).toBe(true);
  });
});

describe('SAT blueprint', () => {
  it("to'g'ri adaptiv mock — xatosiz", () => {
    expect(checkBlueprint(satMock()).errors).toEqual([]);
    expect(checkSeedTest(satMock()).errors).toEqual([]);
  });
  it("hard varianti yo'q, pretest soni noto'g'ri, tanaffus yo'q", () => {
    const t = satMock();
    t.sections.splice(2, 1);
    t.sections[0].questions[26].scored = true;
    t.sections[1].breakAfter = 0;
    const e = checkBlueprint(t).errors;
    expect(e).toContain("RW 2-modul (hard): bo'lim yo'q");
    expect(e).toContain('RW 1-modul: 2 ta sinov (scored: false) savoli kerak, bor: 1');
    expect(e).toContain("RW 2-modul (easy): breakAfter 10 bo'lsin (bor: 0)");
  });
  it("domain majburiy; variant faqat sat_adaptive da", () => {
    const t = satMock();
    delete t.sections[3].questions[0].domain;
    expect(checkBlueprint(t).errors.some((x) => x.startsWith('MATH 1-modul 1-savol: domain'))).toBe(true);
    t.format = 'sequential';
    expect(checkSeedTest(t).errors.some((x) => x.includes('variant faqat sat_adaptive'))).toBe(true);
  });
});

describe('Milliy blueprint', () => {
  it("Matematika: 45 topshiriq (1–32 Y-1, 33–35 Y-2, 36–45 a/b) — xatosiz", () => {
    expect(checkBlueprint(milliyMath())).toEqual({ blueprint: 'milliy/matematika', errors: [], warnings: [] });
  });
  it("raqam bo'yicha tur va topshiriqlar soni", () => {
    const t = milliyMath();
    t.sections[0].questions[33] = single(4);
    t.sections[0].questions.pop();
    const e = checkBlueprint(t).errors;
    expect(e).toContain("34-topshiriq: matching bo'lsin");
    expect(e).toContain("45-topshiriq: ikki short savol: sub 'a' va sub 'b'");
    t.minutes = 120;
    expect(checkBlueprint(t).errors).toContain("Vaqt 150 daqiqa bo'lsin (bor: 120)");
  });
  it("Kimyo: 43 topshiriq, ikki blok 100 + 80 daqiqa (sequential)", () => {
    const qs: SeedQuestion[] = [...times(32, () => single(4)), ...times(3, () => ({ type: 'matching', prompt: 'M', options: { left: ['1'], right: ['A'] }, correct: { '1': 'A' }, explanation: 'e' }) as SeedQuestion), ...times(5, () => short())];
    const w = times(3, () => ({ type: 'writing', prompt: 'W', explanation: '', options: { task: '2' } }) as SeedQuestion);
    const t: SeedTest = { exam: 'milliy', subject: 'kimyo', kind: 'mock', title: 'Kimyo mock', minutes: 180, format: 'sequential', sections: [{ title: '1', stage: 1, minutes: 100, questions: qs }, { title: '2', stage: 2, minutes: 80, questions: w }] };
    expect(checkBlueprint(t).errors).toEqual([]);
    t.sections[1].minutes = 60;
    expect(checkBlueprint(t).errors).toContain('2-blok: 80 daqiqa, bor: 60');
  });
  it("«(qisqa)» va mock bo'lmagan testlar tekshirilmaydi; Milliy ingliz tili — CEFR", () => {
    expect(checkBlueprint({ ...milliyMath(), title: 'Matematika: mock #1 (qisqa)', sections: [] }).blueprint).toBeNull();
    expect(checkBlueprint({ ...milliyMath(), kind: 'practice' }).errors).toEqual([]);
    expect(checkBlueprint({ ...milliyMath(), subject: 'ingliz-tili' }).errors[0]).toMatch(/CEFR Multilevel/);
  });
});
