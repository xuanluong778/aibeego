import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Prisma, type PrismaClient } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { requireWorkTaskAccess } from './work-access';
import { WorkCollabService } from './work-collab.service';
import type { WorkResponsibilityDto } from './dto/work-responsibility.dto';

/** Checks the actual workspace membership, never a user's primary-role label alone. */
export async function activeWorkUser(
  db: Pick<PrismaClient, 'user' | 'organizationMembership'>,
  organizationId: string,
  userId: string,
) {
  if (typeof userId !== 'string' || !userId)
    throw new ForbiddenException('Thiếu danh tính tài khoản');
  const account = await db.user.findFirst({
    where: { id: userId, isActive: true, deletedAt: null },
  });
  if (!account) throw new BadRequestException('Tài khoản không còn hoạt động');
  const membership = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
  });
  if (
    (membership && membership.status !== 'ACTIVE') ||
    ((account.organizationId !== organizationId || account.accountScope === 'WORK_ONLY') &&
      membership?.status !== 'ACTIVE')
  )
    throw new ForbiddenException('Tài khoản chưa có quyền trong không gian này');
  return { account, membership };
}

@Injectable()
export class WorkResponsibilityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly collab: WorkCollabService,
  ) {}

  async update(
    user: AuthUser,
    taskId: string,
    dto: WorkResponsibilityDto,
    transaction?: Prisma.TransactionClient,
  ) {
    if (
      dto.primaryAssigneeId === undefined &&
      dto.reviewerUserId === undefined &&
      dto.ownerUserId === undefined
    )
      throw new BadRequestException('Chọn nội dung cần thay đổi');
    if (dto.ownerUserId !== undefined && !dto.ownerUserId)
      throw new BadRequestException('Chủ công việc không được để trống');
    const apply = async (tx: Prisma.TransactionClient) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-task:' + taskId}))`,
      );
      const task = await requireWorkTaskAccess(
        tx as unknown as PrismaService,
        user.organizationId,
        user,
        taskId,
        'manageAccess',
      );
      if (dto.primaryAssigneeId) {
        const employee = await tx.employee.findFirst({
          where: { id: dto.primaryAssigneeId, organizationId: user.organizationId, isActive: true },
          include: { workspaceMembership: true, user: true },
        });
        if (!employee)
          throw new BadRequestException(
            'Người phụ trách không thuộc công ty hoặc đã ngừng hoạt động',
          );
        if (employee.workspaceMembership && employee.workspaceMembership.status !== 'ACTIVE')
          throw new ForbiddenException('Người phụ trách đã bị thu hồi quyền cộng tác');
        if (employee.user && (!employee.user.isActive || employee.user.deletedAt))
          throw new BadRequestException('Tài khoản người phụ trách đã ngừng hoạt động');
      }
      if (dto.reviewerUserId) await activeWorkUser(tx, user.organizationId, dto.reviewerUserId);
      if (dto.ownerUserId) await activeWorkUser(tx, user.organizationId, dto.ownerUserId);
      const changed = await tx.workTask.updateMany({
        where: {
          id: taskId,
          organizationId: user.organizationId,
          version: dto.expectedVersion,
          deletedAt: null,
        },
        data: {
          ...(dto.primaryAssigneeId !== undefined
            ? {
                primaryAssigneeId: dto.primaryAssigneeId,
                ...(dto.primaryAssigneeId !== task.primaryAssigneeId &&
                task.acceptanceStatus !== 'NOT_REQUIRED'
                  ? {
                      acceptanceStatus: 'PENDING',
                      acceptedAt: null,
                      acceptedByUserId: null,
                      acceptanceNote: null,
                    }
                  : {}),
              }
            : {}),
          ...(dto.reviewerUserId !== undefined ? { reviewerUserId: dto.reviewerUserId } : {}),
          ...(dto.ownerUserId !== undefined ? { ownerUserId: dto.ownerUserId } : {}),
          version: { increment: 1 },
        },
      });
      if (!changed.count) throw new ConflictException('Công việc vừa thay đổi. Vui lòng tải lại.');
      if (dto.ownerUserId && dto.ownerUserId !== task.ownerUserId)
        await tx.workWorkspaceInvitation.updateMany({
          where: { taskId, status: 'PENDING', invitedByUserId: { not: dto.ownerUserId } },
          data: { status: 'REVOKED', pendingKey: null },
        });
      if (dto.primaryAssigneeId) {
        await tx.workTaskAssignee.upsert({
          where: { taskId_employeeId: { taskId, employeeId: dto.primaryAssigneeId } },
          create: { taskId, employeeId: dto.primaryAssigneeId },
          update: {},
        });
        await this.collab.notify(
          user.organizationId,
          [dto.primaryAssigneeId],
          {
            type: 'TASK_ASSIGNED',
            title: 'Phụ trách chính: ' + task.title,
            taskId,
            projectId: task.projectId,
            actorId: user.employeeId,
          },
          tx,
        );
      }
      await tx.workAuditLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.employeeId || null,
          taskId,
          projectId: task.projectId,
          entityType: 'WorkTask',
          entityId: taskId,
          action: dto.ownerUserId ? 'OWNER_TRANSFER' : 'RESPONSIBILITY_UPDATED',
          summary: 'Cập nhật trách nhiệm và quyền duyệt',
          metadata: {
            previousOwnerUserId: task.ownerUserId,
            ownerUserId: dto.ownerUserId ?? task.ownerUserId,
            primaryAssigneeId: dto.primaryAssigneeId ?? null,
            reviewerUserId: dto.reviewerUserId ?? null,
          },
        },
      });
      return { projectId: task.projectId };
    };
    const result = transaction ? await apply(transaction) : await this.prisma.$transaction(apply);
    if (!transaction)
      await this.collab.invalidateInbox(
        user.organizationId,
        dto.primaryAssigneeId ? [dto.primaryAssigneeId] : [],
        [
          user.id,
          ...(dto.reviewerUserId ? [dto.reviewerUserId] : []),
          ...(dto.ownerUserId ? [dto.ownerUserId] : []),
        ],
      );
    return { ok: true, projectId: result.projectId };
  }
}
