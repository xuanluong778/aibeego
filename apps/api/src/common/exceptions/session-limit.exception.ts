import { ConflictException } from '@nestjs/common';
/** Issued only after credential verification; this challenge is never an API access token. */
export class SessionLimitException extends ConflictException {
  constructor(
    readonly choice: {
      challengeToken: string;
      limit: number;
      sessions: Array<{
        id: string;
        device: string;
        lastUsedAt: Date | null;
        createdAt: Date;
        expiresAt: Date;
      }>;
    },
  ) {
    super({
      code: 'SESSION_LIMIT_REACHED',
      message: 'Đã đạt giới hạn phiên. Chọn phiên cũ để đăng xuất trước khi tiếp tục.',
      ...choice,
    });
  }
}
