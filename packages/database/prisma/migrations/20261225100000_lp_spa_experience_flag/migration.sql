-- AlterTable
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "lp_spa_experience_enabled" BOOLEAN NOT NULL DEFAULT false;
