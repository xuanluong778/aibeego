const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('../events.cjs');
const B = require('../content-ads-rewrite-repair/baseline.cjs');

const root = path.resolve(__dirname, '../../..');
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab-module-subnav-flush', id);
fs.mkdirSync(out, { recursive: true });

const ORIGIN = 'http://127.0.0.1:8080';
const pwDir = fs.readdirSync(path.join(root, 'node_modules/.pnpm')).find((x) => x.startsWith('playwright-core@'));
const pwPath = path.join(root, 'node_modules/.pnpm', pwDir, 'node_modules/playwright-core');
const { chromium } = require(pwPath);

function readDbCounts() {
  const r = spawnSync(
    'docker',
    [
      'exec',
      'marketingspa-postgres',
      'psql',
      '-U',
      'marketingspa',
      '-d',
      'marketingspa',
      '-At',
      '-c',
      'SELECT (SELECT count(*) FROM landing_pages),(SELECT count(*) FROM leads),(SELECT count(*) FROM customers),(SELECT count(*) FROM users),(SELECT count(*) FROM work_tasks);',
    ],
    { encoding: 'utf8', windowsHide: true, timeout: 15000 },
  );
  assert.equal(r.status, 0, 'psql read failed: ' + r.stderr);
  return (r.stdout || '').trim();
}

let browser;
let failed = false;
let apiMocks = 0;
let externalBlocked = 0;
const diagnostics = [];

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', status: 'PASS', title, input, expected, actual });
  } catch (e) {
    emit({ type: 'assertion', status: 'FAILED', title, input, expected, actual: actual ?? e.message });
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
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });
}

(async () => {
  const beforeRuntime = B.runtime();
  const beforeDb = readDbCounts();

  emit({
    type: 'setup',
    status: 'PASS',
    expected: { realApiWrites: false, dbBaseline: beforeDb },
    actual: { origin: ORIGIN, realApiWrites: false, dbBaseline: beforeDb },
  });

  process.env.BG_PLAYWRIGHT_MODULE = pwPath;
  const legacy = require(path.join(root, 'scripts/audit-dark-theme-ui.cjs'));

  browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa-flush-nav', organizationId: 'theme-qa-org', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });

  await ctx.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      apiMocks++;
      const p = u.pathname.slice('/api/v1'.length);
      if (p === '/auth/me' || p === '/auth/locale') {
        return route.fulfill({
          json: {
            ...legacy.user,
            id: 'qa-flush-nav',
            name: 'QA Flush Nav',
            email: 'qa-flush@example.invalid',
            role: 'SUPER_ADMIN',
            accountScope: 'FULL',
            permissions: ['lead.read', 'lead.write', 'work.read', 'work.write'],
            organization: { ...legacy.user.organization, id: legacy.user.organizationId },
          },
        });
      }
      if (p === '/landing-pages') {
        return route.fulfill({
          json: {
            items: Array.from({ length: 16 }, (_, idx) => ({
              id: `lp-qa-${idx + 1}`,
              name: `Trang mẫu QA ${idx + 1}`,
              slug: `trang-mau-qa-${idx + 1}`,
              status: idx % 2 === 0 ? 'PUBLISHED' : 'DRAFT',
              theme: 'emerald',
              updatedAt: '2027-01-02T08:00:00.000Z',
              publicPath: `/p/trang-mau-qa-${idx + 1}`,
              visits: 100 + idx,
              leads: 10 + idx,
              conversionRate: 10,
            })),
          },
        });
      }
      if (p === '/work-workspaces/projects') {
        return route.fulfill({
          json: [
            {
              id: 'qa-p1',
              organizationId: 'theme-qa-org',
              name: 'Dự án QA',
              description: 'Bảng việc QA',
              isArchived: false,
              _count: { tasks: 4 },
            },
          ],
        });
      }
      if (p === '/work-workspaces/context') {
        return route.fulfill({
          json: {
            ...legacy.user,
            id: 'qa-flush-nav',
            organizationId: 'theme-qa-org',
            role: 'SUPER_ADMIN',
            permissions: ['work.project.write', 'work.task.write'],
          },
        });
      }
      if (p === '/work-workspaces/roster') {
        return route.fulfill({ json: { items: [] } });
      }
      if (p === '/work-management/projects/qa-p1') {
        return route.fulfill({
          json: {
            id: 'qa-p1',
            organizationId: 'theme-qa-org',
            name: 'Dự án QA',
            description: 'Bảng việc QA',
            isArchived: false,
            documents: [],
            columns: [
              { id: 'c1', name: 'Cần làm', key: 'TODO', sortOrder: 0 },
              { id: 'c2', name: 'Đang làm', key: 'IN_PROGRESS', sortOrder: 1 },
              { id: 'c3', name: 'Chờ duyệt', key: 'REVIEW', sortOrder: 2 },
            ],
            tasks: [
              {
                id: 't1',
                projectId: 'qa-p1',
                organizationId: 'theme-qa-org',
                title: 'Kiểm tra header & subnav cố định',
                description: 'Kiểm thử sát dưới header',
                columnId: 'c1',
                columnKey: 'TODO',
                priority: 'HIGH',
                version: 1,
                labels: [],
                checklist: [{ id: 'ck1', title: 'Sát header', isDone: true }],
                assignees: [],
                watchers: [],
                commentCount: 1,
                attachmentCount: 0,
                capabilities: { edit: true },
              },
              {
                id: 't2',
                projectId: 'qa-p1',
                organizationId: 'theme-qa-org',
                title: 'Rà soát 9 nhóm module',
                description: '',
                columnId: 'c2',
                columnKey: 'IN_PROGRESS',
                priority: 'MEDIUM',
                version: 1,
                labels: [],
                checklist: [],
                assignees: [],
                watchers: [],
                commentCount: 0,
                attachmentCount: 0,
                capabilities: { edit: true },
              },
            ],
          },
        });
      }
      if (p === '/landing-pages/templates') return route.fulfill({ json: [] });
      if (p === '/organizations/vertical-templates') return route.fulfill({ json: { packs: [] } });
      if (p === '/content-marketing/status') return route.fulfill({ json: { aiConfigured: true, model: 'fixture' } });
      if (p === '/content-ai/bootstrap') {
        return route.fulfill({ json: { user: { plan: 'PRO' }, connectedSites: [], writingSkills: [], defaultWritingSkillId: null } });
      }
      if (p.startsWith('/content-ai/projects')) return route.fulfill({ json: { items: [] } });
      return legacy.fixture(route);
    }
    if (u.origin !== ORIGIN || u.pathname.startsWith('/socket.io') || !['GET', 'HEAD'].includes(req.method())) {
      externalBlocked++;
      return route.abort();
    }
    return route.continue();
  });

  const page = await ctx.newPage();
  page.on('pageerror', (e) => diagnostics.push({ url: page.url(), message: e.message }));
  const nav = page.getByTestId('module-context-subnav');

  async function open(target, width = 1440) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(ORIGIN + target, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-app-shell-main="1"]').waitFor({ timeout: 25000 });
    await page.evaluate(() => {
      const m = document.querySelector('[data-app-shell-main="1"]');
      if (m && !document.getElementById('qa-flush-long-tail')) {
        const tail = document.createElement('div');
        tail.id = 'qa-flush-long-tail';
        tail.style.height = '2200px';
        m.appendChild(tail);
      }
    });
    await page.waitForTimeout(300);
  }

  const metrics = () =>
    nav.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const fixed = el.closest('[data-module-subnav-fixed]') || el.closest('[data-content-studio-navigation]');
      const header = document.querySelector('[data-app-shell-header="1"]');
      const main = document.querySelector('[data-app-shell-main="1"]');
      const mr = main.getBoundingClientRect();
      return {
        top: r.top,
        bottom: r.bottom,
        left: r.left,
        width: r.width,
        height: r.height,
        headerBottom: header?.getBoundingClientRect().bottom || 0,
        mainLeft: mr.left,
        mainWidth: mr.width,
        bg: getComputedStyle(el).backgroundColor,
        position: getComputedStyle(fixed || el).position,
        scrollY: window.scrollY,
      };
    });

  await test('FLUSH-LOC-01', 'Live localhost:8080 · Work Management & HRM sát header 0px gap, full width & cuộn 900px', { paths: ['/work-management', '/hrm/employees', '/hrm/shifts', '/hrm/attendance', '/hrm/leave'] }, async () => {
    for (const width of [1440, 375]) {
      for (const target of ['/work-management', '/hrm/employees', '/hrm/shifts', '/hrm/attendance', '/hrm/leave']) {
        await open(target, width);
        await nav.waitFor({ timeout: 15000 });
        const beforeScroll = await metrics();
        await page.evaluate(() => scrollTo(0, 900));
        await page.waitForTimeout(150);
        const afterScroll = await metrics();
        await step('Fixed sát header không khoảng trống', { target, width, beforeScroll, afterScroll }, { fixed: true, flush: true, fullWidth: true, opaque: true, stable: true, noOverflow: true }, () => ({
          fixed: afterScroll.position === 'fixed',
          flush: Math.abs(beforeScroll.top - beforeScroll.headerBottom) < 1 && Math.abs(afterScroll.top - afterScroll.headerBottom) < 1,
          fullWidth: Math.abs(afterScroll.left - afterScroll.mainLeft) < 1 && Math.abs(afterScroll.width - afterScroll.mainWidth) < 1,
          opaque: afterScroll.bg === 'rgb(10, 61, 48)',
          stable: Math.abs(afterScroll.top - beforeScroll.top) < 1,
          noOverflow: afterScroll.left >= 0 && afterScroll.left + afterScroll.width <= width + 1,
        }));
        if (target === '/work-management' && width === 1440) {
          await page.evaluate(() => scrollTo(0, 220));
          await page.waitForTimeout(150);
          await page.screenshot({ path: path.join(out, 'desktop.png') });
        }
      }
    }
  });

  await test('FLUSH-LOC-02', 'Live localhost:8080 · Toàn bộ 9 nhóm module, /content-seo, /landing-pages/pages & /content', { routesCount: 11 }, async () => {
    const routes = [
      '/funnel',
      '/landing-pages/pages',
      '/content-seo',
      '/ads',
      '/email-marketing',
      '/sales/products',
      '/finance',
      '/business-goals',
      '/settings?tab=account',
    ];
    for (const target of routes) {
      await open(target, 1440);
      await nav.waitFor({ timeout: 15000 });
      await page.evaluate(() => scrollTo(0, 900));
      await page.waitForTimeout(150);
      const m = await metrics();
      await step('Fixed sát header toàn web app', { target, m }, { fixed: true, flush: true, fullWidth: true, opaque: true }, () => ({
        fixed: m.position === 'fixed',
        flush: Math.abs(m.top - m.headerBottom) < 1,
        fullWidth: Math.abs(m.left - m.mainLeft) < 1 && Math.abs(m.width - m.mainWidth) < 1,
        opaque: m.bg === 'rgb(10, 61, 48)',
      }));

      if (target === '/content-seo') {
        await step('Content SEO center tabs không bị subnav che', '/content-seo', true, () =>
          page.evaluate(() => {
            const sub = document.querySelector('[data-testid="module-context-subnav"]').getBoundingClientRect();
            const bar = document.querySelector('[data-ca-tabs-bar="1"]').getBoundingClientRect();
            return bar.top >= sub.bottom - 1;
          }),
        );
      }
      if (target === '/landing-pages/pages') {
        await page.evaluate(() => scrollTo(0, 320));
        await page.waitForTimeout(150);
        await step('Landing Pages action bar không trượt dưới subnav', '/landing-pages/pages', true, () =>
          page.evaluate(() => {
            const sub = document.querySelector('[data-testid="module-context-subnav"]').getBoundingClientRect();
            const bar = document.querySelector('[data-lp-pages-status-filters]')?.parentElement?.getBoundingClientRect();
            return Boolean(bar) && bar.top >= sub.bottom - 1;
          }),
        );
      }
    }

    await open('/content?tab=create', 1440);
    await nav.waitFor({ timeout: 15000 });
    await page.evaluate(() => scrollTo(0, 900));
    await page.waitForTimeout(150);
    await step('Content Studio 2 hàng fixed sát header', '/content?tab=create', true, () =>
      page.locator('[data-content-studio-navigation]').evaluate((dock) => {
        const dr = dock.getBoundingClientRect();
        const hr = document.querySelector('[data-app-shell-header="1"]').getBoundingClientRect();
        return getComputedStyle(dock).position === 'fixed' && Math.abs(dr.top - hr.bottom) < 1;
      }),
    );
    await open('/work-management', 375);
    await page.evaluate(() => scrollTo(0, 500));
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(out, 'mobile.png') });
  });

  await test('FLUSH-LOC-03', 'Live localhost:8080 · Sidebar collapse/expand, routes ẩn & 0 pageerror', { hidden: ['/crm', '/overview', '/messages'] }, async () => {
    await open('/work-management', 1440);
    await nav.waitFor({ timeout: 15000 });
    const toggle = page.getByTestId('main-app-sidebar-toggle');
    if (await toggle.isVisible()) {
      await toggle.click();
      await page.waitForTimeout(300);
      await step('Mép nav bám main sau khi thu gọn sidebar', 'sidebar toggle', true, async () => {
        const m = await metrics();
        return Math.abs(m.left - m.mainLeft) < 1 && Math.abs(m.width - m.mainWidth) < 1 && Math.abs(m.top - m.headerBottom) < 1;
      });
      await toggle.click();
      await page.waitForTimeout(300);
    }
    for (const target of ['/crm', '/overview', '/messages']) {
      await open(target, 1440);
      await step('Route ẩn không render nav & gỡ CSS offset', target, { count: 0, offsetCleared: true }, async () => ({
        count: await nav.count(),
        offsetCleared: await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--app-fixed-top-offset').trim() === ''),
      }));
    }
    await step('Không phát sinh pageerror trên bundle thật', 'diagnostics', 0, () => diagnostics.length);
  });

  const errors = [];
  try {
    await browser.close();
    browser = null;
  } catch (e) {
    errors.push(e.message);
  }
  const afterRuntime = B.runtime();
  const afterDb = readDbCounts();
  try {
    assert.deepEqual(afterRuntime, beforeRuntime);
  } catch (e) {
    errors.push('Website runtime changed: ' + e.message);
  }
  if (afterDb !== beforeDb) errors.push(`DB counts changed: ${beforeDb} -> ${afterDb}`);
  fs.writeFileSync(path.join(out, 'browser-diagnostics.json'), JSON.stringify(diagnostics, null, 2));
  emit({
    type: 'cleanup',
    status: errors.length ? 'FAILED' : 'PASS',
    expected: { realApiWrites: false, dbCountsUnchanged: true, runtimeUnchanged: true },
    actual: { realApiWrites: false, apiFixtureRequests: apiMocks, blockedExternalRequests: externalBlocked, dbCounts: afterDb, errors },
  });
  process.exitCode = failed || errors.length ? 1 : 0;
})().catch(async (e) => {
  failed = true;
  emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  try {
    await browser?.close();
  } catch {
    /* ignore */
  }
  process.exitCode = 1;
});
