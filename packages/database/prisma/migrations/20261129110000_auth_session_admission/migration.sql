BEGIN;
ALTER TABLE "users" ADD COLUMN "session_enforced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "users" ADD COLUMN "legacy_tokens_revoked_at" TIMESTAMP(3);
CREATE TABLE "auth_login_challenges" ("id" TEXT NOT NULL, "user_id" TEXT NOT NULL, "token_hash" TEXT NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL, "used_at" TIMESTAMP(3), "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "auth_login_challenges_pkey" PRIMARY KEY ("id"), CONSTRAINT "auth_login_challenges_user_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE);
CREATE UNIQUE INDEX "auth_login_challenges_token_hash_key" ON "auth_login_challenges"("token_hash");
CREATE INDEX "auth_login_challenges_user_id_expires_at_idx" ON "auth_login_challenges"("user_id","expires_at");
COMMIT;
