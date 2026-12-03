BEGIN;
CREATE TABLE "work_outbox" ("id" TEXT NOT NULL, "organization_id" TEXT NOT NULL, "event_key" VARCHAR(240) NOT NULL, "kind" VARCHAR(40) NOT NULL, "payload" JSONB NOT NULL, "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING', "attempts" INTEGER NOT NULL DEFAULT 0, "next_attempt_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "locked_until" TIMESTAMP(3), "lock_token" TEXT, "last_error_code" VARCHAR(80), "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL, CONSTRAINT "work_outbox_pkey" PRIMARY KEY ("id"), CONSTRAINT "work_outbox_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE);
CREATE UNIQUE INDEX "work_outbox_event_key_key" ON "work_outbox"("event_key");
CREATE INDEX "work_outbox_status_next_attempt_at_idx" ON "work_outbox"("status","next_attempt_at");
CREATE INDEX "work_outbox_organization_id_created_at_idx" ON "work_outbox"("organization_id","created_at");
CREATE TABLE "work_schedule_leases" ("id" VARCHAR(180) NOT NULL, "token" TEXT NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL, "cursor" TEXT, CONSTRAINT "work_schedule_leases_pkey" PRIMARY KEY ("id"));
COMMIT;
