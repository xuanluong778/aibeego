import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, type PrismaClient } from '@marketingspa/database';
import { WORK_COLLABORATION_POLICY, isProPlanCode } from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
export const AUTH_ACTIVE_IDENTITY_WHERE = {
  isActive: true,
  deletedAt: null,
  organization: { isActive: true },
  OR: [{ employeeId: null }, { employee: { isActive: true, status: { not: 'TERMINATED' } } }],
} satisfies Prisma.UserWhereInput;
export interface AccessSessionClaims {
  sub: string;
  organizationId?: string;
  sid?: string;
  type?: string;
  iat?: number;
  exp?: number;
}
/** No session cache: revocations and disabled identities are authoritative on every request. */
export async function accessSessionValid(
  db: Pick<PrismaClient, 'user' | 'authSession'>,
  claims: AccessSessionClaims,
  graceSeconds = 900,
) {
  if (
    !claims.sub ||
    !claims.organizationId ||
    !['access', undefined].includes(claims.type) ||
    !Number.isFinite(claims.exp) ||
    claims.exp! * 1000 <= Date.now()
  )
    return false;
  const user = await db.user.findFirst({
    where: {
      id: claims.sub,
      organizationId: claims.organizationId,
      ...AUTH_ACTIVE_IDENTITY_WHERE,
    },
    select: { sessionEnforcedAt: true, legacyTokensRevokedAt: true, createdAt: true },
  });
  if (!user) return false;
  if (claims.sid) {
    return !!(await db.authSession.findFirst({
      where: {
        userId: claims.sub,
        organizationId: claims.organizationId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        OR: [{ id: claims.sid }, { rotationRootId: claims.sid }],
      },
      select: { id: true },
    }));
  }
  // Only pre-rollout access tokens receive a bounded grace period; refresh produces session-bound tokens.
  const cutoff = user.sessionEnforcedAt.getTime();
  return (
    claims.type === undefined &&
    !user.legacyTokensRevokedAt &&
    user.createdAt.getTime() < cutoff &&
    Number.isFinite(claims.iat) &&
    claims.iat! * 1000 <= cutoff &&
    Date.now() < cutoff + Math.min(900, Math.max(0, graceSeconds)) * 1000
  );
}
@Injectable()
export class AuthSessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}
  async lock(tx: Prisma.TransactionClient, userId: string) {
    await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`);
  }
  async limit(tx: Prisma.TransactionClient, organizationId: string, userId?: string) {
    if (userId) {
      const identity = await tx.user.findUnique({
        where: { id: userId },
        select: { accountScope: true, role: { select: { code: true } } },
      });
      if (identity?.accountScope === 'FULL' && identity.role.code === 'SUPER_ADMIN') return null;
    }
    const subscription = await tx.subscription.findFirst({
      where: {
        organizationId,
        status: 'ACTIVE',
        currentPeriodStart: { lte: new Date() },
        currentPeriodEnd: { gt: new Date() },
      },
      include: { plan: true },
      orderBy: { currentPeriodEnd: 'desc' },
    });
    let pro = isProPlanCode(subscription?.plan.code);
    // A free personal account must not escape sponsor policy by collaborating through another workspace.
    if (!subscription && userId) {
      const memberships = await tx.organizationMembership.findMany({
        where: { userId, status: 'ACTIVE', organization: { isActive: true } },
        select: { organizationId: true },
      });
      const sponsors = memberships.length
        ? await tx.subscription.findMany({
            where: {
              organizationId: { in: memberships.map((m) => m.organizationId) },
              status: 'ACTIVE',
              currentPeriodStart: { lte: new Date() },
              currentPeriodEnd: { gt: new Date() },
            },
            include: { plan: { select: { code: true } } },
          })
        : [];
      pro = sponsors.some((s) => isProPlanCode(s.plan.code));
    }
    if (!pro) return null;
    const configured = Number(
      this.config.get<string>(
        'AUTH_PRO_MAX_SESSIONS',
        String(WORK_COLLABORATION_POLICY.proConcurrentSessions),
      ),
    );
    return Number.isInteger(configured) && configured > 0 && configured <= 20
      ? configured
      : WORK_COLLABORATION_POLICY.proConcurrentSessions;
  }
  async list(tx: Pick<Prisma.TransactionClient, 'authSession'>, userId: string) {
    const rows = await tx.authSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        rotationRootId: true,
        userAgent: true,
        lastUsedAt: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    const groups = new Map<
      string,
      { id: string; device: string; createdAt: Date; lastUsedAt: Date | null; expiresAt: Date }
    >();
    for (const row of rows) {
      const root = row.rotationRootId || row.id;
      if (!groups.has(root))
        groups.set(root, {
          id: root,
          device: row.userAgent?.slice(0, 160) || 'Trình duyệt',
          createdAt: row.createdAt,
          lastUsedAt: row.lastUsedAt,
          expiresAt: row.expiresAt,
        });
    }
    return [...groups.values()];
  }
  async assertAccess(claims: AccessSessionClaims) {
    if (
      !(await accessSessionValid(
        this.prisma,
        claims,
        Number(this.config.get<string>('AUTH_LEGACY_ACCESS_GRACE_SECONDS', '900')),
      ))
    )
      throw new UnauthorizedException({
        code: 'SESSION_REVOKED',
        message: 'Phiên đăng nhập đã hết hạn hoặc bị thu hồi',
      });
  }
  async revoke(tx: Prisma.TransactionClient, userId: string, sessionId?: string, except?: string) {
    return tx.authSession.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(sessionId ? { OR: [{ id: sessionId }, { rotationRootId: sessionId }] } : {}),
        ...(except
          ? {
              AND: [
                { id: { not: except } },
                { OR: [{ rotationRootId: null }, { rotationRootId: { not: except } }] },
              ],
            }
          : {}),
      },
      data: { revokedAt: new Date() },
    });
  }
}
