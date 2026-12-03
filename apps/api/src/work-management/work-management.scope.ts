import { Prisma } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { SYSTEM_ROLES } from '../common/constants/roles';
import {
  isHrmOrgWideRole,
  resolveHrmAccessScope,
  type HrmAccessScope,
} from '../hrm/hrm-attendance-scope';

/**
 * Super Admin / OWNER / HR → org-wide.
 * MANAGER (Trưởng phòng) → self + reports tree.
 * Nhân viên khác → related tasks only (self employeeId).
 */
export function isWorkOrgWideRole(role: string): boolean {
  return isHrmOrgWideRole(role) || role === 'SUPER_ADMIN';
}

export function canManageAnyTask(role: string): boolean {
  return isWorkOrgWideRole(role) || role === SYSTEM_ROLES.MANAGER;
}

/**
 * Lấy employeeId cho thao tác giao việc: User.employeeId hoặc khớp email HRM (tùy chọn ghi vào User).
 */
export async function resolveLinkedEmployeeId(
  prisma: PrismaService,
  organizationId: string,
  user: AuthUser,
  opts?: { persistUserLink?: boolean },
): Promise<string | null> {
  if (user.employeeId) {
    const employee = await prisma.employee.findFirst({
      where: { id: user.employeeId, organizationId, isActive: true },
      select: { id: true },
    });
    return employee?.id || null;
  }
  // Context guard is authoritative. Fallback must be exact, verified, unique and in the primary workspace.
  const account = await prisma.user.findFirst({
    where: { id: user.id, organizationId, isActive: true, deletedAt: null },
    select: { email: true, emailVerifiedAt: true, googleSub: true },
  });
  if (!account || (!account.emailVerifiedAt && !account.googleSub)) return null;
  const matches = await prisma.employee.findMany({
    where: {
      organizationId,
      isActive: true,
      email: { equals: account.email.trim(), mode: 'insensitive' },
    },
    select: {
      id: true,
      user: { select: { id: true } },
      workspaceMembership: { select: { userId: true, status: true } },
    },
    take: 2,
  });
  const match = matches.length === 1 ? matches[0] : undefined;
  if (
    !match ||
    (match.user && match.user.id !== user.id) ||
    (match.workspaceMembership &&
      (match.workspaceMembership.userId !== user.id ||
        match.workspaceMembership.status !== 'ACTIVE'))
  )
    return null;
  void opts; // Linking is scoped to membership; never mutate the primary User during a comment/read.
  return match.id;
}

export const WORK_EMPLOYEE_LINK_REQUIRED_MSG =
  'Tài khoản đăng nhập chưa gắn hồ sơ nhân viên (HRM). Trong HRM, đặt email nhân viên trùng email đăng nhập, hoặc gán nhân viên cho tài khoản trong phần thành viên/tổ chức.';

export async function resolveWorkScope(
  prisma: PrismaService,
  organizationId: string,
  user: Pick<AuthUser, 'role' | 'employeeId'>,
): Promise<HrmAccessScope> {
  if (isWorkOrgWideRole(user.role)) {
    return { mode: 'all' };
  }
  return resolveHrmAccessScope(prisma, organizationId, user);
}

/** Prisma where: task visible to user under scope. */
export function workTaskVisibilityWhere(
  scope: HrmAccessScope,
  user: Pick<AuthUser, 'employeeId' | 'role'> & { id?: string },
): Prisma.WorkTaskWhereInput {
  const ids = scope.mode === 'ids' ? scope.employeeIds : [];
  const owner: Prisma.WorkTaskWhereInput = user.id ? { ownerUserId: user.id } : { id: '__none__' };
  const deny: Prisma.WorkTaskWhereInput = user.id
    ? { access: { some: { userId: user.id, source: 'MANUAL', level: 'NONE' } } }
    : { id: '__none__' };
  const related: Prisma.WorkTaskWhereInput =
    scope.mode === 'all'
      ? {}
      : {
          OR: [
            owner,
            ...(user.id
              ? [
                  { access: { some: { userId: user.id, level: { in: ['VIEW', 'EDIT'] } } } },
                  { reviewerUserId: user.id },
                  {
                    project: {
                      access: { some: { userId: user.id, level: { in: ['VIEW', 'EDIT'] } } },
                    },
                  },
                ]
              : []),
            { createdById: { in: ids } },
            { assignerId: { in: ids } },
            { assignees: { some: { employeeId: { in: ids } } } },
            { checklist: { some: { assigneeId: { in: ids } } } },
            { watchers: { some: { employeeId: { in: ids } } } },
          ],
        };
  return { AND: [related, { OR: [owner, { NOT: deny }] }] };
}
