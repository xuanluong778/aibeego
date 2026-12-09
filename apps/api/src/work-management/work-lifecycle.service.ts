import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { requireWorkTaskAccess } from './work-access';
import { deliverWorkNotification } from './work-assignment-delivery';
import { emitWorkAutomation } from './work-events';
import type { WorkLifecycleDto } from './dto/work-lifecycle.dto';
type Tx = Prisma.TransactionClient;

@Injectable()
export class WorkLifecycleService {
  constructor(private readonly prisma: PrismaService) {}
  private async lock(tx: Tx, taskId: string) {
    await tx.$executeRaw(
      Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-task:' + taskId}))`,
    );
  }
  private async participants(
    tx: Tx,
    task: {
      organizationId: string;
      ownerUserId: string | null;
      reviewerUserId: string | null;
      createdById: string | null;
      assignerId: string | null;
      assignees: Array<{ employeeId: string }>;
      watchers: Array<{ employeeId: string }>;
    },
  ) {
    const users = await tx.user.findMany({
      where: {
        id: { in: [task.ownerUserId, task.reviewerUserId].filter((x): x is string => !!x) },
        isActive: true,
        deletedAt: null,
      },
      include: { organizationMemberships: { where: { organizationId: task.organizationId } } },
    });
    const employeeIds = users.flatMap((user) => {
      const member = user.organizationMemberships[0];
      return member?.status === 'ACTIVE' && member.employeeId
        ? [member.employeeId]
        : !member &&
            user.accountScope === 'FULL' &&
            user.organizationId === task.organizationId &&
            user.employeeId
          ? [user.employeeId]
          : [];
    });
    return [
      ...new Set(
        [
          ...employeeIds,
          task.createdById,
          task.assignerId,
          ...task.assignees.map((x) => x.employeeId),
          ...task.watchers.map((x) => x.employeeId),
        ].filter((x): x is string => !!x),
      ),
    ];
  }
  private async audit(
    tx: Tx,
    user: AuthUser,
    task: { id: string; projectId: string },
    action: string,
    metadata?: Prisma.InputJsonValue,
  ) {
    await tx.workAuditLog.create({
      data: {
        organizationId: user.organizationId,
        actorId: user.employeeId || null,
        taskId: task.id,
        projectId: task.projectId,
        entityType: 'WorkTask',
        entityId: task.id,
        action,
        summary: action,
        metadata: metadata ?? {},
      },
    });
  }
  async snapshot(user: AuthUser, id: string) {
    const task = await requireWorkTaskAccess(this.prisma, user.organizationId, user, id);
    const edges = await this.prisma.workTaskDependency.findMany({
      where: { organizationId: user.organizationId, taskId: id },
    });
    const dependencies = [];
    for (const edge of edges) {
      try {
        const parent = await requireWorkTaskAccess(
          this.prisma,
          user.organizationId,
          user,
          edge.dependsOnTaskId,
        );
        dependencies.push({
          id: parent.id,
          title: parent.title,
          done: parent.column.key === 'DONE',
        });
      } catch (error) {
        if (!(error instanceof ForbiddenException || error instanceof NotFoundException))
          throw error;
        dependencies.push({
          id: null,
          title: 'Công việc liên quan không có quyền xem',
          done: null,
        });
      }
    }
    return {
      acceptanceStatus: task.acceptanceStatus,
      acceptanceNote: task.acceptanceNote,
      acceptedAt: task.acceptedAt,
      blockedReason: task.blockedReason,
      completionCriteria: task.completionCriteria,
      requireChecklistCompletion: task.requireChecklistCompletion,
      dependencies,
    };
  }
  async apply(user: AuthUser, id: string, dto: WorkLifecycleDto) {
    return this.prisma.$transaction(async (tx) => {
      if (dto.action === 'DEPENDENCIES')
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-dependencies:' + user.organizationId}))`,
        );
      await this.lock(tx, id);
      const manage = ['CONFIGURE', 'DEPENDENCIES'].includes(dto.action);
      const task = await requireWorkTaskAccess(
        tx as unknown as PrismaService,
        user.organizationId,
        user,
        id,
        manage ? 'manageChecklist' : 'edit',
      );
      if (task.isArchived || task.project.isArchived)
        throw new BadRequestException('Khôi phục công việc và dự án trước khi cập nhật');
      if (!manage && task.column.key === 'DONE')
        throw new BadRequestException(
          'Mở lại công việc trước khi thay đổi tiếp nhận hoặc vướng mắc',
        );
      const data: Prisma.WorkTaskUncheckedUpdateManyInput = { version: { increment: 1 } };
      if (dto.action === 'CONFIGURE') {
        if (dto.requireAcceptance && task.column.key === 'DONE')
          throw new BadRequestException('Mở lại công việc trước khi yêu cầu tiếp nhận');
        if (dto.estimatedMinutes !== undefined) {
          if (
            !Number.isInteger(dto.estimatedMinutes) ||
            dto.estimatedMinutes < 1 ||
            dto.estimatedMinutes > 525600
          )
            throw new BadRequestException('Ước tính từ 1 đến 525600 phút');
          data.estimatedMinutes = dto.estimatedMinutes;
        }
        if (dto.completionCriteria !== undefined)
          data.completionCriteria = dto.completionCriteria.trim() || null;
        if (dto.requireChecklistCompletion !== undefined)
          data.requireChecklistCompletion = dto.requireChecklistCompletion;
        if (dto.requireAcceptance !== undefined) {
          const primary =
            task.primaryAssigneeId ||
            (task.assignees.length === 1 ? task.assignees[0]!.employeeId : null);
          if (dto.requireAcceptance && !primary)
            throw new BadRequestException('Chọn một người chịu trách nhiệm chính trước');
          if (primary) data.primaryAssigneeId = primary;
          data.acceptanceStatus = dto.requireAcceptance
            ? task.acceptanceStatus === 'NOT_REQUIRED'
              ? 'PENDING'
              : task.acceptanceStatus
            : 'NOT_REQUIRED';
        }
      } else if (dto.action === 'ACCEPT' || dto.action === 'DECLINE') {
        const primary =
          task.primaryAssigneeId ||
          (task.assignees.length === 1 ? task.assignees[0]!.employeeId : null);
        if (!primary || primary !== user.employeeId)
          throw new ForbiddenException('Chỉ người chịu trách nhiệm chính được phản hồi nhận việc');
        if (dto.action === 'DECLINE' && !dto.reason?.trim())
          throw new BadRequestException('Nhập lý do từ chối nhận việc');
        data.primaryAssigneeId = primary;
        data.acceptanceStatus = dto.action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
        data.acceptanceNote = dto.reason?.trim() || null;
        data.acceptedAt = dto.action === 'ACCEPT' ? new Date() : null;
        data.acceptedByUserId = dto.action === 'ACCEPT' ? user.id : null;
      } else if (dto.action === 'BLOCK' || dto.action === 'UNBLOCK') {
        if (dto.action === 'BLOCK' && !dto.reason?.trim())
          throw new BadRequestException('Nhập nội dung đang vướng');
        data.blockedReason = dto.action === 'BLOCK' ? dto.reason!.trim() : null;
        data.blockedAt = dto.action === 'BLOCK' ? new Date() : null;
      } else if (dto.action === 'DEPENDENCIES') {
        if (task.column.key === 'DONE')
          throw new BadRequestException('Mở lại công việc trước khi đổi phụ thuộc');
        const ids = [...new Set(dto.dependencyIds || [])];
        if (ids.includes(id))
          throw new BadRequestException('Công việc không thể phụ thuộc chính nó');
        for (const parent of ids)
          await requireWorkTaskAccess(
            tx as unknown as PrismaService,
            user.organizationId,
            user,
            parent,
          );
        const edges = await tx.workTaskDependency.findMany({
          where: { organizationId: user.organizationId, taskId: { not: id } },
        });
        const graph = new Map<string, string[]>();
        for (const edge of edges)
          graph.set(edge.taskId, [...(graph.get(edge.taskId) || []), edge.dependsOnTaskId]);
        graph.set(id, ids);
        const visiting = new Set<string>(),
          complete = new Set<string>(),
          stack: Array<{ node: string; exit: boolean }> = [{ node: id, exit: false }];
        while (stack.length) {
          const item = stack.pop()!;
          if (item.exit) {
            visiting.delete(item.node);
            complete.add(item.node);
            continue;
          }
          if (visiting.has(item.node))
            throw new BadRequestException('Quan hệ phụ thuộc tạo vòng lặp');
          if (complete.has(item.node)) continue;
          visiting.add(item.node);
          stack.push({ node: item.node, exit: true });
          for (const parent of graph.get(item.node) || [])
            stack.push({ node: parent, exit: false });
        }
        await tx.workTaskDependency.deleteMany({
          where: { taskId: id, organizationId: user.organizationId },
        });
        if (ids.length)
          await tx.workTaskDependency.createMany({
            data: ids.map((dependsOnTaskId) => ({
              taskId: id,
              dependsOnTaskId,
              organizationId: user.organizationId,
            })),
          });
      }
      const updated = await tx.workTask.updateMany({
        where: {
          id,
          organizationId: user.organizationId,
          version: dto.expectedVersion,
          deletedAt: null,
        },
        data,
      });
      if (!updated.count) throw new ConflictException('Công việc vừa thay đổi. Vui lòng tải lại.');
      await this.audit(tx, user, task, 'WORK_' + dto.action, { reason: dto.reason || null });
      const recipients = await this.participants(tx, task);
      const label =
        dto.action === 'ACCEPT'
          ? 'Đã nhận việc'
          : dto.action === 'DECLINE'
            ? 'Từ chối nhận việc'
            : dto.action === 'BLOCK'
              ? 'Đang vướng'
              : 'Đã xử lý vướng mắc';
      if (!manage)
        await deliverWorkNotification(tx, user.organizationId, recipients, {
          type: 'WORK_' + dto.action,
          title: label + ': ' + task.title,
          body: dto.reason,
          actorId: user.employeeId,
          taskId: id,
          projectId: task.projectId,
          eventKey: 'lifecycle:' + id + ':' + (task.version + 1),
        });
      await emitWorkAutomation(tx, { ...task, version: task.version + 1 }, dto.action);
      return { ok: true, recipients };
    });
  }

  async transition(
    user: AuthUser,
    id: string,
    input: {
      action: 'MOVE' | 'SUBMIT_REVIEW' | 'APPROVE' | 'REQUEST_FIX';
      columnId?: string;
      sortOrder?: number;
      note?: string;
      expectedVersion?: number;
    },
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const seed = await tx.workTask.findFirst({
          where: { id, organizationId: user.organizationId, deletedAt: null },
          select: { projectId: true },
        });
        if (!seed) throw new NotFoundException('Không tìm thấy công việc');
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-board:' + seed.projectId}))`,
        );
        await this.lock(tx, id);
        const task = await requireWorkTaskAccess(
          tx as unknown as PrismaService,
          user.organizationId,
          user,
          id,
        );
        if (task.isArchived || task.project.isArchived)
          throw new BadRequestException('Khôi phục công việc và dự án trước khi chuyển trạng thái');
        let action = input.action;
        const targetKey =
          action === 'SUBMIT_REVIEW'
            ? 'PENDING_REVIEW'
            : action === 'APPROVE'
              ? 'DONE'
              : action === 'REQUEST_FIX'
                ? 'NEEDS_FIX'
                : null;
        const column = await tx.workBoardColumn.findFirst({
          where: {
            projectId: task.projectId,
            ...(targetKey ? { key: targetKey } : { id: input.columnId || '__none__' }),
          },
        });
        if (!column) throw new BadRequestException('Cột không thuộc dự án');
        if (action === 'MOVE' && column.key === 'PENDING_REVIEW') action = 'SUBMIT_REVIEW';
        if (action === 'MOVE' && column.key === 'DONE' && task.column.key === 'PENDING_REVIEW')
          action = 'APPROVE';
        if (action === 'MOVE' && column.key === 'NEEDS_FIX') action = 'REQUEST_FIX';
        const needsReview =
          action === 'APPROVE' ||
          action === 'REQUEST_FIX' ||
          column.key === 'DONE' ||
          task.column.key === 'DONE';
        await requireWorkTaskAccess(
          tx as unknown as PrismaService,
          user.organizationId,
          user,
          id,
          needsReview ? 'review' : 'edit',
        );
        if (action === 'SUBMIT_REVIEW' && !['IN_PROGRESS', 'NEEDS_FIX'].includes(task.column.key))
          throw new BadRequestException('Chỉ gửi duyệt từ Đang làm hoặc Cần sửa');
        if (
          (action === 'APPROVE' || action === 'REQUEST_FIX') &&
          task.column.key !== 'PENDING_REVIEW'
        )
          throw new BadRequestException('Công việc không ở trạng thái Chờ duyệt');
        if (['IN_PROGRESS', 'PENDING_REVIEW', 'DONE'].includes(column.key)) {
          if (['PENDING', 'DECLINED'].includes(task.acceptanceStatus))
            throw new BadRequestException('Người chịu trách nhiệm cần xác nhận nhận việc');
          if (task.blockedReason)
            throw new BadRequestException('Cần xử lý vướng mắc trước khi chuyển trạng thái');
          const blocked = await tx.workTaskDependency.count({
            where: {
              taskId: id,
              organizationId: user.organizationId,
              dependsOn: {
                OR: [{ column: { key: { not: 'DONE' } } }, { deletedAt: { not: null } }],
              },
            },
          });
          if (blocked) throw new BadRequestException('Công việc phụ thuộc chưa hoàn thành');
        }
        if (
          ['PENDING_REVIEW', 'DONE'].includes(column.key) &&
          task.requireChecklistCompletion &&
          task.checklist.some((x) => !x.isDone)
        )
          throw new BadRequestException('Hoàn thành checklist nghiệm thu trước khi gửi duyệt');
        const now = new Date(),
          revision = task.revisionCount + (action === 'REQUEST_FIX' ? 1 : 0);
        const data: Prisma.WorkTaskUncheckedUpdateManyInput = {
          columnId: column.id,
          version: { increment: 1 },
          completedAt: column.key === 'DONE' ? now : null,
        };
        if (column.key === 'DONE') data.progress = 100;
        if (action === 'SUBMIT_REVIEW') {
          data.lastSubmittedById = user.employeeId || null;
          data.lastSubmittedAt = now;
        }
        if (action === 'APPROVE' || action === 'REQUEST_FIX') {
          data.lastReviewedById = user.employeeId || null;
          data.lastReviewedAt = now;
          data.lastReviewNote = input.note?.trim() || null;
          data.lastReviewAction = action;
          data.revisionCount = revision;
        }
        const updated = await tx.workTask.updateMany({
          where: {
            id,
            organizationId: user.organizationId,
            version: input.expectedVersion ?? task.version,
            deletedAt: null,
          },
          data,
        });
        if (!updated.count)
          throw new ConflictException('Công việc vừa thay đổi. Vui lòng tải lại.');
        if (input.sortOrder !== undefined) {
          const siblings = await tx.workTask.findMany({
            where: {
              projectId: task.projectId,
              columnId: column.id,
              deletedAt: null,
              id: { not: id },
            },
            orderBy: { sortOrder: 'asc' },
            select: { id: true },
          });
          const at = Math.max(0, Math.min(input.sortOrder, siblings.length));
          const ordered = [
            ...siblings.slice(0, at).map((x) => x.id),
            id,
            ...siblings.slice(at).map((x) => x.id),
          ];
          for (const [sortOrder, taskId] of ordered.entries())
            await tx.workTask.update({ where: { id: taskId }, data: { sortOrder } });
        }
        await tx.workTaskStatusHistory.create({
          data: {
            organizationId: user.organizationId,
            taskId: id,
            fromColumnKey: task.column.key,
            toColumnKey: column.key,
            fromColumnId: task.columnId,
            toColumnId: column.id,
            action,
            actorId: user.employeeId || null,
            note: input.note?.trim() || null,
          },
        });
        if (action !== 'MOVE')
          await tx.workTaskReviewEvent.create({
            data: {
              organizationId: user.organizationId,
              taskId: id,
              type: action === 'SUBMIT_REVIEW' ? 'SUBMIT' : action,
              submittedById:
                action === 'SUBMIT_REVIEW' ? user.employeeId || null : task.lastSubmittedById,
              reviewedById: action === 'SUBMIT_REVIEW' ? null : user.employeeId || null,
              note: input.note?.trim() || null,
              revisionNumber: revision,
            },
          });
        const recipients = await this.participants(tx, task);
        const label =
          action === 'SUBMIT_REVIEW' ? 'Gửi duyệt' : action === 'APPROVE' ? 'Đã duyệt' : 'Cần sửa';
        if (action !== 'MOVE')
          await deliverWorkNotification(tx, user.organizationId, recipients, {
            type: action === 'APPROVE' ? 'APPROVED' : action,
            title: label + ': ' + task.title,
            body: input.note,
            actorId: user.employeeId,
            taskId: id,
            projectId: task.projectId,
            eventKey: 'transition:' + id + ':' + (task.version + 1),
          });
        await this.audit(tx, user, task, action, { from: task.column.key, to: column.key });
        await emitWorkAutomation(
          tx,
          { ...task, version: task.version + 1 },
          action === 'MOVE' ? 'TASK_MOVED' : action,
        );
        return { recipients, projectId: task.projectId };
      },
      { timeout: 20000 },
    );
  }
}
