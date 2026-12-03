import { resolveWorkScope, workTaskVisibilityWhere } from './work-management.scope';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';

export const workAccessInclude = {
  assignees: true,
  watchers: true,
  checklist: true,
  access: true,
  project: { include: { access: true } },
  column: true,
} satisfies Prisma.WorkTaskInclude;
type Snapshot = Prisma.WorkTaskGetPayload<{ include: typeof workAccessInclude }>;

export function workCapabilities(user: AuthUser, task: Snapshot) {
  const owner = task.ownerUserId
    ? task.ownerUserId === user.id
    : !!user.employeeId && task.createdById === user.employeeId;
  const manual = task.access.find((a) => a.userId === user.id && a.source === 'MANUAL');
  const projectGrant = task.project.access.find((a) => a.userId === user.id);
  const me = user.employeeId;
  const assignee =
    !!me &&
    (task.assignees.some((a) => a.employeeId === me) ||
      task.checklist.some((c) => c.assigneeId === me));
  const watcher = !!me && task.watchers.some((w) => w.employeeId === me);
  const denied = !owner && manual?.level === 'NONE';
  const read =
    !denied &&
    (owner ||
      (manual
        ? manual.level !== 'NONE'
        : assignee ||
          watcher ||
          (!!me && task.assignerId === me) ||
          projectGrant?.level === 'VIEW' ||
          projectGrant?.level === 'EDIT' ||
          (!!user.id && task.reviewerUserId === user.id) ||
          ['OWNER', 'HR', 'SUPER_ADMIN'].includes(user.role)));
  const edit =
    read &&
    (owner || (manual ? manual.level === 'EDIT' : assignee || projectGrant?.level === 'EDIT'));
  return {
    read,
    edit,
    toggleChecklist: edit,
    manageChecklist: owner,
    manageMembers: owner,
    deleteFiles: read && (owner || (!!manual?.canDeleteFiles && manual.level === 'EDIT')),
    deleteTask: owner,
    archive: owner,
    review: read && (owner || (!!user.id && task.reviewerUserId === user.id)),
    manageAccess: owner,
  };
}

export async function requireWorkTaskAccess(
  prisma: PrismaService,
  organizationId: string,
  user: AuthUser,
  id: string,
  action: keyof ReturnType<typeof workCapabilities> = 'read',
) {
  const task = await prisma.workTask.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: workAccessInclude,
  });
  if (!task) throw new NotFoundException('Không tìm thấy công việc');
  const capabilities = workCapabilities(user, task);
  if (action === 'read' && !capabilities.read) {
    const scope = await resolveWorkScope(prisma, organizationId, user);
    capabilities.read =
      (await prisma.workTask.count({
        where: { id, organizationId, deletedAt: null, ...workTaskVisibilityWhere(scope, user) },
      })) > 0;
  }
  if (!capabilities[action])
    throw new ForbiddenException('Bạn chưa được cấp quyền thực hiện thao tác này');
  return { ...task, capabilities, columnKey: task.column.key };
}

export async function requireWorkProjectAccess(
  prisma: PrismaService,
  organizationId: string,
  user: AuthUser,
  id: string,
  write = false,
  manage = false,
) {
  const project = await prisma.workProject.findFirst({
    where: { id, organizationId },
    include: { access: true },
  });
  if (!project) throw new NotFoundException('Không tìm thấy dự án');
  const owns = project.ownerUserId
    ? project.ownerUserId === user.id
    : !!user.employeeId && project.createdById === user.employeeId;
  const grant = project.access.find((a) => a.userId === user.id);
  const orgWide = ['OWNER', 'HR', 'SUPER_ADMIN'].includes(user.role);
  const allowed = manage
    ? owns
    : owns ||
      (write
        ? grant?.level === 'EDIT' || orgWide
        : grant?.level === 'VIEW' || grant?.level === 'EDIT' || orgWide);
  if (!allowed) throw new ForbiddenException('Không có quyền truy cập dự án');
  return project;
}
