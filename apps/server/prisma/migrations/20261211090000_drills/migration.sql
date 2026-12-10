-- Smart mashq: moslashuvchan qisqa sessiyalar va tajriba ballari (XP)
ALTER TABLE "users" ADD COLUMN "xp" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "drills" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "goal_id" TEXT NOT NULL,
    "exam_code" TEXT NOT NULL,
    "plan_item_id" TEXT,
    "topic_ids" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'active',
    "size" INTEGER NOT NULL,
    "level" DOUBLE PRECISION NOT NULL,
    "current_id" TEXT,
    "items" JSONB NOT NULL DEFAULT '[]',
    "meta" JSONB NOT NULL DEFAULT '{}',
    "result" JSONB,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "drills_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "drills_user_id_status_idx" ON "drills"("user_id", "status");

-- CreateIndex
CREATE INDEX "drills_goal_id_started_at_idx" ON "drills"("goal_id", "started_at");

-- AddForeignKey
ALTER TABLE "drills" ADD CONSTRAINT "drills_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drills" ADD CONSTRAINT "drills_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
