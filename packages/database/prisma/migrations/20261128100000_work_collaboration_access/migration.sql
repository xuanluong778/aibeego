BEGIN;
-- AlterTable
ALTER TABLE "work_projects" ADD COLUMN     "owner_user_id" TEXT;

-- AlterTable
ALTER TABLE "work_tasks" ADD COLUMN     "owner_user_id" TEXT,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "organization_memberships" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "employee_id" TEXT,
    "role_code" TEXT NOT NULL DEFAULT 'WORK_MEMBER',
    "status" VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_workspace_invitations" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "target_user_id" TEXT,
    "invited_by_user_id" TEXT NOT NULL,
    "employee_id" TEXT,
    "task_id" TEXT,
    "project_id" TEXT,
    "access_level" VARCHAR(16) NOT NULL DEFAULT 'EDIT',
    "status" VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    "token_hash" TEXT NOT NULL,
    "pending_key" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_workspace_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_task_access" (
    "id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "source" VARCHAR(24) NOT NULL,
    "level" VARCHAR(16) NOT NULL DEFAULT 'VIEW',
    "can_delete_files" BOOLEAN NOT NULL DEFAULT false,
    "granted_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_task_access_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_project_access" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "level" VARCHAR(16) NOT NULL DEFAULT 'VIEW',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_project_access_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organization_memberships_organization_id_status_idx" ON "organization_memberships"("organization_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_memberships_user_id_organization_id_key" ON "organization_memberships"("user_id", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_memberships_employee_id_organization_id_key" ON "organization_memberships"("employee_id", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_memberships_id_organization_id_key" ON "organization_memberships"("id", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "work_workspace_invitations_token_hash_key" ON "work_workspace_invitations"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "work_workspace_invitations_pending_key_key" ON "work_workspace_invitations"("pending_key");

-- CreateIndex
CREATE INDEX "work_workspace_invitations_target_user_id_status_idx" ON "work_workspace_invitations"("target_user_id", "status");

-- CreateIndex
CREATE INDEX "work_workspace_invitations_email_status_idx" ON "work_workspace_invitations"("email", "status");

-- CreateIndex
CREATE INDEX "work_task_access_organization_id_user_id_idx" ON "work_task_access"("organization_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "work_task_access_task_id_user_id_source_key" ON "work_task_access"("task_id", "user_id", "source");

-- CreateIndex
CREATE UNIQUE INDEX "work_project_access_project_id_user_id_key" ON "work_project_access"("project_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "employees_id_organization_id_key" ON "employees"("id", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "work_projects_id_organization_id_key" ON "work_projects"("id", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "work_tasks_id_organization_id_key" ON "work_tasks"("id", "organization_id");

-- AddForeignKey
ALTER TABLE "work_projects" ADD CONSTRAINT "work_projects_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_tasks" ADD CONSTRAINT "work_tasks_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_memberships" ADD CONSTRAINT "organization_memberships_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_memberships" ADD CONSTRAINT "organization_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_memberships" ADD CONSTRAINT "organization_memberships_employee_id_organization_id_fkey" FOREIGN KEY ("employee_id", "organization_id") REFERENCES "employees"("id", "organization_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_workspace_invitations" ADD CONSTRAINT "work_workspace_invitations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_workspace_invitations" ADD CONSTRAINT "work_workspace_invitations_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_workspace_invitations" ADD CONSTRAINT "work_workspace_invitations_invited_by_user_id_fkey" FOREIGN KEY ("invited_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_workspace_invitations" ADD CONSTRAINT "work_workspace_invitations_employee_id_organization_id_fkey" FOREIGN KEY ("employee_id", "organization_id") REFERENCES "employees"("id", "organization_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_workspace_invitations" ADD CONSTRAINT "work_workspace_invitations_task_id_organization_id_fkey" FOREIGN KEY ("task_id", "organization_id") REFERENCES "work_tasks"("id", "organization_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_workspace_invitations" ADD CONSTRAINT "work_workspace_invitations_project_id_organization_id_fkey" FOREIGN KEY ("project_id", "organization_id") REFERENCES "work_projects"("id", "organization_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_task_access" ADD CONSTRAINT "work_task_access_task_id_organization_id_fkey" FOREIGN KEY ("task_id", "organization_id") REFERENCES "work_tasks"("id", "organization_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_task_access" ADD CONSTRAINT "work_task_access_user_id_organization_id_fkey" FOREIGN KEY ("user_id", "organization_id") REFERENCES "organization_memberships"("user_id", "organization_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_task_access" ADD CONSTRAINT "work_task_access_granted_by_user_id_fkey" FOREIGN KEY ("granted_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_project_access" ADD CONSTRAINT "work_project_access_project_id_organization_id_fkey" FOREIGN KEY ("project_id", "organization_id") REFERENCES "work_projects"("id", "organization_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_project_access" ADD CONSTRAINT "work_project_access_user_id_organization_id_fkey" FOREIGN KEY ("user_id", "organization_id") REFERENCES "organization_memberships"("user_id", "organization_id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Backfill primary memberships only. Never move a User into another organization.
INSERT INTO "organization_memberships" (id, organization_id, user_id, employee_id, role_code, status, created_at, updated_at)
SELECT gen_random_uuid()::text, u.organization_id, u.id,
       CASE WHEN e.organization_id = u.organization_id AND e.is_active THEN e.id ELSE NULL END,
       r.code, 'ACTIVE', NOW(), NOW()
FROM users u JOIN roles r ON r.id = u.role_id
LEFT JOIN employees e ON e.id = u.employee_id
WHERE u.is_active AND u.deleted_at IS NULL
ON CONFLICT (user_id, organization_id) DO NOTHING;

UPDATE work_tasks t SET owner_user_id = m.user_id
FROM organization_memberships m
WHERE m.organization_id = t.organization_id AND m.employee_id = t.created_by_id
  AND t.owner_user_id IS NULL AND m.status = 'ACTIVE';
UPDATE work_projects p SET owner_user_id = m.user_id
FROM organization_memberships m
WHERE m.organization_id = p.organization_id AND m.employee_id = p.created_by_id
  AND p.owner_user_id IS NULL AND m.status = 'ACTIVE';

-- Fail closed for malformed invitation/access states and cross-scope invitations.
ALTER TABLE work_workspace_invitations ADD CONSTRAINT work_invitation_one_scope
  CHECK ((task_id IS NOT NULL)::int + (project_id IS NOT NULL)::int = 1);
ALTER TABLE work_workspace_invitations ADD CONSTRAINT work_invitation_access_level
  CHECK (access_level IN ('VIEW', 'EDIT'));
ALTER TABLE work_task_access ADD CONSTRAINT work_task_access_level
  CHECK (level IN ('NONE', 'VIEW', 'EDIT'));
ALTER TABLE work_task_access ADD CONSTRAINT work_delete_requires_edit
  CHECK (NOT can_delete_files OR (source = 'MANUAL' AND level = 'EDIT'));
ALTER TABLE work_project_access ADD CONSTRAINT work_project_access_level
  CHECK (level IN ('NONE', 'VIEW', 'EDIT'));

COMMIT;
