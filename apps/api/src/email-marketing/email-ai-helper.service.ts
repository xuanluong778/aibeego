import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import {
  CREDIT_FEATURE_CODES,
  EMAIL_AI_SYSTEM_PROMPT,
  parseAiJsonSafe,
  type ParseAiJsonResult,
} from '@marketingspa/shared';
import { randomUUID } from 'node:crypto';
import { OpenAiService } from '../openai/openai.service';
import { CreditService } from '../credit/credit.service';

export interface CallEmailAiJsonParams<T> {
  organizationId: string;
  userPrompt: string;
  reason?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  validate?: (value: unknown) => T | null;
  fallback: T;
}

@Injectable()
export class EmailAiHelperService {
  constructor(
    private readonly openAi: OpenAiService,
    private readonly credit: CreditService,
  ) {}

  isConfigured(): boolean {
    return this.openAi.isConfigured();
  }

  async callJson<T>(params: CallEmailAiJsonParams<T>): Promise<ParseAiJsonResult<T>> {
    if (!this.openAi.isConfigured()) {
      throw new ServiceUnavailableException('Chưa cấu hình AI. Liên hệ quản trị viên.');
    }

    return this.credit.runPaidFeature({
      organizationId: params.organizationId,
      featureCode: CREDIT_FEATURE_CODES.EMAIL_AI_SUBJECT,
      referenceId: `email.ai:${params.organizationId}:${randomUUID()}`,
      reason: params.reason ?? 'email AI generate',
      fn: async () => {
        const raw = await this.openAi.chatCompletion({
          messages: [
            { role: 'system', content: EMAIL_AI_SYSTEM_PROMPT },
            { role: 'user', content: params.userPrompt },
          ],
          responseFormat: 'json_object',
          temperature: params.temperature ?? 0.55,
          maxTokens: params.maxTokens ?? 1100,
          timeoutMs: params.timeoutMs ?? 45_000,
        });

        return parseAiJsonSafe<T>(raw, {
          validate: params.validate,
          fallback: params.fallback,
        });
      },
    });
  }
}
