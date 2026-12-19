import { validateMessengerConnection, validateZaloConnection } from './connection-validation';
import { Injectable, Logger } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { MessagingProviderKind } from '@marketingspa/database';
import type { MessagingProvider, NormalizedWebhookEvent } from './messaging-provider.interface';

function safeEqualUtf8(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, 'utf8');
    const bb = Buffer.from(b, 'utf8');
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/** Meta X-Hub-Signature-256: sha256=<hmac-hex> */
function verifyMetaSha256Signature(rawBody: Buffer, signature: string, secret: string): boolean {
  const expected = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualUtf8(expected, signature.trim());
}

/** Zalo OA webhook: accept sha256=<hmac-hex> or raw hex HMAC of body */
function verifyZaloHmacSignature(rawBody: Buffer, signature: string, secret: string): boolean {
  const hex = createHmac('sha256', secret).update(rawBody).digest('hex');
  const provided = signature.trim();
  if (/^sha256=/i.test(provided)) {
    return safeEqualUtf8(`sha256=${hex}`, `sha256=${provided.slice(provided.indexOf('=') + 1)}`);
  }
  return safeEqualUtf8(hex, provided.toLowerCase());
}

@Injectable()
export class MessagingProviderRegistry {
  private readonly logger = new Logger(MessagingProviderRegistry.name);

  get(kind: MessagingProviderKind): MessagingProvider {
    switch (kind) {
      case MessagingProviderKind.MESSENGER:
        return this.messengerProvider();
      case MessagingProviderKind.ZALO_OA:
      case MessagingProviderKind.ZBS_TEMPLATE:
        return this.zaloLikeProvider(kind);
      default:
        return this.zaloLikeProvider(kind);
    }
  }

  private messengerProvider(): MessagingProvider {
    return {
      validateConnection: validateMessengerConnection,
      verifyWebhookSignature: (rawBody, signature, secret) =>
        verifyMetaSha256Signature(rawBody, signature, secret),
      normalizeWebhook(): NormalizedWebhookEvent[] {
        return [];
      },
      estimateCost() {
        return 0;
      },
    };
  }

  private zaloLikeProvider(kind: MessagingProviderKind): MessagingProvider {
    return {
      validateConnection: (params) =>
        validateZaloConnection(params, kind === MessagingProviderKind.ZBS_TEMPLATE),
      verifyWebhookSignature: (rawBody, signature, secret) =>
        verifyZaloHmacSignature(rawBody, signature, secret),
      normalizeWebhook(): NormalizedWebhookEvent[] {
        return [];
      },
      estimateCost() {
        return 0;
      },
    };
  }
}
