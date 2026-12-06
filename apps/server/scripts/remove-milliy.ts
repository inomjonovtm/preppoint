/**
 * Milliy sertifikatni mahsulotdan olib tashlash (2026-12-06, egasining qarori: faqat SAT, IELTS, CEFR).
 * Bir martalik, takror ishga tushirish xavfsiz. O'chiriladi:
 *   - `milliy` maqsadlari (reja elementlari bilan — cascade);
 *   - `milliy` imtihon sanalari;
 *   - `milliy` imtihoni → fanlar → mavzular, testlar, bo'limlar, savollar, urinishlar (hammasi cascade).
 *
 *   node dist/remove-milliy.js            — faqat hisobot (hech narsa o'chirilmaydi)
 *   node dist/remove-milliy.js --apply    — o'chirish
 */
import { PrismaClient } from '@prisma/client';

export type MilliyCounts = { goals: number; examDates: number; subjects: number; tests: number; attempts: number };

export async function countMilliy(db: PrismaClient): Promise<MilliyCounts> {
  const [goals, examDates, subjects, tests, attempts] = await Promise.all([
    db.goal.count({ where: { examCode: 'milliy' } }),
    db.examDate.count({ where: { examCode: 'milliy' } }),
    db.subject.count({ where: { examCode: 'milliy' } }),
    db.test.count({ where: { subject: { examCode: 'milliy' } } }),
    db.attempt.count({ where: { test: { subject: { examCode: 'milliy' } } } }),
  ]);
  return { goals, examDates, subjects, tests, attempts };
}

export async function removeMilliy(db: PrismaClient): Promise<MilliyCounts> {
  const before = await countMilliy(db);
  await db.$transaction(async (tx) => {
    await tx.goal.deleteMany({ where: { examCode: 'milliy' } });
    await tx.examDate.deleteMany({ where: { examCode: 'milliy' } });
    await tx.exam.deleteMany({ where: { code: 'milliy' } });
  }, { timeout: 120_000 });
  return before;
}

async function main() {
  const db = new PrismaClient();
  try {
    const apply = process.argv.includes('--apply');
    const counts = apply ? await removeMilliy(db) : await countMilliy(db);
    console.log(`${apply ? "O'chirildi" : 'Topildi (o\'chirish uchun --apply)'}: ${JSON.stringify(counts)}`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1] && /remove-milliy/.test(process.argv[1])) void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
