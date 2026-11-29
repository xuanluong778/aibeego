import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthMailService } from '../auth/auth-mail.service';
@Injectable()
export class WorkInvitationMailService {
  private readonly logger = new Logger(WorkInvitationMailService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: AuthMailService,
  ) {}
  async flush(organizationId: string, emails?: string[]) {
    const invites = await this.prisma.workWorkspaceInvitation.findMany({
      where: {
        organizationId,
        status: 'PENDING',
        mailSentAt: null,
        expiresAt: { gt: new Date() },
        ...(emails ? { email: { in: emails } } : {}),
      },
      select: { id: true, email: true },
      take: 100,
    });
    for (const invite of invites) {
      const claimed = await this.prisma.workWorkspaceInvitation.updateMany({
        where: { id: invite.id, status: 'PENDING', mailSentAt: null },
        data: { mailSentAt: new Date() },
      });
      if (!claimed.count) continue;
      try {
        await this.mail.sendWorkInvitation(invite.email, invite.id);
      } catch {
        await this.prisma.workWorkspaceInvitation.updateMany({
          where: { id: invite.id },
          data: { mailSentAt: null },
        });
        this.logger.warn('Work invitation email deferred; retry is available');
      }
    }
  }
}
