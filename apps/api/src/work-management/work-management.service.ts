import { requireWorkTaskAccess, requireWorkProjectAccess, workCapabilities } from './work-access';
import { emitWorkAutomation } from './work-events';
import { activeWorkUser } from './work-responsibility.service';
import { emitWorkAssignment } from './work-events';
import { allWorkPages } from './work-pagination';
import type { WorkTaskPageDto } from './dto/work-pagination.dto';
import type { SetWorkTaskAccessDto, ToggleWorkChecklistDto } from './dto/work-access.dto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import {
  WORK_COLUMN_KEYS,
  WORK_NOTIFICATION_TYPES,
  WORK_PRIORITIES,
  DEFAULT_WORK_COLUMNS,
} from './work-management.constants';
import {
  isWorkOrgWideRole,
  resolveWorkScope,
  workTaskVisibilityWhere,
} from './work-management.scope';
import type {
  CreateWorkProjectDto,
  CreateWorkTaskDto,
  MoveWorkTaskDto,
  UpdateWorkProjectDto,
  UpdateWorkTaskDto,
  WorkTaskQueryDto,
} from './dto/work-management.dto';
import { WorkCollabService } from './work-collab.service';
import { WorkLifecycleService } from './work-lifecycle.service';

const taskInclude = {
  column: true,
  project: { include: { access: true } },
  access: true,
  assigner: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true } },
  lastSubmittedBy: { select: { id: true, name: true } },
  lastReviewedBy: { select: { id: true, name: true } },
  assignees: {
    include: { employee: { select: { id: true, name: true } } },
  },
  watchers: {
    include: { employee: { select: { id: true, name: true } } },
  },
  checklist: { orderBy: { sortOrder: 'asc' as const } },
  _count: {
    select: {
      comments: { where: { deletedAt: null } },
    },
  },
} satisfies Prisma.WorkTaskInclude;

@Injectable()
export class WorkManagementService {
  private readonly logger = new Logger(WorkManagementService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly collab: WorkCollabService,
    @Optional() private readonly lifecycle?: WorkLifecycleService,
  ) {}

  // ── Projects ─────────────────────────────────────────────────────────────

  async listProjects(organizationId: string, user: AuthUser, includeArchived = false) {
    const scope = await resolveWorkScope(this.prisma, organizationId, user);
    const visibility = workTaskVisibilityWhere(scope, user);
    return this.prisma.workProject.findMany({
      where: {
        organizationId,
        ...(includeArchived ? {} : { isArchived: false }),
        ...(!isWorkOrgWideRole(user.role)
          ? {
              OR: [
                { ownerUserId: user.id },
                { access: { some: { userId: user.id, level: { in: ['VIEW', 'EDIT'] } } } },
                { tasks: { some: { deletedAt: null, ...visibility } } },
              ],
            }
          : {}),
      },
      include: {
        columns: { orderBy: { sortOrder: 'asc' } },
        _count: {
          select: {
            tasks: { where: { deletedAt: null, isArchived: false, ...visibility } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getProject(organizationId: string, user: AuthUser, projectId: string) {
    const scope = await resolveWorkScope(this.prisma, organizationId, user);
    const project = await this.prisma.workProject.findFirst({
      where: { id: projectId, organizationId },
      include: {
        columns: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!project) throw new NotFoundException('Không tìm thấy dự án');

    const canOpen =
      isWorkOrgWideRole(user.role) ||
      project.ownerUserId === user.id ||
      (await this.prisma.workProjectAccess.count({
        where: { projectId, userId: user.id, level: { in: ['VIEW', 'EDIT'] } },
      })) > 0 ||
      (await this.prisma.workTask.count({
        where: {
          projectId,
          organizationId,
          deletedAt: null,
          ...workTaskVisibilityWhere(scope, user),
        },
      })) > 0;
    if (!canOpen) throw new ForbiddenException('Không có quyền truy cập dự án');
    // Migrate legacy default name 'Đang làm' -> 'Làm việc' while preserving custom names
    const legacyCol = project.columns.find((c) => c.key === 'IN_PROGRESS' && c.name === 'Đang làm');
    if (legacyCol) legacyCol.name = 'Làm việc';

    const visibility = workTaskVisibilityWhere(scope, user);
    const tasks = await allWorkPages((after) =>
      this.prisma.workTask.findMany({
        where: {
          AND: [
            {
              organizationId,
              projectId,
              deletedAt: null,
              isArchived: false,
              ...visibility,
            },
            ...(after ? [{ id: { gt: after } }] : []),
          ],
        },
        include: taskInclude,
        orderBy: { id: 'asc' },
        take: 500,
      }),
    );
    tasks.sort(
      (a, b) =>
        a.columnId.localeCompare(b.columnId) ||
        a.sortOrder - b.sortOrder ||
        +a.createdAt - +b.createdAt,
    );

    return {
      ...project,
      tasks: tasks.map((t) => this.serializeTask(t, user)),
    };
  }

  async createProject(organizationId: string, user: AuthUser, dto: CreateWorkProjectDto) {
    if (!organizationId?.trim()) {
      throw new BadRequestException('Thiếu organization — đăng nhập lại.');
    }
    const name = dto.name?.trim();
    if (!name) throw new BadRequestException('Tên dự án không được để trống');

    try {
      return await this.createProjectRecord(organizationId, user, dto, name);
    } catch (err) {
      let activeErr: unknown = err;
      if (this.isMissingWorkCustomFieldColumn(err)) {
        await this.patchWorkCustomFieldColumns();
        try {
          return await this.createProjectRecord(organizationId, user, dto, name);
        } catch (retryErr) {
          activeErr = retryErr;
        }
      }
      const code =
        activeErr && typeof activeErr === 'object' && 'code' in activeErr
          ? String((activeErr as { code: unknown }).code)
          : '';
      const msg = activeErr instanceof Error ? activeErr.message : String(activeErr);
      this.logger.error(`createProject failed org=${organizationId} code=${code} ${msg}`);
      if (code === 'P2021' || /relation.*work_projects.*does not exist/i.test(msg)) {
        throw new ServiceUnavailableException(
          'Module Quản lý công việc chưa được cài trên database. Chạy migration work_management hoặc liên hệ quản trị.',
        );
      }
      if (code === 'P2022' || /custom_field_defs/i.test(msg)) {
        throw new ServiceUnavailableException(
          'Database thiếu cột work_projects.custom_field_defs. Khởi động lại API (tự sửa) hoặc chạy pnpm db:migrate:deploy.',
        );
      }
      throw new InternalServerErrorException(
        process.env.NODE_ENV === 'production'
          ? 'Không tạo được dự án. Vui lòng thử lại sau ít phút.'
          : `Không tạo được dự án: ${msg}`,
      );
    }
  }

  private async createProjectRecord(
    organizationId: string,
    user: AuthUser,
    dto: CreateWorkProjectDto,
    name: string,
  ) {
    return this.prisma.workProject.create({
      data: {
        organizationId,
        name,
        description: dto.description?.trim() || null,
        createdById: user.employeeId || null,
        ownerUserId: user.id,
        ...(dto.customFieldDefs?.length
          ? { customFieldDefs: dto.customFieldDefs as unknown as Prisma.InputJsonValue }
          : {}),
        columns: {
          create: DEFAULT_WORK_COLUMNS.map((c) => ({
            key: c.key,
            name: c.name,
            sortOrder: c.sortOrder,
          })),
        },
      },
      include: { columns: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  private isMissingWorkCustomFieldColumn(err: unknown): boolean {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    const msg = err instanceof Error ? err.message : String(err);
    return (
      code === 'P2022' || /column.*custom_field/i.test(msg) || /column.*custom_fields/i.test(msg)
    );
  }

  private async patchWorkCustomFieldColumns() {
    await this.prisma.$executeRawUnsafe(`
      ALTER TABLE "work_projects"
        ADD COLUMN IF NOT EXISTS "custom_field_defs" JSONB DEFAULT '[]'::jsonb;
    `);
    await this.prisma.$executeRawUnsafe(`
      ALTER TABLE "work_tasks"
        ADD COLUMN IF NOT EXISTS "custom_fields" JSONB DEFAULT '{}'::jsonb;
    `);
  }

  async updateProject(
    organizationId: string,
    user: AuthUser,
    projectId: string,
    dto: UpdateWorkProjectDto,
  ) {
    if (dto.name !== undefined && !dto.name.trim())
      throw new BadRequestException('Tên dự án không được để trống');
    await requireWorkProjectAccess(this.prisma, organizationId, user, projectId, true, true);
    return this.prisma.workProject.update({
      where: { id: projectId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.isArchived !== undefined ? { isArchived: dto.isArchived } : {}),
        ...(dto.customFieldDefs !== undefined
          ? { customFieldDefs: dto.customFieldDefs as unknown as Prisma.InputJsonValue }
          : {}),
      },
      include: { columns: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  // ── Columns ──────────────────────────────────────────────────────────────

  async renameColumn(organizationId: string, user: AuthUser, columnId: string, name: string) {
    if (!name.trim()) throw new BadRequestException('Tên cột không được để trống');
    const col = await this.prisma.workBoardColumn.findFirst({
      where: { id: columnId, project: { organizationId } },
    });
    if (!col) throw new NotFoundException('Không tìm thấy cột');
    await requireWorkProjectAccess(this.prisma, organizationId, user, col.projectId, true, true);
    return this.prisma.workBoardColumn.update({
      where: { id: columnId },
      data: { name: name.trim() },
    });
  }

  // ── Tasks ────────────────────────────────────────────────────────────────

  async listTasks(organizationId: string, user: AuthUser, query: WorkTaskQueryDto) {
    const scope = await resolveWorkScope(this.prisma, organizationId, user);
    const visibility = workTaskVisibilityWhere(scope, user);

    const where: Prisma.WorkTaskWhereInput = {
      organizationId,
      deletedAt: null,
      ...(query.includeArchived ? {} : { isArchived: false }),
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.label ? { labels: { has: query.label } } : {}),
      ...(query.assigneeId ? { assignees: { some: { employeeId: query.assigneeId } } } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...visibility,
    };

    const tasks = await allWorkPages((after) =>
      this.prisma.workTask.findMany({
        where: { AND: [where, ...(after ? [{ id: { gt: after } }] : [])] },
        include: taskInclude,
        orderBy: { id: 'asc' },
        take: 500,
      }),
    );
    tasks.sort((a, b) => a.sortOrder - b.sortOrder || +b.updatedAt - +a.updatedAt);
    return tasks.map((t) => this.serializeTask(t, user));
  }

  async getTask(organizationId: string, user: AuthUser, taskId: string) {
    await resolveWorkScope(this.prisma, organizationId, user);
    const task = await this.prisma.workTask.findFirst({
      where: { id: taskId, organizationId, deletedAt: null },
      include: taskInclude,
    });
    if (!task) throw new NotFoundException('Không tìm thấy công việc');
    await requireWorkTaskAccess(this.prisma, organizationId, user, taskId);
    return this.serializeTask(task, user);
  }
  async taskPage(organizationId: string, user: AuthUser, query: WorkTaskPageDto) {
    const limit = query.limit ?? 50;
    if (!Number.isInteger(limit) || limit < 1 || limit > 200)
      throw new BadRequestException('Mỗi trang từ 1 đến 200 công việc');
    if (query.afterId && !query.snapshotAt)
      throw new BadRequestException('Trang tiếp theo cần mốc dữ liệu');
    const snapshot = query.snapshotAt ? new Date(query.snapshotAt) : new Date();
    if (!Number.isFinite(+snapshot) || +snapshot > Date.now() + 60000)
      throw new BadRequestException('Mốc dữ liệu không hợp lệ');
    const scope = await resolveWorkScope(this.prisma, organizationId, user),
      base: Prisma.WorkTaskWhereInput = {
        organizationId,
        deletedAt: null,
        createdAt: { lte: snapshot },
        ...(query.includeArchived ? {} : { isArchived: false }),
        ...(query.projectId ? { projectId: query.projectId } : {}),
        ...(query.priority ? { priority: query.priority } : {}),
        ...(query.label ? { labels: { has: query.label } } : {}),
        ...(query.assigneeId ? { assignees: { some: { employeeId: query.assigneeId } } } : {}),
        ...(query.columnKey ? { column: { key: query.columnKey } } : {}),
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: 'insensitive' } },
                { description: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      where: Prisma.WorkTaskWhereInput = { AND: [base, workTaskVisibilityWhere(scope, user)] };
    const [total, rows] = await Promise.all([
      this.prisma.workTask.count({ where }),
      this.prisma.workTask.findMany({
        where: { AND: [where, ...(query.afterId ? [{ id: { gt: query.afterId } }] : [])] },
        include: taskInclude,
        orderBy: { id: 'asc' },
        take: limit + 1,
      }),
    ]);
    return {
      items: rows.slice(0, limit).map((t) => this.serializeTask(t, user)),
      total,
      nextCursor: rows.length > limit ? rows[limit - 1]!.id : null,
      snapshotAt: snapshot.toISOString(),
      limit,
    };
  }

  async createTask(
    organizationId: string,
    user: AuthUser,
    dto: CreateWorkTaskDto,
    operationKey?: string,
  ) {
    if (operationKey && operationKey.length > 180)
      throw new BadRequestException('Mã thao tác quá dài');
    this.validateTaskInput(dto);
    const project = await requireWorkProjectAccess(
      this.prisma,
      organizationId,
      user,
      dto.projectId,
      true,
    );
    const columns = await this.prisma.workBoardColumn.findMany({
      where: { projectId: project.id },
      orderBy: { sortOrder: 'asc' },
    });
    if (!columns.length) throw new BadRequestException('Dự án chưa có cột Kanban');

    let columnId = dto.columnId;
    if (columnId) {
      if (!columns.some((c) => c.id === columnId)) {
        throw new BadRequestException('Cột không thuộc dự án');
      }
    } else {
      columnId = columns[0]!.id;
    }

    const priority = this.normalizePriority(dto.priority);
    const maxOrder = await this.prisma.workTask.aggregate({
      where: { columnId, deletedAt: null },
      _max: { sortOrder: true },
    });
    const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

    const customFieldDefs = ((project as any).customFieldDefs ?? []) as Array<{
      id: string;
      name: string;
      type: string;
      required?: boolean;
      options?: string[];
    }>;
    if (customFieldDefs.length > 0) {
      this.validateCustomFields(customFieldDefs, dto.customFields ?? {});
    }

    const assigneeIds = dto.assigneeIds ?? [];
    if (dto.primaryAssigneeId && !assigneeIds.includes(dto.primaryAssigneeId))
      throw new BadRequestException('Người phụ trách chính phải có trong người được giao');
    if (dto.requireAcceptance && !(dto.primaryAssigneeId || assigneeIds.length === 1))
      throw new BadRequestException('Cần một người phụ trách chính để yêu cầu nhận việc');
    if (dto.reviewerUserId) await activeWorkUser(this.prisma, organizationId, dto.reviewerUserId);
    const watcherIds = dto.watcherIds ?? [];
    await this.assertEmployeesInOrg(organizationId, [
      ...(dto.assignerId ? [dto.assignerId] : []),
      ...assigneeIds,
      ...watcherIds,
      ...this.checklistAssigneeIds(dto.checklist),
    ]);

    const targets = [...new Set([...assigneeIds, ...this.checklistAssigneeIds(dto.checklist)])];
    const task = await this.prisma.$transaction(async (tx) => {
      if (operationKey) {
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-operation:' + organizationId + ':' + operationKey}))`,
        );
        const old = await tx.workTask.findUnique({
          where: { organizationId_operationKey: { organizationId, operationKey } },
          include: taskInclude,
        });
        if (old) {
          if (old.ownerUserId !== user.id || old.projectId !== dto.projectId)
            throw new ForbiddenException('Mã thao tác không thuộc phạm vi này');
          if (old.deletedAt)
            throw new ConflictException(
              'Công việc của thao tác này đã bị xóa; cần kiểm tra trước khi tạo lại',
            );
          return old;
        }
      }
      const task = await tx.workTask.create({
        data: {
          operationKey,
          estimatedMinutes: dto.estimatedMinutes,
          completionCriteria: dto.completionCriteria?.trim() || null,
          requireChecklistCompletion: dto.requireChecklistCompletion || false,
          primaryAssigneeId:
            dto.primaryAssigneeId || (assigneeIds.length === 1 ? assigneeIds[0] : null),
          reviewerUserId: dto.reviewerUserId || null,
          acceptanceStatus: dto.requireAcceptance ? 'PENDING' : 'NOT_REQUIRED',
          organizationId,
          projectId: project.id,
          columnId,
          title: dto.title.trim(),
          description: dto.description?.trim() || null,
          assignerId: dto.assignerId ?? user.employeeId ?? null,
          createdById: user.employeeId || null,
          ownerUserId: user.id,
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          deadline: dto.deadline ? new Date(dto.deadline) : null,
          priority,
          labels: dto.labels ?? [],
          progress: dto.progress ?? 0,
          sortOrder,
          customFields: (dto.customFields ?? {}) as Prisma.InputJsonValue,
          assignees: {
            create: assigneeIds.map((employeeId) => ({ employeeId })),
          },
          watchers: {
            create: watcherIds.map((employeeId) => ({ employeeId })),
          },
          checklist: {
            create: (dto.checklist ?? []).map((c, i) => ({
              title: c.title.trim(),
              isDone: c.isDone ?? false,
              sortOrder: c.sortOrder ?? i,
              ...this.checklistItemExtras(c),
            })),
          },
        },
        include: taskInclude,
      });
      await this.collab.notify(
        organizationId,
        targets,
        {
          type: WORK_NOTIFICATION_TYPES.TASK_ASSIGNED,
          title: 'Được giao việc: ' + task.title,
          body: 'Bạn được giao công việc hoặc hạng mục',
          actorId: user.employeeId,
          taskId: task.id,
          projectId: task.projectId,
        },
        tx,
      );
      await emitWorkAutomation(tx, task, 'TASK_CREATED');
      await emitWorkAssignment(tx, task);
      await tx.workTaskStatusHistory.create({
        data: {
          organizationId,
          taskId: task.id,
          toColumnId: task.column.id,
          toColumnKey: task.column.key,
          action: 'MOVE',
          actorId: user.employeeId || null,
        },
      });
      return task;
    });
    await this.collab.invalidateInbox(organizationId, targets);

    return this.serializeTask(task, user);
  }

  async updateTask(organizationId: string, user: AuthUser, taskId: string, dto: UpdateWorkTaskDto) {
    const existing = await requireWorkTaskAccess(this.prisma, organizationId, user, taskId, 'edit');
    const owner = existing.capabilities.manageChecklist;
    if (
      !owner &&
      (dto.assigneeIds !== undefined ||
        dto.watcherIds !== undefined ||
        dto.assignerId !== undefined ||
        dto.isArchived !== undefined)
    )
      throw new ForbiddenException(
        'Chỉ người giao việc được quản lý thành viên, người giao và lưu trữ',
      );
    this.validateTaskInput({
      ...dto,
      startDate: dto.startDate !== undefined ? dto.startDate : existing.startDate?.toISOString(),
      deadline: dto.deadline !== undefined ? dto.deadline : existing.deadline?.toISOString(),
    });
    if (dto.checklist !== undefined) {
      if (!owner)
        throw new ForbiddenException(
          'Chỉ người giao việc được thêm, xóa hoặc đổi cấu trúc hạng mục',
        );
      if (dto.expectedVersion === undefined)
        throw new ConflictException('Tải lại công việc trước khi lưu danh sách');
      const ids = dto.checklist.flatMap((c) => (c.id ? [c.id] : []));
      if (
        new Set(ids).size !== ids.length ||
        ids.some((id) => !existing.checklist.some((c) => c.id === id))
      )
        throw new BadRequestException('ID hạng mục không hợp lệ');
    }
    await this.assertEmployeesInOrg(organizationId, [
      ...(dto.assigneeIds || []),
      ...(dto.watcherIds || []),
      ...(dto.assignerId ? [dto.assignerId] : []),
      ...this.checklistAssigneeIds(dto.checklist),
    ]);
    if (dto.customFields !== undefined)
      this.validateCustomFields(existing.project.customFieldDefs as any, dto.customFields);
    const previous = new Set([
      ...existing.assignees.map((a) => a.employeeId),
      ...this.checklistAssigneeIds(existing.checklist),
    ]);
    const newIds = [
      ...new Set([...(dto.assigneeIds || []), ...this.checklistAssigneeIds(dto.checklist)]),
    ].filter((id) => !previous.has(id));
    const task = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.workTask.updateMany({
        where: {
          id: taskId,
          organizationId,
          version: dto.expectedVersion ?? existing.version,
          deletedAt: null,
        },
        data: { version: { increment: 1 } },
      });
      if (!changed.count)
        throw new ConflictException('Công việc vừa được người khác cập nhật. Vui lòng tải lại.');
      if (dto.checklist !== undefined) {
        await tx.workChecklistItem.deleteMany({
          where: { taskId, id: { notIn: dto.checklist.flatMap((c) => (c.id ? [c.id] : [])) } },
        });
        for (const [i, c] of dto.checklist.entries()) {
          const data = {
            title: c.title.trim(),
            isDone: c.isDone ?? false,
            sortOrder: c.sortOrder ?? i,
            ...this.checklistItemExtras(c),
          };
          if (c.id) await tx.workChecklistItem.update({ where: { id: c.id }, data });
          else await tx.workChecklistItem.create({ data: { taskId, ...data } });
        }
      }
      const saved = await tx.workTask.update({
        where: { id: taskId },
        data: {
          ...(dto.assigneeIds !== undefined &&
          existing.primaryAssigneeId &&
          !dto.assigneeIds.includes(existing.primaryAssigneeId)
            ? {
                primaryAssigneeId: dto.assigneeIds.length === 1 ? dto.assigneeIds[0] : null,
                ...(existing.acceptanceStatus !== 'NOT_REQUIRED'
                  ? {
                      acceptanceStatus: 'PENDING',
                      acceptedAt: null,
                      acceptedByUserId: null,
                      acceptanceNote: null,
                    }
                  : {}),
              }
            : {}),
          ...(dto.assigneeIds !== undefined
            ? {
                assignees: {
                  deleteMany: {},
                  create: dto.assigneeIds.map((employeeId) => ({ employeeId })),
                },
              }
            : {}),
          ...(dto.watcherIds !== undefined
            ? {
                watchers: {
                  deleteMany: {},
                  create: dto.watcherIds.map((employeeId) => ({ employeeId })),
                },
              }
            : {}),
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description?.trim() || null }
            : {}),
          ...(dto.assignerId !== undefined ? { assignerId: dto.assignerId } : {}),
          ...(dto.startDate !== undefined
            ? { startDate: dto.startDate ? new Date(dto.startDate) : null }
            : {}),
          ...(dto.deadline !== undefined
            ? { deadline: dto.deadline ? new Date(dto.deadline) : null }
            : {}),
          ...(dto.priority !== undefined ? { priority: this.normalizePriority(dto.priority) } : {}),
          ...(dto.labels !== undefined ? { labels: dto.labels } : {}),
          ...(dto.progress !== undefined ? { progress: dto.progress } : {}),
          ...(dto.isArchived !== undefined ? { isArchived: dto.isArchived } : {}),
          ...(dto.customFields !== undefined
            ? { customFields: dto.customFields as Prisma.InputJsonValue }
            : {}),
        },
        include: taskInclude,
      });
      const assignedIds = [
        ...saved.assignees.map((a) => a.employeeId),
        ...this.checklistAssigneeIds(saved.checklist),
      ];
      await tx.workTaskAccess.deleteMany({
        where: { taskId, source: 'ASSIGNMENT', membership: { employeeId: { notIn: assignedIds } } },
      });
      await tx.workWorkspaceInvitation.updateMany({
        where: {
          taskId,
          status: 'PENDING',
          grantSource: 'ASSIGNMENT',
          employeeId: { notIn: assignedIds },
        },
        data: { status: 'REVOKED', pendingKey: null },
      });
      if (newIds.length)
        await this.collab.notify(
          organizationId,
          newIds,
          {
            type: WORK_NOTIFICATION_TYPES.TASK_ASSIGNED,
            title: 'Được giao việc: ' + saved.title,
            actorId: user.employeeId,
            taskId,
            projectId: saved.projectId,
          },
          tx,
        );
      return saved;
    });
    await this.collab.invalidateInbox(
      organizationId,
      [
        ...previous,
        ...newIds,
        ...existing.watchers.map((w) => w.employeeId),
        ...[existing.createdById, existing.assignerId].filter((v): v is string => !!v),
      ],
      existing.ownerUserId ? [existing.ownerUserId] : [],
    );
    return this.serializeTask(task, user);
  }

  async toggleChecklist(
    organizationId: string,
    user: AuthUser,
    taskId: string,
    itemId: string,
    dto: ToggleWorkChecklistDto,
  ) {
    const task = await requireWorkTaskAccess(
      this.prisma,
      organizationId,
      user,
      taskId,
      'toggleChecklist',
    );
    const item = task.checklist.find((c) => c.id === itemId);
    if (!item) throw new NotFoundException('Không tìm thấy hạng mục');
    if (
      !task.capabilities.manageChecklist &&
      item.assigneeId &&
      item.assigneeId !== user.employeeId
    )
      throw new ForbiddenException('Chỉ cập nhật hạng mục được giao cho bạn');
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.workTask.updateMany({
        where: { id: taskId, organizationId, deletedAt: null, version: dto.expectedVersion },
        data: { version: { increment: 1 } },
      });
      if (!changed.count) throw new ConflictException('Công việc vừa thay đổi. Vui lòng tải lại.');
      await tx.workChecklistItem.update({ where: { id: itemId }, data: { isDone: dto.isDone } });
    });
    return this.getTask(organizationId, user, taskId);
  }

  async setTaskAccess(
    organizationId: string,
    user: AuthUser,
    taskId: string,
    dto: SetWorkTaskAccessDto,
  ) {
    await requireWorkTaskAccess(this.prisma, organizationId, user, taskId, 'manageAccess');
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { userId_organizationId: { userId: dto.userId, organizationId } },
    });
    if (!membership || membership.status !== 'ACTIVE')
      throw new BadRequestException('Người nhận chưa là thành viên cộng tác');
    if (dto.canDeleteFiles && dto.level !== 'EDIT')
      throw new BadRequestException('Quyền xóa file yêu cầu quyền chỉnh sửa');
    const access = await this.prisma.workTaskAccess.upsert({
      where: { taskId_userId_source: { taskId, userId: dto.userId, source: 'MANUAL' } },
      create: {
        taskId,
        organizationId,
        userId: dto.userId,
        source: 'MANUAL',
        level: dto.level,
        canDeleteFiles: dto.canDeleteFiles || false,
        grantedByUserId: user.id,
      },
      update: {
        level: dto.level,
        canDeleteFiles: dto.canDeleteFiles || false,
        grantedByUserId: user.id,
      },
    });
    if (membership.employeeId)
      await this.collab.invalidateInbox(organizationId, [membership.employeeId]);
    return access;
  }

  /** Kéo thả: lưu column + sortOrder; reindex cùng cột để giữ thứ tự ổn định. */
  async moveTask(organizationId: string, user: AuthUser, taskId: string, dto: MoveWorkTaskDto) {
    const result = await (this.lifecycle ?? new WorkLifecycleService(this.prisma)).transition(
      user,
      taskId,
      { ...dto, action: 'MOVE' },
    );
    await this.collab.invalidateInbox(organizationId, result.recipients);
    return this.getTask(organizationId, user, taskId);
  }

  async copyTask(organizationId: string, user: AuthUser, taskId: string) {
    const src = await this.getTask(organizationId, user, taskId);
    return this.createTask(organizationId, user, {
      projectId: src.projectId,
      columnId: src.columnId,
      title: `${src.title} (bản sao)`,
      description: src.description ?? undefined,
      assignerId: src.assignerId,
      assigneeIds: src.assignees.map((a) => a.id),
      watcherIds: src.watchers.map((w) => w.id),
      startDate: src.startDate,
      deadline: src.deadline,
      priority: src.priority,
      labels: src.labels,
      customFields: src.customFields as Record<string, unknown>,
      progress: 0,
      checklist: src.checklist.map((c) => ({
        title: c.title,
        isDone: false,
        sortOrder: c.sortOrder,
      })),
    }).then(async (created) => {
      await this.prisma.workTask.update({
        where: { id: created.id },
        data: { copiedFromId: taskId },
      });
      return this.getTask(organizationId, user, created.id);
    });
  }

  async archiveTask(organizationId: string, user: AuthUser, taskId: string, archived = true) {
    return this.updateTask(organizationId, user, taskId, { isArchived: archived });
  }

  async softDeleteTask(organizationId: string, user: AuthUser, taskId: string) {
    await resolveWorkScope(this.prisma, organizationId, user);
    const task = await this.prisma.workTask.findFirst({
      where: { id: taskId, organizationId, deletedAt: null },
      include: { assignees: true, watchers: true },
    });
    if (!task) throw new NotFoundException('Không tìm thấy công việc');
    await requireWorkTaskAccess(this.prisma, organizationId, user, taskId, 'deleteTask');
    await this.prisma.workTask.update({
      where: { id: taskId },
      data: { deletedAt: new Date(), isArchived: true },
    });
    await this.collab.invalidateInbox(
      organizationId,
      [
        ...task.assignees.map((a) => a.employeeId),
        ...task.watchers.map((w) => w.employeeId),
        ...[task.createdById, task.assignerId].filter((v): v is string => !!v),
      ],
      task.ownerUserId ? [task.ownerUserId] : [],
    );
    return { ok: true };
  }

  // ── helpers ──────────────────────────────────────────────────────────────

  /** Danh sách (không trùng) nhân viên được giao riêng cho từng hạng mục checklist. */
  private checklistAssigneeIds(checklist?: { assigneeId?: string | null }[] | null): string[] {
    return [...new Set((checklist ?? []).flatMap((c) => (c.assigneeId ? [c.assigneeId] : [])))];
  }

  /** Các cột bổ sung của hạng mục checklist (người được giao + ngày) dùng khi create/update. */
  private checklistItemExtras(c: {
    assigneeId?: string | null;
    startDate?: string | null;
    dueDate?: string | null;
  }) {
    return {
      assigneeId: c.assigneeId || null,
      startDate: c.startDate ? new Date(c.startDate) : null,
      dueDate: c.dueDate ? new Date(c.dueDate) : null,
    };
  }

  private validateTaskInput(dto: {
    title?: string;
    startDate?: string | null;
    deadline?: string | null;
    assigneeIds?: string[];
    watcherIds?: string[];
    checklist?: { title: string; startDate?: string | null; dueDate?: string | null }[];
  }) {
    if (dto.title !== undefined && !dto.title.trim())
      throw new BadRequestException('Tên công việc không được để trống');
    for (const value of [dto.startDate, dto.deadline]) {
      if (
        value &&
        (!Number.isFinite(Date.parse(value)) ||
          (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
            new Date(value).toISOString().slice(0, 10) !== value))
      ) {
        throw new BadRequestException('Ngày công việc không hợp lệ');
      }
    }
    if (dto.startDate && dto.deadline && Date.parse(dto.deadline) < Date.parse(dto.startDate)) {
      throw new BadRequestException('Hạn hoàn thành phải bằng hoặc sau ngày bắt đầu');
    }
    for (const ids of [dto.assigneeIds, dto.watcherIds]) {
      if (ids && new Set(ids).size !== ids.length)
        throw new BadRequestException('Danh sách nhân viên không được trùng lặp');
    }
    if (dto.checklist?.some((item) => !item.title.trim()))
      throw new BadRequestException('Tên việc trong checklist không được để trống');
    for (const item of dto.checklist ?? []) {
      for (const value of [item.startDate, item.dueDate]) {
        if (
          value &&
          (!Number.isFinite(Date.parse(value)) ||
            (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
              new Date(value).toISOString().slice(0, 10) !== value))
        ) {
          throw new BadRequestException(`Ngày của hạng mục "${item.title.trim()}" không hợp lệ`);
        }
      }
      if (item.startDate && item.dueDate && Date.parse(item.dueDate) < Date.parse(item.startDate)) {
        throw new BadRequestException(
          `Hạng mục "${item.title.trim()}": ngày kết thúc phải bằng hoặc sau ngày bắt đầu`,
        );
      }
    }
  }

  private validateCustomFields(
    defs: Array<{ id: string; name: string; type: string; required?: boolean; options?: string[] }>,
    values: Record<string, unknown>,
  ) {
    if (!values || typeof values !== 'object' || Array.isArray(values))
      throw new BadRequestException('Thông tin bổ sung phải là một đối tượng hợp lệ');
    for (const def of defs) {
      const val = values[def.id];
      if (
        def.required &&
        (val === undefined || val === null || (typeof val === 'string' && !val.trim()))
      ) {
        throw new BadRequestException(`Trường bắt buộc "${def.name}" chưa có dữ liệu`);
      }
      if (val === undefined || val === null || val === '') continue;

      if (def.type === 'number') {
        const num = Number(val);
        if (
          !['number', 'string'].includes(typeof val) ||
          !String(val).trim() ||
          !Number.isFinite(num)
        ) {
          throw new BadRequestException(`Trường "${def.name}" phải là số hợp lệ`);
        }
      } else if (def.type === 'date') {
        const d = new Date(String(val));
        if (
          isNaN(d.getTime()) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(String(val)) ||
          d.toISOString().slice(0, 10) !== val
        ) {
          throw new BadRequestException(`Trường "${def.name}" phải là ngày hợp lệ (YYYY-MM-DD)`);
        }
      } else if (def.type === 'select') {
        if (def.options && def.options.length > 0 && !def.options.includes(String(val))) {
          throw new BadRequestException(
            `Giá trị "${val}" không hợp lệ cho trường "${def.name}". Lựa chọn hợp lệ: ${def.options.join(', ')}`,
          );
        }
      }
    }
  }

  private serializeTask(
    task: Prisma.WorkTaskGetPayload<{ include: typeof taskInclude }>,
    user: AuthUser,
  ) {
    const capabilities = { ...workCapabilities(user, task), read: true };
    return {
      id: task.id,
      version: task.version,
      ownerUserId: task.ownerUserId,
      primaryAssigneeId: task.primaryAssigneeId,
      reviewerUserId: task.reviewerUserId,
      acceptanceStatus: task.acceptanceStatus,
      acceptanceNote: task.acceptanceNote,
      acceptedAt: task.acceptedAt,
      blockedReason: task.blockedReason,
      completionCriteria: task.completionCriteria,
      requireChecklistCompletion: task.requireChecklistCompletion,
      estimatedMinutes: task.estimatedMinutes,
      capabilities,
      memberAccess: capabilities.manageAccess
        ? task.access.map((a) => ({
            userId: a.userId,
            level: a.level,
            canDeleteFiles: a.canDeleteFiles,
            source: a.source,
          }))
        : [],
      organizationId: task.organizationId,
      projectId: task.projectId,
      projectName: task.project.name,
      project: { id: task.project.id, name: task.project.name },
      columnId: task.columnId,
      columnKey: task.column.key,
      columnName: task.column.name,
      title: task.title,
      description: task.description,
      assignerId: task.assignerId,
      assigner: task.assigner,
      createdById: task.createdById,
      createdBy: task.createdBy,
      startDate: task.startDate?.toISOString().slice(0, 10) ?? null,
      deadline: task.deadline?.toISOString().slice(0, 10) ?? null,
      priority: task.priority,
      labels: task.labels,
      progress: task.progress,
      sortOrder: task.sortOrder,
      isArchived: task.isArchived,
      customFields: ((task as any).customFields ?? {}) as Record<string, unknown>,
      copiedFromId: task.copiedFromId,
      revisionCount: task.revisionCount,
      lastSubmittedById: task.lastSubmittedById,
      lastSubmittedBy: task.lastSubmittedBy,
      lastSubmittedAt: task.lastSubmittedAt,
      lastReviewedById: task.lastReviewedById,
      lastReviewedBy: task.lastReviewedBy,
      lastReviewedAt: task.lastReviewedAt,
      lastReviewNote: task.lastReviewNote,
      lastReviewAction: task.lastReviewAction,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      assignees: task.assignees.flatMap((a) => (a.employee?.id ? [a.employee] : [])),
      watchers: task.watchers.flatMap((w) => (w.employee?.id ? [w.employee] : [])),
      checklist: task.checklist.map((c) => ({
        id: c.id,
        title: c.title,
        isDone: c.isDone,
        sortOrder: c.sortOrder,
        assigneeId: c.assigneeId,
        startDate: c.startDate?.toISOString().slice(0, 10) ?? null,
        dueDate: c.dueDate?.toISOString().slice(0, 10) ?? null,
      })),
      commentCount: task._count.comments,
      canSubmitReview:
        capabilities.edit &&
        (task.column.key === WORK_COLUMN_KEYS.IN_PROGRESS ||
          task.column.key === WORK_COLUMN_KEYS.NEEDS_FIX),
      canReview: capabilities.review && task.column.key === WORK_COLUMN_KEYS.PENDING_REVIEW,
    };
  }

  private normalizePriority(p?: string): string {
    const v = (p || 'MEDIUM').toUpperCase();
    if (!(WORK_PRIORITIES as readonly string[]).includes(v)) {
      throw new BadRequestException(`priority phải là ${WORK_PRIORITIES.join(', ')}`);
    }
    return v;
  }

  private async assertEmployeesInOrg(organizationId: string, employeeIds: string[]) {
    const unique = [...new Set(employeeIds.filter(Boolean))];
    if (!unique.length) return;
    const employees = await this.prisma.employee.findMany({
      where: { organizationId, id: { in: unique }, isActive: true },
      select: {
        id: true,
        user: { select: { isActive: true, deletedAt: true } },
        workspaceMembership: {
          select: { status: true, user: { select: { isActive: true, deletedAt: true } } },
        },
      },
    });
    if (
      employees.length !== unique.length ||
      employees.some(
        (e) =>
          (e.user && (!e.user.isActive || !!e.user.deletedAt)) ||
          (e.workspaceMembership &&
            (e.workspaceMembership.status !== 'ACTIVE' ||
              !e.workspaceMembership.user.isActive ||
              !!e.workspaceMembership.user.deletedAt)),
      )
    ) {
      throw new BadRequestException('Có nhân viên không thuộc tổ chức');
    }
  }
}
