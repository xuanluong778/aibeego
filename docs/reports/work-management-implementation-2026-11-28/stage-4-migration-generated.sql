-- AlterTable
ALTER TABLE "work_notifications" ADD COLUMN     "event_key" TEXT,
ADD COLUMN     "recipient_user_id" TEXT;

-- AlterTable
ALTER TABLE "work_workspace_invitations" ADD COLUMN     "grant_source" VARCHAR(24) NOT NULL DEFAULT 'MANUAL';

-- CreateIndex
CREATE UNIQUE INDEX "work_notifications_event_key_key" ON "work_notifications"("event_key");

-- CreateIndex
CREATE INDEX "work_notifications_recipient_user_id_is_read_created_at_idx" ON "work_notifications"("recipient_user_id", "is_read", "created_at");

-- AddForeignKey
ALTER TABLE "work_notifications" ADD CONSTRAINT "work_notifications_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

