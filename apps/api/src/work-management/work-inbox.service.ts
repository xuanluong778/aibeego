import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma, type WorkNotification } from '@marketingspa/database';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { BillingService } from '../billing/billing.service';
import { visibleWorkNotifications } from './work-notification-access';
type Cursor = { at: string; id: string; read: boolean };
const encode = (r: WorkNotification) =>
  Buffer.from(JSON.stringify({ at: r.createdAt.toISOString(), id: r.id, read: r.isRead })).toString(
    'base64url',
  );
function decode(raw?: string): Cursor | null {
  if (!raw) return null;
  try {
    if (raw.length > 500) throw Error();
    const c = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (
      typeof c.id !== 'string' ||
      !c.id ||
      c.id.length > 80 ||
      typeof c.read !== 'boolean' ||
      typeof c.at !== 'string' ||
      !Number.isFinite(+new Date(c.at))
    )
      throw Error();
    return c;
  } catch {
    throw new BadRequestException('Con trỏ hộp thư không hợp lệ');
  }
}
@Injectable()
export class WorkInboxService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspaces: WorkWorkspaceService,
    @Optional() private readonly billing?: BillingService,
  ) {}
  private async actors(user: AuthUser) {
    const result: AuthUser[] = [];
    for (const c of await this.workspaces.contexts(user)) {
      try {
        const actor = await this.workspaces.resolveContext(user, c.id);
        if (this.billing && !(await this.billing.isFeatureAllowedForOrg(c.id, '/work-management')))
          continue;
        result.push(actor);
      } catch (e) {
        if (!(e instanceof ForbiddenException || e instanceof NotFoundException)) throw e;
      }
    }
    return result;
  }
  private recipient(user: AuthUser, actors: AuthUser[]): Prisma.WorkNotificationWhereInput {
    return {
      OR: [
        { recipientUserId: user.id },
        ...actors
          .filter((a) => a.employeeId)
          .map((a) => ({
            organizationId: a.organizationId,
            recipientId: a.employeeId!,
            recipientUserId: null,
          })),
      ],
    };
  }
  private after(c: Cursor | null): Prisma.WorkNotificationWhereInput {
    if (!c) return {};
    const later = {
      OR: [{ createdAt: { lt: new Date(c.at) } }, { createdAt: new Date(c.at), id: { lt: c.id } }],
    };
    return c.read
      ? { AND: [{ isRead: true }, later] }
      : { OR: [{ isRead: true }, { AND: [{ isRead: false }, later] }] };
  }
  async list(
    user: AuthUser,
    input: { cursor?: string; limit?: number; organizationId?: string } = {},
  ) {
    const limit = input.limit ?? 100;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new BadRequestException('Giới hạn hộp thư từ 1 đến 100');
    const actors = (await this.actors(user)).filter(
        (a) => !input.organizationId || a.organizationId === input.organizationId,
      ),
      recipient: Prisma.WorkNotificationWhereInput = {
        AND: [
          this.recipient(user, actors),
          ...(input.organizationId ? [{ organizationId: input.organizationId }] : []),
        ],
      },
      items: WorkNotification[] = [];
    let cursor = decode(input.cursor),
      done = false;
    while (items.length <= limit && !done) {
      const rows = await this.prisma.workNotification.findMany({
        where: { AND: [recipient, this.after(cursor)] },
        orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
        take: 200,
      });
      if (!rows.length) break;
      const visible = new Set(
        (await visibleWorkNotifications(this.prisma, actors, rows)).map((r) => r.id),
      );
      for (const row of rows) {
        cursor = { at: row.createdAt.toISOString(), id: row.id, read: row.isRead };
        if (visible.has(row.id)) items.push(row);
        if (items.length > limit) break;
      }
      if (rows.length < 200) done = true;
    }
    let unreadCount = 0,
      afterId: string | undefined;
    for (;;) {
      const rows = await this.prisma.workNotification.findMany({
        where: {
          AND: [recipient, { isRead: false }, ...(afterId ? [{ id: { gt: afterId } }] : [])],
        },
        orderBy: { id: 'asc' },
        take: 500,
      });
      unreadCount += (await visibleWorkNotifications(this.prisma, actors, rows)).length;
      if (rows.length < 500) break;
      afterId = rows.at(-1)!.id;
    }
    const invitations = (await this.workspaces.invitations(user)).filter(
        (i) => !input.organizationId || i.organizationId === input.organizationId,
      ),
      page = items.slice(0, limit);
    return {
      items: page,
      invitations,
      unreadCount: unreadCount + invitations.length,
      nextCursor: items.length > limit ? encode(page.at(-1)!) : null,
    };
  }
  async markRead(user: AuthUser, id: string) {
    const actors = await this.actors(user),
      row = await this.prisma.workNotification.findFirst({
        where: { AND: [{ id }, this.recipient(user, actors)] },
      });
    if (!row || !(await visibleWorkNotifications(this.prisma, actors, [row])).length)
      throw new NotFoundException('Không tìm thấy thông báo');
    await this.prisma.workNotification.updateMany({
      where: { id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { ok: true };
  }
  async markAllRead(user: AuthUser, organizationId?: string) {
    const actors = (await this.actors(user)).filter(
      (a) => !organizationId || a.organizationId === organizationId,
    );
    const recipient: Prisma.WorkNotificationWhereInput = {
      AND: [
        this.recipient(user, actors),
        ...(organizationId ? [{ organizationId }] : []),
      ],
    };
    const ids: string[] = [];
    let afterId: string | undefined;
    for (;;) {
      const rows = await this.prisma.workNotification.findMany({
        where: {
          AND: [recipient, { isRead: false }, ...(afterId ? [{ id: { gt: afterId } }] : [])],
        },
        orderBy: { id: 'asc' },
        take: 500,
      });
      const visible = await visibleWorkNotifications(this.prisma, actors, rows);
      ids.push(...visible.map((r) => r.id));
      if (rows.length < 500) break;
      afterId = rows.at(-1)!.id;
    }
    if (ids.length) {
      await this.prisma.workNotification.updateMany({
        where: { id: { in: ids }, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
    }
    return { ok: true };
  }
}
