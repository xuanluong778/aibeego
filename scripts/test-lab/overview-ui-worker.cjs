// Browser regression against current source; every API response is an isolated fixture.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');

const ROOT = path.resolve(__dirname, '../..');
const runId = process.argv[2];
if (!/^[a-f0-9]{12}$/.test(runId || '')) throw new Error('Invalid Test Lab run ID');
const output = path.join(ROOT, 'tmp/test-lab', runId);
const containerName = 'overview-ui-' + runId;
const networkName = containerName + '-net';
const cardsRelease =
  process.argv.includes('--cards-public') || process.argv.includes('--cards-candidate');
const mode =
  process.argv.includes('--candidate') || process.argv.includes('--cards-candidate')
    ? 'candidate'
    : process.argv.includes('--deployed') ||
        process.argv.includes('--public') ||
        process.argv.includes('--cards-public')
      ? 'deployed'
      : 'source';
const image =
  mode === 'source'
    ? 'aibeego9999-build:20261203-92e05e9'
    : cardsRelease
      ? 'aibeego-web:local-app-surfaces-3d-20261212'
      : 'aibeego-web:local-overview-3d-20261212';
const origin =
  process.argv.includes('--public') || process.argv.includes('--cards-public')
    ? 'https://test.aibeego.com'
    : mode === 'deployed'
      ? 'http://127.0.0.1:8080'
      : 'http://127.0.0.1:4319';
const label = 'aibeego.overview-ui=' + runId;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser,
  failure = false;
let deployedWebId;
const caseContexts = new Set();

// Contract from the approved design, declared independently of application source.
const expectedFeatures = [
  ['autopilot', '/marketing-autopilot'],
  ['content', '/content?tab=create&section=ad'],
  ['posting', '/content?tab=auto-post'],
  ['landing', '/landing-pages'],
  ['ads', '/ads'],
  ['funnel', '/funnel'],
  ['crm', '/leads'],
  ['chatbot', '/chatbot-cskh'],
  ['email', '/email-marketing'],
  ['bulk', '/automation?tab=campaigns'],
  ['appointments', '/appointments'],
  ['finance', '/finance'],
];
const appointmentFixture = [
  {
    id: 'qa-appointment-1',
    status: 'ARRIVED',
    scheduledAt: '2026-12-11T03:00:00.000Z',
    customer: { name: 'Khách QA đã đến' },
    service: { name: 'Dịch vụ QA' },
    employee: { name: 'Nhân viên QA' },
  },
  {
    id: 'qa-appointment-2',
    status: 'BOOKED',
    scheduledAt: '2026-12-11T04:00:00.000Z',
    customer: { name: 'Khách QA đặt lịch' },
    service: { name: 'Dịch vụ QA' },
    employee: { name: 'Nhân viên QA' },
  },
];

function docker(args, allowFailure = false) {
  const result = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 120000,
    maxBuffer: 4 * 1024 * 1024,
  });
  if (!allowFailure && (result.error || result.status !== 0))
    throw new Error(result.error?.message || result.stderr || 'Docker command failed');
  return {
    status: result.status,
    stdout: (result.stdout || '').trim(),
    stderr: (result.stderr || '').trim(),
  };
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
async function fixture(options = {}) {
  const locale = options.locale || 'vi';
  const role = options.role || 'OWNER';
  const user = {
    id: 'qa-overview-user',
    name: 'Người dùng QA',
    email: 'overview@example.invalid',
    role,
    permissions: [],
    organizationId: 'qa-overview-org',
    uiLocale: locale,
    organization: { id: 'qa-overview-org', name: 'Tổ chức QA cô lập' },
  };
  const c = await browser.newContext({
    viewport: options.viewport || { width: 1440, height: 1100 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    reducedMotion: options.reducedMotion || 'no-preference',
    serviceWorkers: 'block',
  });
  caseContexts.add(c);
  const requests = [];
  await c.addInitScript(
    ({ locale }) => {
      const payload = btoa(
        JSON.stringify({ sub: 'qa-overview-user', exp: Math.floor(Date.now() / 1000) + 3600 }),
      );
      localStorage.setItem('ms_access_token', 'fixture.' + payload + '.fixture');
      localStorage.setItem('maz.uiLocale', locale);
      localStorage.setItem('ms_auth_session_epoch', '0');
      localStorage.setItem('ms_auth_token_epoch', '0');
    },
    { locale },
  );
  await c.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/v1/')) {
      const endpoint = url.pathname.slice('/api/v1'.length);
      requests.push({ method: request.method(), path: endpoint });
      let body = {};
      if (endpoint === '/auth/me' || endpoint === '/auth/locale') body = user;
      else if (endpoint === '/credits/balance') body = { available: 97, balance: 97, reserved: 0 };
      else if (endpoint === '/billing/subscription')
        body = {
          hasPlan: true,
          isExpired: false,
          status: 'ACTIVE',
          subscriptionStatus: 'ACTIVE',
          planCode: 'PRO_12M',
          durationMonths: 12,
          expiresAt: '2027-12-11T00:00:00.000Z',
          display: {
            tier: 'PRO_12M',
            planLabel: 'Pro',
            upgradeButton: { show: false, href: '/pricing', label: 'Pro' },
            expiry: { label: 'Đang hoạt động' },
          },
        };
      else if (endpoint === '/billing/entitlements')
        body = { tier: 'PRO', limits: null, features: [], scheduled: [] };
      else if (endpoint === '/leads')
        body = { items: [], total: 7, page: 1, pageSize: 1, totalPages: 7 };
      else if (endpoint === '/appointments/calendar') body = appointmentFixture;
      else if (endpoint === '/finance/dashboard')
        body = { revenue: 1200000, adSpend: 300000, profit: 900000 };
      else if (endpoint === '/leads/alerts/stale')
        body = [
          {
            id: 'qa-stale-lead',
            name: 'Khách QA cần xử lý',
            createdAt: '2026-12-11T02:00:00.000Z',
          },
        ];
      else if (endpoint === '/leads/pipeline-counts')
        body = { NEW: 7, CONTACTED: 4, BOOKED: 2, VISITED: 1, PURCHASED: 1 };
      else if (endpoint === '/organizations/readiness')
        body = {
          version: '1',
          organizationId: 'qa-overview-org',
          stages: { accountCreated: true, readyToRun: true, hasExecuted: true },
          lifecycleLabelVi: 'Sẵn sàng',
          summary: { totalSteps: 0, completedSteps: 0, missingBlockingCount: 0 },
          steps: [],
          missingSteps: [],
          blockingSteps: [],
          warnings: [],
        };
      else if (endpoint.includes('inbox') || endpoint.includes('unread'))
        body = { items: [], invitations: [], unreadCount: 0 };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });
      return;
    }
    if (url.origin !== origin || url.pathname.startsWith('/socket.io/'))
      return route.abort('blockedbyclient');
    await route.continue();
  });
  const page = await c.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + '/overview', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.locator('[data-overview-feature]').first().waitFor({ timeout: 45000 });
  await page.waitForFunction(
    () =>
      document.querySelector('[data-overview-stat="leads"] [data-overview-stat-value]')
        ?.textContent === '7',
    null,
    { timeout: 20000 },
  );
  if (errors.length) throw new Error('Browser runtime: ' + errors.join('; '));
  return { c, page, requests, errors };
}
async function runCase(id, title, input, fn) {
  await context.run(id, async () => {
    emit({
      type: 'case-start',
      id,
      title,
      layer:
        mode === 'source'
          ? 'Chromium thật + Next.js source hiện tại; API fixture, không DB'
          : 'Chromium thật + bundle production (' + mode + '); API fixture, không DB',
      input,
    });
    emit({
      type: 'setup',
      status: 'PASS',
      input,
      expected: 'Browser context mới, storage riêng, toàn bộ API được chặn',
      actual: { browserContextsBefore: browser.contexts().length, databaseUsed: false },
    });
    let error;
    try {
      await fn();
    } catch (e) {
      error = e;
      failure = true;
    } finally {
      try {
        for (const c of caseContexts) await c.close();
        caseContexts.clear();
        assert.equal(browser.contexts().length, 0);
        emit({
          type: 'teardown-case',
          status: 'PASS',
          expected: { remainingBrowserContexts: 0 },
          actual: { remainingBrowserContexts: browser.contexts().length },
        });
      } catch (e) {
        error ||= e;
        failure = true;
        emit({ type: 'teardown-case', status: 'FAILED', actual: e.message });
      }
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
async function main() {
  fs.mkdirSync(output, { recursive: true });
  const baseline = {
    containers: docker(['ps', '-aq', '--filter', 'label=' + label]).stdout,
    networks: docker(['network', 'ls', '-q', '--filter', 'label=' + label]).stdout,
  };
  assert.deepStrictEqual(baseline, { containers: '', networks: '' });
  let portBusy = false;
  try {
    if (mode === 'deployed') throw new Error('Live origin is expected to be open');
    await fetch(origin, { signal: AbortSignal.timeout(800) });
    portBusy = true;
  } catch {}
  if (portBusy) throw new Error('Cổng 4319 đang được sử dụng; không can thiệp tiến trình khác');
  const imageId = docker(['image', 'inspect', image, '--format', '{{.Id}}']).stdout;
  emit({
    type: 'setup',
    status: 'PASS',
    input: {
      image,
      source:
        mode === 'source'
          ? 'apps/web/src được mount read-only'
          : 'Artifact production đã build; không mount source',
      mode,
      origin,
      fixture: {
        leads: 7,
        appointments: appointmentFixture,
        finance: { revenue: 1200000, adSpend: 300000, profit: 900000 },
        credit: 97,
      },
      baseline,
    },
    expected: 'Browser context riêng, API giả lập, không kết nối DB/provider',
    actual: { imageId, baseline, port4319Busy: false, expectedCaseCount: 8 },
  });
  if (mode === 'source') {
    docker(['network', 'create', '--label', label, networkName]);
    const mounts = [
      ['apps/web/src', '/app/apps/web/src'],
      ['apps/web/next.config.js', '/app/apps/web/next.config.js'],
      ['apps/web/tailwind.config.ts', '/app/apps/web/tailwind.config.ts'],
      ['apps/web/postcss.config.js', '/app/apps/web/postcss.config.js'],
    ].flatMap(([source, target]) => [
      '--mount',
      `type=bind,source=${path.join(ROOT, source)},target=${target},readonly`,
    ]);
    docker([
      'run',
      '--detach',
      '--name',
      containerName,
      '--label',
      label,
      '--network',
      networkName,
      '--publish',
      '127.0.0.1:4319:3000',
      '--workdir',
      '/app/apps/web',
      '--env',
      'NEXT_DIST_DIR=/tmp/overview-next-' + runId,
      '--env',
      'API_INTERNAL_URL=http://127.0.0.1:9',
      '--env',
      'NEXT_TELEMETRY_DISABLED=1',
      ...mounts,
      '--entrypoint',
      'node',
      image,
      '/app/apps/web/node_modules/next/dist/bin/next',
      'dev',
      '--hostname',
      '0.0.0.0',
      '--port',
      '3000',
    ]);
  } else if (mode === 'candidate') {
    docker(['network', 'create', '--label', label, networkName]);
    docker([
      'run',
      '--detach',
      '--name',
      containerName,
      '--label',
      label,
      '--network',
      networkName,
      '--publish',
      '127.0.0.1:4319:3000',
      '--env',
      'HOSTNAME=0.0.0.0',
      '--env',
      'API_INTERNAL_URL=http://127.0.0.1:9',
      image,
    ]);
  } else {
    const current = JSON.parse(docker(['inspect', 'marketingspa-web']).stdout)[0];
    assert.equal(current.Config.Image, image, 'The deployed web must be the reviewed release');
    assert.equal(current.Image, imageId, 'Deployed image ID matches candidate');
    deployedWebId = current.Id;
  }
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try {
      const response = await fetch(origin + '/overview', { signal: AbortSignal.timeout(120000) });
      if (response.ok) {
        ready = true;
        break;
      }
      throw new Error('HTTP ' + response.status);
    } catch (e) {
      if (e.message.startsWith('HTTP'))
        throw new Error(
          e.message +
            (mode === 'deployed'
              ? ''
              : ': ' + docker(['logs', '--tail', '35', containerName], true).stdout),
        );
      await pause(500);
    }
  }
  if (!ready) throw new Error('Next.js QA chưa sẵn sàng');
  if (mode !== 'source') {
    const release = JSON.parse(
      docker([
        'exec',
        mode === 'deployed' ? 'marketingspa-web' : containerName,
        'cat',
        '/app/overview-3d-release.json',
      ]).stdout,
    );
    const crypto = require('node:crypto');
    for (const [file, expected] of Object.entries(release.sources)) {
      assert.equal(
        crypto
          .createHash('sha256')
          .update(fs.readFileSync(path.join(ROOT, file)))
          .digest('hex'),
        expected,
        'Built source matches ' + file,
      );
    }
    emit({
      type: 'setup',
      status: 'PASS',
      expected: 'Đúng artifact production từ source đã duyệt',
      actual: {
        imageId,
        release: release.release,
        sourceHashesMatch: true,
        existingStaticAssetsUnchanged: release.existingStaticAssetsUnchanged,
      },
    });
  }
  const playwright = (() => {
    const candidates = [
      'playwright',
      'playwright-core',
      path.join(ROOT, 'tmp/overview-qa-tools/node_modules/playwright'),
    ];
    const pnpmDir = path.join(ROOT, 'node_modules/.pnpm');
    if (fs.existsSync(pnpmDir)) {
      for (const entry of fs.readdirSync(pnpmDir)) {
        if (entry.startsWith('playwright-core@')) {
          candidates.push(path.join(pnpmDir, entry, 'node_modules/playwright-core'));
        }
      }
    }
    for (const candidate of candidates) {
      try {
        return require(candidate);
      } catch {}
    }
    throw new Error('Playwright module not found in workspace');
  })();
  const browserOptions = { headless: true };
  if (process.platform === 'win32') {
    const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
    const installed = fs
      .readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    const executable = installed
      .map((name) => path.join(cache, name, 'chrome-win64/chrome.exe'))
      .find((file) => fs.existsSync(file));
    if (executable) browserOptions.executablePath = executable;
  }
  browser = await playwright.chromium.launch(browserOptions);

  await runCase(
    'OV3D-01',
    'Đủ 12 thẻ đúng thứ tự, link thật và 4 cột desktop',
    { viewport: [1440, 1100], expectedFeatures },
    async () => {
      const { page } = await fixture();
      await step(
        'Tên định danh và URL của cả 12 công cụ',
        { route: '/overview' },
        expectedFeatures,
        () =>
          page
            .locator('[data-overview-feature]')
            .evaluateAll((nodes) =>
              nodes.map((node) => [node.dataset.overviewFeature, node.getAttribute('href')]),
            ),
      );
      await step('Desktop 4 cột và một tiêu đề H1', { width: 1440 }, { columns: 4, h1: 1 }, () =>
        page.evaluate(() => ({
          columns: getComputedStyle(
            document.querySelector('[data-overview-feature-grid]'),
          ).gridTemplateColumns.split(' ').length,
          h1: document.querySelectorAll('main h1').length,
        })),
      );
      await page.screenshot({ path: path.join(output, 'desktop.png'), fullPage: true });
      emit({
        type: 'call',
        title: 'Ảnh giao diện desktop',
        status: 'OBSERVED',
        input: { viewport: [1440, 1100] },
        expected: 'Bằng chứng bố cục, không thay assertion',
        actual: '/api/runs/' + runId + '/artifacts/desktop.png',
      });
    },
  );
  await runCase(
    'OV3D-02',
    'Hover sáng viền, nhấc khối và bàn phím có focus',
    { target: 'autopilot', expectedBorder: '#ffb477' },
    async () => {
      const { page } = await fixture();
      const card = page.locator('[data-overview-feature="autopilot"]');
      await card.hover();
      await page.waitForFunction(() => {
        const css = getComputedStyle(document.querySelector('[data-overview-feature="autopilot"]'));
        return (
          css.borderColor === 'rgb(255, 180, 119)' &&
          new DOMMatrixReadOnly(css.transform).m42 < -6.5
        );
      });
      await step(
        'Viền cam, bóng sáng và khối nâng khi hover',
        { pointer: 'mouse' },
        { border: 'rgb(255, 180, 119)', raised: true, glow: true },
        () =>
          card.evaluate((node) => {
            const css = getComputedStyle(node);
            return {
              border: css.borderColor,
              raised: new DOMMatrixReadOnly(css.transform).m42 < -5,
              glow: css.boxShadow.includes('255, 171, 74'),
            };
          }),
      );
      await page.mouse.move(1, 1);
      await page.waitForFunction(
        () =>
          Math.abs(
            new DOMMatrixReadOnly(
              getComputedStyle(
                document.querySelector('[data-overview-feature="autopilot"]'),
              ).transform,
            ).m42,
          ) < 0.1,
      );
      await page.locator('input[type="search"]').focus();
      await page.keyboard.press('Tab');
      await step(
        'Tab từ tìm kiếm đến thẻ đầu tiên có focus rõ',
        { keyboard: 'Tab' },
        { id: 'autopilot', outline: 'solid', width: '2px' },
        () =>
          page.evaluate(() => ({
            id: document.activeElement.dataset.overviewFeature,
            outline: getComputedStyle(document.activeElement).outlineStyle,
            width: getComputedStyle(document.activeElement).outlineWidth,
          })),
      );
    },
  );
  await runCase(
    'OV3D-03',
    'Tìm không dấu, trạng thái rỗng và xóa tìm kiếm',
    { queries: ['DANG BAI', 'zz-overview-unknown'] },
    async () => {
      const { page } = await fixture();
      const search = page.locator('input[type="search"]');
      await search.fill('DANG BAI');
      await step(
        'Không dấu vẫn tìm đúng Đăng bài Fanpage',
        { query: 'DANG BAI' },
        ['posting'],
        () =>
          page
            .locator('[data-overview-feature]')
            .evaluateAll((nodes) => nodes.map((node) => node.dataset.overviewFeature)),
      );
      await search.fill('zz-overview-unknown');
      await step(
        'Không có kết quả: hiện thông báo và không có thẻ',
        { query: 'zz-overview-unknown' },
        { count: 0, message: true },
        async () => ({
          count: await page.locator('[data-overview-feature]').count(),
          message: await page.getByText('Chưa có kết quả phù hợp.', { exact: false }).isVisible(),
        }),
      );
      await page.getByRole('button', { name: 'Xóa từ khóa' }).click();
      await step('Xóa trả lại đủ 12 thẻ', { action: 'clear' }, 12, () =>
        page.locator('[data-overview-feature]').count(),
      );
    },
  );
  await runCase(
    'OV3D-04',
    'Responsive 320, 390, 768 và 1440 không tràn ngang',
    { widths: [320, 390, 768, 1440] },
    async () => {
      const { page } = await fixture();
      for (const [width, columns] of [
        [320, 1],
        [390, 1],
        [768, 3],
        [1440, 4],
      ]) {
        await page.setViewportSize({ width, height: 1000 });
        await step(
          'Bố cục tại ' + width + 'px',
          { viewportWidth: width },
          { columns, noOverflow: true, cards: 12 },
          () =>
            page.evaluate(() => ({
              columns: getComputedStyle(
                document.querySelector('[data-overview-feature-grid]'),
              ).gridTemplateColumns.split(' ').length,
              noOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
              cards: document.querySelectorAll('[data-overview-feature]').length,
            })),
        );
        if (width === 390)
          await page.screenshot({ path: path.join(output, 'mobile.png'), fullPage: true });
      }
    },
  );
  await runCase(
    'OV3D-05',
    'Giảm chuyển động vẫn sáng viền, không nâng/nghiêng khối',
    { reducedMotion: 'reduce' },
    async () => {
      const { page } = await fixture({ reducedMotion: 'reduce' });
      const card = page.locator('[data-overview-feature="content"]');
      await card.hover();
      await step(
        'Tôn trọng tùy chọn giảm chuyển động',
        { hover: 'content' },
        { transform: 'none', transition: '0s', border: 'rgb(255, 180, 119)' },
        () =>
          card.evaluate((node) => {
            const css = getComputedStyle(node);
            return {
              transform: css.transform,
              transition: css.transitionDuration,
              border: css.borderColor,
            };
          }),
      );
    },
  );
  await runCase(
    'OV3D-06',
    'Số liệu và cảnh báo lấy đúng fixture API',
    {
      leads: 7,
      appointments: 2,
      revenue: 1200000,
      profit: 900000,
      staleLead: 'Khách QA cần xử lý',
    },
    async () => {
      const { page } = await fixture();
      await step(
        '4 KPI hiển thị đúng dữ liệu, không dùng số mẫu',
        { apiFixture: 'OWNER' },
        { leads: '7', appointments: '2', revenue: '1200000', profit: '900000', warning: true },
        () =>
          page.evaluate(() => {
            const value = (id) =>
              document
                .querySelector('[data-overview-stat="' + id + '"] [data-overview-stat-value]')
                .textContent.replace(/\D/g, '');
            return {
              leads: value('leads'),
              appointments: value('appointments'),
              revenue: value('revenue'),
              profit: value('profit'),
              warning:
                document
                  .querySelector('[data-overview-stale-leads]')
                  ?.textContent.includes('Khách QA cần xử lý') === true,
            };
          }),
      );
    },
  );
  await runCase(
    'OV3D-07',
    'Thiếu finance.read không gọi API hoặc hiện KPI tài chính',
    { role: 'STAFF', permissions: [] },
    async () => {
      const { page, requests } = await fixture({ role: 'STAFF' });
      await step(
        'Ẩn KPI tài chính và không gửi request finance',
        { permission: 'finance.read absent' },
        { revenue: 0, profit: 0, financeRequests: 0, credits: '97', arrived: '1' },
        async () => ({
          revenue: await page.locator('[data-overview-stat="revenue"]').count(),
          profit: await page.locator('[data-overview-stat="profit"]').count(),
          financeRequests: requests.filter((request) => request.path === '/finance/dashboard')
            .length,
          credits: await page
            .locator('[data-overview-stat="credits"] [data-overview-stat-value]')
            .textContent(),
          arrived: await page
            .locator('[data-overview-stat="arrived"] [data-overview-stat-value]')
            .textContent(),
        }),
      );
    },
  );
  await runCase(
    'OV3D-08',
    'Tiếng Anh và link điều hướng vẫn đúng',
    { locale: 'en', target: 'posting' },
    async () => {
      const { page, errors } = await fixture({ locale: 'en' });
      await page.getByRole('heading', { level: 1, name: 'Overview', exact: true }).waitFor();
      await step(
        'Nội dung và tìm kiếm theo ngôn ngữ đã chọn',
        { locale: 'en' },
        {
          heading: 'Overview',
          posting: 'Fanpage Publishing',
          placeholder: 'Find a feature…',
          runtimeErrors: [],
        },
        async () => ({
          heading: await page.locator('#overview-title').textContent(),
          posting: await page.locator('#overview-feature-posting').textContent(),
          placeholder: await page.locator('input[type="search"]').getAttribute('placeholder'),
          runtimeErrors: errors,
        }),
      );
      await page.route('**/content?tab=auto-post', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<p>Navigation target fixture</p>' }),
      );
      await page.locator('[data-overview-feature="posting"]').click();
      await page.waitForURL('**/content?tab=auto-post');
      await step(
        'Nhấp thẻ mở đúng URL công cụ',
        { click: 'posting', destinationDocument: 'fixture; không nghiệm thu trang đích' },
        '/content?tab=auto-post',
        () => {
          const url = new URL(page.url());
          return url.pathname + url.search;
        },
      );
    },
  );
}
async function cleanup() {
  const errors = [];
  try {
    if (browser) await browser.close();
  } catch (error) {
    errors.push(error.message);
  }
  try {
    const owned = docker(['ps', '-aq', '--filter', 'label=' + label])
      .stdout.split(/\s+/)
      .filter(Boolean);
    if (owned.length) docker(['rm', '--force', ...owned]);
    const networks = docker(['network', 'ls', '-q', '--filter', 'label=' + label])
      .stdout.split(/\s+/)
      .filter(Boolean);
    for (const network of networks) docker(['network', 'rm', network]);
  } catch (error) {
    errors.push(error.message);
  }
  const containerCheck = docker(['ps', '-aq', '--filter', 'label=' + label], true);
  const networkCheck = docker(['network', 'ls', '-q', '--filter', 'label=' + label], true);
  if (containerCheck.status !== 0 || networkCheck.status !== 0)
    errors.push('Không truy vấn được Docker để xác nhận baseline');
  const baseline = {
    containers: containerCheck.stdout,
    networks: networkCheck.stdout,
    browserConnected: browser?.isConnected() || false,
  };
  let portClosed = mode === 'deployed';
  let liveWebRetained = true;
  if (mode === 'deployed' && deployedWebId) {
    const current = docker(['inspect', 'marketingspa-web', '--format', '{{.Id}}'], true);
    liveWebRetained = current.status === 0 && current.stdout === deployedWebId;
    if (!liveWebRetained) errors.push('Web đang chạy bị thay đổi trong lúc kiểm tra');
  }
  if (mode !== 'deployed') {
    for (let i = 0; i < 15; i++) {
      try {
        await fetch(origin, { signal: AbortSignal.timeout(500) });
        await pause(150);
      } catch {
        portClosed = true;
        break;
      }
    }
  }
  if (baseline.containers || baseline.networks || baseline.browserConnected || !portClosed)
    errors.push('Baseline tài nguyên chưa khôi phục');
  emit({
    type: 'cleanup',
    status: errors.length ? 'FAILED' : 'PASS',
    input: { ownedLabel: label },
    expected: {
      containers: '',
      networks: '',
      browserConnected: false,
      ...(mode === 'deployed' ? { liveWebRetained: true } : { port4319Closed: true }),
    },
    actual: {
      ...baseline,
      ...(mode === 'deployed' ? { liveWebRetained } : { port4319Closed: portClosed }),
      databaseUsed: false,
      errors,
      evidenceRetained: output,
    },
  });
  if (errors.length) failure = true;
}
const task = process.argv.includes('--cleanup-only') ? Promise.resolve() : main();
task
  .catch((error) => {
    failure = true;
    emit({ type: 'error', status: 'FAILED', actual: error.stack });
  })
  .finally(async () => {
    await cleanup();
    process.exitCode = failure ? 1 : 0;
  });
