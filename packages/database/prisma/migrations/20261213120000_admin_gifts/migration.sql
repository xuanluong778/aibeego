CREATE TABLE "organization_gift_grants" (
 "id" TEXT PRIMARY KEY, "organization_id" TEXT NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
 "actor_user_id" TEXT NOT NULL, "catalog_version" INTEGER NOT NULL, "draft" JSONB NOT NULL, "items" JSONB NOT NULL,
 "reason" TEXT NOT NULL, "note" TEXT, "idempotency_key" TEXT NOT NULL, "request_hash" TEXT NOT NULL,
 "preview_id" TEXT NOT NULL, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "revoked_at" TIMESTAMPTZ(3), "revoked_by_user_id" TEXT, "revoke_reason" TEXT,
 CONSTRAINT "gift_grants_idempotency_key" UNIQUE ("organization_id","actor_user_id","idempotency_key"), CONSTRAINT "gift_grants_id_org_key" UNIQUE("id","organization_id")
);
CREATE INDEX "organization_gift_grants_org_created_idx" ON "organization_gift_grants"("organization_id","created_at");
CREATE TABLE "organization_gift_previews" (
 "id" TEXT PRIMARY KEY, "organization_id" TEXT NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
 "actor_user_id" TEXT NOT NULL, "draft" JSONB NOT NULL, "items" JSONB NOT NULL,
 "baseline_hash" TEXT NOT NULL, "request_hash" TEXT NOT NULL, "expires_at" TIMESTAMPTZ(3) NOT NULL,
 "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "organization_gift_previews_expires_idx" ON "organization_gift_previews"("expires_at");
CREATE TABLE "organization_gift_usage" (
 "id" TEXT PRIMARY KEY, "organization_id" TEXT NOT NULL, "grant_id" TEXT NOT NULL, "item_index" INTEGER NOT NULL,
 "resource" TEXT NOT NULL, "reference_id" TEXT NOT NULL, "period_key" TEXT NOT NULL,
 "amount" INTEGER NOT NULL CHECK("amount">0), "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("grant_id","organization_id") REFERENCES "organization_gift_grants"("id","organization_id") ON DELETE CASCADE,
 CONSTRAINT "gift_usage_reference_key" UNIQUE("grant_id","item_index","resource","reference_id")
);
CREATE INDEX "organization_gift_usage_period_idx" ON "organization_gift_usage"("organization_id","resource","period_key");
CREATE TABLE "organization_gift_credit_buckets" (
 "id" TEXT PRIMARY KEY, "organization_id" TEXT NOT NULL, "grant_id" TEXT NOT NULL, "item_index" INTEGER NOT NULL,
 "period_key" TEXT NOT NULL DEFAULT 'once', "amount" DECIMAL(12,2) NOT NULL CHECK("amount">0),
 "remaining" DECIMAL(12,2) NOT NULL CHECK("remaining">=0 AND "remaining"<="amount"),
 "starts_at" TIMESTAMPTZ(3) NOT NULL, "ends_at" TIMESTAMPTZ(3) NOT NULL,
 "credited_at" TIMESTAMPTZ(3), "closed_at" TIMESTAMPTZ(3),
 FOREIGN KEY("grant_id","organization_id") REFERENCES "organization_gift_grants"("id","organization_id") ON DELETE CASCADE,
 CONSTRAINT "gift_credit_bucket_period_key" UNIQUE("grant_id","item_index","period_key")
);
CREATE INDEX "organization_gift_credit_buckets_org_idx" ON "organization_gift_credit_buckets"("organization_id","closed_at");
CREATE TABLE "organization_gift_credit_periods" (
 "organization_id" TEXT NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
 "period_key" TEXT NOT NULL, "issued" INTEGER NOT NULL DEFAULT 0 CHECK("issued">=0),
 PRIMARY KEY("organization_id","period_key")
);
CREATE TABLE "organization_gift_credit_anchors" (
 "organization_id" TEXT PRIMARY KEY REFERENCES "organizations"("id") ON DELETE CASCADE,
 "starts_at" TIMESTAMPTZ(3) NOT NULL
);
