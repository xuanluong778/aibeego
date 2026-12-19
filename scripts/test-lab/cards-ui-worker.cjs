const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const ROOT = path.resolve(__dirname, '../..');
const runId = process.argv[2];
if (!/^[a-f0-9]{12}$/.test(runId || '')) throw new Error('Invalid Test Lab run ID');
const live = process.argv.includes('--public');
const origin = live ? 'https://test.aibeego.com' : 'http://127.0.0.1:4320';
const image = 'aibeego-web:local-app-surfaces-3d-20261212';
const name = 'cards-ui-' + runId,
  network = name + '-net',
  label = 'aibeego.cards-ui=' + runId;
const out = path.join(ROOT, 'tmp/test-lab', runId),
  baselineFile = path.join(out, 'cards-baseline.json');
const cleanupOnly = process.argv.includes('--cleanup-only');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser,
  failed = false;
let baseline = {
  browserLaunched: false,
  browserClosed: false,
  liveWebId: null,
  portInitiallyOpen: false,
};
const contexts = new Set();
let playwrightModule;
try {
  playwrightModule = require.resolve('playwright');
} catch {
  playwrightModule = require.resolve(
    path.join(ROOT, 'tmp/overview-qa-tools/node_modules/playwright'),
  );
}
const playwright = require(playwrightModule);
process.env.BG_PLAYWRIGHT_MODULE = playwrightModule;
const legacy = require('../audit-dark-theme-ui.cjs');

// Fixed navigation contract, independent of CSS and renderer implementation.
const hubs = [
  {
    path: '/content-marketing',
    links: [
      '/content?tab=create&section=ad',
      '/content?tab=create&section=personal',
      '/content?tab=create&section=facebook-check',
      '/content?tab=create&section=video-transcript',
      '/content?tab=library',
      '/content?tab=auto-post',
      '/content?tab=schedule',
      '/content?tab=channels',
      '/teleprompter',
    ],
  },
  { path: '/crm', links: ['/customers', '/leads', '/funnel'] },
  { path: '/advertising', links: ['/ads', '/attribution'] },
  {
    path: '/messaging',
    links: [
      '/automation?tab=campaigns',
      '/automation?tab=audience',
      '/automation?tab=flows',
      '/chatbot-cskh',
      '/email-marketing',
      '/zalo-marketing',
    ],
  },
  {
    path: '/hrm',
    links: [
      '/hrm/employees',
      '/hrm/shifts',
      '/hrm/attendance',
      '/hrm/leave',
      '/work-management',
      '/work-management/my',
      '/work-management/dashboard',
      '/work-management/calendar',
    ],
  },
  {
    path: '/sales',
    links: [
      '/sales/orders',
      '/sales/products',
      '/sales/inventory',
      '/sales/stock-movements',
      '/sales/stocktake',
      '/sales/purchases',
      '/sales/reports',
    ],
  },
  { path: '/finance-billing', links: ['/finance', '/business-goals', '/affiliate', '/credits'] },
  {
    path: '/settings',
    links: [
      '/settings?tab=account',
      '/settings?tab=language',
      '/settings?tab=knowledge',
      '/settings?tab=connections',
      '/settings?tab=api',
      '/settings?tab=system',
      '/settings?tab=assignment',
    ],
  },
];
const featureSelector = '[data-app-shell-main="1"] a[class~="min-h-[148px]"]';
const fixtureInput = {
  leads: 7,
  appointments: 2,
  staleLeads: 1,
  pipelineNew: 7,
  landing: { total: 12, published: 7, draft: 4, archived: 1, templates: 20 },
  sales: { revenue: 1200000, orderCount: 3, aov: 400000, inventoryValue: 900000, lowStock: 2 },
};
function docker(args, allowFailure = false) {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 120000,
    maxBuffer: 4 * 1024 * 1024,
  });
  if (!allowFailure && (r.error || r.status !== 0))
    throw new Error(r.error?.message || r.stderr || 'Docker failed');
  return { status: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
}
function saveBaseline() {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(baselineFile, JSON.stringify(baseline));
}
async function step(title, input, expected, read) {
  let actual;
  try {
    actual = await read();
    assert.deepStrictEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (error) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? error.message,
      status: 'FAILED',
    });
    throw error;
  }
}
async function runCase(id, title, input, action) {
  await context.run(id, async () => {
    emit({
      type: 'case-start',
      id,
      title,
      layer: 'Chromium + image production; API fixture, không DB/provider',
      input: { ...input, fixture: fixtureInput },
    });
    emit({
      type: 'setup',
      status: 'PASS',
      input: { origin, newContext: true },
      expected: { browserContexts: 0 },
      actual: { browserContexts: browser.contexts().length },
    });
    let error;
    try {
      assert.equal(browser.contexts().length, 0);
      await action();
    } catch (e) {
      error = e;
      failed = true;
      for (const c of contexts) {
        for (const page of c.pages()) {
          try {
            const file = id + '-failure.png';
            await page.screenshot({ path: path.join(out, file), fullPage: true });
            emit({
              type: 'diagnostic',
              status: 'OBSERVED',
              title: 'DOM khi assertion lỗi',
              actual: {
                screenshot: file,
                url: page.url(),
                overflowingText: await page
                  .locator(featureSelector + ' h3, ' + featureSelector + ' p')
                  .evaluateAll((nodes) =>
                    nodes
                      .filter((n) => n.scrollWidth > n.clientWidth + 1)
                      .map((n) => ({
                        text: n.textContent,
                        client: n.clientWidth,
                        scroll: n.scrollWidth,
                        display: getComputedStyle(n).display,
                      })),
                  ),
              },
            });
          } catch (diagnosticError) {
            emit({ type: 'diagnostic', status: 'OBSERVED', actual: diagnosticError.message });
          }
        }
      }
    } finally {
      try {
        for (const c of contexts) await c.close();
        contexts.clear();
        assert.equal(browser.contexts().length, 0);
        emit({
          type: 'teardown-case',
          status: 'PASS',
          expected: { browserContexts: 0 },
          actual: { browserContexts: browser.contexts().length },
        });
      } catch (e) {
        error ||= e;
        failed = true;
        emit({ type: 'teardown-case', status: 'FAILED', actual: e.message });
      }
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
async function open(routePath, options = {}) {
  const locale = options.locale || 'vi';
  const c = await browser.newContext({
    viewport: options.viewport || { width: 1440, height: 1000 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    reducedMotion: options.reducedMotion || 'no-preference',
    serviceWorkers: 'block',
  });
  contexts.add(c);
  await c.addInitScript(
    ({ locale }) => {
      const payload = btoa(
        JSON.stringify({ sub: 'theme-qa-user', exp: Math.floor(Date.now() / 1000) + 3600 }),
      );
      localStorage.setItem('ms_access_token', 'fixture.' + payload + '.fixture');
      localStorage.setItem('maz.uiLocale', locale);
      localStorage.setItem('ms_auth_session_epoch', '0');
      localStorage.setItem('ms_auth_token_epoch', '0');
    },
    { locale },
  );
  const caseId = context.getStore(),
    requests = [];
  await c.route('**/*', (route) =>
    context.run(caseId, async () => {
      const request = route.request(),
        url = new URL(request.url());
      if (url.pathname.startsWith('/api/v1/')) {
        const endpoint = url.pathname.slice('/api/v1'.length);
        requests.push({ method: request.method(), path: endpoint });
        let data;
        if (endpoint === '/auth/me' || endpoint === '/auth/locale')
          data = { ...legacy.user, uiLocale: locale };
        else if (endpoint === '/leads')
          data = { items: [], total: 7, page: 1, pageSize: 1, totalPages: 7 };
        else if (endpoint === '/appointments/calendar')
          data = [
            { id: 'qa-appointment-1', status: 'ARRIVED' },
            { id: 'qa-appointment-2', status: 'BOOKED' },
          ];
        else if (endpoint === '/leads/alerts/stale')
          data = [{ id: 'qa-stale-1', name: 'Khách QA', createdAt: '2026-12-11T02:00:00Z' }];
        else if (endpoint === '/leads/pipeline-counts')
          data = { NEW: 7, CONTACTED: 4, BOOKED: 2, VISITED: 1, PURCHASED: 1 };
        else if (endpoint === '/landing-pages/overview')
          data = { ...fixtureInput.landing, recent: [], defaultSubdomainHint: '' };
        else if (endpoint === '/sales/reports/summary')
          data = {
            kpis: fixtureInput.sales,
            summary: { revenue: 1200000, profit: 900000, orders: 3 },
            byDay: [],
            topProducts: [],
            items: [],
          };
        const fulfill = async (response) => {
          emit({
            type: 'call',
            title: request.method() + ' ' + endpoint,
            status: 'OBSERVED',
            input: { method: request.method(), path: endpoint },
            expected: 'Fixture cố định; assertion UI kiểm chứng kết quả',
            actual: response.json ?? response.body,
          });
          await route.fulfill(response);
        };
        if (data !== undefined) await fulfill({ status: 200, json: data });
        else await legacy.fixture({ request: () => request, fulfill });
        return;
      }
      if (
        url.origin !== origin ||
        url.pathname.startsWith('/socket.io/') ||
        !['GET', 'HEAD'].includes(request.method())
      )
        return route.abort('blockedbyclient');
      await route.continue();
    }),
  );
  const page = await c.newPage(),
    errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + routePath, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('[data-app-shell-main="1"]').waitFor({ timeout: 20000 });
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  return { page, errors, requests, c };
}
async function main() {
  fs.mkdirSync(out, { recursive: true });
  assert.equal(docker(['ps', '-aq', '--filter', 'label=' + label]).stdout, '');
  assert.equal(docker(['network', 'ls', '-q', '--filter', 'label=' + label]).stdout, '');
  if (!live) {
    try {
      await fetch(origin, { signal: AbortSignal.timeout(700) });
      baseline.portInitiallyOpen = true;
    } catch {}
    saveBaseline();
    if (baseline.portInitiallyOpen)
      throw new Error('Cổng 4320 đang được dùng; không can thiệp dịch vụ khác');
    docker(['network', 'create', '--label', label, network]);
    docker([
      'run',
      '--detach',
      '--name',
      name,
      '--label',
      label,
      '--network',
      network,
      '--publish',
      '127.0.0.1:4320:3000',
      '--env',
      'HOSTNAME=0.0.0.0',
      '--env',
      'API_INTERNAL_URL=http://127.0.0.1:9',
      image,
    ]);
  } else {
    const web = JSON.parse(docker(['inspect', 'marketingspa-web']).stdout)[0];
    assert.equal(web.Config.Image, image);
    baseline.liveWebId = web.Id;
    saveBaseline();
  }
  const current = live ? 'marketingspa-web' : name;
  const release = JSON.parse(
    docker(['exec', current, 'cat', '/app/app-surfaces-3d-release.json']).stdout,
  );
  for (const [file, hash] of Object.entries(release.sources))
    assert.equal(
      crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(ROOT, file)))
        .digest('hex'),
      hash,
      'Built source: ' + file,
    );
  let ready = false;
  for (let i = 0; i < 40; i++) {
    try {
      if (
        (await fetch(origin + '/content-marketing', { signal: AbortSignal.timeout(3000) }))
          .status === 200
      ) {
        ready = true;
        break;
      }
    } catch {}
    await pause(300);
  }
  assert.equal(ready, true, 'Production web ready');
  emit({
    type: 'setup',
    status: 'PASS',
    input: { origin, image, fixture: fixtureInput },
    expected: 'Đúng artifact đã build, API cô lập, không thay đổi JavaScript nghiệp vụ',
    actual: {
      release: release.release,
      sourceHashesMatch: true,
      existingStaticAssetsUnchanged: release.existingStaticAssetsUnchanged,
      javascriptLogicUnchanged: release.javascriptLogicUnchanged,
      databaseUsed: false,
    },
  });
  const options = { headless: true };
  if (process.platform === 'win32') {
    const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
    const executable = fs
      .readdirSync(cache)
      .filter((x) => /^chromium-\d+$/.test(x))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
      .map((x) => path.join(cache, x, 'chrome-win64/chrome.exe'))
      .find((x) => fs.existsSync(x));
    if (executable) options.executablePath = executable;
  }
  baseline.browserLaunched = true;
  saveBaseline();
  browser = await playwright.chromium.launch(options);
  for (const [index, hub] of hubs.entries()) {
    await runCase(
      'CARD3D-' + String(index + 1).padStart(2, '0'),
      'Box chức năng 3D và link đúng: ' + hub.path,
      { path: hub.path, expectedLinks: hub.links },
      async () => {
        const { page, errors } = await open(hub.path);
        await page.locator(featureSelector).first().waitFor();
        await step('Giữ số lượng, thứ tự và URL chức năng', { route: hub.path }, hub.links, () =>
          page
            .locator(featureSelector)
            .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href'))),
        );
        await step(
          'Mọi box nổi, có nền phân lớp và icon vector 3D',
          { count: hub.links.length },
          {
            cards: hub.links.length,
            raised: true,
            iconDepth: true,
            uprightText: true,
            runtimeErrors: [],
          },
          async () => ({
            ...(await page.locator(featureSelector).evaluateAll((nodes) => ({
              cards: nodes.length,
              raised: nodes.every((node) => {
                const css = getComputedStyle(node);
                return (
                  css.boxShadow.includes('0px 5px 0px') &&
                  css.backgroundImage.includes('linear-gradient')
                );
              }),
              iconDepth: nodes.every((node) => {
                const plate = node.querySelector(':scope > div:first-of-type > div:first-child');
                return (
                  getComputedStyle(plate).boxShadow.includes('0px 4px 0px') &&
                  plate.querySelector('svg')?.getBoundingClientRect().width >= 24
                );
              }),
              uprightText: nodes.every(
                (node) => getComputedStyle(node.querySelector('h3')).transform === 'none',
              ),
            }))),
            runtimeErrors: errors,
          }),
        );
        if (index === 0)
          await page.screenshot({ path: path.join(out, 'desktop.png'), fullPage: true });
      },
    );
  }
  await runCase(
    'CARD3D-09',
    'KPI CRM giữ dữ liệu và có khối nổi',
    { path: '/crm', expectedValues: ['7', '2', '1', '7'] },
    async () => {
      const { page } = await open('/crm');
      const selector =
        '[data-app-shell-main] div[class~="rounded-xl"][class~="border"][class~="bg-white/5"][class~="p-4"]';
      await step(
        '4 KPI đúng fixture và có chiều sâu',
        fixtureInput,
        { values: ['7', '2', '1', '7'], raised: true },
        () =>
          page.locator(selector).evaluateAll((nodes) => ({
            values: nodes.map((node) => node.querySelectorAll(':scope > p')[1]?.textContent),
            raised:
              nodes.length === 4 &&
              nodes.every((node) => getComputedStyle(node).boxShadow.includes('0px 4px 0px')),
          })),
      );
    },
  );
  await runCase(
    'CARD3D-10',
    'Các kiểu box ngoài hub: Landing Page và Content Studio',
    { paths: ['/landing-pages', '/content?tab=create&section=ad'] },
    async () => {
      const { page } = await open('/landing-pages');
      await page.locator('[data-lp-overview-stat]').first().waitFor();
      await step(
        '4 box thống kê Landing Page có số liệu và chiều sâu',
        fixtureInput.landing,
        { count: 4, raised: true },
        () =>
          page.locator('[data-lp-overview-stat]').evaluateAll((nodes) => ({
            count: nodes.length,
            raised: nodes.every((node) => getComputedStyle(node).boxShadow.includes('0px 4px 0px')),
          })),
      );
      const next = await open('/content?tab=create&section=ad');
      await step(
        'Các panel trung tính trong Content Studio nổi 3D',
        { path: '/content?tab=create&section=ad' },
        { found: true, raised: true, runtimeErrors: [] },
        async () => ({
          ...(await next.page
            .locator(
              '[data-app-shell-main] div[class~="border"][class*="rounded-"]:is([class~="bg-card"], [class~="bg-white"], [class*="bg-slate-50"])',
            )
            .evaluateAll((nodes) => ({
              found: nodes.length > 0,
              raised: nodes.every((node) =>
                getComputedStyle(node).boxShadow.includes('0px 4px 0px'),
              ),
            }))),
          runtimeErrors: next.errors,
        }),
      );
    },
  );
  await runCase(
    'CARD3D-11',
    'Hover sáng viền, nhấc thẻ; focus và điều hướng hoạt động',
    { path: '/content-marketing' },
    async () => {
      const { page } = await open('/content-marketing');
      const card = page.locator(featureSelector).first();
      await card.hover();
      await page.waitForFunction((selector) => {
        const css = getComputedStyle(document.querySelector(selector));
        return css.borderColor === 'rgb(255, 180, 119)' && css.translate === '0px -5px';
      }, featureSelector);
      await step(
        'Hover hoàn tất hiệu ứng sáng và nâng box',
        { pointer: 'mouse' },
        { border: 'rgb(255, 180, 119)', translate: '0px -5px', glow: true },
        () =>
          card.evaluate((node) => {
            const css = getComputedStyle(node);
            return {
              border: css.borderColor,
              translate: css.translate,
              glow: css.boxShadow.includes('255, 171, 74'),
            };
          }),
      );
      await page.mouse.move(1, 1);
      await card.focus();
      await step(
        'Focus bàn phím rõ ràng',
        { action: 'focus first feature' },
        { style: 'solid', width: '2px' },
        () =>
          card.evaluate((node) => ({
            style: getComputedStyle(node).outlineStyle,
            width: getComputedStyle(node).outlineWidth,
          })),
      );
      await page.route('**/content?tab=create&section=ad', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<p>Navigation target fixture</p>' }),
      );
      await card.click();
      await page.waitForURL('**/content?tab=create&section=ad');
      await step(
        'Nhấp mở đúng URL công cụ',
        { destination: 'fixture document; không kiểm thử trang đích' },
        '/content?tab=create&section=ad',
        () => {
          const u = new URL(page.url());
          return u.pathname + u.search;
        },
      );
    },
  );
  await runCase(
    'CARD3D-12',
    'Bố cục responsive, chữ không tràn box',
    { widths: [320, 390, 768, 1440] },
    async () => {
      const { page } = await open('/content-marketing');
      // Nine Content Marketing cards form three balanced desktop columns.
      for (const [width, columns] of [
        [320, 1],
        [390, 1],
        [768, 2],
        [1440, 3],
      ]) {
        await page.setViewportSize({ width, height: 1000 });
        // Allow the shell's responsive width transition and font layout to settle.
        // The same contract must converge within 5 seconds; no fixture/oracle changes.
        await page.waitForFunction(
          ({ selector, columns }) => {
            const card = document.querySelector(selector);
            return (
              card &&
              getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length ===
                columns &&
              document.documentElement.scrollWidth <= innerWidth + 1 &&
              [...document.querySelectorAll(selector + ' h3, ' + selector + ' p')].every(
                (node) => node.scrollWidth <= node.clientWidth + 1,
              )
            );
          },
          { selector: featureSelector, columns },
          { timeout: 5000 },
        );
        await step(
          'Bố cục ở ' + width + 'px',
          { width },
          { columns, noOverflow: true, textFits: true },
          () =>
            page.evaluate((selector) => {
              const card = document.querySelector(selector);
              return {
                columns: getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length,
                noOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
                textFits: [
                  ...document.querySelectorAll(selector + ' h3, ' + selector + ' p'),
                ].every((node) => node.scrollWidth <= node.clientWidth + 1),
              };
            }, featureSelector),
        );
        if (width === 390)
          await page.screenshot({ path: path.join(out, 'mobile.png'), fullPage: true });
      }
    },
  );
  await runCase(
    'CARD3D-13',
    'Độ tương phản chữ và icon vector sắc nét',
    { path: '/content-marketing', contrastMinimum: 4.5, iconMinimum: 24 },
    async () => {
      const { page } = await open('/content-marketing');
      await step(
        'Chữ dễ đọc ở mọi điểm nền gradient, icon là SVG',
        { minimumContrast: 4.5 },
        { readable: true, svgIcons: true, noTextBlur: true },
        () =>
          page.locator(featureSelector).evaluateAll((nodes) => {
            const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
            const lum = (a) => {
              const v = a.slice(0, 3).map((n) => {
                const c = n / 255;
                return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
            };
            const readable = nodes.every((card) => {
              const colors = (
                getComputedStyle(card).backgroundImage.match(/rgba?\([^)]+\)/g) || []
              ).map(rgb);
              return (
                colors.length >= 2 &&
                [card.querySelector('h3'), card.querySelector('p')].every((node) => {
                  const css = getComputedStyle(node),
                    fg = rgb(
                      css.webkitTextFillColor === 'currentcolor'
                        ? css.color
                        : css.webkitTextFillColor,
                    );
                  return colors.every((bg) => {
                    const alpha = fg[3] ?? 1,
                      mixed = fg.slice(0, 3).map((v, i) => v * alpha + bg[i] * (1 - alpha));
                    return (
                      (Math.max(lum(mixed), lum(bg)) + 0.05) /
                        (Math.min(lum(mixed), lum(bg)) + 0.05) >=
                      4.5
                    );
                  });
                })
              );
            });
            return {
              readable,
              svgIcons: nodes.every((card) => {
                const svg = card.querySelector(':scope > div:first-of-type > div:first-child svg');
                return (
                  svg?.namespaceURI === 'http://www.w3.org/2000/svg' &&
                  svg.getBoundingClientRect().width >= 24
                );
              }),
              noTextBlur: nodes.every(
                (card) => getComputedStyle(card.querySelector('h3')).filter === 'none',
              ),
            };
          }),
      );
    },
  );
  await runCase(
    'CARD3D-14',
    'Giảm chuyển động vẫn giữ viền sáng',
    { reducedMotion: 'reduce' },
    async () => {
      const { page } = await open('/content-marketing', { reducedMotion: 'reduce' });
      const card = page.locator(featureSelector).first();
      await card.hover();
      await step(
        'Không dịch chuyển/animation khi người dùng yêu cầu giảm chuyển động',
        { hover: true },
        { translate: 'none', transform: 'none', transition: '0s', border: 'rgb(255, 180, 119)' },
        () =>
          card.evaluate((node) => {
            const css = getComputedStyle(node);
            return {
              translate: css.translate,
              transform: css.transform,
              transition: css.transitionDuration,
              border: css.borderColor,
            };
          }),
      );
    },
  );
  await runCase(
    'CARD3D-15',
    'Form nhập liệu và dialog khách hàng vẫn hoạt động',
    { path: '/customers', input: 'Khách kiểm tra box 3D' },
    async () => {
      const { page, requests } = await open('/customers');
      await page.getByRole('button', { name: /Thêm khách hàng/ }).click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const field = dialog.locator('input').first();
      await field.fill('Khách kiểm tra box 3D');
      await step(
        'Nhập được dữ liệu, chưa gửi lưu',
        { value: 'Khách kiểm tra box 3D' },
        { value: 'Khách kiểm tra box 3D', writes: 0 },
        async () => ({
          value: await field.inputValue(),
          writes: requests.filter((r) => r.path === '/customers' && r.method === 'POST').length,
        }),
      );
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await step('Đóng dialog bằng Escape', { key: 'Escape' }, false, () => dialog.isVisible());
    },
  );
  await runCase(
    'CARD3D-16',
    'Ranh giới nội dung thiết kế và print được giữ nguyên',
    { boundaries: ['app', 'canvas', 'public', 'email', 'preserve', 'print'] },
    async () => {
      const { page } = await open('/content-marketing');
      await page.evaluate(() => {
        const host = document.createElement('section');
        host.id = 'cards-boundary-fixture';
        const card = (id) =>
          '<div id="' +
          id +
          '" class="rounded-lg border bg-card" style="background:white;color:black;box-shadow:none">Nội dung kiểm tra</div>';
        host.innerHTML =
          card('card-normal') +
          '<div data-lp-canvas-root>' +
          card('card-canvas') +
          '</div><div data-lp-public-root>' +
          card('card-public') +
          '</div><div data-email-preview>' +
          card('card-email') +
          '</div><div data-theme-preserve>' +
          card('card-preserve') +
          '</div>';
        document.querySelector('[data-app-shell-main]').append(host);
      });
      await step(
        'Nội dung do người dùng thiết kế không nhận hiệu ứng ứng dụng',
        { expectedBackground: 'white', expectedShadow: 'none', expected3dMarker: '' },
        true,
        () =>
          page.evaluate(() =>
            ['card-canvas', 'card-public', 'card-email', 'card-preserve'].every((id) => {
              const css = getComputedStyle(document.getElementById(id));
              return (
                css.backgroundColor === 'rgb(255, 255, 255)' &&
                css.backgroundImage === 'none' &&
                css.boxShadow === 'none' &&
                css.getPropertyValue('--surface-3d-applied').trim() === ''
              );
            }),
          ),
      );
      await step('Box ứng dụng nhận đúng lớp 3D trước khi in', { media: 'screen' }, '1', () =>
        page
          .locator('#card-normal')
          .evaluate((node) =>
            getComputedStyle(node).getPropertyValue('--surface-3d-applied').trim(),
          ),
      );
      await page.emulateMedia({ media: 'print' });
      await step('Khi in không có lớp 3D mới', { media: 'print' }, '', () =>
        page
          .locator('#card-normal')
          .evaluate((node) =>
            getComputedStyle(node).getPropertyValue('--surface-3d-applied').trim(),
          ),
      );
      await page.emulateMedia({ media: 'screen' });
      await page.locator('#cards-boundary-fixture').evaluate((node) => node.remove());
    },
  );
}
async function cleanup() {
  const errors = [];
  if (cleanupOnly && !fs.existsSync(baselineFile))
    errors.push('Không có baseline đã lưu để xác nhận cleanup của lượt bị gián đoạn');
  if (cleanupOnly && fs.existsSync(baselineFile))
    baseline = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
  try {
    if (browser) {
      await browser.close();
      baseline.browserClosed = !browser.isConnected();
      saveBaseline();
    }
  } catch (e) {
    errors.push(e.message);
  }
  try {
    const owned = docker(['ps', '-aq', '--filter', 'label=' + label])
      .stdout.split(/\s+/)
      .filter(Boolean);
    if (owned.length) docker(['rm', '--force', ...owned]);
    const networks = docker(['network', 'ls', '-q', '--filter', 'label=' + label])
      .stdout.split(/\s+/)
      .filter(Boolean);
    for (const n of networks) docker(['network', 'rm', n]);
  } catch (e) {
    errors.push(e.message);
  }
  const containers = docker(['ps', '-aq', '--filter', 'label=' + label], true),
    networks = docker(['network', 'ls', '-q', '--filter', 'label=' + label], true);
  const browserClosed = baseline.browserClosed || !baseline.browserLaunched;
  if (
    containers.status !== 0 ||
    networks.status !== 0 ||
    containers.stdout ||
    networks.stdout ||
    !browserClosed
  )
    errors.push('Chưa xác nhận đầy đủ baseline container/network/browser');
  let portOpen = false;
  if (!live) {
    try {
      await fetch(origin, { signal: AbortSignal.timeout(700) });
      portOpen = true;
    } catch {}
    if (portOpen !== baseline.portInitiallyOpen) errors.push('Cổng 4320 chưa về baseline');
  }
  let liveRetained = true;
  if (live && baseline.liveWebId) {
    const current = docker(['inspect', 'marketingspa-web', '--format', '{{.Id}}'], true);
    liveRetained = current.status === 0 && current.stdout === baseline.liveWebId;
    if (!liveRetained) errors.push('Web được thay đổi trong lượt kiểm tra');
  }
  emit({
    type: 'cleanup',
    status: errors.length ? 'FAILED' : 'PASS',
    input: { ownedLabel: label },
    expected: {
      containers: '',
      networks: '',
      browserClosed: true,
      ...(live ? { liveRetained: true } : { port4320Open: baseline.portInitiallyOpen }),
    },
    actual: {
      containers: containers.stdout,
      networks: networks.stdout,
      browserClosed,
      ...(live ? { liveRetained } : { port4320Open: portOpen }),
      databaseUsed: false,
      errors,
      evidenceRetained: out,
    },
  });
  if (errors.length) failed = true;
}
const task = cleanupOnly ? Promise.resolve() : main();
task
  .catch((error) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: error.stack });
  })
  .finally(async () => {
    await cleanup();
    process.exitCode = failed ? 1 : 0;
  });
