/**
 * Daraja (diagnostika) testlari — bepul kirish nuqtasi. Hali daraja testi bo'lmagan fanlar uchun
 * shu fanning nashrga tayyor mashq banklaridan muvozanatli tanlov: har mavzudan, uch qiyinlik darajasidan
 * teng-teng (deterministik — har seed'da bir xil). Faqat avtomatik baholanadigan turlar; matnli (passage)
 * bo'limlar butunligicha olinadi (CEFR Reading).
 */
import type { SeedQuestion, SeedSection, SeedTest } from '../types';
import milliyPhysicsPractice1 from './milliyPhysicsPractice1';
import milliyPhysicsPractice2 from './milliyPhysicsPractice2';
import milliyChemPractice1 from './milliyChemPractice1';
import milliyChemPractice2 from './milliyChemPractice2';
import milliyBioPractice1 from './milliyBioPractice1';
import milliyBioPractice2 from './milliyBioPractice2';
import milliyGeoPractice from './milliyGeoPractice';
import milliyLawPractice1 from './milliyLawPractice1';
import milliyLawPractice2 from './milliyLawPractice2';
import milliyRusPractice from './milliyRusPractice';
import cefrPracticeReading from './cefrPracticeReading';

const AUTO = new Set(['single', 'multi', 'tfng', 'ynng', 'short']);

/** Mashq testlaridan: har mavzu × har qiyinlik — navbat bilan, jami `count` ta savol. */
function pickBalanced(tests: SeedTest[], count: number): SeedQuestion[] {
  const buckets = new Map<string, SeedQuestion[]>();
  for (const t of tests) {
    if (t.kind !== 'practice' || t.draft) continue;
    for (const s of t.sections) {
      if (s.passage) continue;
      for (const q of s.questions) {
        if (!AUTO.has(q.type)) continue;
        const topic = q.topic ?? t.topic ?? '';
        const key = `${topic}|${q.difficulty ?? 2}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key)!.push({ ...q, topic });
      }
    }
  }
  // kalitlar tartibi: mavzular bo'yicha, har birida oson → qiyin
  const keys = [...buckets.keys()].sort((a, b) => {
    const [ta, da] = a.split('|');
    const [tb, db] = b.split('|');
    return ta === tb ? Number(da) - Number(db) : ta.localeCompare(tb);
  });
  const out: SeedQuestion[] = [];
  for (let round = 0; out.length < count && round < 50; round++) {
    for (const k of keys) {
      const list = buckets.get(k)!;
      // har bucket'dan turli o'rindagi savol (birinchi savollar ko'pincha osonroq — o'rtasidan boshlanadi)
      const q = list[(round * 3 + 1) % list.length];
      if (q && !out.includes(q) && out.length < count) out.push(q);
    }
  }
  // oson → qiyin tartibda (daraja testi kabi)
  return out.sort((a, b) => (a.difficulty ?? 2) - (b.difficulty ?? 2));
}

function milliyDiagnostic(subject: string, title: string, tests: SeedTest[], count = 25, minutes = 40): SeedTest {
  const section: SeedSection = { title: 'Daraja testi', questions: pickBalanced(tests, count) };
  return { exam: 'milliy', subject, kind: 'diagnostic', title, minutes, sections: [section] };
}

/** CEFR: har darajadan (B1, B2, C1) bittadan Reading mashqi butunligicha — matn va savollari bilan. */
function cefrDiagnostic(): SeedTest {
  const reading = (cefrPracticeReading as SeedTest[]).filter((t) => !t.draft && t.kind === 'practice');
  const byLevel = [1, 2, 3].map((d) => reading.find((t) => t.sections.every((s) => s.questions.every((q) => (q.difficulty ?? 2) === d))));
  const sections: SeedSection[] = byLevel
    .filter((t): t is SeedTest => !!t)
    .flatMap((t) => t.sections.map((s) => ({ ...s, title: `Reading — ${['B1', 'B2', 'C1'][(s.questions[0]?.difficulty ?? 2) - 1]}` })));
  return { exam: 'cefr', subject: 'ingliz-tili', kind: 'diagnostic', title: 'CEFR: daraja testi', minutes: 40, sections };
}

const diagnostics: SeedTest[] = [
  milliyDiagnostic('fizika', 'Fizika: daraja testi', [...milliyPhysicsPractice1, ...milliyPhysicsPractice2]),
  milliyDiagnostic('kimyo', 'Kimyo: daraja testi', [...milliyChemPractice1, ...milliyChemPractice2]),
  milliyDiagnostic('biologiya', 'Biologiya: daraja testi', [...milliyBioPractice1, ...milliyBioPractice2]),
  milliyDiagnostic('geografiya', 'Geografiya: daraja testi', milliyGeoPractice),
  milliyDiagnostic('huquq', 'Huquq: daraja testi', [...milliyLawPractice1, ...milliyLawPractice2]),
  milliyDiagnostic('rus-tili', 'Rus tili: daraja testi', milliyRusPractice),
  cefrDiagnostic(),
];

export default diagnostics;
