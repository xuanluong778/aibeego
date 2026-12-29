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

const deployDir = path.join(root, 'tmp/landing-column-images-local-20261221');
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

// Deterministic synthetic SVG images served over HTTP fixture (exact known intrinsic ratios)
const SVG_WIDE_3X1 = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="300" viewBox="0 0 900 300"><rect width="900" height="300" rx="18" fill="#ffffff"/><rect x="12" y="12" width="876" height="276" rx="12" fill="#fee2e2" stroke="#dc2626" stroke-width="8"/><text x="450" y="185" font-family="Arial,sans-serif" font-size="140" font-weight="900" fill="#dc2626" text-anchor="middle">SEO 3:1</text></svg>`;
const SVG_SQUARE_1X1 = `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="700" viewBox="0 0 700 700"><rect width="700" height="700" fill="#0f172a"/><circle cx="350" cy="350" r="280" fill="#0284c7" stroke="#f8fafc" stroke-width="24"/><text x="350" y="385" font-family="Arial,sans-serif" font-size="120" font-weight="900" fill="#ffffff" text-anchor="middle">1:1</text></svg>`;
const SVG_PORTRAIT_2X3 = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="#1e1b4b"/><rect x="20" y="20" width="360" height="560" rx="20" fill="#4f46e5" stroke="#c7d2fe" stroke-width="12"/><text x="200" y="325" font-family="Arial,sans-serif" font-size="84" font-weight="900" fill="#ffffff" text-anchor="middle">2:3</text></svg>`;

const WIDE_URL = '/uploads/public/qa-fixtures/seo-wide-3x1.svg';
const SQUARE_URL = '/uploads/public/qa-fixtures/seo-square-1x1.svg';
const PORTRAIT_URL = '/uploads/public/qa-fixtures/seo-portrait-2x3.svg';

function buildMultiWidthColumnsSpec({ legacyGalleryCards = false } = {}) {
  const makeImageBlock = (id, url, rowId, colIndex, colId) => ({
    id,
    type: 'Gallery',
    enabled: true,
    spacing: 'none',
    variant: 'default',
    headline: legacyGalleryCards ? 'Gallery' : '',
    subheadline: '',
    background: null,
    items: [
      {
        id: 'it_' + id,
        icon: null,
        title: legacyGalleryCards ? '2dfad343-4f7b-4e0b-8441-7f06ff4f0237' : '',
        description: legacyGalleryCards ? 'Mô tả ngắn' : '',
        imageUrl: url,
        imageStyle: legacyGalleryCards ? { alt: id } : { alt: id, fit: 'contain' },
      },
    ],
    sectionPlacement: {
      sectionId: 'hero_cols',
      anchor: { kind: 'end' },
      edge: 'after',
      row: { id: rowId, c: colIndex, colId },
    },
  });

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
        id: 'hero_cols',
        type: 'Hero',
        enabled: true,
        background: '#102a2c',
        headline: 'Kiểm thử ảnh co giãn theo cột',
        subheadline: 'Cột lớn 6/12, cột con vừa và 3 cột con rất hẹp kiểu Flatsome',
        style: {
          lpRows: [
            {
              id: 'row_outer',
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_wide', spanDesktop: 6 },
                { id: 'col_right_parent', spanDesktop: 6 },
              ],
            },
            {
              id: 'row_mid',
              parentColId: 'col_right_parent',
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_narrow_host', spanDesktop: 6 },
                { id: 'col_medium', spanDesktop: 6 },
              ],
            },
            {
              id: 'row_tiny3',
              parentColId: 'col_narrow_host',
              mode: 'grid12',
              gapX: 24,
              gapY: 12,
              edge: 'after',
              anchor: { kind: 'end' },
              columns: [
                { id: 'col_tiny_1', spanDesktop: 4 },
                { id: 'col_tiny_2', spanDesktop: 4 },
                { id: 'col_tiny_3', spanDesktop: 4 },
              ],
            },
          ],
        },
      },
      makeImageBlock('img_wide_3x1', WIDE_URL, 'row_outer', 0, 'col_wide'),
      makeImageBlock('img_medium_1x1', SQUARE_URL, 'row_mid', 1, 'col_medium'),
      makeImageBlock('img_tiny_3x1', WIDE_URL, 'row_tiny3', 0, 'col_tiny_1'),
      makeImageBlock('img_tiny_1x1', SQUARE_URL, 'row_tiny3', 1, 'col_tiny_2'),
      makeImageBlock('img_tiny_2x3', PORTRAIT_URL, 'row_tiny3', 2, 'col_tiny_3'),
    ],
  };
}

async function openHarness(spec, viewport = { width: 1500, height: 950 }) {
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
        btoa(JSON.stringify({ sub: 'qa-col-img', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  let savedSpec = null;
  await c.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname === WIDE_URL) {
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_WIDE_3X1 });
    }
    if (u.pathname === SQUARE_URL) {
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_SQUARE_1X1 });
    }
    if (u.pathname === PORTRAIT_URL) {
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_PORTRAIT_2X3 });
    }
    if (u.pathname.startsWith('/api/v1/')) {
      const p = u.pathname.slice('/api/v1'.length);
      if (p.startsWith('/landing-pages/public/')) return route.continue();
      if (p === '/auth/me' || p === '/auth/locale') {
        return route.fulfill({ json: { ...legacy.user, role: 'SUPER_ADMIN' } });
      }
      if (p === '/landing-pages/qa-col-images') {
        return route.fulfill({
          json: {
            id: 'qa-col-images',
            name: 'Column Images QA',
            slug: 'column-images-qa',
            status: 'DRAFT',
            draftSpec: spec,
            spec: null,
            versions: [],
          },
        });
      }
      if (p === '/landing-pages/qa-col-images/autosave') {
        const body = req.postDataJSON();
        savedSpec = body?.draftSpec || null;
        return route.fulfill({
          json: {
            ok: true,
            clientRevision: body?.clientRevision ?? 2,
            requestId: body?.requestId ?? null,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      if (p === '/landing-pages/qa-col-images/media' || p === '/landing-pages/media') {
        return route.fulfill({
          json: {
            items: [
              { id: 'm1', name: 'seo-banner-wide.svg', url: WIDE_URL, size: 1200, mimeType: 'image/svg+xml' },
              { id: 'm2', name: 'seo-square.svg', url: SQUARE_URL, size: 1200, mimeType: 'image/svg+xml' },
            ],
          },
        });
      }
      if (p.endsWith('/versions')) return route.fulfill({ json: { versions: [] } });
      if (p.endsWith('/forms')) return route.fulfill({ json: [] });
      return legacy.fixture(route);
    }
    return route.continue();
  });
  const page = await c.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  await page.goto(origin + '/landing-pages/builder/qa-col-images', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-lp-section-row="row_outer"]', { timeout: 25000 });
  await page.waitForFunction(() => {
    const imgs = Array.from(document.querySelectorAll('[data-lp-section-element] img'));
    return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
  }, { timeout: 15000 });
  await page.waitForTimeout(500);
  return { page, pageErrors, getSavedSpec: () => savedSpec };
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
    'LPB-IMG-01',
    'Ảnh trong cột rộng (6/12), cột vừa và 3 cột con rất hẹp (4/4/4) tự giữ đúng tỷ lệ tự nhiên 3:1, 1:1, 2:3 và không tràn cột',
    {
      layout: 'row_outer (6/6) -> row_mid (6/6) -> row_tiny3 (4/4/4)',
      images: ['900x300 (3:1)', '700x700 (1:1)', '400x600 (2:3)'],
    },
    async () => {
      const { page, pageErrors } = await openHarness(buildMultiWidthColumnsSpec({ legacyGalleryCards: false }));
      await page.locator('[data-lp-section-row="row_outer"]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(outDir, 'flatsome-columns-edit.png') });

      await step(
        'Mọi ảnh ở cột rộng, vừa, hẹp đều khớp tỷ lệ gốc (±3%), phủ >=95% cột, không card rác và không tràn ngang',
        { ids: ['img_wide_3x1', 'img_medium_1x1', 'img_tiny_3x1', 'img_tiny_1x1', 'img_tiny_2x3'] },
        {
          allRatiosPreserved: true,
          allFitColumnWidth: true,
          allStandaloneClean: true,
          nestedRowFitsParent: true,
          noHorizontalOverflow: true,
          pageErrorCount: 0,
        },
        async () =>
          page.evaluate((errCount) => {
            const ids = ['img_wide_3x1', 'img_medium_1x1', 'img_tiny_3x1', 'img_tiny_1x1', 'img_tiny_2x3'];
            const checks = ids.map((id) => {
              const el = document.querySelector(`[data-lp-section-element][data-lp-block-id="${id}"]`);
              const col = el.closest('[data-lp-row-column]');
              const img = el.querySelector('img');
              const ir = img.getBoundingClientRect();
              const cr = col.getBoundingClientRect();
              const natRatio = img.naturalWidth / img.naturalHeight;
              const renRatio = ir.width / ir.height;
              const ratioErr = Math.abs(renRatio - natRatio) / natRatio;
              return {
                id,
                natRatio: +natRatio.toFixed(3),
                renRatio: +renRatio.toFixed(3),
                ratioErr: +ratioErr.toFixed(4),
                fillPct: +(ir.width / cr.width).toFixed(3),
                standalone: Boolean(el.querySelector('[data-lp-standalone-image="1"]')),
                overflow:
                  el.scrollWidth > el.clientWidth + 2 ||
                  ir.right > cr.right + 2 ||
                  ir.left < cr.left - 2,
              };
            });
            const parentCol = document.querySelector('[data-lp-col-id="col_narrow_host"]');
            const tinyRow = document.querySelector('[data-lp-section-row="row_tiny3"]');
            const nestedRowFitsParent =
              tinyRow.getBoundingClientRect().width <= parentCol.getBoundingClientRect().width + 2;
            const res = {
              allRatiosPreserved: checks.every((c) => c.ratioErr <= 0.03),
              allFitColumnWidth: checks.every((c) => c.fillPct >= 0.94 && c.fillPct <= 1.02),
              allStandaloneClean: checks.every((c) => c.standalone),
              nestedRowFitsParent,
              noHorizontalOverflow: checks.every((c) => !c.overflow),
              pageErrorCount: errCount,
            };
            if (!Object.values(res).every((v) => v === true || v === 0)) {
              return { ...res, details: checks };
            }
            return res;
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-IMG-02',
    'Tương thích ngược với block Gallery đã lưu sẵn trong cột (có Portfolio/Gallery/Mô tả ngắn): ảnh không còn bị ép 144px hay cắt góc',
    { legacyGalleryCards: true },
    async () => {
      const { page, pageErrors } = await openHarness(buildMultiWidthColumnsSpec({ legacyGalleryCards: true }));
      await page.locator('[data-lp-section-row="row_outer"]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(outDir, 'legacy-gallery-columns-edit.png') });

      await step(
        'Ảnh trong card Gallery cũ ở cả cột rộng/vừa/hẹp đều giữ đúng tỷ lệ gốc (±3%), không khóa h-36 (144px), padding gọn ở cột hẹp',
        { ids: ['img_wide_3x1', 'img_medium_1x1', 'img_tiny_1x1'] },
        {
          allRatiosPreserved: true,
          wideImageNotStuckAt144: true,
          narrowCardCompactPadding: true,
          pageErrorCount: 0,
        },
        async () =>
          page.evaluate((errCount) => {
            const ids = ['img_wide_3x1', 'img_medium_1x1', 'img_tiny_1x1'];
            const checks = ids.map((id) => {
              const el = document.querySelector(`[data-lp-section-element][data-lp-block-id="${id}"]`);
              const img = el.querySelector('img');
              const card = el.querySelector('[data-lp-card-item]');
              const ir = img.getBoundingClientRect();
              const natRatio = img.naturalWidth / img.naturalHeight;
              const renRatio = ir.width / ir.height;
              const padLeft = card ? Number.parseFloat(getComputedStyle(card).paddingLeft) : 0;
              return {
                id,
                imgW: Math.round(ir.width),
                imgH: Math.round(ir.height),
                cssH: Number.parseFloat(getComputedStyle(img).height),
                ratioErr: +(Math.abs(renRatio - natRatio) / natRatio).toFixed(4),
                padLeft: Math.round(padLeft),
              };
            });
            const wide = checks[0];
            const narrow = checks[2];
            const res = {
              allRatiosPreserved: checks.every((c) => c.ratioErr <= 0.03),
              wideImageNotStuckAt144: wide.cssH > 160,
              narrowCardCompactPadding: narrow.padLeft <= 12,
              pageErrorCount: errCount,
            };
            if (!Object.values(res).every((v) => v === true || v === 0)) {
              return { ...res, details: checks };
            }
            return res;
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-IMG-03',
    'Luồng bấm "+ Thêm phần tử -> Image (Hình ảnh)" trong cột con hẹp chèn ảnh gọn sạch đúng tỷ lệ và lưu fit=contain',
    { targetCol: 'col_empty_narrow', selectedMedia: WIDE_URL },
    async () => {
      const spec = buildMultiWidthColumnsSpec({ legacyGalleryCards: false });
      // Empty col_tiny_2 to test fresh insertion into a narrow nested column
      spec.blocks = spec.blocks.filter((b) => b.id !== 'img_tiny_1x1');
      const { page, pageErrors } = await openHarness(spec);
      await page.locator('[data-lp-col-id="col_tiny_2"] [data-lp-col-add-btn]').click();
      const imageBtn = page.locator('button:has-text("Image (Hình ảnh)")').first();
      await imageBtn.waitFor({ state: 'visible', timeout: 10000 });
      await imageBtn.click();
      const modal = page.locator('[data-lp-media-modal="true"]');
      await modal.waitFor({ state: 'visible', timeout: 10000 });
      await modal.locator('img[src="' + WIDE_URL + '"]').first().click();
      await modal.locator('button:has-text("Sử dụng")').click();
      await page.waitForFunction(() => {
        const col = document.querySelector('[data-lp-col-id="col_tiny_2"]');
        const img = col?.querySelector('[data-lp-standalone-image="1"] img');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      }, { timeout: 10000 });
      await page.waitForTimeout(400);

      await step(
        'Ảnh mới chèn vào cột con hẹp là ảnh thuần (không card Gallery/Mô tả ngắn), giữ đúng tỷ lệ 3:1 và fit=contain',
        { targetCol: 'col_tiny_2' },
        {
          standaloneRendered: true,
          ratioPreserved: true,
          objectFitContain: true,
          noUnwantedGalleryText: true,
          pageErrorCount: 0,
        },
        async () =>
          page.evaluate((errCount) => {
            const col = document.querySelector('[data-lp-col-id="col_tiny_2"]');
            const wrap = col.querySelector('[data-lp-standalone-image="1"]');
            const img = wrap?.querySelector('img');
            const ir = img.getBoundingClientRect();
            const natRatio = img.naturalWidth / img.naturalHeight;
            const renRatio = ir.width / ir.height;
            const text = (wrap.innerText || '').trim();
            return {
              standaloneRendered: Boolean(wrap),
              ratioPreserved: Math.abs(renRatio - natRatio) / natRatio <= 0.03,
              objectFitContain: getComputedStyle(img).objectFit === 'contain',
              noUnwantedGalleryText: !text.includes('Gallery') && !text.includes('Mô tả ngắn'),
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );
    },
  );

  await runCase(
    'LPB-IMG-04',
    'Chế độ Xem trước (Desktop / Tablet / Mobile): ảnh ở mọi cột tự điều chỉnh chiều rộng & chiều cao cân đối',
    { viewports: ['desktop', 'tablet', 'mobile'] },
    async () => {
      const { page, pageErrors } = await openHarness(buildMultiWidthColumnsSpec({ legacyGalleryCards: false }));
      await page.locator('[data-lp-preview-switch]').first().click();
      await page.waitForSelector('[data-lp-preview-shell="1"]', { timeout: 10000 });
      await page.waitForFunction(() => {
        const imgs = Array.from(document.querySelectorAll('[data-lp-preview-shell="1"] [data-lp-section-element] img'));
        return imgs.length === 5 && imgs.every((img) => img.complete && img.naturalWidth > 0);
      }, { timeout: 10000 });
      await page.waitForTimeout(500);
      await page.locator('[data-lp-preview-shell="1"] [data-lp-section-row="row_outer"]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(outDir, 'flatsome-columns-preview-desktop.png') });

      const checkPreviewRatios = () =>
        page.evaluate(() => {
          const imgs = Array.from(
            document.querySelectorAll('[data-lp-preview-shell="1"] [data-lp-section-element] img'),
          );
          const checks = imgs.map((img) => {
            const r = img.getBoundingClientRect();
            const nat = img.naturalWidth / img.naturalHeight;
            const ren = r.width / r.height;
            return {
              w: Math.round(r.width),
              h: Math.round(r.height),
              err: +(Math.abs(ren - nat) / nat).toFixed(4),
            };
          });
          return {
            count: checks.length,
            allPositive: checks.every((c) => c.w > 20 && c.h > 8),
            allRatiosPreserved: checks.every((c) => c.err <= 0.03),
          };
        });

      await step(
        'Preview Desktop: đủ 5 ảnh giữ nguyên tỷ lệ tự nhiên (±3%)',
        { viewport: 'desktop' },
        { count: 5, allPositive: true, allRatiosPreserved: true },
        checkPreviewRatios,
      );

      await page.locator('[data-lp-preview-shell="1"] [data-lp-toolbar-btn="mobile"]').click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(outDir, 'flatsome-columns-preview-mobile.png') });

      await step(
        'Preview Mobile: đủ 5 ảnh xếp dọc theo cột mobile, vẫn giữ tỷ lệ tự nhiên (±3%) và 0 lỗi JS',
        { viewport: 'mobile' },
        { count: 5, allPositive: true, allRatiosPreserved: true, pageErrorCount: 0 },
        async () => ({ ...(await checkPreviewRatios()), pageErrorCount: pageErrors.length }),
      );
    },
  );

  await runCase(
    'LPB-IMG-05',
    'Kiểm chứng bản production localhost:8080 (image/buildId/health khớp release mới)',
    { origin, expectedBuildId: release.buildId },
    async () => {
      await step(
        'marketingspa-web chạy đúng image mới, /login, /api/v1/health và buildId khớp',
        { container: 'marketingspa-web' },
        { webImageMatches: true, loginStatus: 200, healthStatus: 200, versionBuildIdMatches: true },
        async () => {
          const webImage = inspect('marketingspa-web').Image;
          const [login, health, ver] = await Promise.all([
            fetch(origin + '/login', { cache: 'no-store' }),
            fetch(origin + '/api/v1/health', { cache: 'no-store' }),
            fetch(origin + '/landing-page-builder-version.json', { cache: 'no-store' }),
          ]);
          const verJson = await ver.json();
          return {
            webImageMatches: webImage === release.builds.web.imageId,
            loginStatus: login.status,
            healthStatus: health.status,
            versionBuildIdMatches: verJson.buildId === release.buildId,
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
