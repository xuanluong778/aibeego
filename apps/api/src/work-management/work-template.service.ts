import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { requireWorkProjectAccess, requireWorkTaskAccess } from './work-access';
import { activeWorkUser } from './work-responsibility.service';
import { WorkCollabService } from './work-collab.service';
import { emitWorkAutomation, emitWorkAssignment } from './work-events';
import { requireWorkFeature } from './work-feature-flags';

export type WorkRepeat = {
  enabled: boolean;
  rule: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  interval: number;
  anchor: string;
  until?: string;
  timezone: string;
  businessDays: boolean;
  weekdays: number[];
};
const dayMs = 86400000;
export const dateOnly = (d: Date) => d.toISOString().slice(0, 10);
const day = (s: string) => {
  const d = new Date(s + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(+d) || dateOnly(d) !== s)
    throw new BadRequestException('Ngày không hợp lệ');
  return d;
};
export function repeatConfig(value: unknown): WorkRepeat {
  const c = value as WorkRepeat;
  if (
    !c ||
    typeof c.enabled !== 'boolean' ||
    !['DAILY', 'WEEKLY', 'MONTHLY'].includes(c.rule) ||
    !Number.isInteger(c.interval) ||
    c.interval < 1 ||
    c.interval > 365 ||
    typeof c.businessDays !== 'boolean' ||
    typeof c.timezone !== 'string' ||
    !c.timezone ||
    c.timezone.length > 80 ||
    !Array.isArray(c.weekdays) ||
    c.weekdays.length > 7 ||
    c.weekdays.some((x) => !Number.isInteger(x) || x < 0 || x > 6)
  )
    throw new BadRequestException('Cấu hình lịch lặp không hợp lệ');
  day(c.anchor);
  if (c.until && day(c.until) < day(c.anchor))
    throw new BadRequestException('Ngày kết thúc phải sau ngày bắt đầu');
  try {
    new Intl.DateTimeFormat('en', { timeZone: c.timezone }).format();
  } catch {
    throw new BadRequestException('Múi giờ không hợp lệ');
  }
  return {
    enabled: c.enabled,
    rule: c.rule,
    interval: c.interval,
    anchor: c.anchor,
    until: c.until,
    timezone: c.timezone,
    businessDays: c.businessDays,
    weekdays: [...new Set(c.weekdays)],
  };
}
/** Calendar dates are anchored, never advanced relative to each cron scan. */
export function repeatDates(c: WorkRepeat, from: string, horizon = 30): string[] {
  const a = day(c.anchor),
    start = day(from);
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > 90)
    throw new BadRequestException('Khoảng xem trước từ 1 đến 90 ngày');
  const end = +start + horizon * dayMs,
    out = new Set<string>();
  for (let t = +start - 2 * dayMs; t < end; t += dayMs) {
    const d = new Date(t),
      delta = Math.round((t - +a) / dayMs);
    if (delta < 0) continue;
    const months =
      (d.getUTCFullYear() - a.getUTCFullYear()) * 12 + d.getUTCMonth() - a.getUTCMonth();
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    const due =
      c.rule === 'DAILY'
        ? delta % c.interval === 0
        : c.rule === 'WEEKLY'
          ? Math.floor(delta / 7) % c.interval === 0 &&
            (c.weekdays.length ? c.weekdays : [a.getUTCDay()]).includes(d.getUTCDay())
          : months % c.interval === 0 && d.getUTCDate() === Math.min(a.getUTCDate(), last);
    if (!due) continue;
    if (c.businessDays) {
      while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
    }
    const s = dateOnly(d);
    if (+d >= +start && +d < end && (!c.until || s <= c.until)) out.add(s);
  }
  return [...out].sort();
}
export function localWorkDay(timezone: string, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

@Injectable()
export class WorkTemplateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly collab: WorkCollabService,
  ) {}
  config(task: {
    recurrenceConfig: unknown;
    recurrenceRule: string | null;
    recurrenceInterval: number;
    recurrenceUntil: Date | null;
    startDate: Date | null;
    createdAt: Date;
  }): WorkRepeat {
    return task.recurrenceConfig
      ? repeatConfig(task.recurrenceConfig)
      : {
          enabled: true,
          rule: (task.recurrenceRule || 'WEEKLY') as WorkRepeat['rule'],
          interval: Math.max(1, task.recurrenceInterval),
          anchor: dateOnly(task.startDate || task.createdAt),
          until: task.recurrenceUntil ? dateOnly(task.recurrenceUntil) : undefined,
          timezone: 'Asia/Ho_Chi_Minh',
          businessDays: false,
          weekdays: [],
        };
  }
  async configure(user: AuthUser, id: string, input: { expectedVersion: number; config: unknown }) {
    const config = repeatConfig(input.config);
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-task:' + id}))`,
      );
      const task = await requireWorkTaskAccess(
        tx as PrismaService,
        user.organizationId,
        user,
        id,
        'manageChecklist',
      );
      if (task.isArchived || task.project.isArchived)
        throw new BadRequestException('Công việc đã lưu trữ');
      const r = await tx.workTask.updateMany({
        where: { id, version: input.expectedVersion },
        data: {
          recurrenceConfig: config as unknown as Prisma.InputJsonValue,
          isRecurrenceTemplate: config.enabled,
          recurrenceRule: config.enabled ? config.rule : null,
          recurrenceInterval: config.interval,
          recurrenceUntil: config.until ? day(config.until) : null,
          recurrenceSeriesId: task.recurrenceSeriesId || id,
          version: { increment: 1 },
        },
      });
      if (!r.count) throw new ConflictException('Dữ liệu đã thay đổi, hãy tải lại');
      await tx.workAuditLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.employeeId || null,
          taskId: id,
          projectId: task.projectId,
          action: 'TEMPLATE_CONFIGURE',
          entityType: 'WorkTask',
          entityId: id,
          metadata: config as unknown as Prisma.InputJsonValue,
        },
      });
      return { ok: true, version: task.version + 1 };
    });
  }
  async preview(user: AuthUser, id: string, from?: string) {
    const task = await requireWorkTaskAccess(this.prisma, user.organizationId, user, id);
    const config = this.config(task);
    return {
      config,
      dates: config.enabled ? repeatDates(config, from || localWorkDay(config.timezone)) : [],
      durationDays:
        task.deadline && task.startDate
          ? Math.max(0, Math.round((+task.deadline - +task.startDate) / dayMs))
          : 0,
    };
  }
  async instantiate(
    user: AuthUser,
    id: string,
    date: string,
    scheduled = false,
    operationKey?: string,
  ) {
    if (scheduled) await requireWorkFeature(this.prisma, user.organizationId, 'recurring');
    if (operationKey && operationKey.length > 180)
      throw new BadRequestException('Mã thao tác quá dài');
    day(date);
    const result = await this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-task:' + id}))`,
        );
        await activeWorkUser(tx, user.organizationId, user.id);
        const t = await requireWorkTaskAccess(
          tx as PrismaService,
          user.organizationId,
          user,
          id,
          scheduled || operationKey ? 'manageChecklist' : 'read',
        );
        await requireWorkProjectAccess(
          tx as PrismaService,
          user.organizationId,
          user,
          t.projectId,
          true,
        );
        if (t.deletedAt || t.isArchived || t.project.isArchived)
          throw new BadRequestException('Mẫu không còn hoạt động');
        if (scheduled && (!t.isRecurrenceTemplate || !this.config(t).enabled))
          throw new BadRequestException('Lịch lặp đã tắt');
        const key = `${t.recurrenceSeriesId || t.id}:${date}`;
        const old = await tx.workTask.findUnique({
          where: operationKey
            ? { organizationId_operationKey: { organizationId: user.organizationId, operationKey } }
            : {
                organizationId_recurrenceOccurrenceKey: {
                  organizationId: user.organizationId,
                  recurrenceOccurrenceKey: key,
                },
              },
        });
        if (old) return { task: old, created: false, recipients: [] as string[] };
        const employees = await tx.employee.findMany({
          where: { organizationId: user.organizationId, isActive: true },
          include: { workspaceMembership: true, user: true },
        });
        const allowed = new Set(
          employees
            .filter(
              (e) =>
                (!e.workspaceMembership || e.workspaceMembership.status === 'ACTIVE') &&
                (!e.user || (e.user.isActive && !e.user.deletedAt)) &&
                !t.access.some(
                  (a) =>
                    a.userId === (e.user?.id || e.workspaceMembership?.userId) &&
                    a.source === 'MANUAL' &&
                    a.level === 'NONE',
                ),
            )
            .map((e) => e.id),
        );
        const assignees = t.assignees.filter((a) => allowed.has(a.employeeId));
        const primary =
          t.primaryAssigneeId && allowed.has(t.primaryAssigneeId) ? t.primaryAssigneeId : null;
        let reviewer: string | null = null;
        if (t.reviewerUserId) {
          try {
            await activeWorkUser(tx, user.organizationId, t.reviewerUserId);
            if (!t.access.some((a) => a.userId === t.reviewerUserId && a.level === 'NONE'))
              reviewer = t.reviewerUserId;
          } catch {
            /* optional reviewer inactive */
          }
        }
        const column = await tx.workBoardColumn.findFirst({
          where: { projectId: t.projectId, key: 'NEW' },
        });
        if (!column) throw new BadRequestException('Dự án thiếu cột mới');
        const shift = (d: Date | null) =>
          d ? new Date(+day(date) + (+d - +(t.startDate || t.deadline || day(date)))) : null;
        const copy = await tx.workTask.create({
          data: {
            organizationId: user.organizationId,
            operationKey,
            projectId: t.projectId,
            columnId: column.id,
            title: t.title,
            description: t.description,
            ownerUserId: user.id,
            assignerId: user.employeeId,
            createdById: user.employeeId,
            priority: t.priority,
            labels: t.labels,
            customFields: t.customFields as Prisma.InputJsonValue,
            estimatedMinutes: t.estimatedMinutes,
            startDate: day(date),
            deadline: shift(t.deadline),
            copiedFromId: id,
            primaryAssigneeId: primary,
            reviewerUserId: reviewer,
            acceptanceStatus: t.acceptanceStatus === 'NOT_REQUIRED' ? 'NOT_REQUIRED' : 'PENDING',
            completionCriteria: t.completionCriteria,
            requireChecklistCompletion: t.requireChecklistCompletion,
            recurrenceSeriesId: operationKey ? null : t.recurrenceSeriesId || id,
            recurrenceOccurrenceKey: operationKey ? null : key,
            assignees: { create: assignees.map((a) => ({ employeeId: a.employeeId })) },
            watchers: {
              create: t.watchers
                .filter((w) => allowed.has(w.employeeId))
                .map((w) => ({ employeeId: w.employeeId })),
            },
            checklist: {
              create: t.checklist.map((c) => ({
                title: c.title,
                sortOrder: c.sortOrder,
                assigneeId: c.assigneeId && allowed.has(c.assigneeId) ? c.assigneeId : null,
                startDate: shift(c.startDate),
                dueDate: shift(c.dueDate),
                isDone: false,
              })),
            },
          },
        });
        for (const grant of t.access.filter((a) => a.source === 'MANUAL' && a.level !== 'NONE')) {
          try {
            await activeWorkUser(tx, user.organizationId, grant.userId);
            await tx.workTaskAccess.create({
              data: {
                organizationId: user.organizationId,
                taskId: copy.id,
                userId: grant.userId,
                source: 'MANUAL',
                level: grant.level,
                canDeleteFiles: false,
              },
            });
          } catch (e) {
            if (!(e instanceof BadRequestException) && !(e instanceof Error && 'getStatus' in e))
              throw e;
          }
        }
        const recipients = assignees.map((a) => a.employeeId);
        await this.collab.notify(
          user.organizationId,
          recipients,
          {
            type: 'TASK_ASSIGNED',
            title: 'Được giao việc: ' + copy.title,
            taskId: copy.id,
            projectId: copy.projectId,
            eventKey: operationKey ? 'business:' + operationKey : 'recurrence:' + key,
          },
          tx,
        );
        await emitWorkAutomation(tx, copy, 'TASK_CREATED');
        await emitWorkAssignment(tx, copy);
        await tx.workTaskStatusHistory.create({
          data: {
            organizationId: user.organizationId,
            taskId: copy.id,
            toColumnId: column.id,
            toColumnKey: column.key,
            action: 'MOVE',
            actorId: user.employeeId || null,
          },
        });
        await tx.workAuditLog.create({
          data: {
            organizationId: user.organizationId,
            actorId: user.employeeId || null,
            taskId: copy.id,
            projectId: copy.projectId,
            action: 'TEMPLATE_INSTANTIATE',
            entityType: 'WorkTask',
            entityId: copy.id,
            metadata: { templateId: id, date },
          },
        });
        return { task: copy, created: true, recipients };
      },
      { timeout: 15000 },
    );
    await this.collab.invalidateInbox(user.organizationId, result.recipients);
    return result;
  }
}
