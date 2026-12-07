-- AlterTable
ALTER TABLE "admin_users" ADD COLUMN     "telegram_id" BIGINT;

-- AlterTable
ALTER TABLE "goals" ADD COLUMN     "load_boost" DOUBLE PRECISION NOT NULL DEFAULT 1,
ADD COLUMN     "pro_since" TEXT;

-- AlterTable
ALTER TABLE "plan_items" ADD COLUMN     "reason" JSONB,
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'plan';

-- CreateTable
CREATE TABLE "goal_days" (
    "id" TEXT NOT NULL,
    "goal_id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "mastery" JSONB NOT NULL DEFAULT '{}',
    "predicted" DOUBLE PRECISION,
    "plan_done_pct" INTEGER NOT NULL,
    "minutes_done" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "missed_streak" INTEGER NOT NULL DEFAULT 0,
    "changes" JSONB NOT NULL DEFAULT '[]',
    "coach_text" TEXT,
    "coach_source" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_days_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "goal_days_goal_id_date_key" ON "goal_days"("goal_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_telegram_id_key" ON "admin_users"("telegram_id");

-- AddForeignKey
ALTER TABLE "goal_days" ADD CONSTRAINT "goal_days_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

