-- AlterTable
ALTER TABLE "admin_users" ADD COLUMN     "center_id" TEXT;

-- CreateTable
CREATE TABLE "learning_centers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "contract_no" TEXT NOT NULL DEFAULT '',
    "contract_until" TEXT,
    "pro_seats" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_centers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_members" (
    "id" TEXT NOT NULL,
    "center_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "full_name" TEXT NOT NULL DEFAULT '',
    "group_name" TEXT NOT NULL DEFAULT '',
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMP(3),
    "decided_by" TEXT,

    CONSTRAINT "center_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_pro_grants" (
    "id" TEXT NOT NULL,
    "center_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "days" INTEGER NOT NULL DEFAULT 30,
    "granted_by" TEXT NOT NULL,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "center_pro_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "center_members_user_id_key" ON "center_members"("user_id");

-- CreateIndex
CREATE INDEX "center_members_center_id_status_idx" ON "center_members"("center_id", "status");

-- CreateIndex
CREATE INDEX "center_pro_grants_center_id_ends_at_idx" ON "center_pro_grants"("center_id", "ends_at");

-- CreateIndex
CREATE INDEX "center_pro_grants_user_id_ends_at_idx" ON "center_pro_grants"("user_id", "ends_at");

-- AddForeignKey
ALTER TABLE "center_members" ADD CONSTRAINT "center_members_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "learning_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_members" ADD CONSTRAINT "center_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_pro_grants" ADD CONSTRAINT "center_pro_grants_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "learning_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

