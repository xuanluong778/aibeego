-- Prompt 2: Unified Storage Service (Local / Backblaze B2 / Cloudflare R2)
-- Backward-compatible additive migration: preserves all existing plan_stored_files rows as 'local'
-- and adds media_assets metadata table for cloud quota accounting & Media Library queries.

ALTER TABLE "plan_stored_files"
  ADD COLUMN IF NOT EXISTS "storage_driver" VARCHAR(16) NOT NULL DEFAULT 'local';

CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" TEXT NOT NULL,
  "organization_id" TEXT NOT NULL,
  "storage_driver" VARCHAR(16) NOT NULL DEFAULT 'local',
  "visibility" VARCHAR(16) NOT NULL DEFAULT 'public',
  "bucket" VARCHAR(120),
  "object_key" VARCHAR(500) NOT NULL,
  "thumb_object_key" VARCHAR(500),
  "public_url" VARCHAR(1000),
  "thumb_public_url" VARCHAR(1000),
  "module" VARCHAR(40) NOT NULL,
  "purpose" VARCHAR(32) NOT NULL DEFAULT 'artwork',
  "entity_id" VARCHAR(64),
  "original_name" VARCHAR(500) NOT NULL,
  "mime_type" VARCHAR(120) NOT NULL,
  "size_bytes" BIGINT NOT NULL,
  "thumb_size_bytes" BIGINT NOT NULL DEFAULT 0,
  "width" INTEGER,
  "height" INTEGER,
  "sha256" VARCHAR(64) NOT NULL,
  "uploaded_by_id" VARCHAR(64),
  "deleted_at" TIMESTAMP(3),
  "purged_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'media_assets_organization_id_fkey'
  ) THEN
    ALTER TABLE "media_assets"
      ADD CONSTRAINT "media_assets_organization_id_fkey"
      FOREIGN KEY ("organization_id") REFERENCES "organizations"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "media_assets_storage_driver_object_key_key"
  ON "media_assets"("storage_driver", "object_key");

CREATE INDEX IF NOT EXISTS "media_assets_organization_id_module_deleted_at_created_at_idx"
  ON "media_assets"("organization_id", "module", "deleted_at", "created_at");

CREATE INDEX IF NOT EXISTS "media_assets_organization_id_entity_id_deleted_at_idx"
  ON "media_assets"("organization_id", "entity_id", "deleted_at");

CREATE INDEX IF NOT EXISTS "media_assets_organization_id_visibility_sha256_purpose_dele_idx"
  ON "media_assets"("organization_id", "visibility", "sha256", "purpose", "deleted_at");
