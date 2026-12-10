import { ConflictException, ForbiddenException } from '@nestjs/common';
import { AuthTokenType, Prisma } from '@marketingspa/database';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { assertCanResetEmployeePassword } from '../hrm/hrm-role.rbac';

/** Caller commits employee/account changes and all revocations in one transaction. */
export async function revokeEmployeeCredentials(
  tx: Prisma.TransactionClient,
  organizationId: string,
  employeeId: string,
  changes: { passwordHash?: string; isActive?: false },
  actor: AuthUser | undefined,
  expectedUserId?: string,
): Promise<string | null> {
  const user = await tx.user.findFirst({
    where: { organizationId, employeeId, ...(expectedUserId ? { id: expectedUserId } : {}) },
    select: { id: true },
  });
  if (!user) {
    if (expectedUserId) throw new ConflictException('Tài khoản nhân viên đã thay đổi');
    return null;
  }
  // Same user lock as login, refresh and session-choice completion.
  await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`);
  const current = await tx.user.findFirst({
    where: { id: user.id, organizationId, employeeId },
    select: { id: true, roleId: true, role: { select: { code: true } } },
  });
  if (!current) throw new ConflictException('Tài khoản nhân viên đã thay đổi');
  if (!actor) throw new ForbiddenException('Không có thông tin người thao tác');
  assertCanResetEmployeePassword(actor, {
    organizationId,
    targetUserId: current.id,
    targetRoleCode: current.role.code,
  });
  if (changes.isActive === false && actor.id === current.id)
    throw new ForbiddenException('Không được tự vô hiệu hóa tài khoản đang sử dụng');
  const now = new Date();
  const updated = await tx.user.updateMany({
    where: { id: user.id, organizationId, employeeId, roleId: current.roleId },
    data: { ...changes, legacyTokensRevokedAt: now },
  });
  if (updated.count !== 1) throw new ConflictException('Tài khoản nhân viên đã thay đổi');
  await tx.authSession.updateMany({
    where: { userId: user.id, revokedAt: null },
    data: { revokedAt: now },
  });
  await tx.authLoginChallenge.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: now },
  });
  await tx.authToken.updateMany({
    where: { userId: user.id, type: AuthTokenType.PASSWORD_RESET, usedAt: null },
    data: { usedAt: now },
  });
  return user.id;
}
