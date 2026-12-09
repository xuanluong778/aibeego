import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PlanPolicy, Prisma, type WorkOutbox } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { requireWorkAdmin } from './work-automation.service';
import { requireWorkTaskAccess } from './work-access';
import { WorkTemplateService, localWorkDay } from './work-template.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { queueWorkEvent, WorkOutboxService } from './work-outbox.service';
const SOURCES: Record<string, { type: string; feature: string }> = {
  LEAD_CREATED: { type: 'LEAD', feature: 'crm' },
  LEAD_STATUS_CHANGED: { type: 'LEAD', feature: 'crm' },
  SALES_PAYMENT_RECORDED: { type: 'SALES_ORDER', feature: 'sales' },
};
@Injectable()
export class WorkIntegrationService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly templates: WorkTemplateService,
    private readonly workspace: WorkWorkspaceService,
    private readonly outbox: WorkOutboxService,
  ) {}
  onModuleInit() {
    this.outbox.register('WORK_BUSINESS_EVENT', (e) => this.process(e));
  }
  private async sourcePermission(user: AuthUser, trigger: string) {
    await requireWorkAdmin(this.prisma, user);
    const source = SOURCES[trigger];
    if (!source) throw new BadRequestException('Sự kiện nguồn không được hỗ trợ');
    try {
      await new PlanPolicy(this.prisma).assertFeature(user.organizationId, source.feature);
    } catch (e) {
      if (
        e instanceof Error &&
        'code' in e &&
        ['FEATURE_NOT_IN_PLAN', 'SUBSCRIPTION_REQUIRED'].includes(String(e.code))
      )
        throw new ForbiddenException('Gói hiện tại chưa cho phép nguồn nghiệp vụ này');
      throw e;
    }
    return source;
  }
  async recentEvents(user: AuthUser, trigger: string) {
    const source = await this.sourcePermission(user, trigger);
    const events = await this.prisma.auditLog.findMany({
      where: {
        organizationId: user.organizationId,
        action: trigger,
        entityType: source.type,
        entityId: { not: null },
      },
      select: { id: true, createdAt: true, metadata: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 20,
    });
    return events.map((e) => {
      const m = (e.metadata || {}) as Record<string, unknown>,
        status =
          trigger === 'LEAD_STATUS_CHANGED'
            ? m.newStatus
            : trigger === 'LEAD_CREATED'
              ? m.pipelineStatus
              : m.status;
      return {
        id: e.id,
        createdAt: e.createdAt,
        status: typeof status === 'string' ? status.slice(0, 40) : '',
      };
    });
  }
  async list(user: AuthUser) {
    await requireWorkAdmin(this.prisma, user);
    return this.prisma.workIntegrationRule.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { runs: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });
  }
  async save(
    user: AuthUser,
    input: {
      id?: string;
      expectedVersion?: number;
      name: string;
      trigger: string;
      templateId: string;
      statuses: string[];
      enabled: boolean;
    },
  ) {
    await this.sourcePermission(user, input.trigger);
    if (
      typeof input.name !== 'string' ||
      !input.name.trim() ||
      input.name.length > 120 ||
      typeof input.enabled !== 'boolean' ||
      !Array.isArray(input.statuses) ||
      input.statuses.length > 20 ||
      input.statuses.some((s) => typeof s !== 'string' || !s || s.length > 40)
    )
      throw new BadRequestException('Cấu hình kết nối không hợp lệ');
    const template = await requireWorkTaskAccess(
      this.prisma,
      user.organizationId,
      user,
      input.templateId,
      'manageChecklist',
    );
    if (template.isArchived || template.project.isArchived)
      throw new BadRequestException('Mẫu không còn hoạt động');
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-integrations:' + user.organizationId}))`,
      );
      const data = {
        name: input.name.trim(),
        trigger: input.trigger,
        templateId: template.id,
        statuses: [...new Set(input.statuses)],
        enabled: input.enabled,
        actorUserId: user.id,
        activatedAt: new Date(),
      };
      let rule;
      if (input.id) {
        const r = await tx.workIntegrationRule.updateMany({
          where: {
            id: input.id,
            organizationId: user.organizationId,
            version: input.expectedVersion ?? -1,
          },
          data: { ...data, version: { increment: 1 } },
        });
        if (!r.count) throw new ConflictException('Kết nối đã thay đổi');
        rule = await tx.workIntegrationRule.findUniqueOrThrow({ where: { id: input.id } });
      } else {
        if (
          (await tx.workIntegrationRule.count({
            where: { organizationId: user.organizationId },
          })) >= 20
        )
          throw new BadRequestException('Tối đa 20 kết nối');
        rule = await tx.workIntegrationRule.create({
          data: { organizationId: user.organizationId, ...data },
        });
      }
      await tx.workAuditLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.employeeId || null,
          action: 'BUSINESS_INTEGRATION_SAVE',
          entityType: 'WorkIntegrationRule',
          entityId: rule.id,
          metadata: {
            version: rule.version,
            enabled: rule.enabled,
            trigger: rule.trigger,
            privacy: 'NO_SOURCE_PII_COPIED',
          },
        },
      });
      return rule;
    });
  }
  private async source(trigger: string, org: string, entityId: string) {
    if (SOURCES[trigger]?.type === 'LEAD')
      return this.prisma.lead.findFirst({
        where: { id: entityId, organizationId: org },
        select: { id: true, pipelineStatus: true },
      });
    if (SOURCES[trigger]?.type === 'SALES_ORDER')
      return this.prisma.salesOrder.findFirst({
        where: { id: entityId, organizationId: org },
        select: { id: true, code: true, paymentStatus: true, status: true },
      });
    return null;
  }
  private matches(trigger: string, statuses: string[], metadata: Prisma.JsonValue | null) {
    if (!statuses.length) return true;
    const m = (metadata || {}) as Record<string, unknown>,
      s =
        trigger === 'LEAD_STATUS_CHANGED'
          ? m.newStatus
          : trigger === 'LEAD_CREATED'
            ? m.pipelineStatus
            : m.status;
    return typeof s === 'string' && statuses.includes(s);
  }
  async dryRun(
    user: AuthUser,
    input: { trigger: string; templateId: string; auditEventId: string; statuses: string[] },
  ) {
    const source = await this.sourcePermission(user, input.trigger),
      t = await requireWorkTaskAccess(
        this.prisma,
        user.organizationId,
        user,
        input.templateId,
        'manageChecklist',
      ),
      event = await this.prisma.auditLog.findFirst({
        where: {
          id: input.auditEventId,
          organizationId: user.organizationId,
          action: input.trigger,
          entityType: source.type,
        },
      });
    if (!event?.entityId) throw new NotFoundException('Không có sự kiện nguồn phù hợp');
    return {
      matches:
        this.matches(input.trigger, input.statuses, event.metadata) &&
        !!(await this.source(input.trigger, user.organizationId, event.entityId)),
      template: { id: t.id, title: t.title },
      mutated: false,
      privacy: 'Không sao chép tên, email, điện thoại hoặc số tiền từ nguồn vào công việc.',
    };
  }
  async queueRule(id: string) {
    const rule = await this.prisma.workIntegrationRule.findUnique({ where: { id } });
    if (!rule?.enabled) return { queued: 0 };
    const source = SOURCES[rule.trigger];
    if (!source) return { queued: 0 };
    const events = await this.prisma.auditLog.findMany({
      where: {
        organizationId: rule.organizationId,
        action: rule.trigger,
        entityType: source.type,
        entityId: { not: null },
        createdAt: { gte: rule.activatedAt },
        workIntegrationRuns: { none: { ruleId: rule.id } },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 100,
    });
    let queued = 0;
    for (const event of events)
      await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-integrations:' + rule.organizationId}))`,
        );
        const current = await tx.workIntegrationRule.findUnique({ where: { id } });
        if (!current?.enabled || current.version !== rule.version) return;
        const match = this.matches(rule.trigger, rule.statuses, event.metadata),
          key = { ruleId: rule.id, sourceEventKey: event.id };
        const inserted = await tx.workIntegrationRun.createMany({
          data: [
            {
              ...key,
              ruleVersion: rule.version,
              auditEventId: event.id,
              sourceType: source.type,
              sourceEntityId: event.entityId!,
              status: match ? 'QUEUED' : 'SKIPPED',
            },
          ],
          skipDuplicates: true,
        });
        if (!inserted.count) return;
        const run = await tx.workIntegrationRun.findUniqueOrThrow({
          where: { ruleId_sourceEventKey: key },
        });
        if (match) {
          await queueWorkEvent(
            tx,
            rule.organizationId,
            'business:' + run.id,
            'WORK_BUSINESS_EVENT',
            { runId: run.id },
          );
          queued++;
        }
      });
    return { queued, scanned: events.length };
  }
  async process(event: WorkOutbox) {
    const runId = (event.payload as { runId?: string }).runId;
    if (!runId) return;
    const lease = await this.outbox.withLease('work-business:' + runId, async () => {
      const run = await this.prisma.workIntegrationRun.findFirst({
        where: { id: runId, rule: { organizationId: event.organizationId } },
        include: { rule: true, auditEvent: true },
      });
      if (!run || ['APPLIED', 'SKIPPED', 'CANCELLED'].includes(run.status)) return;
      const rule = run.rule;
      try {
        if (
          !rule.enabled ||
          rule.version !== run.ruleVersion ||
          !run.auditEvent ||
          run.auditEvent.organizationId !== event.organizationId
        )
          throw new ForbiddenException();
        const actor = await this.workspace.resolveContext(
          { id: rule.actorUserId } as AuthUser,
          event.organizationId,
        );
        await this.sourcePermission(actor, rule.trigger);
        const source = await this.source(rule.trigger, event.organizationId, run.sourceEntityId);
        if (!source) throw new ForbiddenException();
        const currentStatus =
          'pipelineStatus' in source ? source.pipelineStatus : source.paymentStatus;
        if (rule.statuses.length && !rule.statuses.includes(currentStatus))
          throw new ForbiddenException();
        if ('status' in source && ['CANCELLED', 'RETURNED'].includes(source.status))
          throw new ForbiddenException();
        const template = await requireWorkTaskAccess(
          this.prisma,
          event.organizationId,
          actor,
          rule.templateId,
          'manageChecklist',
        );
        if (template.isArchived || template.project.isArchived) throw new ForbiddenException();
        const result = await this.templates.instantiate(
          actor,
          template.id,
          localWorkDay('Asia/Ho_Chi_Minh'),
          false,
          'business:' + run.id,
        );
        await this.prisma.workIntegrationRun.update({
          where: { id: run.id },
          data: { status: 'APPLIED', taskId: result.task.id, errorCode: null },
        });
      } catch (e) {
        const permanent =
          e instanceof ForbiddenException ||
          e instanceof BadRequestException ||
          e instanceof NotFoundException ||
          (e instanceof Error &&
            'code' in e &&
            ['FEATURE_NOT_IN_PLAN', 'SUBSCRIPTION_REQUIRED'].includes(String(e.code)));
        await this.prisma.workIntegrationRun.update({
          where: { id: run.id },
          data: {
            status: permanent ? 'CANCELLED' : 'FAILED',
            errorCode: permanent ? 'SOURCE_PERMISSION_CHANGED' : 'BUSINESS_EVENT_RETRY',
          },
        });
        if (!permanent) throw e;
      }
    });
    if (!lease.acquired) throw new ConflictException('Sự kiện đang được xử lý');
  }
  async taskSources(user: AuthUser, id: string) {
    await requireWorkTaskAccess(this.prisma, user.organizationId, user, id);
    const runs = await this.prisma.workIntegrationRun.findMany({
      where: { taskId: id, rule: { organizationId: user.organizationId }, status: 'APPLIED' },
      include: { rule: true },
      take: 20,
    });
    if (!runs.length) return { items: [], restricted: false };
    try {
      await requireWorkAdmin(this.prisma, user);
    } catch (e) {
      if (e instanceof ForbiddenException) return { items: [], restricted: true };
      throw e;
    }
    const items = [];
    for (const run of runs) {
      try {
        await this.sourcePermission(user, run.rule.trigger);
        const source = await this.source(run.rule.trigger, user.organizationId, run.sourceEntityId);
        if (!source) continue;
        items.push({
          type: run.sourceType,
          label:
            run.sourceType === 'LEAD'
              ? 'Sự kiện khách hàng tiềm năng'
              : 'Thanh toán đơn ' + ('code' in source ? source.code : ''),
          href:
            run.sourceType === 'LEAD'
              ? '/leads?id=' + encodeURIComponent(source.id)
              : '/sales/orders',
        });
      } catch (e) {
        if (e instanceof ForbiddenException) continue;
        throw e;
      }
    }
    return { items, restricted: items.length !== runs.length };
  }
  async scan() {
    await this.outbox.withLease('work-business-scan', async () => {
      const key = 'work-business-rule-cursor',
        cursor = await this.prisma.workScheduleLease.findUnique({ where: { id: key } }),
        rules = await this.prisma.workIntegrationRule.findMany({
          where: {
            enabled: true,
            organization: { isActive: true },
            ...(cursor?.cursor ? { id: { gt: cursor.cursor } } : {}),
          },
          orderBy: { id: 'asc' },
          take: 50,
        });
      for (const r of rules) await this.queueRule(r.id);
      const next = rules.length === 50 ? rules.at(-1)!.id : null;
      await this.prisma.workScheduleLease.upsert({
        where: { id: key },
        create: { id: key, token: '', expiresAt: new Date(0), cursor: next },
        update: { cursor: next },
      });
    });
  }
}
