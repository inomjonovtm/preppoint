/**
 * SAT mock #3 va #4 — Math qismi (Digital SAT, `format: 'sat_adaptive'`), docs/EXAM_FORMATS.md §1.
 *
 * Tuzilma (har mock, 66 savol):
 *  - stage 3 — Math 1-modul: 22 savol, 35 daqiqa (variantsiz);
 *  - stage 4 — Math 2-modul: `variant: 'easy'` (22 savol, 35 daq.) va `variant: 'hard'` (22 savol, 35 daq.).
 *  Har modulda 2 ta pretest (`scored: false`), ~25% SPR (short), domenlar: algebra 8, advanced_math 8,
 *  problem_solving 3, geometry_trig 3 (≈ 35/35/15/15%). Modul ichida savollar osondan qiyinga (SAT kabi).
 *  Qiyinlik (1/2/3): 1-modul 7/8/7, oson 2-modul 10/9/3, qiyin 2-modul 3/8/11.
 *
 * Birlashtirish: Reading & Writing modullari v2/satMockRw.ts da xuddi shu nomlar bilan (stage 1 — RW 1-modul,
 * stage 2 — RW 2-modul easy/hard, breakAfter 10). content/index.ts → mergeSat ularni nom bo'yicha bitta testga
 * qo'shadi: RW bo'limlari oldinda, Math keyin; vaqt 64 + 70 = 134 daqiqa. `meta`, `pro`, `format` birinchi
 * qo'shilgan testdan olinadi — shuning uchun bu yerda ham RW bilan bir xil: format sat_adaptive,
 * meta.routing { math: 15, rw: 18 } (EXAM_FORMATS «app choice»). Ball jadvali berilmagan: natija marshrutga bog'liq
 * satPathTable (packages/shared/src/exam.ts) bilan hisoblanadi.
 */
import type { SeedQuestion, SeedSection, SeedTest } from '../types';
import { BANK_A } from './satMathBankA';
import { BANK_B } from './satMathBankB';
import { BANK_C } from './satMathBankC';
import { T1, T2, T3, T4, T5, assemble, draw, newCount, rng, type Diff, type Mode, type Pending, type Tpl, type Topic } from './satMathKit';

const BANK: Tpl[] = [...BANK_A, ...BANK_B, ...BANK_C];

/** 22 o'rinli domen naqshi: T1 4, T2 4, T3 8, T4 3, T5 3. */
const PATTERN: Topic[] = [T1, T3, T2, T4, T3, T1, T5, T3, T2, T3, T1, T4, T3, T2, T5, T3, T1, T3, T2, T4, T5, T3];
const DIFFS: Record<'m1' | 'easy' | 'hard', [number, number, number]> = { m1: [7, 8, 7], easy: [10, 9, 3], hard: [3, 8, 11] };
/** SPR o'rinlari (0 dan) va pretest o'rinlari. */
const SPR_AT: Record<'m1' | 'easy' | 'hard', number[]> = { m1: [3, 7, 11, 14, 18, 21], easy: [4, 9, 13, 17, 20], hard: [2, 8, 12, 16, 20] };
const PRETEST_AT = [6, 15];

function moduleQuestions(r: () => number, kind: 'm1' | 'easy' | 'hard', shift: number, used: Map<string, number>, letters: ReturnType<typeof newCount>): SeedQuestion[] {
  const [d1, d2, d3] = DIFFS[kind];
  const diffs: Diff[] = [...Array(d1).fill(1), ...Array(d2).fill(2), ...Array(d3).fill(3)];
  const topics = PATTERN.map((_, i) => PATTERN[(i + shift) % PATTERN.length]);
  const ps: Pending[] = diffs.map((diff, i) => {
    const topic = topics[i];
    const mode: Mode = SPR_AT[kind].includes(i) ? 'spr' : 'mc';
    let pool = BANK.filter((t) => t.topic === topic && t.diff === diff && t.modes.includes(mode));
    if (!pool.length) pool = BANK.filter((t) => t.topic === topic && t.diff === diff);
    // shu mockda eng kam ishlatilgan shablon; teng bo'lsa — tasodifiy
    const min = Math.min(...pool.map((t) => used.get(t.id) ?? 0));
    const cands = pool.filter((t) => (used.get(t.id) ?? 0) === min);
    const t = cands[Math.floor(r() * cands.length)];
    used.set(t.id, (used.get(t.id) ?? 0) + 1);
    return draw(t, r, t.modes.includes(mode) ? mode : t.modes[0], !PRETEST_AT.includes(i));
  });
  return assemble(ps, letters);
}

function mock(n: 3 | 4, seed: number, letters: ReturnType<typeof newCount>): SeedTest {
  const r = rng(seed);
  const used = new Map<string, number>();
  const sec = (title: string, questions: SeedQuestion[], extra: Partial<SeedSection>): SeedSection => ({ title, minutes: 35, scoreKey: 'math', questions, ...extra });
  return {
    exam: 'sat',
    subject: 'math',
    kind: 'mock',
    title: `SAT mock #${n}`,
    minutes: 70,
    format: 'sat_adaptive',
    meta: { routing: { math: 15, rw: 18 } },
    sections: [
      sec('Math: 1-modul', moduleQuestions(r, 'm1', n * 5, used, letters), { stage: 3 }),
      sec('Math: 2-modul (oson)', moduleQuestions(r, 'easy', n * 5 + 7, used, letters), { stage: 4, variant: 'easy' }),
      sec('Math: 2-modul (qiyin)', moduleQuestions(r, 'hard', n * 5 + 13, used, letters), { stage: 4, variant: 'hard' }),
    ],
  };
}

const letters = newCount();
const tests: SeedTest[] = [mock(3, 20261207, letters), mock(4, 20261208, letters)];
export default tests;
