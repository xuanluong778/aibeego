import { Injectable, Logger, Optional } from '@nestjs/common';
import { Prisma, type WorkOutbox } from '@marketingspa/database';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthMailService } from '../auth/auth-mail.service';
import { BillingService } from '../billing/billing.service';
import { workFeatureEnabled, type WorkFeatureKey } from './work-feature-flags';

export async function queueWorkEvent(
  tx: Prisma.TransactionClient,
  organizationId: string,
  key: string,
  kind: string,
  payload: Prisma.InputJsonValue,
) {
  const eventKey = organizationId + ':' + key;
  if (eventKey.length > 240) throw new Error('Work event key too long');
  await tx.workOutbox.createMany({
    data: [{ organizationId, eventKey, kind, payload }],
    skipDuplicates: true,
  });
  return tx.workOutbox.findUniqueOrThrow({ where: { eventKey } });
}

@Injectable()
export class WorkOutboxService {
  private readonly logger = new Logger(WorkOutboxService.name);
  private readonly handlers = new Map<string, (event: WorkOutbox) => Promise<void>>();
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: AuthMailService,
    @Optional() private readonly billing?: BillingService,
  ) {}
  register(kind: string, handler: (event: WorkOutbox) => Promise<void>) {
    if (this.handlers.has(kind)) throw new Error('Duplicate Work job handler: ' + kind);
    this.handlers.set(kind, handler);
  }
  async withLease<T>(
    id: string,
    action: () => Promise<T>,
  ): Promise<{ acquired: boolean; result?: T }> {
    const token = randomUUID();
    const acquired = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${id}))`);
      const previous = await tx.workScheduleLease.findUnique({ where: { id } });
      if (previous && previous.expiresAt > new Date()) return false;
      await tx.workScheduleLease.upsert({
        where: { id },
        create: { id, token, expiresAt: new Date(Date.now() + 120000) },
        update: { token, expiresAt: new Date(Date.now() + 120000) },
      });
      return true;
    });
    if (!acquired) return { acquired: false };
    const renew = setInterval(() => {
      void this.prisma.workScheduleLease
        .updateMany({ where: { id, token }, data: { expiresAt: new Date(Date.now() + 120000) } })
        .catch(() => undefined);
    }, 30000);
    renew.unref();
    try {
      return { acquired: true, result: await action() };
    } finally {
      clearInterval(renew);
      await this.prisma.workScheduleLease.updateMany({
        where: { id, token },
        data: { expiresAt: new Date() },
      });
    }
  }
  async claim() {
    return this.prisma.$transaction(async (tx) => {
      await tx.workOutbox.updateMany({
        where: { status: 'PROCESSING', lockedUntil: { lt: new Date() }, attempts: { gte: 5 } },
        data: {
          status: 'FAILED',
          lockedUntil: null,
          lockToken: null,
          lastErrorCode: 'WORK_RETRY_LIMIT',
        },
      });
      const rows = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT id FROM work_outbox WHERE ((status = 'PENDING' AND next_attempt_at <= NOW()) OR (status = 'PROCESSING' AND locked_until < NOW())) AND attempts < 5 ORDER BY next_attempt_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`,
      );
      if (!rows[0]) return null;
      return tx.workOutbox.update({
        where: { id: rows[0].id },
        data: {
          status: 'PROCESSING',
          attempts: { increment: 1 },
          lockToken: randomUUID(),
          lockedUntil: new Date(Date.now() + 120000),
        },
      });
    });
  }
  async deliver(event: WorkOutbox) {
    const organization = await this.prisma.organization.findFirst({
      where: { id: event.organizationId, isActive: true },
    });
    if (
      !organization ||
      (this.billing &&
        !(await this.billing.isFeatureAllowedForOrg(event.organizationId, '/work-management')))
    )
      return 'CANCELLED';
    const feature = (
      {
        AUTOMATION_EVENT: 'automation',
        WORK_AUTO_ASSIGN: 'autoAssignment',
        WORK_PLAN: 'ai',
        ASSISTANT_WORK_EXECUTE: 'ai',
        WORK_BUSINESS_EVENT: 'integrations',
        WORK_REPORT: 'reports',
      } as Record<string, WorkFeatureKey>
    )[event.kind];
    if (feature && !(await workFeatureEnabled(this.prisma, event.organizationId, feature)))
      return 'CANCELLED';
    if (event.kind === 'INVITATION_EMAIL') {
      const payload = event.payload as { invitationId?: string };
      const invite = payload.invitationId
        ? await this.prisma.workWorkspaceInvitation.findFirst({
            where: {
              id: payload.invitationId,
              organizationId: event.organizationId,
              status: 'PENDING',
              expiresAt: { gt: new Date() },
            },
            include: { invitedByUser: true, targetUser: true, task: true, project: true },
          })
        : null;
      if (!invite || !invite.invitedByUser.isActive || invite.invitedByUser.deletedAt)
        return 'CANCELLED';
      if (invite.targetUser && (!invite.targetUser.isActive || invite.targetUser.deletedAt))
        return 'CANCELLED';
      if (
        invite.taskId
          ? !invite.task || invite.task.deletedAt || invite.task.isArchived
          : !invite.project || invite.project.isArchived
      )
        return 'CANCELLED';
      const senderMembership = await this.prisma.organizationMembership.findUnique({
        where: {
          userId_organizationId: {
            userId: invite.invitedByUserId,
            organizationId: event.organizationId,
          },
        },
      });
      if (
        (senderMembership && senderMembership.status !== 'ACTIVE') ||
        ((invite.invitedByUser.organizationId !== event.organizationId ||
          invite.invitedByUser.accountScope === 'WORK_ONLY') &&
          senderMembership?.status !== 'ACTIVE')
      )
        return 'CANCELLED';
      const target = invite.task || invite.project;
      const senderEmployeeId = senderMembership?.employeeId || invite.invitedByUser.employeeId;
      if (
        !target ||
        (target.ownerUserId
          ? target.ownerUserId !== invite.invitedByUserId
          : !senderEmployeeId || target.createdById !== senderEmployeeId)
      )
        return 'CANCELLED';
      if (!invite.mailSentAt) {
        await this.mail.sendWorkInvitation(invite.email, invite.id);
        await this.prisma.workWorkspaceInvitation.updateMany({
          where: { id: invite.id, mailSentAt: null },
          data: { mailSentAt: new Date() },
        });
      }
      return 'DONE';
    }
    const handler = this.handlers.get(event.kind);
    if (!handler) throw new Error('WORK_HANDLER_UNAVAILABLE');
    await handler(event);
    return 'DONE';
  }
  async runOne() {
    const event = await this.claim();
    if (!event) return false;
    const renew = setInterval(() => {
      void this.prisma.workOutbox
        .updateMany({
          where: { id: event.id, lockToken: event.lockToken, status: 'PROCESSING' },
          data: { lockedUntil: new Date(Date.now() + 120000) },
        })
        .catch(() => undefined);
    }, 30000);
    renew.unref();
    try {
      const status = await this.deliver(event);
      await this.prisma.workOutbox.updateMany({
        where: { id: event.id, lockToken: event.lockToken, status: 'PROCESSING' },
        data: {
          status,
          lockToken: null,
          lockedUntil: null,
          lastErrorCode: status === 'CANCELLED' ? 'WORK_JOB_CANCELLED' : null,
        },
      });
    } catch (error) {
      const code =
        error &&
        typeof error === 'object' &&
        'getStatus' in error &&
        typeof error.getStatus === 'function'
          ? Number(error.getStatus())
          : 0;
      const permanent = [400, 403, 404].includes(code);
      await this.prisma.workOutbox.updateMany({
        where: { id: event.id, lockToken: event.lockToken, status: 'PROCESSING' },
        data: {
          status: permanent ? 'CANCELLED' : event.attempts >= 5 ? 'FAILED' : 'PENDING',
          nextAttemptAt: new Date(
            Date.now() + Math.min(3600000, 30000 * 2 ** (event.attempts - 1)),
          ),
          lockToken: null,
          lockedUntil: null,
          lastErrorCode: permanent ? 'WORK_PERMISSION_REVIEW' : 'WORK_DELIVERY_FAILED',
        },
      });
      this.logger.warn('Work event deferred: ' + event.id);
    } finally {
      clearInterval(renew);
    }
    return true;
  }
  async defer(event: WorkOutbox, until: Date, code = 'WORK_JOB_DEFERRED') {
    await this.prisma.workOutbox.updateMany({
      where: { id: event.id, status: 'PROCESSING', lockToken: event.lockToken },
      data: {
        status: 'PENDING',
        nextAttemptAt: until,
        attempts: Math.max(0, event.attempts - 1),
        lockedUntil: null,
        lockToken: null,
        lastErrorCode: code,
      },
    });
  }
  async tick() {
    try {
      for (let i = 0; i < 25; i++) if (!(await this.runOne())) break;
    } catch {
      this.logger.error('Work outbox scan failed; pending records retained');
    }
  }
}
