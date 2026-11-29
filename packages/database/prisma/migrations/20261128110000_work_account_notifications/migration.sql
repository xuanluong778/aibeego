BEGIN;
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


-- Preserve existing inbox records and route them to already linked active accounts.
UPDATE work_notifications n SET recipient_user_id = m.user_id
FROM organization_memberships m
WHERE n.organization_id = m.organization_id AND n.recipient_id = m.employee_id
  AND m.status = 'ACTIVE' AND n.recipient_user_id IS NULL;

-- Existing cross-workspace assignments become pending invitations, never automatic membership.
-- Ambiguous emails or unknown historical owners remain for a dry-run review.
INSERT INTO work_workspace_invitations
  (id, organization_id, email, target_user_id, invited_by_user_id, employee_id, task_id,
   access_level, grant_source, status, token_hash, pending_key, expires_at, created_at, updated_at)
SELECT gen_random_uuid()::text, t.organization_id, lower(trim(e.email)), u.id, t.owner_user_id,
       e.id, t.id, 'EDIT', 'ASSIGNMENT', 'PENDING',
       md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text),
       t.organization_id || ':' || t.id || ':' || lower(trim(e.email)) || ':ASSIGNMENT',
       NOW() + INTERVAL '7 days', NOW(), NOW()
FROM work_tasks t
JOIN (SELECT task_id, employee_id FROM work_task_assignees
      UNION SELECT task_id, assignee_id FROM work_checklist_items WHERE assignee_id IS NOT NULL) a ON a.task_id = t.id
JOIN employees e ON e.id = a.employee_id AND e.organization_id = t.organization_id AND e.is_active
JOIN users u ON lower(trim(u.email)) = lower(trim(e.email)) AND u.is_active AND u.deleted_at IS NULL
JOIN users sender ON sender.id = t.owner_user_id AND sender.is_active AND sender.deleted_at IS NULL
WHERE t.deleted_at IS NULL AND NOT t.is_archived AND u.organization_id <> t.organization_id
  AND e.email IS NOT NULL AND trim(e.email) <> ''
  AND NOT EXISTS (SELECT 1 FROM organization_memberships m WHERE m.organization_id = t.organization_id AND m.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM users u2 WHERE lower(trim(u2.email)) = lower(trim(u.email)) AND u2.id <> u.id)
  AND NOT EXISTS (SELECT 1 FROM employees e2 WHERE e2.organization_id = e.organization_id AND e2.is_active
                  AND lower(trim(e2.email)) = lower(trim(e.email)) AND e2.id <> e.id)
ON CONFLICT (pending_key) DO NOTHING;

COMMIT;
