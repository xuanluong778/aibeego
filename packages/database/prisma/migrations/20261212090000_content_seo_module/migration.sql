-- Content AI + SEO Settings (idempotent: an toÃ n khi báº£ng Ä‘Ã£ tá»“n táº¡i tá»« láº§n dá»±ng schema trÆ°á»›c Ä‘Ã³)
-- Tables: content_ai_projects, content_ai_generation_jobs, content_ai_publish_schedules,
--         content_ai_auto_update_snapshots, seo_publishing_sites, seo_user_api_keys,
--         seo_ai_provider_prefs, seo_ai_knowledge_bases, seo_ai_knowledge_documents, seo_user_settings

-- CreateTable
CREATE TABLE IF NOT EXISTS "content_ai_projects" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" VARCHAR(500) NOT NULL DEFAULT '',
    "slug" VARCHAR(500),
    "primary_keyword" VARCHAR(500) NOT NULL,
    "primary_keyword_norm" VARCHAR(500) NOT NULL DEFAULT '',
    "secondary_keywords" TEXT,
    "meta_description" TEXT,
    "tags" TEXT,
    "target_website" VARCHAR(2000),
    "target_website_norm" VARCHAR(255) NOT NULL DEFAULT '',
    "brand_name" VARCHAR(255),
    "competitor_url" VARCHAR(2000),
    "outline_content" TEXT,
    "content" TEXT NOT NULL DEFAULT '',
    "target_word_count" INTEGER NOT NULL DEFAULT 1000,
    "actual_word_count" INTEGER NOT NULL DEFAULT 0,
    "word_count_mode" VARCHAR(32) NOT NULL DEFAULT '1000',
    "llm_provider" VARCHAR(64) NOT NULL DEFAULT 'auto',
    "wp_category_id" VARCHAR(128),
    "wp_category_name" VARCHAR(255),
    "featured_image_url" VARCHAR(2000),
    "status" VARCHAR(32) NOT NULL DEFAULT 'draft',
    "mode" VARCHAR(32) NOT NULL DEFAULT 'single',
    "batch_id" VARCHAR(64),
    "seo_score" INTEGER,
    "seo_analysis_json" JSONB,
    "payload_json" JSONB,
    "wp_post_id" INTEGER,
    "wp_post_url" VARCHAR(2000),
    "published_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_ai_projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "content_ai_generation_jobs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "project_id" TEXT,
    "job_type" VARCHAR(64) NOT NULL DEFAULT 'single_write',
    "state" VARCHAR(24) NOT NULL DEFAULT 'queued',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "message" VARCHAR(500) NOT NULL DEFAULT '',
    "request_payload" JSONB,
    "result_payload" JSONB,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "content_ai_generation_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "content_ai_publish_schedules" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "publishing_site_id" TEXT,
    "wp_category_id" VARCHAR(128),
    "post_status" VARCHAR(32) NOT NULL DEFAULT 'publish',
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'scheduled',
    "wp_post_id" INTEGER,
    "wp_post_url" VARCHAR(2000),
    "error_message" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_ai_publish_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "content_ai_auto_update_snapshots" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "publishing_site_id" TEXT,
    "post_url" VARCHAR(2000) NOT NULL,
    "wp_post_id" INTEGER,
    "title" VARCHAR(500) NOT NULL,
    "original_html" TEXT NOT NULL,
    "updated_html" TEXT,
    "seo_score_before" INTEGER,
    "seo_score_after" INTEGER,
    "status" VARCHAR(32) NOT NULL DEFAULT 'snapshot',
    "meta_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_ai_auto_update_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "seo_publishing_sites" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "platform" VARCHAR(32) NOT NULL DEFAULT 'wordpress',
    "site_url" VARCHAR(2000) NOT NULL,
    "site_url_norm" VARCHAR(255) NOT NULL,
    "username" VARCHAR(255),
    "credential_encrypted" TEXT NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'connected',
    "categories_json" JSONB,
    "last_tested_at" TIMESTAMP(3),
    "last_test_message" VARCHAR(1000),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seo_publishing_sites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "seo_user_api_keys" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "provider" VARCHAR(64) NOT NULL,
    "key_encrypted" TEXT NOT NULL,
    "key_masked" VARCHAR(64) NOT NULL,
    "daily_limit" INTEGER,
    "priority" INTEGER NOT NULL DEFAULT 10,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "status" VARCHAR(32) NOT NULL DEFAULT 'active',
    "last_verified_at" TIMESTAMP(3),
    "last_verify_message" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seo_user_api_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "seo_ai_provider_prefs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "pipeline_multi_model" BOOLEAN NOT NULL DEFAULT false,
    "default_provider" VARCHAR(64) NOT NULL DEFAULT 'auto',
    "prefs_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seo_ai_provider_prefs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "seo_ai_knowledge_bases" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "tone" VARCHAR(64) NOT NULL DEFAULT 'chuyen_nghiep',
    "brand_voice" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seo_ai_knowledge_bases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "seo_ai_knowledge_documents" (
    "id" TEXT NOT NULL,
    "kb_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "source_type" VARCHAR(32) NOT NULL DEFAULT 'text',
    "content_text" TEXT NOT NULL,
    "word_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seo_ai_knowledge_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "seo_user_settings" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "email_notify_enabled" BOOLEAN NOT NULL DEFAULT true,
    "email_notify_address" VARCHAR(255),
    "email_notify_delay_seconds" INTEGER NOT NULL DEFAULT 120,
    "system_settings_json" JSONB,
    "search_console_json" JSONB,
    "wp_plugin_config_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seo_user_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_projects_user_id_deleted_at_updated_at_idx" ON "content_ai_projects"("user_id", "deleted_at", "updated_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_projects_user_id_primary_keyword_norm_idx" ON "content_ai_projects"("user_id", "primary_keyword_norm");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_projects_user_id_target_website_norm_idx" ON "content_ai_projects"("user_id", "target_website_norm");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_projects_batch_id_idx" ON "content_ai_projects"("batch_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_generation_jobs_user_id_state_created_at_idx" ON "content_ai_generation_jobs"("user_id", "state", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_generation_jobs_project_id_idx" ON "content_ai_generation_jobs"("project_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_publish_schedules_user_id_status_scheduled_at_idx" ON "content_ai_publish_schedules"("user_id", "status", "scheduled_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "content_ai_auto_update_snapshots_user_id_created_at_idx" ON "content_ai_auto_update_snapshots"("user_id", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "seo_publishing_sites_user_id_site_url_norm_idx" ON "seo_publishing_sites"("user_id", "site_url_norm");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "seo_user_api_keys_user_id_provider_enabled_idx" ON "seo_user_api_keys"("user_id", "provider", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "seo_ai_provider_prefs_user_id_key" ON "seo_ai_provider_prefs"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "seo_ai_knowledge_bases_user_id_updated_at_idx" ON "seo_ai_knowledge_bases"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "seo_ai_knowledge_documents_kb_id_created_at_idx" ON "seo_ai_knowledge_documents"("kb_id", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "seo_ai_knowledge_documents_user_id_idx" ON "seo_ai_knowledge_documents"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "seo_user_settings_user_id_key" ON "seo_user_settings"("user_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_ai_projects_user_id_fkey') THEN
    ALTER TABLE "content_ai_projects" ADD CONSTRAINT "content_ai_projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_ai_generation_jobs_user_id_fkey') THEN
    ALTER TABLE "content_ai_generation_jobs" ADD CONSTRAINT "content_ai_generation_jobs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_ai_publish_schedules_user_id_fkey') THEN
    ALTER TABLE "content_ai_publish_schedules" ADD CONSTRAINT "content_ai_publish_schedules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_ai_publish_schedules_project_id_fkey') THEN
    ALTER TABLE "content_ai_publish_schedules" ADD CONSTRAINT "content_ai_publish_schedules_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "content_ai_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_ai_publish_schedules_publishing_site_id_fkey') THEN
    ALTER TABLE "content_ai_publish_schedules" ADD CONSTRAINT "content_ai_publish_schedules_publishing_site_id_fkey" FOREIGN KEY ("publishing_site_id") REFERENCES "seo_publishing_sites"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_ai_auto_update_snapshots_user_id_fkey') THEN
    ALTER TABLE "content_ai_auto_update_snapshots" ADD CONSTRAINT "content_ai_auto_update_snapshots_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_publishing_sites_user_id_fkey') THEN
    ALTER TABLE "seo_publishing_sites" ADD CONSTRAINT "seo_publishing_sites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_user_api_keys_user_id_fkey') THEN
    ALTER TABLE "seo_user_api_keys" ADD CONSTRAINT "seo_user_api_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_ai_provider_prefs_user_id_fkey') THEN
    ALTER TABLE "seo_ai_provider_prefs" ADD CONSTRAINT "seo_ai_provider_prefs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_ai_knowledge_bases_user_id_fkey') THEN
    ALTER TABLE "seo_ai_knowledge_bases" ADD CONSTRAINT "seo_ai_knowledge_bases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_ai_knowledge_documents_kb_id_fkey') THEN
    ALTER TABLE "seo_ai_knowledge_documents" ADD CONSTRAINT "seo_ai_knowledge_documents_kb_id_fkey" FOREIGN KEY ("kb_id") REFERENCES "seo_ai_knowledge_bases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_ai_knowledge_documents_user_id_fkey') THEN
    ALTER TABLE "seo_ai_knowledge_documents" ADD CONSTRAINT "seo_ai_knowledge_documents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_user_settings_user_id_fkey') THEN
    ALTER TABLE "seo_user_settings" ADD CONSTRAINT "seo_user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- Content AI Writing Skills (idempotent)
CREATE TABLE IF NOT EXISTS "content_ai_writing_skills" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "category" VARCHAR(64) NOT NULL DEFAULT 'seo',
    "description" TEXT NOT NULL DEFAULT '',
    "persona_role" TEXT NOT NULL DEFAULT '',
    "writing_tone" VARCHAR(160) NOT NULL DEFAULT '',
    "target_audience" TEXT NOT NULL DEFAULT '',
    "structure_rules" TEXT NOT NULL DEFAULT '',
    "style_guidelines" TEXT NOT NULL DEFAULT '',
    "do_rules" TEXT NOT NULL DEFAULT '',
    "dont_rules" TEXT NOT NULL DEFAULT '',
    "output_template" TEXT NOT NULL DEFAULT '',
    "example_snippet" TEXT NOT NULL DEFAULT '',
    "applies_to_brief" BOOLEAN NOT NULL DEFAULT true,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "usage_count" INTEGER NOT NULL DEFAULT 0,
    "last_used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_ai_writing_skills_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "content_ai_writing_skills_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "content_ai_writing_skills_user_id_slug_key"
  ON "content_ai_writing_skills"("user_id", "slug");
CREATE INDEX IF NOT EXISTS "content_ai_writing_skills_user_id_is_active_updated_at_idx"
  ON "content_ai_writing_skills"("user_id", "is_active", "updated_at");
CREATE INDEX IF NOT EXISTS "content_ai_writing_skills_user_id_is_default_idx"
  ON "content_ai_writing_skills"("user_id", "is_default");
