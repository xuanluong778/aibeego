import { ForbiddenException, HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, organizationPlan } from '@marketingspa/database';
import { isProPlanCode, WORK_COLLABORATION_POLICY } from '@marketingspa/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../interfaces/auth-user.interface';
@Injectable()
export class AccountResourceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}
  private positive(key: string, fallback: number, max: number) {
    const n = Number(this.config.get<string>(key, String(fallback)));
    return Number.isInteger(n) && n > 0 && n <= max ? n : fallback;
  }
  get leaseSeconds() {
    return Math.max(
      30,
      this.positive(
        'ACCOUNT_RESOURCE_LEASE_SECONDS',
        WORK_COLLABORATION_POLICY.resourceLeaseSeconds,
        600,
      ),
    );
  }
  async acquire(user: AuthUser, action: string) {
    if (user.accountScope === 'WORK_ONLY')
      throw new ForbiddenException('Tài khoản cộng tác không có quyền sử dụng công cụ AI trả phí');
    if (
      user.role === 'SUPER_ADMIN' ||
      this.config.get<string>('ACCOUNT_RESOURCE_LIMIT_ENABLED') === 'false'
    )
      return null;
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${'account-resource:' + user.id}))`,
      );
      const { subscription } = await organizationPlan(tx, user.organizationId);
      if (!isProPlanCode(subscription?.plan.code)) return null;
      const now = new Date(),
        windowStart = new Date(Date.now() - 60000);
      await tx.accountResourceLease.deleteMany({
        where: {
          userId: user.id,
          createdAt: { lt: new Date(Date.now() - 86400000) },
          OR: [{ endedAt: { not: null } }, { expiresAt: { lt: now } }],
        },
      });
      const [active, recent] = await Promise.all([
        tx.accountResourceLease.count({
          where: { userId: user.id, endedAt: null, expiresAt: { gt: now } },
        }),
        tx.accountResourceLease.count({
          where: { userId: user.id, createdAt: { gt: windowStart } },
        }),
      ]);
      const concurrent = this.positive(
        'PRO_RESOURCE_MAX_CONCURRENT',
        WORK_COLLABORATION_POLICY.proResourceConcurrent,
        100,
      );
      const requests = this.positive(
        'PRO_RESOURCE_REQUESTS_PER_MINUTE',
        WORK_COLLABORATION_POLICY.proResourceRequestsPerMinute,
        1000,
      );
      if (active >= concurrent)
        throw new HttpException(
          {
            code: 'ACCOUNT_RESOURCE_LIMIT',
            message:
              'Tài khoản đang xử lý tối đa ' + concurrent + ' tác vụ AI đồng thời. Vui lòng chờ.',
            retryAfterSeconds: 5,
          },
          429,
        );
      if (recent >= requests)
        throw new HttpException(
          {
            code: 'ACCOUNT_RESOURCE_RATE_LIMIT',
            message: 'Tài khoản đã đạt giới hạn yêu cầu AI trong một phút. Vui lòng thử lại sau.',
            retryAfterSeconds: 60,
          },
          429,
        );
      return tx.accountResourceLease.create({
        data: {
          userId: user.id,
          organizationId: user.organizationId,
          action: action.slice(0, 120),
          expiresAt: new Date(Date.now() + this.leaseSeconds * 1000),
        },
      });
    });
  }
  async renew(id: string) {
    await this.prisma.accountResourceLease.updateMany({
      where: { id, endedAt: null },
      data: { expiresAt: new Date(Date.now() + this.leaseSeconds * 1000) },
    });
  }
  async release(id: string) {
    await this.prisma.accountResourceLease.updateMany({
      where: { id, endedAt: null },
      data: { endedAt: new Date(), expiresAt: new Date() },
    });
  }
}
