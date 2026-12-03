BEGIN;
ALTER TABLE "work_tasks" ADD COLUMN "primary_assignee_id" TEXT;
ALTER TABLE "work_tasks" ADD COLUMN "reviewer_user_id" TEXT;
ALTER TABLE "work_tasks" ADD CONSTRAINT "work_tasks_primary_assignee_id_fkey" FOREIGN KEY ("primary_assignee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "work_tasks" ADD CONSTRAINT "work_tasks_reviewer_user_id_fkey" FOREIGN KEY ("reviewer_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;
