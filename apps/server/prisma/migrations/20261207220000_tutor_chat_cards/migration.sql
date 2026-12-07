-- Ustoz Nur chati: savol va test kartalari
ALTER TABLE "tutor_messages" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'text',
ADD COLUMN "data" JSONB;
