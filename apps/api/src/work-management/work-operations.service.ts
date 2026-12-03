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
import { requireWorkAdmin } from './work-automation.service';
import { activeWorkUser } from './work-responsibility.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { WORK_FEATURE_DEFAULTS, WORK_FEATURE_KEYS } from './work-feature-flags';
import { resolveWorkScope, workTaskVisibilityWhere } from './work-management.scope';
import { toCsv } from './work-metrics';
type Db = PrismaService | Prisma.TransactionClient;
@Injectable()
export class WorkOperationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspace: WorkWorkspaceService,
  ) {}
  private reason(value: string) {
    if (typeof value !== 'string' || value.trim().length < 10 || value.length > 1000)
      throw new BadRequestException('Cần lý do từ 10 đến 1000 ký tự');
    return value.trim();
  }
  private audit(
    tx: Prisma.TransactionClient,
    user: AuthUser,
    action: string,
    id: string,
    metadata: Prisma.InputJsonValue,
  ) {
    return tx.workAuditLog.create({
      data: {
        organizationId: user.organizationId,
        actorId: user.employeeId || null,
        action,
        entityType: 'WorkOperations',
        entityId: id,
        metadata,
      },
    });
  }
  async overview(user: AuthUser) {
    await requireWorkAdmin(this.prisma, user);
    const month = new Date().toISOString().slice(0, 7),
      scope = await resolveWorkScope(this.prisma, user.organizationId, user),
      tasks = {
        organizationId: user.organizationId,
        deletedAt: null,
        ...workTaskVisibilityWhere(scope, user),
      };
    const [
      settings,
      jobs,
      ai,
      stale,
      capacity,
      projects,
      count,
      primary,
      criteria,
      policy,
      automation,
      integrations,
      schedules,
    ] = await Promise.all([
      this.prisma.workWorkspaceSettings.findUnique({
        where: { organizationId: user.organizationId },
      }),
      this.prisma.workOutbox.groupBy({
        by: ['kind', 'status'],
        where: { organizationId: user.organizationId },
        _count: { _all: true },
      }),
      this.prisma.workAiRequest.groupBy({
        by: ['purpose', 'status'],
        where: { organizationId: user.organizationId, month },
        _sum: { reservedCredits: true, chargedCredits: true },
        _count: { _all: true },
      }),
      this.prisma.workAiRequest.findMany({
        where: {
          organizationId: user.organizationId,
          status: 'RUNNING',
          createdAt: { lt: new Date(Date.now() - 300000) },
        },
        select: { id: true, userId: true, purpose: true, reservedCredits: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
        take: 20,
      }),
      this.workspace.capacity(user),
      this.prisma.workProject.count({
        where: { organizationId: user.organizationId, isArchived: false },
      }),
      this.prisma.workTask.count({ where: tasks }),
      this.prisma.workTask.count({ where: { AND: [tasks, { primaryAssigneeId: { not: null } }] } }),
      this.prisma.workTask.count({
        where: { AND: [tasks, { completionCriteria: { not: null } }] },
      }),
      this.prisma.workAiPolicy.findUnique({
        where: { organizationId: user.organizationId },
        select: { enabled: true, monthlyCredits: true, memberMonthlyCredits: true },
      }),
      this.prisma.workAutomationRule.count({
        where: { organizationId: user.organizationId, enabled: true },
      }),
      this.prisma.workIntegrationRule.count({
        where: { organizationId: user.organizationId, enabled: true },
      }),
      this.prisma.workReportSchedule.count({
        where: { organizationId: user.organizationId, enabled: true },
      }),
    ]);
    return {
      settings: {
        version: settings?.version || 0,
        flags: { ...WORK_FEATURE_DEFAULTS, ...((settings?.flags as object) || {}) },
      },
      jobs,
      ai: {
        month,
        usage: ai,
        policy,
        staleRequests: stale,
        unknownProviderResultsRequireReview: true,
      },
      capacity,
      onboarding: {
        projects,
        visibleTasks: count,
        withPrimary: primary,
        withCriteria: criteria,
        enabledAutomations: automation,
        enabledIntegrations: integrations,
        enabledReportSchedules: schedules,
      },
    };
  }
  async flags(
    user: AuthUser,
    input: { expectedVersion: number; flags: Record<string, boolean>; reason: string },
  ) {
    await requireWorkAdmin(this.prisma, user);
    const reason = this.reason(input.reason);
    if (
      !Number.isInteger(input.expectedVersion) ||
      input.expectedVersion < 0 ||
      !input.flags ||
      Array.isArray(input.flags) ||
      Object.entries(input.flags).some(
        ([k, v]) =>
          !WORK_FEATURE_KEYS.includes(k as (typeof WORK_FEATURE_KEYS)[number]) ||
          typeof v !== 'boolean',
      )
    )
      throw new BadRequestException('Công tắc không hợp lệ');
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-settings:' + user.organizationId}))`,
      );
      const old = await tx.workWorkspaceSettings.findUnique({
        where: { organizationId: user.organizationId },
      });
      if ((old?.version || 0) !== input.expectedVersion)
        throw new ConflictException('Cấu hình đã thay đổi');
      const flags = { ...WORK_FEATURE_DEFAULTS, ...((old?.flags as object) || {}), ...input.flags };
      const row = await tx.workWorkspaceSettings.upsert({
        where: { organizationId: user.organizationId },
        create: { organizationId: user.organizationId, flags },
        update: { flags, version: { increment: 1 } },
      });
      await this.audit(tx, user, 'WORK_FEATURE_FLAGS', user.organizationId, {
        reason,
        flags,
        version: row.version,
      });
      return row;
    });
  }
  async jobs(user: AuthUser, input: { afterId?: string; limit?: number; status?: string } = {}) {
    await requireWorkAdmin(this.prisma, user);
    const limit = input.limit ?? 50;
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100 ||
      (input.status &&
        !['PENDING', 'PROCESSING', 'DONE', 'FAILED', 'CANCELLED'].includes(input.status))
    )
      throw new BadRequestException('Bộ lọc tác vụ không hợp lệ');
    const rows = await this.prisma.workOutbox.findMany({
      where: {
        organizationId: user.organizationId,
        ...(input.status ? { status: input.status } : {}),
        ...(input.afterId ? { id: { gt: input.afterId } } : {}),
      },
      select: {
        id: true,
        kind: true,
        status: true,
        attempts: true,
        nextAttemptAt: true,
        lastErrorCode: true,
        createdAt: true,
      },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
    return {
      items: rows.slice(0, limit),
      nextCursor: rows.length > limit ? rows[limit - 1]!.id : null,
    };
  }
  async retry(user: AuthUser, id: string, reasonInput: string) {
    await requireWorkAdmin(this.prisma, user);
    const reason = this.reason(reasonInput);
    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.workOutbox.updateMany({
        where: { id, organizationId: user.organizationId, status: { in: ['FAILED', 'CANCELLED'] } },
        data: {
          status: 'PENDING',
          attempts: 0,
          nextAttemptAt: new Date(),
          lockedUntil: null,
          lockToken: null,
          lastErrorCode: null,
        },
      });
      if (!changed.count)
        throw new ConflictException('Chỉ thử lại tác vụ lỗi hoặc đã hủy, trong đúng không gian');
      await this.audit(tx, user, 'WORK_JOB_RETRY', id, { reason });
      return { ok: true };
    });
  }
  private async ownerAvailable(
    db: Db,
    org: string,
    userId: string | null,
    employeeId: string | null,
  ) {
    let id = userId;
    if (!id && employeeId) {
      const m = await db.organizationMembership.findFirst({
          where: { organizationId: org, employeeId },
          select: { userId: true },
        }),
        u = await db.user.findFirst({
          where: { organizationId: org, employeeId },
          select: { id: true },
        });
      id = m?.userId || u?.id || null;
    }
    if (!id) return false;
    try {
      const { account, membership } = await activeWorkUser(db, org, id);
      const employee =
        membership?.employeeId || (account.organizationId === org ? account.employeeId : null);
      if (
        employee &&
        !(await db.employee.count({ where: { id: employee, organizationId: org, isActive: true } }))
      )
        return false;
      return true;
    } catch (e) {
      if (e instanceof ForbiddenException || e instanceof BadRequestException) return false;
      throw e;
    }
  }
  async orphans(user: AuthUser, input: { afterId?: string; limit?: number } = {}) {
    await requireWorkAdmin(this.prisma, user);
    const limit = input.limit ?? 25;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50)
      throw new BadRequestException('Giới hạn không hợp lệ');
    const items: Array<{
        id: string;
        kind: string;
        label: string;
        version?: number;
        updatedAt?: Date;
      }> = [],
      owners = new Map<string, boolean>();
    let cursor = input.afterId,
      more = false;
    const scope = await resolveWorkScope(this.prisma, user.organizationId, user);
    while (items.length < limit) {
      const page = await this.prisma.workTask.findMany({
        where: {
          organizationId: user.organizationId,
          deletedAt: null,
          ...(cursor ? { id: { gt: cursor } } : {}),
        },
        select: {
          id: true,
          title: true,
          ownerUserId: true,
          createdById: true,
          version: true,
          project: { select: { name: true } },
        },
        orderBy: { id: 'asc' },
        take: 100,
      });
      for (const task of page) {
        cursor = task.id;
        const key = task.ownerUserId || task.createdById || 'none';
        let active = owners.get(key);
        if (active === undefined) {
          active = await this.ownerAvailable(
            this.prisma,
            user.organizationId,
            task.ownerUserId,
            task.createdById,
          );
          owners.set(key, active);
        }
        if (!active) {
          const visible = await this.prisma.workTask.count({
            where: {
              id: task.id,
              organizationId: user.organizationId,
              ...workTaskVisibilityWhere(scope, user),
            },
          });
          items.push({
            id: task.id,
            kind: 'TASK',
            label: (visible ? task.title : 'Công việc bị hạn chế') + ' · ' + task.project.name,
            version: task.version,
          });
          if (items.length === limit) {
            more = true;
            break;
          }
        }
      }
      if (items.length === limit || page.length < 100) break;
    }
    const projects = await this.prisma.workProject.findMany({
      where: { organizationId: user.organizationId },
      select: { id: true, name: true, ownerUserId: true, createdById: true, updatedAt: true },
      orderBy: { id: 'asc' },
    });
    const projectItems = [];
    for (const p of projects) {
      const key = p.ownerUserId || p.createdById || 'none';
      let active = owners.get(key);
      if (active === undefined) {
        active = await this.ownerAvailable(
          this.prisma,
          user.organizationId,
          p.ownerUserId,
          p.createdById,
        );
        owners.set(key, active);
      }
      if (!active)
        projectItems.push({ id: p.id, kind: 'PROJECT', label: p.name, updatedAt: p.updatedAt });
    }
    return { items, projects: projectItems, nextCursor: more ? cursor : null };
  }
  async recover(
    user: AuthUser,
    kind: 'TASK' | 'PROJECT',
    id: string,
    input: {
      newOwnerUserId: string;
      expectedVersion?: number;
      expectedUpdatedAt?: string;
      reason: string;
    },
  ) {
    await requireWorkAdmin(this.prisma, user);
    const reason = this.reason(input.reason),
      next = await this.workspace.resolveContext(
        { id: input.newOwnerUserId } as AuthUser,
        user.organizationId,
      );
    if (
      !['OWNER', 'SUPER_ADMIN'].includes(next.role) &&
      !next.permissions?.includes('work.task.write')
    )
      throw new BadRequestException('Chủ mới cần có quyền ghi công việc');
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${(kind === 'TASK' ? 'work-task:' : 'work-project:') + id}))`,
      );
      await activeWorkUser(tx, user.organizationId, input.newOwnerUserId);
      if (kind === 'TASK') {
        const task = await tx.workTask.findFirst({
          where: { id, organizationId: user.organizationId, deletedAt: null },
        });
        if (!task) throw new NotFoundException();
        if (await this.ownerAvailable(tx, user.organizationId, task.ownerUserId, task.createdById))
          throw new ForbiddenException(
            'Chủ hiện tại vẫn hoạt động; cần bàn giao theo quyền của chủ công việc',
          );
        const changed = await tx.workTask.updateMany({
          where: { id, organizationId: user.organizationId, version: input.expectedVersion ?? -1 },
          data: { ownerUserId: next.id, version: { increment: 1 } },
        });
        if (!changed.count) throw new ConflictException('Công việc đã thay đổi');
        if (task.ownerUserId)
          await tx.workTaskAccess.updateMany({
            where: { taskId: id, userId: task.ownerUserId },
            data: { level: 'NONE', canDeleteFiles: false },
          });
        await tx.workWorkspaceInvitation.updateMany({
          where: { taskId: id, status: 'PENDING' },
          data: { status: 'REVOKED', pendingKey: null },
        });
        await this.audit(tx, user, 'ORPHAN_TASK_OWNER_RECOVERY', id, {
          reason,
          previousOwnerUserId: task.ownerUserId,
          newOwnerUserId: next.id,
        });
        await tx.workNotification.createMany({
          skipDuplicates: true,
          data: [
            {
              organizationId: user.organizationId,
              recipientUserId: next.id,
              recipientId: next.employeeId || null,
              eventKey: `owner-recovery:${id}:${task.version + 1}`,
              taskId: id,
              projectId: task.projectId,
              type: 'OWNER_RECOVERED',
              title: 'Được bàn giao quyền quản lý công việc',
              body: task.title,
            },
          ],
        });
        return { ok: true };
      }
      const project = await tx.workProject.findFirst({
        where: { id, organizationId: user.organizationId },
      });
      if (!project) throw new NotFoundException();
      if (
        await this.ownerAvailable(tx, user.organizationId, project.ownerUserId, project.createdById)
      )
        throw new ForbiddenException('Chủ dự án hiện tại vẫn hoạt động');
      const expected = new Date(input.expectedUpdatedAt || '');
      if (!Number.isFinite(+expected))
        throw new BadRequestException('Cần phiên bản thời gian của dự án');
      const changed = await tx.workProject.updateMany({
        where: { id, organizationId: user.organizationId, updatedAt: expected },
        data: { ownerUserId: next.id },
      });
      if (!changed.count) throw new ConflictException('Dự án đã thay đổi');
      await tx.workWorkspaceInvitation.updateMany({
        where: { projectId: id, status: 'PENDING' },
        data: { status: 'REVOKED', pendingKey: null },
      });
      await this.audit(tx, user, 'ORPHAN_PROJECT_OWNER_RECOVERY', id, {
        reason,
        previousOwnerUserId: project.ownerUserId,
        newOwnerUserId: next.id,
      });
      return { ok: true };
    });
    return result;
  }
  async exportTasks(user: AuthUser) {
    await requireWorkAdmin(this.prisma, user);
    const scope = await resolveWorkScope(this.prisma, user.organizationId, user),
      rows: Array<Record<string, unknown>> = [];
    let cursor: string | undefined;
    while (true) {
      const page = await this.prisma.workTask.findMany({
        where: {
          organizationId: user.organizationId,
          deletedAt: null,
          ...workTaskVisibilityWhere(scope, user),
          ...(cursor ? { id: { gt: cursor } } : {}),
        },
        select: {
          id: true,
          title: true,
          projectId: true,
          priority: true,
          deadline: true,
          primaryAssigneeId: true,
          ownerUserId: true,
          version: true,
          column: { select: { key: true } },
        },
        orderBy: { id: 'asc' },
        take: 500,
      });
      for (const t of page)
        rows.push({
          id: t.id,
          title: t.title,
          projectId: t.projectId,
          status: t.column.key,
          priority: t.priority,
          deadline: t.deadline?.toISOString().slice(0, 10) || '',
          primaryAssigneeId: t.primaryAssigneeId || '',
          ownerUserId: t.ownerUserId || '',
          version: t.version,
        });
      if (page.length < 500) break;
      cursor = page.at(-1)!.id;
    }
    await this.prisma.$transaction((tx) =>
      this.audit(tx, user, 'WORK_EXPORT_TASKS', user.organizationId, { rows: rows.length }),
    );
    return {
      contentType: 'text/csv; charset=utf-8',
      filename: 'work-tasks.csv',
      body: toCsv(rows, [
        'id',
        'title',
        'projectId',
        'status',
        'priority',
        'deadline',
        'primaryAssigneeId',
        'ownerUserId',
        'version',
      ]),
    };
  }
}
