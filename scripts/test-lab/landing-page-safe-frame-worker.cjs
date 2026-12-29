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

const deployDir = path.join(root, 'tmp/landing-safe-frame-local-20261221');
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
const SQUARE_URL = '/uploads/public/qa-fixtures/safe-frame-square.svg';

function buildSafeFrameSpec() {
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
        id: 'hdr_sf',
        type: 'Header',
        enabled: true,
        background: '#0c1926',
        headline: 'Studio Sáng tạo',
        body: 'Dịch vụ|Lợi ích|Dự án|Quy trình|Bảng giá|Hỏi đáp',
        ctaLabel: 'Trao đổi dự án',
        ctaUrl: '#hero_sf',
        style: {
          padding: '18px 0',
          lpRows: [
            {
              id: 'row_hdr_sf',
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
        id: 'lead_hdr_sf',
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
          sectionId: 'hdr_sf',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_hdr_sf', c: 1, colId: 'col_h2' },
        },
      },
      {
        id: 'hero_sf',
        type: 'Hero',
        enabled: true,
        background: '#0c1926',
        headline: 'Hero chia cột đa cấp',
        subheadline: 'Kiểm chứng Row cha và Row con nằm gọn trong vùng ngăn 1200px',
        ctaLabel: 'Khám phá',
        style: {
          lpRows: [
            {
              id: 'row_hero_outer',
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_ho1', spanDesktop: 6 },
                { id: 'col_ho2', spanDesktop: 6 },
              ],
            },
            {
              id: 'row_hero_lvl1',
              parentColId: 'col_ho2',
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_hl1_a', spanDesktop: 6 },
                { id: 'col_hl1_b', spanDesktop: 6 },
              ],
            },
            {
              id: 'row_hero_lvl2',
              parentColId: 'col_hl1_a',
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_hl2_a', spanDesktop: 6 },
                { id: 'col_hl2_b', spanDesktop: 6 },
              ],
            },
          ],
        },
      },
      {
        id: 'gal_ho1',
        type: 'Gallery',
        enabled: true,
        spacing: 'none',
        headline: 'Gallery Trái',
        items: [{ id: 'g1', title: 'Item 1', description: 'Mô tả', imageUrl: SQUARE_URL }],
        sectionPlacement: {
          sectionId: 'hero_sf',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_hero_outer', c: 0, colId: 'col_ho1' },
        },
      },
      {
        id: 'gal_hl2_a',
        type: 'Gallery',
        enabled: true,
        spacing: 'none',
        headline: 'Gallery Con',
        items: [{ id: 'g2', title: 'Item 2', description: 'Mô tả', imageUrl: SQUARE_URL }],
        sectionPlacement: {
          sectionId: 'hero_sf',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_hero_lvl2', c: 0, colId: 'col_hl2_a' },
        },
      },
      {
        id: 'gal_hl1_b',
        type: 'Gallery',
        enabled: true,
        spacing: 'none',
        headline: 'Gallery Phải',
        items: [{ id: 'g3', title: 'Item 3', description: 'Mô tả', imageUrl: SQUARE_URL }],
        sectionPlacement: {
          sectionId: 'hero_sf',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_hero_lvl1', c: 1, colId: 'col_hl1_b' },
        },
      },
      {
        id: 'sec_direct_el',
        type: 'Benefits',
        enabled: true,
        background: '#111827',
        headline: 'Section chứa phần tử trực tiếp',
        items: [],
      },
      {
        id: 'gal_direct_el',
        type: 'Gallery',
        enabled: true,
        spacing: 'none',
        headline: 'Gallery chèn trực tiếp không Row',
        items: [{ id: 'gd1', title: 'Direct', description: 'Mô tả', imageUrl: SQUARE_URL }],
        sectionPlacement: {
          sectionId: 'sec_direct_el',
          anchor: { kind: 'end' },
          edge: 'after',
        },
      },
      {
        id: 'sec_full_row',
        type: 'Benefits',
        enabled: true,
        background: '#0f172a',
        headline: 'Section có Row chủ động chọn Tràn viền',
        items: [],
        style: {
          lpRows: [
            {
              id: 'row_explicit_full',
              mode: 'grid12',
              widthMode: 'full',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_f1', spanDesktop: 6 },
                { id: 'col_f2', spanDesktop: 6 },
              ],
            },
          ],
        },
      },
    ],
  };
}

async function openHarness(viewport = { width: 1440, height: 900 }) {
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
        btoa(JSON.stringify({ sub: 'qa-safe-frame', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  const spec = buildSafeFrameSpec();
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
      if (p === '/landing-pages/qa-safe-frame') {
        return route.fulfill({
          json: {
            id: 'qa-safe-frame',
            name: 'Safe Frame Containment QA',
            slug: 'safe-frame-containment-qa',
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
  await page.goto(origin + '/landing-pages/builder/qa-safe-frame', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-lp-section-row="row_hero_lvl2"]', { timeout: 25000 });
  await page.waitForSelector('[data-lp-content-safe-guide="left"]', { timeout: 10000 });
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
    'LPB-FRAME-01',
    'Row mặc định trong Header và Hero (gồm Row con 2 cấp) nằm trọn trong vùng ngăn 1200px (2 đường kẻ xanh nét đứt), không bị tràn ra ngoài và không double-gutter',
    { viewport: '1440x900', expectedSafeWidth: 1200, rows: ['row_hdr_sf', 'row_hero_outer', 'row_hero_lvl1', 'row_hero_lvl2'] },
    async () => {
      const { page, pageErrors } = await openHarness();
      await page.locator('[data-lp-section-row="row_hero_outer"]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(outDir, 'hero-rows-inside-safe-frame.png') });

      await step(
        'Header Row, Hero Row cha và các Row con đa cấp nằm khít vùng ngăn 1200px, nền section vẫn full 1440px',
        { guideWidth: 1200 },
        {
          headerShellFull1440: true,
          heroShellFull1440: true,
          headerRowCss1200: true,
          headerRowInsideGuides: true,
          heroOuterRowCss1200: true,
          heroOuterRowInsideGuides: true,
          nestedLvl1FillsParentCol: true,
          nestedLvl2FillsParentCol: true,
          allNestedInsideGuides: true,
          pageErrorCount: 0,
        },
        async () =>
          page.evaluate((errCount) => {
            const leftGuide = document.querySelector('[data-lp-content-safe-guide="left"]').getBoundingClientRect().left;
            const rightGuide = document.querySelector('[data-lp-content-safe-guide="right"]').getBoundingClientRect().left;
            const insideGuides = (el) => {
              const r = el.getBoundingClientRect();
              return r.left >= leftGuide - 1.5 && r.right <= rightGuide + 1.5;
            };
            const cssW = (el) => Number.parseFloat(getComputedStyle(el).width);
            const hdrShell = document.querySelector('[data-lp-section-chrome="1"][data-lp-block-id="hdr_sf"]');
            const heroShell = document.querySelector('[data-lp-section-chrome="1"][data-lp-block-id="hero_sf"]');
            const rowHdr = document.querySelector('[data-lp-section-row="row_hdr_sf"]');
            const rowOuter = document.querySelector('[data-lp-section-row="row_hero_outer"]');
            const rowLvl1 = document.querySelector('[data-lp-section-row="row_hero_lvl1"]');
            const rowLvl2 = document.querySelector('[data-lp-section-row="row_hero_lvl2"]');
            const colHo2 = document.querySelector('[data-lp-col-id="col_ho2"]');
            const colHl1A = document.querySelector('[data-lp-col-id="col_hl1_a"]');
            return {
              headerShellFull1440: Math.abs(cssW(hdrShell) - 1440) <= 2,
              heroShellFull1440: Math.abs(cssW(heroShell) - 1440) <= 2,
              headerRowCss1200: Math.abs(cssW(rowHdr) - 1200) <= 2,
              headerRowInsideGuides: insideGuides(rowHdr),
              heroOuterRowCss1200: Math.abs(cssW(rowOuter) - 1200) <= 2,
              heroOuterRowInsideGuides: insideGuides(rowOuter),
              nestedLvl1FillsParentCol: Math.abs(cssW(rowLvl1) - cssW(colHo2)) <= 2,
              nestedLvl2FillsParentCol: Math.abs(cssW(rowLvl2) - cssW(colHl1A)) <= 2,
              allNestedInsideGuides: insideGuides(rowLvl1) && insideGuides(rowLvl2),
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-FRAME-02',
    'Phần tử chèn trực tiếp vào Section (không chia Row) và Row mới tạo qua UI đều nằm gọn trong khung Landing page 1200px',
    { directElement: 'gal_direct_el', uiAction: 'Tạo Section mới -> Chia cột 2 cột đều (6/6)' },
    async () => {
      const { page, pageErrors } = await openHarness();
      await step(
        'Gallery chèn trực tiếp vào Section nằm đúng trong 2 vạch ngăn 1200px',
        { blockId: 'gal_direct_el' },
        { directElCss1200: true, directElInsideGuides: true, pageErrorCount: 0 },
        async () =>
          page.evaluate((errCount) => {
            const leftGuide = document.querySelector('[data-lp-content-safe-guide="left"]').getBoundingClientRect().left;
            const rightGuide = document.querySelector('[data-lp-content-safe-guide="right"]').getBoundingClientRect().left;
            const el = document.querySelector('[data-lp-section-element="1"][data-lp-block-id="gal_direct_el"]');
            const r = el.getBoundingClientRect();
            const w = Number.parseFloat(getComputedStyle(el).width);
            return {
              directElCss1200: Math.abs(w - 1200) <= 2,
              directElInsideGuides: r.left >= leftGuide - 1.5 && r.right <= rightGuide + 1.5,
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );

      // Real UI flow: select sec_direct_el, open Add panel -> Row Presets -> apply 2-col preset
      await page.locator('[data-lp-section-chrome="1"][data-lp-block-id="sec_direct_el"]').scrollIntoViewIfNeeded();
      await page.locator('[data-lp-section-chrome="1"][data-lp-block-id="sec_direct_el"]').click({ position: { x: 180, y: 24 } });
      await page.waitForTimeout(250);
      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.locator('[data-lp-quick-card="row"]').waitFor({ timeout: 10000 });
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-preset-card="two-col"]').waitFor({ timeout: 10000 });
      await page.locator('[data-lp-preset-card="two-col"]').click();
      await page.locator('[data-lp-preset-apply-btn="1"]').click();
      await page.waitForTimeout(500);

      await step(
        'Row vừa tạo qua nút Chia cột trên UI nằm gọn trong 2 vạch ngăn 1200px',
        { hostId: 'sec_direct_el', preset: '2 cột đều (6/6)' },
        { createdRowFound: true, createdRowCss1200: true, createdRowInsideGuides: true, pageErrorCount: 0 },
        async () =>
          page.evaluate((errCount) => {
            const leftGuide = document.querySelector('[data-lp-content-safe-guide="left"]').getBoundingClientRect().left;
            const rightGuide = document.querySelector('[data-lp-content-safe-guide="right"]').getBoundingClientRect().left;
            const row = document.querySelector('[data-lp-section-row][data-lp-row-host="sec_direct_el"]');
            if (!row) return { createdRowFound: false, createdRowCss1200: false, createdRowInsideGuides: false, pageErrorCount: errCount };
            const r = row.getBoundingClientRect();
            const w = Number.parseFloat(getComputedStyle(row).width);
            return {
              createdRowFound: true,
              createdRowCss1200: Math.abs(w - 1200) <= 2,
              createdRowInsideGuides: r.left >= leftGuide - 1.5 && r.right <= rightGuide + 1.5,
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-FRAME-03',
    'Responsive Tablet (768px) & Mobile (390px) + Xem trước (Preview) đều bám chuẩn vùng an toàn, đồng thời giữ hoạt động chế độ Tràn viền (full) khi bật',
    { viewports: ['tablet', 'mobile', 'desktop-preview'], fullWidthRow: 'row_explicit_full' },
    async () => {
      const { page, pageErrors } = await openHarness();

      // Check explicit widthMode: 'full' on Desktop first
      const explicitFullOk = await page.evaluate(() => {
        const fullRow = document.querySelector('[data-lp-section-row="row_explicit_full"]');
        return Math.abs(Number.parseFloat(getComputedStyle(fullRow).width) - 1440) <= 2;
      });

      // Switch to Tablet viewport
      await page.locator('[data-lp-toolbar-btn="tablet"]').first().click();
      await page.waitForTimeout(500);
      const tabletMetrics = await page.evaluate(() => {
        const leftGuide = document.querySelector('[data-lp-content-safe-guide="left"]').getBoundingClientRect().left;
        const rightGuide = document.querySelector('[data-lp-content-safe-guide="right"]').getBoundingClientRect().left;
        const row = document.querySelector('[data-lp-section-row="row_hero_outer"]');
        const r = row.getBoundingClientRect();
        const w = Number.parseFloat(getComputedStyle(row).width);
        return {
          widthMatches720: Math.abs(w - 720) <= 2,
          insideGuides: r.left >= leftGuide - 1.5 && r.right <= rightGuide + 1.5,
        };
      });

      // Switch to Mobile viewport
      await page.locator('[data-lp-toolbar-btn="mobile"]').first().click();
      await page.waitForTimeout(500);
      const mobileMetrics = await page.evaluate(() => {
        const leftGuide = document.querySelector('[data-lp-content-safe-guide="left"]').getBoundingClientRect().left;
        const rightGuide = document.querySelector('[data-lp-content-safe-guide="right"]').getBoundingClientRect().left;
        const row = document.querySelector('[data-lp-section-row="row_hero_outer"]');
        const r = row.getBoundingClientRect();
        const w = Number.parseFloat(getComputedStyle(row).width);
        const rootW = Number.parseFloat(getComputedStyle(document.querySelector('[data-lp-canvas-root]')).width);
        const expectedW = Math.min(1200, rootW - 32);
        return {
          widthMatchesSafe: Math.abs(w - expectedW) <= 2,
          insideGuides: r.left >= leftGuide - 1.5 && r.right <= rightGuide + 1.5,
        };
      });

      // Back to Desktop and toggle Preview ON
      await page.locator('[data-lp-toolbar-btn="desktop"]').first().click();
      await page.waitForTimeout(400);
      await page.locator('[data-lp-preview-switch]').first().click();
      await page.waitForSelector('[data-lp-preview-shell="1"]', { timeout: 10000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(outDir, 'preview-safe-frame.png') });
      const previewMetrics = await page.evaluate(() => {
        const rootRect = document.querySelector('[data-lp-preview-shell="1"] [data-lp-canvas-root]').getBoundingClientRect();
        const row = document.querySelector('[data-lp-preview-shell="1"] [data-lp-section-row="row_hero_outer"]');
        const r = row.getBoundingClientRect();
        const leftGap = r.left - rootRect.left;
        const rightGap = rootRect.right - r.right;
        return {
          widthMatches1200: Math.abs(r.width - 1200) <= 2,
          centered: Math.abs(leftGap - rightGap) <= 2,
        };
      });

      await step(
        'Tablet, Mobile, Preview Desktop bám chuẩn vùng an toàn và Row Tràn viền vẫn hoạt động',
        { expected: { tablet: 720, mobileGutter: 16, previewDesktop: 1200, fullWidth: 1440 } },
        {
          explicitFullOk: true,
          tabletWidthMatches720: true,
          tabletInsideGuides: true,
          mobileWidthMatchesSafe: true,
          mobileInsideGuides: true,
          previewWidthMatches1200: true,
          previewCentered: true,
          pageErrorCount: 0,
        },
        async () => ({
          explicitFullOk,
          tabletWidthMatches720: tabletMetrics.widthMatches720,
          tabletInsideGuides: tabletMetrics.insideGuides,
          mobileWidthMatchesSafe: mobileMetrics.widthMatchesSafe,
          mobileInsideGuides: mobileMetrics.insideGuides,
          previewWidthMatches1200: previewMetrics.widthMatches1200,
          previewCentered: previewMetrics.centered,
          pageErrorCount: pageErrors.length,
        }),
      );
    },
  );

  await runCase(
    'LPB-FRAME-04',
    'Chèn phần tử tự do (Tiêu đề) từ bảng Thêm thành phần luôn nằm trong vùng ngăn [120..1320] + xác nhận bản deploy localhost:8080',
    { origin, expectedBuildId: release.buildId },
    async () => {
      const { page, pageErrors } = await openHarness();
      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.locator('[data-lp-quick-card="text"]').waitFor({ timeout: 10000 });
      await page.locator('[data-lp-quick-card="text"]').click();
      await page.locator('[data-lp-title-preset]').first().waitFor({ timeout: 10000 });
      await page.locator('[data-lp-title-preset]').first().click();
      await page.waitForTimeout(500);

      await step(
        'Phần tử Tiêu đề tự do mới chèn nằm hoàn toàn trong vùng ngăn 1200px và bản deploy localhost:8080 khỏe mạnh',
        { origin },
        {
          freeTextFound: true,
          freeTextInsideGuides: true,
          webImageMatches: true,
          loginStatus: 200,
          healthStatus: 200,
          versionBuildIdMatches: true,
          pageErrorCount: 0,
        },
        async () => {
          const freeCheck = await page.evaluate(() => {
            const leftGuide = document.querySelector('[data-lp-content-safe-guide="left"]').getBoundingClientRect().left;
            const rightGuide = document.querySelector('[data-lp-content-safe-guide="right"]').getBoundingClientRect().left;
            const floating = document.querySelector('[data-lp-floating-text-section="1"]');
            const insertedHeading = Array.from(
              document.querySelectorAll('[data-lp-inline-field="headline"]'),
            ).find((el) => (el.textContent || '').trim() === 'Heading 3');
            const target =
              floating ||
              insertedHeading?.closest('[data-lp-inline-wrap]') ||
              insertedHeading;
            if (!target) return { freeTextFound: false, freeTextInsideGuides: false };
            const r = target.getBoundingClientRect();
            return {
              freeTextFound: true,
              freeTextInsideGuides: r.left >= leftGuide - 1.5 && r.right <= rightGuide + 1.5,
            };
          });
          const webImage = inspect('marketingspa-web').Image;
          const [login, health, ver] = await Promise.all([
            fetch(origin + '/login', { cache: 'no-store' }),
            fetch(origin + '/api/v1/health', { cache: 'no-store' }),
            fetch(origin + '/landing-page-builder-version.json', { cache: 'no-store' }),
          ]);
          const verJson = await ver.json();
          return {
            ...freeCheck,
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
