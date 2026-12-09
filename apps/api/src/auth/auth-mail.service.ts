import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import { redactEmailForLog, smtpFailureCode } from './auth-mail.redact';

type AuthMailKind =
  'registration-otp' | 'verify-email' | 'reset-password' | 'work-invitation' | 'login-alert';

@Injectable()
export class AuthMailService {
  private readonly logger = new Logger(AuthMailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {}

  private smtpConfigured(): boolean {
    return Boolean(
      (this.config.get<string>('SMTP_HOST') || '').trim() &&
      (this.config.get<string>('SMTP_USER') || '').trim() &&
      (this.config.get<string>('SMTP_PASS') || '').trim(),
    );
  }

  /** Gmail App Password thường hiện có khoảng trắng — bỏ khoảng trắng khi auth */
  private smtpPass(): string {
    return (this.config.get<string>('SMTP_PASS') || '').replace(/\s+/g, '');
  }

  private getTransporter(): Transporter {
    if (this.transporter) return this.transporter;
    const host = (this.config.get<string>('SMTP_HOST') || '').trim();
    const port = Number(this.config.get<string>('SMTP_PORT') || '587');
    const user = (this.config.get<string>('SMTP_USER') || '').trim();
    const pass = this.smtpPass();
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    return this.transporter;
  }

  private fromAddress(): string {
    const configured = (this.config.get<string>('SMTP_FROM') || '').trim();
    const user = (this.config.get<string>('SMTP_USER') || '').trim();
    // Gmail yêu cầu From trùng (hoặc alias của) tài khoản đăng nhập SMTP
    if (configured && user && configured.toLowerCase().includes(user.toLowerCase())) {
      return configured;
    }
    if (user) return `MarketingSpa <${user}>`;
    return configured || 'thegioimarketingdigi@gmail.com';
  }

  /** Gửi email xác minh / đặt lại mật khẩu. */
  async sendActionLink(
    type: 'verify-email' | 'reset-password',
    email: string,
    token: string,
  ): Promise<void> {
    const appUrl = (this.config.get<string>('APP_URL') ?? 'http://localhost:3000').replace(
      /\/$/,
      '',
    );
    const path =
      type === 'verify-email'
        ? `/verify-email?token=${encodeURIComponent(token)}`
        : `/reset-password?token=${encodeURIComponent(token)}`;
    const link = `${appUrl}${path}`;

    const subject =
      type === 'verify-email' ? 'Xác minh email MarketingSpa' : 'Đặt lại mật khẩu MarketingSpa';
    const text = `Xin chào,\n\nMở liên kết sau (có hiệu lực giới hạn):\n${link}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`;

    await this.dispatch(email, subject, text, { kind: type, html: undefined });
  }

  async sendRegistrationOtp(email: string, otp: string, name: string): Promise<void> {
    const subject = 'Mã OTP đăng ký MarketingSpa';
    const text = [
      `Xin chào ${name},`,
      '',
      `Mã OTP đăng ký của bạn là: ${otp}`,
      'Mã có hiệu lực trong 5 phút và chỉ dùng một lần.',
      '',
      'Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.',
    ].join('\n');
    const html = `
      <p>Xin chào <strong>${escapeHtml(name)}</strong>,</p>
      <p>Mã OTP đăng ký MarketingSpa của bạn:</p>
      <p style="font-size:28px;letter-spacing:8px;font-weight:700">${escapeHtml(otp)}</p>
      <p>Mã có hiệu lực trong <strong>5 phút</strong> và chỉ dùng một lần.</p>
      <p style="color:#666">Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.</p>
    `;

    await this.dispatch(email, subject, text, {
      kind: 'registration-otp',
      html,
      requireSmtp: true,
    });
  }

  async sendWorkInvitation(email: string, invitationId: string): Promise<void> {
    const base = (this.config.get<string>('APP_URL') ?? 'http://localhost:3000').replace(/\/$/, '');
    const link = base + '/register?invite=' + encodeURIComponent(invitationId);
    await this.dispatch(
      email,
      'Lời mời cộng tác Công việc AiBeeGo',
      'Bạn được mời cộng tác. Đăng nhập hoặc đăng ký miễn phí và chấp nhận lời mời: ' + link,
      {
        kind: 'work-invitation',
        requireSmtp: true,
        messageId: '<work-invite-' + invitationId + '@aibeego.local>',
      },
    );
  }
  async sendLoginAlert(email: string, userAgent?: string): Promise<void> {
    const base = (this.config.get<string>('APP_URL') ?? 'http://localhost:3000').replace(/\/$/, '');
    await this.dispatch(
      email,
      'Phiên đăng nhập mới trên AiBeeGo',
      'Tài khoản của bạn vừa có phiên đăng nhập mới lúc ' +
        new Date().toISOString() +
        '. Thiết bị: ' +
        (userAgent?.slice(0, 160) || 'Trình duyệt') +
        '. Kiểm tra và đăng xuất phiên không nhận ra tại ' +
        base +
        '/settings?tab=account',
      { kind: 'login-alert' },
    );
  }
  private async dispatch(
    email: string,
    subject: string,
    text: string,
    opts: { kind: AuthMailKind; html?: string; requireSmtp?: boolean; messageId?: string },
  ): Promise<void> {
    const toLog = redactEmailForLog(email);
    const allowDevFallback =
      (this.config.get<string>('AUTH_OTP_DEV_FALLBACK') || '').trim() === 'true' ||
      (this.config.get<string>('NODE_ENV') || '').trim() === 'development';

    if (!this.smtpConfigured()) {
      if (opts.requireSmtp && (!allowDevFallback || opts.kind === 'work-invitation')) {
        this.logger.error(`[mail:smtp-missing] kind=${opts.kind} to=${toLog} status=503`);
        throw new ServiceUnavailableException(
          'Hệ thống chưa cấu hình gửi email. Vui lòng thử lại sau hoặc liên hệ hỗ trợ.',
        );
      }
      this.logger.warn(
        `[mail:dev-fallback] kind=${opts.kind} to=${toLog} smtp=missing status=skipped`,
      );
      return;
    }

    try {
      await this.getTransporter().sendMail({
        from: this.fromAddress(),
        to: email,
        subject,
        text,
        html: opts?.html,
        ...(opts.messageId ? { messageId: opts.messageId } : {}),
      });
      this.logger.log(`[mail:sent] kind=${opts.kind} to=${toLog} status=ok`);
    } catch (e) {
      const code = smtpFailureCode(e);
      this.logger.error(`[mail:fail] kind=${opts.kind} to=${toLog} status=fail code=${code}`);
      throw new ServiceUnavailableException(
        'Không gửi được email OTP. Vui lòng thử lại sau hoặc kiểm tra cấu hình SMTP.',
      );
    }
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
