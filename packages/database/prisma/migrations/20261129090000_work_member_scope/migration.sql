BEGIN;
ALTER TABLE "users" ADD COLUMN "account_scope" VARCHAR(16) NOT NULL DEFAULT 'FULL';
ALTER TABLE "users" ADD CONSTRAINT "users_account_scope_check" CHECK ("account_scope" IN ('FULL','WORK_ONLY'));
ALTER TABLE "registration_otps" ADD COLUMN "work_invitation_id" TEXT;
ALTER TABLE "registration_otps" ADD CONSTRAINT "registration_otps_work_invite_fkey" FOREIGN KEY ("work_invitation_id") REFERENCES "work_workspace_invitations"("id") ON DELETE RESTRICT;
COMMIT;
