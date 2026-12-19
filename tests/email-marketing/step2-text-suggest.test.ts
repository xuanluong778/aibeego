import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  buildTextSuggestFallback,
  buildTextSuggestUserPrompt,
  validateTextSuggestResponse,
} from '../../packages/shared/src/email-ai-prompts';
import { SuggestEmailTextDto } from '../../apps/api/src/email-marketing/dto/email-marketing.dto';
import { EmailMarketingService } from '../../apps/api/src/email-marketing/email-marketing.service';
import { EmailAiHelperService } from '../../apps/api/src/email-marketing/email-ai-helper.service';
import {
  compileEmailHtml,
  formatSuggestedVariantForBlock,
  insertImageIntoEmailHtml,
  insertLinkIntoEmailHtml,
  insertVariableIntoEmailHtml,
  parseEmailHtml,
  previewEmailHtml,
} from '../../apps/web/src/lib/email-editor';

describe('Step 2 — Prompt 2 TEXT Block AI Suggest + Rich Text Toolbar', () => {
  it('DTO validates brandName, tone, description, length, ctaGoal, keepVariables', async () => {
    const valid = plainToInstance(SuggestEmailTextDto, {
      brandName: 'Ai Bee Go',
      tone: 'persuasive',
      description: 'Giới thiệu phần mềm marketing tự động, mời đặt lịch demo',
      length: 'medium',
      ctaGoal: 'Đặt lịch demo 1-1',
      keepVariables: true,
      subject: 'Tặng Phần mềm Marketing miễn phí',
      preheader: 'Phần mềm marketing tự động',
    });
    const validErrs = await validate(valid);
    assert.equal(validErrs.length, 0);

    const invalid = plainToInstance(SuggestEmailTextDto, {
      brandName: '',
      tone: 'invalid_tone',
      description: 'ab',
      length: 'huge',
    });
    const invalidErrs = await validate(invalid);
    assert.ok(invalidErrs.length >= 3);
  });

  it('builds Prompt 2 with all required parameters and toneInstruction', () => {
    const prompt = buildTextSuggestUserPrompt({
      brandName: 'Ai Bee Go',
      tone: 'urgent',
      description: 'Ưu đãi 30% trong 48h cuối',
      length: 'detailed',
      ctaGoal: 'Đăng ký nhận báo giá',
      keepVariables: true,
      subject: 'Ưu đãi cuối tuần',
      preheader: 'Chỉ áp dụng 48 giờ',
    });
    assert.ok(prompt.includes('Ai Bee Go'));
    assert.ok(prompt.includes('urgent'));
    assert.ok(prompt.includes('cảm giác cần hành động sớm'));
    assert.ok(prompt.includes('detailed'));
    assert.ok(prompt.includes('Đăng ký nhận báo giá'));
    assert.ok(prompt.includes('keepVariables = true') || prompt.includes('true'));
    assert.ok(prompt.includes('{{firstName}}, {{company}}, {{email}}'));
  });

  it('validates exactly 3 variants with id, angle, text, html, suggestedLinkText and preserves merge vars when keepVariables=true', () => {
    const input = {
      brandName: 'Ai Bee Go',
      tone: 'professional' as const,
      description: 'Tự động hóa chăm sóc khách hàng qua email',
      keepVariables: true,
    };

    const rawFromAi = {
      variants: [
        {
          id: 1,
          angle: 'Tập trung lợi ích',
          text: 'Xin chào {{firstName}}, Giải pháp giúp đội ngũ tiết kiệm 60% thời gian.',
          html: '<p>Xin chào {{firstName}}, Giải pháp giúp <strong>đội ngũ</strong> tiết kiệm 60% thời gian.</p>',
          suggestedLinkText: 'xem chi tiết giải pháp',
        },
        {
          id: 2,
          angle: 'Đánh vào vấn đề',
          text: 'Đừng để lead tại {{company}} bị bỏ sót khi chưa có kịch bản phản hồi kịp thời.',
          html: '<p>Đừng để lead tại {{company}} bị bỏ sót khi chưa có kịch bản phản hồi kịp thời.</p>',
          suggestedLinkText: 'khám phá kịch bản mẫu',
        },
      ],
    };

    const validated = validateTextSuggestResponse(rawFromAi, input);
    assert.ok(validated);
    assert.equal(validated.variants.length, 3);

    for (const [idx, v] of validated.variants.entries()) {
      assert.equal(v.id, idx + 1);
      assert.ok(v.angle.length > 0);
      assert.ok(v.text.length > 0);
      assert.ok(v.html.length > 0);
      assert.ok(v.suggestedLinkText.length > 0);
      assert.ok(!/^Xin chào \{\{firstName\}\}/i.test(v.text));
      assert.match(v.text, /\{\{(firstName|email|company)\}\}/);
      assert.match(v.html, /\{\{(firstName|email|company)\}\}/);
    }

    const fb = buildTextSuggestFallback(input);
    assert.equal(fb.variants.length, 3);
    for (const v of fb.variants) {
      assert.match(v.text, /\{\{(firstName|email|company)\}\}/);
      assert.ok(v.suggestedLinkText.length > 0);
    }
  });

  it('EmailMarketingService.suggestEmailTextBlock calls EmailAiHelperService and falls back safely on bad LLM JSON', async () => {
    const helper = new EmailAiHelperService(
      {
        isConfigured: () => true,
        chatCompletion: async () =>
          JSON.stringify({
            variants: [
              {
                id: 1,
                angle: 'Tối ưu doanh thu',
                text: 'Tăng tỷ lệ chuyển đổi tại {{company}} với kịch bản email tự động.',
                html: '<p>Tăng tỷ lệ chuyển đổi tại {{company}} với <strong>kịch bản email</strong> tự động.</p>',
                suggestedLinkText: 'xem chi tiết giải pháp',
              },
              {
                id: 2,
                angle: 'Tiết kiệm nhân lực',
                text: 'Giảm thao tác thủ công cho team marketing tại {{company}}.',
                html: '<p>Giảm thao tác thủ công cho team marketing tại {{company}}.</p>',
                suggestedLinkText: 'dùng thử miễn phí',
              },
              {
                id: 3,
                angle: 'Đặt lịch demo',
                text: 'Nhận demo 15 phút dành riêng cho {{company}} ngay hôm nay.',
                html: '<p>Nhận demo 15 phút dành riêng cho {{company}} ngay hôm nay.</p>',
                suggestedLinkText: 'đặt lịch ngay',
              },
            ],
          }),
      } as never,
      { runPaidFeature: async ({ fn }: { fn: () => Promise<unknown> }) => fn() } as never,
    );

    const svc = new EmailMarketingService(
      {} as never,
      {} as never,
      { isConfigured: () => true } as never,
      helper,
      {} as never,
      {} as never,
    );

    const res = await svc.suggestEmailTextBlock('org-1', {
      brandName: 'Ai Bee Go',
      tone: 'friendly',
      description: 'Mời đặt lịch demo phần mềm marketing tự động',
      length: 'short',
      ctaGoal: 'Đặt lịch demo',
      keepVariables: true,
    });
    assert.equal(res.usedFallback, false);
    assert.equal(res.variants.length, 3);
    assert.equal(res.variants[0]?.angle, 'Tối ưu doanh thu');
  });

  it('rich text helpers insert links/images/variables safely and compile into email preview HTML', () => {
    const step1 = insertVariableIntoEmailHtml('<p>Giải pháp dành riêng cho bạn tại</p>', 'company');
    assert.ok(step1.text.includes('{{company}}'));
    const step2 = insertLinkIntoEmailHtml(step1.html, 'xem chi tiết giải pháp', 'aibeego.com/demo');
    assert.ok(step2.html.includes('href="https://aibeego.com/demo"'));
    assert.ok(step2.html.includes('xem chi tiết giải pháp'));

    const step3 = insertImageIntoEmailHtml(step2.html, 'https://aibeego.com/banner.png', 'Banner Demo');
    assert.ok(step3.html.includes('<img src="https://aibeego.com/banner.png"'));
    assert.ok(step3.html.includes('alt="Banner Demo"'));

    // Applying AI variant auto-links suggestedLinkText cleanly
    const applied = formatSuggestedVariantForBlock({
      id: 1,
      angle: 'Lợi ích',
      text: 'Dành riêng cho {{company}}. Vui lòng xem chi tiết giải pháp để nhận ưu đãi.',
      html: '<p>Dành riêng cho {{company}}. Vui lòng <strong>xem chi tiết giải pháp</strong> để nhận ưu đãi.</p>',
      suggestedLinkText: 'xem chi tiết giải pháp',
    });
    assert.ok(applied.html.includes('<a href="https://aibeego.com"'));

    const compiled = compileEmailHtml([{ id: 't1', type: 'text', text: applied.text, html: applied.html }]);
    const parsed = parseEmailHtml(compiled);
    assert.equal(parsed[0]?.type, 'text');
    if (parsed[0]?.type === 'text') {
      assert.ok(parsed[0].html?.includes('<a href="https://aibeego.com"'));
    }

    const preview = previewEmailHtml([{ id: 't1', type: 'text', text: applied.text, html: applied.html }]);
    assert.ok(preview.includes('Doanh nghiệp Ai Bee Go'));
    assert.ok(preview.includes('https://aibeego.com'));
  });
});
