import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, type WorkOutbox } from '@marketingspa/database';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkAiService } from './work-ai.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { WorkCollabService } from './work-collab.service';
import { WorkOutboxService, queueWorkEvent } from './work-outbox.service';
import { requireWorkAdmin } from './work-automation.service';
import { activeWorkUser } from './work-responsibility.service';
import { resolveWorkScope, workTaskVisibilityWhere } from './work-management.scope';
import {
  reportTimezone,
  reportLocal,
  reportIsQuiet,
  shiftReportDay,
  zonedReportHour,
} from './work-report-time';
type Config = { period: 'DAY' | 'WEEK'; timezone: string; projectId?: string | null };
type Evidence = {
  id: string;
  title: string;
  status: string;
  deadline: string | null;
  blocked: boolean;
  href: string;
};
type Facts = {
  snapshotAt: string;
  timezone: string;
  from: string;
  to: string;
  counts: {
    total: number;
    open: number;
    done: number;
    completedInPeriod: number;
    overdue: number;
    blocked: number;
    waitingAcceptance: number;
    pendingReview: number;
    unassigned: number;
  };
  examples: Evidence[];
  examplesLimited: boolean;
  definition: string;
};
const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
function config(input: Config): Config {
  if (!['DAY', 'WEEK'].includes(input.period))
    throw new BadRequestException('Kỳ báo cáo không hợp lệ');
  return {
    period: input.period,
    timezone: reportTimezone(input.timezone),
    projectId: input.projectId || null,
  };
}
export function reportNarrative(raw: unknown, ids: Set<string>) {
  const v = raw as {
    summary: string;
    actions: Array<{ text: string; taskIds: string[] }>;
    risks: string[];
  };
  if (
    !v ||
    typeof v.summary !== 'string' ||
    v.summary.length > 2000 ||
    !Array.isArray(v.actions) ||
    v.actions.length > 5 ||
    v.actions.some(
      (a) =>
        !a ||
        typeof a.text !== 'string' ||
        a.text.length > 400 ||
        !Array.isArray(a.taskIds) ||
        a.taskIds.length > 5 ||
        a.taskIds.some((id) => typeof id !== 'string' || !ids.has(id)),
    ) ||
    !Array.isArray(v.risks) ||
    v.risks.length > 5 ||
    v.risks.some((s) => typeof s !== 'string' || s.length > 400)
  )
    throw new BadRequestException('Nhận xét AI không đúng cấu trúc hoặc liên kết kiểm chứng');
  const text = [v.summary, ...v.actions.map((a) => a.text), ...v.risks].join(' ');
  if (/lười biếng|sa thải|kỷ luật|xếp hạng nhân viên|disciplin|lazy employee/i.test(text))
    throw new BadRequestException('Báo cáo không được đánh giá phẩm chất hoặc kỷ luật nhân viên');
  return {
    summary: v.summary,
    actions: v.actions.map((a) => ({ text: a.text, taskIds: a.taskIds })),
    risks: v.risks,
  };
}
@Injectable()
export class WorkReportService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: WorkAiService,
    private readonly workspace: WorkWorkspaceService,
    private readonly outbox: WorkOutboxService,
    private readonly collab: WorkCollabService,
  ) {}
  onModuleInit() {
    this.outbox.register('WORK_REPORT', (e) => this.process(e));
  }
  async collect(
    user: AuthUser,
    input: Config,
    snapshotAt: Date,
    digestOnly = false,
    db: PrismaService = this.prisma,
  ) {
    const c = config(input),
      local = reportLocal(c.timezone, snapshotAt),
      from = c.period === 'WEEK' ? shiftReportDay(local.day, -6) : local.day,
      to = shiftReportDay(local.day, 1),
      fromTime = zonedReportHour(from, 0, c.timezone),
      toTime = zonedReportHour(to, 0, c.timezone),
      scope = await resolveWorkScope(db, user.organizationId, user),
      digest = createHash('sha256');
    digest.update(user.id + ':' + user.organizationId + ':' + (c.projectId || 'all') + '\n');
    const facts: Facts = {
      snapshotAt: snapshotAt.toISOString(),
      timezone: c.timezone,
      from,
      to,
      counts: {
        total: 0,
        open: 0,
        done: 0,
        completedInPeriod: 0,
        overdue: 0,
        blocked: 0,
        waitingAcceptance: 0,
        pendingReview: 0,
        unassigned: 0,
      },
      examples: [],
      examplesLimited: false,
      definition:
        'Tổng trạng thái tại thời điểm chụp; hoàn thành trong kỳ theo múi giờ. Chỉ gồm việc chưa lưu trữ, không phải mẫu, được tài khoản này phép xem. Mẫu kiểm chứng được giới hạn; số đếm không bị cắt.',
    };
    let cursor: string | undefined,
      examples = 0;
    while (true) {
      const page = await db.workTask.findMany({
        where: {
          organizationId: user.organizationId,
          deletedAt: null,
          createdAt: { lte: snapshotAt },
          ...(c.projectId ? { projectId: c.projectId } : {}),
          ...workTaskVisibilityWhere(scope, user),
          ...(cursor ? { id: { gt: cursor } } : {}),
        },
        select: {
          id: true,
          title: true,
          projectId: true,
          isArchived: true,
          isRecurrenceTemplate: true,
          deadline: true,
          completedAt: true,
          blockedReason: true,
          acceptanceStatus: true,
          primaryAssigneeId: true,
          assignees: { select: { employeeId: true } },
          project: { select: { isArchived: true } },
          column: { select: { key: true } },
        },
        orderBy: { id: 'asc' },
        take: 500,
      });
      for (const t of page) {
        digest.update(t.id + '\n');
        if (digestOnly || t.isArchived || t.project.isArchived || t.isRecurrenceTemplate) continue;
        const k = t.column.key,
          done = k === 'DONE',
          deadline = t.deadline?.toISOString().slice(0, 10) || null,
          overdue = !done && !!deadline && deadline < local.day,
          waiting = ['PENDING', 'DECLINED'].includes(t.acceptanceStatus),
          unassigned = !t.primaryAssigneeId && !t.assignees.length;
        facts.counts.total++;
        if (done) facts.counts.done++;
        else facts.counts.open++;
        if (done && t.completedAt && t.completedAt >= fromTime && t.completedAt < toTime)
          facts.counts.completedInPeriod++;
        if (overdue) facts.counts.overdue++;
        if (!done && t.blockedReason) facts.counts.blocked++;
        if (!done && waiting) facts.counts.waitingAcceptance++;
        if (k === 'PENDING_REVIEW') facts.counts.pendingReview++;
        if (!done && unassigned) facts.counts.unassigned++;
        if (
          overdue ||
          (!done && !!t.blockedReason) ||
          waiting ||
          k === 'PENDING_REVIEW' ||
          unassigned ||
          (done && t.completedAt && t.completedAt >= fromTime && t.completedAt < toTime)
        ) {
          examples++;
          if (facts.examples.length < 12)
            facts.examples.push({
              id: t.id,
              title: t.title.slice(0, 120),
              status: k,
              deadline,
              blocked: !!t.blockedReason,
              href: `/work-management?workspaceId=${encodeURIComponent(user.organizationId)}&projectId=${encodeURIComponent(t.projectId)}&taskId=${encodeURIComponent(t.id)}`,
            });
        }
      }
      if (page.length < 500) break;
      cursor = page.at(-1)!.id;
    }
    facts.examplesLimited = examples > facts.examples.length;
    return { facts, digest: digest.digest('hex') };
  }
  async facts(user: AuthUser, input: Config) {
    const actor = await this.workspace.resolveContext(user, user.organizationId);
    return (
      await this.prisma.$transaction(
        (tx) => this.collect(actor, input, new Date(), false, tx as unknown as PrismaService),
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 20000 },
      )
    ).facts;
  }
  async list(user: AuthUser) {
    await this.workspace.resolveContext(user, user.organizationId);
    return this.prisma.workReport.findMany({
      where: { organizationId: user.organizationId, userId: user.id },
      select: {
        id: true,
        period: true,
        status: true,
        snapshotAt: true,
        credits: true,
        errorCode: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
  async get(user: AuthUser, id: string) {
    const actor = await this.workspace.resolveContext(user, user.organizationId),
      r = await this.prisma.workReport.findFirst({
        where: { id, organizationId: actor.organizationId, userId: actor.id },
      });
    if (!r) throw new NotFoundException('Không tìm thấy báo cáo');
    const current = await this.collect(
      actor,
      { period: r.period as Config['period'], timezone: r.timezone, projectId: r.projectId },
      r.snapshotAt,
      true,
    );
    if (current.digest !== r.scopeDigest) {
      await this.prisma.workReport.update({
        where: { id: r.id },
        data: { status: 'RESTRICTED', errorCode: 'REPORT_SCOPE_CHANGED' },
      });
      throw new ForbiddenException('Phạm vi truy cập đã thay đổi; cần tạo lại báo cáo');
    }
    return r;
  }
  async generate(user: AuthUser, input: Config & { requestId: string }, now = new Date()) {
    const actor = await this.workspace.resolveContext(user, user.organizationId),
      c = config(input);
    if (!/^[-\w:]{8,100}$/.test(input.requestId))
      throw new BadRequestException('Mã yêu cầu không hợp lệ');
    const inputHash = hash(c);
    const existing = await this.prisma.workReport.findUnique({
      where: {
        organizationId_userId_requestKey: {
          organizationId: actor.organizationId,
          userId: actor.id,
          requestKey: input.requestId,
        },
      },
    });
    const prepared = existing
      ? null
      : await this.prisma.$transaction(
          (tx) => this.collect(actor, c, now, false, tx as unknown as PrismaService),
          { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 20000 },
        );
    const row = await this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-report:' + actor.organizationId + ':' + actor.id + ':' + input.requestId}))`,
        );
        const old = await tx.workReport.findUnique({
          where: {
            organizationId_userId_requestKey: {
              organizationId: actor.organizationId,
              userId: actor.id,
              requestKey: input.requestId,
            },
          },
        });
        if (old) {
          if (old.inputHash !== inputHash)
            throw new ConflictException('Mã yêu cầu đã dùng cho kỳ khác');
          return old;
        }
        const snapshot = prepared;
        if (!snapshot) throw new ConflictException('Báo cáo đã thay đổi; hãy tạo yêu cầu mới');
        return tx.workReport.create({
          data: {
            organizationId: actor.organizationId,
            userId: actor.id,
            requestKey: input.requestId,
            inputHash,
            period: c.period,
            timezone: c.timezone,
            projectId: c.projectId,
            snapshotAt: now,
            scopeDigest: snapshot.digest,
            facts: snapshot.facts as unknown as Prisma.InputJsonValue,
          },
        });
      },
      { timeout: 20000 },
    );
    if (['READY', 'DELIVERED'].includes(row.status)) return this.get(actor, row.id);
    if (row.status !== 'GENERATING')
      throw new ConflictException('Báo cáo đã dừng; hãy tạo yêu cầu mới');
    const execution = await this.outbox.withLease('work-report-generate:' + row.id, async () => {
      const latest = await this.prisma.workReport.findUniqueOrThrow({ where: { id: row.id } });
      if (['READY', 'DELIVERED'].includes(latest.status)) return this.get(actor, row.id);
      if (latest.status !== 'GENERATING')
        throw new ConflictException('Báo cáo đã dừng; hãy tạo yêu cầu mới');
      const facts = row.facts as unknown as Facts,
        ids = new Set(facts.examples.map((e) => e.id));
      try {
        const current = await this.collect(actor, c, row.snapshotAt, true);
        if (current.digest !== row.scopeDigest)
          throw new ForbiddenException('Phạm vi dữ liệu đã thay đổi');
        const response = facts.counts.total
          ? await this.ai.run(
              actor,
              'report:' + row.id,
              'REPORT',
              {},
              {
                facts,
                contract: {
                  summary: 'at most 500 characters; distinguish facts and suggestions',
                  actions:
                    'at most 3 {text: <=160 chars, taskIds: only IDs present in facts.examples}',
                  risks:
                    'at most 3 short uncertainties, no employee character or disciplinary scoring',
                  counts: 'server counts are authoritative; never replace or invent counts',
                },
              },
              (raw) => reportNarrative(raw, ids),
            )
          : {
              credits: 0,
              result: {
                summary: 'Chưa có công việc trong phạm vi được xem.',
                actions: [],
                risks: [],
              },
            };
        await this.prisma.workReport.updateMany({
          where: { id: row.id, status: 'GENERATING' },
          data: {
            status: 'READY',
            credits: response.credits,
            narrative: response.result as unknown as Prisma.InputJsonValue,
            errorCode: null,
          },
        });
        return this.get(actor, row.id);
      } catch (e) {
        const usage = await this.prisma.workAiRequest.findUnique({
          where: {
            organizationId_userId_requestKey: {
              organizationId: actor.organizationId,
              userId: actor.id,
              requestKey: 'report:' + row.id,
            },
          },
        });
        await this.prisma.workReport.updateMany({
          where: { id: row.id, status: 'GENERATING' },
          data: {
            status: e instanceof ForbiddenException ? 'RESTRICTED' : 'FAILED',
            credits: usage?.chargedCredits || 0,
            errorCode: 'WORK_REPORT_GENERATION_FAILED',
          },
        });
        throw e;
      }
    });
    if (!execution.acquired) throw new ConflictException('Báo cáo đang được tổng hợp');
    return execution.result!;
  }
  async schedules(user: AuthUser) {
    await requireWorkAdmin(this.prisma, user);
    return this.prisma.workReportSchedule.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
  }
  async schedule(
    user: AuthUser,
    input: {
      id?: string;
      expectedVersion?: number;
      enabled: boolean;
      period: 'DAY' | 'WEEK';
      timezone: string;
      sendHour: number;
      weekDay: number;
      weekdays: number[];
      quietStart: number;
      quietEnd: number;
      recipientUserIds: string[];
    },
  ) {
    await requireWorkAdmin(this.prisma, user);
    config(input);
    if (
      typeof input.enabled !== 'boolean' ||
      ![input.sendHour, input.quietStart, input.quietEnd].every(
        (h) => Number.isInteger(h) && h >= 0 && h <= 23,
      ) ||
      !Number.isInteger(input.weekDay) ||
      input.weekDay < 0 ||
      input.weekDay > 6 ||
      !Array.isArray(input.weekdays) ||
      !input.weekdays.length ||
      input.weekdays.length > 7 ||
      input.weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6) ||
      !Array.isArray(input.recipientUserIds) ||
      input.recipientUserIds.length > 20 ||
      (input.enabled && !input.recipientUserIds.length) ||
      input.recipientUserIds.some((id) => typeof id !== 'string' || id.length > 80)
    )
      throw new BadRequestException('Lịch báo cáo không hợp lệ');
    if (reportIsQuiet(input.sendHour, input.quietStart, input.quietEnd))
      throw new BadRequestException('Giờ gửi nằm trong khoảng yên lặng');
    for (const id of input.recipientUserIds)
      await activeWorkUser(this.prisma, user.organizationId, id);
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-report-schedule:' + user.organizationId}))`,
      );
      const data = {
        actorUserId: user.id,
        enabled: input.enabled,
        period: input.period,
        timezone: input.timezone,
        sendHour: input.sendHour,
        weekDay: input.weekDay,
        weekdays: [...new Set(input.weekdays)],
        quietStart: input.quietStart,
        quietEnd: input.quietEnd,
        recipientUserIds: [...new Set(input.recipientUserIds)],
      };
      let r;
      if (input.id) {
        const changed = await tx.workReportSchedule.updateMany({
          where: {
            id: input.id,
            organizationId: user.organizationId,
            version: input.expectedVersion ?? -1,
          },
          data: { ...data, version: { increment: 1 } },
        });
        if (!changed.count) throw new ConflictException('Lịch đã thay đổi');
        r = await tx.workReportSchedule.findUniqueOrThrow({ where: { id: input.id } });
      } else {
        if (
          (await tx.workReportSchedule.count({ where: { organizationId: user.organizationId } })) >=
          10
        )
          throw new BadRequestException('Tối đa 10 lịch');
        r = await tx.workReportSchedule.create({
          data: { organizationId: user.organizationId, ...data },
        });
      }
      await tx.workAuditLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.employeeId || null,
          action: 'WORK_REPORT_SCHEDULE',
          entityType: 'WorkReportSchedule',
          entityId: r.id,
          metadata: {
            version: r.version,
            enabled: r.enabled,
            recipients: r.recipientUserIds.length,
          },
        },
      });
      return r;
    });
  }
  async process(event: WorkOutbox, now = new Date()) {
    const p = event.payload as {
      scheduleId?: string;
      version?: number;
      userId?: string;
      day?: string;
    };
    if (!p.scheduleId || !p.userId || !p.day) return;
    const s = await this.prisma.workReportSchedule.findFirst({
      where: { id: p.scheduleId, organizationId: event.organizationId },
    });
    if (!s?.enabled || s.version !== p.version || !s.recipientUserIds.includes(p.userId)) return;
    try {
      const owner = await this.workspace.resolveContext(
        { id: s.actorUserId } as AuthUser,
        event.organizationId,
      );
      await requireWorkAdmin(this.prisma, owner);
      const actor = await this.workspace.resolveContext(
          { id: p.userId } as AuthUser,
          event.organizationId,
        ),
        local = reportLocal(s.timezone, now);
      if (local.day !== p.day) return;
      if (reportIsQuiet(local.hour, s.quietStart, s.quietEnd)) {
        const day =
          s.quietStart > s.quietEnd && local.hour >= s.quietStart
            ? shiftReportDay(local.day, 1)
            : local.day;
        await this.outbox.defer(
          event,
          zonedReportHour(day, s.quietEnd, s.timezone),
          'WORK_QUIET_HOURS',
        );
        return;
      }
      const r = await this.generate(
        actor,
        {
          period: s.period as Config['period'],
          timezone: s.timezone,
          requestId: `schedule:${s.id}:${p.day}`,
        },
        now,
      );
      await this.get(actor, r.id);
      await this.prisma.$transaction(async (tx) => {
        const fresh = await tx.workReportSchedule.findUniqueOrThrow({ where: { id: s.id } });
        if (!fresh.enabled || fresh.version !== s.version) return;
        await activeWorkUser(tx, event.organizationId, actor.id);
        await tx.workNotification.createMany({
          skipDuplicates: true,
          data: [
            {
              organizationId: event.organizationId,
              recipientUserId: actor.id,
              recipientId: actor.employeeId || null,
              eventKey: 'work-report:' + r.id,
              reportId: r.id,
              type: 'WORK_REPORT_READY',
              title: 'Báo cáo công việc đã sẵn sàng',
              body: 'Mở báo cáo để xem số liệu và liên kết kiểm chứng.',
            },
          ],
        });
        await tx.workReport.update({ where: { id: r.id }, data: { status: 'DELIVERED' } });
      });
      await this.collab.invalidateInbox(
        event.organizationId,
        actor.employeeId ? [actor.employeeId] : [],
        [actor.id],
      );
    } catch (e) {
      if (
        e instanceof ForbiddenException ||
        e instanceof NotFoundException ||
        e instanceof BadRequestException
      )
        return;
      throw e;
    }
  }
  async scan(now = new Date()) {
    await this.outbox.withLease('work-report-scan', async () => {
      const key = 'work-report-schedule-cursor',
        cursor = await this.prisma.workScheduleLease.findUnique({ where: { id: key } }),
        schedules = await this.prisma.workReportSchedule.findMany({
          where: {
            enabled: true,
            organization: { isActive: true },
            ...(cursor?.cursor ? { id: { gt: cursor.cursor } } : {}),
          },
          orderBy: { id: 'asc' },
          take: 50,
        });
      for (const s of schedules) {
        const local = reportLocal(s.timezone, now);
        if (
          local.hour !== s.sendHour ||
          reportIsQuiet(local.hour, s.quietStart, s.quietEnd) ||
          (s.period === 'WEEK' ? local.weekDay !== s.weekDay : !s.weekdays.includes(local.weekDay))
        )
          continue;
        for (const userId of s.recipientUserIds)
          await this.prisma.$transaction((tx) =>
            queueWorkEvent(
              tx,
              s.organizationId,
              `report:${s.id}:${s.version}:${local.day}:${userId}`,
              'WORK_REPORT',
              { scheduleId: s.id, version: s.version, userId, day: local.day },
            ),
          );
      }
      const next = schedules.length === 50 ? schedules.at(-1)!.id : null;
      await this.prisma.workScheduleLease.upsert({
        where: { id: key },
        create: { id: key, token: '', expiresAt: new Date(0), cursor: next },
        update: { cursor: next },
      });
    });
  }
}
