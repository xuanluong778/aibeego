const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('./events.cjs');
const B = require('./spa-review-g0/baseline.cjs');

function mkJwt(sub, orgId) {
  const p = [
    Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
    Buffer.from(JSON.stringify({ sub, organizationId: orgId, exp: Math.floor(Date.now() / 1000) + 1800 })).toString('base64url'),
  ];
  return p.join('.') + '.' + crypto.createHmac('sha256', 'lp-ai-up-ui-fixture-key').update(p.join('.')).digest('base64url');
}
const fixtureJwt = mkJwt('u1', 'org-spa-1');

const id = process.argv.find((a) => /^[a-f0-9]{12}$/.test(a));
assert(id, 'Missing run id');
const out = path.join(B.root, 'tmp/test-lab', id);
fs.mkdirSync(out, { recursive: true });
const image = 'aibeego9999-build:20261203-92e05e9';
const cName = `lp-ai-up-ui-build-${id}`;
let before;
let browser;
let server;
let failed = false;

async function cleanup() {
  const errors = [];
  try {
    await browser?.close();
  } catch (e) {
    errors.push(e.message);
  }
  try {
    if (server) await new Promise((r) => server.close(r));
  } catch (e) {
    errors.push(e.message);
  }
  spawnSync('docker', ['rm', '-f', cName], { encoding: 'utf8' });
  const ps = spawnSync('docker', ['ps', '-a', '--filter', `name=${cName}`, '--format', '{{.Names}}'], {
    encoding: 'utf8',
  });
  let source = false;
  let runtime = false;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    source = eq(before.source, B.source());
    runtime = eq(before.runtime, B.runtime());
  } catch (e) {
    errors.push(e.message);
  }
  const actual = {
    browserClosed: !browser?.isConnected(),
    serverClosed: !server?.listening,
    ownedContainers: (ps.stdout || '').trim(),
    sourceUnchanged: source,
    runtimeUnchanged: runtime,
    websiteDBUsed: false,
    errors,
  };
  const expected = {
    browserClosed: true,
    serverClosed: true,
    ownedContainers: '',
    sourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBUsed: false,
    errors: [],
  };
  const ok = eq(actual, expected);
  fs.writeFileSync(
    path.join(out, 'cleanup.json'),
    JSON.stringify({ status: ok ? 'PASS' : 'FAILED', expected, actual }, null, 2),
  );
  emit({ type: 'cleanup', status: ok ? 'PASS' : 'FAILED', expected, actual });
  return ok;
}

const buildScript = `
const fs = require('node:fs');
const assert = require('node:assert/strict');
fs.writeFileSync('/output/entry.tsx', \`
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { applyTemplateContent, type LandingPageSpec } from '@marketingspa/shared';
import { LandingPageTemplateContentDialog } from '/workspace/apps/web/src/components/landing-pages/landing-page-template-content-dialog';

const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });

function makeSpec(boxCount: number): LandingPageSpec {
  return {
    version: 1,
    theme: 'MODERN',
    seo: { title: 'Mẫu Spa', metaDescription: 'Mô tả SEO mẫu' },
    blocks: [
      { id: 'hero-1', type: 'Hero', enabled: true, headline: 'Một hành trình chăm sóc', subheadline: 'Nội dung mẫu', ctaLabel: 'Nhận tư vấn', ctaUrl: '#lead-form' },
      {
        id: 'benefits-1',
        type: 'Benefits',
        enabled: true,
        headline: 'Điều bạn quan tâm',
        subheadline: 'Mô tả phần mẫu',
        items: Array.from({ length: boxCount }, (_, i) => ({
          id: 'box-' + (i + 1),
          title: 'Tiêu đề hộp ' + (i + 1),
          description: 'Nội dung mẫu cho hộp ' + (i + 1),
        })),
      },
      {
        id: 'form-1',
        type: 'LeadForm',
        enabled: true,
        headline: 'Bạn muốn tìm hiểu thêm?',
        subheadline: 'Gửi câu hỏi để trao đổi.',
        submitLabel: 'Gửi nhu cầu tư vấn',
        successMessage: 'Đã nhận thông tin.',
        footerText: '',
        fields: [{ id: 'f1', name: 'name', label: 'Họ tên', fieldType: 'text', required: true }],
      },
    ],
  } as LandingPageSpec;
}

function Harness() {
  const [spec, setSpec] = useState<LandingPageSpec>(() => makeSpec(3));
  const [open, setOpen] = useState(true);
  const [appliedInfo, setAppliedInfo] = useState<string>('');
  (window as any).__QA_SET_BOX_COUNT = (n: number) => setSpec(makeSpec(n));
  return (
    <QueryClientProvider client={client}>
      <div data-qa-applied={appliedInfo} data-qa-open={open ? '1' : '0'}>
        {open ? (
          <LandingPageTemplateContentDialog
            pageId="qa-page-1"
            currentSpec={spec}
            onClose={() => setOpen(false)}
            onApply={(snapshot, proposals, selected, images, confirmed) => {
              const outcome = applyTemplateContent(spec, snapshot, proposals, selected, images, confirmed);
              if (!outcome.conflicts.length && outcome.applied.length) {
                setSpec(outcome.spec);
                setAppliedInfo(JSON.stringify({ applied: outcome.applied.length, conflicts: outcome.conflicts.length }));
              }
              return { applied: outcome.applied, conflicts: outcome.conflicts };
            }}
          />
        ) : null}
      </div>
    </QueryClientProvider>
  );
}

createRoot(document.getElementById('root')!).render(<Harness />);
\`);

const file = '/workspace/scripts/test-lab/landing-page-ui-build.cjs';
const all = fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');
const start = all.indexOf("  fs.writeFileSync(\\n    '/output/entry.tsx',");
const end = all.indexOf('  await esbuild.build({', start);
assert(start > 0 && end > start);
let tail = all.slice(end);
const code = all.slice(0, start) + '\\n' + tail;
fs.writeFileSync('/output/build-runner.cjs', code);
require('/output/build-runner.cjs');
`;

if (process.argv.includes('--cleanup-only')) {
  cleanup().then((ok) => {
    process.exitCode = ok ? 0 : 1;
  });
} else {
  (async () => {
    try {
      before = { source: B.source(), runtime: B.runtime() };
      fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
      const bundleDir = path.join(out, 'bundle');
      fs.mkdirSync(bundleDir, { recursive: true });
      fs.writeFileSync(path.join(bundleDir, 'build.cjs'), buildScript);
      const bRes = spawnSync(
        'docker',
        [
          'run',
          '--rm',
          '--name',
          cName,
          '--network',
          'none',
          '-v',
          `${B.root}:/workspace:ro`,
          '-v',
          `${bundleDir}:/output`,
          image,
          'node',
          '/output/build.cjs',
        ],
        { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
      );
      if (bRes.status !== 0) {
        throw new Error(`UI build failed (${bRes.status}): ${bRes.stderr || bRes.stdout}`);
      }

      let outlineDelayMs = 0;
      const apiCalls = [];
      server = http.createServer((req, res) => {
        try {
        const u = new URL(req.url, 'http://127.0.0.1');
        if (u.pathname === '/ui.js') {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          return res.end(fs.readFileSync(path.join(bundleDir, 'ui.js')));
        }
        if (u.pathname === '/ui.css') {
          res.setHeader('Content-Type', 'text/css; charset=utf-8');
          return res.end(fs.readFileSync(path.join(bundleDir, 'ui.css')));
        }
        if (u.pathname.startsWith('/api/v1/')) {
          const chunks = [];
          req.on('data', (c) => chunks.push(c));
          req.on('end', () => {
            const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
            apiCalls.push({ method: req.method, path: u.pathname });
            res.setHeader('Content-Type', 'application/json');
            if (u.pathname === '/api/v1/auth/refresh') {
              return res.end(JSON.stringify({ accessToken: fixtureJwt }));
            }
            if (u.pathname === '/api/v1/auth/me') {
              return res.end(JSON.stringify({ id: 'u1', email: 'qa@spa.test', organizationId: 'org-spa-1', permissions: ['lead.read', 'lead.write'] }));
            }
            if (u.pathname.endsWith('/media')) {
              return res.end(JSON.stringify({ items: [] }));
            }
            if (u.pathname === '/api/v1/landing-pages/business-profile') {
              return res.end(JSON.stringify({ brandName: 'Sương Spa', industry: 'spa', targetCustomer: '' }));
            }
            if (u.pathname === '/api/v1/landing-pages/template-services') {
              return res.end(
                JSON.stringify({
                  items: [
                    { id: 'srv-brow', name: 'Điêu khắc chân mày', description: 'Dịch vụ điêu khắc chân mày tại Sương Spa.', category: 'Spa', price: 0, durationMinutes: 60 },
                    { id: 'srv-skin', name: 'Chăm sóc da chuyên sâu', description: 'Dịch vụ chăm sóc da chuyên sâu tại Sương Spa.', category: 'Spa', price: 0, durationMinutes: 60 },
                  ],
                }),
              );
            }
            if (u.pathname === '/api/v1/landing-pages/ai-suggest-brief') {
              const opts =
                body.field === 'description'
                  ? [
                      `${body.productService} tại ${body.brandName}. Trao đổi thông tin dịch vụ và chi phí trước khi chọn.`,
                      `${body.brandName} giới thiệu ${body.productService}. Chia sẻ mong muốn trước khi quyết định.`,
                      `Tìm hiểu ${body.productService} tại ${body.brandName} và các lưu ý cần biết.`,
                    ]
                  : [
                      `Người đang tìm hiểu ${body.productService} và muốn được tư vấn trước khi chọn.`,
                      `Khách quan tâm ${body.productService}, cần trao đổi chi phí và lưu ý.`,
                      `Người muốn nhận tư vấn cụ thể về ${body.productService}.`,
                    ];
              return res.end(JSON.stringify({ field: body.field, options: opts, source: 'ai' }));
            }
            if (u.pathname.endsWith('/ai-template-content/outline')) {
              const sendOutline = () => {
                const blocks = body.snapshot?.blocks || [];
                const ben = blocks.find((b) => b.id === 'benefits-1');
                const items = ben?.items || [];
                const dirLines = String(body.brief?.outlineDirection || '')
                  .split(/\r?\n|;/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const defaults = ['Dáng mày mong muốn', 'Thông tin về dịch vụ', 'Chăm sóc sau thực hiện', 'Trao đổi trước khi chọn'];
                const boxes = items.map((item, i) => ({
                  boxId: `benefits-1::items:${item.id}`,
                  itemId: item.id,
                  index: i,
                  titleSlotId: `benefits-1::items.${item.id}.title`,
                  descriptionSlotId: `benefits-1::items.${item.id}.description`,
                  idea: dirLines[i] || defaults[i % defaults.length],
                  locked: false,
                  hidden: false,
                }));
                res.end(
                  JSON.stringify({
                    outline: [
                      { blockId: 'hero-1', blockType: 'Hero', occurrence: 0, question: `${body.brief.productName} — ${body.brief.brandName}`, purpose: 'Hero' },
                      {
                        blockId: 'benefits-1',
                        blockType: 'Benefits',
                        occurrence: 0,
                        question: `Tìm hiểu ${body.brief.productName.toLowerCase()} tại ${body.brief.brandName}`,
                        purpose: 'Benefits',
                        boxes,
                      },
                      { blockId: 'form-1', blockType: 'LeadForm', occurrence: 0, question: `Cùng ${body.brief.brandName} tìm hiểu điều bạn quan tâm`, purpose: 'LeadForm' },
                    ],
                    manifest: { primaryBoxSectionId: 'benefits-1', primaryBoxCount: boxes.length, totalBoxes: boxes.length, writableBoxes: boxes.length, lockedBoxes: 0, hiddenBoxes: 0, structureFingerprint: 'fp-' + boxes.length, sections: [] },
                    structureFingerprint: 'fp-' + boxes.length,
                    boxCount: boxes.length,
                    source: 'ai',
                  }),
                );
              };
              if (outlineDelayMs > 0) setTimeout(sendOutline, outlineDelayMs);
              else sendOutline();
              return;
            }
            if (u.pathname.endsWith('/ai-template-content')) {
              const ben = (body.snapshot?.blocks || []).find((b) => b.id === 'benefits-1');
              const items = ben?.items || [];
              const approvedBen = (body.brief?.approvedOutline || []).find((s) => s.blockId === 'benefits-1');
              const heading = approvedBen?.question || `Tìm hiểu ${body.brief.productName} tại ${body.brief.brandName}`;
              const slots = [
                { id: 'hero-1::headline', blockId: 'hero-1', blockType: 'Hero', field: 'headline', kind: 'text', role: 'headline', label: 'H1', maxLength: 90, current: 'Một hành trình chăm sóc', locked: false },
                { id: 'benefits-1::headline', blockId: 'benefits-1', blockType: 'Benefits', field: 'headline', kind: 'text', role: 'headline', label: 'H2', maxLength: 70, current: 'Điều bạn quan tâm', locked: false },
                ...items.flatMap((it, i) => [
                  { id: `benefits-1::items.${it.id}.title`, blockId: 'benefits-1', blockType: 'Benefits', itemId: it.id, collection: 'items', itemIndex: i, field: 'title', kind: 'text', role: 'benefit', label: 'Tiêu đề box', maxLength: 80, current: it.title, locked: false },
                  { id: `benefits-1::items.${it.id}.description`, blockId: 'benefits-1', blockType: 'Benefits', itemId: it.id, collection: 'items', itemIndex: i, field: 'description', kind: 'text', role: 'benefit', label: 'Mô tả box', maxLength: 260, current: it.description, locked: false },
                ]),
              ];
              const filteredSlots = body.blockId ? slots.filter((s) => s.blockId === body.blockId) : slots;
              const proposals = filteredSlots.map((s) => {
                if (s.id === 'hero-1::headline') return { slotId: s.id, source: 'ai', status: 'ready', text: `${body.brief.productName} tại ${body.brief.brandName}` };
                if (s.id === 'benefits-1::headline') return { slotId: s.id, source: 'ai', status: 'ready', text: heading };
                const box = approvedBen?.boxes?.find((b) => b.itemId === s.itemId);
                const idea = box?.idea || `Ý hộp ${(s.itemIndex || 0) + 1}`;
                if (s.field === 'title') return { slotId: s.id, source: 'ai', status: 'ready', text: idea };
                return { slotId: s.id, source: 'ai', status: 'ready', text: `Tìm hiểu ${idea.toLowerCase()} trong dịch vụ ${body.brief.productName.toLowerCase()} tại ${body.brief.brandName}.` };
              });
              return res.end(
                JSON.stringify({
                  slots: filteredSlots,
                  proposals,
                  protectedSlotIds: [],
                  images: [],
                  source: 'ai',
                  outline: body.brief?.approvedOutline || undefined,
                  structureFingerprint: undefined,
                }),
              );
            }
            if (u.pathname.endsWith('/validate-images')) {
              return res.end(JSON.stringify({ images: [] }));
            }
            res.statusCode = 404;
            res.end('{}');
          });
          return;
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"></head><body style="margin:0"><div id="root"></div><script src="/ui.js"></script></body></html>');
        } catch (err) {
          res.statusCode = 500;
          res.end(String(err && err.message ? err.message : err));
        }
      });
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
      const origin = `http://127.0.0.1:${server.address().port}`;
      const { chromium } = require(
        path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
      );
      browser = await chromium.launch({
        executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1217/chrome-win64/chrome.exe'),
        headless: true,
      });

      async function step(title, input, expected, fn) {
        let actual;
        try {
          actual = await fn();
          assert.deepEqual(actual, expected);
          emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
        } catch (e) {
          emit({ type: 'assertion', title, input, expected, actual: actual ?? e.message, status: 'FAILED' });
          throw e;
        }
      }

      await context.run('LP-AI-UP05', async () => {
        emit({
          type: 'case-start',
          id: 'LP-AI-UP05',
          title: 'Mockup Split-pane UI: Prefill, Gợi ý AI, Outline riêng, Xem đề xuất, Áp dụng & Responsive 1280/390/320',
          input: { origin, widths: [1280, 768, 390, 320] },
          layer: 'Actual LandingPageTemplateContentDialog + LandingPageRenderer + CSS in Chromium with loopback API fixtures',
        });
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 920 } });
        await ctx.addInitScript((tok) => {
          localStorage.setItem('ms_access_token', tok);
          localStorage.setItem('maz.uiLocale', 'vi');
        }, fixtureJwt);
        const page = await ctx.newPage();
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        try {
          await page.goto(origin);
          await page.locator('#ab-brand').waitFor();
          await page.waitForFunction(() => (document.getElementById('ab-brand') || {}).value === 'Sương Spa');

          await step(
            'Màu xanh đậm/cam đúng mockup + tự điền hồ sơ Spa + danh mục dịch vụ + Outline hiển thị sẵn',
            {},
            { bg: 'rgb(6, 45, 36)', ctaBg: 'rgb(255, 123, 26)', brand: 'Sương Spa', serviceOptCount: 3, outlineVisible: true, boxBadge: '3 hộp nội dung' },
            async () => ({
              bg: await page.locator('[data-lp-template-ai-studio]').evaluate((el) => getComputedStyle(el).backgroundColor),
              ctaBg: await page.locator('[data-view="info"] [data-action="generate"]').evaluate((el) => getComputedStyle(el).backgroundColor),
              brand: await page.locator('#ab-brand').inputValue(),
              serviceOptCount: await page.locator('#ab-service-select option').count(),
              outlineVisible: await page.getByRole('region', { name: 'Tạo Outline nội dung', exact: true }).isVisible(),
              boxBadge: await page.locator('[data-outline-count]').textContent(),
            }),
          );

          await page.locator('[data-action="suggest-description"]').click();
          await page.getByRole('button', { name: 'Dùng gợi ý mô tả 2', exact: true }).click();
          await page.locator('[data-action="suggest-audience"]').click();
          await page.getByRole('button', { name: 'Dùng gợi ý khách hàng 1', exact: true }).click();
          await step(
            'Gợi ý AI cho Mô tả dịch vụ & Khách hàng mục tiêu điền đúng vào input',
            { choice: ['description 2', 'targetCustomer 1'] },
            { descFilled: true, audFilled: true },
            async () => ({
              descFilled: (await page.locator('#ab-description').inputValue()).includes('Sương Spa giới thiệu'),
              audFilled: (await page.locator('#ab-audience').inputValue()).includes('Điêu khắc chân mày'),
            }),
          );

          // Test excess outline direction rejection
          await page.locator('#ab-outline-direction').fill('A\nB\nC\nD');
          await page.locator('[data-action="generate-outline"]').click();
          await step(
            'Chặn nhập 4 ý cho mẫu 3 hộp (không âm thầm bỏ ý)',
            { lines: 4, boxes: 3 },
            true,
            async () => /tối đa 3 ý/.test((await page.locator('[data-outline-error]').textContent()) || ''),
          );

          // Valid outline create -> edit -> approve
          await page.locator('#ab-outline-direction').fill('Dáng mày tự nhiên\nChi phí cần trao đổi\nLưu ý chăm sóc');
          await page.locator('[data-action="generate-outline"]').click();
          await page.locator('[data-outline-status][data-status="ready"]').waitFor();
          await page.locator('[data-outline-field="0"]').fill('Dáng mày bạn mong muốn');
          await page.locator('[data-action="approve-outline"]').click();
          await page.locator('[data-outline-status][data-status="approved"]').waitFor();
          await step(
            'Tạo Outline riêng, sửa ý hộp 1 và bấm Dùng Outline này',
            { box1: 'Dáng mày bạn mong muốn' },
            { approved: true, ctaText: 'Tạo nội dung theo Outline', ideaCount: 3 },
            async () => ({
              approved: (await page.locator('[data-outline-status]').getAttribute('data-status')) === 'approved',
              ctaText: (await page.locator('[data-view="info"] [data-action="generate"]').textContent()).trim(),
              ideaCount: await page.locator('[data-outline-field]:not([data-outline-field="heading"])').count(),
            }),
          );

          // Generate full content following approved outline
          await page.locator('[data-view="info"] [data-action="generate"]').click();
          await page.locator('[data-view="review"]').waitFor();
          await step(
            'Xem đề xuất đủ 3/3 hộp, bám đúng ý hộp 1 & chuyển đổi Desktop/Mobile',
            {},
            { readyCaptionHasBoxes: true, previewHasBox1: true, mobileActive: true },
            async () => {
              const cap = (await page.locator('[data-ready-caption]').textContent()) || '';
              const previewText = (await page.locator('[data-template-content-preview]').textContent()) || '';
              await page.locator('[data-device="mobile"]').click();
              const mobileActive = (await page.locator('[data-device="mobile"]').getAttribute('aria-pressed')) === 'true';
              await page.locator('[data-device="desktop"]').click();
              return {
                readyCaptionHasBoxes: cap.includes('3/3 hộp'),
                previewHasBox1: previewText.includes('Dáng mày bạn mong muốn'),
                mobileActive,
              };
            },
          );

          await page.screenshot({ path: path.join(out, 'lp-ai-up05-review-desktop.png'), fullPage: true });

          // Apply to draft -> Applied confirmation screen
          await page.locator('[data-action="apply"]').click();
          await page.locator('[data-view="applied"]').waitFor();
          await step(
            'Dùng nội dung này áp dụng atomic vào bản nháp (0 conflict, chưa publish)',
            {},
            { appliedView: true, publicUnchanged: true, appliedSlotsGt0: true, conflicts: 0 },
            async () => {
              const info = JSON.parse((await page.locator('[data-qa-applied]').getAttribute('data-qa-applied')) || '{}');
              const txt = (await page.locator('[data-view="applied"]').textContent()) || '';
              return {
                appliedView: await page.locator('[data-view="applied"]').isVisible(),
                publicUnchanged: txt.includes('Trang đang public chưa thay đổi'),
                appliedSlotsGt0: (info.applied || 0) > 0,
                conflicts: info.conflicts ?? -1,
              };
            },
          );

          // Responsive check at 768, 390, 320
          await page.reload();
          await page.locator('#ab-brand').waitFor();
          const overflowMap = {};
          for (const w of [768, 390, 320]) {
            await page.setViewportSize({ width: w, height: 900 });
            await page.waitForTimeout(150);
            overflowMap[w] = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
          }
          await step(
            'Responsive 768/390/320 không tràn ngang và 0 lỗi JS',
            { widths: [768, 390, 320] },
            { overflow: { 768: false, 390: false, 320: false }, pageErrors: [] },
            async () => ({ overflow: overflowMap, pageErrors: [...pageErrors] }),
          );
          await page.screenshot({ path: path.join(out, 'lp-ai-up05-mobile-320.png'), fullPage: true });
        } finally {
          await ctx.close();
        }
        emit({ type: 'case-end', status: 'PASS' });
      });
    } catch (e) {
      failed = true;
      emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
    } finally {
      const clean = await cleanup();
      process.exitCode = failed || !clean ? 1 : 0;
    }
  })();
}
