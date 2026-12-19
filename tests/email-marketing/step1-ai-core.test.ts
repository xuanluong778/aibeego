import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  EMAIL_AI_MERGE_VARIABLES,
  EMAIL_AI_SYSTEM_PROMPT,
  EMAIL_AI_TONES,
  EMAIL_TONE_CONFIG,
  EMAIL_TONE_OPTIONS,
  extractAiJsonString,
  parseAiJsonSafe,
  resolveEmailTone,
} from '../../packages/shared/src/email-ai-prompts';
import { EmailAiHelperService } from '../../apps/api/src/email-marketing/email-ai-helper.service';

describe('Step 1 — Core System Prompt, Tone Mapping & Safe JSON Helper', () => {
  it('defines EMAIL_AI_SYSTEM_PROMPT with all 5 mandatory rules, merge variables and spam guardrails', () => {
    assert.ok(EMAIL_AI_SYSTEM_PROMPT.includes('chuyên gia viết Email Marketing'));
    assert.ok(EMAIL_AI_SYSTEM_PROMPT.includes('miễn phí 100%'));
    assert.ok(EMAIL_AI_SYSTEM_PROMPT.includes('kiếm tiền nhanh'));
    for (const key of EMAIL_AI_MERGE_VARIABLES) {
      assert.ok(EMAIL_AI_SYSTEM_PROMPT.includes(`{{${key}}}`), `missing {{${key}}}`);
    }
    assert.ok(EMAIL_AI_SYSTEM_PROMPT.includes('Chỉ trả về đúng JSON hợp lệ'));
  });

  it('maps all 5 tones cleanly and falls back to professional on unknown value', () => {
    assert.deepEqual(
      [...EMAIL_AI_TONES],
      ['professional', 'friendly', 'persuasive', 'urgent', 'luxury'],
    );
    assert.equal(EMAIL_TONE_OPTIONS.length, 5);

    const expectedLabels: Record<string, string> = {
      professional: 'Chuyên nghiệp',
      friendly: 'Thân thiện & gần gũi',
      persuasive: 'Thuyết phục (Bán hàng)',
      urgent: 'Khẩn cấp (Khuyến mãi)',
      luxury: 'Sang trọng / Cao cấp',
    };

    for (const tone of EMAIL_AI_TONES) {
      const entry = EMAIL_TONE_CONFIG[tone];
      assert.equal(entry.value, tone);
      assert.equal(entry.label, expectedLabels[tone]);
      assert.ok(entry.toneInstruction.length > 15);
      assert.equal(resolveEmailTone(tone).value, tone);
    }

    assert.equal(resolveEmailTone('unknown_tone').value, 'professional');
    assert.equal(resolveEmailTone(undefined).value, 'professional');
  });

  it('extracts and validates JSON cleanly including markdown code fences', () => {
    const fenced =
      'Đây là kết quả:\n```json\n{"subject":"Chào {{firstName}}","score":90}\n```\nChúc thành công.';
    assert.equal(extractAiJsonString(fenced), '{"subject":"Chào {{firstName}}","score":90}');

    const okResult = parseAiJsonSafe<{ subject: string; score: number }>(fenced, {
      validate: (v) => {
        if (!v || typeof v !== 'object') return null;
        const r = v as Record<string, unknown>;
        if (typeof r.subject !== 'string' || typeof r.score !== 'number') return null;
        return { subject: r.subject, score: r.score };
      },
      fallback: { subject: 'fallback', score: 0 },
    });

    assert.equal(okResult.ok, true);
    assert.equal(okResult.usedFallback, false);
    assert.deepEqual(okResult.data, { subject: 'Chào {{firstName}}', score: 90 });
  });

  it('returns fallback safely without throwing when LLM returns malformed string or schema mismatch', () => {
    const fallback = { subject: 'Mẫu dự phòng', items: [] as string[] };

    const broken = parseAiJsonSafe('Xin lỗi tôi không thể trả lời JSON lúc này {broken:', {
      fallback,
    });
    assert.equal(broken.ok, false);
    assert.equal(broken.usedFallback, true);
    assert.deepEqual(broken.data, fallback);

    const empty = parseAiJsonSafe('   ', { fallback });
    assert.equal(empty.ok, false);
    assert.equal(empty.usedFallback, true);
    assert.deepEqual(empty.data, fallback);

    const badSchema = parseAiJsonSafe('{"subject":123}', {
      validate: (v) => {
        const r = v as Record<string, unknown>;
        return typeof r?.subject === 'string' && Array.isArray(r?.items)
          ? { subject: r.subject, items: r.items as string[] }
          : null;
      },
      fallback,
    });
    assert.equal(badSchema.ok, false);
    assert.equal(badSchema.usedFallback, true);
    assert.deepEqual(badSchema.data, fallback);
  });

  it('EmailAiHelperService passes EMAIL_AI_SYSTEM_PROMPT as system message and prevents crash on bad LLM output', async () => {
    const calls: unknown[] = [];
    const mockOpenAi = {
      isConfigured: () => true,
      chatCompletion: async (params: { messages: Array<{ role: string; content: string }> }) => {
        calls.push(params);
        if (params.messages[1]?.content === 'BROKEN') {
          return 'not-json-response';
        }
        return '```json\n{"greeting":"Xin chào {{firstName}}"}\n```';
      },
    };
    const mockCredit = {
      runPaidFeature: async ({ fn }: { fn: () => Promise<unknown> }) => fn(),
    };

    const helper = new EmailAiHelperService(mockOpenAi as never, mockCredit as never);

    const resOk = await helper.callJson<{ greeting: string }>({
      organizationId: 'org-1',
      userPrompt: 'Tạo lời chào',
      fallback: { greeting: 'fallback' },
    });
    assert.equal(resOk.ok, true);
    assert.deepEqual(resOk.data, { greeting: 'Xin chào {{firstName}}' });
    const firstCall = calls[0] as {
      messages: Array<{ role: string; content: string }>;
      responseFormat: string;
    };
    assert.equal(firstCall.messages[0]?.role, 'system');
    assert.equal(firstCall.messages[0]?.content, EMAIL_AI_SYSTEM_PROMPT);
    assert.equal(firstCall.responseFormat, 'json_object');

    const resErr = await helper.callJson<{ greeting: string }>({
      organizationId: 'org-1',
      userPrompt: 'BROKEN',
      fallback: { greeting: 'An toàn' },
    });
    assert.equal(resErr.ok, false);
    assert.equal(resErr.usedFallback, true);
    assert.deepEqual(resErr.data, { greeting: 'An toàn' });

    const unconfiguredHelper = new EmailAiHelperService(
      { isConfigured: () => false } as never,
      mockCredit as never,
    );
    await assert.rejects(
      () =>
        unconfiguredHelper.callJson({
          organizationId: 'org-1',
          userPrompt: 'test',
          fallback: {},
        }),
      (err: unknown) => {
        const e = err as { name?: string; message?: string };
        return (
          e?.name === 'ServiceUnavailableException' &&
          typeof e.message === 'string' &&
          e.message.includes('Chưa cấu hình AI')
        );
      },
    );
  });
});
