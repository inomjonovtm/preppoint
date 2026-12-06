/**
 * Rasmiy imtihon sanalari (onboarding taqvimi "imtihon sanangiz" va reja uchun).
 * Yig'ilgan sana: 2026-12-06. Faqat bugundan keyingi, rasman e'lon qilingan sanalar.
 * `source` bazaga yozilmaydi — faqat audit uchun shu faylda turadi.
 *
 * E'lon qilinmaganlar (ataylab kiritilmagan):
 *  - Milliy sertifikat: dekabr 2026 ona tili va adabiyot, tarix, geografiya sanalari
 *    (Agentlik: ro'yxat tugagach, imtihondan 7 kun oldin e'lon qilinadi); 2027-yil grafigi.
 *  - CEFR Multilevel: 2027-yil sanalari.
 *  - IELTS: IDP 2027-03-28 dan, BC 2027-05-31 dan keyingi sessiyalar; Toshkentda qog'oz IELTS yo'q.
 *  - SAT: 2027 kuzgi sanalar uchun ro'yxat muddatlari.
 */
import type { PrismaClient } from '@prisma/client';

export interface SeedExamDate {
  examCode: 'sat' | 'ielts' | 'milliy' | 'cefr';
  subjectSlug: string | null;
  date: string;
  note: string;
  source: string;
}

const SAT_SRC = 'https://satsuite.collegeboard.org/sat/dates-deadlines';
const BC_AC_SRC = 'https://ieltsregistration.britishcouncil.org/orsnbc?examType=ac&country=uz';
const BC_GT_SRC = 'https://ieltsregistration.britishcouncil.org/orsnbc?examType=gt&country=uz';
const IDP_SRC = 'https://ielts.idp.com/uzbekistan/test-dates/tashkent';

const IELTS_CD = 'Kompyuter IELTS: deyarli har kuni (BC/IDP)';

export const EXAM_DATES: SeedExamDate[] = [
  // ───────── SAT (xalqaro sanalar; College Board: AQSh va xalqaro uchun bir xil) ─────────
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-03-06',
    note: "Ro'yxatdan o'tish: 2027-02-19 gacha. Kechikib ro'yxat va o'zgartirish: 2027-02-23 gacha (qo'shimcha to'lov)",
    source: SAT_SRC,
  },
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-05-01',
    note: "Ro'yxatdan o'tish: 2027-04-16 gacha. Kechikib ro'yxat va o'zgartirish: 2027-04-20 gacha (qo'shimcha to'lov)",
    source: SAT_SRC,
  },
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-06-05',
    note: "Ro'yxatdan o'tish: 2027-05-21 gacha. Kechikib ro'yxat va o'zgartirish: 2027-05-25 gacha (qo'shimcha to'lov)",
    source: SAT_SRC,
  },
  // College Board "Anticipated SAT Weekend 2027-28 Test Dates" — taxminiy, ro'yxat muddatlari hali yo'q
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-08-28',
    note: "Taxminiy sana (College Board). Ro'yxatdan o'tish muddati hali e'lon qilinmagan",
    source: SAT_SRC,
  },
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-09-18',
    note: "Taxminiy sana (College Board). Ro'yxatdan o'tish muddati hali e'lon qilinmagan",
    source: SAT_SRC,
  },
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-10-09',
    note: "Taxminiy sana (College Board). Ro'yxatdan o'tish muddati hali e'lon qilinmagan",
    source: SAT_SRC,
  },
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-11-06',
    note: "Taxminiy sana (College Board). Ro'yxatdan o'tish muddati hali e'lon qilinmagan",
    source: SAT_SRC,
  },
  {
    examCode: 'sat',
    subjectSlug: null,
    date: '2027-12-04',
    note: "Taxminiy sana (College Board). Ro'yxatdan o'tish muddati hali e'lon qilinmagan",
    source: SAT_SRC,
  },

  // ───────── IELTS, Toshkent (faqat kompyuterda; har oyning birinchi test kuni) ─────────
  // Ikkala bron tizimida ham Toshkent uchun faqat "IELTS on computer" bor (qog'oz sessiya yo'q).
  {
    examCode: 'ielts',
    subjectSlug: null,
    date: '2026-12-09',
    note: `${IELTS_CD}. Toshkent: 9-dekabrdan IDP (faqat Academic), 10-dekabrdan BC (Academic va General Training)`,
    source: IDP_SRC,
  },
  {
    examCode: 'ielts',
    subjectSlug: null,
    date: '2027-01-04',
    note: `${IELTS_CD}. Toshkent: BC (Academic va General Training), IDP 5-yanvardan (Academic)`,
    source: BC_AC_SRC,
  },
  {
    examCode: 'ielts',
    subjectSlug: null,
    date: '2027-02-01',
    note: `${IELTS_CD}. Toshkent: BC (Academic va General Training), IDP 4-fevraldan (Academic)`,
    source: BC_AC_SRC,
  },
  {
    examCode: 'ielts',
    subjectSlug: null,
    date: '2027-03-01',
    note: `${IELTS_CD}. Toshkent: BC (Academic va General Training), IDP (Academic)`,
    source: BC_AC_SRC,
  },
  {
    examCode: 'ielts',
    subjectSlug: null,
    date: '2027-04-01',
    note: `${IELTS_CD}. Toshkent: BC (Academic va General Training); IDP sanalari hali e'lon qilinmagan`,
    source: BC_GT_SRC,
  },
  {
    examCode: 'ielts',
    subjectSlug: null,
    date: '2027-05-01',
    note: `${IELTS_CD}. Toshkent: BC (Academic va General Training); IDP sanalari hali e'lon qilinmagan`,
    source: BC_GT_SRC,
  },

  // ───────── Milliy sertifikat (Bilim va malakalarni baholash agentligi, rasmiy Telegram kanali) ─────────
  // Agentlik: aniq kun ro'yxat tugagach belgilanadi, 12–30-dekabr oralig'ida; sana — oraliq boshi.
  {
    examCode: 'milliy',
    subjectSlug: 'huquq',
    date: '2026-12-12',
    note: "Huquqshunoslik (qog'ozda): 12–30-dekabr oralig'ida, aniq kun keyin e'lon qilinadi. Ro'yxat 26-noyabrda yopilgan",
    source: 'https://t.me/BaholashUz/12284',
  },

  // ───────── CEFR Multilevel (Agentlik har oy sessiya o'tkazadi; 2027 sanalari hali yo'q) ─────────
  {
    examCode: 'cefr',
    subjectSlug: null,
    date: '2026-12-12',
    note: "Multilevel (CEFR): 12–14-dekabr. Ro'yxat my.gov.uz orqali 27-noyabrda yopilgan",
    source: 'https://t.me/BaholashUz/12264',
  },
];

/** Yo'q sanalarni qo'shadi (examCode + subjectSlug + date bo'yicha), hech narsani o'chirmaydi. */
export async function seedExamDates(db: PrismaClient): Promise<number> {
  let inserted = 0;
  for (const d of EXAM_DATES) {
    const exists = await db.examDate.findFirst({
      where: { examCode: d.examCode, subjectSlug: d.subjectSlug, date: d.date },
      select: { id: true },
    });
    if (exists) continue;
    await db.examDate.create({ data: { examCode: d.examCode, subjectSlug: d.subjectSlug, date: d.date, note: d.note } });
    inserted++;
  }
  return inserted;
}
