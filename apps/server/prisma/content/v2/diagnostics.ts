/** Daraja (diagnostika) testlari — bepul kirish nuqtasi: CEFR (har darajadan bitta Reading mashqi). */
import type { SeedSection, SeedTest } from '../types';
import cefrPracticeReading from './cefrPracticeReading';

/** CEFR: har darajadan (B1, B2, C1) bittadan Reading mashqi butunligicha — matn va savollari bilan. */
function cefrDiagnostic(): SeedTest {
  const reading = (cefrPracticeReading as SeedTest[]).filter((t) => !t.draft && t.kind === 'practice');
  const byLevel = [1, 2, 3].map((d) => reading.find((t) => t.sections.every((s) => s.questions.every((q) => (q.difficulty ?? 2) === d))));
  const sections: SeedSection[] = byLevel
    .filter((t): t is SeedTest => !!t)
    .flatMap((t) => t.sections.map((s) => ({ ...s, title: `Reading — ${['B1', 'B2', 'C1'][(s.questions[0]?.difficulty ?? 2) - 1]}` })));
  return { exam: 'cefr', subject: 'ingliz-tili', kind: 'diagnostic', title: 'CEFR: daraja testi', minutes: 40, sections };
}

const diagnostics: SeedTest[] = [cefrDiagnostic()];

export default diagnostics;
