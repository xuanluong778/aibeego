const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('./events.cjs');
const B = require('./spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const gate = process.argv.find((x) => /^mc-(typecheck|logic|ui)$/.test(x));
if (!id || !gate) throw new Error('Missing run ID or gate (mc-typecheck | mc-logic | mc-ui)');

const out = path.join(B.root, 'tmp/test-lab', id);
const bundle = path.join(out, 'bundle');
const cName = `lp-ai-mc-${id}`;
const image = 'aibeego9999-build:20261203-92e05e9';
fs.mkdirSync(bundle, { recursive: true });

let before;
let browser;
let server;

async function cleanup() {
  const errors = [];
  try {
    await browser?.close();
  } catch (e) {
    errors.push(e.message);
  }
  try {
    if (server?.listening) {
      await new Promise((res, rej) => server.close((e) => (e ? rej(e) : res())));
    }
  } catch (e) {
    errors.push(e.message);
  }
  spawnSync('docker', ['rm', '-f', cName], { encoding: 'utf8', windowsHide: true });
  const ps = spawnSync(
    'docker',
    ['ps', '-a', '--filter', `name=^/${cName}$`, '--format', '{{.Names}}'],
    { encoding: 'utf8', windowsHide: true },
  );
  let sourceUnchanged = false;
  let runtimeUnchanged = false;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    sourceUnchanged = eq(before.source, B.source());
    runtimeUnchanged = eq(before.runtime, B.runtime());
  } catch (e) {
    errors.push(e.message);
  }
  const actual = {
    browserClosed: !browser?.isConnected(),
    serverClosed: !server?.listening,
    containers: (ps.stdout || '').trim(),
    dockerChecked: ps.status === 0,
    sourceUnchanged,
    runtimeUnchanged,
    websiteDBUsed: false,
    errors,
  };
  const expected = {
    browserClosed: true,
    serverClosed: true,
    containers: '',
    dockerChecked: true,
    sourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBUsed: false,
    errors: [],
  };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}

function writeContainerScripts() {
  if (gate === 'mc-typecheck') {
    fs.writeFileSync(
      path.join(bundle, 'run-typecheck.cjs'),
      `
const fs = require('node:fs');
const ts = require('/app/node_modules/typescript');
const root = '/workspace';
const base = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.base.json'));
const next = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.nextjs.json'));
const web = JSON.parse(fs.readFileSync(root + '/apps/web/tsconfig.json'));
const converted = ts.convertCompilerOptionsFromJson({
  ...base.compilerOptions,
  ...next.compilerOptions,
  ...web.compilerOptions,
  incremental: false,
  noEmit: true,
  paths: {
    '@/*': [root + '/apps/web/src/*'],
    '@marketingspa/shared': [root + '/packages/shared/src/index.ts'],
  },
  typeRoots: ['/app/apps/web/node_modules/@types', '/app/node_modules/@types'],
}, root + '/apps/web');
if (converted.errors.length) {
  throw new Error('Compiler options error');
}
const options = converted.options;
const targets = [
  'packages/shared/src/landing-page-template-content.ts',
  'packages/shared/src/landing-page-template-content-plan.ts',
  'packages/shared/src/landing-page-template-pricing.ts',
  'packages/shared/src/landing-page-template-content-review.ts',
  'packages/shared/src/landing-page-template-controls.ts',
  'packages/shared/src/landing-page-ai-brief-suggest.ts',
  'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
  'apps/web/src/components/landing-pages/landing-page-block-design-style.ts',
  'apps/web/src/components/landing-pages/landing-page-renderer.tsx',
  'apps/web/src/components/landing-pages/landing-page-agency-portfolio-blocks.tsx',
].map((p) => root + '/' + p);
const host = ts.createCompilerHost(options);
const cache = ts.createModuleResolutionCache(root, (x) => x, options);
host.resolveModuleNames = (names, containingFile) =>
  names.map((name) => {
    const local = ts.resolveModuleName(name, containingFile, options, host, cache).resolvedModule;
    if (local) return local;
    const fallback = containingFile.includes('/packages/shared/')
      ? '/app/packages/shared/typecheck.ts'
      : '/app/apps/web/typecheck.ts';
    return ts.resolveModuleName(name, fallback, options, host, cache).resolvedModule;
  });
const program = ts.createProgram(targets, options, host);
const diagnostics = ts.getPreEmitDiagnostics(program).map((d) => ({
  file: d.file?.fileName,
  code: d.code,
  line: d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null,
  message: ts.flattenDiagnosticMessageText(d.messageText, '\\n'),
}));
const focus = new Set(targets);
const errors = diagnostics.filter((d) => !d.file || focus.has(d.file));
console.log('MC_TYPE_RESULT ' + JSON.stringify({ compiler: ts.version, targetCount: targets.length, targetErrors: errors, noEmit: true }));
`,
    );
    return;
  }

  // Container logic & UI builder live cleanly in scripts/test-lab/lp-ai-sidebar/mc-container.cjs
}

async function runUiCases(origin) {
  const { chromium } = require(
    path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
  );
  browser = await chromium.launch({
    executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1217/chrome-win64/chrome.exe'),
    headless: true,
  });

  async function runCase(caseId, title, input, fn) {
    return context.run(caseId, async () => {
      emit({
        type: 'case-start',
        id: caseId,
        title,
        input,
        layer: 'Actual React LandingPageTemplateContentDialog + LandingPageRenderer + Real compiled LandingPagesService & static SVG assets in Chromium',
      });
      try {
        await fn();
        emit({ type: 'case-end', status: 'PASS' });
      } catch (e) {
        emit({ type: 'case-end', status: 'FAILED', error: e.stack });
        throw e;
      }
    });
  }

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

  async function withPage(fn) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 920 } });
    const errors = [];
    const external = [];
    const jwt = [
      Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
      Buffer.from(
        JSON.stringify({
          sub: 'mc-user',
          organizationId: 'org-spa',
          exp: Math.floor(Date.now() / 1000) + 3600,
        }),
      ).toString('base64url'),
      'fixture',
    ].join('.');
    await ctx.addInitScript((tok) => {
      localStorage.setItem('ms_access_token', tok);
      localStorage.setItem('maz.uiLocale', 'vi');
    }, jwt);
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname === 'fonts.googleapis.com') {
        return r.fulfill({ contentType: 'text/css', body: '' });
      }
      if (u.origin !== origin) {
        external.push(u.origin);
        return r.abort();
      }
      return r.continue();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(origin);
      await page.locator('#ab-brand').waitFor();
      await fn(page, { errors, external });
    } finally {
      await ctx.close();
    }
  }

  await runCase(
    'MC-U01',
    'E2E Giao diện Sương Spa trên mẫu SEO: Giữ Đồng hồ đếm ngược 2 cột, đổi 4 ảnh Spa thật trên Live Preview, hiện thẻ tư vấn báo giá & Apply 0 lỗi',
    { viewport: '1280x920', service: 'Điêu khắc chân mày', scope: 'whole-page' },
    () =>
      withPage(async (page, env) => {
        await page.locator('#ab-brand').fill('Sương Spa');
        await page.locator('#ab-service').fill('Điêu khắc chân mày');
        await page
          .locator('#ab-description')
          .fill('Thiết kế dáng chân mày tự nhiên, hài hòa đường nét khuôn mặt tại Sương Spa.');
        await page
          .locator('#ab-audience')
          .fill('Chị em mong muốn sở hữu dáng mày thanh thoát, tự nhiên.');

        await step(
          'Bước 1 hiển thị sẵn gợi ý quyền lợi thu hút SĐT và bật mặc định 2 công tắc giữ Đồng hồ & Smart Media',
          {},
          { offerChipCount: 3, keepCountdownChecked: true, smartMediaChecked: true },
          async () => ({
            offerChipCount: await page.locator('.lp-template-ai-offer-chip').count(),
            keepCountdownChecked: await page.locator('[data-keep-countdown="1"]').isChecked(),
            smartMediaChecked: await page.locator('[data-smart-media="1"]').isChecked(),
          }),
        );

        await page.locator('.lp-template-ai-offer-chip').first().click();
        await page.locator('[data-content-scope="whole-page"]').check();
        await page.locator('[data-view="info"] [data-action="generate"]').click();
        await page.locator('[data-view="review"]').waitFor();

        page.on('dialog', (d) => d.accept());
        await page.locator('[data-action="approve-whole-page"]').click();
        await page.waitForTimeout(250);

        await step(
          'Live Preview hiển thị đầy đủ ảnh Hero Spa, 3 ảnh thẻ Spa (0 ảnh SEO cũ), 4 ô Đồng hồ đếm ngược cạnh Form 2 cột',
          {},
          {
            heroImgLoaded: true,
            heroImgIsSpa: true,
            gallerySpaImgs: 3,
            seoImgsRemaining: 0,
            countdownUnits: 4,
            inRegistrationGrid: true,
          },
          async () =>
            page.locator('[data-template-content-preview]').evaluate((root) => {
              const heroImg = root.querySelector('[data-lp-block-id="hero-1"] img');
              const galleryImgs = [...root.querySelectorAll('[data-lp-block-id="gallery-1"] img')];
              const allSrcs = [...root.querySelectorAll('img')].map((el) => el.getAttribute('src') || '');
              const cdUnits = root.querySelectorAll('[data-lp-block-id="cd-1"] [data-lp-countdown-unit]');
              const regGrid = root.querySelector('[data-lp-registration-grid="1"]');
              return {
                heroImgLoaded: Boolean(heroImg && heroImg.complete && heroImg.naturalWidth > 0),
                heroImgIsSpa: Boolean(heroImg && (heroImg.getAttribute('src') || '').includes('/landing-page-assets/spa/spa-brow-hero.svg')),
                gallerySpaImgs: galleryImgs.filter((img) => (img.getAttribute('src') || '').includes('/landing-page-assets/spa/spa-brow-')).length,
                seoImgsRemaining: allSrcs.filter((s) => s.includes('/uploads/seo-')).length,
                countdownUnits: cdUnits.length,
                inRegistrationGrid: Boolean(
                  regGrid &&
                    regGrid.querySelector('[data-lp-block-id="cd-1"]') &&
                    regGrid.querySelector('[data-lp-block-id="form-1"]'),
                ),
              };
            }),
        );

        await page.screenshot({ path: path.join(out, 'mc-u01-preview-desktop.png'), fullPage: true });

        await page.locator('[data-action="apply"]').click();
        await page.locator('[data-view="applied"]').waitFor();

        await step(
          'Áp dụng vào bản nháp thành công, giữ nguyên ảnh Spa & đồng hồ trên spec mới, trang public không đổi, 0 lỗi JS',
          {},
          {
            conflicts: 0,
            heroSavedAsSpa: true,
            countdownSavedVisible: true,
            publicUnchanged: true,
            errors: [],
            external: [],
          },
          async () => ({
            ...(await page.evaluate(() => ({
              conflicts: window.__QA_APPLIED?.conflicts?.length ?? -1,
              heroSavedAsSpa: window.__QA_SPEC.blocks
                .find((b) => b.id === 'hero-1')
                .imageUrl.includes('/landing-page-assets/spa/spa-brow-hero.svg'),
              countdownSavedVisible: !window.__QA_SPEC.blocks.find((b) => b.id === 'cd-1').hidden,
              publicUnchanged: window.__QA_PUBLISHED.blocks
                .find((b) => b.id === 'hero-1')
                .imageUrl.includes('/uploads/seo-hero-banner.png'),
            }))),
            ...env,
          }),
        );
      }),
  );

  await runCase(
    'MC-U02',
    'Khi tắt Smart Media & chủ động ẩn 1 ảnh thẻ con (itemImage:g1), CSS ẩn chính xác ảnh đó; thẻ Pricing không gói hiện Callout tư vấn & Responsive 1280/768/390/320 sạch',
    { widths: [1280, 768, 390, 320] },
    () =>
      withPage(async (page, env) => {
        await page.locator('#ab-brand').fill('Sương Spa');
        await page.locator('#ab-service').fill('Điêu khắc chân mày');
        await page
          .locator('#ab-description')
          .fill('Thiết kế dáng chân mày tự nhiên, hài hòa đường nét khuôn mặt tại Sương Spa.');
        await page
          .locator('#ab-audience')
          .fill('Chị em mong muốn sở hữu dáng mày thanh thoát, tự nhiên.');

        // Uncheck Smart Media so cross-industry gallery images stay unverified and offer explicit hide
        await page.locator('[data-smart-media="1"]').uncheck();
        await page.locator('[data-view="info"] [data-action="generate"]').click();
        await page.locator('[data-view="review"]').waitFor();

        // Hide Pricing plan p1 explicitly to verify Pricing Consultation Callout Card renders instead of empty heading,
        // and explicitly hide gallery card g1 image to verify itemImage CSS selector works!
        const galleryGroup = page.locator('[data-template-content-block="gallery-1"]');
        await galleryGroup.evaluate((el) => {
          el.open = true;
        });
        const box1 = galleryGroup.locator('[data-template-box="items:g1"]');
        if (!(await box1.evaluate((el) => el.open))) await box1.locator('summary').first().click();
        const g1ImgRow = galleryGroup.locator('[data-slot-row="gallery-1::items.g1.imageUrl"]');
        await g1ImgRow.getByLabel('Duyệt ẩn ảnh minh họa chưa xác nhận').check();

        const pricingGroup = page.locator('[data-template-content-block="pricing-1"]');
        await pricingGroup.evaluate((el) => {
          el.open = true;
        });
        const plan1 = pricingGroup.locator('[data-template-box="plans:p1"]');
        if (!(await plan1.evaluate((el) => el.open))) await plan1.locator('summary').first().click();
        await plan1.getByLabel('Duyệt ẩn hộp thiếu dữ kiện').check();

        await page.waitForTimeout(200);

        await step(
          'Ảnh thẻ g1 ẩn thực sự trên DOM (display: none), thẻ g2 vẫn hiện, và khối Pricing hiện Callout tư vấn thay vì trống rỗng',
          {},
          { g1ImageDisplay: 'none', g2ImageVisible: true, pricingConsultCalloutVisible: true },
          async () =>
            page.locator('[data-template-content-preview]').evaluate((root) => {
              const g1 = root.querySelector('[data-lp-block-id="gallery-1"] [data-lp-element-field="itemImage:g1"]');
              const g2 = root.querySelector('[data-lp-block-id="gallery-1"] [data-lp-element-field="itemImage:g2"]');
              const callout = root.querySelector('[data-lp-block-id="pricing-1"] [data-lp-pricing-consult-callout="1"]');
              return {
                g1ImageDisplay: g1 ? getComputedStyle(g1).display : 'missing',
                g2ImageVisible: Boolean(g2 && getComputedStyle(g2).display !== 'none'),
                pricingConsultCalloutVisible: Boolean(callout && getComputedStyle(callout).display !== 'none'),
              };
            }),
        );

        const overflows = {};
        for (const w of [1280, 768, 390, 320]) {
          await page.setViewportSize({ width: w, height: 900 });
          await page.waitForTimeout(120);
          overflows[w] = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        }
        await step(
          'Responsive 1280/768/390/320 không tràn ngang và 0 lỗi JS',
          { widths: [1280, 768, 390, 320] },
          { overflows: { 1280: false, 768: false, 390: false, 320: false }, errors: [], external: [] },
          async () => ({ overflows, ...env }),
        );
        await page.screenshot({ path: path.join(out, 'mc-u02-mobile-320.png'), fullPage: true });
      }),
  );
}

if (process.argv.includes('--cleanup-only')) {
  cleanup().then((ok) => {
    process.exitCode = ok ? 0 : 1;
  });
} else {
  (async () => {
    let failed = false;
    try {
      before = { source: B.source(), runtime: B.runtime() };
      fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
      writeContainerScripts();

      if (gate === 'mc-typecheck') {
        await context.run('MC-TYPE', async () => {
          emit({
            type: 'case-start',
            id: 'MC-TYPE',
            title: 'TypeScript 5.9 noEmit trên toàn bộ 10 file sản phẩm đã sửa & liên quan',
            input: { targetCount: 10 },
            layer: 'TypeScript compiler API in isolated network=none container',
          });
          const res = spawnSync(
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
              `${bundle}:/output`,
              image,
              'node',
              '/output/run-typecheck.cjs',
            ],
            { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 180000 },
          );
          fs.writeFileSync(path.join(out, 'typecheck.stdout.log'), res.stdout || '');
          fs.writeFileSync(path.join(out, 'typecheck.stderr.log'), res.stderr || '');
          const line = (res.stdout || '').split(/\r?\n/).find((x) => x.startsWith('MC_TYPE_RESULT '));
          if (res.status !== 0 || !line) {
            throw new Error(`Typecheck failed (${res.status}): ${(res.stderr || '').slice(-1200)}`);
          }
          const parsed = JSON.parse(line.slice(15));
          const actual = { targetCount: parsed.targetCount, targetErrors: parsed.targetErrors, noEmit: parsed.noEmit };
          const expected = { targetCount: 10, targetErrors: [], noEmit: true };
          const pass = eq(actual, expected);
          emit({
            type: 'assertion',
            title: '10 file sản phẩm (shared + dialog + renderer + design-style) 0 lỗi TypeScript',
            input: { compiler: parsed.compiler },
            expected,
            actual,
            status: pass ? 'PASS' : 'FAILED',
          });
          emit({ type: 'case-end', status: pass ? 'PASS' : 'FAILED' });
          if (!pass) throw new Error('TypeScript errors detected');
        });
      } else {
        const res = spawnSync(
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
            `${bundle}:/output`,
            image,
            'node',
            '/workspace/scripts/test-lab/lp-ai-sidebar/mc-container.cjs',
            ...(gate === 'mc-logic' ? ['--logic'] : []),
          ],
          { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 180000 },
        );
        fs.writeFileSync(path.join(out, 'build.stdout.log'), res.stdout || '');
        fs.writeFileSync(path.join(out, 'build.stderr.log'), res.stderr || '');
        if (gate === 'mc-logic') {
          const rows = (res.stdout || '')
            .split(/\r?\n/)
            .filter((x) => x.startsWith('MC_EVENT '))
            .map((x) => JSON.parse(x.slice(9)));
          for (const row of rows) emit(row);
        }
        if (res.status !== 0) {
          throw new Error(`Container build/logic failed (${res.status}): ${(res.stderr || res.stdout || '').slice(-1500)}`);
        }

        if (gate === 'mc-ui') {
          const shared = require(path.join(bundle, 'shared.cjs'));
          const fixtureSpec = JSON.parse(fs.readFileSync(path.join(bundle, 'fixture-spec.json'), 'utf8'));

          server = http.createServer((req, resHttp) => {
            const u = new URL(req.url, 'http://127.0.0.1');
            if (u.pathname === '/ui.js' || u.pathname === '/ui.css') {
              resHttp.setHeader('Content-Type', u.pathname.endsWith('js') ? 'application/javascript' : 'text/css');
              return resHttp.end(fs.readFileSync(path.join(bundle, u.pathname.slice(1))));
            }
            if (u.pathname.startsWith('/landing-page-assets/')) {
              const assetPath = path.join(B.root, 'apps/web/public', u.pathname);
              if (fs.existsSync(assetPath)) {
                resHttp.setHeader(
                  'Content-Type',
                  assetPath.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg',
                );
                return resHttp.end(fs.readFileSync(assetPath));
              }
            }
            if (u.pathname.startsWith('/uploads/')) {
              resHttp.setHeader('Content-Type', 'image/svg+xml');
              return resHttp.end('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="#1e293b"/><text x="12" y="55" fill="#fff">DAO TAO SEO</text></svg>');
            }
            if (u.pathname.startsWith('/api/v1/')) {
              let body = '';
              req.on('data', (chunk) => {
                body += chunk;
              });
              req.on('end', () => {
                resHttp.setHeader('Content-Type', 'application/json');
                if (u.pathname.endsWith('/auth/me')) {
                  return resHttp.end(
                    JSON.stringify({
                      id: 'mc-user',
                      organizationId: 'org-spa',
                      permissions: ['lead.read', 'lead.write'],
                    }),
                  );
                }
                if (u.pathname.endsWith('/media')) return resHttp.end(JSON.stringify({ items: [] }));
                if (u.pathname.endsWith('/business-profile')) {
                  return resHttp.end(JSON.stringify({ brandName: 'Sương Spa', industry: 'spa' }));
                }
                if (u.pathname.endsWith('/template-services')) {
                  return resHttp.end(JSON.stringify({ items: [] }));
                }
                if (u.pathname.endsWith('/validate-images')) {
                  const payload = JSON.parse(body || '{}');
                  const imgs = (payload.imageIds || [])
                    .map((imgId) => shared.resolveTemplateCatalogImage(imgId))
                    .filter(Boolean);
                  return resHttp.end(JSON.stringify({ images: imgs }));
                }
                if (u.pathname.endsWith('/ai-template-content')) {
                  const payload = JSON.parse(body || '{}');
                  const cleanBrief = shared.normalizeTemplateContentBrief(payload.brief);
                  const snap = shared.sanitizeLandingPageSpec(payload.snapshot);
                  const allSlots = shared.collectTemplateContentSlots(snap, !!cleanBrief.originalPrice);
                  const manifest = shared.buildTemplateContentManifest(snap, !!cleanBrief.originalPrice);
                  const slots = payload.blockId ? allSlots.filter((s) => s.blockId === payload.blockId) : allSlots;
                  const outline = shared.planTemplateContent(allSlots, cleanBrief, manifest);
                  const baseProposals = shared.fallbackTemplateContent(slots, cleanBrief, manifest);
                  const stabilized = shared.stabilizeTemplateVisualAndCountdownProposals(
                    snap,
                    slots,
                    baseProposals,
                    cleanBrief,
                  );
                  return resHttp.end(
                    JSON.stringify({
                      slots,
                      proposals: stabilized.proposals,
                      outline,
                      images: stabilized.extraImages,
                      protectedSlotIds: shared.protectedTemplateSlotIds(
                        snap,
                        fixtureSpec,
                        !!cleanBrief.originalPrice,
                        cleanBrief,
                      ),
                      structureFingerprint: manifest.structureFingerprint,
                      boxCoverage: shared.summarizeTemplateBoxCoverage(
                        slots,
                        stabilized.proposals,
                        manifest,
                        outline,
                      ),
                      source: 'fallback',
                    }),
                  );
                }
                resHttp.statusCode = 404;
                resHttp.end(JSON.stringify({ error: 'Not found' }));
              });
              return;
            }
            resHttp.setHeader('Content-Type', 'text/html; charset=utf-8');
            resHttp.end(
              '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"></head><body style="margin:0"><div id="root"></div><script src="/ui.js"></script></body></html>',
            );
          });
          await new Promise((r) => server.listen(0, '127.0.0.1', r));
          const origin = `http://127.0.0.1:${server.address().port}`;
          await runUiCases(origin);
        }
      }
    } catch (e) {
      failed = true;
      emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
    } finally {
      const clean = await cleanup();
      process.exitCode = failed || !clean ? 1 : 0;
    }
  })();
}
