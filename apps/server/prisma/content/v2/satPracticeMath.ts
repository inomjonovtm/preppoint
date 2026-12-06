/**
 * SAT Math — mavzu mashqlari (v2): 5 mavzu × 3 qiyinlik × 2 test × 10 savol = 300 savol.
 * Nomlar: «Mashq: <mavzu> · Oson 1» … «Mashq: <mavzu> · Qiyin 2»; har test 15 daqiqa, `topic` test darajasida.
 * Savollar satMathBank{A,B,C}.ts shablonlaridan urug'li tasodif bilan yasaladi (har safar bir xil chiqadi);
 * har testda ~30% SPR (short), qolgani 4 variantli single. Javoblar: scripts/check-sat-math.ts.
 */
import type { SeedTest } from '../types';
import { BANK_A } from './satMathBankA';
import { BANK_B } from './satMathBankB';
import { BANK_C } from './satMathBankC';
import { TOPICS, assemble, draw, newCount, rng, shuffle, type Diff, type Mode, type Pending, type Tpl } from './satMathKit';

const BANK: Tpl[] = [...BANK_A, ...BANK_B, ...BANK_C];
const DIFF_NAME: Record<Diff, string> = { 1: 'Oson', 2: "O'rta", 3: 'Qiyin' };
/** Har testdagi SPR soni (10 tadan). */
const SPR_PER_TEST = 3;

function build(): SeedTest[] {
  const r = rng(20261206);
  const letters = newCount();
  const tests: SeedTest[] = [];
  for (const topic of TOPICS) {
    for (const diff of [1, 2, 3] as Diff[]) {
      const pool = shuffle(r, BANK.filter((t) => t.topic === topic && t.diff === diff));
      if (pool.length < 10) throw new Error(`${topic} / ${diff}: shablon yetarli emas (${pool.length})`);
      const sprUsed = new Set<string>();
      for (const k of [1, 2]) {
        // 1-test — boshidagi 10 ta, 2-test — oxiridagi 10 ta shablon (11+ bo'lsa, tarkib farq qiladi)
        const chosen = k === 1 ? pool.slice(0, 10) : pool.slice(pool.length - 10);
        const forced = chosen.filter((t) => !t.modes.includes('mc')).map((t) => t.id);
        const flexible = chosen.filter((t) => t.modes.includes('spr') && t.modes.includes('mc'));
        // SPR: avval faqat-SPR shablonlar, keyin oldingi testda SPR bo'lmaganlar (afzal turi spr bo'lganlari oldinda)
        const rank = (t: Tpl) => (sprUsed.has(t.id) ? 2 : 0) + (t.modes[0] === 'spr' ? 0 : 1);
        const sprIds = new Set([...forced, ...[...flexible].sort((a, b) => rank(a) - rank(b)).map((t) => t.id)].slice(0, Math.max(SPR_PER_TEST, forced.length)));
        sprIds.forEach((id) => sprUsed.add(id));
        const ps: Pending[] = shuffle(r, chosen).map((t) => draw(t, r, (sprIds.has(t.id) ? 'spr' : 'mc') as Mode));
        tests.push({
          exam: 'sat',
          subject: 'math',
          kind: 'practice',
          title: `Mashq: ${topic} · ${DIFF_NAME[diff]} ${k}`,
          minutes: 15,
          topic,
          sections: [{ title: 'Math', scoreKey: 'math', questions: assemble(ps, letters) }],
        });
      }
    }
  }
  return tests;
}

const tests: SeedTest[] = build();
export default tests;
