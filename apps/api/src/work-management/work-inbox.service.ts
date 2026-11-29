import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { requireWorkTaskAccess, requireWorkProjectAccess } from './work-access';

@Injectable()
export class WorkInboxService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspaces: WorkWorkspaceService,
  ) {}

  async list(user: AuthUser) {
    const contexts = await this.workspaces.contexts(user);
    const actors: AuthUser[] = [];
    for (const context of contexts) {
      try {
        actors.push(await this.workspaces.resolveContext(user, context.id));
      } catch (error) {
        if (!(error instanceof ForbiddenException || error instanceof NotFoundException))
          throw error;
      }
    }
    const rows = await this.prisma.workNotification.findMany({
      where: {
        OR: [
          { recipientUserId: user.id },
          ...actors
            .filter((a) => a.employeeId)
            .map((a) => ({ organizationId: a.organizationId, recipientId: a.employeeId! })),
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    const visible: typeof rows = [];
    for (const row of rows) {
      const actor = actors.find((a) => a.organizationId === row.organizationId);
      if (!actor) continue;
      try {
        if (row.taskId)
          await requireWorkTaskAccess(this.prisma, row.organizationId, actor, row.taskId);
        else if (row.projectId)
          await requireWorkProjectAccess(this.prisma, row.organizationId, actor, row.projectId);
        visible.push(row);
      } catch (error) {
        if (!(error instanceof ForbiddenException || error instanceof NotFoundException))
          throw error;
      }
    }
    const invitations = await this.workspaces.invitations(user);
    return {
      items: visible.slice(0, 100),
      invitations,
      unreadCount: visible.filter((n) => !n.isRead).length + invitations.length,
    };
  }

  async markRead(user: AuthUser, id: string) {
    const feed = await this.list(user);
    if (!feed.items.some((n) => n.id === id))
      throw new NotFoundException('Không tìm thấy thông báo');
    await this.prisma.workNotification.updateMany({
      where: { id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { ok: true };
  }
}
