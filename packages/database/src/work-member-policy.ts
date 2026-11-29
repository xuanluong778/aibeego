import type { Prisma } from '@prisma/client';
import { WORK_COLLABORATION_POLICY } from '@marketingspa/shared';
import { organizationPlan, PlanPolicyError } from './plan-policy';

/** Match account uniqueness exactly: do not merge separate registered Gmail aliases into one seat. */
export function workMemberIdentity(email: string) {
  return email.trim().toLowerCase();
}
export async function lockWorkMembers(tx: Prisma.TransactionClient, organizationId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'work-members:' + organizationId}))`;
}
export async function workMemberUsage(
  tx: Prisma.TransactionClient,
  organizationId: string,
  now = new Date(),
) {
  const [primary, memberships, invitations, plan] = await Promise.all([
    tx.user.findMany({
      where: {
        organizationId,
        isActive: true,
        deletedAt: null,
        accountScope: 'FULL',
        organizationMemberships: { none: { organizationId, status: 'REVOKED' } },
      },
      select: { email: true },
    }),
    tx.organizationMembership.findMany({
      where: { organizationId, status: 'ACTIVE', user: { isActive: true, deletedAt: null } },
      select: { user: { select: { email: true } } },
    }),
    tx.workWorkspaceInvitation.findMany({
      where: {
        organizationId,
        status: 'PENDING',
        expiresAt: { gt: now },
        OR: [{ task: { deletedAt: null, isArchived: false } }, { project: { isArchived: false } }],
      },
      select: { email: true },
    }),
    organizationPlan(tx, organizationId, now),
  ]);
  const members = new Set([
    ...primary.map((u) => workMemberIdentity(u.email)),
    ...memberships.map((m) => workMemberIdentity(m.user.email)),
  ]);
  const reservations = new Set(
    invitations.map((i) => workMemberIdentity(i.email)).filter((key) => !members.has(key)),
  );
  const limit = plan.definition ? WORK_COLLABORATION_POLICY.members[plan.definition.tier] : null;
  return {
    members,
    reservations,
    limit,
    active: members.size,
    reserved: reservations.size,
    used: members.size + reservations.size,
    policyVersion: WORK_COLLABORATION_POLICY.version,
  };
}
/** Must run in the same transaction as invite creation/acceptance. */
export async function assertWorkMemberCapacity(
  tx: Prisma.TransactionClient,
  organizationId: string,
  email: string,
) {
  await lockWorkMembers(tx, organizationId);
  const usage = await workMemberUsage(tx, organizationId);
  const key = workMemberIdentity(email);
  const additional = usage.members.has(key) || usage.reservations.has(key) ? 0 : 1;
  if (usage.limit !== null && !usage.members.has(key) && usage.used + additional > usage.limit)
    throw new PlanPolicyError(
      'WORK_MEMBER_LIMIT_REACHED',
      'Đã hết chỗ cộng tác Công việc. Chủ công ty cần bổ sung chỗ hoặc nâng gói.',
      { resource: 'workMembers', used: usage.used, limit: usage.limit },
    );
  return usage;
}
