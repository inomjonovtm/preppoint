/**
 * Lug'at to'plamlarini bazasiz tekshirish:
 *   npx tsx scripts/check-vocab.ts
 */
import { ALL_DECKS } from '../prisma/content/vocab';

const CYRILLIC = /[Ѐ-ӿ]/;
const CURLY = /[‘’ʻʼ`]/;
const FIELDS = ['word', 'pos', 'ipa', 'meaningUz', 'meaningEn', 'example'] as const;
const EXAMS = new Set(['sat', 'ielts', 'cefr']);

function main() {
  const errs: string[] = [];
  const warns: string[] = [];
  const slugs = new Set<string>();
  const seen = new Map<string, string>(); // exam/word -> deck slug
  const perExam = new Map<string, { decks: number; words: number }>();

  for (const d of ALL_DECKS) {
    const where = `[${d.slug}]`;
    if (!EXAMS.has(d.examCode)) errs.push(`${where}: noma'lum examCode «${d.examCode}»`);
    if (slugs.has(d.slug)) errs.push(`${where}: slug takrorlangan`);
    slugs.add(d.slug);
    if (!d.title.trim() || !d.level.trim()) errs.push(`${where}: title yoki level bo'sh`);
    if (CYRILLIC.test(d.title)) errs.push(`${where}: sarlavhada kirill harfi`);
    if (!d.words.length) errs.push(`${where}: so'z yo'q`);

    const inDeck = new Set<string>();
    d.words.forEach((w, i) => {
      const at = `${where} ${i + 1}. «${w.word}»`;
      for (const f of FIELDS) {
        if (typeof w[f] !== 'string' || !w[f].trim()) errs.push(`${at}: ${f} bo'sh`);
        else if (w[f] !== w[f].trim()) errs.push(`${at}: ${f} boshida/oxirida bo'sh joy`);
      }
      const key = w.word.toLowerCase();
      if (inDeck.has(key)) errs.push(`${at}: to'plam ichida takror`);
      inDeck.add(key);
      const prev = seen.get(`${d.examCode}/${key}`);
      if (prev && prev !== d.slug) errs.push(`${at}: ${d.examCode} ichida takror (${prev})`);
      seen.set(`${d.examCode}/${key}`, d.slug);

      if (!/^\/[^/\s][^/]*[^/\s]\/$/.test(w.ipa)) errs.push(`${at}: IPA /…/ ichida emas «${w.ipa}»`);
      if (/[A-Z]/.test(w.ipa)) errs.push(`${at}: IPA da katta harf «${w.ipa}»`);
      if (CYRILLIC.test(w.meaningUz)) errs.push(`${at}: meaningUz da kirill harfi`);
      if (CURLY.test(w.meaningUz)) errs.push(`${at}: meaningUz da egri apostrof (o' va g' uchun ' ishlating)`);
      if (w.meaningUz.split(/\s+/).length > 7) errs.push(`${at}: meaningUz juda uzun «${w.meaningUz}»`);
      const n = w.example.split(/\s+/).filter(Boolean).length;
      if (n < 6 || n > 25) errs.push(`${at}: misol ${n} so'z (6–25 bo'lishi kerak)`);
      else if (n < 8 || n > 18) warns.push(`${at}: misol ${n} so'z (tavsiya 8–18)`);
      if (!/[.!?]$/.test(w.example)) errs.push(`${at}: misol nuqta bilan tugamagan`);
      for (const f of FIELDS) if (/\p{Extended_Pictographic}/u.test(w[f])) errs.push(`${at}: ${f} da emoji`);
    });

    const ex = perExam.get(d.examCode) ?? { decks: 0, words: 0 };
    ex.decks++;
    ex.words += d.words.length;
    perExam.set(d.examCode, ex);
    console.log(`${d.examCode.padEnd(6)} ${d.slug.padEnd(28)} ${String(d.words.length).padStart(4)}  ${d.title}`);
  }

  let total = 0;
  for (const [exam, c] of perExam) {
    console.log(`${exam}: ${c.decks} to'plam, ${c.words} so'z`);
    total += c.words;
  }
  console.log(`Jami: ${ALL_DECKS.length} to'plam, ${total} so'z`);
  if (warns.length) {
    console.log(warns.slice(0, 80).join('\n'));
    console.log(`Ogohlantirishlar (xato emas): ${warns.length}`);
  }
  if (errs.length) {
    console.log(errs.slice(0, 120).join('\n'));
    console.log(`XATOLAR: ${errs.length}`);
    process.exit(1);
  }
  console.log('OK');
}

main();
