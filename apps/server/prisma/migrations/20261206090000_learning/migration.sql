-- AlterTable
ALTER TABLE "users" ADD COLUMN     "ref_code" TEXT,
ADD COLUMN     "referral_rewarded_at" TIMESTAMP(3),
ADD COLUMN     "referred_by_id" TEXT;

-- CreateTable
CREATE TABLE "review_cards" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "exam_code" TEXT NOT NULL,
    "box" INTEGER NOT NULL DEFAULT 0,
    "due_on" TEXT NOT NULL,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "reviews" INTEGER NOT NULL DEFAULT 0,
    "last_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_reports" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),
    "resolved_by" TEXT,

    CONSTRAINT "question_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tutor_cache" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "answer_key" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tutor_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocab_decks" (
    "id" TEXT NOT NULL,
    "exam_code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT '',
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "vocab_decks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocab_words" (
    "id" TEXT NOT NULL,
    "deck_id" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "pos" TEXT NOT NULL DEFAULT '',
    "ipa" TEXT NOT NULL DEFAULT '',
    "meaning_uz" TEXT NOT NULL,
    "meaning_en" TEXT NOT NULL DEFAULT '',
    "example" TEXT NOT NULL DEFAULT '',
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "vocab_words_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocab_progress" (
    "user_id" TEXT NOT NULL,
    "word_id" TEXT NOT NULL,
    "box" INTEGER NOT NULL DEFAULT 0,
    "due_on" TEXT NOT NULL,
    "seen" INTEGER NOT NULL DEFAULT 0,
    "knew" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vocab_progress_pkey" PRIMARY KEY ("user_id","word_id")
);

-- CreateTable
CREATE TABLE "daily_posts" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "chat_id" TEXT NOT NULL,
    "message_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "review_cards_user_id_due_on_idx" ON "review_cards"("user_id", "due_on");

-- CreateIndex
CREATE UNIQUE INDEX "review_cards_user_id_question_id_key" ON "review_cards"("user_id", "question_id");

-- CreateIndex
CREATE INDEX "question_reports_status_created_at_idx" ON "question_reports"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "question_reports_question_id_user_id_key" ON "question_reports"("question_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "tutor_cache_question_id_answer_key_key" ON "tutor_cache"("question_id", "answer_key");

-- CreateIndex
CREATE UNIQUE INDEX "vocab_decks_slug_key" ON "vocab_decks"("slug");

-- CreateIndex
CREATE INDEX "vocab_words_deck_id_sort_idx" ON "vocab_words"("deck_id", "sort");

-- CreateIndex
CREATE UNIQUE INDEX "vocab_words_deck_id_word_key" ON "vocab_words"("deck_id", "word");

-- CreateIndex
CREATE INDEX "vocab_progress_user_id_due_on_idx" ON "vocab_progress"("user_id", "due_on");

-- CreateIndex
CREATE UNIQUE INDEX "daily_posts_date_key" ON "daily_posts"("date");

-- CreateIndex
CREATE UNIQUE INDEX "users_ref_code_key" ON "users"("ref_code");

-- AddForeignKey
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocab_words" ADD CONSTRAINT "vocab_words_deck_id_fkey" FOREIGN KEY ("deck_id") REFERENCES "vocab_decks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocab_progress" ADD CONSTRAINT "vocab_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocab_progress" ADD CONSTRAINT "vocab_progress_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "vocab_words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

