const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const tmpDir = path.join(root, 'tmp/email-ai-ui-test');
const buildDir = path.join(tmpDir, 'build');
const IMAGE = 'aibeego9999-build:20261203-92e05e9';
const stepArg = Number((process.argv.find((a) => a.startsWith('--step=')) || '--step=2').split('=')[1]);

const pw = (() => {
  const candidates = [
    path.join(root, 'tmp/overview-qa-tools/node_modules/playwright'),
    'playwright',
    'playwright-core',
  ];
  const pnpmDir = path.join(root, 'node_modules/.pnpm');
  if (fs.existsSync(pnpmDir)) {
    for (const d of fs.readdirSync(pnpmDir)) {
      if (d.startsWith('playwright-core@')) {
        candidates.push(path.join(pnpmDir, d, 'node_modules/playwright-core'));
      }
    }
  }
  for (const c of candidates) {
    try {
      return require(c);
    } catch {}
  }
  throw new Error('Playwright module not found');
})();

function findChrome() {
  const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  return fs
    .readdirSync(cache)
    .filter((s) => /^chromium-\d+$/.test(s))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    .map((s) => path.join(cache, s, 'chrome-win64/chrome.exe'))
    .find(fs.existsSync);
}

function buildHarnessBundle() {
  fs.rmSync(buildDir, { recursive: true, force: true });
  fs.mkdirSync(buildDir, { recursive: true });

  const scriptPath = path.join(buildDir, 'build-inner.cjs');
  fs.writeFileSync(
    scriptPath,
    `
const fs = require('node:fs');
const { createRequire } = require('node:module');
const web = createRequire('/app/apps/web/package.json');
const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');
const query = createRequire(web.resolve('@tanstack/react-query'));

(async () => {
  fs.writeFileSync('/output/next-nav.ts', 'export function useRouter(){return{push(){},replace(){}};} export function useSearchParams(){return new URLSearchParams();}');
  fs.writeFileSync('/output/next-link.tsx', 'import React from "react"; export default function Link({href,children,...r}:any){return React.createElement("a",{href:href||"#",...r},children);}');
  fs.writeFileSync('/output/i18n.tsx', 'export function useT(){return (k:string)=>k;}');
  fs.writeFileSync('/output/entry.tsx', \`
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EmailEditor } from '/app/apps/web/src/components/email-marketing/email-editor';
import { defaultEmailBlocks, type EmailBlock } from '/app/apps/web/src/lib/email-editor';

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function App() {
  const [subject, setSubject] = useState('Tặng Phần mềm Marketing miễn phí');
  const [previewText, setPreviewText] = useState('Phần mềm marketing tự động');
  const [blocks, setBlocks] = useState<EmailBlock[]>(() => defaultEmailBlocks());
  return (
    <QueryClientProvider client={qc}>
      <div className="min-h-screen bg-background p-6 text-foreground">
        <h1 className="mb-4 text-xl font-bold">Tạo mẫu email</h1>
        <EmailEditor
          subject={subject}
          previewText={previewText}
          blocks={blocks}
          onSubjectChange={setSubject}
          onPreviewTextChange={setPreviewText}
          onBlocksChange={setBlocks}
        />
      </div>
    </QueryClientProvider>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
\`);

  await esbuild.build({
    entryPoints: ['/output/entry.tsx'],
    outfile: '/output/ui.js',
    bundle: true,
    platform: 'browser',
    jsx: 'automatic',
    alias: {
      '@/i18n/i18n-provider': '/output/i18n.tsx',
      '@': '/app/apps/web/src',
      '@marketingspa/shared': '/app/packages/shared/src/index.ts',
      'next/navigation': '/output/next-nav.ts',
      'next/link': '/output/next-link.tsx',
    },
    nodePaths: ['/app/apps/web/node_modules', '/app/node_modules'],
    define: { 'process.env': '{}', 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_API_URL': '""' },
    plugins: [{
      name: 'single-react-and-stubs',
      setup(b) {
        b.onResolve({ filter: /^(react|react-dom)(\\/.*)?$|^@tanstack\\/(react-query|query-core)(\\/.*)?$/ }, (a) => ({
          path: a.path.startsWith('@tanstack/query-core') ? query.resolve(a.path) : web.resolve(a.path),
        }));
        b.onResolve({ filter: /^(crypto|node:.*)$/ }, (a) => ({ path: a.path, namespace: 'node-stub' }));
        b.onLoad({ filter: /.*/, namespace: 'node-stub' }, () => ({
          contents: 'export default {}; export const createHash = () => ({}); export const createHmac = () => ({}); export const timingSafeEqual = () => false; export const createVerify = () => ({}); export const createSign = () => ({}); export const generateKeyPairSync = () => ({});',
          loader: 'js',
        }));
      },
    }],
    logLevel: 'error',
  });

  const postcss = web('postcss');
  const tailwind = web('tailwindcss');
  const ts = require('/app/node_modules/typescript');
  const cfgMod = { exports: {} };
  new Function('require', 'module', 'exports', ts.transpileModule(
    fs.readFileSync('/app/apps/web/tailwind.config.ts', 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } },
  ).outputText)(web, cfgMod, cfgMod.exports);
  const config = cfgMod.exports.default;
  config.content = ['/app/apps/web/src/components/email-marketing/*.tsx', '/app/apps/web/src/components/ui/*.tsx', '/output/entry.tsx'];
  const globals = fs.readFileSync('/app/apps/web/src/app/globals.css', 'utf8').replace(/^@import[^\\n]*\\n/gm, '');
  const css = await postcss([tailwind(config)]).process('@tailwind base;\\n@tailwind components;\\n@tailwind utilities;\\n' + globals, { from: undefined });
  fs.writeFileSync('/output/ui.css', css.css);
})();
`,
  );

  const cmd = [
    'cp -rf /workspace/packages/shared/src/* /app/packages/shared/src/',
    '&& cp -rf /workspace/packages/shared/dist/* /app/packages/shared/dist/',
    '&& cp -rf /workspace/apps/web/src/components/email-marketing/* /app/apps/web/src/components/email-marketing/',
    '&& cp -f /workspace/apps/web/src/lib/email-editor.ts /app/apps/web/src/lib/email-editor.ts',
    '&& cp -f /workspace/apps/web/src/hooks/use-email-marketing.ts /app/apps/web/src/hooks/use-email-marketing.ts',
    '&& cp -f /workspace/apps/web/src/types/email-marketing.ts /app/apps/web/src/types/email-marketing.ts',
    '&& node /output/build-inner.cjs',
  ].join(' ');

  const res = spawnSync(
    'docker',
    ['run', '--rm', '-v', `${root}:/workspace`, '-v', `${buildDir}:/output`, IMAGE, 'sh', '-c', cmd],
    { encoding: 'utf8', windowsHide: true, timeout: 180000 },
  );
  if (res.status !== 0) {
    throw new Error(`UI build failed: ${res.stdout}\n${res.stderr}`);
  }
}

async function run() {
  buildHarnessBundle();
  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/ui.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      return res.end(fs.readFileSync(path.join(buildDir, 'ui.js')));
    }
    if (u === '/ui.css') {
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      return res.end(fs.readFileSync(path.join(buildDir, 'ui.css')));
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<!doctype html><html><head><meta charset="utf-8"/><link rel="stylesheet" href="/ui.css"/></head><body><div id="root"></div><script src="/ui.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  const errors = [];
  const apiCalls = [];

  try {
    browser = await pw.chromium.launch({ headless: true, executablePath: findChrome() });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN' });
    const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payloadB64 = Buffer.from(JSON.stringify({ sub: 'u-1', exp: Math.floor(Date.now() / 1000) + 86400 })).toString('base64url');
    const fakeJwt = `${headerB64}.${payloadB64}.sig`;

    await ctx.addInitScript((tok) => {
      if (window.top === window) {
        localStorage.setItem('ms_access_token', tok);
      }
    }, fakeJwt);
    await ctx.route('**/*', async (route) => {
      const req = route.request();
      const u = new URL(req.url());
      if (u.pathname.startsWith('/api/v1/')) {
        const apiPath = u.pathname.slice(7);
        const body = ['POST', 'PATCH', 'PUT'].includes(req.method()) ? req.postDataJSON() : null;
        apiCalls.push({ method: req.method(), apiPath, body });

        if (apiPath === '/auth/refresh') {
          return route.fulfill({ json: { accessToken: fakeJwt } });
        }

        if (apiPath === '/email-marketing/ai/deliverability-check') {
          return route.fulfill({
            json: {
              score: 90,
              status: 'good',
              checks: [
                { key: 'valid_links', label: 'Link hợp lệ', passed: true, severity: 'ok', message: 'Link hợp lệ' },
                { key: 'alt_text', label: 'Alt text', passed: true, severity: 'ok', message: 'Đầy đủ Alt text' },
                { key: 'unsubscribe_link', label: 'Hủy đăng ký', passed: true, severity: 'ok', message: 'Có Hủy đăng ký' },
                { key: 'spam_words', label: 'Từ khóa Spam', passed: true, severity: 'ok', message: 'An toàn' },
                { key: 'subject_length', label: 'Tiêu đề mobile', passed: true, severity: 'ok', message: 'Hợp lệ' },
                { key: 'variable_syntax', label: 'Cú pháp biến', passed: true, severity: 'ok', message: 'Hợp lệ' },
              ],
              suggestions: ['Nên giữ CTA chính nổi bật ở nửa trên email.'],
              usedFallback: false,
            },
          });
        }

        if (apiPath === '/email-marketing/ai/suggest-subject') {
          return route.fulfill({
            json: {
              usedFallback: false,
              options: [
                {
                  angle: 'Lợi ích trực tiếp',
                  subject: 'Tăng 2x tỷ lệ mở email cùng Ai Bee Go',
                  preheader: 'Khám phá quy trình gửi email tự động gọn nhẹ cho đội ngũ.',
                },
                {
                  angle: 'Câu hỏi gợi tò mò',
                  subject: 'Email chiến dịch tuần này đã tối ưu chưa?',
                  preheader: 'Kiểm tra nhanh tiêu đề và CTA trước khi bấm gửi hàng loạt.',
                },
                {
                  angle: 'Cá nhân hóa bằng {{company}}',
                  subject: 'Gợi ý riêng cho {{company}} trong tháng này',
                  preheader: 'Lịch demo 15 phút dành riêng cho mục tiêu của {{company}}.',
                },
                {
                  angle: 'Ngắn gọn súc tích',
                  subject: 'Ai Bee Go: Demo Marketing Auto',
                  preheader: 'Mở email để xem hướng dẫn triển khai chi tiết ngay hôm nay.',
                },
              ],
            },
          });
        }

        if (apiPath === '/email-marketing/generate') {
          const target = body?.targetUrl || 'https://aibeego.com/demo';
          return route.fulfill({
            json: {
              subject: 'Tặng Phần mềm Marketing miễn phí cho {{company}}',
              preheader: 'Phần mềm marketing tự động — đặt lịch demo chỉ trong 15 phút',
              previewText: 'Phần mềm marketing tự động — đặt lịch demo chỉ trong 15 phút',
              heading: 'Xin chào {{firstName}},',
              body: 'Khám phá bộ công cụ email tự động cho {{company}}.',
              ctaLabel: 'Đặt lịch ngay',
              ctaUrl: target,
              blocks: [
                { type: 'HEADING', content: 'Xin chào {{firstName}},' },
                {
                  type: 'IMAGE',
                  imageIdea: 'Minh họa dashboard Marketing Auto tông xanh đậm và cam',
                  altText: 'Giao diện Marketing Auto Ai Bee Go',
                },
                {
                  type: 'TEXT',
                  content:
                    'Cảm ơn bạn tại {{company}} đã quan tâm. Vui lòng xem chi tiết giải pháp để kích hoạt ưu đãi.',
                  suggestedLinkText: 'xem chi tiết giải pháp',
                },
                { type: 'BUTTON', label: 'Đặt lịch ngay', url: target },
              ],
              usedFallback: false,
            },
          });
        }

        if (apiPath === '/email-marketing/ai/rewrite-text') {
          return route.fulfill({
            json: {
              originalText: body?.currentText || '',
              updatedText:
                body?.action === 'shorten'
                  ? '<p>Ưu đãi tự động hóa cho {{company}} — <a href="https://aibeego.com/trial">Đăng ký dùng thử</a>.</p>'
                  : '<p>Giải pháp mượt mà hơn dành cho {{company}} ({{firstName}}): <a href="https://aibeego.com/trial">Đăng ký dùng thử</a>.</p>',
              changeNote:
                body?.action === 'shorten'
                  ? 'Đã rút gọn ~40% nhưng giữ nguyên {{company}} và link.'
                  : 'Đã sửa chính tả và làm mượt câu văn.',
              usedFallback: false,
            },
          });
        }

        if (apiPath === '/email-marketing/ai/suggest-text') {
          return route.fulfill({
            json: {
              usedFallback: false,
              variants: [
                {
                  id: 1,
                  angle: 'Tập trung lợi ích',
                  text: 'Giải pháp tự động hóa dành riêng cho bạn tại {{company}}. Vui lòng xem chi tiết giải pháp để nhận ưu đãi.',
                  html: '<p>Giải pháp <strong>tự động hóa</strong> dành riêng cho bạn tại {{company}}. Vui lòng xem chi tiết giải pháp để nhận ưu đãi.</p>',
                  suggestedLinkText: 'xem chi tiết giải pháp',
                },
                {
                  id: 2,
                  angle: 'Giải quyết vấn đề',
                  text: 'Đừng để team {{company}} mất thời gian gửi email thủ công mỗi ngày.',
                  html: '<p>Đừng để team {{company}} mất thời gian gửi email thủ công mỗi ngày.</p>',
                  suggestedLinkText: 'khám phá ngay',
                },
                {
                  id: 3,
                  angle: 'Kêu gọi hành động trực tiếp',
                  text: 'Đặt lịch demo 15 phút cho {{company}} ngay trong tuần này.',
                  html: '<p>Đặt lịch demo 15 phút cho {{company}} ngay trong tuần này.</p>',
                  suggestedLinkText: 'đặt lịch ngay',
                },
              ],
            },
          });
        }
        return route.fulfill({ json: { ok: true } });
      }
      return route.continue();
    });

    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror:${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console:${m.text()}`);
    });

    await page.goto(origin);
    await page.getByText('Tạo mẫu email').waitFor({ timeout: 5000 });

    if (stepArg >= 2) {
      // Open Gợi ý AI panel inside TEXT block (if not already open by default)
      const panel = page.locator('[data-email-ai-panel]').first();
      if (!(await panel.isVisible())) {
        await page.getByRole('button', { name: 'Gợi ý AI' }).first().click();
      }
      await panel.waitFor({ timeout: 3000 });

      // Fill inputs inside panel
      await panel.getByPlaceholder('Ai Bee Go').fill('Ai Bee Go Pro');
      await panel.getByLabel('Văn phong').selectOption('persuasive');
      await panel.getByPlaceholder(/Giới thiệu phần mềm/i).fill('Giới thiệu phần mềm marketing tự động, mời đặt lịch demo');
      const keepVarsCheckbox = panel.getByRole('checkbox');
      assert.equal(await keepVarsCheckbox.isChecked(), true);

      await panel.getByRole('button', { name: 'Tạo nội dung' }).click();
      await panel.locator('[data-email-ai-variant="1"]').waitFor({ timeout: 5000 });
      await panel.locator('[data-email-ai-variant="2"]').waitFor({ timeout: 3000 });
      await panel.locator('[data-email-ai-variant="3"]').waitFor({ timeout: 3000 });

      const suggestCall = apiCalls.find((c) => c.apiPath === '/email-marketing/ai/suggest-text');
      assert.ok(suggestCall);
      assert.equal(suggestCall.body.brandName, 'Ai Bee Go Pro');
      assert.equal(suggestCall.body.tone, 'persuasive');
      assert.equal(suggestCall.body.keepVariables, true);

      // Apply variant 1 -> updates rich text editor AND Xem trước iframe
      await panel.locator('[data-email-ai-variant="1"]').getByRole('button', { name: 'Áp dụng' }).click();
      const editorBox = page.locator('[data-email-text-editor]').first();
      const editorText = await editorBox.innerText();
      assert.ok(editorText.includes('{{company}}'), 'editor preserves {{company}}');
      assert.ok(editorText.includes('xem chi tiết giải pháp'));

      const previewHtml = await page.frameLocator('iframe[title="Xem trước email"]').locator('body').innerHTML();
      assert.ok(previewHtml.includes('Doanh nghiệp Ai Bee Go'), 'preview merges {{company}}');
      assert.ok(previewHtml.includes('xem chi tiết giải pháp'));

      // Toolbar: insert variable {x} & insert link
      await page.getByRole('button', { name: 'Chèn biến cá nhân hóa' }).first().click();
      await page.getByRole('button', { name: /Tên\s*\{\{firstName\}\}/ }).click();
      assert.ok((await editorBox.innerText()).includes('{{firstName}}'));

      await page.getByRole('button', { name: 'Chèn link' }).first().click();
      await page.getByPlaceholder(/Chữ hiển thị/).fill('Đăng ký dùng thử');
      await page.getByPlaceholder('https://...').first().fill('https://aibeego.com/trial');
      await page.getByRole('button', { name: 'Chèn', exact: true }).click();
      const afterLinkPreview = await page.frameLocator('iframe[title="Xem trước email"]').locator('body').innerHTML();
      assert.ok(afterLinkPreview.includes('https://aibeego.com/trial'));
      assert.ok(afterLinkPreview.includes('Đăng ký dùng thử'));
      console.log('UI_STEP_2_PASS');
    }

    if (stepArg >= 3) {
      await page.locator('[data-email-quick-action="shorten"]').first().click();
      await page.locator('[data-email-rewrite-note]').first().waitFor({ timeout: 5000 });
      const noteText = await page.locator('[data-email-rewrite-note]').first().innerText();
      assert.ok(noteText.includes('rút gọn'));

      const rewriteCall = apiCalls.find(
        (c) => c.apiPath === '/email-marketing/ai/rewrite-text' && c.body?.action === 'shorten',
      );
      assert.ok(rewriteCall);
      assert.ok(rewriteCall.body.currentText.includes('{{company}}'));
      assert.ok(rewriteCall.body.currentText.includes('https://aibeego.com/trial'));

      const editorTextAfterRewrite = await page.locator('[data-email-text-editor]').first().innerText();
      assert.ok(editorTextAfterRewrite.includes('{{company}}'));

      const previewAfterRewrite = await page.frameLocator('iframe[title="Xem trước email"]').locator('body').innerHTML();
      assert.ok(previewAfterRewrite.includes('Doanh nghiệp Ai Bee Go'));
      assert.ok(previewAfterRewrite.includes('https://aibeego.com/trial'));

      await page.locator('[data-email-quick-action="fix_grammar"]').first().click();
      await page.waitForTimeout(300);
      assert.ok(
        apiCalls.some((c) => c.apiPath === '/email-marketing/ai/rewrite-text' && c.body?.action === 'fix_grammar'),
      );
      console.log('UI_STEP_3_PASS');
    }

    if (stepArg >= 4) {
      await page.getByRole('button', { name: 'Tạo nội dung bằng AI' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor({ timeout: 3000 });
      await dialog.getByPlaceholder('Ai Bee Go').fill('Ai Bee Go Studio');
      await dialog.getByLabel('Văn phong mẫu email').selectOption('persuasive');
      await dialog
        .getByPlaceholder(/Ưu đãi 20%/i)
        .fill('Giới thiệu phần mềm marketing tự động và mời đặt lịch demo 1-1');
      await dialog.getByPlaceholder('https://aibeego.com').fill('https://aibeego.com/book-demo');
      await dialog.locator('[data-email-full-ai-submit]').click();
      await dialog.waitFor({ state: 'hidden', timeout: 5000 });

      const genCall = apiCalls.find((c) => c.apiPath === '/email-marketing/generate');
      assert.ok(genCall);
      assert.equal(genCall.body.brandName, 'Ai Bee Go Studio');
      assert.equal(genCall.body.tone, 'persuasive');
      assert.equal(genCall.body.targetUrl, 'https://aibeego.com/book-demo');

      // Check AI image idea block rendered in builder & image placeholder + CTA in Desktop & Mobile preview
      await page.locator('[data-email-image-idea]').first().waitFor({ timeout: 3000 });
      const desktopIframe = page.locator('iframe[title="Xem trước email"]');
      const desktopStyle = (await desktopIframe.getAttribute('style')) || '';
      assert.ok(desktopStyle.includes('600px'));
      const desktopHtml = await page.frameLocator('iframe[title="Xem trước email"]').locator('body').innerHTML();
      assert.ok(desktopHtml.includes('data-email-image-placeholder'));
      assert.ok(desktopHtml.includes('https://aibeego.com/book-demo'));

      await page.getByRole('button', { name: 'Mobile', exact: true }).click();
      const mobileStyle = (await desktopIframe.getAttribute('style')) || '';
      assert.ok(mobileStyle.includes('375px'));
      const mobileHtml = await page.frameLocator('iframe[title="Xem trước email"]').locator('body').innerHTML();
      assert.ok(mobileHtml.includes('https://aibeego.com/book-demo'));
      console.log('UI_STEP_4_PASS');
    }

    if (stepArg >= 5) {
      await page.locator('[data-email-ab-toggle]').click();
      const abPanel = page.locator('[data-email-ab-panel]');
      await abPanel.waitFor({ timeout: 3000 });
      await page.locator('[data-email-ab-generate]').click();
      await abPanel.locator('[data-email-ab-option="0"]').waitFor({ timeout: 5000 });
      await abPanel.locator('[data-email-ab-option="3"]').waitFor({ timeout: 3000 });

      // Click option #3 (index 2, containing {{company}})
      await abPanel.locator('[data-email-ab-option="2"]').click();
      const subjectInputVal = await page.getByPlaceholder('Tiêu đề người nhận nhìn thấy').inputValue();
      const preheaderInputVal = await page.getByPlaceholder('Dòng xem trước trong hộp thư').inputValue();
      assert.equal(subjectInputVal, 'Gợi ý riêng cho {{company}} trong tháng này');
      assert.equal(preheaderInputVal, 'Lịch demo 15 phút dành riêng cho mục tiêu của {{company}}.');

      // Inbox preview reflects applied A/B option and merges {{company}}
      const inboxText = await page.locator('[data-email-inbox-preview]').innerText();
      assert.ok(inboxText.includes('Gợi ý riêng cho Doanh nghiệp Ai Bee Go trong tháng này'));
      assert.ok(inboxText.includes('Doanh nghiệp Ai Bee Go'));
      console.log('UI_STEP_5_PASS');
    }

    if (stepArg >= 6) {
      const bar = page.locator('[data-email-deliverability-bar]');
      await bar.waitFor({ timeout: 3000 });
      assert.equal(await bar.getAttribute('data-deliverability-status'), 'good');
      assert.equal(
        await bar.locator('[data-email-check-key="valid_links"]').getAttribute('data-email-check-state'),
        'pass',
      );
      assert.equal(
        await bar.locator('[data-email-check-key="alt_text"]').getAttribute('data-email-check-state'),
        'pass',
      );
      assert.equal(
        await bar.locator('[data-email-check-key="unsubscribe_link"]').getAttribute('data-email-check-state'),
        'pass',
      );

      // Inject spam words & broken {{firstName syntax into Subject -> badges turn error/red immediately
      const subjectInput = page.getByPlaceholder('Tiêu đề người nhận nhìn thấy');
      const prevSubject = await subjectInput.inputValue();
      await subjectInput.fill('MIỄN PHÍ 100% CLICK NGAY!!! {{firstName');
      assert.equal(
        await bar.locator('[data-email-check-key="spam_words"]').getAttribute('data-email-check-state'),
        'error',
      );
      assert.equal(
        await bar.locator('[data-email-check-key="variable_syntax"]').getAttribute('data-email-check-state'),
        'error',
      );
      const detailsText = await page.locator('[data-email-deliverability-details]').innerText();
      assert.ok(detailsText.includes('Thiếu dấu đóng ngoặc'));

      // Restore valid subject & trigger AI deliverability check endpoint
      await subjectInput.fill(prevSubject);
      assert.equal(await bar.getAttribute('data-deliverability-status'), 'good');
      await page.locator('[data-email-deliverability-ai-btn]').click();
      await page.locator('[data-email-deliverability-details]').waitFor({ timeout: 5000 });
      const aiDetails = await page.locator('[data-email-deliverability-details]').innerText();
      assert.ok(aiDetails.includes('Nên giữ CTA chính nổi bật ở nửa trên email.'));
      console.log('UI_STEP_6_PASS');
    }

    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
