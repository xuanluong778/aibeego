import { BadRequestException } from '@nestjs/common';
import {
  formatMetaGraphErrorTechnical,
  type MetaGraphErrorShape,
} from './auto-post-publish-errors';
import type { MetaGraphHttpError } from './meta-graph-http';
import { humanizeAutoPostFacebookError } from './auto-post-user-facing-errors';

export type AutoPostOAuthStartErrorCode =
  | 'OAUTH_DISABLED'
  | 'OAUTH_CANARY_BLOCKED'
  | 'OAUTH_CONFIG_MISSING'
  | 'OAUTH_CONFIG_INVALID'
  | 'OAUTH_APP_SECRET_MISMATCH';

export function throwAutoPostOAuthStartError(
  code: AutoPostOAuthStartErrorCode,
  technical: string,
  options?: { advanced?: boolean; log?: (msg: string) => void },
): never {
  options?.log?.(`Auto Post OAuth start blocked [${code}]: ${technical}`);
  const friendly = humanizeAutoPostFacebookError(technical) ?? technical;
  throw new BadRequestException({
    statusCode: 400,
    error: code,
    message: options?.advanced ? technical : friendly,
    technicalMessage: technical,
  });
}

export function extractMetaGraphError(err: unknown): MetaGraphErrorShape | null {
  const httpErr = err as MetaGraphHttpError;
  if (httpErr?.metaError) return httpErr.metaError;
  if (err instanceof Error && err.message) {
    return { message: err.message };
  }
  return null;
}

export function formatOAuthCallbackFailure(err: unknown): {
  userMessage: string;
  technicalMessage: string;
  meta?: MetaGraphErrorShape;
} {
  const meta = extractMetaGraphError(err);
  const technical = meta
    ? formatMetaGraphErrorTechnical(meta)
    : err instanceof Error
      ? err.message
      : 'oauth_failed';
  const userMessage =
    humanizeAutoPostFacebookError(technical) ??
    'Đã xảy ra lỗi khi kết nối Facebook. Vui lòng thử lại hoặc liên hệ hỗ trợ.';
  return { userMessage, technicalMessage: technical, meta: meta ?? undefined };
}
