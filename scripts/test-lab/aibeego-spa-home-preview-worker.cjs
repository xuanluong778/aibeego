const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto'),
  assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'),
  id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab', id),
  artifact = path.join(root, 'tmp/test-lab/05772654324e'),
  origin = 'http://127.0.0.1:4390',
  name = 'aibeego-spa-home-preview-05772654324e';
fs.mkdirSync(out, { recursive: true });
const baseline = JSON.parse(fs.readFileSync(path.join(artifact, 'baseline.json'))).before;
const sha = (v) => crypto.createHash('sha256').update(v).digest('hex');
const hashes = () =>
  Object.fromEntries(
    Object.keys(baseline).map((p) => [
      p,
      fs.existsSync(path.join(root, p)) ? sha(fs.readFileSync(path.join(root, p))) : null,
    ]),
  );
function preview() {
  const r = spawnSync(
    'docker',
    ['inspect', name, '--format', '{{.Id}}|{{.Image}}|{{.State.Running}}|{{.State.StartedAt}}'],
    { encoding: 'utf8', windowsHide: true },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}
let before,
  sourceBefore,
  browser,
  failed = false;
const contexts = new Set(),
  errors = [],
  writes = [];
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
async function test(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer: 'Pre-existing runnable Next candidate; mobile Chromium touch; no real submissions',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      error = e;
      failed = true;
    } finally {
      for (const c of contexts) {
        await c.close();
        contexts.delete(c);
      }
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
(async () => {
  try {
    before = preview();
    sourceBefore = hashes();
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { previewPreExisting: true, database: false },
      actual: { previewPreExisting: true, database: false, origin, container: before },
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
    await test(
      'SPA-LOCAL-01',
      'Artifact đang phục vụ đúng bản được nghiệm thu',
      { origin, acceptedRun: '05772654324e' },
      async () => {
        await step(
          'Source hiện tại khớp baseline bản đã PASS',
          { files: Object.keys(baseline) },
          baseline,
          async () => sourceBefore,
        );
        const res = await fetch(origin),
          html = await res.text();
        await step(
          'Trang trả SSR Spa',
          { request: 'GET /' },
          { status: 200, title: true },
          async () => ({ status: res.status, title: html.includes('AiBeeGo cho Spa') }),
        );
        const asset = html.match(/src="(\/_next\/static\/[^"?]+\.js)/)[1];
        await step(
          'JavaScript bằng artifact build được giữ lại',
          { asset },
          sha(
            fs.readFileSync(path.join(artifact, 'candidate/.next', asset.replace('/_next/', ''))),
          ),
          async () => sha(Buffer.from(await (await fetch(origin + asset)).arrayBuffer())),
        );
        const auth = await fetch(origin + '/login', { redirect: 'manual' });
        await step(
          'Link đăng nhập của preview dẫn tới website local có sẵn',
          { request: 'GET /login' },
          { status: 307, to: 'http://localhost:8080/login' },
          async () => ({ status: auth.status, to: auth.headers.get('location') }),
        );
      },
    );
    await test(
      'SPA-LOCAL-02',
      'Bấm thử điện thoại: form/email và lịch mẫu',
      { widths: [320, 390], themes: ['light', 'dark'], pointer: 'touch' },
      async () => {
        for (const width of [320, 390])
          for (const colorScheme of ['light', 'dark']) {
            const c = await browser.newContext({
              viewport: { width, height: 844 },
              isMobile: true,
              hasTouch: true,
              colorScheme,
              locale: 'vi-VN',
              reducedMotion: 'reduce',
            });
            contexts.add(c);
            await c.route('**/*', (route) => {
              const r = route.request();
              if (r.method() !== 'GET') writes.push(r.method() + ' ' + new URL(r.url()).pathname);
              return new URL(r.url()).origin === origin && r.method() === 'GET'
                ? route.continue()
                : route.abort();
            });
            const p = await c.newPage();
            p.on('pageerror', (e) => errors.push(e.message));
            await p.goto(origin, { waitUntil: 'networkidle' });
            await p.locator('#ab-menu-toggle').click();
            await p.locator('#ab-mobile-nav [data-plan]').click();
            await p.locator('#ab-spa-name').fill('An Nhiên Spa');
            await p.locator('#ab-phone').fill('0912345678');
            await step(
              'Form hiển thị đủ và giữ nền theo theme',
              { width, colorScheme },
              {
                visible: true,
                inside: true,
                bg: colorScheme === 'light' ? 'rgb(248, 248, 242)' : 'rgb(12, 33, 25)',
              },
              async () => ({
                visible: await p.locator('#ab-consult').isVisible(),
                inside: await p
                  .locator('#ab-consult-form')
                  .evaluate(
                    (n) =>
                      n.getBoundingClientRect().left >= 0 &&
                      n.getBoundingClientRect().right <= innerWidth &&
                      n.scrollWidth <= n.clientWidth + 1,
                  ),
                bg: await p
                  .locator('#ab-phone')
                  .evaluate((n) => getComputedStyle(n).backgroundColor),
              }),
            );
            await p.locator('#ab-phone').press('Enter');
            await step(
              'Enter mở đúng kênh liên hệ, không thông báo đã gửi',
              { width, colorScheme },
              { visible: true, email: true, unsent: true, overflow: false },
              async () => ({
                visible: await p.locator('#ab-confirm').isVisible(),
                email: (await p.locator('[data-consult-email]').getAttribute('href')).startsWith(
                  'mailto:',
                ),
                unsent: (await p.locator('#ab-confirm').innerText()).includes(
                  'Chưa gửi · chờ bạn liên hệ',
                ),
                overflow: await p
                  .locator('#aibeego-spa-home-v1')
                  .evaluate((n) => n.scrollWidth > n.clientWidth + 1),
              }),
            );
            await p.locator('.ab-brand').click();
            await p.locator('#ab-menu-toggle').click();
            await p.locator('#ab-mobile-nav [data-view=demo]').click();
            await p.locator('#ab-demo [data-journey=booking]').click();
            await step(
              'Mobile cũng yêu cầu kiểm tra giờ trước khi xác nhận',
              { width, colorScheme },
              true,
              () => p.locator('#ab-demo-action').isDisabled(),
            );
            await p.locator('#ab-slot-check').check();
            await p.locator('#ab-demo-action').click();
            await step(
              'Lịch mẫu xác nhận, khung demo không tràn',
              { width, colorScheme },
              { status: 'Lịch mẫu đã được xác nhận', inside: true },
              async () => ({
                status: await p.locator('#ab-demo-state').innerText(),
                inside: await p
                  .locator('.ab-live-demo')
                  .evaluate(
                    (n) =>
                      n.getBoundingClientRect().left >= 0 &&
                      n.getBoundingClientRect().right <= innerWidth &&
                      n.scrollWidth <= n.clientWidth + 1,
                  ),
              }),
            );
            if (width === 390 && colorScheme === 'light')
              await p.screenshot({
                path: path.join(out, 'spa-local-demo-mobile.png'),
                fullPage: true,
              });
            await c.close();
            contexts.delete(c);
          }
        await step(
          'Demo và form không ghi API, không lỗi runtime',
          { scope: '4 touch contexts' },
          { errors: [], writes: [] },
          async () => ({ errors, writes }),
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  } finally {
    const cleanupErrors = [];
    for (const c of contexts) {
      try {
        await c.close();
        contexts.delete(c);
      } catch (e) {
        cleanupErrors.push(e.message);
      }
    }
    try {
      await browser?.close();
    } catch (e) {
      cleanupErrors.push(e.message);
    }
    const actual = {
      contexts: contexts.size,
      sourceUnchanged: JSON.stringify(sourceBefore) === JSON.stringify(hashes()),
      previewUnchanged: before === preview(),
      cleanupErrors,
    };
    fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify(actual, null, 2));
    const pass =
      !actual.contexts &&
      actual.sourceUnchanged &&
      actual.previewUnchanged &&
      !cleanupErrors.length;
    emit({
      type: 'cleanup',
      status: pass ? 'PASS' : 'FAILED',
      expected: { contexts: 0, sourceUnchanged: true, previewUnchanged: true, cleanupErrors: [] },
      actual,
      retained:
        'Preview existed before suite and remains running intentionally for user review; suite owns only browser resources.',
    });
    if (!pass) failed = true;
    process.exitCode = failed ? 1 : 0;
  }
})();
