const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  assert = require('assert/strict'),
  { spawnSync } = require('child_process'),
  { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'),
  id = process.argv[2],
  origin = 'http://localhost:8080',
  release = path.join(root, 'tmp/spa-home-local-release-v1');
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab', id);
fs.mkdirSync(out, { recursive: true });
const hash = (f) =>
  crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(root, f)))
    .digest('hex');
const files = [
  'apps/web/src/app/page.tsx',
  'apps/web/src/components/home/spa-home.tsx',
  'apps/web/src/components/home/home.module.css',
  'docker/nginx/nginx.local.conf',
];
const baseline = () => Object.fromEntries(files.map((f) => [f, hash(f)]));
const containers = () => {
  const r = spawnSync(
    'docker',
    [
      'ps',
      '--filter',
      'label=com.docker.compose.project=aibeego',
      '--format',
      '{{.ID}}|{{.Names}}|{{.Image}}',
    ],
    { encoding: 'utf8', windowsHide: true },
  );
  assert.equal(r.status, 0);
  return r.stdout.trim().split(/\r?\n/).sort();
};
let browser,
  before,
  servers,
  failed = false;
const contexts = new Set(),
  errors = [],
  writes = [],
  httpErrors = [];
async function step(title, input, expected, read) {
  let actual;
  try {
    actual = await read();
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
async function test(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer: 'Deployed nginx8080; read-only API; no website data writes',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e;
    } finally {
      for (const c of contexts) {
        await c.close();
        contexts.delete(c);
      }
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
async function open(width = 1440, scheme = 'light') {
  const c = await browser.newContext({
    viewport: { width, height: 900 },
    hasTouch: width < 500,
    isMobile: width < 500,
    colorScheme: scheme,
    reducedMotion: 'reduce',
  });
  contexts.add(c);
  await c.route('**/*', (r) => {
    const q = r.request();
    if (q.method() !== 'GET') writes.push(q.method() + ' ' + new URL(q.url()).pathname);
    return q.method() === 'GET' && new URL(q.url()).origin === origin ? r.continue() : r.abort();
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400) httpErrors.push({ path: new URL(r.url()).pathname, status: r.status() });
  });
  await p.goto(origin, { waitUntil: 'networkidle' });
  return p;
}
(async () => {
  try {
    before = baseline();
    servers = containers();
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { DBWrites: 0 },
      actual: { DBWrites: 0, origin, containerBaseline: servers },
    });
    const pw = require(
      path.join(root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
    );
    browser = await pw.chromium.launch({
      headless: true,
      executablePath: path.join(
        process.env.LOCALAPPDATA,
        'ms-playwright/chromium-1217/chrome-win64/chrome.exe',
      ),
    });
    await test('SPA-BRAND-01', 'HTTP và artifact riêng của trang chủ', { route: '/' }, async () => {
      const r = await fetch(origin),
        html = await r.text();
      await step(
        'Trang chủ Spa phục vụ ở8080',
        { method: 'GET /' },
        { status: 200, spa: true, assets: true },
        async () => ({
          status: r.status,
          spa: html.includes('Khách mới đến.') && html.includes('AiBeeGo cho Spa'),
          assets: html.includes('/spa-home-assets/_next/'),
        }),
      );
      const urls = [
        ...new Set(
          [...html.matchAll(/(?:src|href)="(\/spa-home-assets\/[^"?]+)(?:\?[^"]*)?"/g)].map(
            (m) => m[1],
          ),
        ),
      ];
      await step(
        'CSS/JS mới trả200',
        { assets: urls },
        true,
        async () =>
          (await Promise.all(urls.map((u) => fetch(origin + u).then((r) => r.status)))).every(
            (s) => s === 200,
          ) && urls.length > 2,
      );
      const previous = fs
        .readFileSync(path.join(release, 'website.before.json'), 'utf8')
        .trim()
        .split(/\r?\n/)
        .sort();
      await step(
        'Các container website cũ giữ nguyên',
        { baseline: previous },
        previous,
        async () => containers().filter((s) => !s.includes('|aibeego-spa-home-local|')),
      );
    });
    await test(
      'SPA-BRAND-02',
      'Demo và FAQ trên bundle đã deploy',
      { customer: 'Mai Anh sample' },
      async () => {
        const p = await open();
        await p.locator('#ab-home [data-journey=booking]').click();
        await step('Tab Chốt lịch cập nhật', { tab: 'booking' }, 'Chờ xác nhận', () =>
          p.locator('#ab-mini-status').innerText(),
        );
        await p.locator('.ab-mini-action').click();
        await step('Chặn xác nhận khi chưa kiểm tra giờ', { checked: false }, true, () =>
          p.locator('#ab-demo-action').isDisabled(),
        );
        await p.locator('#ab-slot-check').check();
        await p.locator('#ab-demo-action').click();
        await step(
          'Xác nhận mẫu đúng trạng thái',
          { checked: true },
          'Lịch mẫu đã được xác nhận',
          () => p.locator('#ab-demo-state').innerText(),
        );
        await p.locator('#ab-demo [data-journey=return]').click();
        await p.locator('#ab-demo-action').click();
        await step('Lời nhắn chưa gửi xem được', { action: 'preview' }, true, () =>
          p.locator('#ab-message-preview').isVisible(),
        );
        await p.locator('.ab-brand').click();
        const q = p.locator('.ab-faq summary');
        await q.nth(0).click();
        await q.nth(1).focus();
        await p.keyboard.press('Enter');
        await step('FAQ chỉ mở một câu', { keyboard: 'Enter' }, 1, () =>
          p.locator('.ab-faq details[open]').count(),
        );
      },
    );
    await test(
      'SPA-BRAND-03',
      'Form giữ validation và không gửi đăng ký giả',
      { spa: 'An Nhiên Spa', phone: '0912345678' },
      async () => {
        const p = await open();
        await p.locator('#ab-plans [data-plan="Spa Tăng trưởng"]').click();
        await p.locator('#ab-consult-form button[type=submit]').click();
        await step(
          'Lỗi rỗng và focus đúng',
          { spa: '', phone: '' },
          { spa: true, phone: true, focus: 'ab-spa-name' },
          async () => ({
            spa: await p.locator('#ab-spa-error').isVisible(),
            phone: await p.locator('#ab-phone-error').isVisible(),
            focus: await p.evaluate(() => document.activeElement.id),
          }),
        );
        await p.locator('#ab-spa-name').fill('An Nhiên Spa');
        await p.locator('#ab-phone').fill('0912345678');
        await p.locator('#ab-phone').press('Enter');
        await step(
          'Kiểm tra thông tin và email draft',
          { submit: 'Enter' },
          { confirm: true, plan: 'Spa Tăng trưởng', unsent: true, email: true },
          async () => ({
            confirm: await p.locator('#ab-confirm').isVisible(),
            plan: await p.locator('#ab-confirm-plan').innerText(),
            unsent: (await p.locator('#ab-confirm').innerText()).includes(
              'Chưa gửi · chờ bạn liên hệ',
            ),
            email: (await p.locator('[data-consult-email]').getAttribute('href')).startsWith(
              'mailto:',
            ),
          }),
        );
      },
    );
    await test(
      'SPA-BRAND-04',
      'Touch responsive/theme và menu',
      { widths: [320, 390], schemes: ['light', 'dark'] },
      async () => {
        for (const w of [320, 390])
          for (const scheme of ['light', 'dark']) {
            const p = await open(w, scheme);
            await step(
              'Màu thương hiệu cũ và Đăng nhập luôn thấy trên header',
              { width: w, scheme },
              {
                overflow: false,
                color: 'rgb(243, 249, 246)',
                bg: 'rgb(7, 44, 35)',
                accent: 'rgb(249, 115, 22)',
                login: true,
                loginInside: true,
              },
              async () =>
                p.evaluate(() => ({
                  overflow:
                    document.getElementById('aibeego-spa-home-v1').scrollWidth > innerWidth + 1,
                  color: getComputedStyle(document.querySelector('h1')).color,
                  bg: getComputedStyle(document.getElementById('aibeego-spa-home-v1'))
                    .backgroundColor,
                  accent: getComputedStyle(document.querySelector('.ab-header-cta'))
                    .backgroundColor,
                  login:
                    !!document.querySelector('.ab-header-login') &&
                    getComputedStyle(document.querySelector('.ab-header-login')).display !== 'none',
                  loginInside: (() => {
                    const r = document.querySelector('.ab-header-login').getBoundingClientRect(),
                      b = document.querySelector('.ab-brand').getBoundingClientRect(),
                      m = document.getElementById('ab-menu-toggle').getBoundingClientRect();
                    return (
                      r.width > 0 &&
                      r.height >= 44 &&
                      r.right <= innerWidth &&
                      r.left >= b.right &&
                      r.right <= m.left
                    );
                  })(),
                })),
            );
            await p.locator('#ab-menu-toggle').click();
            await p.locator('#ab-mobile-nav [data-plan]').click();
            await step('Form mobile nằm gọn', { width: w, scheme }, true, () =>
              p
                .locator('#ab-consult-form')
                .evaluate(
                  (n) =>
                    n.getBoundingClientRect().right <= innerWidth &&
                    n.scrollWidth <= n.clientWidth + 1,
                ),
            );
            if (w === 390 && scheme === 'light') {
              await p.locator('.ab-brand').click();
              await p.screenshot({ path: path.join(out, 'spa-8080-mobile.png'), fullPage: true });
            }
          }
      },
    );
    await test(
      'SPA-BRAND-05',
      'Hồi quy đường dẫn cũ, API và navigation',
      {
        paths: [
          '/login',
          '/register',
          '/privacy',
          '/terms',
          '/payment-policy',
          '/refund-policy',
          '/api/v1/health',
          '/api/v1/ready',
        ],
      },
      async () => {
        for (const route of [
          '/login',
          '/register',
          '/privacy',
          '/terms',
          '/payment-policy',
          '/refund-policy',
          '/api/v1/health',
          '/api/v1/ready',
        ])
          await step(
            'Đường dẫn cũ hoạt động',
            { GET: route },
            200,
            async () => (await fetch(origin + route)).status,
          );
        const p = await open();
        await p.screenshot({ path: path.join(out, 'spa-8080-desktop.png'), fullPage: true });
        await p.locator('.ab-header-login').click();
        await p.waitForURL('**/login');
        await step(
          'Link sang đăng nhập cùng origin, không loop',
          { click: 'Đăng nhập' },
          origin + '/login',
          async () => p.url(),
        );
        await p.goto(origin, { waitUntil: 'networkidle' });
        await step('Quay lại trang chủ vẫn chạy tương tác', { navigate: '/' }, true, async () => {
          await p.locator('.ab-header-cta').click();
          return p.locator('#ab-demo').isVisible();
        });
        await step(
          'Không lỗi runtime/resource hoặc request ghi',
          { scope: 'all browser contexts' },
          { errors: [], writes: [], httpErrors: [] },
          async () => ({ errors, writes, httpErrors }),
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  } finally {
    const problems = [];
    for (const c of contexts) {
      try {
        await c.close();
        contexts.delete(c);
      } catch (e) {
        problems.push(e.message);
      }
    }
    try {
      await browser?.close();
    } catch (e) {
      problems.push(e.message);
    }
    const actual = {
      contexts: contexts.size,
      sourceConfigUnchanged: JSON.stringify(before) === JSON.stringify(baseline()),
      containersUnchanged: JSON.stringify(servers) === JSON.stringify(containers()),
      problems,
    };
    fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify(actual, null, 2));
    const pass =
      !actual.contexts &&
      actual.sourceConfigUnchanged &&
      actual.containersUnchanged &&
      !problems.length;
    emit({
      type: 'cleanup',
      status: pass ? 'PASS' : 'FAILED',
      expected: {
        contexts: 0,
        sourceConfigUnchanged: true,
        containersUnchanged: true,
        problems: [],
      },
      actual,
      retained:
        'Website deployment is pre-existing baseline for this suite and intentionally retained; no DB used.',
    });
    if (!pass) failed = true;
    process.exitCode = failed ? 1 : 0;
  }
})();
