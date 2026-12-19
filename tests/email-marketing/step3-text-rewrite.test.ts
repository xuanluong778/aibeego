import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  EMAIL_QUICK_ACTIONS,
  buildRewriteTextFallback,
  buildRewriteTextUserPrompt,
  stripEmailHtmlToText,
  validateRewriteTextResponse,
} from '../../packages/shared/src/email-ai-prompts';
import { RewriteEmailTextDto } from '../../apps/api/src/email-marketing/dto/email-marketing.dto';
import { EmailMarketingService } from '../../apps/api/src/email-marketing/email-marketing.service';
import { EmailAiHelperService } from '../../apps/api/src/email-marketing/email-ai-helper.service';

describe('Step 3 — Prompt 3 Quick Rewrite Actions on TEXT Block', () => {
  const sampleHtmlWithVarAndLink =
    '<p>Xin chào {{firstName}}, đội ngũ tại {{company}} đang mất nhiều giờ mỗi tuần để gửi email thủ công và theo dõi phản hồi rời rạc. Hãy <a href="https://aibeego.com/demo">đặt lịch demo</a> ngay để tự động hóa toàn bộ quy trình chăm sóc khách hàng.</p>';

  it('DTO validates all 4 quick actions and rejects invalid action or empty currentText', async () => {
    for (const action of EMAIL_QUICK_ACTIONS) {
      const valid = plainToInstance(RewriteEmailTextDto, {
        currentText: sampleHtmlWithVarAndLink,
        action,
        tone: 'professional',
      });
      const errs = await validate(valid);
      assert.equal(errs.length, 0, `expected valid DTO for action=${action}`);
    }

    const bad = plainToInstance(RewriteEmailTextDto, {
      currentText: '',
      action: 'unknown_action',
    });
    const badErrs = await validate(bad);
    assert.ok(badErrs.length >= 2);
  });

  it('builds Prompt 3 with currentText, action, toneInstruction and all 4 rules', () => {
    const prompt = buildRewriteTextUserPrompt({
      currentText: sampleHtmlWithVarAndLink,
      action: 'more_persuasive',
      tone: 'persuasive',
    });
    assert.ok(prompt.includes('more_persuasive'));
    assert.ok(prompt.includes('Thuyết phục'));
    assert.ok(prompt.includes('{{company}}'));
    assert.ok(prompt.includes('Bảo toàn mọi thẻ <a>'));
  });

  it('preserves {{company}}, {{firstName}} and <a href="..."> across all 4 actions even when LLM drops them', () => {
    for (const action of EMAIL_QUICK_ACTIONS) {
      const validated = validateRewriteTextResponse(
        {
          originalText: sampleHtmlWithVarAndLink,
          updatedText:
            '<p>Đoạn văn đã được AI viết lại hoàn toàn nhưng vô tình quên biến và quên gắn link.</p>',
          changeNote: `Đã xử lý ${action}.`,
        },
        { currentText: sampleHtmlWithVarAndLink, action, tone: 'professional' },
      );
      assert.ok(validated, `validated result expected for ${action}`);
      assert.ok(validated.updatedText.includes('{{company}}'), `${action} must preserve {{company}}`);
      assert.ok(validated.updatedText.includes('{{firstName}}'), `${action} must preserve {{firstName}}`);
      assert.ok(
        validated.updatedText.includes('<a href="https://aibeego.com/demo">đặt lịch demo</a>'),
        `${action} must preserve exact <a> link`,
      );
    }
  });

  it('shorten noticeably reduces text length while keeping {{company}} and <a href="..."> intact', () => {
    const fallback = buildRewriteTextFallback({
      currentText: sampleHtmlWithVarAndLink,
      action: 'shorten',
      tone: 'friendly',
    });
    const origPlain = stripEmailHtmlToText(sampleHtmlWithVarAndLink);
    const shortPlain = stripEmailHtmlToText(fallback.updatedText);

    assert.ok(
      shortPlain.length < origPlain.length * 0.85,
      `expected shortened (${shortPlain.length}) < 85% of original (${origPlain.length})`,
    );
    assert.ok(fallback.updatedText.includes('{{company}}'));
    assert.ok(fallback.updatedText.includes('{{firstName}}'));
    assert.ok(fallback.updatedText.includes('<a href="https://aibeego.com/demo">'));
  });

  it('EmailMarketingService.rewriteEmailText runs all 4 actions through EmailAiHelperService with safe fallback', async () => {
    const fakeOpenAi = {
      isConfigured: () => true,
      chatCompletion: async () =>
        JSON.stringify({
          originalText: sampleHtmlWithVarAndLink,
          updatedText:
            '<p>Chào {{firstName}}, tự động hóa chăm sóc khách hàng cho {{company}} chỉ với 1 chạm: <a href="https://aibeego.com/demo">đặt lịch demo</a>.</p>',
          changeNote: 'Đã chỉnh câu văn gọn và rõ CTA hơn.',
        }),
    } as any;

    const fakeCredit = {
      runPaidFeature: async ({ fn }: { fn: () => Promise<unknown> }) => fn(),
    } as any;
    const aiHelper = new EmailAiHelperService(fakeOpenAi, fakeCredit);
    const service = new EmailMarketingService(
      {} as any,
      {} as any,
      fakeOpenAi,
      aiHelper,
      fakeCredit,
      { get: () => undefined } as any,
    );

    for (const action of EMAIL_QUICK_ACTIONS) {
      const res = await service.rewriteEmailText('org-1', {
        currentText: sampleHtmlWithVarAndLink,
        action,
        tone: 'persuasive',
      });
      assert.equal(res.usedFallback, false);
      assert.ok(res.updatedText.includes('{{company}}'));
      assert.ok(res.updatedText.includes('https://aibeego.com/demo'));
      assert.ok(res.changeNote.length > 0);
    }

    // Fallback test when LLM returns broken output
    const brokenOpenAi = {
      isConfigured: () => true,
      chatCompletion: async () => 'INVALID JSON %%%%',
    } as any;
    const fallbackService = new EmailMarketingService(
      {} as any,
      {} as any,
      brokenOpenAi,
      new EmailAiHelperService(brokenOpenAi, fakeCredit),
      fakeCredit,
      { get: () => undefined } as any,
    );
    const fb = await fallbackService.rewriteEmailText('org-1', {
      currentText: sampleHtmlWithVarAndLink,
      action: 'fix_grammar',
    });
    assert.equal(fb.usedFallback, true);
    assert.ok(fb.updatedText.includes('{{company}}'));
    assert.ok(fb.updatedText.includes('https://aibeego.com/demo'));
  });
});
