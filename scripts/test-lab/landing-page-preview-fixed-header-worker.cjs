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

const deployDir = path.join(root, 'tmp/landing-preview-fixed-header-local-20261220');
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
        'Deployed Next.js production bundle at localhost:8080; isolated browser API/auth fixture (no DB writes); read-only live /p/ check',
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

function buildAgencySpec(variant) {
  const baseBlocks = [
    {
      id: 'header_qa',
      type: 'Header',
      enabled: true,
      background: '#0c1926',
      headline: 'Studio Sáng tạo',
      body: 'Dịch vụ|Lợi ích|Dự án|Bảng giá',
      ctaLabel: 'Trao đổi dự án',
      ctaUrl: '#lead_qa',
      style: {
        padding: '18px 0',
        ...(variant === 'expanded'
          ? {
              minHeight: '695px',
              lpRows: [
                {
                  id: 'row_hdr_qa',
                  mode: 'grid12',
                  gapX: 24,
                  gapY: 16,
                  edge: 'after',
                  anchor: { kind: 'end' },
                  columns: [
                    { id: 'col_hdr_1', spanDesktop: 4 },
                    { id: 'col_hdr_2', spanDesktop: 4 },
                    { id: 'col_hdr_3', spanDesktop: 4 },
                  ],
                },
              ],
            }
          : variant === 'tall-only'
            ? { minHeight: '695px' }
            : {}),
      },
    },
    ...(variant === 'expanded'
      ? [
          {
            id: 'leadform_in_hdr',
            type: 'LeadForm',
            enabled: true,
            background: '#1c1917',
            headline: 'ĐĂNG KÝ THÀNH VIÊN',
            subheadline: 'Nhận ngay đặc quyền & thông tin sớm nhất',
            submitLabel: 'SIGN UP',
            fields: [
              { name: 'name', label: 'NAME', type: 'text', required: true },
              { name: 'email', label: 'EMAIL', type: 'email', required: true },
            ],
            sectionPlacement: {
              sectionId: 'header_qa',
              anchor: { kind: 'end' },
              edge: 'after',
              row: { id: 'row_hdr_qa', c: 1, n: 3, colId: 'col_hdr_2' },
            },
          },
          {
            id: 'benefits_in_hdr',
            type: 'Benefits',
            enabled: true,
            headline: 'Huge Title Inside Header',
            subheadline: 'Mô tả cột 2 trong Header',
            items: [],
            sectionPlacement: {
              sectionId: 'header_qa',
              anchor: { kind: 'end' },
              edge: 'after',
              row: { id: 'row_hdr_qa', c: 1, n: 3, colId: 'col_hdr_2' },
            },
          },
          {
            id: 'gallery_in_hdr',
            type: 'Gallery',
            enabled: true,
            headline: 'Portfolio Gallery Header',
            items: [
              { id: 'g1', title: 'Dự án mẫu 1', description: 'Mô tả ngắn trong cột 3' },
            ],
            sectionPlacement: {
              sectionId: 'header_qa',
              anchor: { kind: 'end' },
              edge: 'after',
              row: { id: 'row_hdr_qa', c: 2, n: 3, colId: 'col_hdr_3' },
            },
          },
        ]
      : []),
    {
      id: 'hero_qa',
      type: 'Hero',
      enabled: true,
      background: '#102a2c',
      eyebrow: 'SÁNG TẠO',
      headline: 'Không gian cho những ý tưởng lớn',
      subheadline: 'Một khởi đầu mới, một góc nhìn khác biệt cho thương hiệu của bạn.',
      ctaLabel: 'Khám phá ngay',
      ctaUrl: '#benefits_qa',
      style:
        variant === 'expanded'
          ? {
              minHeight: '520px',
              lpRows: [
                {
                  id: 'row_hero_outer',
                  mode: 'grid12',
                  gapX: 24,
                  gapY: 16,
                  edge: 'after',
                  anchor: { kind: 'end' },
                  columns: [
                    { id: 'col_hero_left', spanDesktop: 6 },
                    { id: 'col_hero_right', spanDesktop: 6 },
                  ],
                },
                {
                  id: 'row_hero_inner',
                  parentColId: 'col_hero_right',
                  mode: 'grid12',
                  gapX: 16,
                  gapY: 12,
                  edge: 'after',
                  anchor: { kind: 'end' },
                  columns: [
                    { id: 'col_inner_a', spanDesktop: 6 },
                    { id: 'col_inner_b', spanDesktop: 6 },
                  ],
                },
              ],
            }
          : { minHeight: '520px' },
    },
    ...(variant === 'expanded'
      ? [
          {
            id: 'nested_title_left',
            type: 'Benefits',
            enabled: true,
            headline: 'Nội dung Cột Cha Trái',
            items: [],
            sectionPlacement: {
              sectionId: 'hero_qa',
              anchor: { kind: 'end' },
              edge: 'after',
              row: { id: 'row_hero_outer', c: 0, n: 2, colId: 'col_hero_left' },
            },
          },
          {
            id: 'nested_title_inner_a',
            type: 'Benefits',
            enabled: true,
            headline: 'Cột Con A',
            items: [],
            sectionPlacement: {
              sectionId: 'hero_qa',
              anchor: { kind: 'end' },
              edge: 'after',
              row: { id: 'row_hero_inner', c: 0, n: 2, colId: 'col_inner_a' },
            },
          },
          {
            id: 'nested_title_inner_b',
            type: 'Benefits',
            enabled: true,
            headline: 'Cột Con B',
            items: [],
            sectionPlacement: {
              sectionId: 'hero_qa',
              anchor: { kind: 'end' },
              edge: 'after',
              row: { id: 'row_hero_inner', c: 1, n: 2, colId: 'col_inner_b' },
            },
          },
        ]
      : []),
    {
      id: 'benefits_qa',
      type: 'Benefits',
      enabled: true,
      background: '#f8fafc',
      eyebrow: 'LỢI ÍCH',
      headline: 'Giá trị nổi bật cho doanh nghiệp',
      subheadline: 'Thiết kế rõ ràng, tối ưu chuyển đổi trên cả Desktop và Mobile.',
      items: [
        { id: 'b1', title: 'Tốc độ cao', description: 'Tải nhanh dưới 1 giây.' },
        { id: 'b2', title: 'Dễ tùy biến', description: 'Chia cột nhiều cấp trực quan.' },
        { id: 'b3', title: 'Đo lường chuẩn', description: 'Theo dõi chuyển đổi theo thời gian thực.' },
      ],
      style: { minHeight: '420px' },
    },
    {
      id: 'pricing_qa',
      type: 'Pricing',
      enabled: true,
      background: '#0c1926',
      eyebrow: 'BẢNG GIÁ',
      headline: 'Chọn gói phù hợp nhu cầu',
      plans: [
        {
          id: 'p1',
          name: 'Cơ bản',
          price: '4.900.000đ',
          features: ['Thiết kế 1 landing page', 'Tối ưu mobile'],
          ctaLabel: 'Chọn gói',
        },
        {
          id: 'p2',
          name: 'Chuyên nghiệp',
          price: '9.900.000đ',
          highlighted: true,
          features: ['Thiết kế đa section', 'A/B testing & tối ưu'],
          ctaLabel: 'Bắt đầu ngay',
        },
      ],
      style: { minHeight: '480px' },
    },
    {
      id: 'lead_qa',
      type: 'LeadForm',
      enabled: true,
      background: '#111827',
      headline: 'Trao đổi dự án ngay',
      submitLabel: 'Gửi yêu cầu',
      fields: [
        { name: 'name', label: 'Họ tên', type: 'text', required: true },
        { name: 'phone', label: 'Số điện thoại', type: 'tel', required: true },
      ],
      style: { minHeight: '420px' },
    },
    {
      id: 'footer_qa',
      type: 'Footer',
      enabled: true,
      background: '#09111a',
      headline: 'Studio Sáng tạo',
      subheadline: 'Bản quyền 2026',
      style: { padding: '36px 0' },
    },
  ];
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
    themeTokens: {
      primary: '#ff6b00',
      surface: '#0c1926',
      text: '#f2f7f8',
    },
    blocks: baseBlocks,
  };
}

async function openBuilderHarness(spec, viewport = { width: 1366, height: 768 }) {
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
        btoa(JSON.stringify({ sub: 'qa-preview-hdr', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  await c.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      const p = u.pathname.slice('/api/v1'.length);
      if (p.startsWith('/landing-pages/public/')) return route.continue();
      if (p === '/auth/me' || p === '/auth/locale') {
        return route.fulfill({ json: { ...legacy.user, role: 'SUPER_ADMIN' } });
      }
      if (p === '/landing-pages/qa-preview-hdr') {
        return route.fulfill({
          json: {
            id: 'qa-preview-hdr',
            name: 'Preview Fixed Header QA',
            slug: 'preview-fixed-header-qa',
            status: 'DRAFT',
            draftSpec: spec,
            spec: null,
            versions: [],
          },
        });
      }
      if (p === '/landing-pages/qa-preview-hdr/autosave') {
        return route.fulfill({ json: { ok: true, clientRevision: 2, updatedAt: new Date().toISOString() } });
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
  await page.goto(origin + '/landing-pages/builder/qa-preview-hdr', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-lp-canvas-root]', { timeout: 25000 });
  await page.waitForTimeout(800);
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
    'LPB-PREV-01',
    'Header có Row con + minHeight 695px hiển thị đầy đủ trong Xem trước (không bị màng đen fixed che trang)',
    {
      viewport: '1366x768 Desktop',
      headerStyle: { minHeight: '695px', lpRows: 1, childBlocks: 3 },
      heroNestedRows: 2,
    },
    async () => {
      const { page, pageErrors } = await openBuilderHarness(buildAgencySpec('expanded'));
      await page.locator('[data-lp-preview-switch]').first().click();
      await page.waitForSelector('[data-lp-preview-shell="1"]', { timeout: 10000 });
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(outDir, 'preview-expanded-top.png') });

      await step(
        'Header mở rộng ở luồng bình thường, không tạo fixed-header portal che màn hình',
        { toggle: 'Xem trước ON' },
        { portalCount: 0, headerInFlow: true, rowInsideHeader: true, pageErrorCount: 0 },
        async () =>
          page.evaluate((errCount) => {
            const portalCount = document.querySelectorAll('[data-lp-fixed-header-portal]').length;
            const header = document.querySelector('[data-lp-block-id="header_qa"] header');
            const row = document.querySelector('[data-lp-section-row="row_hdr_qa"]');
            return {
              portalCount,
              headerInFlow: Boolean(header && getComputedStyle(header).position !== 'fixed'),
              rowInsideHeader: Boolean(header && row && header.contains(row)),
              pageErrorCount: errCount,
            };
          }, pageErrors.length),
      );

      await step(
        'Nội dung con trong Header (LeadForm + Gallery) hiển thị ngay trong khung nhìn đầu tiên 1366x768',
        { viewport: { width: 1366, height: 768 } },
        { rowDirectlyBelowNav: true, formVisibleInViewport: true, galleryVisibleInViewport: true },
        async () =>
          page.evaluate(() => {
            const header = document.querySelector('[data-lp-block-id="header_qa"] header');
            const row = document.querySelector('[data-lp-section-row="row_hdr_qa"]');
            const form = document.querySelector('[data-lp-section-element][data-lp-block-id="leadform_in_hdr"]');
            const gallery = document.querySelector('[data-lp-section-element][data-lp-block-id="gallery_in_hdr"]');
            const hr = header.getBoundingClientRect();
            const rr = row.getBoundingClientRect();
            const fr = form.getBoundingClientRect();
            const gr = gallery.getBoundingClientRect();
            return {
              rowDirectlyBelowNav: rr.top >= hr.top + 60 && rr.top <= hr.top + 200,
              formVisibleInViewport: fr.top < 768 && fr.bottom > 100 && fr.height > 100,
              galleryVisibleInViewport: gr.top < 768 && gr.bottom > 100 && gr.height > 60,
            };
          }),
      );

      await page.evaluate(() => {
        const hero = document.querySelector('[data-lp-block-id="hero_qa"]');
        hero?.scrollIntoView({ behavior: 'instant', block: 'start' });
      });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(outDir, 'preview-expanded-scrolled.png') });

      await step(
        'Cuộn xuống Hero có cột con lồng nhau: không bị Header che phủ và cột con hiển thị đúng',
        { scrollTarget: 'hero_qa' },
        {
          centerNotCoveredByHeader: true,
          outerRowVisible: true,
          nestedRowVisible: true,
          nestedRowInsideParentCol: true,
          innerColumnsSideBySide: true,
        },
        async () =>
          page.evaluate(() => {
            const mid = document.elementFromPoint(680, 320);
            const outer = document.querySelector('[data-lp-section-row="row_hero_outer"]');
            const inner = document.querySelector('[data-lp-section-row="row_hero_inner"]');
            const parentCol = document.querySelector('[data-lp-row-column][data-lp-col-id="col_hero_right"]');
            const colA = document.querySelector('[data-lp-row-column][data-lp-col-id="col_inner_a"]');
            const colB = document.querySelector('[data-lp-row-column][data-lp-col-id="col_inner_b"]');
            const or = outer?.getBoundingClientRect();
            const ir = inner?.getBoundingClientRect();
            const ar = colA?.getBoundingClientRect();
            const br = colB?.getBoundingClientRect();
            return {
              centerNotCoveredByHeader: Boolean(mid && !mid.closest('header') && !mid.closest('[data-lp-fixed-header-portal]')),
              outerRowVisible: Boolean(or && or.width > 500 && or.height >= 20),
              nestedRowVisible: Boolean(ir && ir.width > 200 && ir.height >= 20),
              nestedRowInsideParentCol: Boolean(parentCol && inner && parentCol.contains(inner)),
              innerColumnsSideBySide: Boolean(
                ar && br && ar.width > 80 && br.width > 80 && ar.right <= br.left + 2,
              ),
            };
          }),
      );
    },
  );

  await runCase(
    'LPB-PREV-02',
    'Header kéo cao 695px (không có phần tử con) vẫn cuộn bình thường trên Desktop và Mobile Preview',
    { headerStyle: { minHeight: '695px', lpRows: 0 }, viewports: ['desktop', 'mobile'] },
    async () => {
      const { page, pageErrors } = await openBuilderHarness(buildAgencySpec('tall-only'));
      await page.locator('[data-lp-preview-switch]').first().click();
      await page.waitForSelector('[data-lp-preview-shell="1"]', { timeout: 10000 });
      await page.waitForTimeout(600);

      await step(
        'Desktop Preview: Header 695px không cố định che viewport khi cuộn xuống Hero',
        { scrollTop: 720 },
        { portalCount: 0, heroVisibleAfterScroll: true, centerNotCoveredByHeader: true, pageErrorCount: 0 },
        async () => {
          await page.evaluate(() => {
            const c = document.querySelector('[data-lp-preview-canvas="1"]');
            if (c) c.scrollTop = 720;
          });
          await page.waitForTimeout(300);
          return page.evaluate((errCount) => {
            const portalCount = document.querySelectorAll('[data-lp-fixed-header-portal]').length;
            const hero = document.querySelector('[data-lp-block-id="hero_qa"]');
            const hr = hero?.getBoundingClientRect();
            const mid = document.elementFromPoint(680, 260);
            return {
              portalCount,
              heroVisibleAfterScroll: Boolean(hr && hr.top < 300 && hr.bottom > 200),
              centerNotCoveredByHeader: Boolean(mid && !mid.closest('header')),
              pageErrorCount: errCount,
            };
          }, pageErrors.length);
        },
      );

      await step(
        'Mobile Preview: Header 695px không cố định che khung điện thoại',
        { viewportSwitch: 'mobile' },
        { portalCount: 0, headerInFlow: true },
        async () => {
          await page.locator('[data-lp-preview-shell="1"] [data-lp-toolbar-btn="mobile"]').click();
          await page.waitForTimeout(500);
          return page.evaluate(() => {
            const portalCount = document.querySelectorAll('[data-lp-fixed-header-portal]').length;
            const header = document.querySelector('[data-lp-block-id="header_qa"] header');
            return {
              portalCount,
              headerInFlow: Boolean(header && getComputedStyle(header).position !== 'fixed'),
            };
          });
        },
      );
    },
  );

  await runCase(
    'LPB-PREV-03',
    'Chống hồi quy: Header chuẩn gọn nhẹ vẫn giữ position:fixed khi cuộn và mở menu Mobile bình thường',
    { headerStyle: { minHeight: null, lpRows: 0 }, viewports: ['desktop', 'mobile'] },
    async () => {
      const { page, pageErrors } = await openBuilderHarness(buildAgencySpec('compact'));
      await page.locator('[data-lp-preview-switch]').first().click();
      await page.waitForSelector('[data-lp-preview-shell="1"]', { timeout: 10000 });
      await page.waitForSelector('[data-lp-fixed-header-portal] header', { timeout: 10000 });
      await page.waitForTimeout(500);

      await step(
        'Desktop Preview: Header chuẩn giữ fixed ở mép dưới toolbar 48px khi cuộn 900px, spacer khớp chiều cao',
        { scrollTop: 900 },
        {
          position: 'fixed',
          compactHeight: true,
          spacerMatchesHeader: true,
          pinnedBelowToolbar: true,
          centerIsPageContent: true,
          pageErrorCount: 0,
        },
        async () => {
          await page.evaluate(() => {
            const c = document.querySelector('[data-lp-preview-canvas="1"]');
            if (c) c.scrollTop = 900;
          });
          await page.waitForTimeout(300);
          return page.evaluate((errCount) => {
            const hdr = document.querySelector('[data-lp-fixed-header-portal] header');
            const spacer = document.querySelector('[data-lp-fixed-header-placeholder]');
            const hr = hdr.getBoundingClientRect();
            const sr = spacer.getBoundingClientRect();
            const mid = document.elementFromPoint(680, 420);
            return {
              position: getComputedStyle(hdr).position,
              compactHeight: hr.height > 40 && hr.height <= 180,
              spacerMatchesHeader: Math.abs(hr.height - sr.height) <= 2,
              pinnedBelowToolbar: Math.abs(hr.top - 48) <= 3,
              centerIsPageContent: Boolean(mid && !mid.closest('[data-lp-fixed-header-portal]')),
              pageErrorCount: errCount,
            };
          }, pageErrors.length);
        },
      );

      await step(
        'Mobile Preview: Bấm nút menu Mobile trong fixed header mở danh sách mà không làm rớt portal',
        { viewportSwitch: 'mobile', click: '.menu-toggle' },
        { portalRemainsMounted: true, menuExpanded: true },
        async () => {
          await page.locator('[data-lp-preview-shell="1"] [data-lp-toolbar-btn="mobile"]').click();
          await page.waitForTimeout(500);
          const toggle = page.locator('[data-lp-fixed-header-portal] .menu-toggle').first();
          await toggle.click();
          await page.waitForTimeout(300);
          return page.evaluate(() => {
            const portal = document.querySelector('[data-lp-fixed-header-portal]');
            const btn = portal?.querySelector('.menu-toggle');
            return {
              portalRemainsMounted: Boolean(portal),
              menuExpanded: btn?.getAttribute('aria-expanded') === 'true',
            };
          });
        },
      );
    },
  );

  await runCase(
    'LPB-PREV-04',
    'Kiểm chứng bản production localhost:8080 (image/buildId/health và trang công khai /p/)',
    { origin, expectedBuildId: release.buildId },
    async () => {
      await step(
        'Image Web đang chạy đúng release mới, /login, /api/v1/health và buildId khớp',
        { container: 'marketingspa-web' },
        {
          webImageMatches: true,
          loginStatus: 200,
          healthStatus: 200,
          versionBuildIdMatches: true,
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
            webImageMatches: webImage === release.builds.web.imageId,
            loginStatus: login.status,
            healthStatus: health.status,
            versionBuildIdMatches: verJson.buildId === release.buildId,
          };
        },
      );

      await step(
        'Trang công khai /p/agency-portfolio-dark-direct-response-5 tải ổn định, không lỗi JS và không bị Header che nội dung',
        { url: origin + '/p/agency-portfolio-dark-direct-response-5' },
        { statusOk: true, pageErrorCount: 0, headerCompactOrFlow: true, centerVisibleNotHeader: true },
        async () => {
          const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
          contexts.add(c);
          const p = await c.newPage();
          const errs = [];
          p.on('pageerror', (e) => errs.push(String(e)));
          const resp = await p.goto(origin + '/p/agency-portfolio-dark-direct-response-5', {
            waitUntil: 'domcontentloaded',
          });
          await p.waitForTimeout(1000);
          return p.evaluate(
            ({ ok, errCount }) => {
              const hdr = document.querySelector('[data-lp-fixed-header-portal] header, header');
              const hr = hdr?.getBoundingClientRect();
              const pos = hdr ? getComputedStyle(hdr).position : 'static';
              const mid = document.elementFromPoint(680, 420);
              return {
                statusOk: ok,
                pageErrorCount: errCount,
                headerCompactOrFlow: pos !== 'fixed' || Boolean(hr && hr.height <= 260),
                centerVisibleNotHeader: Boolean(mid && !mid.closest('[data-lp-fixed-header-portal]')),
              };
            },
            { ok: Boolean(resp && resp.status() === 200), errCount: errs.length },
          );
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
