import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  buildFullEmailGenerateFallback,
  buildFullEmailGenerateUserPrompt,
  validateFullEmailGenerateResponse,
} from '../../packages/shared/src/email-ai-prompts';
import { GenerateEmailContentDto } from '../../apps/api/src/email-marketing/dto/email-marketing.dto';
import { EmailMarketingService } from '../../apps/api/src/email-marketing/email-marketing.service';
import { EmailAiHelperService } from '../../apps/api/src/email-marketing/email-ai-helper.service';
import { blocksFromGenerated, previewEmailHtml } from '../../apps/web/src/lib/email-editor';

describe('Step 4 — Prompt 4 Full AI Email Generation', () => {
  it('DTO validates structured Prompt 4 payload and legacy prompt payload', async () => {
    const structured = plainToInstance(GenerateEmailContentDto, {
      brandName: 'Ai Bee Go',
      tone: 'persuasive',
      description: 'Giới thiệu phần mềm marketing tự động, ưu đãi 20% tháng này.',
      targetUrl: 'https://aibeego.com/demo',
    });
    assert.equal((await validate(structured)).length, 0);

    const legacy = plainToInstance(GenerateEmailContentDto, {
      prompt: 'Ưu đãi 20% gói marketing tháng này',
    });
    assert.equal((await validate(legacy)).length, 0);
  });

  it('builds Prompt 4 containing brandName, toneInstruction, description, targetUrl and 4 block specs', () => {
    const prompt = buildFullEmailGenerateUserPrompt({
      brandName: 'Ai Bee Go',
      tone: 'luxury',
      description: 'Thư mời sự kiện ra mắt nền tảng AI mới.',
      targetUrl: 'https://aibeego.com/vip',
    });
    assert.ok(prompt.includes('Ai Bee Go'));
    assert.ok(prompt.includes('Sang trọng / Cao cấp'));
    assert.ok(prompt.includes('https://aibeego.com/vip'));
    assert.ok(prompt.includes('HEADING'));
    assert.ok(prompt.includes('IMAGE'));
    assert.ok(prompt.includes('TEXT'));
    assert.ok(prompt.includes('BUTTON'));
  });

  it('validates subject, preheader and guarantees all 4 block types HEADING, IMAGE, TEXT, BUTTON', () => {
    const validated = validateFullEmailGenerateResponse(
      {
        subject: 'Tối ưu marketing cho {{company}} chỉ trong 15 phút',
        preheader: 'Xem nhanh cách đội ngũ tiết kiệm 60% thời gian vận hành.',
        blocks: [
          { type: 'HEADING', content: 'Xin chào {{firstName}},' },
          {
            type: 'IMAGE',
            imageIdea: 'Ảnh banner minh họa dashboard email tự động trên laptop',
            altText: 'Dashboard Ai Bee Go tự động hóa email marketing',
          },
          {
            type: 'TEXT',
            content: 'Giải pháp phù hợp cho đội ngũ tại {{company}}. Hãy xem chi tiết giải pháp ngay.',
            suggestedLinkText: 'xem chi tiết giải pháp',
          },
          { type: 'BUTTON', label: 'Đặt lịch ngay', url: '{{targetUrl}}' },
        ],
      },
      {
        brandName: 'Ai Bee Go',
        tone: 'professional',
        description: 'Demo sản phẩm',
        targetUrl: 'https://aibeego.com/book',
      },
    );

    assert.ok(validated);
    assert.ok(validated.subject.length > 0 && validated.subject.length <= 60);
    assert.ok(validated.preheader.length > 0);
    assert.deepEqual(
      validated.blocks.map((b) => b.type),
      ['HEADING', 'IMAGE', 'TEXT', 'BUTTON'],
    );
    const img = validated.blocks.find((b) => b.type === 'IMAGE');
    assert.ok(img && img.type === 'IMAGE' && img.imageIdea && img.altText);
    const btn = validated.blocks.find((b) => b.type === 'BUTTON');
    assert.ok(btn && btn.type === 'BUTTON' && btn.url === 'https://aibeego.com/book');
  });

  it('EmailMarketingService.generateEmailContent returns Prompt 4 structure and falls back cleanly', async () => {
    const fakeCredit = {
      runPaidFeature: async ({ fn }: { fn: () => Promise<unknown> }) => fn(),
    } as any;
    const okOpenAi = {
      isConfigured: () => true,
      chatCompletion: async () =>
        JSON.stringify({
          subject: 'Quà tặng công cụ Marketing Auto cho {{company}}',
          preheader: 'Mở email để nhận demo thiết lập chiến dịch trong 15 phút.',
          blocks: [
            { type: 'HEADING', content: 'Xin chào {{firstName}},' },
            { type: 'IMAGE', imageIdea: 'Banner dashboard thống kê email', altText: 'Dashboard AI' },
            {
              type: 'TEXT',
              content: 'Đội ngũ {{company}} có thể xem chi tiết giải pháp tự động ngay hôm nay.',
              suggestedLinkText: 'xem chi tiết giải pháp',
            },
            { type: 'BUTTON', label: 'Đặt lịch ngay', url: 'https://aibeego.com/demo' },
          ],
        }),
    } as any;

    const service = new EmailMarketingService(
      {} as any,
      {} as any,
      okOpenAi,
      new EmailAiHelperService(okOpenAi, fakeCredit),
      fakeCredit,
      { get: () => undefined } as any,
    );

    const res = await service.generateEmailContent('org-1', {
      brandName: 'Ai Bee Go',
      tone: 'persuasive',
      description: 'Giới thiệu hệ thống marketing auto',
      targetUrl: 'https://aibeego.com/demo',
    });
    assert.equal(res.usedFallback, false);
    assert.equal(res.blocks.length, 4);
    assert.ok(res.preheader.length > 0);
    assert.equal(res.ctaUrl, 'https://aibeego.com/demo');

    const brokenOpenAi = {
      isConfigured: () => true,
      chatCompletion: async () => 'NOT_JSON',
    } as any;
    const fbService = new EmailMarketingService(
      {} as any,
      {} as any,
      brokenOpenAi,
      new EmailAiHelperService(brokenOpenAi, fakeCredit),
      fakeCredit,
      { get: () => undefined } as any,
    );
    const fbRes = await fbService.generateEmailContent('org-1', 'Tặng bản dùng thử 14 ngày');
    assert.equal(fbRes.usedFallback, true);
    assert.deepEqual(
      fbRes.blocks.map((b) => b.type),
      ['HEADING', 'IMAGE', 'TEXT', 'BUTTON'],
    );
  });

  it('blocksFromGenerated maps Prompt 4 output into builder blocks and renders preview HTML with image placeholder & merged link', () => {
    const fallback = buildFullEmailGenerateFallback({
      brandName: 'Ai Bee Go',
      tone: 'professional',
      description: 'Giới thiệu phần mềm marketing tự động',
      targetUrl: 'https://aibeego.com/book',
    });
    const editorBlocks = blocksFromGenerated(fallback, 'https://aibeego.com/book');
    assert.ok(editorBlocks.some((b) => b.type === 'heading'));
    assert.ok(editorBlocks.some((b) => b.type === 'image' && b.imageIdea && b.alt));
    assert.ok(editorBlocks.some((b) => b.type === 'text' && b.html?.includes('https://aibeego.com/book')));
    assert.ok(editorBlocks.some((b) => b.type === 'button' && b.url === 'https://aibeego.com/book'));

    const html = previewEmailHtml(editorBlocks, fallback.preheader);
    assert.ok(html.includes('Doanh nghiệp Ai Bee Go'));
    assert.ok(html.includes('data-email-image-placeholder'));
    assert.ok(html.includes('https://aibeego.com/book'));
  });
});
