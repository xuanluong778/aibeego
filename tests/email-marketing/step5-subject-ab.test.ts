import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  buildSuggestSubjectsFallback,
  buildSuggestSubjectsUserPrompt,
  validateSuggestSubjectsResponse,
} from '../../packages/shared/src/email-ai-prompts';
import { SuggestEmailSubjectDto } from '../../apps/api/src/email-marketing/dto/email-marketing.dto';
import { EmailMarketingService } from '../../apps/api/src/email-marketing/email-marketing.service';
import { EmailAiHelperService } from '../../apps/api/src/email-marketing/email-ai-helper.service';

describe('Step 5 — Prompt 5 A/B Testing Subject & Preheader Suggestions', () => {
  it('DTO validates summary, brandName and tone, rejecting empty summary', async () => {
    const valid = plainToInstance(SuggestEmailSubjectDto, {
      brandName: 'Ai Bee Go',
      tone: 'persuasive',
      summary: 'Giới thiệu hệ thống gửi email tự động kèm lịch demo 15 phút.',
    });
    assert.equal((await validate(valid)).length, 0);

    const bad = plainToInstance(SuggestEmailSubjectDto, {
      brandName: 'Ai Bee Go',
      summary: 'ab',
    });
    assert.ok((await validate(bad)).length > 0);
  });

  it('builds Prompt 5 requesting 4 mobile-optimized Subject + Preheader angles', () => {
    const prompt = buildSuggestSubjectsUserPrompt({
      brandName: 'Ai Bee Go',
      tone: 'friendly',
      summary: 'Hướng dẫn thiết lập chiến dịch tự động trong 15 phút.',
    });
    assert.ok(prompt.includes('4 cặp Subject + Preheader'));
    assert.ok(prompt.includes('{{company}}'));
    assert.ok(prompt.includes('Thân thiện'));
  });

  it('validates exactly 4 options with subject <= 60 chars and non-empty preheader !== subject', () => {
    const res = validateSuggestSubjectsResponse(
      {
        options: [
          {
            angle: 'Lợi ích trực tiếp',
            subject: 'TĂNG TỶ LỆ MỞ EMAIL GẤP ĐÔI CHO DOANH NGHIỆP CỦA BẠN NGAY HÔM NAY NHÉ',
            preheader: 'Xem quy trình 3 bước tự động hóa chăm sóc khách hàng hiệu quả.',
          },
          {
            angle: 'Câu hỏi gợi tò mò',
            subject: 'Vì sao đội ngũ mất hàng giờ gửi email?',
            preheader: 'Vì sao đội ngũ mất hàng giờ gửi email?',
          },
        ],
      },
      { brandName: 'Ai Bee Go', tone: 'professional', summary: 'Email marketing tự động' },
    );

    assert.ok(res);
    assert.equal(res.options.length, 4);
    for (const opt of res.options) {
      assert.ok(opt.subject.length > 0 && opt.subject.length <= 60, `subject too long: ${opt.subject}`);
      assert.ok(opt.preheader.length > 0);
      assert.notEqual(opt.preheader.toLowerCase(), opt.subject.toLowerCase());
    }
    assert.ok(res.options[2]!.subject.includes('{{company}}'));
  });

  it('fallback generates 4 distinct options respecting length and non-empty preheader rules', () => {
    const fb = buildSuggestSubjectsFallback({
      brandName: 'Ai Bee Go',
      tone: 'urgent',
      summary: 'Ưu đãi tháng này cho khách hàng doanh nghiệp.',
    });
    assert.equal(fb.options.length, 4);
    for (const opt of fb.options) {
      assert.ok(opt.subject.length <= 60);
      assert.ok(opt.preheader.length > 0);
      assert.notEqual(opt.preheader, opt.subject);
    }
    assert.ok(fb.options[2]!.subject.includes('{{company}}'));
  });

  it('EmailMarketingService.suggestEmailSubjects returns 4 A/B options and falls back safely', async () => {
    const fakeCredit = {
      runPaidFeature: async ({ fn }: { fn: () => Promise<unknown> }) => fn(),
    } as any;
    const okOpenAi = {
      isConfigured: () => true,
      chatCompletion: async () =>
        JSON.stringify({
          options: [
            { angle: 'Lợi ích trực tiếp', subject: 'Tiết kiệm 5 giờ viết email mỗi tuần', preheader: 'Dùng AI gợi ý nội dung và kiểm tra spam trước khi gửi.' },
            { angle: 'Câu hỏi gợi tò mò', subject: 'Email của bạn có vào thẳng Inbox không?', preheader: 'Kiểm tra danh sách link, alt text và hủy đăng ký ngay.' },
            { angle: 'Cá nhân hóa', subject: 'Gợi ý riêng cho {{company}} tuần này', preheader: 'Mẫu email tối ưu tỷ lệ mở dành cho đội ngũ {{company}}.' },
            { angle: 'Ngắn gọn', subject: 'Demo Ai Bee Go trong 15 phút', preheader: 'Đặt lịch trao đổi nhanh cùng chuyên viên triển khai.' },
          ],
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
    const res = await svc.suggestEmailSubjects('org-1', {
      brandName: 'Ai Bee Go',
      tone: 'persuasive',
      summary: 'Tối ưu email marketing tự động.',
    });
    assert.equal(res.usedFallback, false);
    assert.equal(res.options.length, 4);

    const brokenOpenAi = { isConfigured: () => true, chatCompletion: async () => 'bad json' } as any;
    const fbSvc = new EmailMarketingService(
      {} as any,
      {} as any,
      brokenOpenAi,
      new EmailAiHelperService(brokenOpenAi, fakeCredit),
      fakeCredit,
      { get: () => undefined } as any,
    );
    const fbRes = await fbSvc.suggestEmailSubjects('org-1', { summary: 'Khuyến mãi tuần này' });
    assert.equal(fbRes.usedFallback, true);
    assert.equal(fbRes.options.length, 4);
  });
});
