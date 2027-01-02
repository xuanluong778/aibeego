const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('../events.cjs');
const B = require('../content-ads-rewrite-repair/baseline.cjs');

const root = path.resolve(__dirname, '../../..');
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const out = path.join(root, 'tmp/test-lab-module-subnav-flush', id);
const build = path.join(out, 'ui');
const name = 'module-subnav-flush-' + id;
fs.mkdirSync(build, { recursive: true });

let browser;
let server;
let failed = false;
let blocked = 0;

const guarded = [
  'apps/web/src/components/layout/module-context-subnav.tsx',
  'apps/web/src/components/content-seo/content-ai-workspace.tsx',
  'apps/web/src/app/(app)/landing-pages/pages/page.tsx',
  'apps/web/src/components/business-goals/ad-performance-kpi.tsx',
];
const source = () =>
  Object.fromEntries(
    guarded.map((f) => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex')]),
  );
const before = { source: source(), runtime: B.runtime() };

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

async function test(cid, title, input, fn) {
  await context.run(cid, async () => {
    emit({ type: 'case-start', id: cid, title, input });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      await browser
        ?.contexts()[0]
        ?.pages()[0]
        ?.screenshot({ path: path.join(out, cid + '-failed.png') })
        .catch(() => {});
      emit({ type: 'case-end', status: 'FAILED', error: e.stack });
    }
  });
}

(async () => {
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { websiteWrites: false },
    actual: { websiteWrites: false, layout: 'AppShell dimension fixture + actual ModuleContextSubNav & ContentAutoPostShell' },
  });

  const r = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--network',
      'none',
      '--name',
      name,
      '-v',
      root + ':/workspace:ro',
      '-v',
      build + ':/output',
      'aibeego9999-build:20261203-92e05e9',
      'node',
      '/workspace/scripts/test-lab/module-subnav-flush/build.cjs',
    ],
    { encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 8000000 },
  );
  fs.writeFileSync(path.join(out, 'build.log'), (r.stdout || '') + (r.stderr || ''));
  if (r.status !== 0) throw Error(r.stderr || r.stdout);

  server = http.createServer((req, res) => {
    if (req.url === '/ui.js' || req.url === '/ui.css') {
      res.setHeader('Content-Type', req.url.endsWith('.js') ? 'application/javascript' : 'text/css');
      return res.end(fs.readFileSync(path.join(build, req.url.slice(1))));
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(
      '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"></head><body><div id="root"></div><script src="/ui.js"></script></body></html>',
    );
  });
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const origin = 'http://127.0.0.1:' + server.address().port;

  const pwDir = fs.readdirSync(path.join(root, 'node_modules/.pnpm')).find((x) => x.startsWith('playwright-core@'));
  const { chromium } = require(path.join(root, 'node_modules/.pnpm', pwDir, 'node_modules/playwright-core'));
  browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN', serviceWorkers: 'block' });
  await ctx.route('**/*', (route) => {
    const q = route.request();
    if (new URL(q.url()).origin !== origin || !['GET', 'HEAD'].includes(q.method())) {
      blocked++;
      return route.abort();
    }
    return route.continue();
  });

  const page = await ctx.newPage();
  const nav = page.getByTestId('module-context-subnav');
  const settle = () => page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))));
  async function open(url = '/work-management', width = 1440, height = 900) {
    await page.setViewportSize({ width, height });
    await page.goto(origin + url);
    await page.waitForFunction(() => Boolean(window.__navSet));
    await page.evaluate((isStudio) => window.__navSet({ studio: isStudio, inline: false, mounted: true, sidebar: 240, header: 56 }), url.startsWith('/content?'));
    await settle();
  }
  const metrics = () =>
    nav.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const m = document.querySelector('[data-app-shell-main="1"]');
      const h = document.querySelector('[data-app-shell-header="1"]');
      const mr = m.getBoundingClientRect();
      const hr = h.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const first = document.querySelector('#qa-first-content').getBoundingClientRect();
      return {
        top: r.top,
        bottom: r.bottom,
        left: r.left,
        width: r.width,
        height: r.height,
        headerBottom: hr.bottom,
        mainLeft: mr.left,
        mainWidth: mr.width,
        firstTop: first.top,
        bg: cs.backgroundColor,
        position: getComputedStyle(el.closest('[data-module-subnav-fixed]') || el).position,
      };
    });

  await test('FLUSH01', 'Sát dưới header (0px gap), full width main, cuộn 900px và chuyển tab HRM/Work', { path: '/work-management', scrollY: 900 }, async () => {
    await open('/work-management');
    const atZero = await metrics();
    await page.evaluate(() => scrollTo(0, 900));
    await settle();
    const atScroll = await metrics();
    await step(
      'Fixed sát header, không khoảng trống, không che nội dung',
      { atZero, atScroll },
      { fixed: true, flushUnderHeader: true, fullMainWidth: true, opaqueBg: true, stableOnScroll: true, contentClearAtZero: true },
      () => ({
        fixed: atScroll.position === 'fixed',
        flushUnderHeader: Math.abs(atZero.top - atZero.headerBottom) < 1 && Math.abs(atScroll.top - atScroll.headerBottom) < 1,
        fullMainWidth: Math.abs(atScroll.left - atScroll.mainLeft) < 1 && Math.abs(atScroll.width - atScroll.mainWidth) < 1,
        opaqueBg: atScroll.bg === 'rgb(10, 61, 48)',
        stableOnScroll: Math.abs(atScroll.top - atZero.top) < 1,
        contentClearAtZero: atZero.firstTop >= atZero.bottom + 12,
      }),
    );

    for (const target of ['/hrm/employees', '/hrm/shifts', '/hrm/attendance', '/hrm/leave', '/work-management']) {
      await nav.locator('a[href="' + target + '"]').click();
      await settle();
      await step('Điều hướng và active pill', target, { path: target, active: target, flush: true }, async () => {
        const m = await metrics();
        return {
          path: new URL(page.url()).pathname,
          active: await nav.locator('a[aria-current="page"]').getAttribute('href'),
          flush: Math.abs(m.top - m.headerBottom) < 1,
        };
      });
    }
    await nav.getByTestId('module-subnav-back-hub').click();
    await settle();
    await step('Quay về hub /hrm ẩn subnav', '/hrm', { path: '/hrm', hidden: true }, async () => ({
      path: new URL(page.url()).pathname,
      hidden: (await nav.count()) === 0,
    }));
  });

  await test('FLUSH02', 'Theo sidebar 240↔64px & Mobile 375px / 320px', { sidebars: [240, 64, 240], mobile: [375, 320] }, async () => {
    await open('/work-management');
    for (const sidebar of [240, 64, 240]) {
      await page.evaluate((v) => window.__navSet({ sidebar: v }), sidebar);
      await page.waitForTimeout(260);
      const m = await metrics();
      await step('Khớp mép main sau co/giãn sidebar', { sidebar, m }, { flush: true, left: true, width: true }, () => ({
        flush: Math.abs(m.top - m.headerBottom) < 1,
        left: Math.abs(m.left - m.mainLeft) < 1,
        width: Math.abs(m.width - m.mainWidth) < 1,
      }));
    }

    await open('/work-management', 375, 812);
    await page.evaluate(() => scrollTo(0, 800));
    await settle();
    const mob = await metrics();
    await nav.getByTestId('module-subnav-mobile-trigger').click();
    await page.getByRole('menuitem', { name: /Bảng công/ }).click();
    await settle();
    await step('Mobile 375px sát header & chọn route từ dropdown', '/hrm/attendance', { path: '/hrm/attendance', flush: true, fullWidth: true }, async () => {
      const m = await metrics();
      return {
        path: new URL(page.url()).pathname,
        flush: Math.abs(mob.top - mob.headerBottom) < 1 && Math.abs(m.top - m.headerBottom) < 1,
        fullWidth: Math.abs(m.left) < 1 && Math.abs(m.width - 375) < 1,
      };
    });

    await page.setViewportSize({ width: 320, height: 720 });
    await settle();
    await nav.getByTestId('module-subnav-mobile-trigger').click();
    await page.keyboard.press('Escape');
    await step('320px không tràn ngang & đóng Escape', '320px', { closed: true, noOverflow: true }, async () => ({
      closed: (await page.getByRole('menu').count()) === 0,
      noOverflow: await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    }));
  });

  await test('FLUSH03', 'Áp dụng toàn web app: 9 nhóm module, hubBackOnly, Content Studio & exclusions', { groupCount: 9 }, async () => {
    const routes = [
      '/funnel',
      '/landing-pages/pages',
      '/content-seo',
      '/ads',
      '/email-marketing',
      '/hrm/employees',
      '/work-management',
      '/sales/products',
      '/finance',
      '/settings?tab=account',
    ];
    for (const width of [1440, 375]) {
      for (const target of routes) {
        await open(target, width, 900);
        await nav.waitFor();
        await page.evaluate(() => scrollTo(0, 900));
        await settle();
        const m = await metrics();
        const cssOffset = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--app-fixed-top-offset').trim());
        await step('Route module fixed sát header & full width', { target, width }, { fixed: true, flush: true, fullWidth: true, opaque: true, hasOffsetVar: true, noOverflow: true }, () => ({
          fixed: m.position === 'fixed',
          flush: Math.abs(m.top - m.headerBottom) < 1,
          fullWidth: Math.abs(m.left - m.mainLeft) < 1 && Math.abs(m.width - m.mainWidth) < 1,
          opaque: m.bg === 'rgb(10, 61, 48)',
          hasOffsetVar: cssOffset.endsWith('px') && parseFloat(cssOffset) >= m.bottom - 1,
          noOverflow: m.left >= 0 && m.left + m.width <= width + 1,
        }));
      }
    }

    await open('/content?tab=create', 1440, 900);
    await nav.waitFor();
    await page.evaluate(() => scrollTo(0, 900));
    await settle();
    await step('Content Studio 2 hàng fixed sát header', '/content?tab=create', { fixed: true, flush: true, inlineInside: true }, () =>
      page.locator('[data-content-studio-navigation]').evaluate((dock) => {
        const dr = dock.getBoundingClientRect();
        const hr = document.querySelector('[data-app-shell-header="1"]').getBoundingClientRect();
        const nr = document.querySelector('[data-testid="module-context-subnav"]').getBoundingClientRect();
        return {
          fixed: getComputedStyle(dock).position === 'fixed',
          flush: Math.abs(dr.top - hr.bottom) < 1,
          inlineInside: nr.top > dr.top && nr.bottom <= dr.bottom,
        };
      }),
    );

    for (const hiddenRoute of ['/crm', '/landing-pages', '/messages', '/landing-pages/builder/qa', '/overview']) {
      await open(hiddenRoute, 1440, 900);
      const count = await nav.count();
      const offsetCleared = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--app-fixed-top-offset').trim() === '');
      await step('Route ẩn giữ nguyên policy & gỡ CSS offset', hiddenRoute, { count: 0, offsetCleared: true }, () => ({ count, offsetCleared }));
    }
  });

  await test('FLUSH04', 'Header động (font 20px / header 80px), click header & modal trên nav', { header: 80, fontSize: 20 }, async () => {
    await open('/sales/products', 768, 900);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '20px';
      window.__navSet({ header: 80 });
    });
    await page.waitForTimeout(120);
    await settle();
    const m = await metrics();
    await step('Bám sát header 80px và giữ chỗ nội dung đầu', m, { flush80: true, contentClear: true }, () => ({
      flush80: Math.abs(m.top - 80) < 1,
      contentClear: m.firstTop >= m.bottom + 12,
    }));

    await page.evaluate(() => document.querySelector('#qa-header').click());
    await page.evaluate(() => document.querySelector('#qa-dialog').showModal());
    await step('Header và modal vẫn nằm trên nav & thao tác được', 'header+modal', { headerClicked: true, modalOnTop: true }, () =>
      page.evaluate(() => {
        const b = document.querySelector('#qa-dialog-action');
        const r = b.getBoundingClientRect();
        return {
          headerClicked: window.__headerClicked === true,
          modalOnTop: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b,
        };
      }),
    );
    await page.evaluate(() => document.querySelector('#qa-dialog').close());
  });
})()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(async () => {
    const errors = [];
    try {
      await browser?.close();
    } catch (e) {
      errors.push(e.message);
    }
    try {
      if (server) await new Promise((res) => server.close(res));
    } catch (e) {
      errors.push(e.message);
    }
    const rem = spawnSync('docker', ['ps', '-aq', '--filter', 'name=^/' + name + '$'], { encoding: 'utf8', windowsHide: true });
    if (rem.status !== 0 || rem.stdout.trim()) errors.push('Owned build container remains');
    try {
      assert.deepEqual(source(), before.source);
    } catch {
      errors.push('Guarded source changed during test');
    }
    try {
      assert.deepEqual(B.runtime(), before.runtime);
    } catch {
      errors.push('Website runtime changed during test');
    }
    emit({
      type: 'cleanup',
      status: errors.length ? 'FAILED' : 'PASS',
      expected: { websiteWrites: false, ownedResources: 0, sourceUnchanged: true, runtimeUnchanged: true },
      actual: { websiteWrites: false, ownedResources: rem.stdout.trim() ? 1 : 0, blockedExternalRequests: blocked, errors },
    });
    process.exitCode = failed || errors.length ? 1 : 0;
  });
