const fs = require('fs'),
  path = require('path'),
  http = require('http'),
  assert = require('assert/strict'),
  { spawnSync } = require('child_process'),
  { isDeepStrictEqual: eq } = require('util');
const { context, emit } = require('../events.cjs'),
  B = require('../spa-review-g0/baseline.cjs');
require('../studio/load-source.cjs');
const {
    normalizeStudioInput: normal,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts'),
  {
    aggregateStudioCheck: aggregate,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.results.ts'),
  {
    scanStudioText: scan,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.text.ts');
const id = process.argv[2],
  mode = process.argv[3],
  production = ['local', 'candidate'].includes(mode),
  out = path.join(B.root, 'tmp/test-lab', id),
  build = path.join(out, 'ui'),
  name = 'ads-p0-ui-' + id;
fs.mkdirSync(build, { recursive: true });
let baseline,
  browser,
  server,
  ctx,
  origin,
  failed = false;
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
      actual: actual ?? e.message,
      status: 'FAILED',
    });
    throw e;
  }
}
async function test(cid, title, fn) {
  await context.run(cid, async () => {
    emit({
      type: 'case-start',
      id: cid,
      title,
      input: { mode, auth: 'fixture', provider: 'fixture' },
      layer:
        mode === 'local'
          ? 'Next production8080, isolated browser/API fixtures'
          : 'Actual source UI, isolated browser/API fixtures',
    });
    let err;
    try {
      await fn();
    } catch (e) {
      err = e;
      failed = true;
      await ctx
        ?.pages()[0]
        ?.screenshot({ path: path.join(out, cid + '-failed.png'), fullPage: true })
        .catch(() => {});
    } finally {
      await ctx?.close();
      ctx = null;
    }
    emit({ type: 'case-end', status: err ? 'FAILED' : 'PASS', error: err?.stack });
  });
}
let failCheck = false,
  slowCheck = false,
  requests = [],
  pageErrors = [];
async function open() {
  failCheck = false;
  slowCheck = false;
  requests = [];
  pageErrors = [];
  ctx = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    serviceWorkers: 'block',
    locale: 'vi-VN',
  });
  await ctx.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  process.env.BG_PLAYWRIGHT_MODULE = path.join(
    B.root,
    'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core',
  );
  const legacy = require('../../audit-dark-theme-ui.cjs');
  await ctx.route('**/*', async (route) => {
    const req = route.request(),
      u = new URL(req.url()),
      p = u.pathname.replace(/^\/api\/v1/, '');
    if (u.pathname.startsWith('/api/v1/')) {
      let body = {};
      try {
        body = req.postDataJSON() || {};
      } catch {}
      requests.push({ method: req.method(), path: p, body });
      if (p === '/auth/me' || p === '/auth/locale')
        return route.fulfill({ json: { ...legacy.user, id: 'qa' } });
      if (p === '/content-marketing/facebook-policy/import-url')
        return route.fulfill({
          json: {
            url: body.url,
            finalUrl: body.url,
            sourceType: 'facebook_post',
            primaryText: 'Máy lọc không khí khử mùi thuốc lá.',
            warnings: [],
            insufficientData: false,
          },
        });
      if (p.endsWith('/content-ads-studio/capabilities'))
        return route.fulfill({
          json: {
            aiConfigured: true,
            mediaReady: true,
            audioCreditPerMinute: 50,
            retentionHours: 24,
          },
        });
      if (p.endsWith('/content-ads-studio/check')) {
        if (slowCheck) await new Promise((r) => setTimeout(r, 900));
        if (failCheck)
          return route.fulfill({
            status: 503,
            json: { message: 'Fixture kiểm tra lại tạm thời lỗi' },
          });
        const input = normal(body.input);
        return route.fulfill({
          json: aggregate({
            input,
            assets: [],
            findings: scan(input),
            aiState: 'complete',
            organizationId: 'qa',
            userId: 'qa',
          }),
        });
      }
      if (p.endsWith('/content-ads-studio/optimize')) {
        const v = body.input;
        return route.fulfill({
          json: {
            source: 'ai',
            variants: [
              {
                id: 'v',
                label: 'Bản chỉnh sửa',
                headline: v.headline,
                primaryText: 'Máy lọc không khí. Xem thông số sản phẩm.',
                cta: v.cta,
              },
            ],
            warnings: [],
            changes: [],
            hooks: [],
            ctas: [],
            needsRecheck: true,
          },
        });
      }
      if (req.method() !== 'GET')
        return route.fulfill({
          status: 500,
          json: { message: 'Unexpected write blocked by fixture' },
        });
      return legacy.fixture(route);
    }
    if (u.origin !== origin || u.pathname.startsWith('/socket.io/'))
      return route.fulfill({ body: '' });
    return route.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(origin + (production ? '/content?tab=create&section=facebook-check' : '/'));
  await page.locator('[data-content-ads-studio]').waitFor();
  return page;
}
async function scopeTest() {
  const page = await open();
  await page.getByRole('button', { name: 'Lấy từ URL', exact: true }).click();
  await page
    .getByLabel('Liên kết bài viết hoặc trang đích', { exact: true })
    .fill('https://www.facebook.com/share/v/demo/');
  await page.getByRole('button', { name: 'Lấy nội dung', exact: true }).click();
  await page.locator('[data-studio-source]').waitFor();
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page.locator('[data-studio-result-scope]').waitFor();
  await step(
    'Nguồn video chưa bị coi đã quét',
    {},
    { missing: true, sourceKept: true },
    async () => ({
      missing: (await page.locator('[data-studio-result-scope]').innerText()).includes(
        'chưa kiểm tra đủ',
      ),
      sourceKept: requests
        .filter((x) => x.path.endsWith('/check'))
        .at(-1)
        .body.input.source.url.includes('/share/v/'),
    }),
  );
  await page.getByLabel('Phạm vi kiểm tra bài gốc', { exact: true }).selectOption('text_only');
  await step('Đổi phạm vi làm kết quả cũ stale', {}, true, () =>
    page.getByText('Đã đổi · Cần kiểm tra lại', { exact: true }).isVisible(),
  );
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-studio-result-scope]')?.textContent === 'Chỉ kiểm tra phần chữ',
  );
  await step(
    'Text-only hiển thị rõ trên kết quả',
    {},
    { scope: 'Chỉ kiểm tra phần chữ', errors: [] },
    async () => ({
      scope: await page.locator('[data-studio-result-scope]').innerText(),
      errors: pageErrors,
    }),
  );
  await page.screenshot({ path: path.join(out, 'scope.png'), fullPage: true });
}
async function manualTest() {
  const page = await open();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).fill('Bình giữ nhiệt 500 ml.');
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page
    .getByText('Đã kiểm tra trong phạm vi được hiển thị bên dưới.', { exact: true })
    .waitFor();
  await step(
    'Manual text không nhận warning nguồn Facebook và không tràn',
    {},
    { source: 0, overflow: false, errors: [] },
    async () => ({
      source: await page.locator('[data-studio-source]').count(),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
      errors: pageErrors,
    }),
  );
}
async function rewriteFail() {
  const page = await open();
  const original = 'Máy lọc không khí chữa khỏi 100% bệnh.';
  await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).fill(original);
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page.getByRole('button', { name: 'Sửa bài bằng AI', exact: true }).click();
  await page.locator('[data-studio-compare]').waitFor();
  failCheck = true;
  await page.getByRole('button', { name: 'Áp dụng & kiểm tra lại', exact: true }).click();
  await page.getByRole('button', { name: 'Quay về bản trước khi áp dụng', exact: true }).waitFor();
  await step(
    'Recheck lỗi không giữ trạng thái đã đạt',
    {},
    { failure: true, text: 'Máy lọc không khí. Xem thông số sản phẩm.' },
    async () => ({
      failure: (await page.locator('[data-studio-recheck-failed]').innerText()).includes(
        'chưa kiểm tra lại thành công',
      ),
      text: await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
    }),
  );
  await page.getByRole('button', { name: 'Quay về bản trước khi áp dụng', exact: true }).click();
  await step('Hoàn tác khôi phục đúng bản gốc', {}, original, () =>
    page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
  );
}
async function rewriteSuccess() {
  const page = await open();
  await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).fill('Máy lọc không khí.');
  await page.getByRole('button', { name: 'Sửa bài bằng AI', exact: true }).click();
  await page.locator('[data-studio-compare]').waitFor();
  await page.getByRole('button', { name: 'Áp dụng & kiểm tra lại', exact: true }).click();
  await page
    .getByText('Đã kiểm tra trong phạm vi được hiển thị bên dưới.', { exact: true })
    .waitFor();
  await step('Apply thành công vẫn gọi check mới', {}, { checks: 1, errors: [] }, () => ({
    checks: requests.filter((x) => x.path.endsWith('/check')).length,
    errors: pageErrors,
  }));
  slowCheck = true;
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page
    .getByLabel('Nội dung cần kiểm tra', { exact: true })
    .fill('Nội dung mới khi đang kiểm tra.');
  await page.getByText('Đã đổi · Cần kiểm tra lại', { exact: true }).waitFor();
  await step(
    'Không ghi đè nội dung chỉnh trong lúc chờ',
    {},
    'Nội dung mới khi đang kiểm tra.',
    () => page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
  );
}
(async () => {
  try {
    baseline = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(baseline));
    emit({ type: 'setup', status: 'PASS', actual: { mode, websiteDBUsed: false } });
    if (!production) {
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
          B.root + ':/workspace:ro',
          '-v',
          build + ':/output',
          'aibeego9999-build:20261203-92e05e9',
          'node',
          '/workspace/scripts/test-lab/content-ads-p0/build-ui.cjs',
        ],
        { encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 4e6 },
      );
      fs.writeFileSync(path.join(out, 'build.log'), (r.stdout || '') + (r.stderr || ''));
      if (r.status !== 0) throw Error('UI build failed: ' + r.stderr);
      server = http.createServer((req, res) => {
        const f = req.url.split('?')[0];
        if (['/ui.js', '/ui.css'].includes(f)) {
          res.setHeader('Content-Type', f.endsWith('.css') ? 'text/css' : 'application/javascript');
          return res.end(fs.readFileSync(path.join(build, f.slice(1))));
        }
        res.setHeader('Content-Type', 'text/html');
        res.end(
          '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><style>body{margin:0;background:#0a3d30;font-family:Arial}*{box-sizing:border-box}</style><div id="root"></div><script src="/ui.js"></script></html>',
        );
      });
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
      origin = 'http://127.0.0.1:' + server.address().port;
    } else if (mode === 'candidate') {
      const meta = JSON.parse(
        fs.readFileSync(path.join(B.root, 'tmp/content-ads-p0-20261228/web-candidate.json')),
      );
      const r = spawnSync(
        'docker',
        ['run', '-d', '--name', name, '-p', '127.0.0.1:4329:3000', meta.id],
        { windowsHide: true, encoding: 'utf8' },
      );
      if (r.status !== 0) throw Error(r.stderr);
      origin = 'http://127.0.0.1:4329';
      let ready = false;
      for (let i = 0; i < 40; i++) {
        try {
          if (
            (await fetch(origin + '/login', { signal: AbortSignal.timeout(2000) })).status === 200
          ) {
            ready = true;
            break;
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 500));
      }
      if (!ready) throw Error('Candidate web not ready');
    } else {
      origin = 'http://127.0.0.1:8080';
      const meta = JSON.parse(
        fs.readFileSync(path.join(B.root, 'tmp/content-ads-p0-20261228/web-candidate.json')),
      );
      if (JSON.parse(B.docker(['inspect', 'marketingspa-web']))[0].Image !== meta.id)
        throw Error('Local web differs from accepted candidate');
    }
    browser = await require(
      path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
    ).chromium.launch({ headless: true });
    if (mode === 'scope') {
      await test('SCOPE-UI01', 'Import/link/scope', scopeTest);
      await test('SCOPE-UI02', 'Manual/mobile', manualTest);
    } else if (mode === 'rewrite') {
      await test('RW-UI01', 'Recheck lỗi/hoàn tác', rewriteFail);
      await test('RW-UI02', 'Apply thành công/concurrency', rewriteSuccess);
    } else if (mode === 'candidate') {
      await test('CANDIDATE-01', 'Next production import/phạm vi', scopeTest);
      await test('CANDIDATE-02', 'Next production apply/recheck/hoàn tác', rewriteFail);
      await test('CANDIDATE-03', 'Next production manual/mobile', manualTest);
    } else {
      await test('LOCAL-02', 'Next production import/phạm vi', scopeTest);
      await test('LOCAL-UI-RW', 'Next production apply/recheck/hoàn tác', rewriteFail);
      await test('LOCAL-03', 'Tab đối chứng/HTTP health', async () => {
        const page = await open();
        await page.goto(origin + '/content?tab=create&section=personal');
        await page.getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true }).waitFor();
        await step(
          'Content tab cũ hiển thị đúng, không bị thay bằng Studio',
          {},
          { studio: 0, brand: true, opinion: true },
          async () => ({
            studio: await page.locator('[data-content-ads-studio]').count(),
            brand: await page
              .getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true })
              .isVisible(),
            opinion: await page
              .getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true })
              .isVisible(),
          }),
        );
        await page.goto(origin + '/crm');
        await page.getByRole('heading', { name: 'CRM & Khách hàng', exact: true }).waitFor();
        await step(
          'CRM hiển thị đúng và không render Studio',
          {},
          { studio: 0, heading: true, errors: [] },
          async () => ({
            studio: await page.locator('[data-content-ads-studio]').count(),
            heading: await page
              .getByRole('heading', { name: 'CRM & Khách hàng', exact: true })
              .isVisible(),
            errors: pageErrors,
          }),
        );
        const health = await Promise.all(
          ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
            fetch(origin + p).then((r) => r.status),
          ),
        );
        await step('HTTP local khỏe', {}, [200, 200, 200], () => health);
        const candidate = JSON.parse(
          fs.readFileSync(path.join(B.root, 'tmp/content-ads-p0-20261228/web-candidate.json')),
        );
        await step(
          'Public version khớp đúng build production',
          {},
          candidate.buildId,
          async () =>
            (await fetch(origin + '/landing-page-builder-version.json').then((r) => r.json()))
              .buildId,
        );
        const guards = await Promise.all(
          ['/check', '/optimize', '/handoff'].map((p) =>
            fetch(origin + '/api/v1/content-marketing/content-ads-studio' + p, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: '{}',
            }).then((r) => r.status),
          ),
        );
        await step('Route Studio vẫn bắt buộc đăng nhập', {}, [401, 401, 401], () => guards);
      });
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  } finally {
    const errors = [];
    for (const fn of [
      () => ctx?.close(),
      () => browser?.close(),
      () => server && new Promise((r) => server.close(r)),
    ])
      try {
        await fn();
      } catch (e) {
        errors.push(e.message);
      }
    spawnSync('docker', ['rm', '-f', name], { windowsHide: true, stdio: 'ignore' });
    const missing = !B.docker([
      'ps',
      '-a',
      '--filter',
      'name=^/' + name + '$',
      '--format',
      '{{.Names}}',
    ]);
    const actual = {
        browserClosed: !browser?.isConnected(),
        serverClosed: !server?.listening,
        containerRemoved: missing,
        sourceUnchanged: !!baseline && eq(baseline.source, B.source()),
        runtimeUnchanged: !!baseline && eq(baseline.runtime, B.runtime()),
        websiteDBUsed: false,
        errors,
      },
      expected = {
        browserClosed: true,
        serverClosed: true,
        containerRemoved: true,
        sourceUnchanged: true,
        runtimeUnchanged: true,
        websiteDBUsed: false,
        errors: [],
      },
      status = eq(actual, expected) ? 'PASS' : 'FAILED';
    fs.writeFileSync(
      path.join(out, 'cleanup.json'),
      JSON.stringify({ status, expected, actual }, null, 2),
    );
    emit({ type: 'cleanup', status, expected, actual });
    process.exitCode = failed || status !== 'PASS' ? 1 : 0;
  }
})();
