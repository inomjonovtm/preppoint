-- Imtihon bo'yicha Pro (ExamPass) va xarid qaysi imtihonga ekanligi

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "exam" TEXT;

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "exam" TEXT;

-- CreateTable
CREATE TABLE "exam_passes" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "exam_code" TEXT NOT NULL,
    "until" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exam_passes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exam_passes_until_idx" ON "exam_passes"("until");

-- CreateIndex
CREATE UNIQUE INDEX "exam_passes_user_id_exam_code_key" ON "exam_passes"("user_id", "exam_code");

-- AddForeignKey
ALTER TABLE "exam_passes" ADD CONSTRAINT "exam_passes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
