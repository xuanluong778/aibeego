import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, type WorkOutbox } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { requireWorkAdmin } from './work-automation.service';
import { requireWorkTaskAccess, workCapabilities } from './work-access';
import { WorkResponsibilityService, activeWorkUser } from './work-responsibility.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { WorkCollabService } from './work-collab.service';
import { queueWorkEvent, WorkOutboxService } from './work-outbox.service';
import { resolveWorkScope, workTaskVisibilityWhere } from './work-management.scope';
import { localWorkDay } from './work-template.service';
const accountSelect = {
  id: true,
  isActive: true,
  deletedAt: true,
  organizationId: true,
  accountScope: true,
  role: {
    select: { code: true, permissions: { select: { permission: { select: { code: true } } } } },
  },
} satisfies Prisma.UserSelect;
type ProfileInput = {
  employeeId: string;
  expectedVersion: number;
  skills: string[];
  capacityMinutes: number;
  maxActiveTasks: number;
  available: boolean;
  weekdays: number[];
  startHour: number;
  endHour: number;
  timezone: string;
  awayUntil?: string | null;
};
const skills = (raw: unknown): string[] => {
  if (
    !Array.isArray(raw) ||
    raw.length > 20 ||
    raw.some((s) => typeof s !== 'string' || !s.trim() || s.length > 50)
  )
    throw new BadRequestException('Kỹ năng tối đa 20 mục, mỗi mục 50 ký tự');
  return [...new Set(raw.map((s) => (s as string).trim().toLocaleLowerCase()))];
};
export { emitWorkAssignment } from './work-events';
@Injectable()
export class WorkAssignmentService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly responsibility: WorkResponsibilityService,
    private readonly workspace: WorkWorkspaceService,
    private readonly outbox: WorkOutboxService,
    private readonly collab: WorkCollabService,
  ) {}
  onModuleInit() {
    this.outbox.register('WORK_AUTO_ASSIGN', (e) => this.process(e));
  }
  async settings(user: AuthUser) {
    await requireWorkAdmin(this.prisma, user);
    return {
      policy: await this.prisma.workAssignmentPolicy.findUnique({
        where: { organizationId: user.organizationId },
      }),
      profiles: await this.prisma.workAssignmentProfile.findMany({
        where: { organizationId: user.organizationId },
        take: 500,
      }),
    };
  }
  async profile(user: AuthUser, d: ProfileInput) {
    await requireWorkAdmin(this.prisma, user);
    const normalized = skills(d.skills);
    if (
      !Number.isInteger(d.expectedVersion) ||
      d.expectedVersion < 0 ||
      !Number.isInteger(d.capacityMinutes) ||
      d.capacityMinutes < 0 ||
      d.capacityMinutes > 525600 ||
      !Number.isInteger(d.maxActiveTasks) ||
      d.maxActiveTasks < 1 ||
      d.maxActiveTasks > 100 ||
      typeof d.available !== 'boolean' ||
      !Array.isArray(d.weekdays) ||
      !d.weekdays.length ||
      d.weekdays.length > 7 ||
      d.weekdays.some((x) => !Number.isInteger(x) || x < 0 || x > 6) ||
      !Number.isInteger(d.startHour) ||
      !Number.isInteger(d.endHour) ||
      d.startHour < 0 ||
      d.endHour > 24 ||
      d.startHour >= d.endHour ||
      typeof d.timezone !== 'string' ||
      !d.timezone ||
      d.timezone.length > 80
    )
      throw new BadRequestException('Hồ sơ phân công không hợp lệ');
    try {
      new Intl.DateTimeFormat('en', { timeZone: d.timezone }).format();
    } catch {
      throw new BadRequestException('Múi giờ không hợp lệ');
    }
    const away = d.awayUntil ? new Date(d.awayUntil) : null;
    if (
      away &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(d.awayUntil!) ||
        !Number.isFinite(+away) ||
        away.toISOString().slice(0, 10) !== d.awayUntil)
    )
      throw new BadRequestException('Ngày vắng không hợp lệ');
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, user.organizationId);
      const e = await tx.employee.findFirst({
        where: { id: d.employeeId, organizationId: user.organizationId, isActive: true },
      });
      if (!e) throw new BadRequestException('Nhân viên không thuộc không gian');
      const old = await tx.workAssignmentProfile.findUnique({ where: { employeeId: e.id } });
      if ((old?.version || 0) !== d.expectedVersion)
        throw new ConflictException('Hồ sơ đã thay đổi');
      const data = {
        skills: normalized,
        capacityMinutes: d.capacityMinutes,
        maxActiveTasks: d.maxActiveTasks,
        available: d.available,
        weekdays: [...new Set(d.weekdays)],
        startHour: d.startHour,
        endHour: d.endHour,
        timezone: d.timezone,
        awayUntil: away,
      };
      const p = await tx.workAssignmentProfile.upsert({
        where: { employeeId: e.id },
        create: { employeeId: e.id, organizationId: user.organizationId, ...data },
        update: { ...data, version: { increment: 1 } },
      });
      await this.audit(tx, user, 'ASSIGNMENT_PROFILE', e.id, { version: p.version });
      return p;
    });
  }
  async policy(
    user: AuthUser,
    d: {
      expectedVersion: number;
      enabled: boolean;
      employeeIds: string[];
      requiredSkills: string[];
      defaultEstimateMinutes: number;
    },
  ) {
    await requireWorkAdmin(this.prisma, user);
    const requiredSkills = skills(d.requiredSkills);
    if (
      typeof d.enabled !== 'boolean' ||
      !Number.isInteger(d.expectedVersion) ||
      d.expectedVersion < 0 ||
      !Array.isArray(d.employeeIds) ||
      d.employeeIds.length > 100 ||
      d.employeeIds.some((x) => typeof x !== 'string' || x.length > 80) ||
      (d.enabled && !d.employeeIds.length) ||
      !Number.isInteger(d.defaultEstimateMinutes) ||
      d.defaultEstimateMinutes < 1 ||
      d.defaultEstimateMinutes > 10080
    )
      throw new BadRequestException('Nhóm tự giao việc không hợp lệ');
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, user.organizationId);
      for (const id of d.employeeIds) {
        const e = await tx.employee.findFirst({
          where: { id, organizationId: user.organizationId, isActive: true },
          include: { user: true, workspaceMembership: true },
        });
        const uid = e?.workspaceMembership?.userId || e?.user?.id;
        if (!e || !uid)
          throw new BadRequestException('Nhóm tự giao chỉ gồm tài khoản đã tham gia không gian');
        await activeWorkUser(tx, user.organizationId, uid);
      }
      const old = await tx.workAssignmentPolicy.findUnique({
        where: { organizationId: user.organizationId },
      });
      if ((old?.version || 0) !== d.expectedVersion)
        throw new ConflictException('Cấu hình đã thay đổi');
      const data = {
        actorUserId: user.id,
        enabled: d.enabled,
        employeeIds: [...new Set(d.employeeIds)],
        requiredSkills,
        defaultEstimateMinutes: d.defaultEstimateMinutes,
      };
      const p = await tx.workAssignmentPolicy.upsert({
        where: { organizationId: user.organizationId },
        create: { organizationId: user.organizationId, ...data },
        update: { ...data, version: { increment: 1 } },
      });
      await this.audit(tx, user, 'AUTO_ASSIGNMENT_POLICY', user.organizationId, {
        version: p.version,
        enabled: p.enabled,
      });
      return p;
    });
  }
  private async lock(tx: Prisma.TransactionClient, org: string) {
    await tx.$executeRaw(
      Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-assignment:' + org}))`,
    );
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
        entityType: 'WorkAssignment',
        entityId: id,
        metadata,
      },
    });
  }
  async recommendations(
    user: AuthUser,
    id: string,
    db: PrismaService = this.prisma,
    automatic = false,
  ) {
    const t = await requireWorkTaskAccess(db, user.organizationId, user, id, 'manageMembers'),
      policy = await db.workAssignmentPolicy.findUnique({
        where: { organizationId: user.organizationId },
      });
    const employees = await db.employee.findMany({
      where: {
        organizationId: user.organizationId,
        isActive: true,
        ...(automatic ? { id: { in: policy?.employeeIds || [] } } : {}),
      },
      include: {
        workAssignmentProfile: true,
        user: { select: accountSelect },
        workspaceMembership: { include: { user: { select: accountSelect } } },
      },
      orderBy: { id: 'asc' },
      take: 500,
    });
    const scope = await resolveWorkScope(db, user.organizationId, user),
      visibility = workTaskVisibilityWhere(scope, user),
      estimate = t.estimatedMinutes || (policy?.enabled ? policy.defaultEstimateMinutes : 0),
      required = policy?.requiredSkills || [];
    const ids = employees.map((e) => e.id),
      base: Prisma.WorkTaskWhereInput = {
        organizationId: user.organizationId,
        deletedAt: null,
        isArchived: false,
        isRecurrenceTemplate: false,
        project: { isArchived: false },
        column: { key: { not: 'DONE' } },
      };
    const full = await db.workTaskAssignee.groupBy({
        by: ['employeeId'],
        where: { employeeId: { in: ids }, task: { is: base } },
        _count: { taskId: true },
      }),
      counts = new Map(full.map((r) => [r.employeeId, r._count.taskId]));
    const totals = new Map<string, { active: number; minutes: number; unknown: number }>();
    let cursor: string | undefined;
    while (ids.length) {
      const page = await db.workTask.findMany({
        where: {
          AND: [
            base,
            visibility,
            { assignees: { some: { employeeId: { in: ids } } } },
            ...(cursor ? [{ id: { gt: cursor } }] : []),
          ],
        },
        select: {
          id: true,
          estimatedMinutes: true,
          assignees: { where: { employeeId: { in: ids } }, select: { employeeId: true } },
        },
        orderBy: { id: 'asc' },
        take: 500,
      });
      for (const task of page)
        for (const a of task.assignees) {
          const stat = totals.get(a.employeeId) || { active: 0, minutes: 0, unknown: 0 };
          stat.active++;
          stat.minutes += task.estimatedMinutes || 0;
          if (!task.estimatedMinutes) stat.unknown++;
          totals.set(a.employeeId, stat);
        }
      if (page.length < 500) break;
      cursor = page.at(-1)!.id;
    }
    const candidates = [];
    for (const e of employees) {
      const a = e.workspaceMembership?.user || e.user;
      if (
        !a ||
        !a.isActive ||
        a.deletedAt ||
        (e.workspaceMembership && e.workspaceMembership.status !== 'ACTIVE') ||
        ((a.organizationId !== user.organizationId || a.accountScope === 'WORK_ONLY') &&
          e.workspaceMembership?.status !== 'ACTIVE')
      )
        continue;
      const actor = {
        id: a.id,
        employeeId: e.id,
        role:
          a.organizationId === user.organizationId && a.accountScope === 'FULL'
            ? a.role.code
            : 'WORK_MEMBER',
      } as AuthUser;
      const writes =
        a.accountScope === 'WORK_ONLY' ||
        ['OWNER', 'SUPER_ADMIN'].includes(actor.role) ||
        a.role.permissions.some((p) => p.permission.code === 'work.task.write');
      if (!writes || !workCapabilities(actor, t).edit) continue;
      const p = e.workAssignmentProfile,
        local = p ? localWorkDay(p.timezone) : null,
        hour = p
          ? Number(
              new Intl.DateTimeFormat('en', {
                timeZone: p.timezone,
                hour: 'numeric',
                hourCycle: 'h23',
              }).format(new Date()),
            )
          : null;
      const available =
        !!p &&
        p.available &&
        (!p.awayUntil || local! > p.awayUntil.toISOString().slice(0, 10)) &&
        p.weekdays.includes(new Date(local! + 'T00:00:00Z').getUTCDay()) &&
        hour! >= p.startHour &&
        hour! < p.endHour;
      const stat = totals.get(e.id) || { active: 0, minutes: 0, unknown: 0 },
        allCount = counts.get(e.id) || 0,
        active = stat.active,
        minutes = stat.minutes,
        unknown = stat.unknown,
        partial = allCount !== active,
        matched = required.filter((s) => p?.skills.includes(s));
      const canFit =
        available &&
        !partial &&
        !unknown &&
        !!estimate &&
        !!p &&
        active + (t.assignees.some((a) => a.employeeId === e.id) ? 0 : 1) <= p.maxActiveTasks &&
        minutes + (t.assignees.some((a) => a.employeeId === e.id) ? 0 : estimate) <=
          p.capacityMinutes &&
        matched.length === required.length;
      candidates.push({
        employeeId: e.id,
        userId: a.id,
        name: e.name,
        skills: p?.skills || [],
        matchedSkills: matched,
        activeTasks: active,
        estimatedOpenMinutes: minutes,
        unknownEstimates: unknown,
        partialWorkload: partial,
        configured: !!p,
        available,
        canFit,
        capacityMinutes: p?.capacityMinutes ?? null,
        maxActiveTasks: p?.maxActiveTasks ?? null,
      });
    }
    candidates.sort(
      (a, b) =>
        Number(b.canFit) - Number(a.canFit) ||
        b.matchedSkills.length - a.matchedSkills.length ||
        a.estimatedOpenMinutes - b.estimatedOpenMinutes ||
        a.activeTasks - b.activeTasks ||
        a.employeeId.localeCompare(b.employeeId),
    );
    return {
      taskId: t.id,
      version: t.version,
      estimatedMinutes: estimate || null,
      estimateSource: t.estimatedMinutes ? 'TASK' : estimate ? 'APPROVED_DEFAULT' : 'MISSING',
      candidates,
      automaticEnabled: !!policy?.enabled,
      warning:
        'Tải việc chỉ dựa trên công việc được phép xem. Thiếu ước lượng hoặc hồ sơ sẵn sàng sẽ không tự giao.',
    };
  }
  async assign(user: AuthUser, id: string, input: { employeeId: string; expectedVersion: number }) {
    const r = await this.prisma.$transaction(
      async (tx) => {
        await this.lock(tx, user.organizationId);
        const suggestions = await this.recommendations(user, id, tx as unknown as PrismaService);
        if (suggestions.version !== input.expectedVersion)
          throw new ConflictException('Công việc đã thay đổi');
        if (!suggestions.candidates.some((c) => c.employeeId === input.employeeId))
          throw new ForbiddenException('Người này không còn đủ quyền nhận việc');
        await this.responsibility.update(
          user,
          id,
          { expectedVersion: input.expectedVersion, primaryAssigneeId: input.employeeId },
          tx,
        );
        await this.audit(tx, user, 'ASSIGNMENT_SUGGESTION_APPLIED', id, {
          employeeId: input.employeeId,
        });
        return { ok: true };
      },
      { timeout: 20000 },
    );
    await this.collab.invalidateInbox(user.organizationId, [input.employeeId]);
    return r;
  }
  async process(event: WorkOutbox) {
    const p = event.payload as { taskId?: string; version?: number; policyVersion?: number };
    if (!p.taskId) return;
    const result = await this.prisma.$transaction(
      async (tx) => {
        await this.lock(tx, event.organizationId);
        const policy = await tx.workAssignmentPolicy.findUnique({
          where: { organizationId: event.organizationId },
        });
        if (!policy?.enabled || policy.version !== p.policyVersion) return;
        const actor = await this.workspace.resolveContext(
          { id: policy.actorUserId } as AuthUser,
          event.organizationId,
        );
        await requireWorkAdmin(this.prisma, actor);
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-task:' + p.taskId}))`,
        );
        const task = await tx.workTask.findFirst({
          where: { id: p.taskId, organizationId: event.organizationId, deletedAt: null },
          include: { assignees: true, project: true, column: true },
        });
        if (
          !task ||
          task.ownerUserId !== actor.id ||
          task.version !== p.version ||
          task.primaryAssigneeId ||
          task.assignees.length ||
          task.isArchived ||
          task.project.isArchived ||
          task.isRecurrenceTemplate ||
          task.column.key !== 'NEW'
        )
          return;
        const s = await this.recommendations(actor, task.id, tx as unknown as PrismaService, true),
          chosen = s.candidates.find((c) => c.canFit);
        if (!chosen) return;
        await this.responsibility.update(
          actor,
          task.id,
          { expectedVersion: task.version, primaryAssigneeId: chosen.employeeId },
          tx,
        );
        if (!task.estimatedMinutes)
          await tx.workTask.update({
            where: { id: task.id },
            data: { estimatedMinutes: policy.defaultEstimateMinutes },
          });
        await this.audit(tx, actor, 'AUTO_ASSIGNMENT_APPLIED', task.id, {
          employeeId: chosen.employeeId,
          policyVersion: policy.version,
          estimateSource: s.estimateSource,
        });
        return chosen.employeeId;
      },
      { timeout: 25000 },
    );
    if (result) await this.collab.invalidateInbox(event.organizationId, [result]);
  }
  async scan() {
    await this.outbox.withLease('work-auto-assign-scan', async () => {
      const cursor = await this.prisma.workScheduleLease.findUnique({
          where: { id: 'work-auto-policy-cursor' },
        }),
        policies = await this.prisma.workAssignmentPolicy.findMany({
          where: {
            enabled: true,
            ...(cursor?.cursor ? { organizationId: { gt: cursor.cursor } } : {}),
          },
          orderBy: { organizationId: 'asc' },
          take: 50,
        });
      for (const p of policies) {
        const key = 'work-auto-task-cursor:' + p.organizationId,
          c = await this.prisma.workScheduleLease.findUnique({ where: { id: key } }),
          tasks = await this.prisma.workTask.findMany({
            where: {
              organizationId: p.organizationId,
              ownerUserId: p.actorUserId,
              primaryAssigneeId: null,
              assignees: { none: {} },
              deletedAt: null,
              isArchived: false,
              isRecurrenceTemplate: false,
              project: { isArchived: false },
              column: { key: 'NEW' },
              ...(c?.cursor ? { id: { gt: c.cursor } } : {}),
            },
            orderBy: { id: 'asc' },
            take: 50,
          });
        for (const t of tasks)
          await this.prisma.$transaction((tx) =>
            queueWorkEvent(
              tx,
              t.organizationId,
              `auto-scan:${t.id}:${t.version}:${p.version}:${Math.floor(Date.now() / 300000)}`,
              'WORK_AUTO_ASSIGN',
              { taskId: t.id, version: t.version, policyVersion: p.version },
            ),
          );
        await this.cursor(key, tasks.length === 50 ? tasks.at(-1)!.id : null);
      }
      await this.cursor(
        'work-auto-policy-cursor',
        policies.length === 50 ? policies.at(-1)!.organizationId : null,
      );
    });
  }
  private cursor(id: string, cursor: string | null) {
    return this.prisma.workScheduleLease.upsert({
      where: { id },
      create: { id, token: '', expiresAt: new Date(0), cursor },
      update: { cursor },
    });
  }
}
