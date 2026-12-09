import { createHash, randomBytes } from 'crypto';
import { assertWorkMemberCapacity, type Prisma } from '@marketingspa/database';
import { WORK_COLLABORATION_POLICY } from '@marketingspa/shared';

/** Called inside the task transaction: assignment and durable inbox entry commit together. */
export async function deliverWorkNotification(
  tx: Prisma.TransactionClient,
  organizationId: string,
  employeeIds: string[],
  input: {
    type: string;
    title: string;
    body?: string;
    actorId?: string | null;
    taskId?: string | null;
    projectId?: string | null;
    eventKey?: string;
  },
) {
  const ids = [...new Set(employeeIds)].filter((id) => id && id !== input.actorId);
  const employees = await tx.employee.findMany({
    where: { id: { in: ids }, organizationId, isActive: true },
    include: { workspaceMembership: true, user: true },
  });
  const task = input.taskId
    ? await tx.workTask.findFirst({ where: { id: input.taskId, organizationId, deletedAt: null } })
    : null;
  let created = 0;
  for (const employee of employees) {
    let recipientUserId =
      employee.workspaceMembership?.status === 'ACTIVE'
        ? employee.workspaceMembership.userId
        : employee.user?.isActive &&
            !employee.user.deletedAt &&
            employee.user.organizationId === organizationId
          ? employee.user.id
          : null;
    if (!recipientUserId && employee.email && input.type === 'TASK_ASSIGNED' && task?.ownerUserId) {
      const account = await tx.user.findFirst({
        where: {
          email: { equals: employee.email.trim(), mode: 'insensitive' },
          isActive: true,
          deletedAt: null,
        },
      });
      // Existing same-workspace accounts can resolve their verified employee identity without changing User.employeeId.
      if (
        account?.organizationId === organizationId &&
        (account.emailVerifiedAt || account.googleSub) &&
        (!employee.user || employee.user.id === account.id) &&
        !employee.workspaceMembership
      ) {
        const membership = await tx.organizationMembership.upsert({
          where: { userId_organizationId: { userId: account.id, organizationId } },
          create: {
            userId: account.id,
            organizationId,
            employeeId: employee.id,
            roleCode: 'WORK_MEMBER',
          },
          update: {},
        });
        if (
          membership.status === 'ACTIVE' &&
          (!membership.employeeId || membership.employeeId === employee.id)
        ) {
          if (!membership.employeeId)
            await tx.organizationMembership.update({
              where: { id: membership.id },
              data: { employeeId: employee.id },
            });
          recipientUserId = account.id;
        }
      } else if (!employee.workspaceMembership) {
        await assertWorkMemberCapacity(tx, organizationId, employee.email);
        const pendingKey = `${organizationId}:${task.id}:${employee.email.trim().toLowerCase()}:ASSIGNMENT`;
        await tx.workWorkspaceInvitation.upsert({
          where: { pendingKey },
          create: {
            organizationId,
            email: employee.email.trim().toLowerCase(),
            employeeId: employee.id,
            targetUserId: account?.id,
            invitedByUserId: task.ownerUserId,
            taskId: task.id,
            accessLevel: 'EDIT',
            grantSource: 'ASSIGNMENT',
            pendingKey,
            tokenHash: createHash('sha256').update(randomBytes(32)).digest('hex'),
            expiresAt: new Date(Date.now() + WORK_COLLABORATION_POLICY.invitationTtlMs),
          },
          update: { expiresAt: new Date(Date.now() + WORK_COLLABORATION_POLICY.invitationTtlMs) },
        });
      }
    }
    const eventKey = input.eventKey
      ? `${input.eventKey}:${employee.id}`
      : input.type === 'TASK_ASSIGNED' && task
        ? `assignment:${task.id}:${task.version}:${employee.id}`
        : undefined;
    const result = await tx.workNotification.createMany({
      skipDuplicates: true,
      data: [
        {
          organizationId,
          recipientId: employee.id,
          recipientUserId,
          eventKey,
          actorId: input.actorId || null,
          type: input.type,
          title: input.title,
          body: input.body || null,
          taskId: input.taskId || null,
          projectId: input.projectId || null,
        },
      ],
    });
    created += result.count;
  }
  return { created };
}
