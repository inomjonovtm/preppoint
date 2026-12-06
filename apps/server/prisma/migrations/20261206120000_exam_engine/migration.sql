-- AlterTable
ALTER TABLE "ai_reviews" ADD COLUMN     "rubric" TEXT,
ADD COLUMN     "scope" TEXT NOT NULL DEFAULT 'question';

-- AlterTable
ALTER TABLE "attempts" ADD COLUMN     "progress" JSONB;

-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "domain" TEXT,
ADD COLUMN     "scored" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "subjects" ADD COLUMN     "hidden" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "test_sections" ADD COLUMN     "audio_plays" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "break_after" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "skill" TEXT,
ADD COLUMN     "stage" INTEGER,
ADD COLUMN     "transcript_hidden" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "variant" TEXT;

-- AlterTable
ALTER TABLE "tests" ADD COLUMN     "format" TEXT NOT NULL DEFAULT 'standard',
ADD COLUMN     "meta" JSONB NOT NULL DEFAULT '{}';


-- ───────────── Ma'lumotlar ─────────────

-- Chet tili milliy sertifikati — CEFR Multilevel: Milliy «Ingliz tili» onboardingda ko'rsatilmaydi (mavjud maqsadlar qoladi)
UPDATE "subjects" SET "hidden" = true WHERE "exam_code" = 'milliy' AND "slug" = 'ingliz-tili';

-- Milliy shkalasi 0–75 (Rasch shkalasining amaliy yuqori chegarasi): undan katta maqsadlar 75 ga tushiriladi
UPDATE "goals" SET "target" = 75 WHERE "exam_code" = 'milliy' AND "target" > 75;

-- Eski boshlang'ich mocklar haqiqiy imtihon formatiga mos emas: «standard» qoladi, nomiga «(qisqa)» qo'shiladi.
-- Kontent bosqichida 1:1 mocklar alohida yoziladi. Seed (prisma/content) dagi nomlar ham shunday.
UPDATE "tests" SET "title" = "title" || ' (qisqa)'
WHERE "kind" = 'mock' AND "title" IN (
  'SAT mock #1', 'SAT mock #2',
  'IELTS mock #1', 'IELTS mock #2',
  'Matematika: mock #1', 'Matematika: mock #2',
  'Ona tili: mock #1', 'Ona tili: mock #2',
  'Tarix: mock #1', 'Tarix: mock #2',
  'Ingliz tili: mock #1', 'Ingliz tili: mock #2'
);

-- CEFR Multilevel: imtihon, fan va mavzular (seed ham qo'shadi; bu yerda — seed ishlamagan bazalar uchun)
INSERT INTO "exams" ("code", "title", "sort") VALUES ('cefr', 'CEFR Multilevel', 3) ON CONFLICT ("code") DO NOTHING;
DO $$
DECLARE sid TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "subjects" WHERE "exam_code" = 'cefr' AND "slug" = 'ingliz-tili') THEN
    sid := 'cefr' || replace(gen_random_uuid()::text, '-', '');
    INSERT INTO "subjects" ("id", "exam_code", "slug", "title", "sort") VALUES (sid, 'cefr', 'ingliz-tili', 'Ingliz tili', 0);
    INSERT INTO "topics" ("id", "subject_id", "title", "sort") VALUES
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Listening 1-qism: qisqa dialoglar (3 variant)', 0),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Listening 2-qism: monolog, gap to''ldirish', 1),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Listening 3-qism: qisqa monologlarni moslash', 2),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Listening 4-qism: xarita / reja, moslash', 3),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Listening 5-qism: dialoglar, variantli savollar', 4),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Listening 6-qism: ma''ruza, gap to''ldirish', 5),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Reading 1-qism: gap to''ldirish (bitta so''z)', 6),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Reading 2-qism: e''lonlarni moslash', 7),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Reading 3-qism: sarlavhalarni moslash', 8),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Reading 4-qism: variantli savollar va True / False / Not Given', 9),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Reading 5-qism: gap to''ldirish va variantli savollar', 10),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Writing Task 1.1: norasmiy xat', 11),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Writing Task 1.2: rasmiy xat', 12),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Writing Task 2: onlayn post (fikr bildirish)', 13),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Speaking 1.1: shaxsiy savollar', 14),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Speaking 1.2: ikki rasmni taqqoslash', 15),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Speaking 2: rasm va uchta savol', 16),
      ('cefrt' || replace(gen_random_uuid()::text, '-', ''), sid, 'Speaking 3: FOR / AGAINST munozara', 17);
  END IF;
END $$;
