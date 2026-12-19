import {
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { BrevoWebhookService } from '../email-marketing/brevo-webhook.service';

type RequestWithRawBody = Request & { rawBody?: Buffer };

/**
 * Public Brevo transactional webhook:
 *   POST https://aibeego.com/api/v1/webhooks/brevo
 *
 * Auth: header `x-maz-brevo-secret` (or `x-brevo-webhook-secret`) = BREVO_WEBHOOK_SECRET.
 * Fail-closed on auth and persistence errors so transient DB outages trigger safe retry.
 * Không log API key / full email.
 */
@Controller('webhooks')
export class BrevoWebhookController {
  private readonly logger = new Logger(BrevoWebhookController.name);

  constructor(private readonly brevoWebhooks: BrevoWebhookService) {}

  @Post('brevo')
  @HttpCode(200)
  async receiveBrevo(
    @Req() req: RequestWithRawBody,
    @Headers('x-maz-brevo-secret') mazSecret?: string,
    @Headers('x-brevo-webhook-secret') brevoSecret?: string,
    @Headers('authorization') authorization?: string,
  ) {
    const secret =
      mazSecret ||
      brevoSecret ||
      (authorization?.toLowerCase().startsWith('bearer ')
        ? authorization.slice(7).trim()
        : undefined);

    if (!this.brevoWebhooks.verifySecret(secret)) {
      this.logger.warn('[brevo-webhook] unauthorized');
      throw new UnauthorizedException('Invalid Brevo webhook secret');
    }

    const body = req.body;
    try {
      return await this.brevoWebhooks.handlePayload(body);
    } catch (err) {
      this.logger.warn(
        `[brevo-webhook] process error: ${err instanceof Error ? err.message : 'error'}`,
      );
      throw new ServiceUnavailableException('Brevo webhook persistence unavailable');
    }
  }
}
