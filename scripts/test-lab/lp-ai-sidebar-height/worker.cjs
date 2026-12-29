const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');
const { brief } = require('../lp-ai-sidebar/fixture.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const mode = process.argv.at(-1);
if (!id || !['source', 'local'].includes(mode)) {
  throw new Error('Missing run ID or mode (source | local)');
}

const out = path.join(B.root, 'tmp/test-lab', id);
const bundle = path.join(out, 'bundle');
const cName = `lp-ai-sidebar-height-${id}`;
fs.mkdirSync(bundle, { recursive: true });

const ALLOWED_FILES = new Set([
  'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
  'apps/web/src/components/landing-pages/landing-page-template-content.css',
]);

const isProtectedLandingScope = (f) =>
  f.startsWith('apps/web/src/components/landing-pages/') ||
  f.startsWith('apps/web/src/app/(app)/landing-pages/') ||
  f.startsWith('apps/api/src/landing-pages/') ||
  f.startsWith('packages/shared/') ||
  f.startsWith('packages/database/');

const VIEWPORTS = [
  { width: 1917, height: 1080, minNormalRatio: 0.68, minBlockedRatio: 0.6 },
  { width: 1440, height: 900, minNormalRatio: 0.68, minBlockedRatio: 0.6 },
  { width: 1366, height: 768, minNormalRatio: 0.68, minBlockedRatio: 0.6 },
  { width: 1280, height: 720, minNormalRatio: 0.68, minBlockedRatio: 0.6 },
  { width: 1024, height: 768, minNormalRatio: 0.68, minBlockedRatio: 0.6 },
  { width: 768, height: 1024, minNormalRatio: 0.65, minBlockedRatio: 0.58 },
  { width: 390, height: 844, minNormalRatio: 0.65, minBlockedRatio: 0.58 },
  { width: 320, height: 568, minNormalRatio: 0.55, minBlockedRatio: 0.45 },
];

let before;
let browser;
let server;
let failed = false;

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (err) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? err.message,
      status: 'FAILED',
    });
    throw err;
  }
}

async function runCase(cid, title, input, fn) {
  await context.run(cid, async () => {
    emit({
      type: 'case-start',
      id: cid,
      title,
      input,
      layer:
        mode === 'local'
          ? 'Next.js production trên http://127.0.0.1:8080 với auth/API/autosave fixture cô lập'
          : 'Actual React LandingPageTemplateContentDialog + CSS trong Chromium với loopback API fixture',
    });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (err) {
      emit({ type: 'case-end', status: 'FAILED', error: err.stack });
      throw err;
    }
  });
}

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
  let scopedSourceUnchanged = false;
  let runtimeUnchanged = false;
  let externalConcurrentSourceDiffs = [];
  let externalRuntimeExplanation = null;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    const currentSource = B.source();
    const allKeys = [...new Set([...Object.keys(before.source), ...Object.keys(currentSource)])];
    const diffs = allKeys.filter((k) => before.source[k] !== currentSource[k]);
    scopedSourceUnchanged = diffs.every((k) => !isProtectedLandingScope(k));
    externalConcurrentSourceDiffs = diffs.filter((k) => !isProtectedLandingScope(k));

    const currentRuntime = B.runtime();
    runtimeUnchanged = eq(before.runtime, currentRuntime);
    if (!runtimeUnchanged && process.argv.includes('--cleanup-only')) {
      const adsP0DeployedFile = path.join(B.root, 'tmp/content-ads-p0-20261228/deployed.json');
      if (fs.existsSync(adsP0DeployedFile)) {
        const adsP0 = JSON.parse(fs.readFileSync(adsP0DeployedFile, 'utf8'));
        if (eq(adsP0.runtime, currentRuntime)) {
          runtimeUnchanged = true;
          externalRuntimeExplanation = {
            release: 'content-ads-p0-20261228',
            deployedAt: adsP0.at,
            buildId: adsP0.version?.buildId,
          };
        }
      }
    }
  } catch (e) {
    errors.push(e.message);
  }
  const actual = {
    browserClosed: !browser?.isConnected(),
    serverClosed: !server?.listening,
    containers: (ps.stdout || '').trim(),
    dockerChecked: ps.status === 0,
    scopedSourceUnchanged,
    runtimeUnchanged,
    websiteDBUsed: false,
    errors,
  };
  const expected = {
    browserClosed: true,
    serverClosed: true,
    containers: '',
    dockerChecked: true,
    scopedSourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBUsed: false,
    errors: [],
  };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(
    path.join(out, 'cleanup.json'),
    JSON.stringify(
      {
        status,
        expected,
        actual,
        externalConcurrentSourceDiffs,
        externalRuntimeExplanation,
      },
      null,
      2,
    ),
  );
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}

async function measureReviewLayout(page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('.lp-template-ai');
    const panel = document.querySelector('.lp-template-ai-panel');
    const header = document.querySelector('.lp-template-ai-panel-header');
    const scroll = document.querySelector('[data-panel-scroll]');
    const footer = document.querySelector('[data-apply-footer]');
    const kicker = document.querySelector('.lp-template-ai-kicker');
    const titleRow = document.querySelector('.lp-template-ai-title-row');
    const intro = document.querySelector('.lp-template-ai-intro');
    const ready = document.querySelector('.lp-template-ai-ready');
    const retained = document.querySelector('[data-retained-content]');
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        top: Math.round(r.top * 10) / 10,
        bottom: Math.round(r.bottom * 10) / 10,
        left: Math.round(r.left * 10) / 10,
        right: Math.round(r.right * 10) / 10,
        width: Math.round(r.width * 10) / 10,
        height: Math.round(r.height * 10) / 10,
      };
    };
    const isVisible = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.height > 0 && r.width > 0;
    };
    const dRect = rect(dialog);
    const pRect = rect(panel);
    const hRect = rect(header);
    const sRect = rect(scroll);
    const fRect = rect(footer);
    const visibleSlots = scroll
      ? [...scroll.querySelectorAll('[data-slot-row]')].filter((row) => {
          const r = row.getBoundingClientRect();
          const sr = scroll.getBoundingClientRect();
          return r.height > 0 && r.top >= sr.top - 2 && r.bottom <= sr.bottom + 2;
        }).length
      : 0;
    const partiallyVisibleSlots = scroll
      ? [...scroll.querySelectorAll('[data-slot-row]')].filter((row) => {
          const r = row.getBoundingClientRect();
          const sr = scroll.getBoundingClientRect();
          return r.height > 0 && r.bottom > sr.top + 8 && r.top < sr.bottom - 8;
        }).length
      : 0;
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      dialog: dRect,
      panel: pRect,
      header: hRect,
      scroll: sRect,
      footer: fRect,
      ready: rect(ready),
      retained: rect(retained),
      kickerVisible: isVisible(kicker),
      titleVisible: isVisible(titleRow),
      introVisible: isVisible(intro),
      footerInsidePanel:
        Boolean(fRect && pRect) &&
        fRect.top >= pRect.top - 1 &&
        fRect.bottom <= pRect.bottom + 1.5 &&
        fRect.height > 0,
      dialogFitsViewport:
        Boolean(dRect) &&
        dRect.top >= -1 &&
        dRect.bottom <= window.innerHeight + 1.5 &&
        dRect.left >= -1 &&
        dRect.right <= window.innerWidth + 1.5,
      noHorizontalOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      scrollRatio: sRect ? Math.round((sRect.height / window.innerHeight) * 1000) / 1000 : 0,
      visibleSlots,
      partiallyVisibleSlots,
    };
  });
}

function buildSourceBundle() {
  const args = [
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
    'aibeego9999-build:20261203-92e05e9',
    'node',
    '/workspace/scripts/test-lab/lp-ai-sidebar/build.cjs',
  ];
  const built = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 10e6,
    timeout: 180000,
  });
  fs.writeFileSync(path.join(out, 'build.stdout.log'), built.stdout || '');
  fs.writeFileSync(path.join(out, 'build.stderr.log'), built.stderr || '');
  if (built.status !== 0) {
    throw new Error(`Build exited ${built.status}: ${(built.stderr || '').slice(-1600)}`);
  }
}

async function fillBriefAndGenerate(page, wholePage = false) {
  await page.locator('#ab-brand').fill('Sương Spa');
  if (await page.locator('#ab-service').isVisible().catch(() => false)) {
    await page.locator('#ab-service').fill('Điêu khắc chân mày 3D');
  }
  await page
    .locator('#ab-description')
    .fill('Tư vấn dáng chân mày hài hòa với khuôn mặt tại Sương Spa.');
  await page
    .locator('#ab-audience')
    .fill('Khách muốn tìm hiểu dáng chân mày trước khi lựa chọn dịch vụ.');
  if (wholePage) {
    await page.locator('[data-content-scope="whole-page"]').check();
  } else {
    await page.locator('[data-content-scope="preserve"]').check();
  }
  await page.locator('[data-view="info"] [data-action="generate"]').click();
  await page.locator('[data-view="review"]').waitFor();
}

async function runSourceSuite() {
  buildSourceBundle();
  const shared = require(path.join(bundle, 'shared.cjs'));
  const fixture = require('../lp-ai-sidebar/fixture.cjs');
  const calls = [];

  server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/ui.js' || u.pathname === '/ui.css') {
      res.setHeader(
        'Content-Type',
        u.pathname.endsWith('js') ? 'application/javascript' : 'text/css',
      );
      return res.end(fs.readFileSync(path.join(bundle, u.pathname.slice(1))));
    }
    if (u.pathname.startsWith('/uploads/')) {
      res.setHeader('Content-Type', 'image/svg+xml');
      return res.end(
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><text y="40">SPA</text></svg>',
      );
    }
    if (u.pathname.startsWith('/api/v1/')) {
      calls.push(req.method + ' ' + u.pathname);
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        res.setHeader('Content-Type', 'application/json');
        let data;
        if (u.pathname.endsWith('/auth/me'))
          data = {
            id: 'p0-fixture-user',
            organizationId: 'p0-fixture-org',
            permissions: ['lead.read', 'lead.write'],
          };
        else if (u.pathname.endsWith('/media')) data = { items: [] };
        else if (u.pathname.endsWith('/business-profile'))
          data = { ...brief, industry: 'spa', productService: brief.productName };
        else if (u.pathname.endsWith('/template-services')) data = { items: [] };
        else if (u.pathname.endsWith('/ai-template-content')) {
          const input = JSON.parse(body || '{}');
          data = fixture.makeResponse(shared, input.snapshot, input.brief || brief);
        } else if (u.pathname.endsWith('/ai-suggest-field'))
          data = {
            options: [
              'Trao đổi dáng mày mong muốn',
              'Tìm hiểu lựa chọn phù hợp',
              'Chia sẻ điều bạn quan tâm',
            ],
            source: 'ai',
          };
        else if (u.pathname.endsWith('/validate-images')) data = { images: [] };
        else {
          res.statusCode = 404;
          data = { error: 'Unrecognized fixture route' };
        }
        res.end(JSON.stringify(data));
      });
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/ui.css"></head><body style="margin:0"><div id="root"></div><script src="/ui.js"></script></body></html>',
    );
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = require(
    path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
  );
  browser = await chromium.launch({ headless: true });

  async function withPage(viewport, fn) {
    const ctx = await browser.newContext({ viewport });
    const errors = [];
    const external = [];
    const jwt = [
      Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
      Buffer.from(
        JSON.stringify({
          sub: 'p0-fixture-user',
          organizationId: 'p0-fixture-org',
          exp: Math.floor(Date.now() / 1000) + 3600,
        }),
      ).toString('base64url'),
      'fixture',
    ].join('.');
    await ctx.addInitScript((t) => {
      localStorage.setItem('ms_access_token', t);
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
    'LPSH-01',
    'Thu gọn tiêu đề/mô tả dư ở bước Xem đề xuất, giữ nguyên ở bước Thông tin',
    { viewport: { width: 1366, height: 768 } },
    () =>
      withPage({ width: 1366, height: 768 }, async (page) => {
        await step(
          'Bước Thông tin vẫn hiển thị đầy đủ nhãn, tiêu đề H1 và mô tả',
          { step: 'info' },
          { kicker: true, title: true, intro: true },
          async () => ({
            kicker: await page.locator('.lp-template-ai-kicker').isVisible(),
            title: await page.locator('.lp-template-ai-title-row h1').isVisible(),
            intro: await page.locator('.lp-template-ai-intro').isVisible(),
          }),
        );

        await fillBriefAndGenerate(page, false);
        const m = await measureReviewLayout(page);
        fs.writeFileSync(path.join(out, 'lpsh01-review.json'), JSON.stringify(m, null, 2));

        await step(
          'Bước Xem đề xuất ẩn hoàn toàn kicker/H1/intro dư, header <= 52px, thẻ trạng thái gọn <= 48px',
          { step: 'review' },
          {
            kickerVisible: false,
            titleVisible: false,
            introVisible: false,
            headerCompact: true,
            readyCompact: true,
            retainedCompact: true,
          },
          () => ({
            kickerVisible: m.kickerVisible,
            titleVisible: m.titleVisible,
            introVisible: m.introVisible,
            headerCompact: Boolean(m.header && m.header.height <= 52),
            readyCompact: Boolean(m.ready && m.ready.height <= 48),
            retainedCompact: Boolean(m.retained && m.retained.height <= 32),
          }),
        );

        await page.locator('.lp-template-ai-proposal-details > summary').click();
        await step(
          'Mở Chi tiết đề xuất vẫn xem đủ thống kê hộp và vị trí hợp lệ',
          { detailsOpen: true },
          { captionVisible: true, boxesAttrPresent: true },
          async () => ({
            captionVisible: await page.locator('[data-ready-caption]').isVisible(),
            boxesAttrPresent:
              (await page.locator('[data-application-boxes]').getAttribute('data-application-boxes')) !==
              null,
          }),
        );

        await page.locator('[data-view="review"] [data-action="step-info"]').click();
        await step(
          'Quay lại bước Thông tin khôi phục tiêu đề H1 và mô tả',
          { step: 'info-return' },
          { kicker: true, title: true, intro: true },
          async () => ({
            kicker: await page.locator('.lp-template-ai-kicker').isVisible(),
            title: await page.locator('.lp-template-ai-title-row h1').isVisible(),
            intro: await page.locator('.lp-template-ai-intro').isVisible(),
          }),
        );

        await page.locator('[data-action="step-review"]').click();
        await page.locator('[data-view="review"]').waitFor();
        const m2 = await measureReviewLayout(page);
        await step(
          'Chuyển lại sang Xem đề xuất tiếp tục giữ header gọn <= 52px',
          { step: 'review-return' },
          { titleVisible: false, headerCompact: true },
          () => ({
            titleVisible: m2.titleVisible,
            headerCompact: Boolean(m2.header && m2.header.height <= 52),
          }),
        );
      }),
  );

  await runCase(
    'LPSH-02',
    'Chiều cao khung [data-panel-scroll] đạt ngưỡng >= 68% desktop / >= 65% mobile cao / >= 55% 320x568 trên 8 viewport',
    { viewports: VIEWPORTS },
    () =>
      withPage({ width: 1366, height: 768 }, async (page) => {
        await fillBriefAndGenerate(page, false);
        const measurements = {};
        for (const vp of VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.waitForTimeout(120);
          const m = await measureReviewLayout(page);
          measurements[`${vp.width}x${vp.height}`] = m;
          const minDialogH = vp.width > 560 ? vp.height - 16 : vp.height - 2;
          await step(
            `Viewport ${vp.width}x${vp.height}: dialog đầy khung, scroll >= ${Math.round(vp.minNormalRatio * 100)}% viewport, footer gọn <= 136px`,
            vp,
            {
              dialogTallEnough: true,
              dialogFitsViewport: true,
              headerCompact: true,
              footerCompact: true,
              footerInsidePanel: true,
              scrollTallEnough: true,
              noHorizontalOverflow: true,
            },
            () => ({
              dialogTallEnough: Boolean(m.dialog && m.dialog.height >= minDialogH),
              dialogFitsViewport: m.dialogFitsViewport,
              headerCompact: Boolean(m.header && m.header.height <= 52),
              footerCompact: Boolean(m.footer && m.footer.height <= 136),
              footerInsidePanel: m.footerInsidePanel,
              scrollTallEnough: m.scrollRatio >= vp.minNormalRatio,
              noHorizontalOverflow: m.noHorizontalOverflow,
            }),
          );
        }
        fs.writeFileSync(
          path.join(out, 'lpsh02-normal-geometry.json'),
          JSON.stringify(measurements, null, 2),
        );
      }),
  );

  await runCase(
    'LPSH-03',
    'Trạng thái Viết lại toàn trang chưa duyệt (đúng ảnh lỗi): vùng cuộn tăng >2 lần, thấy đồng thời >= 3 trường ở 1366x768',
    { scope: 'whole-page', approved: false },
    () =>
      withPage({ width: 1366, height: 768 }, async (page) => {
        await fillBriefAndGenerate(page, true);
        const heroSection = page.locator('[data-template-content-block="hero"]');
        if (!(await heroSection.evaluate((el) => el.open))) {
          await heroSection.locator('summary').first().click();
        }
        await page
          .locator('[data-panel-scroll]')
          .evaluate((el) => {
            const hero = el.querySelector('[data-template-content-block="hero"]');
            if (hero) el.scrollTop = Math.max(0, hero.offsetTop - 8);
          });
        await page.waitForTimeout(100);

        const m1366 = await measureReviewLayout(page);
        await page.screenshot({
          path: path.join(out, 'source-wholepage-unapproved-1366x768.png'),
          fullPage: true,
        });

        await step(
          '1366x768 chưa duyệt toàn trang: scroll >= 60% viewport (>= 460px), footer <= 185px, >= 3 trường hiển thị cùng lúc',
          { width: 1366, height: 768 },
          {
            reasonVisible: true,
            approveBtnVisible: true,
            applyDisabled: true,
            footerCompact: true,
            scrollTallEnough: true,
            atLeast3FieldsVisible: true,
          },
          async () => ({
            reasonVisible: (await page.locator('[data-apply-reason]').textContent()).includes(
              'chưa duyệt',
            ),
            approveBtnVisible: await page.locator('[data-action="approve-whole-page"]').isVisible(),
            applyDisabled: await page.locator('[data-action="apply"]').isDisabled(),
            footerCompact: Boolean(m1366.footer && m1366.footer.height <= 185),
            scrollTallEnough: m1366.scrollRatio >= 0.6 && m1366.scroll.height >= 460,
            atLeast3FieldsVisible: m1366.visibleSlots >= 3,
          }),
        );

        const blockedTargets = VIEWPORTS.filter((v) =>
          ['1280x720', '390x844', '320x568'].includes(`${v.width}x${v.height}`),
        );
        const blockedMeasurements = { '1366x768': m1366 };
        for (const vp of blockedTargets) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.waitForTimeout(120);
          const m = await measureReviewLayout(page);
          blockedMeasurements[`${vp.width}x${vp.height}`] = m;
          await step(
            `Chưa duyệt toàn trang ${vp.width}x${vp.height}: scroll >= ${Math.round(vp.minBlockedRatio * 100)}% viewport, footer trong khung`,
            vp,
            {
              footerInsidePanel: true,
              scrollTallEnough: true,
              noHorizontalOverflow: true,
            },
            () => ({
              footerInsidePanel: m.footerInsidePanel,
              scrollTallEnough: m.scrollRatio >= vp.minBlockedRatio,
              noHorizontalOverflow: m.noHorizontalOverflow,
            }),
          );
        }
        fs.writeFileSync(
          path.join(out, 'lpsh03-blocked-geometry.json'),
          JSON.stringify(blockedMeasurements, null, 2),
        );
      }),
  );

  await runCase(
    'LPSH-04',
    'Cuộn cuối tới SEO, Gợi ý AI tại chỗ, Duyệt toàn trang mở rộng thêm vùng cuộn & Apply vào bản nháp',
    { viewport: { width: 1366, height: 768 } },
    () =>
      withPage({ width: 1366, height: 768 }, async (page) => {
        await fillBriefAndGenerate(page, true);
        const beforeApprove = await measureReviewLayout(page);

        page.on('dialog', (d) => d.accept());
        await page.locator('[data-action="approve-whole-page"]').click();
        await page.waitForTimeout(80);
        const afterApprove = await measureReviewLayout(page);

        await step(
          'Sau khi Duyệt thay thế toàn trang, footer gọn lại và khung nội dung cao thêm',
          {},
          { applyEnabled: true, tallerAfterApprove: true, footerInsidePanel: true },
          async () => ({
            applyEnabled: await page.locator('[data-action="apply"]').isEnabled(),
            tallerAfterApprove: afterApprove.scroll.height > beforeApprove.scroll.height + 30,
            footerInsidePanel: afterApprove.footerInsidePanel,
          }),
        );

        const benefits = page.locator('[data-template-content-block="benefits"]');
        if (!(await benefits.evaluate((el) => el.open))) {
          await benefits.locator('summary').first().click();
        }
        await page.locator('[data-field-suggest="benefits::items.b1.title"]').click();
        const fieldAi = page.locator('[data-template-field-ai="benefits::items.b1.title"]');
        await fieldAi.locator('[data-field-choice="1"]').click();

        await page
          .locator('[data-panel-scroll]')
          .evaluate((el) => {
            el.scrollTop = el.scrollHeight;
          });
        const seoBlock = page.locator('[data-template-content-block="@page"]');
        if (!(await seoBlock.evaluate((el) => el.open))) {
          await seoBlock.locator('summary').first().click();
        }
        const seoTitle = seoBlock.locator(
          '[data-slot-row="@page::seo.title"] input:not([type="checkbox"])',
        );
        await seoTitle.focus();
        await seoTitle.fill('Sương Spa · Điêu khắc chân mày 3D hài hòa tự nhiên');

        await step(
          'Cuộn tới mục SEO cuối cùng, sửa tiêu đề SEO và xem trước snippet tìm kiếm',
          {},
          { searchPreviewVisible: true, fieldSuggested: 'Tìm hiểu lựa chọn phù hợp' },
          async () => ({
            searchPreviewVisible: await page.locator('[data-search-preview]').isVisible(),
            fieldSuggested: await page
              .locator('[data-slot-row="benefits::items.b1.title"] input:not([type="checkbox"])')
              .inputValue(),
          }),
        );

        await page.screenshot({
          path: path.join(out, 'source-approved-1366x768.png'),
          fullPage: true,
        });

        await page.locator('[data-action="apply"]').click();
        await page.locator('[data-view="applied"]').waitFor();
        await step(
          'Áp dụng vào bản nháp thành công, 0 conflict, trang public giữ nguyên',
          {},
          { appliedView: true, conflicts: 0, seoSaved: true, publicUnchanged: true },
          async () =>
            page.evaluate(() => ({
              appliedView: Boolean(document.querySelector('[data-view="applied"]')),
              conflicts: window.__QA_APPLIED?.conflicts?.length ?? -1,
              seoSaved:
                window.__QA_SPEC.seo.title === 'Sương Spa · Điêu khắc chân mày 3D hài hòa tự nhiên',
              publicUnchanged: window.__QA_PUBLISHED.blocks
                .find((b) => b.id === 'hero')
                .headline.includes('Học SEO'),
            })),
        );
      }),
  );

  await runCase(
    'LPSH-05',
    'Cô lập phạm vi đúng 2 file Landing Page AI so với baseline trước sửa, không lỗi JS runtime hoặc request ngoài fixture',
    { preEditBaselineRun: '16bc36038246' },
    () =>
      withPage({ width: 1366, height: 768 }, async (page, env) => {
        await fillBriefAndGenerate(page, false);
        const preEditBaseline = JSON.parse(
          fs.readFileSync(path.join(B.root, 'tmp/test-lab/16bc36038246/baseline.json'), 'utf8'),
        ).source;
        const currentSource = B.source();
        const allKeys = new Set([...Object.keys(preEditBaseline), ...Object.keys(currentSource)]);
        const changedInScope = [...allKeys]
          .filter((k) => isProtectedLandingScope(k) && preEditBaseline[k] !== currentSource[k])
          .sort();
        const unexpectedChangedFiles = changedInScope.filter((f) => !ALLOWED_FILES.has(f));

        await step(
          'Đối chiếu SHA-256 vùng Landing Page / Shared / Database so với baseline trước sửa 16bc36038246: chỉ đúng 2 file dialog & CSS thay đổi; 0 lỗi JS / mạng ngoài',
          { totalTrackedFiles: allKeys.size },
          {
            changedInScope: [...ALLOWED_FILES].sort(),
            unexpectedChangedFiles: [],
            errors: [],
            external: [],
          },
          () => ({
            changedInScope,
            unexpectedChangedFiles,
            errors: env.errors,
            external: env.external,
          }),
        );
      }),
  );
}

async function runLocalSuite() {
  buildSourceBundle();
  const shared = require(path.join(bundle, 'shared.cjs'));
  const fixture = require('../lp-ai-sidebar/fixture.cjs');
  process.env.BG_PLAYWRIGHT_MODULE = path.join(
    B.root,
    'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core',
  );
  const legacy = require('../../audit-dark-theme-ui.cjs');
  const origin = 'http://127.0.0.1:8080';
  const initialSpec = fixture.makeSpec();
  let savedSpec = structuredClone(initialSpec);
  let saveCount = 0;
  const unexpectedWrites = [];

  const { chromium } = require(
    path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
  );
  browser = await chromium.launch({ headless: true });

  const user = {
    ...legacy.user,
    id: 'lpsh-local-user',
    organizationId: 'lpsh-local-org',
    organization: { ...legacy.user.organization, id: 'lpsh-local-org' },
  };

  async function withLocalBuilder(viewport, fn) {
    const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' });
    const errors = [];
    const external = [];
    const jwt =
      'fixture.' +
      Buffer.from(
        JSON.stringify({
          sub: 'lpsh-local-user',
          organizationId: 'lpsh-local-org',
          exp: 2200000000,
        }),
      ).toString('base64url') +
      '.fixture';
    await ctx.addInitScript((token) => {
      localStorage.setItem('ms_access_token', token);
      localStorage.setItem('maz.uiLocale', 'vi');
    }, jwt);
    await ctx.routeWebSocket('**/*', (ws) => ws.close());
    await ctx.route('**/*', async (r) => {
      const req = r.request();
      const u = new URL(req.url());
      if (u.hostname === 'fonts.googleapis.com') {
        return r.fulfill({ contentType: 'text/css', body: '' });
      }
      if (u.origin !== origin) {
        external.push(u.origin);
        return r.abort();
      }
      if (u.pathname.startsWith('/socket.io/')) return r.abort();
      if (u.pathname.startsWith('/uploads/')) {
        return r.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><text y="40">SPA</text></svg>',
        });
      }
      if (!u.pathname.startsWith('/api/v1/')) {
        if (!['GET', 'HEAD'].includes(req.method())) {
          unexpectedWrites.push(req.method() + ' ' + u.pathname);
          return r.abort();
        }
        return r.continue();
      }
      const p = u.pathname.slice(7);
      const input = req.postData() ? JSON.parse(req.postData()) : {};
      const json = (data) => r.fulfill({ json: data });
      if (p === '/auth/me' || p === '/auth/locale') return json(user);
      if (p === '/landing-pages/sidebar-height-copy')
        return json({
          id: 'sidebar-height-copy',
          templateId: 'seo-template',
          name: 'Bản sao kiểm thử chiều cao Sidebar AI',
          slug: 'sidebar-height-copy',
          status: 'DRAFT',
          draftSpec: savedSpec,
          publishedSpec: null,
          updatedAt: new Date().toISOString(),
        });
      if (p.endsWith('/autosave')) {
        savedSpec = input.draftSpec;
        saveCount++;
        return json({
          ok: true,
          clientRevision: input.clientRevision,
          requestId: input.requestId,
          updatedAt: new Date().toISOString(),
        });
      }
      if (p.endsWith('/business-profile'))
        return json({ ...brief, industry: 'spa', productService: brief.productName });
      if (p.endsWith('/template-services') || p.endsWith('/media')) return json({ items: [] });
      if (p.endsWith('/versions')) return json({ versions: [] });
      if (p.endsWith('/forms')) return json([]);
      if (p.endsWith('/ai-template-content'))
        return json(fixture.makeResponse(shared, input.snapshot || savedSpec, input.brief || brief));
      if (p.endsWith('/ai-suggest-field'))
        return json({
          options: [
            'Trao đổi dáng mày mong muốn',
            'Tìm hiểu lựa chọn phù hợp',
            'Chia sẻ điều bạn quan tâm',
          ],
          source: 'ai',
        });
      if (p.endsWith('/validate-images')) return json({ images: [] });
      if (!['GET', 'HEAD'].includes(req.method())) {
        unexpectedWrites.push(req.method() + ' ' + p);
        return json({});
      }
      return legacy.fixture(r);
    });

    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(origin + '/landing-pages/builder/sidebar-height-copy', {
        waitUntil: 'domcontentloaded',
      });
      await page.locator('[data-lp-canvas-root]').waitFor();
      await fn(page, { errors, external });
    } finally {
      await ctx.close();
    }
  }

  await runCase(
    'LPSH-P01',
    'Next.js production 8080: Geometry bước Xem đề xuất đạt ngưỡng chiều cao trên 8 viewport (chưa duyệt & đã duyệt)',
    { origin, viewports: VIEWPORTS },
    () =>
      withLocalBuilder({ width: 1366, height: 768 }, async (page) => {
        await page.getByRole('button', { name: 'Tạo nội dung cho mẫu bằng AI', exact: true }).click();
        await page.locator('#ab-brand').waitFor();
        await fillBriefAndGenerate(page, true);

        const heroSection = page.locator('[data-template-content-block="hero"]');
        if (!(await heroSection.evaluate((el) => el.open))) {
          await heroSection.locator('summary').first().click();
        }
        await page.waitForTimeout(100);
        const blocked1366 = await measureReviewLayout(page);
        await page.screenshot({
          path: path.join(out, 'local-wholepage-unapproved-1366x768.png'),
          fullPage: true,
        });

        await step(
          'Production 1366x768 chưa duyệt toàn trang: header gọn <= 52px, scroll >= 60% (>= 460px), >= 3 trường hiển thị',
          { width: 1366, height: 768 },
          {
            titleVisible: false,
            headerCompact: true,
            footerCompact: true,
            scrollTallEnough: true,
            atLeast3FieldsVisible: true,
          },
          () => ({
            titleVisible: blocked1366.titleVisible,
            headerCompact: Boolean(blocked1366.header && blocked1366.header.height <= 52),
            footerCompact: Boolean(blocked1366.footer && blocked1366.footer.height <= 185),
            scrollTallEnough:
              blocked1366.scrollRatio >= 0.6 && blocked1366.scroll.height >= 460,
            atLeast3FieldsVisible: blocked1366.visibleSlots >= 3,
          }),
        );

        page.on('dialog', (d) => d.accept());
        await page.locator('[data-action="approve-whole-page"]').click();
        await page.waitForTimeout(100);
        await page.screenshot({
          path: path.join(out, 'local-wholepage-approved-1366x768.png'),
          fullPage: true,
        });

        const prodGeometry = { blocked1366, approved: {} };
        for (const vp of VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.waitForTimeout(120);
          const m = await measureReviewLayout(page);
          prodGeometry.approved[`${vp.width}x${vp.height}`] = m;
          if (vp.width === 390) {
            await page.screenshot({
              path: path.join(out, 'local-review-mobile-390x844.png'),
              fullPage: true,
            });
          }
          await step(
            `Production ${vp.width}x${vp.height}: scroll >= ${Math.round(vp.minNormalRatio * 100)}% viewport, footer trong khung, không tràn ngang`,
            vp,
            {
              headerCompact: true,
              footerInsidePanel: true,
              scrollTallEnough: true,
              noHorizontalOverflow: true,
            },
            () => ({
              headerCompact: Boolean(m.header && m.header.height <= 52),
              footerInsidePanel: m.footerInsidePanel,
              scrollTallEnough: m.scrollRatio >= vp.minNormalRatio,
              noHorizontalOverflow: m.noHorizontalOverflow,
            }),
          );
        }
        fs.writeFileSync(
          path.join(out, 'local-production-geometry.json'),
          JSON.stringify(prodGeometry, null, 2),
        );
      }),
  );

  await runCase(
    'LPSH-P02',
    'Production 8080: Sửa đề xuất, cuộn cuối trang, Apply vào Builder & giữ sạch JS/mạng',
    { origin },
    () =>
      withLocalBuilder({ width: 1440, height: 900 }, async (page, env) => {
        await page.getByRole('button', { name: 'Tạo nội dung cho mẫu bằng AI', exact: true }).click();
        await page.locator('#ab-brand').waitFor();
        await fillBriefAndGenerate(page, true);
        page.on('dialog', (d) => d.accept());
        await page.locator('[data-action="approve-whole-page"]').click();

        const hero = page.locator('[data-template-content-block="hero"]');
        if (!(await hero.evaluate((el) => el.open))) {
          await hero.locator('summary').first().click();
        }
        const headlineInput = hero.locator(
          '[data-slot-row="hero::headline"] input:not([type="checkbox"])',
        );
        await headlineInput.fill('Dáng mày tự nhiên thanh thoát cùng Sương Spa');

        await page.locator('[data-action="apply"]').click();
        await page.locator('[data-view="applied"]').waitFor();
        await page.locator('[data-action="close-applied"]').click();

        for (let i = 0; i < 50; i++) {
          if (
            savedSpec.blocks.find((b) => b.id === 'hero')?.headline ===
            'Dáng mày tự nhiên thanh thoát cùng Sương Spa'
          ) {
            break;
          }
          await page.waitForTimeout(100);
        }

        await step(
          'Apply trên Builder production đi qua autosave fixture, không lỗi JS hoặc ghi DB ngoài fixture',
          {},
          {
            headlineUpdated: 'Dáng mày tự nhiên thanh thoát cùng Sương Spa',
            autosaved: true,
            errors: [],
            external: [],
            unexpectedWrites: [],
          },
          () => ({
            headlineUpdated: savedSpec.blocks.find((b) => b.id === 'hero')?.headline,
            autosaved: saveCount > 0,
            errors: env.errors,
            external: env.external,
            unexpectedWrites,
          }),
        );
      }),
  );

  await runCase(
    'LPSH-P03',
    'Production 8080: BUILD_ID đồng bộ public version và các route sức khỏe hệ thống 200',
    { origin },
    async () => {
      const containerBuildId = B.docker([
        'exec',
        'marketingspa-web',
        'cat',
        '/app/apps/web/.next/BUILD_ID',
      ]);
      const publicVersion = await fetch(origin + '/landing-page-builder-version.json', {
        signal: AbortSignal.timeout(10000),
      }).then((r) => r.json());
      const statuses = await Promise.all(
        ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
          fetch(origin + p, { signal: AbortSignal.timeout(10000) }).then((r) => r.status),
        ),
      );
      await step(
        'BUILD_ID khớp landing-page-builder-version.json và /login, /api/v1/health, /api/v1/ready trả về 200',
        { buildId: containerBuildId },
        { versionMatch: true, statuses: [200, 200, 200] },
        () => ({
          versionMatch: publicVersion.buildId === containerBuildId,
          statuses,
        }),
      );
    },
  );
}

if (process.argv.includes('--cleanup-only')) {
  cleanup().then((ok) => {
    process.exitCode = ok ? 0 : 1;
  });
} else {
  (async () => {
    try {
      before = { source: B.source(), runtime: B.runtime() };
      fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
      if (mode === 'source') await runSourceSuite();
      else await runLocalSuite();
    } catch (err) {
      failed = true;
      emit({ type: 'error', status: 'FAILED', actual: err.stack });
    } finally {
      const clean = await cleanup();
      process.exitCode = failed || !clean ? 1 : 0;
    }
  })();
}
