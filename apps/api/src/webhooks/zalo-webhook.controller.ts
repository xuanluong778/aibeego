import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { MessagingWebhookIngressService } from '../messaging/messaging-webhook-ingress.service';

type RequestWithRawBody = Request & { rawBody?: Buffer };

/**
 * Public Zalo OA webhook — production callback URL:
 *   POST https://aibeego.com/api/v1/webhooks/zalo
 *
 * Fail-closed ingress: require rawBody, verify signature, and persist durable
 * receipt + queue job BEFORE returning HTTP 200.
 * Alias of messaging path kept for backward compatibility.
 */
@Controller('webhooks')
export class ZaloWebhookController {
  constructor(private readonly ingress: MessagingWebhookIngressService) {}

  @Post('zalo')
  @HttpCode(200)
  async receiveZalo(
    @Req() req: RequestWithRawBody,
    @Body() body: Record<string, unknown>,
    @Headers('x-zevent-signature') signature?: string,
  ) {
    const raw = req.rawBody;
    if (!raw?.length) throw new UnauthorizedException('Missing webhook raw body');
    // Fail-closed sync trước khi trả 200 — không ack khi chưa lưu durable queue
    await this.ingress.assertZaloSignature(raw, body, signature);
    await this.ingress.ingestZalo(raw, body, signature);
    return { ok: true };
  }
}
