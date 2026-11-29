BEGIN;
CREATE TABLE "account_resource_leases" ("id" TEXT NOT NULL, "user_id" TEXT NOT NULL, "organization_id" TEXT NOT NULL, "action" VARCHAR(120) NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL, "ended_at" TIMESTAMP(3), "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "account_resource_leases_pkey" PRIMARY KEY ("id"), CONSTRAINT "account_resource_leases_user_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE, CONSTRAINT "account_resource_leases_org_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE);
CREATE INDEX "account_resource_leases_user_created_idx" ON "account_resource_leases"("user_id","created_at");
CREATE INDEX "account_resource_leases_user_live_idx" ON "account_resource_leases"("user_id","ended_at","expires_at");
COMMIT;
