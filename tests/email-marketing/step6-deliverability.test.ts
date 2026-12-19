import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  analyzeEmailDeliverability,
  buildDeliverabilityCheckUserPrompt,
  validateDeliverabilityResponse,
} from '../../packages/shared/src/email-ai-prompts';
import { CheckEmailDeliverabilityDto } from '../../apps/api/src/email-marketing/dto/email-marketing.dto';
import { EmailMarketingService } from '../../apps/api/src/email-marketing/email-marketing.service';
import { EmailAiHelperService } from '../../apps/api/src/email-marketing/email-ai-helper.service';

describe('Step 6 — Prompt 6 Pre-send Deliverability Checklist', () => {
  it('DTO accepts subject, preheader, blocks and hasUnsubscribe', async () => {
    const dto = plainToInstance(CheckEmailDeliverabilityDto, {
      subject: 'Gợi ý tối ưu cho {{company}}',
      preheader: 'Mở email để xem hướng dẫn chi tiết.',
      blocks: [{ type: 'heading', text: 'Xin chào {{firstName}},' }],
      hasUnsubscribe: true,
    });
    assert.equal((await validate(dto)).length, 0);
  });

  it('clean email achieves score >= 75 and passed: true on all checks', () => {
    const res = analyzeEmailDeliverability({
      subject: 'Gợi ý triển khai Marketing Auto cho {{company}}',
      preheader: 'Xem nhanh quy trình 15 phút giúp tiết kiệm thời gian vận hành.',
      blocks: [
        { type: 'heading', text: 'Xin chào {{firstName}},' },
        {
          type: 'image',
          src: 'https://aibeego.com/banner.png',
          alt: 'Giao diện báo cáo Marketing Auto',
        },
        {
          type: 'text',
          text: 'Cảm ơn {{firstName}} tại {{company}} đã quan tâm.',
          html: '<p>Cảm ơn {{firstName}} tại {{company}} đã quan tâm. Xem <a href="https://aibeego.com/demo">chi tiết tại đây</a>.</p>',
        },
        { type: 'button', label: 'Đặt lịch ngay', url: 'https://aibeego.com/demo' },
        {
          type: 'footer',
          text: '{{company}}\nNếu không muốn nhận email nữa, hãy hủy đăng ký.',
        },
      ],
      hasUnsubscribe: true,
    });

    assert.ok(res.score >= 75, `expected score >= 75, got ${res.score}`);
    assert.equal(res.status, 'good');
    for (const chk of res.checks) {
      assert.equal(chk.passed, true, `expected passed=true for ${chk.key}, got: ${chk.message}`);
    }
  });

  it('detects spam words, missing hasUnsubscribe, missing altText, broken link, and malformed {{firstName syntax', () => {
    const res = analyzeEmailDeliverability({
      subject: 'MIỄN PHÍ 100% CLICK NGAY!!! Cho {{firstName',
      preheader: '',
      blocks: [
        { type: 'image', src: 'https://aibeego.com/pic.png', alt: '' },
        { type: 'text', text: 'Nhanh tay kiếm tiền nhanh không giới hạn!' },
        { type: 'button', label: 'Bấm ngay', url: 'https://' },
      ],
      hasUnsubscribe: false,
    });

    const byKey = new Map(res.checks.map((c) => [c.key, c]));
    assert.equal(byKey.get('spam_words')?.passed, false);
    assert.ok(byKey.get('spam_words')?.message.length);

    assert.equal(byKey.get('unsubscribe_link')?.passed, false);
    assert.equal(byKey.get('alt_text')?.passed, false);
    assert.equal(byKey.get('variable_syntax')?.passed, false);
    assert.equal(byKey.get('valid_links')?.passed, false);
    assert.ok(res.score < 50);
    assert.equal(res.status, 'critical');
    assert.ok(res.suggestions.length >= 4);
  });

  it('builds Prompt 6 and prevents LLM response from overriding deterministic broken checks', () => {
    const brokenInput = {
      subject: 'MIỄN PHÍ 100% CLICK NGAY!!! {{firstName',
      preheader: 'Mở ngay',
      blocks: [{ type: 'image', alt: '' }],
      hasUnsubscribe: false,
    };
    const prompt = buildDeliverabilityCheckUserPrompt(brokenInput);
    assert.ok(prompt.includes('Có link Hủy đăng ký trong Footer: false'));
    assert.ok(prompt.includes('{{firstName'));

    // Even if LLM hallucinated score=95 and passed=true, validator keeps critical failures failed
    const merged = validateDeliverabilityResponse(
      {
        score: 95,
        status: 'good',
        checks: [
          { key: 'spam_words', passed: true, message: 'OK' },
          { key: 'variable_syntax', passed: true, message: 'OK' },
        ],
        suggestions: ['Kiểm tra lại tiêu đề.'],
      },
      brokenInput,
    );
    assert.ok(merged);
    assert.ok(merged.score < 75);
    assert.notEqual(merged.status, 'good');
    const byKey = new Map(merged.checks.map((c) => [c.key, c]));
    assert.equal(byKey.get('spam_words')?.passed, false);
    assert.equal(byKey.get('variable_syntax')?.passed, false);
    assert.equal(byKey.get('unsubscribe_link')?.passed, false);
    assert.equal(byKey.get('alt_text')?.passed, false);
  });

  it('EmailMarketingService.checkEmailDeliverability integrates EmailAiHelperService with safe fallback', async () => {
    const fakeCredit = {
      runPaidFeature: async ({ fn }: { fn: () => Promise<unknown> }) => fn(),
    } as any;
    const okOpenAi = {
      isConfigured: () => true,
      chatCompletion: async () =>
        JSON.stringify({
          score: 92,
          status: 'good',
          checks: [
            { key: 'spam_words', passed: true, message: 'Không có từ ngữ spam.' },
            { key: 'subject_length', passed: true, message: 'Độ dài tối ưu.' },
          ],
          suggestions: ['Có thể thử thêm A/B test Subject có {{company}}.'],
        }),
    } as any;

    const svc = new EmailMarketingService(
      {} as any,
      {} as any,
      okOpenAi,
      new EmailAiHelperService(okOpenAi, fakeCredit),
      fakeCredit,
      { get: () => undefined } as any,
    );
    const res = await svc.checkEmailDeliverability('org-1', {
      subject: 'Giải pháp cho {{company}}',
      preheader: 'Xem hướng dẫn chi tiết.',
      blocks: [
        { type: 'text', text: 'Xin chào {{firstName}}.' },
        { type: 'button', label: 'Xem chi tiết', url: 'https://aibeego.com/demo' },
        { type: 'footer', text: 'Hủy đăng ký tại đây.' },
      ],
    });
    assert.equal(res.usedFallback, false);
    assert.ok(res.score >= 75);

    const brokenOpenAi = { isConfigured: () => true, chatCompletion: async () => 'invalid' } as any;
    const fbSvc = new EmailMarketingService(
      {} as any,
      {} as any,
      brokenOpenAi,
      new EmailAiHelperService(brokenOpenAi, fakeCredit),
      fakeCredit,
      { get: () => undefined } as any,
    );
    const fbRes = await fbSvc.checkEmailDeliverability('org-1', {
      subject: 'Gửi từ {{firstName',
      blocks: [],
      hasUnsubscribe: false,
    });
    assert.equal(fbRes.usedFallback, true);
    assert.equal(fbRes.checks.find((c) => c.key === 'variable_syntax')?.passed, false);
    assert.equal(fbRes.checks.find((c) => c.key === 'unsubscribe_link')?.passed, false);
  });
});
