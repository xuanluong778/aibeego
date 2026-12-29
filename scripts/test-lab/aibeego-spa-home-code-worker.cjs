const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto'),
  net = require('node:net');
const { spawn } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'),
  id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab', id),
  name = 'spa-home-code-' + id,
  label = 'aibeego.spa-home-code=' + id;
fs.mkdirSync(out, { recursive: true });
const files = [
  'apps/web/src/app/page.tsx',
  'apps/web/src/components/home/spa-home.tsx',
  'apps/web/src/components/home/home.module.css',
  'apps/web/src/app/layout.tsx',
  'apps/web/src/config/legal.ts',
  'apps/web/src/config/navigation.ts',
  'apps/web/src/components/landing-pages/landing-page-builder.tsx',
  'apps/web/public/landing-page-builder-version.json',
  'apps/web/.next/BUILD_ID',
];
const hashes = () =>
  Object.fromEntries(
    files.map((f) => [
      f,
      fs.existsSync(path.join(root, f))
        ? crypto
            .createHash('sha256')
            .update(fs.readFileSync(path.join(root, f)))
            .digest('hex')
        : null,
    ]),
  );
const pw = require(
  path.join(root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
);
const chrome = path.join(
  process.env.LOCALAPPDATA,
  'ms-playwright/chromium-1217/chrome-win64/chrome.exe',
);
let browser,
  port,
  origin,
  before,
  websiteBefore,
  failed = false;
const contexts = new Set(),
  pageErrors = [],
  consoleErrors = [],
  badResponses = [],
  writes = [],
  external = [];
function command(bin, args, timeout = 350000) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    const timer = setTimeout(() => {
      p.kill();
      reject(Error('Timed out: ' + args.slice(0, 3).join(' ')));
    }, timeout);
    p.stdout.on('data', (b) => (output += b));
    p.stderr.on('data', (b) => (output += b));
    p.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    p.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, output: output.trim() });
    });
  });
}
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
      layer:
        'Actual Next production homepage with real layout/providers/global CSS; isolated container',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e;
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
      emit({
        type: 'teardown-case',
        status: problems.length ? 'FAILED' : 'PASS',
        expected: { contexts: 0 },
        actual: { contexts: contexts.size, problems },
      });
      if (problems.length) {
        failed = true;
        error ||= Error(problems.join(';'));
      }
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
async function open(
  viewport = { width: 1440, height: 1000 },
  colorScheme = 'light',
  javaScriptEnabled = true,
) {
  const c = await browser.newContext({
    viewport,
    colorScheme,
    locale: 'vi-VN',
    javaScriptEnabled,
    reducedMotion: 'reduce',
  });
  contexts.add(c);
  await c.route('**/*', (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (req.method() !== 'GET') writes.push({ method: req.method(), path: url.pathname });
    if (url.origin === origin && req.method() === 'GET') return route.continue();
    external.push({ method: req.method(), origin: url.origin, path: url.pathname });
    return route.abort();
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => pageErrors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400)
      badResponses.push({ status: r.status(), path: new URL(r.url()).pathname });
  });
  p.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  await p.goto(origin, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  if (javaScriptEnabled) {
    await p.locator('#ab-home [data-journey="booking"]').click();
    await p.waitForFunction(
      () => document.getElementById('ab-mini-status')?.textContent === 'Chờ xác nhận',
    );
    await p.locator('#ab-home [data-journey="capture"]').click();
  }
  return p;
}
async function closed(n) {
  return new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port: n });
    s.once('error', () => resolve(true));
    s.once('connect', () => {
      s.destroy();
      resolve(false);
    });
  });
}
async function website() {
  const r = await command('docker', [
    'ps',
    '--filter',
    'label=com.docker.compose.project=aibeego',
    '--format',
    '{{.ID}}|{{.Image}}|{{.Names}}',
  ]);
  assert.equal(r.code, 0);
  return r.output.split('\n').filter(Boolean).sort();
}

(async () => {
  try {
    before = hashes();
    websiteBefore = await website();
    fs.writeFileSync(
      path.join(out, 'baseline.json'),
      JSON.stringify({ before, websiteBefore }, null, 2),
    );
    emit({
      type: 'setup',
      status: 'PASS',
      input: {
        contract: 'docs/reports/aibeego-spa-home-implementation/ACCEPTANCE.md',
        sourceHashes: before,
      },
      expected: { websiteDBUsed: false },
      actual: { websiteDBUsed: false, ownedContainer: name },
    });
    await test(
      'SPA-CODE-01',
      'Production build, SSR, SEO và liên kết gốc',
      { route: '/', compiler: 'Next production + TypeScript' },
      async () => {
        await step(
          'Build route với đúng source và CSS chung',
          { container: name, sourceMount: 'readonly', output: out },
          0,
          async () => {
            const r = await command('docker', [
              'run',
              '--detach',
              '--name',
              name,
              '--label',
              label,
              '--publish',
              '127.0.0.1::3000',
              '--mount',
              `type=bind,source=${root},target=/workspace,readonly`,
              '--mount',
              `type=bind,source=${out},target=/output`,
              'aibeego-spa-home-tools:next-15.5.29',
              'sh',
              '-c',
              'node /workspace/scripts/test-lab/spa-home/build.cjs && cd /feature/apps/web && NEXT_TELEMETRY_DISABLED=1 node /app/apps/web/node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port 3000',
            ]);
            assert.equal(r.code, 0, r.output);
            const deadline = Date.now() + 340000;
            while (Date.now() < deadline) {
              if (fs.existsSync(path.join(out, 'build-result.json'))) break;
              const state = await command('docker', [
                'inspect',
                name,
                '--format',
                '{{.State.Running}}',
              ]);
              if (state.output !== 'true') break;
              await new Promise((r) => setTimeout(r, 1000));
            }
            const log = await command('docker', ['logs', name]);
            fs.writeFileSync(path.join(out, 'container.log'), log.output);
            assert(fs.existsSync(path.join(out, 'build-result.json')), log.output.slice(-6500));
            return JSON.parse(fs.readFileSync(path.join(out, 'build-result.json'))).exit;
          },
        );
        const mapping = await command('docker', ['port', name, '3000/tcp']);
        port = Number(mapping.output.split(':').at(-1));
        assert(Number.isInteger(port) && port > 0);
        origin = 'http://127.0.0.1:' + port;
        for (let i = 0; i < 50; i++) {
          try {
            const r = await fetch(origin);
            if (r.ok) break;
          } catch {}
          await new Promise((r) => setTimeout(r, 200));
        }
        browser = await pw.chromium.launch({ executablePath: chrome, headless: true });
        const raw = await fetch(origin).then((r) => r.text());
        await step(
          'HTML SSR chứa nội dung và schema Spa',
          { request: 'GET / without hydration' },
          { title: true, h1: true, schema: true, prototypeHooks: false },
          async () => ({
            title: /<title>AiBeeGo cho Spa/.test(raw),
            h1: raw.includes('Khách mới đến.'),
            schema: raw.includes('application/ld+json') && raw.includes('SoftwareApplication'),
            prototypeHooks: /window\.openai|new Tweak|Bản mẫu giao diện/.test(raw),
          }),
        );
        const p = await open(undefined, 'light', false);
        await step(
          'Đăng nhập/đăng ký và 6 link pháp lý giữ đúng URL',
          { javascript: false },
          [
            '/facebook-integration',
            '/facebook/data-deletion',
            '/login',
            '/payment-policy',
            '/privacy',
            '/refund-policy',
            '/register',
            '/terms',
          ].sort(),
          async () =>
            p
              .locator('footer a[href^="/"]')
              .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')).sort()),
        );
        await step(
          'Logo thật và thông tin pháp lý',
          { logo: '/brand/logo.png' },
          { logoLoaded: true, legal: true },
          async () => ({
            logoLoaded: await p
              .locator('.ab-brand img')
              .evaluate((n) => n.complete && n.naturalWidth === 400),
            legal: (await p.locator('.ab-legal').innerText()).includes('MST:'),
          }),
        );
      },
    );
    if (!origin || !browser) throw Error('Build failed; dependent browser cases NOT_RUN');
    await test(
      'SPA-CODE-02',
      'Menu, điều hướng và FAQ',
      { desktop: 1440, mobile: 390 },
      async () => {
        const p = await open();
        await p
          .getByRole('navigation', { name: 'Điều hướng chính', exact: true })
          .getByText('Gói dịch vụ')
          .click();
        await p.waitForFunction(
          () => Math.abs(document.getElementById('ab-plans').getBoundingClientRect().top) < 50,
        );
        await step('Menu cuộn đúng vị trí', { anchor: 'ab-plans' }, true, async () =>
          p.locator('#ab-plans').evaluate((n) => Math.abs(n.getBoundingClientRect().top) < 50),
        );
        const faq = p.locator('.ab-faq details');
        await faq.nth(0).locator('summary').click();
        await faq.nth(1).locator('summary').focus();
        await p.keyboard.press('Enter');
        await step(
          'FAQ mở duy nhất câu vừa chọn',
          { keyboard: 'Enter on question 2' },
          { open: 1, second: true },
          async () => ({
            open: await p.locator('.ab-faq details[open]').count(),
            second: await faq.nth(1).evaluate((n) => n.open),
          }),
        );
        await p.setViewportSize({ width: 390, height: 844 });
        await p.locator('#ab-menu-toggle').click();
        await step('Menu điện thoại mở', { click: 'menu' }, 'true', () =>
          p.locator('#ab-menu-toggle').getAttribute('aria-expanded'),
        );
        await p.keyboard.press('Escape');
        await step(
          'Escape đóng và trả focus',
          { key: 'Escape' },
          { expanded: 'false', focused: true },
          async () => ({
            expanded: await p.locator('#ab-menu-toggle').getAttribute('aria-expanded'),
            focused: await p
              .locator('#ab-menu-toggle')
              .evaluate((n) => n === document.activeElement),
          }),
        );
        await p.locator('#ab-menu-toggle').click();
        await p.locator('#ab-mobile-nav').getByText('Xem demo tương tác').click();
        await step(
          'Chọn demo đóng menu và focus tiêu đề',
          { choice: 'Xem demo tương tác' },
          { demo: true, menu: false, focus: 'ab-demo-heading' },
          async () => ({
            demo: await p.locator('#ab-demo').isVisible(),
            menu: await p.locator('#ab-mobile-nav').isVisible(),
            focus: await p.evaluate(() => document.activeElement.id),
          }),
        );
      },
    );
    await test(
      'SPA-CODE-03',
      'Demo tương tác có điều kiện xác nhận lịch',
      { customer: 'Mai Anh (sample)' },
      async () => {
        const p = await open();
        await p.locator('#ab-home [data-journey="booking"]').click();
        await step('Tab hero cập nhật đúng', { tab: 'Chốt lịch' }, 'Chờ xác nhận', () =>
          p.locator('#ab-mini-status').innerText(),
        );
        await p.locator('.ab-mini-action').click();
        await step('Chưa kiểm tra giờ thì chưa được xác nhận', { slot: false }, true, () =>
          p.locator('#ab-demo-action').isDisabled(),
        );
        await p.locator('#ab-slot-check').check();
        await p.locator('#ab-demo-action').click();
        await step(
          'Kiểm tra rồi mới xác nhận lịch mẫu',
          { slot: true },
          { status: 'Lịch mẫu đã được xác nhận', disabled: true },
          async () => ({
            status: await p.locator('#ab-demo-state').innerText(),
            disabled: await p.locator('#ab-demo-action').isDisabled(),
          }),
        );
        await p.locator('#ab-demo [data-journey="capture"]').click();
        await p.locator('#ab-demo-action').click();
        await step(
          'Nhận khách mẫu một lần',
          { action: 'claim sample' },
          'Bạn đang phụ trách khách mẫu',
          () => p.locator('#ab-demo-state').innerText(),
        );
        await p.locator('#ab-demo [data-journey="return"]').click();
        await p.locator('#ab-demo-action').click();
        await step('Lời nhắn có nhãn chưa gửi', { action: 'preview' }, true, () =>
          p.locator('#ab-message-preview').isVisible(),
        );
        await p.locator('#ab-demo-action').click();
        await step('Ẩn lời nhắn được', { action: 'hide' }, false, () =>
          p.locator('#ab-message-preview').isVisible(),
        );
      },
    );
    await test(
      'SPA-CODE-04',
      'Tư vấn: validation, bàn phím, email và riêng tư',
      { spa: 'An Nhiên & <Spa>', phone: '+84 (912) 345-678', plan: 'Spa Tăng trưởng' },
      async () => {
        const p = await open();
        await p.locator('#ab-plans [data-plan="Spa Tăng trưởng"]').click();
        await step('Gói chọn đúng', { selected: 'Spa Tăng trưởng' }, 'Spa Tăng trưởng', () =>
          p.locator('#ab-plan-choice').inputValue(),
        );
        await p.locator('#ab-consult-form button[type=submit]').click();
        await step(
          'Input rỗng: lỗi rõ và focus tên Spa',
          { name: '', phone: '' },
          { spa: true, phone: true, focus: 'ab-spa-name' },
          async () => ({
            spa: await p.locator('#ab-spa-error').isVisible(),
            phone: await p.locator('#ab-phone-error').isVisible(),
            focus: await p.evaluate(() => document.activeElement.id),
          }),
        );
        await p.locator('#ab-spa-name').fill('An Nhiên & <Spa>');
        for (const bad of ['12345678', '1234567890123456', '++84912345678', 'abc']) {
          await p.locator('#ab-phone').fill(bad);
          await p.locator('#ab-phone').press('Enter');
          await step(
            'Từ chối điện thoại sai',
            { phone: bad },
            { error: true, confirm: false },
            async () => ({
              error: await p.locator('#ab-phone-error').isVisible(),
              confirm: await p.locator('#ab-confirm').isVisible(),
            }),
          );
        }
        await p.locator('#ab-phone').fill('+84 (912) 345-678');
        await p.locator('#ab-phone').press('Enter');
        await step(
          'Enter hợp lệ chỉ chuẩn bị yêu cầu',
          { name: 'An Nhiên & <Spa>', phone: '+84 (912) 345-678' },
          { confirm: true, spa: 'An Nhiên & <Spa>', plan: 'Spa Tăng trưởng', unsent: true },
          async () => ({
            confirm: await p.locator('#ab-confirm').isVisible(),
            spa: await p.locator('#ab-confirm-spa').innerText(),
            plan: await p.locator('#ab-confirm-plan').innerText(),
            unsent: (await p.locator('#ab-confirm').innerText()).includes(
              'Chưa gửi · chờ bạn liên hệ',
            ),
          }),
        );
        await step(
          'Email draft encode và tel đúng contract',
          { channel: 'mailto/tel' },
          { mail: true, body: true, tel: true },
          async () => {
            const u = new URL(await p.locator('[data-consult-email]').getAttribute('href'));
            return {
              mail: u.protocol === 'mailto:' && u.pathname.includes('@'),
              body:
                u.searchParams.get('body').includes('An Nhiên & <Spa>') &&
                u.searchParams.get('body').includes('+84 (912) 345-678') &&
                u.searchParams.get('body').includes('Spa Tăng trưởng'),
              tel: (await p.locator('#ab-confirm a[href^="tel:"]').getAttribute('href')).startsWith(
                'tel:',
              ),
            };
          },
        );
        await p.getByRole('button', { name: 'Sửa thông tin', exact: true }).click();
        await step('Sửa lại giữ thông tin', { action: 'edit' }, 'An Nhiên & <Spa>', () =>
          p.locator('#ab-spa-name').inputValue(),
        );
        await step(
          'Không lưu PII hoặc đổi URL',
          { input: 'form fields only' },
          { local: [], session: [], path: '/' },
          async () =>
            p.evaluate(() => ({
              local: Object.keys(localStorage).filter((k) =>
                JSON.stringify(localStorage.getItem(k)).includes('An Nhiên'),
              ),
              session: Object.keys(sessionStorage).filter((k) =>
                JSON.stringify(sessionStorage.getItem(k)).includes('An Nhiên'),
              ),
              path: location.pathname + location.search,
            })),
        );
        await p.reload({ waitUntil: 'networkidle' });
        await p.locator('.ab-header-cta').click();
        await p.locator('#ab-demo [data-plan]').click();
        await step(
          'Reload xóa thông tin trong bộ nhớ',
          { action: 'reload' },
          { spa: '', phone: '' },
          async () => ({
            spa: await p.locator('#ab-spa-name').inputValue(),
            phone: await p.locator('#ab-phone').inputValue(),
          }),
        );
      },
    );
    await test(
      'SPA-CODE-05',
      'Responsive, theme, font và lỗi trình duyệt',
      { widths: [320, 390, 768, 1024, 1440], themes: ['light', 'dark'] },
      async () => {
        for (const scheme of ['light', 'dark']) {
          const p = await open({ width: 1440, height: 1000 }, scheme);
          for (const width of [320, 390, 768, 1024, 1440]) {
            await p.setViewportSize({ width, height: 1000 });
            await step(
              'Bố cục không tràn và đúng theme',
              { width, scheme },
              {
                overflow: false,
                headerCollision: false,
                columns: width <= 760 ? 1 : 2,
                bg: scheme === 'light' ? 'rgb(248, 248, 242)' : 'rgb(12, 33, 25)',
                heading: scheme === 'light' ? 'rgb(22, 57, 43)' : 'rgb(241, 245, 233)',
                field: scheme === 'light' ? 'rgb(248, 248, 242)' : 'rgb(12, 33, 25)',
                featuredHeading: 'rgb(241, 245, 233)',
              },
              async () =>
                p.evaluate(() => {
                  const root = document.getElementById('aibeego-spa-home-v1'),
                    brand = document.querySelector('.ab-brand').getBoundingClientRect(),
                    menu = document
                      .querySelector(innerWidth <= 760 ? '#ab-menu-toggle' : '.ab-header-cta')
                      .getBoundingClientRect();
                  return {
                    overflow:
                      root.scrollWidth > root.clientWidth + 1 ||
                      document.documentElement.scrollWidth > innerWidth + 1,
                    headerCollision: brand.right > menu.left,
                    columns: getComputedStyle(
                      document.querySelector('.ab-hero'),
                    ).gridTemplateColumns.split(' ').length,
                    bg: getComputedStyle(root).backgroundColor,
                    heading: getComputedStyle(document.querySelector('h1')).color,
                    field: getComputedStyle(document.getElementById('ab-spa-name')).backgroundColor,
                    featuredHeading: getComputedStyle(
                      document.querySelector('.ab-plan-featured h3'),
                    ).color,
                  };
                }),
            );
            if (
              (scheme === 'light' && [390, 1440].includes(width)) ||
              (scheme === 'dark' && width === 1440)
            )
              await p.screenshot({
                path: path.join(out, `spa-code-${width}-${scheme}.png`),
                fullPage: true,
              });
          }
          await step(
            'Font local dùng đúng family',
            { scheme },
            { body: true, serif: true },
            async () =>
              p.evaluate(() => ({
                body: document.fonts.check('600 16px "Spa Be Vietnam Pro"'),
                serif: document.fonts.check('italic 500 40px "Spa Lora"'),
              })),
          );
        }
        await step(
          'Không lỗi runtime, không gửi API hoặc asset ngoài',
          { requests: 'all pages in suite' },
          { pageErrors: [], writes: [], external: [], consoleErrors: [], badResponses: [] },
          async () => ({ pageErrors, writes, external, consoleErrors, badResponses }),
        );
        fs.writeFileSync(
          path.join(out, 'console-errors.json'),
          JSON.stringify(consoleErrors, null, 2),
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  } finally {
    const errors = [];
    for (const c of contexts) {
      try {
        await c.close();
      } catch (e) {
        errors.push(e.message);
      }
    }
    contexts.clear();
    try {
      await browser?.close();
    } catch (e) {
      errors.push(e.message);
    }
    try {
      const inspect = await command('docker', ['ps', '-aq', '--filter', 'label=' + label]);
      if (inspect.output) {
        const removed = await command('docker', ['rm', '-f', ...inspect.output.split(/\s+/)]);
        if (removed.code) errors.push(removed.output);
      }
    } catch (e) {
      errors.push(e.message);
    }
    const after = hashes(),
      websiteAfter = await website();
    const actual = {
      contexts: contexts.size,
      containers: (await command('docker', ['ps', '-aq', '--filter', 'label=' + label])).output,
      portClosed: port ? await closed(port) : true,
      sourceUnchanged: JSON.stringify(before) === JSON.stringify(after),
      websiteUnchanged: JSON.stringify(websiteBefore) === JSON.stringify(websiteAfter),
      errors,
    };
    fs.writeFileSync(
      path.join(out, 'cleanup.json'),
      JSON.stringify({ before, after, websiteBefore, websiteAfter, ...actual }, null, 2),
    );
    const pass =
      actual.contexts === 0 &&
      !actual.containers &&
      actual.portClosed &&
      actual.sourceUnchanged &&
      actual.websiteUnchanged &&
      !errors.length;
    emit({
      type: 'cleanup',
      status: pass ? 'PASS' : 'FAILED',
      expected: {
        contexts: 0,
        containers: '',
        portClosed: true,
        sourceUnchanged: true,
        websiteUnchanged: true,
        errors: [],
      },
      actual,
    });
    if (!pass) failed = true;
    process.exitCode = failed ? 1 : 0;
  }
})();
