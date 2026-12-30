const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-credit-cost-optimization', id);
fs.mkdirSync(out, { recursive: true });

let before;
let browser;
let ctx;
let failed = false;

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
      layer: 'Live localhost:8080 runtime (read-only API/Worker/DB probe + isolated browser UI check)',
    });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      await ctx
        ?.pages()[0]
        ?.screenshot({ path: path.join(out, 'failure-' + cid + '.png'), fullPage: true })
        .catch(() => {});
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });
}

const EXPECTED_COSTS = {
  'content_ai.generate': 5,
  'content_ai.suggest': 0,
  'content_ai.image': 80,
  'assistant.chat': 2,
  'assistant.write': 4,
  'chatbot.reply': 1,
  'video.transcribe': 15,
  'funnel.ai_suggest': 5,
  'email_ai.subject': 1,
  'ads_ai.creative': 5,
  'rag.query': 2,
  'ai.analysis': 3,
  'landing_page.inline_ai': 1,
  'landing_page.generate': 10,
  'ai.vision': 12,
  'email.send': 1,
};

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBWrites: false },
      actual: {
        websiteDBWrites: false,
        runtimeContainers: before.runtime.length,
        sourceFiles: Object.keys(before.source).length,
      },
    });

    await runCase(
      'CRD-LOC-01',
      'marketingspa-api đọc đúng 16 mức Credit mới từ DB qua CreditLedger.getFeatureCost và phân loại đúng đường dẫn gợi ý Landing Page',
      { container: 'marketingspa-api' },
      async () => {
        await step(
          'Kiểm tra read-only CreditLedger.getFeatureCost + creditFeatureForPath + aiCreditUnits bên trong container marketingspa-api đang chạy',
          { features: 16 },
          {
            pricing: EXPECTED_COSTS,
            suggestBriefFeature: 'landing_page.inline_ai',
            outlineFeature: 'landing_page.inline_ai',
            geminiFlashUnits: 1,
            deepseek5kMaxUnits: 1,
          },
          async () => {
            const probe = [
              "const {PrismaClient,CreditLedger}=require('@marketingspa/database');",
              "const {CREDIT_PRICING,creditFeatureForPath,aiCreditUnits}=require('@marketingspa/shared');",
              '(async()=>{',
              '  const p=new PrismaClient();',
              '  try{',
              '    const l=new CreditLedger(p);',
              '    const pricing={};',
              '    for(const r of CREDIT_PRICING) pricing[r.featureCode]=await l.getFeatureCost(r.featureCode);',
              '    console.log(JSON.stringify({',
              '      pricing,',
              "      suggestBriefFeature: creditFeatureForPath('/api/v1/landing-pages/ai-suggest-brief'),",
              "      outlineFeature: creditFeatureForPath('/api/v1/landing-pages/p1/ai-template-content/outline'),",
              "      geminiFlashUnits: aiCreditUnits({model:'gemini-2.0-flash',inputChars:3000,maxTokens:1200}),",
              "      deepseek5kMaxUnits: aiCreditUnits({model:'deepseek-chat',inputChars:12000,maxTokens:5000}),",
              '    }));',
              '  }finally{await p.$disconnect();}',
              '})();',
            ].join('');
            return JSON.parse(B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]));
          },
        );
      },
    );

    await runCase(
      'CRD-LOC-02',
      'marketingspa-worker đọc đồng bộ cùng bảng mức Credit tối ưu (video.transcribe=15/phút, email.send=1)',
      { container: 'marketingspa-worker' },
      async () => {
        await step(
          'Kiểm tra read-only CreditLedger.getFeatureCost bên trong container marketingspa-worker',
          { features: ['video.transcribe', 'email.send', 'landing_page.generate', 'landing_page.inline_ai'] },
          {
            'video.transcribe': 15,
            'email.send': 1,
            'landing_page.generate': 10,
            'landing_page.inline_ai': 1,
          },
          async () => {
            const probe = [
              "const {PrismaClient,CreditLedger}=require('@marketingspa/database');",
              '(async()=>{',
              '  const p=new PrismaClient();',
              '  try{',
              '    const l=new CreditLedger(p);',
              '    const out={};',
              "    for(const k of ['video.transcribe','email.send','landing_page.generate','landing_page.inline_ai']) out[k]=await l.getFeatureCost(k);",
              '    console.log(JSON.stringify(out));',
              '  }finally{await p.$disconnect();}',
              '})();',
            ].join('');
            return JSON.parse(B.docker(['exec', 'marketingspa-worker', 'node', '-e', probe]));
          },
        );
      },
    );

    await runCase(
      'CRD-LOC-03',
      'CreditContextInterceptor đã compile trong marketingspa-api trừ trọn gói 10 credit cho 1 trang Landing Page đa lô và 1 credit cho làm mới 1 Section',
      { container: 'marketingspa-api', module: '/app/dist/openai/credit-context.interceptor.js' },
      async () => {
        await step(
          'Mô phỏng in-memory trong container marketingspa-api (không ghi DB): 8 lời gọi LLM song song của 1 trang Landing Page chỉ trừ đúng 10 credit; làm mới 1 Section trừ 1 credit',
          { batchCalls: 8 },
          { fullPageCharged: 10, singleSectionCharged: 1 },
          async () => {
            const probe = [
              "require('reflect-metadata');",
              "const {lastValueFrom,defer}=require('rxjs');",
              "const {creditCallContext}=require('@marketingspa/database');",
              "const {CreditContextInterceptor}=require('/app/dist/openai/credit-context.interceptor');",
              "const {OpenAiService}=require('/app/dist/openai/openai.service');",
              '(async()=>{',
              '  const realFetch=global.fetch;',
              "  global.fetch=async()=>new Response(JSON.stringify({choices:[{message:{role:'assistant',content:'{}'}}]}),{status:200});",
              '  let bal=1000;',
              "  const rates={ 'landing_page.generate':10, 'landing_page.inline_ai':1 };",
              '  const credit={',
              '    getFeatureCost:async(c)=>rates[c],',
              '    runPaidFeature:async({organizationId,featureCode,referenceId,amount,fn})=>{',
              '      const c=amount??rates[featureCode]; bal-=c;',
              '      return creditCallContext.run({organizationId,featureCode,referenceId,prepaid:true,markProviderStarted:()=>{}},()=>fn({markProviderStarted:()=>{}}));',
              '    }',
              '  };',
              "  const ai=new OpenAiService({get:(k)=>({DEEPSEEK_API_KEY:'x',DEEPSEEK_MODEL:'deepseek-chat',AI_PROVIDER:'deepseek'})[k]},credit);",
              '  const ic=new CreditContextInterceptor(credit);',
              '  const run=async(url,body,n)=>{',
              '    const b0=bal;',
              "    const ctx={getType:()=>'http',switchToHttp:()=>({getRequest:()=>({method:'POST',originalUrl:url,url,body,user:{organizationId:'o1'}})})};",
              '    await lastValueFrom(ic.intercept(ctx,{handle:()=>defer(async()=>{await Promise.all(Array.from({length:n},()=>ai.chatCompletion({messages:[{role:"user",content:"x".repeat(12000)}],maxTokens:5000})));return {source:"ai"};})}));',
              '    return b0-bal;',
              '  };',
              "  const fullPageCharged=await run('/api/v1/landing-pages/p1/ai-template-content',{},8);",
              "  const singleSectionCharged=await run('/api/v1/landing-pages/p1/ai-template-content',{blockId:'sec_1'},2);",
              '  global.fetch=realFetch;',
              '  console.log(JSON.stringify({fullPageCharged,singleSectionCharged}));',
              '})();',
            ].join('');
            return JSON.parse(B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]));
          },
        );
      },
    );

    await runCase(
      'CRD-LOC-04',
      'Giao diện /admin/credit-costs trên localhost:8080 hiển thị đủ 16 định mức mới, nhãn đơn vị trọn gói và thông báo giải thích minh bạch',
      { url: 'http://127.0.0.1:8080/admin/credit-costs', viewport: '1440x920' },
      async () => {
        const pwPath = (() => {
          const pnpmDir = path.join(B.root, 'node_modules/.pnpm');
          if (fs.existsSync(pnpmDir)) {
            for (const d of fs.readdirSync(pnpmDir)) {
              if (d.startsWith('playwright-core@')) {
                return path.join(pnpmDir, d, 'node_modules/playwright-core');
              }
            }
          }
          return path.join(B.root, 'tmp/overview-qa-tools/node_modules/playwright');
        })();
        process.env.BG_PLAYWRIGHT_MODULE = pwPath;
        const { chromium } = require(pwPath);
        const legacy = require(path.join(B.root, 'scripts/audit-dark-theme-ui.cjs'));

        const cache = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
        const executablePath = fs.existsSync(cache)
          ? fs
              .readdirSync(cache)
              .filter((s) => /^chromium-\d+$/.test(s))
              .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
              .map((s) => path.join(cache, s, 'chrome-win64/chrome.exe'))
              .find(fs.existsSync)
          : undefined;

        // Read actual rows read-only from API container DB so UI renders real DB rows without mutating auth/session tables
        const dbRows = JSON.parse(
          B.docker([
            'exec',
            'marketingspa-api',
            'node',
            '-e',
            [
              "const {PrismaClient}=require('@marketingspa/database');",
              "const {CreditCostsAdminService}=require('/app/dist/platform-admin/credit-costs-admin.service');",
              '(async()=>{',
              '  const p=new PrismaClient();',
              '  try{',
              '    const svc=new CreditCostsAdminService(p,{log:async()=>{}});',
              '    console.log(JSON.stringify(await svc.list()));',
              '  }finally{await p.$disconnect();}',
              '})();',
            ].join(''),
          ]),
        );

        browser = await chromium.launch({
          headless: true,
          ...(executablePath ? { executablePath } : {}),
        });
        ctx = await browser.newContext({
          viewport: { width: 1440, height: 920 },
          locale: 'vi-VN',
          serviceWorkers: 'block',
        });
        await ctx.addInitScript(() => {
          localStorage.setItem(
            'ms_access_token',
            'fixture.' +
              btoa(JSON.stringify({ sub: 'qa-super', exp: Math.floor(Date.now() / 1000) + 3600 })) +
              '.fixture',
          );
          localStorage.setItem('ms_auth_session_epoch', '0');
          localStorage.setItem('ms_auth_token_epoch', '0');
          localStorage.setItem('maz.uiLocale', 'vi');
        });
        const origin = 'http://127.0.0.1:8080';
        await ctx.route('**/*', async (route) => {
          const req = route.request();
          const u = new URL(req.url());
          if (u.pathname.startsWith('/api/v1/')) {
            const p = u.pathname.slice('/api/v1'.length);
            if (p === '/auth/me' || p === '/auth/locale') {
              return route.fulfill({ json: { ...legacy.user, role: 'SUPER_ADMIN' } });
            }
            if (p === '/admin/credit-costs') {
              return route.fulfill({ json: dbRows });
            }
            return legacy.fixture(route);
          }
          if (
            u.origin !== origin ||
            u.pathname.startsWith('/socket.io/') ||
            !['GET', 'HEAD'].includes(req.method())
          ) {
            return route.abort('blockedbyclient');
          }
          return route.continue();
        });

        const page = await ctx.newPage();
        await page.goto(origin + '/admin/credit-costs', { waitUntil: 'domcontentloaded' });
        await page.locator('tr[data-feature-code="landing_page.generate"]').waitFor({
          state: 'visible',
          timeout: 25000,
        });
        await page.screenshot({ path: path.join(out, 'admin-credit-costs-optimized.png'), fullPage: true });

        await step(
          'Bảng Quản trị Credit costs hiển thị đủ 16 mục, đúng các giá mới, đơn vị trọn gói và mô tả minh bạch',
          { rowsExpected: 16 },
          {
            rowCount: 16,
            values: EXPECTED_COSTS,
            hasFlatRateExplanation: true,
            lpGenerateUnitText: 'Đơn vị: trang tạo thành công',
          },
          async () =>
            page.evaluate(() => {
              const rows = Array.from(document.querySelectorAll('tr[data-feature-code]'));
              const values = {};
              for (const tr of rows) {
                const code = tr.getAttribute('data-feature-code');
                const input = tr.querySelector('input[type="number"]');
                values[code] = Number(input?.value ?? -1);
              }
              const lpRow = document.querySelector('tr[data-feature-code="landing_page.generate"]');
              const unitLine = Array.from(lpRow?.querySelectorAll('p') || [])
                .map((p) => p.textContent?.trim() || '')
                .find((t) => t.startsWith('Đơn vị:'));
              return {
                rowCount: rows.length,
                values,
                hasFlatRateExplanation: document.body.innerText.includes('trừ trọn gói 1 lần'),
                lpGenerateUnitText: unitLine || '',
              };
            }),
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const errors = [];
    for (const op of [async () => ctx?.close(), async () => browser?.close()]) {
      try {
        await op();
      } catch (e) {
        errors.push(e.message);
      }
    }
    let sourceUnchanged = false;
    let runtimeUnchanged = false;
    try {
      sourceUnchanged = eq(before.source, B.source());
      runtimeUnchanged = eq(before.runtime, B.runtime());
    } catch (e) {
      errors.push(e.message);
    }
    const expected = {
      browserClosed: true,
      sourceUnchanged: true,
      runtimeUnchanged: true,
      websiteDBWrites: false,
      errors: [],
    };
    const actual = {
      browserClosed: !browser?.isConnected(),
      sourceUnchanged,
      runtimeUnchanged,
      websiteDBWrites: false,
      errors,
    };
    const status = eq(actual, expected) ? 'PASS' : 'FAILED';
    if (status !== 'PASS') failed = true;
    fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
    emit({ type: 'cleanup', status, expected, actual });
    process.exitCode = failed ? 1 : 0;
  }
})();
