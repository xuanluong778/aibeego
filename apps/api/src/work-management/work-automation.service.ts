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
import { activeWorkUser } from './work-responsibility.service';
import { requireWorkTaskAccess } from './work-access';
import { WorkOutboxService } from './work-outbox.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { deliverWorkNotification } from './work-assignment-delivery';

export const WORK_TRIGGERS = [
  'TASK_CREATED',
  'TASK_MOVED',
  'BLOCK',
  'UNBLOCK',
  'SUBMIT_REVIEW',
  'APPROVE',
  'REQUEST_FIX',
  'OVERDUE',
  'DEADLINE',
] as const;
type RuleDefinition = {
  projectId?: string;
  priority?: string;
  columnKey?: string;
  titleContains?: string;
  blocked?: boolean;
  cooldownMinutes: number;
  actions: Array<
    { type: 'SET_PRIORITY'; priority: string } | { type: 'NOTIFY_OWNER'; message: string }
  >;
};
export async function requireWorkAdmin(db: PrismaService, user: AuthUser) {
  await activeWorkUser(db, user.organizationId, user.id);
  const a = await db.user.findUniqueOrThrow({ where: { id: user.id }, include: { role: true } });
  if (
    a.organizationId !== user.organizationId ||
    a.accountScope !== 'FULL' ||
    !['OWNER', 'SUPER_ADMIN'].includes(a.role.code)
  )
    throw new ForbiddenException('Chỉ chủ không gian được cấu hình tự động hóa');
}
export function ruleDefinition(raw: unknown): RuleDefinition {
  const d = raw as RuleDefinition,
    priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  if (
    !d ||
    !Number.isInteger(d.cooldownMinutes) ||
    d.cooldownMinutes < 0 ||
    d.cooldownMinutes > 10080 ||
    !Array.isArray(d.actions) ||
    d.actions.length < 1 ||
    d.actions.length > 5 ||
    d.actions.some(
      (a) =>
        !a ||
        !['SET_PRIORITY', 'NOTIFY_OWNER'].includes(a.type) ||
        (a.type === 'SET_PRIORITY' && !priorities.includes(a.priority)) ||
        (a.type === 'NOTIFY_OWNER' &&
          (typeof a.message !== 'string' || a.message.length < 1 || a.message.length > 500)),
    ) ||
    [d.projectId, d.columnKey, d.titleContains].some(
      (s) => s !== undefined && (typeof s !== 'string' || s.length > 120),
    ) ||
    (d.priority !== undefined && !priorities.includes(d.priority)) ||
    (d.blocked !== undefined && typeof d.blocked !== 'boolean')
  )
    throw new BadRequestException('Quy tắc không hợp lệ');
  return {
    projectId: d.projectId,
    priority: d.priority,
    columnKey: d.columnKey,
    titleContains: d.titleContains,
    blocked: d.blocked,
    cooldownMinutes: d.cooldownMinutes,
    actions: d.actions.map((a) =>
      a.type === 'SET_PRIORITY'
        ? { type: a.type, priority: a.priority }
        : { type: a.type, message: a.message },
    ),
  };
}
/** Called in the domain transaction. Disabled workspaces add no queue records. */
export { emitWorkAutomation } from './work-events';
@Injectable()
export class WorkAutomationService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: WorkOutboxService,
    private readonly workspace: WorkWorkspaceService,
  ) {}
  onModuleInit() {
    this.outbox.register('AUTOMATION_EVENT', (e) => this.process(e));
  }
  async list(user: AuthUser) {
    await requireWorkAdmin(this.prisma, user);
    return this.prisma.workAutomationRule.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { runs: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });
  }
  async save(
    user: AuthUser,
    input: {
      id?: string;
      expectedVersion?: number;
      name: string;
      enabled: boolean;
      trigger: string;
      definition: unknown;
    },
  ) {
    await requireWorkAdmin(this.prisma, user);
    const definition = ruleDefinition(input.definition);
    if (
      typeof input.name !== 'string' ||
      !input.name.trim() ||
      input.name.length > 120 ||
      typeof input.enabled !== 'boolean' ||
      !WORK_TRIGGERS.includes(input.trigger as (typeof WORK_TRIGGERS)[number])
    )
      throw new BadRequestException('Cấu hình không hợp lệ');
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-rules:' + user.organizationId}))`,
      );
      if (
        definition.projectId &&
        !(await tx.workProject.count({
          where: {
            id: definition.projectId,
            organizationId: user.organizationId,
            isArchived: false,
          },
        }))
      )
        throw new BadRequestException('Dự án không hợp lệ');
      let rule;
      if (input.id) {
        const r = await tx.workAutomationRule.updateMany({
          where: {
            id: input.id,
            organizationId: user.organizationId,
            version: input.expectedVersion ?? -1,
          },
          data: {
            name: input.name.trim(),
            enabled: input.enabled,
            trigger: input.trigger,
            actorUserId: user.id,
            definition: definition as unknown as Prisma.InputJsonValue,
            version: { increment: 1 },
          },
        });
        if (!r.count) throw new ConflictException('Quy tắc đã thay đổi');
        rule = await tx.workAutomationRule.findUniqueOrThrow({ where: { id: input.id } });
      } else {
        if (
          (await tx.workAutomationRule.count({ where: { organizationId: user.organizationId } })) >=
          100
        )
          throw new BadRequestException('Tối đa 100 quy tắc');
        rule = await tx.workAutomationRule.create({
          data: {
            organizationId: user.organizationId,
            actorUserId: user.id,
            name: input.name.trim(),
            enabled: input.enabled,
            trigger: input.trigger,
            definition: definition as unknown as Prisma.InputJsonValue,
          },
        });
      }
      await tx.workAuditLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.employeeId || null,
          action: 'AUTOMATION_SAVE',
          entityType: 'WorkAutomationRule',
          entityId: rule.id,
          metadata: { version: rule.version, enabled: rule.enabled },
        },
      });
      return rule;
    });
  }
  matches(
    d: RuleDefinition,
    t: {
      projectId: string;
      priority: string;
      title: string;
      blockedReason: string | null;
      column: { key: string };
    },
  ) {
    return (
      (!d.projectId || d.projectId === t.projectId) &&
      (!d.priority || d.priority === t.priority) &&
      (!d.columnKey || d.columnKey === t.column.key) &&
      (!d.titleContains ||
        t.title.toLocaleLowerCase().includes(d.titleContains.toLocaleLowerCase())) &&
      (d.blocked === undefined || d.blocked === !!t.blockedReason)
    );
  }
  async dryRun(user: AuthUser, taskId: string, definition: unknown) {
    await requireWorkAdmin(this.prisma, user);
    const d = ruleDefinition(definition),
      t = await requireWorkTaskAccess(
        this.prisma,
        user.organizationId,
        user,
        taskId,
        'manageChecklist',
      );
    return { matches: this.matches(d, t), actions: d.actions, mutated: false };
  }
  async process(event: WorkOutbox) {
    const p = event.payload as { taskId?: string; trigger?: string; depth?: number };
    if (!p.taskId || !p.trigger || p.depth !== 0) return;
    const rules = await this.prisma.workAutomationRule.findMany({
      where: {
        organizationId: event.organizationId,
        enabled: true,
        trigger: p.trigger,
        updatedAt: { lte: event.createdAt },
      },
      orderBy: { id: 'asc' },
      take: 100,
    });
    for (const seed of rules) {
      let actor: AuthUser;
      try {
        actor = await this.workspace.resolveContext(
          { id: seed.actorUserId } as AuthUser,
          event.organizationId,
        );
        await requireWorkAdmin(this.prisma, actor);
      } catch (e) {
        if (e instanceof BadRequestException || e instanceof ForbiddenException) continue;
        throw e;
      }
      await this.prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw(
            Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-rules:' + event.organizationId}))`,
          );
          await tx.$executeRaw(
            Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-task:' + p.taskId}))`,
          );
          const rule = await tx.workAutomationRule.findUniqueOrThrow({ where: { id: seed.id } });
          if (
            !rule.enabled ||
            rule.version !== seed.version ||
            (await tx.workAutomationRun.findUnique({
              where: { ruleId_eventKey: { ruleId: rule.id, eventKey: event.eventKey } },
            }))
          )
            return;
          const d = ruleDefinition(rule.definition);
          let status = 'SKIPPED',
            reason = 'NO_MATCH';
          let t;
          try {
            await activeWorkUser(tx, event.organizationId, actor.id);
            t = await requireWorkTaskAccess(
              tx as unknown as PrismaService,
              event.organizationId,
              actor,
              p.taskId!,
              'manageChecklist',
            );
          } catch (e) {
            if (
              !(e instanceof ForbiddenException) &&
              !(e instanceof BadRequestException) &&
              !(e instanceof Error && 'getStatus' in e)
            )
              throw e;
            reason = 'NO_PERMISSION';
          }
          if (t && !t.isArchived && !t.project.isArchived && this.matches(d, t)) {
            const recent =
              d.cooldownMinutes > 0 &&
              (await tx.workAutomationRun.count({
                where: {
                  ruleId: rule.id,
                  taskId: t.id,
                  status: 'APPLIED',
                  createdAt: { gte: new Date(Date.now() - d.cooldownMinutes * 60000) },
                },
              }));
            if (recent) reason = 'COOLDOWN';
            else {
              for (let i = 0; i < d.actions.length; i++) {
                const a = d.actions[i]!;
                if (a.type === 'SET_PRIORITY')
                  await tx.workTask.update({
                    where: { id: t.id },
                    data: { priority: a.priority, version: { increment: 1 } },
                  });
                else if (actor.employeeId)
                  await deliverWorkNotification(tx, event.organizationId, [actor.employeeId], {
                    type: 'WORK_AUTOMATION',
                    title: a.message,
                    taskId: t.id,
                    projectId: t.projectId,
                    eventKey: `rule:${rule.id}:${event.id}:${i}`,
                  });
              }
              status = 'APPLIED';
              reason = 'MATCH';
              await tx.workAuditLog.create({
                data: {
                  organizationId: event.organizationId,
                  actorId: actor.employeeId || null,
                  taskId: t.id,
                  projectId: t.projectId,
                  action: 'AUTOMATION_APPLY',
                  entityType: 'WorkTask',
                  entityId: t.id,
                  metadata: { ruleId: rule.id, version: rule.version, eventKey: event.eventKey },
                },
              });
            }
          }
          await tx.workAutomationRun.create({
            data: {
              ruleId: rule.id,
              eventKey: event.eventKey,
              taskId: p.taskId!,
              ruleVersion: rule.version,
              status,
              detail: { reason, actions: status === 'APPLIED' ? d.actions : [] },
            },
          });
        },
        { timeout: 15000 },
      );
    }
  }
}
