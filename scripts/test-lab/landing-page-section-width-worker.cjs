const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const { context, emit } = require(path.join(root, 'scripts/test-lab/events.cjs'));
const id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);

const origin = 'http://127.0.0.1:8080';
const outDir = path.join(root, 'tmp/test-lab', id);
fs.mkdirSync(outDir, { recursive: true });

const deployDir = path.join(root, 'tmp/landing-section-width-local-20261221');
const deployment = JSON.parse(fs.readFileSync(path.join(deployDir, 'deployment.json'), 'utf8'));
const release = JSON.parse(fs.readFileSync(path.join(deployDir, 'release.json'), 'utf8'));

const contexts = new Set();
let browser;
let failed = false;

const docker = (args) => {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 60000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (r.error || r.status !== 0) {
    throw Error('Docker ' + args[0] + ' failed: ' + (r.stderr || r.stdout || r.error?.message));
  }
  return r.stdout.trim();
};

const inspect = (name) => JSON.parse(docker(['inspect', name]))[0];
function baseline() {
  return deployment.containers.map((c) => {
    const n = inspect(c.name);
    return {
      name: c.name,
      id: n.Id,
      image: n.Image,
      mounts: n.Mounts.map((m) => ({
        Type: m.Type,
        Source: m.Source,
        Destination: m.Destination,
        RW: m.RW,
      })).sort((a, b) => a.Destination.localeCompare(b.Destination)),
    };
  });
}

const before = baseline();
fs.writeFileSync(path.join(outDir, 'runtime-baseline.json'), JSON.stringify(before, null, 2));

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

async function runCase(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer:
        'Deployed Next.js production bundle at localhost:8080; isolated browser API/auth/media fixture (no DB writes)',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e.stack;
      for (const c of contexts) {
        for (const p of c.pages()) {
          await p
            .screenshot({ path: path.join(outDir, 'failure-' + caseId + '.png') })
            .catch(() => {});
        }
      }
    } finally {
      for (const c of contexts) await c.close();
      contexts.clear();
      const remaining = browser?.contexts().length || 0;
      if (remaining) {
        failed = true;
        error ||= 'Browser contexts remain';
      }
      emit({
        type: 'teardown-case',
        status: remaining ? 'FAILED' : 'PASS',
        expected: 0,
        actual: remaining,
      });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error });
  });
}

const pwPath = (() => {
  const pnpmDir = path.join(root, 'node_modules/.pnpm');
  if (fs.existsSync(pnpmDir)) {
    for (const d of fs.readdirSync(pnpmDir)) {
      if (d.startsWith('playwright-core@')) {
        return path.join(pnpmDir, d, 'node_modules/playwright-core');
      }
    }
  }
  return path.join(root, 'tmp/overview-qa-tools/node_modules/playwright');
})();

process.env.BG_PLAYWRIGHT_MODULE = pwPath;
const legacy = require(path.join(root, 'scripts/audit-dark-theme-ui.cjs'));

const SVG_SQUARE = `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="700" viewBox="0 0 700 700"><rect width="700" height="700" fill="#0f172a"/><circle cx="350" cy="350" r="280" fill="#0284c7" stroke="#f8fafc" stroke-width="24"/><text x="350" y="385" font-family="Arial,sans-serif" font-size="120" font-weight="900" fill="#ffffff" text-anchor="middle">1:1</text></svg>`;
const SQUARE_URL = '/uploads/public/qa-fixtures/align-square.svg';

function buildAlignmentSpec() {
  return {
    version: 1,
    theme: 'PREMIUM',
    meta: {
      layout: 'classic',
      category: 'agency',
      designFamily: 'conversion',
      conversionGoal: 'contact',
      rendererVersion: 'agency-portfolio-v2',
      goldStandard: 'dark-direct',
    },
    themeTokens: { primary: '#ff6b00', surface: '#0c1926', text: '#f2f7f8' },
    blocks: [
      {
        id: 'header_align',
        type: 'Header',
        enabled: true,
        background: '#0c1926',
        headline: 'Studio Sáng tạo',
        body: 'Dịch vụ|Lợi ích|Dự án|Quy trình|Bảng giá|Hỏi đáp',
        ctaLabel: 'Trao đổi dự án',
        ctaUrl: '#lead_in_hdr',
        style: {
          padding: '18px 0',
          minHeight: '620px',
          lpRows: [
            {
              id: 'row_hdr_align',
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_h1', spanDesktop: 4 },
                { id: 'col_h2', spanDesktop: 4 },
                { id: 'col_h3', spanDesktop: 4 },
              ],
            },
          ],
        },
      },
      {
        id: 'lead_in_hdr',
        type: 'LeadForm',
        enabled: true,
        background: '#1c1917',
        headline: 'ĐĂNG KÝ THÀNH VIÊN',
        submitLabel: 'SIGN UP',
        fields: [
          { name: 'name', label: 'NAME', type: 'text', required: true },
          { name: 'email', label: 'EMAIL', type: 'email', required: true },
        ],
        sectionPlacement: {
          sectionId: 'header_align',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_hdr_align', c: 1, colId: 'col_h2' },
        },
      },
      {
        id: 'gallery_in_hdr',
        type: 'Gallery',
        enabled: true,
        spacing: 'none',
        variant: 'default',
        headline: 'Gallery',
        subheadline: '',
        items: [
          {
            id: 'it_hdr_g1',
            title: 'Dự án mẫu',
            description: 'Mô tả ngắn',
            imageUrl: SQUARE_URL,
            imageStyle: { alt: 'Square' },
          },
        ],
        sectionPlacement: {
          sectionId: 'header_align',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_hdr_align', c: 2, colId: 'col_h3' },
        },
      },
      {
        id: 'benefits_align',
        type: 'Benefits',
        enabled: true,
        background: '#f8fafc',
        headline: 'Lợi ích chứa nút và form con',
        items: [],
        style: {
          lpRows: [
            {
              id: 'row_ben_align',
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_b1', spanDesktop: 6 },
                { id: 'col_b2', spanDesktop: 6 },
              ],
            },
          ],
        },
      },
      {
        id: 'btn_in_benefits',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        headline: '',
        subheadline: '',
        body: '',
        ctaLabel: 'Nút con trong cột',
        ctaUrl: '#header_align',
        sectionPlacement: {
          sectionId: 'benefits_align',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_ben_align', c: 0, colId: 'col_b1' },
        },
      },
      {
        id: 'form_in_benefits',
        type: 'LeadForm',
        enabled: true,
        headline: 'Form con trong Benefits',
        submitLabel: 'Gửi',
        fields: [{ name: 'phone', label: 'SĐT', type: 'tel', required: true }],
        sectionPlacement: {
          sectionId: 'benefits_align',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_ben_align', c: 1, colId: 'col_b2' },
        },
      },
      {
        id: 'standalone_btn',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        headline: '',
        subheadline: '',
        body: '',
        ctaLabel: 'Nút độc lập cấp trang',
        ctaUrl: '#header_align',
      },
    ],
  };
}

function buildClassicButtonRegressionSpec() {
  return {
    version: 1,
    theme: 'PREMIUM',
    meta: {
      layout: 'classic',
      designFamily: 'conversion',
      conversionGoal: 'contact',
    },
    themeTokens: { primary: '#ff6b00', surface: '#0c1926', text: '#f2f7f8' },
    blocks: [
      {
        id: 'classic_hdr',
        type: 'Header',
        enabled: true,
        background: '#0c1926',
        headline: 'Header Classic',
        ctaLabel: 'Liên hệ',
        ctaUrl: '#standalone_btn',
        style: {
          lpRows: [
            {
              id: 'row_classic_hdr',
              mode: 'grid12',
              gapX: 16,
              gapY: 12,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [{ id: 'col_ch1', spanDesktop: 12 }],
            },
          ],
        },
      },
      {
        id: 'child_btn_in_classic_hdr',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        headline: '',
        subheadline: '',
        body: '',
        ctaLabel: 'Nút con trong Header classic',
        ctaUrl: '#standalone_btn',
        sectionPlacement: {
          sectionId: 'classic_hdr',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_classic_hdr', c: 0, colId: 'col_ch1' },
        },
      },
      {
        id: 'standalone_btn',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        headline: '',
        subheadline: '',
        body: '',
        ctaLabel: 'Nút độc lập cấp trang',
        ctaUrl: '#classic_hdr',
      },
    ],
  };
}

async function openHarness(specOverride = null, viewport = { width: 1440, height: 900 }) {
  const c = await browser.newContext({
    viewport,
    locale: 'vi-VN',
    serviceWorkers: 'block',
  });
  contexts.add(c);
  await c.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa-sec-w', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  const spec = specOverride || buildAlignmentSpec();
  await c.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname === SQUARE_URL) {
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_SQUARE });
    }
    if (u.pathname.startsWith('/api/v1/')) {
      const p = u.pathname.slice('/api/v1'.length);
      if (p.startsWith('/landing-pages/public/')) return route.continue();
      if (p === '/auth/me' || p === '/auth/locale') {
        return route.fulfill({ json: { ...legacy.user, role: 'SUPER_ADMIN' } });
      }
      if (p === '/landing-pages/qa-sec-width') {
        return route.fulfill({
          json: {
            id: 'qa-sec-width',
            name: 'Section Width Alignment QA',
            slug: 'section-width-alignment-qa',
            status: 'DRAFT',
            draftSpec: spec,
            spec: null,
            versions: [],
          },
        });
      }
      if (p.endsWith('/autosave')) return route.fulfill({ json: { ok: true, clientRevision: 2 } });
      if (p.endsWith('/versions')) return route.fulfill({ json: { versions: [] } });
      if (p.endsWith('/forms')) return route.fulfill({ json: [] });
      return legacy.fixture(route);
    }
    return route.continue();
  });
  const page = await c.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  await page.goto(origin + '/landing-pages/builder/qa-sec-width', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-lp-canvas-root]', { timeout: 25000 });
  if (!specOverride) {
    await page.waitForSelector('[data-lp-section-row="row_hdr_align"]', { timeout: 25000 });
    await page.waitForFunction(() => {
      const img = document.querySelector('[data-lp-block-id="gallery_in_hdr"] img');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    }, { timeout: 10000 });
  } else {
    await page.waitForSelector('[data-lp-block-id="standalone_btn"]', { timeout: 25000 });
  }
  await page.waitForTimeout(600);
  return { page, pageErrors };
}

(async () => {
  const { chromium } = require(pwPath);
  const exe = (() => {
    const base = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
    const dirs = fs.readdirSync(base).filter((d) => d.startsWith('chromium-')).sort().reverse();
    for (const d of dirs) {
      const p = path.join(base, d, 'chrome-win64', 'chrome.exe');
      if (fs.existsSync(p)) return p;
    }
    return undefined;
  })();
  browser = await chromium.launch({ executablePath: exe, headless: true });

  await runCase(
    'LPB-ALIGN-01',
    'Header chứa LeadForm + Gallery trong Row 3 cột vẫn phủ 100% chiều rộng canvas ở chế độ Sửa (không bị co w-fit lệch trái)',
    { viewport: '1440x900', host: 'header_align', children: ['lead_in_hdr', 'gallery_in_hdr'] },
    async () => {
      const { page, pageErrors } = await openHarness();
      await page.screenshot({ path: path.join(outDir, 'header-full-width-edit.png') });

      await step(
        'Header shell phủ 100% canvas root, không có data-lp-button-shell/w-fit, Row 3 cột rộng đầy đủ và ảnh Gallery giữ đúng tỷ lệ 1:1',
        { hostId: 'header_align' },
        {
          headerMatchesRootWidth: true,
          headerHasNoWFit: true,
          headerNotButtonShell: true,
          headerBgHitPresent: true,
          rowMatchesRootWidth: true,
          gallerySquareRatioPreserved: true,
          pageErrorCount: 0,
        },
        async () =>
          page.evaluate((errCount) => {
            const rootW = Number.parseFloat(
              getComputedStyle(document.querySelector('[data-lp-canvas-root]')).width,
            );
            const hdrShell = document.querySelector('[data-lp-section-chrome="1"][data-lp-block-id="header_align"]');
            const hdrW = Number.parseFloat(getComputedStyle(hdrShell).width);
            const row = document.querySelector('[data-lp-section-row="row_hdr_align"]');
            const rowW = Number.parseFloat(getComputedStyle(row).width);
            const img = document.querySelector('[data-lp-block-id="gallery_in_hdr"] img');
            const ir = img.getBoundingClientRect();
            const ratioErr = Math.abs(ir.width / ir.height - 1);
            return {
              headerMatchesRootWidth: Math.abs(hdrW - rootW) <= 2,
              headerHasNoWFit: !hdrShell.className.includes('w-fit'),
              headerNotButtonShell: hdrShell.getAttribute('data-lp-button-shell') === null,
              headerBgHitPresent: Boolean(hdrShell.querySelector(':scope > [data-lp-section-bg-hit="1"]')),
              rowMatchesRootWidth: Math.abs(rowW - rootW) <= 4,
              gallerySquareRatioPreserved: ratioErr <= 0.03,
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-ALIGN-02',
    'Section Benefits chứa Button con + LeadForm con trong Row vẫn giữ 100% chiều rộng, không bị co về bên trái',
    { host: 'benefits_align', children: ['btn_in_benefits', 'form_in_benefits'] },
    async () => {
      const { page, pageErrors } = await openHarness();
      await step(
        'Benefits shell không bị gắn buttonLike/w-fit bởi nút con hay form con bên trong',
        { hostId: 'benefits_align' },
        {
          benefitsMatchesRootWidth: true,
          benefitsHasNoWFit: true,
          benefitsNotButtonShell: true,
          pageErrorCount: 0,
        },
        async () =>
          page.evaluate((errCount) => {
            const rootW = Number.parseFloat(
              getComputedStyle(document.querySelector('[data-lp-canvas-root]')).width,
            );
            const ben = document.querySelector('[data-lp-section-chrome="1"][data-lp-block-id="benefits_align"]');
            const benW = Number.parseFloat(getComputedStyle(ben).width);
            return {
              benefitsMatchesRootWidth: Math.abs(benW - rootW) <= 2,
              benefitsHasNoWFit: !ben.className.includes('w-fit'),
              benefitsNotButtonShell: ben.getAttribute('data-lp-button-shell') === null,
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-ALIGN-03',
    'Chống hồi quy (classic renderer): Nút CTA độc lập cấp trang giữ compact shell (w-fit), còn Header chứa nút con vẫn rộng 100%',
    { renderer: 'classic', standaloneButton: 'standalone_btn', hostWithChildBtn: 'classic_hdr' },
    async () => {
      const { page, pageErrors } = await openHarness(buildClassicButtonRegressionSpec());
      await step(
        'standalone_btn giữ đúng buttonLike=true (w-fit) trong khi classic_hdr chứa nút con vẫn phủ 100% canvas',
        { blockId: 'standalone_btn', hostId: 'classic_hdr' },
        {
          buttonShell: '1',
          hasWFit: true,
          narrowerThanCanvas: true,
          classicHeaderMatchesRootWidth: true,
          classicHeaderNotButtonShell: true,
          pageErrorCount: 0,
        },
        async () =>
          page.evaluate((errCount) => {
            const rootW = Number.parseFloat(
              getComputedStyle(document.querySelector('[data-lp-canvas-root]')).width,
            );
            const btnShell = document.querySelector('[data-lp-section-chrome="1"][data-lp-block-id="standalone_btn"]');
            const btnW = Number.parseFloat(getComputedStyle(btnShell).width);
            const hdrShell = document.querySelector('[data-lp-section-chrome="1"][data-lp-block-id="classic_hdr"]');
            const hdrW = Number.parseFloat(getComputedStyle(hdrShell).width);
            return {
              buttonShell: btnShell.getAttribute('data-lp-button-shell'),
              hasWFit: btnShell.className.includes('w-fit'),
              narrowerThanCanvas: btnW < rootW * 0.5,
              classicHeaderMatchesRootWidth: Math.abs(hdrW - rootW) <= 2,
              classicHeaderNotButtonShell: hdrShell.getAttribute('data-lp-button-shell') === null,
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-ALIGN-04',
    'Đối chiếu chiều rộng Sửa vs Xem trước khớp 100% và xác nhận bản deploy localhost:8080',
    { origin, expectedBuildId: release.buildId },
    async () => {
      const { page, pageErrors } = await openHarness();
      const editHeaderRatio = await page.evaluate(() => {
        const rootW = Number.parseFloat(
          getComputedStyle(document.querySelector('[data-lp-canvas-root]')).width,
        );
        const hdrW = Number.parseFloat(
          getComputedStyle(
            document.querySelector('[data-lp-section-chrome="1"][data-lp-block-id="header_align"]'),
          ).width,
        );
        return Math.round((hdrW / rootW) * 1000) / 1000;
      });
      await page.locator('[data-lp-preview-switch]').first().click();
      await page.waitForSelector('[data-lp-preview-shell="1"]', { timeout: 10000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(outDir, 'header-full-width-preview.png') });
      const previewHeaderRatio = await page.evaluate(() => {
        const rootW = Number.parseFloat(
          getComputedStyle(document.querySelector('[data-lp-preview-shell="1"] [data-lp-canvas-root]')).width,
        );
        const hdrW = Number.parseFloat(
          getComputedStyle(
            document.querySelector('[data-lp-preview-shell="1"] [data-lp-block-id="header_align"]'),
          ).width,
        );
        return Math.round((hdrW / rootW) * 1000) / 1000;
      });

      await step(
        'Tỷ lệ chiều rộng Header trong Sửa và Xem trước đều là 1.000 và bản deploy localhost:8080 khỏe mạnh',
        { origin },
        {
          editFullWidth: true,
          previewFullWidth: true,
          webImageMatches: true,
          loginStatus: 200,
          healthStatus: 200,
          versionBuildIdMatches: true,
          pageErrorCount: 0,
        },
        async () => {
          const webImage = inspect('marketingspa-web').Image;
          const [login, health, ver] = await Promise.all([
            fetch(origin + '/login', { cache: 'no-store' }),
            fetch(origin + '/api/v1/health', { cache: 'no-store' }),
            fetch(origin + '/landing-page-builder-version.json', { cache: 'no-store' }),
          ]);
          const verJson = await ver.json();
          return {
            editFullWidth: Math.abs(editHeaderRatio - 1) <= 0.01,
            previewFullWidth: Math.abs(previewHeaderRatio - 1) <= 0.01,
            webImageMatches: webImage === release.builds.web.imageId,
            loginStatus: login.status,
            healthStatus: health.status,
            versionBuildIdMatches: verJson.buildId === release.buildId,
            pageErrorCount: pageErrors.length,
          };
        },
      );
    },
  );

  let cleanupError;
  let after;
  try {
    await browser?.close();
    after = baseline();
    assert.deepEqual(after, before);
  } catch (e) {
    cleanupError = e.message;
  }
  const cleanupStatus = cleanupError ? 'FAILED' : 'PASS';
  emit({
    type: 'cleanup',
    status: cleanupStatus,
    expected: { browserClosed: true, runtimeBaselineUnchanged: true },
    actual: {
      browserClosed: !cleanupError,
      runtimeBaselineUnchanged: Boolean(after && JSON.stringify(after) === JSON.stringify(before)),
      error: cleanupError || null,
    },
  });
  process.exitCode = failed || cleanupStatus !== 'PASS' ? 1 : 0;
})().catch(async (e) => {
  try {
    await browser?.close();
  } catch {}
  emit({ type: 'error', status: 'FAILED', message: e.stack });
  emit({
    type: 'cleanup',
    status: 'FAILED',
    expected: { browserClosed: true },
    actual: { error: e.message },
  });
  process.exitCode = 1;
});
