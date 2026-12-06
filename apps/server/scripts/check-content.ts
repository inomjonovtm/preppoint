/**
 * Kontent faylini bazasiz tekshirish (admin «nashr qilish» qoidalari + imtihon blueprinti):
 *   npx tsx scripts/check-content.ts prisma/content/satRw.ts     — bitta fayl (default export: SeedTest[])
 *   npx tsx scripts/check-content.ts                             — barcha seed testlari (allSeedTests)
 * Mocklar (kind = mock, nomida «(qisqa)» yo'q) prisma/content/blueprints.ts dagi jadvalga solishtiriladi:
 * bosqichlar, savollar soni, vaqtlar, adaptiv variantlar, Speaking taymerlari, Milliy topshiriq turlari.
 * Ogohlantirishlar chiqariladi, lekin xato hisoblanmaydi.
 */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { TEST_FORMATS, isSkill } from '@marra/shared';
import { questionProblem } from '../src/services/content';
import { CATALOG } from '../prisma/catalog';
import { checkBlueprint } from '../prisma/content/blueprints';
import type { SeedTest } from '../prisma/content/types';

/** Bitta testning umumiy (blueprintdan tashqari) tekshiruvi. */
export function checkSeedTest(t: SeedTest, titles: Set<string> = new Set()): { errors: string[]; warnings: string[]; questions: number } {
  const errs: string[] = [];
  const warns: string[] = [];
  let questions = 0;
  const sub = CATALOG.find((e) => e.code === t.exam)?.subjects.find((s) => s.slug === t.subject);
  const where = `«${t.title}»`;
  if (!sub) errs.push(`${where}: fan yo'q ${t.exam}/${t.subject}`);
  const examTopics = new Set(CATALOG.find((e) => e.code === t.exam)?.subjects.flatMap((s) => s.topics) ?? []);
  const key = `${t.exam}/${t.subject}/${t.title}`;
  if (titles.has(key)) errs.push(`${where}: nom takrorlangan`);
  titles.add(key);
  if (t.kind === 'practice' && !t.topic) errs.push(`${where}: mashq testida topic yo'q`);
  const format = t.format ?? 'standard';
  if (!(TEST_FORMATS as string[]).includes(format)) errs.push(`${where}: format noma'lum «${format}»`);
  let n = 0;
  for (const s of t.sections) {
    if (!s.questions.length) errs.push(`${where} / ${s.title}: savol yo'q`);
    if (s.variant && format !== 'sat_adaptive') errs.push(`${where} / ${s.title}: variant faqat sat_adaptive formatida`);
    if (s.variant && s.stage === undefined) errs.push(`${where} / ${s.title}: variantli bo'limga stage kerak`);
    if (s.skill && !isSkill(s.skill)) errs.push(`${where} / ${s.title}: skill noma'lum «${s.skill}»`);
    if (s.transcript && s.passage) errs.push(`${where} / ${s.title}: transcript va passage birga bo'lmaydi`);
    if ((s.skill === 'listening' || s.scoreKey === 'listening') && !t.draft) errs.push(`${where} / ${s.title}: Listening audiosi seed bilan kelmaydi — draft: true (admin TTS dan keyin nashr qilinadi)`);
    for (const q of s.questions) {
      n++;
      questions++;
      const p = questionProblem({ type: q.type, options: q.options ?? [], correct: q.correct ?? null });
      if (p) errs.push(`${where} ${n}-savol: ${p}`);
      if (!q.prompt.trim()) errs.push(`${where} ${n}-savol: matn bo'sh`);
      if (!q.explanation.trim() && q.type !== 'writing' && q.type !== 'speaking') errs.push(`${where} ${n}-savol: izoh yo'q`);
      const topic = q.topic ?? t.topic;
      // SAT daraja/mock testlarida RW bo'limi Math fanidagi testga qo'shilgan — mavzu imtihon bo'yicha qidiriladi
      if (topic && sub && !sub.topics.includes(topic) && !examTopics.has(topic)) errs.push(`${where} ${n}-savol: mavzu katalogda yo'q «${topic}»`);
      if (q.type === 'single' && Array.isArray(q.options) && new Set(q.options).size !== q.options.length) errs.push(`${where} ${n}-savol: variantlar takrorlangan`);
    }
  }
  const bp = checkBlueprint(t);
  errs.push(...bp.errors.map((e) => `${where} [${bp.blueprint}] ${e}`));
  warns.push(...bp.warnings.map((e) => `${where} [${bp.blueprint}] ${e}`));
  return { errors: errs, warnings: warns, questions };
}

async function main() {
  const file = process.argv[2];
  let tests: SeedTest[];
  if (file) {
    const mod = (await import(pathToFileURL(resolve(file)).href)) as { default?: SeedTest[] };
    tests = mod.default ?? [];
  } else tests = (await import('../prisma/content')).allSeedTests();
  const errs: string[] = [];
  const warns: string[] = [];
  let questions = 0;
  const titles = new Set<string>();
  for (const t of tests) {
    const r = checkSeedTest(t, titles);
    errs.push(...r.errors);
    warns.push(...r.warnings);
    questions += r.questions;
  }
  console.log(`${tests.length} test, ${questions} savol`);
  if (warns.length) console.log(`Ogohlantirishlar (${warns.length}):\n${warns.slice(0, 40).join('\n')}`);
  if (errs.length) {
    console.log(errs.slice(0, 80).join('\n'));
    console.log(`XATOLAR: ${errs.length}`);
    process.exit(1);
  }
  console.log('OK');
}

const isMain = process.argv[1]?.split('\\').join('/').endsWith('scripts/check-content.ts');
if (isMain)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
