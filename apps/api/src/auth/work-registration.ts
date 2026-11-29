import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  assertWorkMemberCapacity,
  lockWorkMembers,
  organizationPlan,
  type Prisma,
} from '@marketingspa/database';

export async function requireWorkRegistration(
  tx: Prisma.TransactionClient,
  id: string,
  email: string,
) {
  const initial = await tx.workWorkspaceInvitation.findUnique({ where: { id } });
  if (!initial) throw new BadRequestException('Lời mời không còn khả dụng');
  await lockWorkMembers(tx, initial.organizationId);
  const invite = await tx.workWorkspaceInvitation.findUnique({
    where: { id },
    include: { organization: true, invitedByUser: true },
  });
  if (
    !invite ||
    invite.status !== 'PENDING' ||
    invite.expiresAt <= new Date() ||
    invite.email.toLowerCase() !== email.trim().toLowerCase() ||
    !invite.organization.isActive ||
    !invite.invitedByUser.isActive ||
    invite.invitedByUser.deletedAt
  )
    throw new BadRequestException('Lời mời không còn khả dụng hoặc email không khớp');
  const target = invite.taskId
    ? await tx.workTask.findFirst({
        where: {
          id: invite.taskId,
          organizationId: invite.organizationId,
          deletedAt: null,
          isArchived: false,
        },
      })
    : await tx.workProject.findFirst({
        where: { id: invite.projectId!, organizationId: invite.organizationId, isArchived: false },
      });
  if (!target) throw new BadRequestException('Nội dung được mời không còn khả dụng');
  const plan = await organizationPlan(tx, invite.organizationId);
  let allowed =
    !!plan.subscription &&
    (!plan.definition || plan.definition.features.includes('work_management'));
  if (!plan.subscription) {
    const [trial, settings] = await Promise.all([
      tx.subscription.findFirst({
        where: {
          organizationId: invite.organizationId,
          status: 'TRIALING',
          trialEndsAt: { gt: new Date() },
          currentPeriodEnd: { gt: new Date() },
        },
      }),
      tx.trialSetting.findUnique({ where: { id: 'default' } }),
    ]);
    const prefixes = Array.isArray(settings?.allowedFeaturePrefixes)
      ? settings.allowedFeaturePrefixes.filter(
          (value): value is string => typeof value === 'string',
        )
      : [];
    allowed =
      !!trial &&
      prefixes.some(
        (prefix) => 'work-management' === prefix || 'work-management'.startsWith(prefix + '/'),
      );
  }
  if (!allowed) throw new ForbiddenException('Không gian giao việc cần được chủ công ty gia hạn');
  await assertWorkMemberCapacity(tx, invite.organizationId, email);
  return invite;
}
export async function createWorkRegistration(
  tx: Prisma.TransactionClient,
  input: {
    invitationId: string;
    email: string;
    emailNormalized: string;
    name: string;
    passwordHash?: string | null;
    googleSub?: string;
    avatarUrl?: string | null;
  },
) {
  const invite = await requireWorkRegistration(tx, input.invitationId, input.email);
  const role = await tx.role.upsert({
    where: { organizationId_code: { organizationId: invite.organizationId, code: 'WORK_MEMBER' } },
    create: {
      organizationId: invite.organizationId,
      code: 'WORK_MEMBER',
      name: 'Cộng tác Công việc',
      isSystem: true,
    },
    update: {},
  });
  return tx.user.create({
    data: {
      organizationId: invite.organizationId,
      roleId: role.id,
      accountScope: 'WORK_ONLY',
      email: input.email,
      emailNormalized: input.emailNormalized,
      name: input.name,
      passwordHash: input.passwordHash ?? null,
      googleSub: input.googleSub,
      avatarUrl: input.avatarUrl,
      emailVerifiedAt: new Date(),
      authProvider: input.googleSub ? 'GOOGLE' : 'LOCAL',
    },
    include: { organization: true, role: true },
  });
}
