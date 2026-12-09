import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { queueWorkEvent } from './work-outbox.service';
@Injectable()
export class WorkInvitationMailService {
  constructor(private readonly prisma: PrismaService) {}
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
      await this.prisma.$transaction((tx) =>
        queueWorkEvent(tx, organizationId, 'invitation-email:' + invite.id, 'INVITATION_EMAIL', {
          invitationId: invite.id,
        }),
      );
    }
  }
}
