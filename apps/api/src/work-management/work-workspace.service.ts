import { BillingService } from '../billing/billing.service';
import { requireWorkTaskAccess } from './work-access';
import { Prisma } from '@marketingspa/database';
import { EventsGateway } from '../events/events.gateway';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { assertWorkMemberCapacity, lockWorkMembers, workMemberUsage } from '@marketingspa/database';
import { WORK_COLLABORATION_POLICY } from '@marketingspa/shared';
import { WorkInvitationMailService } from './work-invitation-mail.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import type { InviteWorkMemberDto } from './dto/work-workspace.dto';

/** A collaboration context never changes the user's primary organization or role. */
@Injectable()
export class WorkWorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly events?: EventsGateway,
    @Optional() private readonly invitationMail?: WorkInvitationMailService,
    @Optional() private readonly billing?: BillingService,
  ) {}

  async resolveContext(user: AuthUser, requested?: string | string[]): Promise<AuthUser> {
    if (Array.isArray(requested)) throw new BadRequestException('Workspace không hợp lệ');
    const account = await this.prisma.user.findFirst({
      where: { id: user.id, isActive: true, deletedAt: null },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    if (!account) throw new ForbiddenException('Tài khoản không còn hoạt động');
    const org = requested || account.organizationId;
    const organization = await this.prisma.organization.findFirst({
      where: { id: org, isActive: true },
    });
    if (!organization) throw new ForbiddenException('Workspace không còn hoạt động');
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { userId_organizationId: { userId: user.id, organizationId: org } },
    });
    if (membership && membership.status !== 'ACTIVE')
      throw new ForbiddenException('Quyền cộng tác đã bị thu hồi');
    if ((org !== account.organizationId || account.accountScope === 'WORK_ONLY') && !membership)
      throw new ForbiddenException('Chưa chấp nhận lời mời cộng tác');
    let employeeId =
      membership?.employeeId || (org === account.organizationId ? account.employeeId : null);
    if (employeeId) {
      const employee = await this.prisma.employee.findFirst({
        where: { id: employeeId, organizationId: org, isActive: true },
      });
      if (!employee)
        throw new ForbiddenException('Hồ sơ nhân viên không còn hoạt động trong workspace');
      employeeId = employee.id;
    }
    if (
      !employeeId &&
      org === account.organizationId &&
      (account.emailVerifiedAt || account.googleSub)
    ) {
      const matches = await this.prisma.employee.findMany({
        where: {
          organizationId: org,
          isActive: true,
          email: { equals: account.email.trim(), mode: 'insensitive' },
        },
        take: 2,
        select: {
          id: true,
          user: { select: { id: true } },
          workspaceMembership: { select: { userId: true } },
        },
      });
      const match = matches.length === 1 ? matches[0] : undefined;
      if (
        match &&
        (!match.user || match.user.id === user.id) &&
        (!match.workspaceMembership || match.workspaceMembership.userId === user.id)
      )
        employeeId = match.id;
    }
    const home = org === account.organizationId && account.accountScope !== 'WORK_ONLY';
    return {
      ...user,
      email: account.email,
      accountScope: account.accountScope,
      organizationId: org,
      homeOrganizationId: account.organizationId,
      workspaceMembershipId: membership?.id,
      employeeId,
      role: home ? account.role.code : 'WORK_MEMBER',
      permissions: home
        ? account.role.permissions.map((p) => p.permission.code)
        : ['work.project.read', 'work.task.read', 'work.task.write'],
    };
  }

  async contexts(user: AuthUser) {
    const account = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const rows = await this.prisma.organizationMembership.findMany({
      where: { userId: user.id, status: 'ACTIVE' },
      include: { organization: { select: { id: true, name: true } } },
    });
    const home = await this.prisma.organization.findUniqueOrThrow({
      where: { id: account.organizationId },
      select: { id: true, name: true },
    });
    return [home, ...rows.filter((r) => r.organizationId !== home.id).map((r) => r.organization)];
  }

  async invite(user: AuthUser, dto: InviteWorkMemberDto) {
    if (!!dto.taskId === !!dto.projectId)
      throw new BadRequestException('Chọn một công việc hoặc dự án');
    const org = user.organizationId;
    await this.requirePaidWorkspace(org);
    const target = dto.taskId
      ? await this.prisma.workTask.findFirst({
          where: { id: dto.taskId, organizationId: org, deletedAt: null },
        })
      : await this.prisma.workProject.findFirst({
          where: { id: dto.projectId, organizationId: org },
        });
    if (!target) throw new NotFoundException('Không tìm thấy nội dung');
    const owns = target.ownerUserId
      ? target.ownerUserId === user.id
      : !!user.employeeId && target.createdById === user.employeeId;
    if (!owns) throw new ForbiddenException('Chỉ chủ sở hữu được mời cộng tác');
    const email = dto.email.trim().toLowerCase();
    if (dto.employeeId) {
      const employee = await this.prisma.employee.findFirst({
        where: {
          id: dto.employeeId,
          organizationId: org,
          isActive: true,
          email: { equals: email, mode: 'insensitive' },
        },
      });
      if (!employee) throw new BadRequestException('Hồ sơ nhân viên và email không khớp');
    }
    const recipient = await this.prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, isActive: true, deletedAt: null },
      select: { id: true },
    });
    const pendingKey = `${org}:${dto.taskId || dto.projectId}:${email}`;
    const invitation = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${dto.taskId ? 'work-task:' + dto.taskId : 'work-project:' + dto.projectId}))`,
      );
      const sender = await tx.user.findFirst({
          where: { id: user.id, isActive: true, deletedAt: null },
        }),
        membership = await tx.organizationMembership.findUnique({
          where: { userId_organizationId: { userId: user.id, organizationId: org } },
        });
      if (
        !sender ||
        (membership && membership.status !== 'ACTIVE') ||
        ((sender.organizationId !== org || sender.accountScope === 'WORK_ONLY') &&
          membership?.status !== 'ACTIVE')
      )
        throw new ForbiddenException('Quyền cộng tác đã thay đổi');
      const freshTarget = dto.taskId
        ? await tx.workTask.findFirst({
            where: { id: dto.taskId, organizationId: org, deletedAt: null },
          })
        : await tx.workProject.findFirst({ where: { id: dto.projectId, organizationId: org } });
      const employeeId =
        membership?.employeeId || (sender.organizationId === org ? sender.employeeId : null);
      if (
        !freshTarget ||
        (freshTarget.ownerUserId
          ? freshTarget.ownerUserId !== user.id
          : !employeeId || freshTarget.createdById !== employeeId)
      )
        throw new ForbiddenException('Chủ sở hữu đã thay đổi; cần chủ mới gửi lời mời');
      await assertWorkMemberCapacity(tx, org, email);
      return tx.workWorkspaceInvitation.upsert({
        where: { pendingKey },
        create: {
          organizationId: org,
          email,
          targetUserId: recipient?.id,
          invitedByUserId: user.id,
          employeeId: dto.employeeId,
          taskId: dto.taskId,
          projectId: dto.projectId,
          accessLevel: dto.accessLevel || 'EDIT',
          pendingKey,
          tokenHash: createHash('sha256').update(randomBytes(32)).digest('hex'),
          expiresAt: new Date(Date.now() + WORK_COLLABORATION_POLICY.invitationTtlMs),
        },
        update: {
          accessLevel: dto.accessLevel || 'EDIT',
          expiresAt: new Date(Date.now() + WORK_COLLABORATION_POLICY.invitationTtlMs),
        },
        select: { id: true, email: true, status: true, expiresAt: true },
      });
    });
    await this.invitationMail?.flush(org, [email]).catch(() => undefined);
    if (recipient) this.events?.broadcastWorkInbox(recipient.id);
    return invitation;
  }

  async invitations(user: AuthUser) {
    const account = await this.prisma.user.findFirst({
      where: { id: user.id, isActive: true, deletedAt: null },
    });
    if (!account) return [];
    // No private task title/content before consent. Exact account email, never Gmail aliases.
    return this.prisma.workWorkspaceInvitation.findMany({
      where: {
        email: { equals: account.email.trim(), mode: 'insensitive' },
        status: 'PENDING',
        expiresAt: { gt: new Date() },
        organization: { isActive: true },
        invitedByUser: { isActive: true, deletedAt: null },
        OR: [{ targetUserId: user.id }, { targetUserId: null }],
      },
      select: {
        id: true,
        organizationId: true,
        createdAt: true,
        expiresAt: true,
        accessLevel: true,
        organization: { select: { name: true } },
        invitedByUser: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async accept(user: AuthUser, id: string) {
    const initial = await this.prisma.workWorkspaceInvitation.findUnique({
      where: { id },
      select: { organizationId: true, taskId: true, projectId: true },
    });
    if (!initial) throw new NotFoundException('Không tìm thấy lời mời');
    await this.requirePaidWorkspace(initial.organizationId);
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${initial.taskId ? 'work-task:' + initial.taskId : 'work-project:' + initial.projectId}))`,
      );
      await lockWorkMembers(tx, initial.organizationId);
      await tx.$queryRaw`SELECT id FROM work_workspace_invitations WHERE id = ${id} FOR UPDATE`;
      const invite = await tx.workWorkspaceInvitation.findUnique({ where: { id } });
      const account = await tx.user.findFirst({
        where: { id: user.id, isActive: true, deletedAt: null },
      });
      if (
        !invite ||
        !account ||
        invite.email.toLowerCase() !== account.email.trim().toLowerCase() ||
        (invite.targetUserId && invite.targetUserId !== user.id)
      )
        throw new NotFoundException('Không tìm thấy lời mời');
      if (!account.emailVerifiedAt && !account.googleSub)
        throw new ForbiddenException('Xác minh email trước khi nhận lời mời');
      if (invite.status === 'ACCEPTED')
        return {
          organizationId: invite.organizationId,
          taskId: invite.taskId,
          projectId: invite.projectId,
        };
      if (invite.status !== 'PENDING' || invite.expiresAt <= new Date())
        throw new BadRequestException('Lời mời đã hết hạn hoặc bị thu hồi');
      const target = invite.taskId
        ? await tx.workTask.findFirst({
            where: { id: invite.taskId, organizationId: invite.organizationId, deletedAt: null },
          })
        : await tx.workProject.findFirst({
            where: {
              id: invite.projectId!,
              organizationId: invite.organizationId,
              isArchived: false,
            },
          });
      if (!target) throw new NotFoundException('Nội dung không còn khả dụng');
      if (
        invite.grantSource === 'ASSIGNMENT' &&
        invite.taskId &&
        !(await tx.workTask.count({
          where: {
            id: invite.taskId,
            OR: [
              { assignees: { some: { employeeId: invite.employeeId! } } },
              { checklist: { some: { assigneeId: invite.employeeId } } },
            ],
          },
        }))
      )
        throw new BadRequestException('Công việc đã bỏ giao cho bạn');
      const sender = await tx.user.findFirst({
        where: { id: invite.invitedByUserId, isActive: true, deletedAt: null },
        include: { role: true },
      });
      const senderMembership = await tx.organizationMembership.findUnique({
        where: {
          userId_organizationId: {
            userId: invite.invitedByUserId,
            organizationId: invite.organizationId,
          },
        },
      });
      const senderOwns = target.ownerUserId
        ? target.ownerUserId === sender?.id
        : !!(senderMembership?.employeeId || sender?.employeeId) &&
          target.createdById === (senderMembership?.employeeId || sender?.employeeId);
      if (
        !sender ||
        !senderOwns ||
        ((sender.organizationId !== invite.organizationId || sender.accountScope === 'WORK_ONLY') &&
          senderMembership?.status !== 'ACTIVE') ||
        (senderMembership && senderMembership.status !== 'ACTIVE')
      )
        throw new ForbiddenException('Người mời không còn quyền chia sẻ');
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${invite.organizationId}))`;
      const existing = await tx.organizationMembership.findUnique({
        where: {
          userId_organizationId: { userId: user.id, organizationId: invite.organizationId },
        },
      });
      if (existing && existing.status !== 'ACTIVE')
        throw new ForbiddenException('Thành viên đã bị thu hồi, cần quản trị viên khôi phục');
      await assertWorkMemberCapacity(tx, invite.organizationId, account.email);
      if (!(await tx.organization.count({ where: { id: invite.organizationId, isActive: true } })))
        throw new ForbiddenException('Workspace không còn hoạt động');
      if (existing?.employeeId && invite.employeeId && existing.employeeId !== invite.employeeId)
        throw new BadRequestException(
          'Hồ sơ cộng tác không khớp lời mời, cần quản trị viên kiểm tra',
        );
      let employeeId = existing?.employeeId;
      if (!employeeId) {
        const employees = await tx.employee.findMany({
          where: {
            organizationId: invite.organizationId,
            isActive: true,
            ...(invite.employeeId ? { id: invite.employeeId } : {}),
            email: { equals: invite.email, mode: 'insensitive' },
          },
          select: {
            id: true,
            user: { select: { id: true } },
            workspaceMembership: { select: { userId: true } },
          },
          take: 2,
        });
        if (employees.length > 1)
          throw new BadRequestException('Email trùng nhiều hồ sơ, cần chọn đúng nhân viên');
        if (
          (employees[0]?.user && employees[0].user.id !== user.id) ||
          (employees[0]?.workspaceMembership && employees[0].workspaceMembership.userId !== user.id)
        )
          throw new ForbiddenException('Hồ sơ đã liên kết tài khoản khác');
        if (invite.employeeId && !employees.length)
          throw new BadRequestException('Hồ sơ được mời không còn hợp lệ');
        employeeId =
          employees[0]?.id ||
          (
            await tx.employee.create({
              data: {
                organizationId: invite.organizationId,
                name: account.name,
                email: account.email,
              },
            })
          ).id;
      }
      await tx.organizationMembership.upsert({
        where: {
          userId_organizationId: { userId: user.id, organizationId: invite.organizationId },
        },
        create: {
          userId: user.id,
          organizationId: invite.organizationId,
          employeeId,
          roleCode: 'WORK_MEMBER',
        },
        update: { employeeId },
      });
      if (invite.taskId)
        await tx.workTaskAccess.upsert({
          where: {
            taskId_userId_source: {
              taskId: invite.taskId,
              userId: user.id,
              source: invite.grantSource,
            },
          },
          create: {
            taskId: invite.taskId,
            organizationId: invite.organizationId,
            userId: user.id,
            source: invite.grantSource,
            level: invite.accessLevel,
            grantedByUserId: invite.invitedByUserId,
          },
          update: {
            level: invite.accessLevel,
            canDeleteFiles: false,
            grantedByUserId: invite.invitedByUserId,
          },
        });
      if (invite.projectId)
        await tx.workProjectAccess.upsert({
          where: { projectId_userId: { projectId: invite.projectId, userId: user.id } },
          create: {
            projectId: invite.projectId,
            organizationId: invite.organizationId,
            userId: user.id,
            level: invite.accessLevel,
          },
          update: { level: invite.accessLevel },
        });
      await tx.workWorkspaceInvitation.update({
        where: { id },
        data: {
          status: 'ACCEPTED',
          acceptedAt: new Date(),
          targetUserId: user.id,
          pendingKey: null,
        },
      });
      return {
        organizationId: invite.organizationId,
        taskId: invite.taskId,
        projectId: invite.projectId,
      };
    });
    try {
      const invitation = await this.prisma.workWorkspaceInvitation.findUnique({
        where: { id },
        select: { invitedByUserId: true },
      });
      this.events?.broadcastWorkInbox(user.id);
      if (invitation) this.events?.broadcastWorkInbox(invitation.invitedByUserId);
    } catch {
      /* The durable accepted membership is authoritative; polling recovers realtime failures. */
    }
    return result;
  }

  async roster(user: AuthUser, taskId?: string) {
    let ids: string[] | undefined;
    if (user.role === 'WORK_MEMBER') {
      if (!taskId) {
        const tasks = await this.prisma.workTask.findMany({
          where: {
            organizationId: user.organizationId,
            deletedAt: null,
            OR: [
              { access: { some: { userId: user.id, level: { in: ['VIEW', 'EDIT'] } } } },
              { assignees: { some: { employeeId: user.employeeId || '__none__' } } },
              { checklist: { some: { assigneeId: user.employeeId || '__none__' } } },
            ],
          },
          select: { id: true },
          take: 400,
        });
        ids = [];
        for (const row of tasks) {
          try {
            const task = await requireWorkTaskAccess(
              this.prisma,
              user.organizationId,
              user,
              row.id,
            );
            ids.push(
              ...task.assignees.map((a) => a.employeeId),
              ...task.watchers.map((w) => w.employeeId),
              ...task.checklist.flatMap((c) => (c.assigneeId ? [c.assigneeId] : [])),
              ...[task.createdById, task.assignerId].filter((v): v is string => !!v),
            );
          } catch (error) {
            if (!(error instanceof ForbiddenException || error instanceof NotFoundException))
              throw error;
          }
        }
      } else {
        const task = await requireWorkTaskAccess(this.prisma, user.organizationId, user, taskId);
        if (!task.capabilities.manageMembers)
          ids = [
            ...task.assignees.map((a) => a.employeeId),
            ...task.watchers.map((w) => w.employeeId),
            ...task.checklist.flatMap((c) => (c.assigneeId ? [c.assigneeId] : [])),
            ...[task.createdById, task.assignerId].filter((v): v is string => !!v),
          ];
      }
    }
    const employees = await this.prisma.employee.findMany({
      where: {
        organizationId: user.organizationId,
        isActive: true,
        ...(ids ? { id: { in: ids } } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        departmentId: true,
        department: { select: { name: true } },
        code: true,
        isActive: true,
        workspaceMembership: { select: { userId: true, status: true } },
        user: { select: { id: true, isActive: true } },
      },
      orderBy: { name: 'asc' },
      take: 500,
    });
    return {
      items: employees.map((e) => ({
        id: e.id,
        name: e.name,
        email: e.email,
        departmentId: e.departmentId,
        department: e.department,
        code: e.code,
        isActive: e.isActive,
        membershipStatus: e.workspaceMembership?.status ?? null,
        userId:
          e.workspaceMembership?.status === 'ACTIVE' ||
          (['OWNER', 'SUPER_ADMIN'].includes(user.role) && !!e.workspaceMembership)
            ? e.workspaceMembership.userId
            : e.user?.isActive
              ? e.user.id
              : null,
      })),
    };
  }

  private async requirePaidWorkspace(organizationId: string) {
    if (
      this.billing &&
      !(await this.billing.isFeatureAllowedForOrg(organizationId, '/work-management'))
    )
      throw new ForbiddenException({
        code: 'WORKSPACE_SUBSCRIPTION_REQUIRED',
        message: 'Chủ công ty cần gia hạn gói của không gian giao việc.',
      });
  }
  async restoreMember(user: AuthUser, userId: string) {
    if (!['OWNER', 'SUPER_ADMIN'].includes(user.role) || userId === user.id)
      throw new ForbiddenException('Chỉ chủ công ty được khôi phục thành viên khác');
    await this.requirePaidWorkspace(user.organizationId);
    return this.prisma.$transaction(async (tx) => {
      await lockWorkMembers(tx, user.organizationId);
      const membership = await tx.organizationMembership.findUnique({
        where: { userId_organizationId: { userId, organizationId: user.organizationId } },
        include: { user: true, employee: { select: { isActive: true } } },
      });
      if (!membership || !membership.user.isActive || membership.user.deletedAt)
        throw new NotFoundException('Không tìm thấy thành viên hoạt động');
      if (membership.employee && !membership.employee.isActive)
        throw new BadRequestException('Cần khôi phục hồ sơ nhân viên trước khi khôi phục cộng tác');
      await assertWorkMemberCapacity(tx, user.organizationId, membership.user.email);
      await tx.organizationMembership.update({
        where: { id: membership.id },
        data: { status: 'ACTIVE', version: { increment: 1 } },
      });
      return { ok: true };
    });
  }
  async revokeMember(user: AuthUser, userId: string) {
    if (!['OWNER', 'SUPER_ADMIN'].includes(user.role) || userId === user.id)
      throw new ForbiddenException('Chỉ chủ công ty được thu hồi thành viên khác');
    const member = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true, deletedAt: null },
      include: { role: true },
    });
    if (!member) throw new NotFoundException('Không tìm thấy thành viên');
    if (
      member.organizationId === user.organizationId &&
      ['OWNER', 'SUPER_ADMIN'].includes(member.role.code)
    )
      throw new ForbiddenException('Không được thu hồi chủ công ty');
    await this.prisma.$transaction(async (tx) => {
      await lockWorkMembers(tx, user.organizationId);
      const existing = await tx.organizationMembership.findUnique({
        where: { userId_organizationId: { userId, organizationId: user.organizationId } },
      });
      if (!existing && member.organizationId !== user.organizationId)
        throw new NotFoundException('Không tìm thấy thành viên');
      await tx.organizationMembership.upsert({
        where: { userId_organizationId: { userId, organizationId: user.organizationId } },
        create: { userId, organizationId: user.organizationId, status: 'REVOKED' },
        update: { status: 'REVOKED', version: { increment: 1 } },
      });
      const employeeId =
        existing?.employeeId ||
        (member.organizationId === user.organizationId ? member.employeeId : null);
      const affected = await tx.workTask.findMany({
        where: {
          organizationId: user.organizationId,
          deletedAt: null,
          OR: [
            { access: { some: { userId } } },
            { reviewerUserId: userId },
            ...(employeeId
              ? [
                  { assignees: { some: { employeeId } } },
                  { watchers: { some: { employeeId } } },
                  { checklist: { some: { assigneeId: employeeId } } },
                ]
              : []),
          ],
        },
        select: { id: true },
      });
      for (const task of affected)
        await tx.workTaskAccess.upsert({
          where: { taskId_userId_source: { taskId: task.id, userId, source: 'MANUAL' } },
          create: {
            organizationId: user.organizationId,
            taskId: task.id,
            userId,
            source: 'MANUAL',
            level: 'NONE',
            grantedByUserId: user.id,
          },
          update: { level: 'NONE', canDeleteFiles: false },
        });
      await tx.workTaskAccess.updateMany({
        where: { organizationId: user.organizationId, userId },
        data: { level: 'NONE', canDeleteFiles: false },
      });
      await tx.workProjectAccess.updateMany({
        where: { organizationId: user.organizationId, userId },
        data: { level: 'NONE' },
      });
      await tx.workWorkspaceInvitation.updateMany({
        where: {
          organizationId: user.organizationId,
          status: 'PENDING',
          OR: [
            { email: { equals: member.email, mode: 'insensitive' } },
            { invitedByUserId: userId },
          ],
        },
        data: { status: 'REVOKED', pendingKey: null },
      });
    });
    this.events?.broadcastWorkInbox(userId);
    return { ok: true };
  }
  async capacity(user: AuthUser) {
    if (!['OWNER', 'SUPER_ADMIN'].includes(user.role))
      throw new ForbiddenException('Chỉ quản trị viên được xem hạn mức');
    return this.prisma.$transaction(async (tx) => {
      const usageRaw = await workMemberUsage(tx, user.organizationId);
      const usage = { ...usageRaw } as Omit<typeof usageRaw, 'members' | 'reservations'>;
      delete (usage as { members?: unknown }).members;
      delete (usage as { reservations?: unknown }).reservations;
      return {
        ...usage,
        remaining: usage.limit === null ? null : Math.max(0, usage.limit - usage.used),
      };
    });
  }
  async decline(user: AuthUser, id: string) {
    const account = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const invite = await this.prisma.workWorkspaceInvitation.findFirst({
      where: {
        id,
        email: { equals: account.email, mode: 'insensitive' },
        OR: [{ targetUserId: user.id }, { targetUserId: null }],
      },
    });
    if (!invite) throw new NotFoundException('Không tìm thấy lời mời');
    return this.prisma.$transaction(async (tx) => {
      await lockWorkMembers(tx, invite.organizationId);
      await tx.workWorkspaceInvitation.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: 'REVOKED', pendingKey: null },
      });
      return { ok: true };
    });
  }
  async revoke(user: AuthUser, id: string) {
    return this.prisma.$transaction(async (tx) => {
      await lockWorkMembers(tx, user.organizationId);
      const result = await tx.workWorkspaceInvitation.updateMany({
        where: {
          id,
          organizationId: user.organizationId,
          invitedByUserId: user.id,
          status: 'PENDING',
        },
        data: { status: 'REVOKED', pendingKey: null },
      });
      if (!result.count) throw new NotFoundException('Không tìm thấy lời mời');
      return { ok: true };
    });
  }
}
