/**
 * Boshlang'ich ma'lumotlar: imtihonlar, fanlar, mavzular, birinchi owner admin.
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
 * Takror ishga tushirish xavfsiz: faqat yo'qlari qo'shiladi, admin tahrirlari saqlanadi.
 * Test kontenti (prisma/content): bo'sh bazaga yoki `--content` bayrog'i bilan.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { authenticator } from 'otplib';
import { CATALOG } from './catalog';
import { allSeedTests, seedContent } from './content';
import { seedVocab } from './content/vocab';
import { seedExamDates } from './content/examDates';

const prisma = new PrismaClient();

export async function seedCatalog(db: PrismaClient = prisma): Promise<{ subjects: number; topics: number }> {
  let subjects = 0;
  let topics = 0;
  for (const [ei, exam] of CATALOG.entries()) {
    await db.exam.upsert({ where: { code: exam.code }, create: { code: exam.code, title: exam.title, sort: ei }, update: {} });
    for (const [si, s] of exam.subjects.entries()) {
      let sub = await db.subject.findUnique({ where: { examCode_slug: { examCode: exam.code, slug: s.slug } } });
      if (!sub) {
        sub = await db.subject.create({ data: { examCode: exam.code, slug: s.slug, title: s.title, sort: si, hidden: s.hidden ?? false } });
        subjects++;
      }
      const have = new Set((await db.topic.findMany({ where: { subjectId: sub.id }, select: { title: true } })).map((t) => t.title));
      const missing = s.topics.map((title, sort) => ({ subjectId: sub!.id, title, sort })).filter((t) => !have.has(t.title));
      if (missing.length) {
        await db.topic.createMany({ data: missing });
        topics += missing.length;
      }
    }
  }
  return { subjects, topics };
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return void console.log("Admin yaratilmadi: ADMIN_EMAIL va ADMIN_PASSWORD o'rnating.");
  if (await prisma.adminUser.findUnique({ where: { email } })) return;
  // productionda namunaviy (hammaga ma'lum) parol bilan owner yaratilmaydi
  if (process.env.NODE_ENV === 'production' && (password.length < 12 || /change[-_ ]?me|password|example/i.test(password) || email.endsWith('@example.com'))) {
    console.error("ADMIN_EMAIL / ADMIN_PASSWORD namunaviy yoki juda zaif. .env da haqiqiy email va kamida 12 belgili parol o'rnating.");
    process.exit(1);
  }
  const totpSecret = process.env.ADMIN_TOTP_SECRET || authenticator.generateSecret();
  await prisma.adminUser.create({ data: { email, name: 'Owner', role: 'owner', passwordHash: await bcrypt.hash(password, 12), totpSecret } });
  console.log('Owner admin yaratildi:', email);
  if (['1', 'true', 'yes', 'on'].includes((process.env.ADMIN_2FA ?? '').toLowerCase())) {
    console.log("TOTP sirini authenticator ilovaga qo'shing (bir marta ko'rsatiladi):");
    console.log('secret:', totpSecret);
    console.log('otpauth:', authenticator.keyuri(email, 'Marra Admin', totpSecret));
  }
}

async function main() {
  const c = await seedCatalog();
  console.log(`Katalog: +${c.subjects} fan/bo'lim, +${c.topics} mavzu.`);
  // test kontenti: bo'sh bazaga yoki --content bilan (mavjud nomdagi testlar o'tkazib yuboriladi)
  if (process.argv.includes('--content') || (await prisma.test.count()) === 0) {
    const r = await seedContent(prisma, allSeedTests());
    console.log(`Testlar: +${r.created} (o'tkazib yuborildi: ${r.skipped}).`);
  }
  // lug'at: har safar — faqat yo'q to'plam/so'zlar qo'shiladi (admin tahrirlari saqlanadi)
  const v = await seedVocab(prisma);
  console.log(`Lug'at: +${v.decks} to'plam, +${v.words} so'z.`);
  // rasmiy imtihon sanalari: faqat yo'qlari qo'shiladi
  console.log(`Imtihon sanalari: +${await seedExamDates(prisma)}.`);
  await seedAdmin();
}

const isMain = process.argv[1]?.replace(/\\/g, '/').match(/(prisma\/seed\.ts|dist\/seed\.js)$/);
if (isMain) {
  main()
    .then(() => prisma.$disconnect())
    .catch(async (e) => {
      console.error(e);
      await prisma.$disconnect();
      process.exit(1);
    });
}
