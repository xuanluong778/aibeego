import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, type WorkOutbox } from '@marketingspa/database';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkAiService } from './work-ai.service';
import { WorkManagementService } from './work-management.service';
import { WorkLifecycleService } from './work-lifecycle.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { queueWorkEvent, WorkOutboxService } from './work-outbox.service';
import { requireWorkProjectAccess } from './work-access';
import { activeWorkUser } from './work-responsibility.service';
import { dateOnly } from './work-template.service';
export type PlanStep = {
  id: string;
  title: string;
  description: string;
  deadline: string | null;
  priority: string;
  assigneeId: string | null;
  reviewerUserId: string | null;
  completionCriteria: string;
  requireAcceptance: boolean;
  requireChecklistCompletion: boolean;
  checklist: string[];
  dependsOn: string[];
};
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(v);
export function planSteps(raw: unknown): PlanStep[] {
  if (!Array.isArray(raw) || !raw.length || raw.length > 20)
    throw new BadRequestException('Kế hoạch gồm 1 đến 20 công việc');
  if (JSON.stringify(raw).length > 60000) throw new BadRequestException('Kế hoạch quá dài');
  const steps: PlanStep[] = raw.map((s) => {
    if (
      !s ||
      !uuid(s.id) ||
      typeof s.title !== 'string' ||
      !s.title.trim() ||
      s.title.length > 300 ||
      typeof s.description !== 'string' ||
      s.description.length > 3000 ||
      typeof s.completionCriteria !== 'string' ||
      s.completionCriteria.length > 2000 ||
      !['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(s.priority) ||
      (s.assigneeId !== null && !uuid(s.assigneeId)) ||
      (s.reviewerUserId !== null && !uuid(s.reviewerUserId)) ||
      typeof s.requireAcceptance !== 'boolean' ||
      typeof s.requireChecklistCompletion !== 'boolean' ||
      (s.requireAcceptance && !s.assigneeId) ||
      !Array.isArray(s.checklist) ||
      s.checklist.length > 20 ||
      s.checklist.some((c: unknown) => typeof c !== 'string' || !c.trim() || c.length > 300) ||
      !Array.isArray(s.dependsOn) ||
      s.dependsOn.length > 20 ||
      s.dependsOn.some((x: unknown) => !uuid(x))
    )
      throw new BadRequestException('Nội dung kế hoạch không hợp lệ');
    if (
      s.deadline !== null &&
      (typeof s.deadline !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(s.deadline) ||
        !Number.isFinite(+new Date(s.deadline)) ||
        dateOnly(new Date(s.deadline)) !== s.deadline)
    )
      throw new BadRequestException('Hạn chót không hợp lệ');
    return {
      id: s.id,
      title: s.title.trim(),
      description: s.description,
      deadline: s.deadline,
      priority: s.priority,
      assigneeId: s.assigneeId,
      reviewerUserId: s.reviewerUserId,
      completionCriteria: s.completionCriteria,
      requireAcceptance: s.requireAcceptance,
      requireChecklistCompletion: s.requireChecklistCompletion,
      checklist: s.checklist.map((c: string) => c.trim()),
      dependsOn: [...new Set<string>(s.dependsOn)],
    };
  });
  const map = new Map(steps.map((s) => [s.id, s]));
  if (map.size !== steps.length)
    throw new BadRequestException('Mã công việc trong kế hoạch bị trùng');
  const visiting = new Set<string>(),
    done = new Set<string>();
  const visit = (id: string) => {
    if (visiting.has(id)) throw new BadRequestException('Phụ thuộc trong kế hoạch bị vòng lặp');
    if (done.has(id)) return;
    const s = map.get(id);
    if (!s) throw new BadRequestException('Phụ thuộc không thuộc kế hoạch');
    visiting.add(id);
    s.dependsOn.forEach(visit);
    visiting.delete(id);
    done.add(id);
  };
  steps.forEach((s) => visit(s.id));
  return steps;
}
const digest = (draft: unknown) => createHash('sha256').update(JSON.stringify(draft)).digest('hex');
@Injectable()
export class WorkPlanService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: WorkAiService,
    private readonly work: WorkManagementService,
    private readonly lifecycle: WorkLifecycleService,
    private readonly workspace: WorkWorkspaceService,
    private readonly outbox: WorkOutboxService,
  ) {}
  onModuleInit() {
    this.outbox.register('WORK_PLAN', (e) => this.process(e));
  }
  async list(user: AuthUser, projectId: string) {
    await this.workspace.resolveContext(user, user.organizationId);
    await requireWorkProjectAccess(this.prisma, user.organizationId, user, projectId, true);
    return this.prisma.workPlan.findMany({
      where: { organizationId: user.organizationId, userId: user.id, projectId },
      select: { id: true, status: true, version: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
  async get(user: AuthUser, id: string) {
    const p = await this.prisma.workPlan.findFirst({
      where: { id, organizationId: user.organizationId, userId: user.id },
    });
    if (!p) throw new NotFoundException('Không tìm thấy bản nháp');
    await this.workspace.resolveContext(user, user.organizationId);
    await requireWorkProjectAccess(this.prisma, user.organizationId, user, p.projectId, true);
    return p;
  }
  async eligible(user: AuthUser, steps: PlanStep[]) {
    for (const s of steps) {
      if (s.assigneeId) {
        const e = await this.prisma.employee.findFirst({
          where: { id: s.assigneeId, organizationId: user.organizationId, isActive: true },
          include: { workspaceMembership: true, user: true },
        });
        const uid = e?.workspaceMembership?.userId || e?.user?.id;
        if (!e || !uid)
          throw new BadRequestException(
            'Người được giao phải có tài khoản đang hoạt động trong không gian',
          );
        await activeWorkUser(this.prisma, user.organizationId, uid);
      }
      if (s.reviewerUserId)
        await activeWorkUser(this.prisma, user.organizationId, s.reviewerUserId);
    }
  }
  async draft(user: AuthUser, input: { projectId: string; requestId: string; goal: string }) {
    if (typeof input.goal !== 'string' || !input.goal.trim() || input.goal.length > 2000)
      throw new BadRequestException('Mục tiêu tối đa 2000 ký tự');
    const project = await requireWorkProjectAccess(
      this.prisma,
      user.organizationId,
      user,
      input.projectId,
      true,
    );
    if (project.isArchived) throw new BadRequestException('Dự án đã lưu trữ');
    const response = await this.ai.run(
      user,
      input.requestId,
      'PLAN',
      { projectId: project.id },
      {
        goal: input.goal,
        project: { name: project.name, description: project.description?.slice(0, 2000) },
        contract: {
          tasks:
            '1-5 items: {title:string,description:string,completionCriteria:string,checklist:string[]}. Do not assign people, invent dates or create tasks.',
        },
      },
      (raw) => {
        const v = raw as {
          tasks: Array<{
            title: string;
            description: string;
            completionCriteria: string;
            checklist: string[];
          }>;
        };
        if (!Array.isArray(v?.tasks) || !v.tasks.length || v.tasks.length > 5)
          throw new BadRequestException('AI trả về kế hoạch không hợp lệ');
        const steps = planSteps(
          v.tasks.map((s) => ({
            ...s,
            id: randomUUID(),
            deadline: null,
            priority: 'MEDIUM',
            assigneeId: null,
            reviewerUserId: null,
            requireAcceptance: false,
            requireChecklistCompletion: false,
            dependsOn: [],
          })),
        );
        return {
          tasks: steps.map(({ title, description, completionCriteria, checklist }) => ({
            title,
            description,
            completionCriteria,
            checklist,
          })),
        };
      },
    );
    // Cached AI response already contains the server-generated IDs; never regenerate them.
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-plan-ai:' + response.requestId}))`,
      );
      const old = await tx.workPlan.findUnique({ where: { aiRequestId: response.requestId } });
      if (old) return old;
      return tx.workPlan.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          projectId: project.id,
          aiRequestId: response.requestId,
          draft: planSteps(
            response.result.tasks.map((s) => ({
              ...s,
              id: randomUUID(),
              deadline: null,
              priority: 'MEDIUM',
              assigneeId: null,
              reviewerUserId: null,
              requireAcceptance: false,
              requireChecklistCompletion: false,
              dependsOn: [],
            })),
          ) as unknown as Prisma.InputJsonValue,
          expiresAt: new Date(Date.now() + 86400000),
        },
      });
    });
  }
  async edit(user: AuthUser, id: string, expectedVersion: number, raw: unknown) {
    const seed = await this.get(user, id),
      steps = planSteps(raw);
    await this.eligible(user, steps);
    const r = await this.prisma.workPlan.updateMany({
      where: {
        id: seed.id,
        version: expectedVersion,
        status: 'DRAFT',
        expiresAt: { gt: new Date() },
      },
      data: { draft: steps as unknown as Prisma.InputJsonValue, version: { increment: 1 } },
    });
    if (!r.count) throw new ConflictException('Bản nháp đã thay đổi hoặc hết hạn');
    return this.get(user, id);
  }
  async confirm(user: AuthUser, id: string, expectedVersion: number) {
    await this.get(user, id);
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'work-plan-confirm:' + id}))`,
        );
        const p = await tx.workPlan.findUniqueOrThrow({ where: { id } });
        if (p.userId !== user.id || p.organizationId !== user.organizationId)
          throw new ForbiddenException();
        if (p.status === 'APPLIED') return p;
        if (
          p.version !== expectedVersion ||
          !['DRAFT', 'FAILED'].includes(p.status) ||
          (p.status === 'DRAFT' && p.expiresAt < new Date())
        )
          throw new ConflictException('Bản nháp đã thay đổi, hết hạn hoặc đang thực hiện');
        const steps = planSteps(p.draft);
        await this.eligible(user, steps);
        const hash = digest(steps);
        if (p.approvedHash && p.approvedHash !== hash)
          throw new ConflictException('Nội dung đã duyệt không khớp');
        const updated = await tx.workPlan.update({
          where: { id },
          data: {
            status: 'APPROVED',
            version: { increment: 1 },
            approvedAt: p.approvedAt || new Date(),
            approvedHash: hash,
            errorCode: null,
          },
        });
        await queueWorkEvent(
          tx,
          user.organizationId,
          `work-plan:${id}:${updated.version}`,
          'WORK_PLAN',
          { planId: id, approvedHash: hash },
        );
        await tx.workAuditLog.create({
          data: {
            organizationId: user.organizationId,
            actorId: user.employeeId || null,
            projectId: p.projectId,
            action: 'AI_PLAN_APPROVE',
            entityType: 'WorkPlan',
            entityId: id,
            metadata: { hash, count: steps.length, version: updated.version },
          },
        });
        return updated;
      },
      { timeout: 15000 },
    );
  }
  async cancel(user: AuthUser, id: string, expectedVersion: number) {
    await this.get(user, id);
    const r = await this.prisma.workPlan.updateMany({
      where: { id, version: expectedVersion, status: { in: ['DRAFT', 'APPROVED'] } },
      data: { status: 'CANCELLED', version: { increment: 1 } },
    });
    if (!r.count) throw new ConflictException('Kế hoạch đã thay đổi hoặc đang tạo việc');
    return { ok: true };
  }
  async process(event: WorkOutbox) {
    const payload = event.payload as { planId?: string; approvedHash?: string };
    if (!payload.planId) return;
    const lease = await this.outbox.withLease('work-plan:' + payload.planId, async () => {
      const seed = await this.prisma.workPlan.findFirst({
        where: { id: payload.planId, organizationId: event.organizationId },
      });
      if (!seed || ['CANCELLED', 'APPLIED'].includes(seed.status)) return;
      if (
        !seed.approvedAt ||
        !seed.approvedHash ||
        seed.approvedHash !== payload.approvedHash ||
        digest(planSteps(seed.draft)) !== seed.approvedHash
      )
        throw new ForbiddenException('Kế hoạch chưa có phê duyệt hợp lệ');
      let actor: AuthUser;
      const steps = planSteps(seed.draft);
      try {
        actor = await this.workspace.resolveContext(
          { id: seed.userId } as AuthUser,
          event.organizationId,
        );
        const project = await requireWorkProjectAccess(
          this.prisma,
          event.organizationId,
          actor,
          seed.projectId,
          true,
        );
        if (project.isArchived) throw new ForbiddenException('Dự án đã lưu trữ');
        await this.eligible(actor, steps);
      } catch (e) {
        await this.prisma.workPlan.updateMany({
          where: {
            id: seed.id,
            status: { in: ['APPROVED', 'APPLYING', 'FAILED'] },
            approvedHash: seed.approvedHash,
          },
          data: { status: 'FAILED', errorCode: 'WORK_PLAN_PERMISSION_REVIEW' },
        });
        throw e;
      }
      const claim = await this.prisma.workPlan.updateMany({
        where: { id: seed.id, status: { in: ['APPROVED', 'APPLYING', 'FAILED'] } },
        data: { status: 'APPLYING', errorCode: null },
      });
      if (!claim.count) return;
      const tasks: Array<{ stepId: string; taskId: string }> = [];
      try {
        for (const s of steps) {
          const current = await this.workspace.resolveContext(actor, event.organizationId);
          await this.eligible(current, [s]);
          const t = await this.work.createTask(
            event.organizationId,
            current,
            {
              projectId: seed.projectId,
              title: s.title,
              description: s.description,
              deadline: s.deadline,
              priority: s.priority,
              assigneeIds: s.assigneeId ? [s.assigneeId] : [],
              primaryAssigneeId: s.assigneeId || undefined,
              reviewerUserId: s.reviewerUserId || undefined,
              completionCriteria: s.completionCriteria,
              requireAcceptance: s.requireAcceptance,
              requireChecklistCompletion: s.requireChecklistCompletion,
              checklist: s.checklist.map((title) => ({ title })),
            },
            `plan:${seed.id}:${s.id}`,
          );
          tasks.push({ stepId: s.id, taskId: t.id });
          await this.prisma.workPlan.updateMany({
            where: {
              id: seed.id,
              status: { in: ['APPROVED', 'APPLYING', 'FAILED'] },
              approvedHash: seed.approvedHash,
            },
            data: { result: { complete: false, tasks } },
          });
        }
        const map = new Map(tasks.map((t) => [t.stepId, t.taskId]));
        for (const s of steps) {
          const id = map.get(s.id)!,
            wanted = s.dependsOn.map((x) => map.get(x)!).sort();
          if (!wanted.length) continue;
          const old = await this.prisma.workTaskDependency.findMany({ where: { taskId: id } });
          if (JSON.stringify(old.map((x) => x.dependsOnTaskId).sort()) === JSON.stringify(wanted))
            continue;
          const task = await this.prisma.workTask.findUniqueOrThrow({ where: { id } });
          if (task.version !== 0)
            throw new ConflictException(
              'Công việc đã được sửa; cần kiểm tra phụ thuộc trước khi tiếp tục',
            );
          await this.lifecycle.apply(actor, id, {
            action: 'DEPENDENCIES',
            expectedVersion: 0,
            dependencyIds: wanted,
          });
        }
        await this.prisma.workPlan.updateMany({
          where: {
            id: seed.id,
            status: { in: ['APPROVED', 'APPLYING', 'FAILED'] },
            approvedHash: seed.approvedHash,
          },
          data: { status: 'APPLIED', result: { complete: true, tasks }, errorCode: null },
        });
      } catch (e) {
        await this.prisma.workPlan.updateMany({
          where: {
            id: seed.id,
            status: { in: ['APPROVED', 'APPLYING', 'FAILED'] },
            approvedHash: seed.approvedHash,
          },
          data: {
            status: 'FAILED',
            result: { complete: false, tasks },
            errorCode: 'WORK_PLAN_INCOMPLETE',
          },
        });
        throw e;
      }
    });
    if (!lease.acquired) throw new ConflictException('Kế hoạch đang được xử lý');
  }
}
