/**
 * Kontent faylini bazasiz tekshirish (admin «nashr qilish» qoidalari bilan bir xil):
 *   npx tsx scripts/check-content.ts prisma/content/satRw.ts
 */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { questionProblem } from '../src/services/content';
import { CATALOG } from '../prisma/catalog';
import type { SeedTest } from '../prisma/content/types';

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('fayl yo\'lini bering');
  const mod = (await import(pathToFileURL(resolve(file)).href)) as { default?: SeedTest[] };
  const tests = mod.default ?? [];
  const errs: string[] = [];
  let questions = 0;
  const titles = new Set<string>();
  for (const t of tests) {
    const sub = CATALOG.find((e) => e.code === t.exam)?.subjects.find((s) => s.slug === t.subject);
    const where = `«${t.title}»`;
    if (!sub) errs.push(`${where}: fan yo'q ${t.exam}/${t.subject}`);
    const key = `${t.exam}/${t.subject}/${t.title}`;
    if (titles.has(key)) errs.push(`${where}: nom takrorlangan`);
    titles.add(key);
    if (t.kind === 'practice' && !t.topic) errs.push(`${where}: mashq testida topic yo'q`);
    let n = 0;
    for (const s of t.sections) {
      if (!s.questions.length) errs.push(`${where} / ${s.title}: savol yo'q`);
      for (const q of s.questions) {
        n++;
        questions++;
        const p = questionProblem({ type: q.type, options: q.options ?? [], correct: q.correct ?? null });
        if (p) errs.push(`${where} ${n}-savol: ${p}`);
        if (!q.prompt.trim()) errs.push(`${where} ${n}-savol: matn bo'sh`);
        if (!q.explanation.trim() && q.type !== 'writing' && q.type !== 'speaking') errs.push(`${where} ${n}-savol: izoh yo'q`);
        const topic = q.topic ?? t.topic;
        if (topic && sub && !sub.topics.includes(topic)) errs.push(`${where} ${n}-savol: mavzu katalogda yo'q «${topic}»`);
        if (q.type === 'single' && Array.isArray(q.options) && new Set(q.options).size !== q.options.length) errs.push(`${where} ${n}-savol: variantlar takrorlangan`);
      }
    }
  }
  console.log(`${tests.length} test, ${questions} savol`);
  if (errs.length) {
    console.log(errs.slice(0, 80).join('\n'));
    console.log(`XATOLAR: ${errs.length}`);
    process.exit(1);
  }
  console.log('OK');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
