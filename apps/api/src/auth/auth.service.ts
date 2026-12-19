import { SessionLimitException } from '../common/exceptions/session-limit.exception';
import {
  AuthSessionsService,
  AUTH_ACTIVE_IDENTITY_WHERE,
  type AccessSessionClaims,
} from './auth-sessions.service';
import { EventsGateway } from '../events/events.gateway';
import { REALTIME_CHANNEL, WORK_COLLABORATION_POLICY } from '@marketingspa/shared';
import { createWorkRegistration, requireWorkRegistration } from './work-registration';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.constants';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomInt, randomUUID } from 'crypto';
import { AuthTokenType, Prisma } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RateLimitService } from '../common/services/rate-limit.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  DEFAULT_ROLE_SEEDS,
  SYSTEM_ROLES,
  ALL_PERMISSION_DEFS,
  defaultPermissionCodesForRole,
} from '../common/constants/roles';
import { slugify } from '../common/utils/slug.util';
import { AuthMailService } from './auth-mail.service';
import { GoogleTokenVerifier } from './google-token.verifier';
import { AffiliateService } from '../affiliate/affiliate.service';
import { normalizeEmailForUniqueness } from '../common/utils/email-normalize.util';

const BCRYPT_ROUNDS = 12;
const MAX_LOGIN_FAILURES = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_GOOGLE_ATTEMPTS = 10;
const GOOGLE_WINDOW_MS = 15 * 60 * 1000;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_SEND_EMAIL_LIMIT = 5;
const OTP_SEND_IP_LIMIT = 15;
const OTP_VERIFY_IP_LIMIT = 30;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function parseDurationSeconds(raw: string, fallbackSec: number): number {
  const m = /^(\d+)([smhd])$/.exec(raw.trim());
  if (!m?.[1]) return fallbackSec;
  const n = parseInt(m[1], 10);
  switch (m[2]) {
    case 's':
      return n;
    case 'm':
      return n * 60;
    case 'h':
      return n * 3600;
    case 'd':
      return n * 86400;
    default:
      return fallbackSec;
  }
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly rateLimit: RateLimitService,
    private readonly mail: AuthMailService,
    private readonly googleVerifier: GoogleTokenVerifier,
    private readonly affiliate: AffiliateService,
    @Optional() @Inject(REDIS_CLIENT) private readonly redis?: Redis,
    @Optional() private readonly sessions?: AuthSessionsService,
    @Optional() private readonly events?: EventsGateway,
  ) {}

  private get sessionManager() {
    return this.sessions ?? new AuthSessionsService(this.prisma, this.config);
  }
  async validateAccessSession(payload: AccessSessionClaims) {
    await this.sessionManager.assertAccess(payload);
  }
  async listSessions(userId: string, currentSessionId?: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      const items = await this.sessionManager.list(tx, userId);
      return {
        limit: await this.sessionManager.limit(tx, user.organizationId, user.id),
        used: items.length,
        items: items.map((item) => ({ ...item, isCurrent: item.id === currentSessionId })),
      };
    });
  }
  private async publishSessionRevocation(
    userId: string,
    organizationId: string,
    sessionId?: string,
  ) {
    this.events?.revokeSession(userId, sessionId);
    try {
      await this.redis?.publish(
        REALTIME_CHANNEL,
        JSON.stringify({
          organizationId,
          event: 'auth:session-revoked',
          payload: { userId, sessionId },
        }),
      );
    } catch {
      /* Fresh HTTP/session checks remain authoritative. */
    }
  }
  async revokeSession(userId: string, sessionId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    await this.prisma.$transaction(async (tx) => {
      await this.sessionManager.lock(tx, userId);
      if (
        !(await tx.authSession.findFirst({
          where: { userId, OR: [{ id: sessionId }, { rotationRootId: sessionId }] },
          select: { id: true },
        }))
      )
        throw new NotFoundException('Không tìm thấy phiên');
      await this.sessionManager.revoke(tx, userId, sessionId);
      await tx.user.update({ where: { id: userId }, data: { legacyTokensRevokedAt: new Date() } });
    });
    await this.publishSessionRevocation(userId, user.organizationId, sessionId);
    return { ok: true };
  }
  private async sessionLimitError(
    userId: string,
    sessions: Array<{
      id: string;
      device: string;
      lastUsedAt: Date | null;
      createdAt: Date;
      expiresAt: Date;
    }>,
    limit: number,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const token = await this.jwt.signAsync(
      {
        sub: userId,
        type: 'session-choice',
        nonce: randomUUID(),
        userAgent: meta?.userAgent?.slice(0, 512),
        ip: meta?.ip,
      },
      {
        secret: this.config.get<string>('JWT_SECRET'),
        expiresIn: WORK_COLLABORATION_POLICY.loginChallengeTtlSeconds,
      },
    );
    await this.prisma.authLoginChallenge.create({
      data: {
        userId,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + WORK_COLLABORATION_POLICY.loginChallengeTtlSeconds * 1000),
      },
    });
    return new SessionLimitException({ challengeToken: token, limit, sessions });
  }
  async completeSessionLogin(challengeToken: string, revokeSessionIds: string[]) {
    let claims: { sub: string; type: string; userAgent?: string; ip?: string };
    try {
      claims = await this.jwt.verifyAsync(challengeToken, {
        secret: this.config.get<string>('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Yêu cầu đăng nhập đã hết hạn');
    }
    if (claims.type !== 'session-choice') throw new UnauthorizedException();
    const result = await this.prisma.$transaction(async (tx) => {
      await this.sessionManager.lock(tx, claims.sub);
      const challenge = await tx.authLoginChallenge.findFirst({
        where: {
          userId: claims.sub,
          tokenHash: hashToken(challengeToken),
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
      });
      const user = await tx.user.findFirst({
        where: {
          id: claims.sub,
          ...AUTH_ACTIVE_IDENTITY_WHERE,
        },
        include: { role: true },
      });
      if (!challenge || !user)
        throw new UnauthorizedException('Yêu cầu đăng nhập không còn hợp lệ');
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${`auth-org:${user.organizationId}`}))`,
      );
      const sessions = await this.sessionManager.list(tx, user.id);
      const chosen = [...new Set(revokeSessionIds)];
      if (!chosen.length || chosen.some((id) => !sessions.some((item) => item.id === id)))
        throw new ConflictException('Phiên đã thay đổi, vui lòng đăng nhập lại');
      const limit = await this.sessionManager.limit(tx, user.organizationId, user.id);
      if (limit !== null && sessions.length - chosen.length >= limit)
        throw new ConflictException(
          'Cần thu hồi thêm phiên tại trang tài khoản trước khi đăng nhập',
        );
      for (const id of chosen) await this.sessionManager.revoke(tx, user.id, id);
      await tx.user.update({ where: { id: user.id }, data: { legacyTokensRevokedAt: new Date() } });
      await tx.authLoginChallenge.update({
        where: { id: challenge.id },
        data: { usedAt: new Date() },
      });
      const tokens = await this.issueTokens(
        user,
        { ip: claims.ip, userAgent: claims.userAgent },
        tx,
      );
      return { tokens, userId: user.id, organizationId: user.organizationId, revoked: chosen };
    });
    for (const id of result.revoked)
      await this.publishSessionRevocation(result.userId, result.organizationId, id);
    const user = await this.getCurrentUser(result.userId);
    if (typeof this.mail.sendLoginAlert === 'function')
      void this.mail.sendLoginAlert(user.email, claims.userAgent).catch(() => undefined);
    return { ...result.tokens, user };
  }

  private authUserKey(userId: string) {
    return `maaz:auth:u:${userId}`;
  }
  private authMeKey(userId: string) {
    return `maaz:auth:me:${userId}`;
  }

  async invalidateAuthCache(userId: string) {
    if (!this.redis) return;
    try {
      await this.redis.del(this.authUserKey(userId), this.authMeKey(userId));
    } catch {
      /* fail-open */
    }
  }

  async notifyCredentialsRevoked(userId: string, organizationId: string) {
    await this.invalidateAuthCache(userId);
    await this.publishSessionRevocation(userId, organizationId);
  }

  async notifyOrganizationRevoked(organizationId: string) {
    try {
      await this.events?.revokeOrganization(organizationId);
    } catch {
      /* The periodic socket identity check is still authoritative. */
    }
    try {
      await this.redis?.publish(
        REALTIME_CHANNEL,
        JSON.stringify({
          organizationId,
          event: 'auth:organization-revoked',
          payload: {},
        }),
      );
    } catch {
      /* Every request still checks the current organization in DB. */
    }
  }

  /** Chặn Gmail dot-trick / +alias: mỗi email chuẩn hóa chỉ 1 tài khoản */
  private async assertEmailAvailable(rawEmail: string) {
    const email = rawEmail.toLowerCase().trim();
    const emailNormalized = normalizeEmailForUniqueness(email);
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, { emailNormalized }],
      },
      select: { id: true, email: true },
    });
    if (existing) {
      throw new ConflictException(
        'Email đã được sử dụng (kể cả biến thể Gmail có dấu chấm hoặc +alias).',
      );
    }
    return { email, emailNormalized };
  }

  async register(_dto: RegisterDto, _meta?: { ip?: string; userAgent?: string }): Promise<never> {
    // Keep the legacy route fail-closed in every environment. Only OTP verification
    // or a verified Google identity may create an authenticated registration.
    throw new ForbiddenException({
      code: 'REGISTRATION_OTP_REQUIRED',
      message: 'Vui lòng gửi và xác minh OTP để hoàn tất đăng ký.',
    });
  }

  /** Bước 1: gửi OTP 6 số — chưa tạo User/Organization */
  async sendRegistrationOtp(
    dto: RegisterDto,
    meta?: { ip?: string; userAgent?: string; referralCode?: string },
  ) {
    const { email } = await this.assertEmailAvailable(dto.email);
    await this.rateLimit.assertWithinLimit(
      `reg-otp:email:${email}`,
      OTP_SEND_EMAIL_LIMIT,
      LOGIN_WINDOW_MS,
      'Quá nhiều lần gửi OTP cho email này. Thử lại sau 15 phút.',
    );
    if (meta?.ip) {
      await this.rateLimit.assertWithinLimit(
        `reg-otp:ip:${meta.ip}`,
        OTP_SEND_IP_LIMIT,
        LOGIN_WINDOW_MS,
        'Quá nhiều lần gửi OTP từ IP này. Thử lại sau.',
      );
    }

    let workInvite: { organizationId: string; organization: { name: string } } | undefined;
    if (dto.invitationId)
      workInvite = await this.prisma.$transaction((tx) =>
        requireWorkRegistration(tx, dto.invitationId!, email),
      );
    const slug = dto.invitationId ? '' : (dto.organizationSlug ?? slugify(dto.organizationName));
    if (!dto.invitationId && (await this.prisma.organization.findUnique({ where: { slug } })))
      throw new ConflictException('Slug organization đã tồn tại');

    const recent = await this.prisma.registrationOtp.findFirst({
      where: {
        email,
        consumedAt: null,
        invalidatedAt: null,
        createdAt: { gte: new Date(Date.now() - OTP_RESEND_COOLDOWN_MS) },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (recent) {
      const waitSec = Math.ceil(
        (recent.createdAt.getTime() + OTP_RESEND_COOLDOWN_MS - Date.now()) / 1000,
      );
      throw new BadRequestException(`Vui lòng đợi ${waitSec}s trước khi gửi lại OTP`);
    }

    // Vô hiệu mã cũ còn hiệu lực
    await this.prisma.registrationOtp.updateMany({
      where: { email, consumedAt: null, invalidatedAt: null },
      data: { invalidatedAt: new Date() },
    });

    const otp = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const row = await this.prisma.registrationOtp.create({
      data: {
        email,
        codeHash: hashToken(otp),
        passwordHash,
        name: dto.name.trim(),
        organizationName: workInvite?.organization.name ?? dto.organizationName.trim(),
        organizationSlug: slug,
        workInvitationId: dto.invitationId,
        referralCode: meta?.referralCode?.trim().toUpperCase() || null,
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
        maxAttempts: OTP_MAX_ATTEMPTS,
        ipAddress: meta?.ip,
      },
    });

    await this.mail.sendRegistrationOtp(email, otp, dto.name.trim());

    return {
      registrationId: row.id,
      email,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      resendAfterSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      message: 'Đã gửi mã OTP tới email của bạn',
    };
  }

  /** Gửi lại OTP (cùng payload đăng ký, mã cũ bị vô hiệu) */
  async resendRegistrationOtp(registrationId: string, meta?: { ip?: string }) {
    if (meta?.ip) {
      await this.rateLimit.assertWithinLimit(
        `reg-otp:ip:${meta.ip}`,
        OTP_SEND_IP_LIMIT,
        LOGIN_WINDOW_MS,
        'Quá nhiều lần gửi OTP từ IP này. Thử lại sau.',
      );
    }

    const prev = await this.prisma.registrationOtp.findUnique({ where: { id: registrationId } });
    if (!prev || prev.consumedAt || prev.invalidatedAt) {
      throw new BadRequestException('Phiên đăng ký không hợp lệ. Vui lòng đăng ký lại.');
    }
    if (prev.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('Mã OTP đã hết hạn. Vui lòng đăng ký lại.');
    }

    await this.rateLimit.assertWithinLimit(
      `reg-otp:email:${prev.email}`,
      OTP_SEND_EMAIL_LIMIT,
      LOGIN_WINDOW_MS,
      'Quá nhiều lần gửi OTP cho email này. Thử lại sau 15 phút.',
    );

    if (Date.now() - prev.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil(
        (prev.createdAt.getTime() + OTP_RESEND_COOLDOWN_MS - Date.now()) / 1000,
      );
      throw new BadRequestException(`Vui lòng đợi ${waitSec}s trước khi gửi lại OTP`);
    }

    if (await this.prisma.user.findUnique({ where: { email: prev.email } })) {
      throw new ConflictException('Email đã được sử dụng');
    }

    await this.prisma.registrationOtp.update({
      where: { id: prev.id },
      data: { invalidatedAt: new Date() },
    });

    const otp = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const row = await this.prisma.registrationOtp.create({
      data: {
        email: prev.email,
        codeHash: hashToken(otp),
        passwordHash: prev.passwordHash,
        name: prev.name,
        organizationName: prev.organizationName,
        organizationSlug: prev.organizationSlug,
        workInvitationId: prev.workInvitationId,
        // Giữ mã ref đã khóa lúc send-otp ban đầu
        referralCode: prev.referralCode,
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
        maxAttempts: OTP_MAX_ATTEMPTS,
        ipAddress: meta?.ip ?? prev.ipAddress,
      },
    });

    await this.mail.sendRegistrationOtp(prev.email, otp, prev.name);

    return {
      registrationId: row.id,
      email: prev.email,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      resendAfterSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      message: 'Đã gửi lại mã OTP',
    };
  }

  /** Bước 2: xác minh OTP → tạo User + Organization + JWT */
  async verifyRegistrationOtp(
    registrationId: string,
    otp: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    if (meta?.ip) {
      await this.rateLimit.assertWithinLimit(
        `reg-otp-verify:ip:${meta.ip}`,
        OTP_VERIFY_IP_LIMIT,
        LOGIN_WINDOW_MS,
        'Quá nhiều lần xác minh OTP. Thử lại sau.',
      );
    }

    const row = await this.prisma.registrationOtp.findUnique({ where: { id: registrationId } });
    if (!row || row.invalidatedAt) {
      throw new BadRequestException('Phiên đăng ký không hợp lệ. Vui lòng đăng ký lại.');
    }
    if (row.consumedAt) {
      throw new BadRequestException('Mã OTP đã được sử dụng');
    }
    if (row.expiresAt.getTime() <= Date.now()) {
      await this.prisma.registrationOtp.update({
        where: { id: row.id },
        data: { invalidatedAt: new Date() },
      });
      throw new BadRequestException('Mã OTP đã hết hạn. Vui lòng gửi lại mã.');
    }
    if (row.attemptCount >= row.maxAttempts) {
      await this.prisma.registrationOtp.update({
        where: { id: row.id },
        data: { invalidatedAt: new Date() },
      });
      throw new BadRequestException('Đã nhập sai quá số lần cho phép. Vui lòng đăng ký lại.');
    }

    const ok = hashToken(otp) === row.codeHash;
    if (!ok) {
      const updated = await this.prisma.registrationOtp.update({
        where: { id: row.id },
        data: {
          attemptCount: { increment: 1 },
          ...(row.attemptCount + 1 >= row.maxAttempts ? { invalidatedAt: new Date() } : {}),
        },
      });
      const left = Math.max(0, updated.maxAttempts - updated.attemptCount);
      throw new BadRequestException(
        left > 0
          ? `Mã OTP không đúng. Còn ${left} lần thử.`
          : 'Đã nhập sai quá số lần cho phép. Vui lòng đăng ký lại.',
      );
    }

    let emailNormalized: string;
    try {
      ({ emailNormalized } = await this.assertEmailAvailable(row.email));
    } catch (e) {
      await this.prisma.registrationOtp.update({
        where: { id: row.id },
        data: { invalidatedAt: new Date() },
      });
      throw e;
    }

    const slug = row.organizationSlug || slugify(row.organizationName);
    if (!row.workInvitationId && (await this.prisma.organization.findUnique({ where: { slug } }))) {
      throw new ConflictException('Slug organization đã tồn tại');
    }

    // Đánh dấu dùng một lần trước khi tạo user (tránh race double-submit)
    const claimed = await this.prisma.registrationOtp.updateMany({
      where: { id: row.id, consumedAt: null, invalidatedAt: null },
      data: { consumedAt: new Date() },
    });
    if (claimed.count === 0) {
      throw new BadRequestException('Mã OTP đã được sử dụng');
    }

    let user;
    try {
      user = row.workInvitationId
        ? await this.prisma.$transaction((tx) =>
            createWorkRegistration(tx, {
              invitationId: row.workInvitationId!,
              email: row.email,
              emailNormalized,
              passwordHash: row.passwordHash,
              name: row.name,
            }),
          )
        : await this.createRegisteredUser({
            email: row.email,
            emailNormalized,
            passwordHash: row.passwordHash,
            name: row.name,
            organizationName: row.organizationName,
            organizationSlug: slug,
          });
    } catch (e) {
      // Rollback consume nếu tạo user thất bại (để user thử lại / đăng ký lại)
      await this.prisma.registrationOtp.update({
        where: { id: row.id },
        data: { consumedAt: null, invalidatedAt: new Date() },
      });
      throw e;
    }

    const tokens = await this.issueTokens(user, meta);
    await this.audit.log({
      organizationId: user.organizationId,
      userId: user.id,
      action: 'AUTH_REGISTER_OTP_VERIFIED',
      entityType: 'USER',
      entityId: user.id,
      ipAddress: meta?.ip,
    });

    // Khóa referral từ OTP (đã lưu lúc send-otp). Fallback cookie/header chỉ khi OTP thiếu mã.
    if (user.accountScope !== 'WORK_ONLY')
      await this.lockReferralBestEffort({
        organizationId: user.organizationId,
        userId: user.id,
        email: user.email,
        referralCode:
          row.referralCode || (meta as { referralCode?: string } | undefined)?.referralCode || null,
        ip: meta?.ip,
        source: 'otp',
      });
    // Tạo mã affiliate ngay khi đăng ký — không đợi user mở /affiliate
    if (user.accountScope !== 'WORK_ONLY') await this.ensureAffiliateProfileBestEffort(user);

    return { ...tokens, user: await this.getCurrentUser(user.id) };
  }

  private async createRegisteredUser(input: {
    email: string;
    emailNormalized?: string;
    passwordHash: string;
    name: string;
    organizationName: string;
    organizationSlug: string;
  }) {
    const emailNormalized = input.emailNormalized || normalizeEmailForUniqueness(input.email);
    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: input.organizationName,
          slug: input.organizationSlug,
          email: input.email,
        },
      });

      const roles = await Promise.all(
        DEFAULT_ROLE_SEEDS.map((r) =>
          tx.role.create({
            data: {
              organizationId: org.id,
              code: r.code,
              name: r.name,
              isSystem: true,
            },
          }),
        ),
      );

      const permissionRows = await Promise.all(
        ALL_PERMISSION_DEFS.map((p) =>
          tx.permission.upsert({
            where: { code: p.code },
            update: { name: p.name, module: p.module },
            create: { code: p.code, name: p.name, module: p.module },
          }),
        ),
      );
      const permissionByCode = new Map(permissionRows.map((p) => [p.code, p]));

      for (const role of roles) {
        const codes = defaultPermissionCodesForRole(role.code);
        const links = codes
          .map((code) => permissionByCode.get(code))
          .filter((p): p is (typeof permissionRows)[number] => !!p)
          .map((p) => ({ roleId: role.id, permissionId: p.id }));
        if (links.length) {
          await tx.rolePermission.createMany({ data: links, skipDuplicates: true });
        }
      }

      const ownerRole = roles.find((r) => r.code === SYSTEM_ROLES.OWNER)!;
      const user = await tx.user.create({
        data: {
          email: input.email,
          emailNormalized,
          passwordHash: input.passwordHash,
          name: input.name,
          authProvider: 'LOCAL',
          organizationId: org.id,
          roleId: ownerRole.id,
          emailVerifiedAt: new Date(),
        },
        include: { organization: true, role: true },
      });

      await tx.creditWallet.create({ data: { organizationId: org.id, balance: 0 } });
      return user;
    });
  }

  async login(dto: LoginDto, meta?: { ip?: string; userAgent?: string }) {
    const emailKey = dto.email.toLowerCase().trim();
    await this.rateLimit.assertWithinLimit(
      `login:email:${emailKey}`,
      MAX_LOGIN_FAILURES,
      LOGIN_WINDOW_MS,
      'Quá nhiều lần đăng nhập sai. Thử lại sau 15 phút.',
    );
    if (meta?.ip) {
      await this.rateLimit.assertWithinLimit(
        `login:ip:${meta.ip}`,
        MAX_LOGIN_FAILURES * 3,
        LOGIN_WINDOW_MS,
        'Quá nhiều lần đăng nhập. Thử lại sau.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { email: emailKey },
      include: { organization: true, role: true },
    });

    const fail = async () => {
      await this.prisma.loginAttempt.create({
        data: { email: emailKey, ipAddress: meta?.ip, success: false },
      });
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    };

    if (!user || !user.isActive) return fail();

    if (!user.passwordHash) {
      await this.prisma.loginAttempt.create({
        data: { email: emailKey, ipAddress: meta?.ip, success: false },
      });
      throw new UnauthorizedException(
        'Tài khoản này đăng nhập bằng Google. Hãy dùng nút «Tiếp tục với Google».',
      );
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) return fail();

    await this.prisma.loginAttempt.create({
      data: { email: emailKey, ipAddress: meta?.ip, success: true },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.issueTokens(user, {
      ...meta,
      passwordVerifiedHash: user.passwordHash!,
    });
    await this.audit.log({
      organizationId: user.organizationId,
      userId: user.id,
      action: 'AUTH_LOGIN',
      entityType: 'USER',
      entityId: user.id,
      ipAddress: meta?.ip,
    });

    return { ...tokens, user: await this.getCurrentUser(user.id) };
  }

  /**
   * Đăng nhập / đăng ký bằng Google ID token.
   * - User mới: tạo org + OWNER giống register
   * - Email đã có: liên kết googleSub, không tạo user trùng, không ghi đè password/role/org
   */
  async loginWithGoogle(
    idToken: string,
    meta?: { ip?: string; userAgent?: string; referralCode?: string; invitationId?: string },
  ) {
    if (meta?.ip) {
      await this.rateLimit.assertWithinLimit(
        `google:ip:${meta.ip}`,
        MAX_GOOGLE_ATTEMPTS,
        GOOGLE_WINDOW_MS,
        'Quá nhiều lần đăng nhập Google. Thử lại sau 15 phút.',
      );
    }
    await this.rateLimit.assertWithinLimit(
      `google:token:${hashToken(idToken).slice(0, 24)}`,
      5,
      GOOGLE_WINDOW_MS,
      'Token Google bị dùng quá nhiều lần. Thử lại sau.',
    );

    const identity = await this.googleVerifier.verifyIdToken(idToken);

    const emailNormalized = normalizeEmailForUniqueness(identity.email);
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleSub: identity.googleSub }, { email: identity.email }, { emailNormalized }],
      },
      include: { organization: true, role: true },
    });

    if (user) {
      if (!user.isActive) {
        throw new UnauthorizedException('Tài khoản đã bị khóa');
      }

      if (user.passwordHash && !user.googleSub && !user.emailVerifiedAt) {
        throw new ForbiddenException({
          code: 'EMAIL_VERIFICATION_REQUIRED',
          message: 'Xác minh email của tài khoản hiện có trước khi liên kết Google.',
        });
      }

      // googleSub thuộc user khác cùng email? (race / conflict)
      if (
        user.googleSub &&
        user.googleSub !== identity.googleSub &&
        user.email === identity.email
      ) {
        throw new ConflictException('Email đã liên kết với tài khoản Google khác. Liên hệ hỗ trợ.');
      }

      // Email trùng nhưng googleSub đã gắn user khác
      const subOwner = await this.prisma.user.findUnique({
        where: { googleSub: identity.googleSub },
      });
      if (subOwner && subOwner.id !== user.id) {
        throw new ConflictException('Tài khoản Google đã liên kết với email khác');
      }

      const nextProvider = user.passwordHash ? 'BOTH' : 'GOOGLE';

      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          googleSub: user.googleSub ?? identity.googleSub,
          authProvider: nextProvider,
          avatarUrl: identity.avatarUrl ?? user.avatarUrl,
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
          emailNormalized: user.emailNormalized ?? emailNormalized,
          lastLoginAt: new Date(),
          // Không ghi đè name / password / role / organization
        },
        include: { organization: true, role: true },
      });

      await this.prisma.loginAttempt.create({
        data: { email: identity.email, ipAddress: meta?.ip, success: true },
      });

      const tokens = await this.issueTokens(user, meta);
      await this.audit.log({
        organizationId: user.organizationId,
        userId: user.id,
        action: 'AUTH_GOOGLE_LOGIN',
        entityType: 'USER',
        entityId: user.id,
        ipAddress: meta?.ip,
      });
      return { ...tokens, user: await this.getCurrentUser(user.id) };
    }

    if (meta?.invitationId) {
      await this.assertEmailAvailable(identity.email);
      const created = await this.prisma.$transaction((tx) =>
        createWorkRegistration(tx, {
          invitationId: meta.invitationId!,
          email: identity.email,
          emailNormalized,
          name: identity.name,
          googleSub: identity.googleSub,
          avatarUrl: identity.avatarUrl,
        }),
      );
      const tokens = await this.issueTokens(created, meta);
      return { ...tokens, user: await this.getCurrentUser(created.id) };
    }
    // User mới — mirror register org bootstrap; chặn Gmail biến thể đã tồn tại
    await this.assertEmailAvailable(identity.email);

    const orgName = identity.name?.trim() || 'Doanh nghiệp mới';
    let slug = slugify(orgName);
    const slugTaken = await this.prisma.organization.findUnique({ where: { slug } });
    if (slugTaken) {
      slug = `${slug}-${randomBytes(3).toString('hex')}`;
    }

    try {
      user = await this.prisma.$transaction(async (tx) => {
        const org = await tx.organization.create({
          data: { name: orgName, slug, email: identity.email },
        });

        const roles = await Promise.all(
          DEFAULT_ROLE_SEEDS.map((r) =>
            tx.role.create({
              data: {
                organizationId: org.id,
                code: r.code,
                name: r.name,
                isSystem: true,
              },
            }),
          ),
        );

        const permissionRows = await Promise.all(
          ALL_PERMISSION_DEFS.map((p) =>
            tx.permission.upsert({
              where: { code: p.code },
              update: { name: p.name, module: p.module },
              create: { code: p.code, name: p.name, module: p.module },
            }),
          ),
        );
        const permissionByCode = new Map(permissionRows.map((p) => [p.code, p]));

        for (const role of roles) {
          const codes = defaultPermissionCodesForRole(role.code);
          const links = codes
            .map((code) => permissionByCode.get(code))
            .filter((p): p is (typeof permissionRows)[number] => !!p)
            .map((p) => ({ roleId: role.id, permissionId: p.id }));
          if (links.length) {
            await tx.rolePermission.createMany({ data: links, skipDuplicates: true });
          }
        }

        const ownerRole = roles.find((r) => r.code === SYSTEM_ROLES.OWNER)!;
        const created = await tx.user.create({
          data: {
            email: identity.email,
            emailNormalized,
            passwordHash: null,
            name: identity.name,
            avatarUrl: identity.avatarUrl,
            googleSub: identity.googleSub,
            authProvider: 'GOOGLE',
            organizationId: org.id,
            roleId: ownerRole.id,
            emailVerifiedAt: new Date(),
            lastLoginAt: new Date(),
          },
          include: { organization: true, role: true },
        });

        await tx.creditWallet.create({ data: { organizationId: org.id, balance: 0 } });
        return created;
      });
    } catch (e) {
      // Race: email/googleSub vừa được tạo bởi request song song → login lại
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const raced = await this.prisma.user.findFirst({
          where: {
            OR: [{ googleSub: identity.googleSub }, { email: identity.email }],
          },
          include: { organization: true, role: true },
        });
        if (raced?.isActive) {
          const tokens = await this.issueTokens(raced, meta);
          return { ...tokens, user: await this.getCurrentUser(raced.id) };
        }
      }
      throw e;
    }

    await this.prisma.loginAttempt.create({
      data: { email: identity.email, ipAddress: meta?.ip, success: true },
    });

    const tokens = await this.issueTokens(user, meta);
    await this.audit.log({
      organizationId: user.organizationId,
      userId: user.id,
      action: 'AUTH_GOOGLE_REGISTER',
      entityType: 'USER',
      entityId: user.id,
      ipAddress: meta?.ip,
    });

    await this.lockReferralBestEffort({
      organizationId: user.organizationId,
      userId: user.id,
      email: user.email,
      referralCode: meta?.referralCode || null,
      ip: meta?.ip,
      source: 'google',
    });
    if (user.accountScope !== 'WORK_ONLY') await this.ensureAffiliateProfileBestEffort(user);

    return { ...tokens, user: await this.getCurrentUser(user.id) };
  }

  private async lockReferralBestEffort(opts: {
    organizationId: string;
    userId: string;
    email: string;
    referralCode?: string | null;
    ip?: string;
    source: string;
  }) {
    try {
      const result = await this.affiliate.attachReferralOnSignup({
        organizationId: opts.organizationId,
        userId: opts.userId,
        email: opts.email,
        referralCode: opts.referralCode,
        ip: opts.ip,
      });
      if (!result.attached) {
        this.logger.warn(
          `affiliate attach skipped (${opts.source}) user=${opts.email} code=${opts.referralCode || '-'} reason=${result.reason || 'unknown'}`,
        );
      } else {
        this.logger.log(
          `affiliate attach ok (${opts.source}) user=${opts.email} code=${opts.referralCode}`,
        );
      }
    } catch (e) {
      this.logger.warn(
        `affiliate attach error (${opts.source}) user=${opts.email}: ${e instanceof Error ? e.message : e}`,
      );
    }
  }

  private async ensureAffiliateProfileBestEffort(user: {
    id: string;
    email: string;
    name?: string | null;
    organizationId: string;
    role?: string | { code?: string } | null;
  }) {
    try {
      const roleCode = typeof user.role === 'string' ? user.role : user.role?.code || 'OWNER';
      await this.affiliate.ensureProfile({
        id: user.id,
        email: user.email,
        name: user.name || user.email,
        organizationId: user.organizationId,
        role: roleCode,
      });
    } catch (e) {
      this.logger.warn(
        `affiliate ensureProfile skip user=${user.email}: ${e instanceof Error ? e.message : e}`,
      );
    }
  }

  async refresh(refreshToken: string, meta?: { ip?: string; userAgent?: string }) {
    const refreshSecret = this.refreshSecret();
    let payload: { sub: string; sid: string; type: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, { secret: refreshSecret });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    if (payload.type !== 'refresh' || !payload.sid) {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub, ...AUTH_ACTIVE_IDENTITY_WHERE },
      include: { organization: true, role: true },
    });
    if (!user || !user.isActive || user.deletedAt || !user.organization.isActive) {
      throw new UnauthorizedException('Tài khoản không hợp lệ');
    }

    if (meta?.ip) {
      await this.rateLimit.assertWithinLimit(`auth:refresh:ip:${meta.ip}`, 120, 60_000);
    }

    const tokenHash = hashToken(refreshToken);
    const { tokens, previousSessionId } = await this.prisma
      .$transaction(async (tx) => {
        await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`);
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${`auth-org:${user.organizationId}`}))`,
        );
        const rotated = await tx.authSession.updateMany({
          where: {
            id: payload.sid,
            userId: payload.sub,
            revokedAt: null,
            expiresAt: { gt: new Date() },
            tokenHash,
          },
          data: { revokedAt: new Date(), lastUsedAt: new Date() },
        });

        if (rotated.count !== 1) {
          const prior = await tx.authSession.findFirst({
            where: { id: payload.sid, userId: payload.sub },
            select: { id: true, revokedAt: true, expiresAt: true, tokenHash: true },
          });
          if (prior?.revokedAt && prior.tokenHash === tokenHash) {
            throw new UnauthorizedException({
              message: 'Refresh token đã được sử dụng',
              code: 'REFRESH_ALREADY_USED',
            });
          }
          throw new UnauthorizedException('Refresh token đã hết hạn hoặc bị thu hồi');
        }

        const priorRows = await tx.$queryRaw<{ rotation_root_id: string | null }[]>(
          Prisma.sql`SELECT rotation_root_id FROM auth_sessions WHERE id = ${payload.sid}`,
        );
        const rotationRootId = priorRows[0]?.rotation_root_id ?? payload.sid;
        const issued = await this.issueTokens(user, { ...meta, rotationRootId }, tx);
        return { tokens: issued, previousSessionId: payload.sid };
      })
      .catch(async (error) => {
        const response = error?.getResponse?.();
        if (response?.code === 'SESSION_CAPACITY_RECHECK') {
          const current = await this.listSessions(user.id);
          throw await this.sessionLimitError(user.id, current.items, current.limit!, meta);
        }
        throw error;
      });

    await this.audit.log({
      organizationId: user.organizationId,
      userId: user.id,
      action: 'AUTH_REFRESH',
      entityType: 'AUTH_SESSION',
      entityId: previousSessionId,
      ipAddress: meta?.ip,
    });

    return { ...tokens, user: await this.getCurrentUser(user.id) };
  }

  async logout(userId: string, refreshToken?: string, ip?: string, currentSessionId?: string) {
    let logoutRoot = currentSessionId;
    if (currentSessionId) await this.revokeSession(userId, currentSessionId);
    if (refreshToken) {
      try {
        const payload = await this.jwt.verifyAsync(refreshToken, {
          secret: this.refreshSecret(),
        });
        if (payload.sid) {
          await this.prisma.$transaction(async (tx) => {
            await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`);
            const rootRows = await tx.$queryRaw<{ rotation_root_id: string | null }[]>(
              Prisma.sql`SELECT rotation_root_id FROM auth_sessions WHERE id = ${payload.sid} AND user_id = ${userId}`,
            );
            const rootId = rootRows[0]?.rotation_root_id ?? payload.sid;
            logoutRoot = rootId;
            await tx.$executeRaw(
              Prisma.sql`
                UPDATE auth_sessions
                SET revoked_at = NOW()
                WHERE user_id = ${userId}
                  AND revoked_at IS NULL
                  AND (id = ${rootId} OR rotation_root_id = ${rootId})
              `,
            );
          });
        }
      } catch {
        // ignore invalid token on logout
      }
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      await this.audit.log({
        organizationId: user.organizationId,
        userId,
        action: 'AUTH_LOGOUT',
        entityType: 'USER',
        entityId: userId,
        ipAddress: ip,
      });
    }

    if (user && !currentSessionId) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { legacyTokensRevokedAt: new Date() },
      });
      await this.publishSessionRevocation(userId, user.organizationId, logoutRoot || 'legacy');
    }
    await this.invalidateAuthCache(userId);
    return { message: 'Đăng xuất thành công' };
  }

  async logoutAll(userId: string, ip?: string) {
    await this.prisma.$transaction(async (tx) => {
      await this.sessionManager.lock(tx, userId);
      await this.sessionManager.revoke(tx, userId);
      await tx.user.update({ where: { id: userId }, data: { legacyTokensRevokedAt: new Date() } });
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      await this.audit.log({
        organizationId: user.organizationId,
        userId,
        action: 'AUTH_LOGOUT_ALL',
        entityType: 'USER',
        entityId: userId,
        ipAddress: ip,
      });
    }

    if (user) await this.publishSessionRevocation(userId, user.organizationId);
    await this.invalidateAuthCache(userId);
    return { message: 'Đã đăng xuất tất cả thiết bị' };
  }

  async forgotPassword(email: string, ip?: string) {
    const normalized = email.toLowerCase().trim();
    await this.rateLimit.assertWithinLimit(
      `forgot:${normalized}`,
      3,
      60 * 60 * 1000,
      'Quá nhiều yêu cầu đặt lại mật khẩu.',
    );

    const user = await this.prisma.user.findUnique({ where: { email: normalized } });
    if (user) {
      const raw = randomBytes(32).toString('hex');
      const ttlSec = 3600;
      await this.prisma.authToken.create({
        data: {
          userId: user.id,
          type: AuthTokenType.PASSWORD_RESET,
          tokenHash: hashToken(raw),
          expiresAt: new Date(Date.now() + ttlSec * 1000),
        },
      });
      await this.mail.sendActionLink('reset-password', normalized, raw);
      await this.audit.log({
        organizationId: user.organizationId,
        userId: user.id,
        action: 'AUTH_FORGOT_PASSWORD',
        entityType: 'USER',
        entityId: user.id,
        ipAddress: ip,
      });
    }

    return {
      message: 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.',
    };
  }

  async resetPassword(token: string, newPassword: string, ip?: string) {
    const row = await this.prisma.authToken.findFirst({
      where: {
        tokenHash: hashToken(token),
        type: AuthTokenType.PASSWORD_RESET,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
    if (!row) throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn');

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await this.prisma.$transaction(async (tx) => {
      await this.sessionManager.lock(tx, row.userId);
      const consumed = await tx.authToken.updateMany({
        where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (consumed.count !== 1) throw new BadRequestException('Token đã sử dụng hoặc hết hạn');
      await tx.user.update({
        where: { id: row.userId },
        data: { passwordHash, legacyTokensRevokedAt: new Date() },
      });
      await this.sessionManager.revoke(tx, row.userId);
      await tx.authLoginChallenge.updateMany({
        where: { userId: row.userId, usedAt: null },
        data: { usedAt: new Date() },
      });
    });
    await this.publishSessionRevocation(row.userId, row.user.organizationId);
    await this.invalidateAuthCache(row.userId);

    await this.audit.log({
      organizationId: row.user.organizationId,
      userId: row.userId,
      action: 'AUTH_RESET_PASSWORD',
      entityType: 'USER',
      entityId: row.userId,
      ipAddress: ip,
    });

    return { message: 'Đặt lại mật khẩu thành công' };
  }

  async verifyEmail(token: string, ip?: string) {
    const row = await this.prisma.authToken.findFirst({
      where: {
        tokenHash: hashToken(token),
        type: AuthTokenType.EMAIL_VERIFY,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
    if (!row) throw new BadRequestException('Token xác minh không hợp lệ');

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: row.userId },
        data: { emailVerifiedAt: new Date() },
      }),
      this.prisma.authToken.update({
        where: { id: row.id },
        data: { usedAt: new Date() },
      }),
    ]);

    await this.audit.log({
      organizationId: row.user.organizationId,
      userId: row.userId,
      action: 'AUTH_VERIFY_EMAIL',
      entityType: 'USER',
      entityId: row.userId,
      ipAddress: ip,
    });

    return { message: 'Xác minh email thành công' };
  }

  async resendVerification(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    if (user.emailVerifiedAt) {
      return { message: 'Email đã được xác minh' };
    }

    await this.rateLimit.assertWithinLimit(`verify-resend:${userId}`, 3, 3600_000);

    const raw = randomBytes(32).toString('hex');
    await this.prisma.authToken.create({
      data: {
        userId: user.id,
        type: AuthTokenType.EMAIL_VERIFY,
        tokenHash: hashToken(raw),
        expiresAt: new Date(Date.now() + 86400 * 1000),
      },
    });
    await this.mail.sendActionLink('verify-email', user.email, raw);
    return { message: 'Email xác minh đã được gửi lại' };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    ip?: string,
    currentSessionId?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    if (!user.passwordHash) {
      throw new BadRequestException(
        'Tài khoản Google chưa có mật khẩu. Đặt mật khẩu qua «Quên mật khẩu» hoặc liên hệ admin.',
      );
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Mật khẩu hiện tại không đúng');

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const sessions = await this.sessionManager.list(this.prisma, userId);
    await this.prisma.$transaction(async (tx) => {
      await this.sessionManager.lock(tx, userId);
      const updated = await tx.user.updateMany({
        where: { id: userId, passwordHash: user.passwordHash },
        data: { passwordHash, legacyTokensRevokedAt: new Date() },
      });
      if (updated.count !== 1)
        throw new ConflictException('Mật khẩu đã thay đổi, vui lòng thử lại');
      await this.sessionManager.revoke(tx, userId, undefined, currentSessionId);
      await tx.authLoginChallenge.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: new Date() },
      });
    });
    if (currentSessionId) {
      for (const session of sessions)
        if (session.id !== currentSessionId)
          await this.publishSessionRevocation(userId, user.organizationId, session.id);
    } else await this.publishSessionRevocation(userId, user.organizationId);

    await this.audit.log({
      organizationId: user.organizationId,
      userId,
      action: 'AUTH_CHANGE_PASSWORD',
      entityType: 'USER',
      entityId: userId,
      ipAddress: ip,
    });

    await this.invalidateAuthCache(userId);
    return { message: 'Đổi mật khẩu thành công' };
  }

  async validateUser(userId: string): Promise<{
    id: string;
    email: string;
    name: string;
    role: string;
    organizationId: string;
    employeeId: string | null;
    permissions: string[];
    accountScope?: string;
  } | null> {
    if (this.redis) {
      try {
        const cached = await this.redis.get(this.authUserKey(userId));
        if (cached) {
          return JSON.parse(cached) as {
            id: string;
            email: string;
            name: string;
            role: string;
            organizationId: string;
            employeeId: string | null;
            permissions: string[];
          };
        }
      } catch {
        /* miss */
      }
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        deletedAt: true,
        accountScope: true,
        organizationId: true,
        employeeId: true,
        role: {
          select: {
            code: true,
            permissions: { select: { permission: { select: { code: true } } } },
          },
        },
      },
    });
    // Khóa (isActive=false) hoặc soft-delete → JWT/session cũ không còn gọi được API
    if (!user || !user.isActive || user.deletedAt || !user.role) return null;
    const mapped = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.accountScope === 'WORK_ONLY' ? 'WORK_MEMBER' : user.role.code,
      accountScope: user.accountScope,
      organizationId: user.organizationId,
      employeeId: user.employeeId,
      permissions:
        user.accountScope === 'WORK_ONLY'
          ? ['work.project.read', 'work.task.read', 'work.task.write']
          : user.role.permissions.map((rp) => rp.permission.code),
    };
    if (this.redis) {
      try {
        await this.redis.set(this.authUserKey(userId), JSON.stringify(mapped), 'EX', 45);
      } catch {
        /* fail-open */
      }
    }
    return mapped;
  }

  async getCurrentUser(userId: string) {
    if (this.redis) {
      try {
        const cached = await this.redis.get(this.authMeKey(userId));
        if (cached) return JSON.parse(cached);
      } catch {
        /* miss */
      }
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        authProvider: true,
        accountScope: true,
        organizationId: true,
        employeeId: true,
        emailVerifiedAt: true,
        uiLocale: true,
        organization: { select: { id: true, name: true, slug: true } },
        role: {
          select: {
            code: true,
            name: true,
            permissions: { select: { permission: { select: { code: true } } } },
          },
        },
        employee: { select: { id: true, name: true } },
      },
    });
    if (!user || !user.role || !user.organization) throw new UnauthorizedException();
    const mapped = this.mapUserResponse(user);
    if (this.redis) {
      try {
        await this.redis.set(this.authMeKey(userId), JSON.stringify(mapped), 'EX', 20);
      } catch {
        /* fail-open */
      }
    }
    return mapped;
  }

  async updateLocale(userId: string, locale: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { uiLocale: locale },
    });
    await this.invalidateAuthCache(userId);
    return this.getCurrentUser(userId);
  }

  async issueTokens(
    user: {
      id: string;
      email: string;
      organizationId: string;
      role: { code: string };
    },
    meta?: {
      ip?: string;
      userAgent?: string;
      rotationRootId?: string;
      passwordVerifiedHash?: string;
    },
    db:
      Pick<PrismaService, 'authSession' | '$executeRaw' | 'user'> | Prisma.TransactionClient = this
      .prisma,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    if (db === this.prisma) {
      const result = await this.prisma.$transaction(async (tx) => {
        await this.sessionManager.lock(tx, user.id);
        const fresh = await tx.user.findFirst({
          where: { id: user.id, ...AUTH_ACTIVE_IDENTITY_WHERE },
          select: { id: true, passwordHash: true },
        });
        if (!fresh) throw new UnauthorizedException('Tài khoản không còn hoạt động');
        if (meta?.passwordVerifiedHash && fresh.passwordHash !== meta.passwordVerifiedHash)
          throw new UnauthorizedException('Thông tin đăng nhập đã thay đổi');
        const items = await this.sessionManager.list(tx, user.id);
        const limit = await this.sessionManager.limit(tx, user.organizationId, user.id);
        if (!meta?.rotationRootId && limit !== null && items.length >= limit)
          return { blocked: true as const, items, limit };
        return { blocked: false as const, tokens: await this.issueTokens(user, meta, tx) };
      });
      if (result.blocked)
        throw await this.sessionLimitError(user.id, result.items, result.limit, meta);
      if (typeof this.mail.sendLoginAlert === 'function')
        void this.mail.sendLoginAlert(user.email, meta?.userAgent).catch(() => undefined);
      return result.tokens;
    }
    // Serialize issuance with organization locks, including refresh transactions.
    await db.$executeRaw(
      Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${`auth-org:${user.organizationId}`}))`,
    );
    const active = await db.user.findFirst({
      where: {
        id: user.id,
        organizationId: user.organizationId,
        ...AUTH_ACTIVE_IDENTITY_WHERE,
      },
      select: { id: true },
    });
    if (!active) throw new UnauthorizedException('Tài khoản hoặc tổ chức không còn hoạt động');
    if (meta?.rotationRootId) {
      const items = await this.sessionManager.list(db as Prisma.TransactionClient, user.id);
      const limit = await this.sessionManager.limit(
        db as Prisma.TransactionClient,
        user.organizationId,
        user.id,
      );
      if (limit !== null && items.length >= limit)
        throw new ConflictException({
          code: 'SESSION_CAPACITY_RECHECK',
          message: 'Cần chọn phiên đăng nhập để tiếp tục',
        });
    }
    const refreshSecret = this.refreshSecret();
    const refreshExpiresIn = this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');
    const refreshTtlSec = parseDurationSeconds(refreshExpiresIn, 7 * 86400);

    const sessionId = randomUUID();
    const rotationRootId = meta?.rotationRootId ?? sessionId;
    const payload = {
      sid: rotationRootId,
      type: 'access',
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      role: user.role.code,
    };

    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_SECRET'),
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, type: 'refresh', sid: sessionId },
      { secret: refreshSecret, expiresIn: refreshExpiresIn },
    );

    await db.authSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        organizationId: user.organizationId,
        tokenHash: hashToken(refreshToken),
        userAgent: meta?.userAgent?.slice(0, 512),
        ipAddress: meta?.ip,
        expiresAt: new Date(Date.now() + refreshTtlSec * 1000),
        lastUsedAt: new Date(),
        rotationRootId,
      },
    });
    await db.$executeRaw(
      Prisma.sql`UPDATE auth_sessions SET rotation_root_id = ${rotationRootId} WHERE id = ${sessionId}`,
    );

    return { accessToken, refreshToken };
  }

  private refreshSecret(): string {
    const secret =
      this.config.get<string>('JWT_REFRESH_SECRET') ?? this.config.get<string>('JWT_SECRET');
    if (!secret) throw new UnauthorizedException('Refresh token chưa được cấu hình');
    return secret;
  }

  private mapUserResponse(user: {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string | null;
    authProvider?: string | null;
    accountScope?: string;
    organizationId: string;
    employeeId?: string | null;
    emailVerifiedAt?: Date | null;
    uiLocale?: string | null;
    role: {
      code: string;
      name: string;
      permissions?: { permission: { code: string } }[];
    };
    organization: { id: string; name: string; slug: string };
    employee?: { id: string; name: string } | null;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl ?? null,
      authProvider: user.authProvider ?? 'LOCAL',
      accountScope: user.accountScope ?? 'FULL',
      role: user.accountScope === 'WORK_ONLY' ? 'WORK_MEMBER' : user.role.code,
      roleName: user.role.name,
      organizationId: user.organizationId,
      employeeId: user.employeeId ?? user.employee?.id ?? null,
      emailVerified: !!user.emailVerifiedAt,
      uiLocale: user.uiLocale ?? 'vi',
      permissions:
        user.accountScope === 'WORK_ONLY'
          ? ['work.project.read', 'work.task.read', 'work.task.write']
          : (user.role.permissions ?? []).map((rp) => rp.permission.code),
      organization: {
        id: user.organization.id,
        name: user.organization.name,
        slug: user.organization.slug,
      },
      employee: user.employee ?? null,
    };
  }
}
