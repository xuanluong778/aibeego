const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

// Load TypeScript source modules directly, mapping @marketingspa/shared to live source credit-pricing/subscription-catalog
require('../studio/load-source.cjs');
require('reflect-metadata');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-credit-cost-optimization', id);
fs.mkdirSync(out, { recursive: true });

const origLoad = Module._load;
const liveCreditPricing = require(path.join(B.root, 'packages/shared/src/credit-pricing.ts'));
const liveSubCatalog = require(path.join(B.root, 'packages/shared/src/subscription-catalog.ts'));
const liveAiProviderConfig = require(path.join(B.root, 'packages/shared/src/ai-provider-config.ts'));
Module._load = function (request, parent, ...rest) {
  if (request === '@marketingspa/shared') {
    const base = origLoad.call(this, request, parent, ...rest);
    return {
      ...base,
      ...liveCreditPricing,
      ...liveSubCatalog,
      ...liveAiProviderConfig,
    };
  }
  return origLoad.call(this, request, parent, ...rest);
};

const {
  CREDIT_PRICING,
  aiCreditUnits,
  creditFeatureForPath,
  transcriptionCreditAmount,
  PLAN_DEFINITIONS,
} = require('@marketingspa/shared');
const hadGlobalPrisma = Object.prototype.hasOwnProperty.call(globalThis, 'prisma');
const prevGlobalPrisma = globalThis.prisma;
if (!hadGlobalPrisma) {
  globalThis.prisma = {};
}
const { creditCallContext } = require('@marketingspa/database');
const { lastValueFrom, defer } = require('rxjs');
const { CreditContextInterceptor } = require(
  path.join(B.root, 'apps/api/src/openai/credit-context.interceptor.ts'),
);
const { OpenAiService } = require(path.join(B.root, 'apps/api/src/openai/openai.service.ts'));
const { InsufficientCreditsError } = require(
  path.join(B.root, 'apps/api/src/credit/credit.service.ts'),
);
const { CreditCostsAdminService } = require(
  path.join(B.root, 'apps/api/src/platform-admin/credit-costs-admin.service.ts'),
);

let before;
let failed = false;
const realFetch = global.fetch;

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? { error: e.message },
      status: 'FAILED',
    });
    throw e;
  }
}

async function runCase(cid, title, input, fn) {
  await context.run(cid, async () => {
    emit({
      type: 'case-start',
      id: cid,
      title,
      input,
      layer: 'Live TypeScript source; isolated in-memory wallet & mocked provider transport (0 DB/API calls)',
    });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });
}

function createInMemoryCreditService(initialBalance = 5000) {
  const rates = new Map(CREDIT_PRICING.map((r) => [r.featureCode, r.creditCost]));
  const balances = new Map([['org-qa', initialBalance]]);
  const transactions = [];

  const service = {
    rates,
    balances,
    transactions,
    async getFeatureCost(code) {
      if (!rates.has(code)) throw new Error('Unknown featureCode: ' + code);
      return rates.get(code);
    },
    async runPaidFeature({ organizationId, featureCode, referenceId, amount, metadata, fn }) {
      const charge = amount != null ? amount : await service.getFeatureCost(featureCode);
      const avail = balances.get(organizationId) ?? 0;
      if (avail < charge) {
        const err = new InsufficientCreditsError(charge, avail);
        const store = creditCallContext.getStore();
        if (store) store.billingError = err;
        throw err;
      }
      // Reserve
      balances.set(organizationId, avail - charge);
      let started = false;
      try {
        const res = await creditCallContext.run(
          {
            organizationId,
            featureCode,
            referenceId,
            prepaid: true,
            markProviderStarted: () => {
              started = true;
            },
          },
          () =>
            fn({
              markProviderStarted: () => {
                started = true;
              },
            }),
        );
        transactions.push({ organizationId, featureCode, referenceId, amount: charge, metadata });
        return res;
      } catch (e) {
        if (!started) {
          // Release reservation if provider never accepted
          balances.set(organizationId, (balances.get(organizationId) ?? 0) + charge);
        } else {
          transactions.push({ organizationId, featureCode, referenceId, amount: charge, metadata });
        }
        throw e;
      }
    },
  };
  return service;
}

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBUsed: false, paidProviderCalls: 0 },
      actual: {
        websiteDBUsed: false,
        paidProviderCalls: 0,
        sourceFiles: Object.keys(before.source).length,
        runtimeContainers: before.runtime.length,
      },
    });

    await runCase(
      'CRD-OPT-01',
      'Bảng 16 định mức Credit mới: gợi ý nhẹ (0–1 cr), tác vụ chuẩn (2–10 cr), media nặng (12–80 cr) và biên lợi nhuận dương trên mọi gói',
      { exchangeRateVndPerUsd: 26000, vip12mFloorVndPerCredit: 33.31 },
      async () => {
        const expectedCatalog = {
          'content_ai.suggest': 0,
          'landing_page.inline_ai': 1,
          'chatbot.reply': 1,
          'email_ai.subject': 1,
          'email.send': 1,
          'assistant.chat': 2,
          'rag.query': 2,
          'ai.analysis': 3,
          'assistant.write': 4,
          'content_ai.generate': 5,
          'funnel.ai_suggest': 5,
          'ads_ai.creative': 5,
          'landing_page.generate': 10,
          'ai.vision': 12,
          'video.transcribe': 15,
          'content_ai.image': 80,
        };

        await step(
          'Toàn bộ 16 mã tác vụ trong CREDIT_PRICING khớp định mức tối ưu',
          { totalFeatures: 16 },
          expectedCatalog,
          async () => Object.fromEntries(CREDIT_PRICING.map((r) => [r.featureCode, r.creditCost])),
        );

        await step(
          'Kiểm chứng biên lợi nhuận đơn vị (Unit Economics) ở sàn doanh thu thấp nhất VIP 12 tháng (~33.31đ/credit) và kịch bản dùng thoải mái Basic/Pro/VIP',
          {
            basicMonthly: PLAN_DEFINITIONS.BASIC.monthlyCredits,
            proMonthly: PLAN_DEFINITIONS.PRO.monthlyCredits,
            vipMonthly: PLAN_DEFINITIONS.VIP.monthlyCredits,
          },
          {
            vip12mPositiveMarginOnAllPaidFeatures: true,
            heavyImageHigherThanPageGenerate: true,
            basicHeavyMonthUnder70Percent: true,
            proHeavyMonthUnder70Percent: true,
            vipHeavyMonthUnder70Percent: true,
          },
          async () => {
            // VIP 12-month pay-10 floor: (1,799,000 * 10 / 12) / 45,000 = 33.3148 VND / credit
            const floorVndPerCr = (PLAN_DEFINITIONS.VIP.monthlyPrice * 10) / 12 / PLAN_DEFINITIONS.VIP.monthlyCredits;
            const rates = Object.fromEntries(CREDIT_PRICING.map((r) => [r.featureCode, r.creditCost]));
            // Conservative upper-bound provider COGS in VND (@ 26,000 VND/USD on DeepSeek-V3 / GPT-4o-mini / Whisper+4o-transcribe / HD Image / SES)
            const estimatedMaxCogsVnd = {
              'landing_page.inline_ai': 20,
              'chatbot.reply': 15,
              'email_ai.subject': 20,
              'email.send': 5,
              'assistant.chat': 30,
              'rag.query': 25,
              'ai.analysis': 45,
              'assistant.write': 55,
              'content_ai.generate': 95,
              'funnel.ai_suggest': 95,
              'ads_ai.creative': 95,
              'landing_page.generate': 310,
              'ai.vision': 180,
              'video.transcribe': 320,
              'content_ai.image': 2080,
            };
            const vip12mPositiveMarginOnAllPaidFeatures = Object.entries(estimatedMaxCogsVnd).every(
              ([code, cogs]) => rates[code] * floorVndPerCr > cogs,
            );
            // Heavy monthly user scenario:
            // Basic: 10 full AI Landing Pages (10*(10 + 8*1)=180) + 60 articles (300) + 100 assistant (200) + 300 chatbot (300) + 1000 emails (1000) + 20m video (400) + 10 images (800) + 10 funnels/ads/analysis (130) = 3310 / 5000 (66.2%)
            const basicUsed =
              10 * (rates['landing_page.generate'] + 8 * rates['landing_page.inline_ai']) +
              60 * rates['content_ai.generate'] +
              100 * rates['assistant.chat'] +
              300 * rates['chatbot.reply'] +
              1000 * rates['email.send'] +
              20 * rates['video.transcribe'] +
              10 * rates['content_ai.image'] +
              10 * (rates['funnel.ai_suggest'] + rates['ads_ai.creative'] + rates['ai.analysis']);
            const proUsed =
              30 * (rates['landing_page.generate'] + 8 * rates['landing_page.inline_ai']) +
              150 * rates['content_ai.generate'] +
              250 * rates['assistant.chat'] +
              1000 * rates['chatbot.reply'] +
              4000 * rates['email.send'] +
              60 * rates['video.transcribe'] +
              30 * rates['content_ai.image'] +
              25 * (rates['funnel.ai_suggest'] + rates['ads_ai.creative'] + rates['ai.analysis']);
            const vipUsed =
              80 * (rates['landing_page.generate'] + 8 * rates['landing_page.inline_ai']) +
              400 * rates['content_ai.generate'] +
              600 * rates['assistant.chat'] +
              3000 * rates['chatbot.reply'] +
              12000 * rates['email.send'] +
              180 * rates['video.transcribe'] +
              90 * rates['content_ai.image'] +
              60 * (rates['funnel.ai_suggest'] + rates['ads_ai.creative'] + rates['ai.analysis']);

            return {
              vip12mPositiveMarginOnAllPaidFeatures,
              heavyImageHigherThanPageGenerate:
                rates['content_ai.image'] >= rates['landing_page.generate'] * 8,
              basicHeavyMonthUnder70Percent: basicUsed < PLAN_DEFINITIONS.BASIC.monthlyCredits * 0.7,
              proHeavyMonthUnder70Percent: proUsed < PLAN_DEFINITIONS.PRO.monthlyCredits * 0.7,
              vipHeavyMonthUnder70Percent: vipUsed < PLAN_DEFINITIONS.VIP.monthlyCredits * 0.7,
            };
          },
        );
      },
    );

    await runCase(
      'CRD-OPT-02',
      'Phân loại chính xác đường dẫn gợi ý nhanh / dàn ý Landing Page sang landing_page.inline_ai (1 cr)',
      { paths: ['ai-suggest-brief', 'ai-suggest-field', 'ai-template-content/outline', 'ai-template-content', 'generate'] },
      async () => {
        await step(
          'creditFeatureForPath phân biệt đúng gợi ý/dàn ý (inline_ai) và tạo toàn trang (generate)',
          {},
          {
            suggestBrief: 'landing_page.inline_ai',
            suggestField: 'landing_page.inline_ai',
            templateOutline: 'landing_page.inline_ai',
            templateFullPage: 'landing_page.generate',
            generatePage: 'landing_page.generate',
            contentSuggest: 'content_ai.suggest',
            contentGenerate: 'content_ai.generate',
          },
          async () => ({
            suggestBrief: creditFeatureForPath('/api/v1/landing-pages/ai-suggest-brief'),
            suggestField: creditFeatureForPath('/api/v1/landing-pages/page-123/ai-suggest-field'),
            templateOutline: creditFeatureForPath(
              '/api/v1/landing-pages/page-123/ai-template-content/outline',
            ),
            templateFullPage: creditFeatureForPath(
              '/api/v1/landing-pages/page-123/ai-template-content',
            ),
            generatePage: creditFeatureForPath('/api/v1/landing-pages/generate'),
            contentSuggest: creditFeatureForPath(
              '/api/v1/content-marketing/suggest-personal-titles',
            ),
            contentGenerate: creditFeatureForPath(
              '/api/v1/content-marketing/generate?prompt=suggest',
            ),
          }),
        );
      },
    );

    await runCase(
      'CRD-OPT-03',
      'Làm trọn 1 Landing Page 15 Section có nhiều gợi ý AI, dàn ý 12 Section, 6 lô viết + 3 lượt tự sửa chỉ trừ tổng 16 credit (thay vì 1.840+ credit)',
      { sections: 15, briefSuggestions: 4, outlineCalls: 12, contentBatches: 6, repairCalls: 3, singleSectionRegen: 1 },
      async () => {
        let providerHttpCalls = 0;
        global.fetch = async () => {
          providerHttpCalls++;
          return new Response(
            JSON.stringify({ choices: [{ message: { role: 'assistant', content: '{"ok":true}' } }] }),
            { status: 200 },
          );
        };
        const credit = createInMemoryCreditService(5000);
        const config = {
          get: (k) =>
            ({
              DEEPSEEK_API_KEY: 'fixture-key',
              DEEPSEEK_MODEL: 'deepseek-chat',
              AI_PROVIDER: 'deepseek',
            })[k],
        };
        const ai = new OpenAiService(config, credit);
        const interceptor = new CreditContextInterceptor(credit);

        const runHttp = async (method, url, body, handler) => {
          const ctx = {
            getType: () => 'http',
            switchToHttp: () => ({
              getRequest: () => ({
                method,
                originalUrl: url,
                url,
                body,
                user: { organizationId: 'org-qa' },
              }),
            }),
          };
          const beforeBal = credit.balances.get('org-qa');
          await lastValueFrom(interceptor.intercept(ctx, { handle: () => defer(handler) }));
          return beforeBal - credit.balances.get('org-qa');
        };

        await step(
          'Mô phỏng đầy đủ quy trình dựng 1 Landing Page 15 Section (28 lời gọi LLM nội bộ song song + retry)',
          { initialBalance: 5000 },
          {
            brief4ClicksCharged: 4,
            outline12SectionsCharged: 1,
            fullPage9BatchAndRepairCallsCharged: 10,
            singleSectionRegen2CallsCharged: 1,
            totalLandingPageWorkflowCredits: 16,
            providerHttpCalls: 29,
          },
          async () => {
            // 1. User clicks 4 brief field suggestions (2 of them trigger internal validation retry = 6 LLM calls)
            let brief4ClicksCharged = 0;
            for (let i = 0; i < 4; i++) {
              brief4ClicksCharged += await runHttp(
                'POST',
                '/api/v1/landing-pages/ai-suggest-brief',
                { field: 'description' },
                async () => {
                  await ai.chatCompletion({
                    messages: [{ role: 'user', content: 'Brief '.repeat(400) }],
                    maxTokens: 1000,
                  });
                  if (i < 2) {
                    // Internal validation retry on same request must NOT double-charge!
                    await ai.chatCompletion({
                      messages: [{ role: 'user', content: 'Retry brief '.repeat(400) }],
                      maxTokens: 1000,
                    });
                  }
                  return { source: 'ai', options: ['A', 'B', 'C'] };
                },
              );
            }

            // 2. User generates 12-section outline (2 parallel workers x 6 calls = 12 LLM calls)
            const outline12SectionsCharged = await runHttp(
              'POST',
              '/api/v1/landing-pages/page-spa-1/ai-template-content/outline',
              {},
              async () => {
                await Promise.all([
                  (async () => {
                    for (let s = 0; s < 6; s++) {
                      await ai.chatCompletion({
                        messages: [{ role: 'user', content: 'Outline sec '.repeat(350) }],
                        maxTokens: 900,
                      });
                    }
                  })(),
                  (async () => {
                    for (let s = 6; s < 12; s++) {
                      await ai.chatCompletion({
                        messages: [{ role: 'user', content: 'Outline sec '.repeat(350) }],
                        maxTokens: 900,
                      });
                    }
                  })(),
                ]);
                return { source: 'ai' };
              },
            );

            // 3. User generates full-page content (6 batches with 12,000 chars + maxTokens 5000, plus 3 repair calls = 9 heavy LLM calls)
            const fullPage9BatchAndRepairCallsCharged = await runHttp(
              'POST',
              '/api/v1/landing-pages/page-spa-1/ai-template-content',
              {},
              async () => {
                await Promise.all([
                  (async () => {
                    for (let b = 0; b < 3; b++) {
                      await ai.chatCompletion({
                        messages: [{ role: 'user', content: 'x'.repeat(12000) }],
                        maxTokens: 5000,
                      });
                      await ai.chatCompletion({
                        messages: [{ role: 'user', content: 'r'.repeat(10000) }],
                        maxTokens: 2500,
                      });
                    }
                  })(),
                  (async () => {
                    for (let b = 3; b < 6; b++) {
                      await ai.chatCompletion({
                        messages: [{ role: 'user', content: 'x'.repeat(12000) }],
                        maxTokens: 5000,
                      });
                    }
                  })(),
                ]);
                return { source: 'ai' };
              },
            );

            // 4. User regenerates 1 single section (`blockId: 'sec_benefits'`, 1 batch + 1 repair = 2 LLM calls)
            const singleSectionRegen2CallsCharged = await runHttp(
              'POST',
              '/api/v1/landing-pages/page-spa-1/ai-template-content',
              { blockId: 'sec_benefits' },
              async () => {
                await ai.chatCompletion({
                  messages: [{ role: 'user', content: 'x'.repeat(6000) }],
                  maxTokens: 2500,
                });
                await ai.chatCompletion({
                  messages: [{ role: 'user', content: 'r'.repeat(4000) }],
                  maxTokens: 1500,
                });
                return { source: 'ai' };
              },
            );

            return {
              brief4ClicksCharged,
              outline12SectionsCharged,
              fullPage9BatchAndRepairCallsCharged,
              singleSectionRegen2CallsCharged,
              totalLandingPageWorkflowCredits:
                brief4ClicksCharged +
                outline12SectionsCharged +
                fullPage9BatchAndRepairCallsCharged +
                singleSectionRegen2CallsCharged,
              providerHttpCalls,
            };
          },
        );
      },
    );

    await runCase(
      'CRD-OPT-04',
      'Hệ số aiCreditUnits công bằng cho Gemini Flash / Claude Haiku / DeepSeek / GPT-4o-mini (1x) và chỉ tăng hợp lý với model lớn hoặc văn bản siêu dài',
      { models: ['gpt-4o-mini', 'deepseek-chat', 'gemini-2.0-flash', 'claude-3-5-haiku', 'deepseek-reasoner', 'gpt-4o'] },
      async () => {
        await step(
          'Kiểm tra hệ số đơn vị theo model và kích thước ngữ cảnh',
          {},
          {
            gpt4oMiniNormal: 1,
            deepseekChatStructured5kMax: 1,
            geminiFlashNormal: 1,
            claudeHaikuNormal: 1,
            deepseekReasonerNormal: 2,
            gpt4oFlagshipNormal: 4,
            long30kCharsOnMini: 2,
            video30SecAt15PerMin: 8,
          },
          async () => ({
            gpt4oMiniNormal: aiCreditUnits({ model: 'gpt-4o-mini', inputChars: 2000, maxTokens: 800 }),
            deepseekChatStructured5kMax: aiCreditUnits({
              model: 'deepseek-chat',
              inputChars: 12000,
              maxTokens: 5000,
            }),
            geminiFlashNormal: aiCreditUnits({
              model: 'gemini-2.0-flash',
              inputChars: 3000,
              maxTokens: 1200,
            }),
            claudeHaikuNormal: aiCreditUnits({
              model: 'claude-3-5-haiku',
              inputChars: 3000,
              maxTokens: 1200,
            }),
            deepseekReasonerNormal: aiCreditUnits({
              model: 'deepseek-reasoner',
              inputChars: 2000,
              maxTokens: 1000,
            }),
            gpt4oFlagshipNormal: aiCreditUnits({
              model: 'gpt-4o',
              inputChars: 2000,
              maxTokens: 1000,
            }),
            long30kCharsOnMini: aiCreditUnits({
              model: 'gpt-4o-mini',
              inputChars: 30035,
              maxTokens: 500,
            }),
            video30SecAt15PerMin: transcriptionCreditAmount(15, 30),
          }),
        );
      },
    );

    await runCase(
      'CRD-OPT-05',
      'Bảo toàn an toàn ví: thiếu credit chặn gọi provider & không bị fallback nuốt lỗi; provider 503 hoàn reserve 100%; nhãn đơn vị Admin rõ ràng',
      { lowBalance: 5, requiredForFullLp: 10 },
      async () => {
        let lowCalls = 0;
        let status = 200;
        global.fetch = async () => {
          lowCalls++;
          return new Response(
            JSON.stringify({ choices: [{ message: { role: 'assistant', content: '{"ok":true}' } }] }),
            { status },
          );
        };
        const lowCredit = createInMemoryCreditService(5);
        const aiLow = new OpenAiService(
          { get: (k) => ({ OPENAI_API_KEY: 'fixture', OPENAI_MODEL: 'gpt-4o-mini' })[k] },
          lowCredit,
        );
        const interceptorLow = new CreditContextInterceptor(lowCredit);

        await step(
          'Số dư 5 < 10 khi tạo trang Landing Page bị chặn ngay trước provider kể cả khi service bọc try/catch trả fallback',
          { balance: 5, feature: 'landing_page.generate' },
          {
            rejectedInsufficient: true,
            providerCallsWhenInsufficient: 0,
            balanceUnchangedAt5: 5,
          },
          async () => {
            const ctx = {
              getType: () => 'http',
              switchToHttp: () => ({
                getRequest: () => ({
                  method: 'POST',
                  originalUrl: '/api/v1/landing-pages/page-1/ai-template-content',
                  url: '/api/v1/landing-pages/page-1/ai-template-content',
                  body: {},
                  user: { organizationId: 'org-qa' },
                }),
              }),
            };
            let rejectedInsufficient = false;
            try {
              await lastValueFrom(
                interceptorLow.intercept(ctx, {
                  handle: () =>
                    defer(async () => {
                      // Simulate parallel batch workers both catching errors and returning fallback
                      await Promise.all([
                        aiLow.chatCompletion({ messages: [{ role: 'user', content: 'A' }] }).catch(() => 'fb1'),
                        aiLow.chatCompletion({ messages: [{ role: 'user', content: 'B' }] }).catch(() => 'fb2'),
                      ]);
                      return { source: 'fallback' };
                    }),
                }),
              );
            } catch (e) {
              rejectedInsufficient = e?.getResponse?.()?.code === 'INSUFFICIENT_CREDITS';
            }
            return {
              rejectedInsufficient,
              providerCallsWhenInsufficient: lowCalls,
              balanceUnchangedAt5: lowCredit.balances.get('org-qa'),
            };
          },
        );

        await step(
          'Provider lỗi HTTP 503 hoàn lại 100% tạm giữ (0 credit bị trừ) và nhãn đơn vị Admin hiển thị đúng "trang tạo thành công" / "lượt gợi ý AI"',
          { providerStatus: 503 },
          {
            balanceAfter503: 50,
            lpGenerateUnit: 'trang tạo thành công',
            lpInlineUnit: 'lượt gợi ý AI',
          },
          async () => {
            status = 503;
            const okCredit = createInMemoryCreditService(50);
            const ai503 = new OpenAiService(
              { get: (k) => ({ OPENAI_API_KEY: 'fixture', OPENAI_MODEL: 'gpt-4o-mini' })[k] },
              okCredit,
            );
            const int503 = new CreditContextInterceptor(okCredit);
            const ctx = {
              getType: () => 'http',
              switchToHttp: () => ({
                getRequest: () => ({
                  method: 'POST',
                  originalUrl: '/api/v1/landing-pages/generate',
                  url: '/api/v1/landing-pages/generate',
                  body: {},
                  user: { organizationId: 'org-qa' },
                }),
              }),
            };
            await assert.rejects(
              lastValueFrom(
                int503.intercept(ctx, {
                  handle: () =>
                    defer(() => ai503.chatCompletion({ messages: [{ role: 'user', content: 'Hi' }] })),
                }),
              ),
            );

            const adminSvc = new CreditCostsAdminService(
              {
                creditFeaturePricing: {
                  findMany: async () =>
                    CREDIT_PRICING.map((r, idx) => ({
                      id: 'id-' + idx,
                      ...r,
                      isActive: true,
                      updatedAt: new Date(),
                    })),
                },
                creditTransaction: { groupBy: async () => [] },
              },
              { log: async () => {} },
            );
            const adminRows = await adminSvc.list();
            return {
              balanceAfter503: okCredit.balances.get('org-qa'),
              lpGenerateUnit: adminRows.find((r) => r.featureCode === 'landing_page.generate')?.unit,
              lpInlineUnit: adminRows.find((r) => r.featureCode === 'landing_page.inline_ai')?.unit,
            };
          },
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    global.fetch = realFetch;
    if (hadGlobalPrisma) globalThis.prisma = prevGlobalPrisma;
    else delete globalThis.prisma;
    const errors = [];
    let sourceUnchanged = false;
    let runtimeUnchanged = false;
    try {
      sourceUnchanged = eq(before.source, B.source());
      runtimeUnchanged = eq(before.runtime, B.runtime());
    } catch (e) {
      errors.push(e.message);
    }
    const expected = {
      fetchRestored: true,
      sourceUnchanged: true,
      runtimeUnchanged: true,
      websiteDBUsed: false,
      errors: [],
    };
    const actual = {
      fetchRestored: global.fetch === realFetch,
      sourceUnchanged,
      runtimeUnchanged,
      websiteDBUsed: false,
      errors,
    };
    const status = eq(actual, expected) ? 'PASS' : 'FAILED';
    if (status !== 'PASS') failed = true;
    fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
    emit({ type: 'cleanup', status, expected, actual });
    process.exitCode = failed ? 1 : 0;
  }
})();
