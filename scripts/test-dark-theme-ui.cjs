const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require(process.env.BG_PLAYWRIGHT_MODULE || 'playwright');
const { fixture, inspect, user } = require('./audit-dark-theme-ui.cjs');
const base = process.env.THEME_QA_BASE_URL || 'http://127.0.0.1:3102';
const out = path.resolve('tmp/dark-theme-20261208/interactions');
async function run() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.BG_BROWSER_CHANNEL || 'msedge',
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const token =
    'qa.' +
    Buffer.from(
      JSON.stringify({
        sub: user.id,
        organizationId: user.organizationId,
        exp: Math.floor(Date.now() / 1000) + 36000,
      }),
    ).toString('base64url') +
    '.qa';
  await context.addInitScript(
    ({ token }) => {
      localStorage.setItem('ms_access_token', token);
      localStorage.setItem('aibeego.sidebar.collapsed:theme-qa-user', '1');
    },
    { token },
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/v1/**', fixture);
  await page.route('**/socket.io/**', (route) => route.abort());
  const goto = async (url) => {
    await page.goto(base + url, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  };
  await goto('/content?tab=create&section=ad');
  await page.getByRole('button', { name: 'Dùng mẫu', exact: true }).click();
  assert(
    await page
      .locator('input')
      .evaluateAll((items) => items.some((input) => input.value.length > 3)),
    'Sample still populates the form',
  );
  const combo = page.getByRole('combobox').first();
  await combo.click();
  await page.getByRole('listbox').waitFor();
  assert.equal((await inspect(page)).lightCount, 0, 'Select menu and form use dark surfaces');
  await page.keyboard.press('Escape');
  await page.screenshot({ path: path.join(out, 'content-desktop.png'), fullPage: true });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const data = await inspect(page);
    assert.equal(data.lightCount, 0, 'No white UI at ' + width);
    assert.equal(data.bodyOverflow, false, 'Content fits at ' + width);
    await page.screenshot({ path: path.join(out, 'content-' + width + '.png'), fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await goto('/customers');
  await page.getByRole('button', { name: /Thêm khách hàng/ }).click();
  await page.getByRole('dialog').waitFor();
  assert.equal((await inspect(page)).lightCount, 0, 'Dialog and fields use dark surfaces');
  await page.getByRole('dialog').locator('input').first().fill('Khách thử giao diện');
  await page.screenshot({ path: path.join(out, 'customer-dialog.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await goto('/settings?tab=account');
  await page.getByRole('tab').first().waitFor({ timeout: 20000 });
  const names = await page.getByRole('tab').allTextContents();
  assert(names.length >= 2, 'Settings tabs must be loaded before checking them');
  for (const name of names) {
    await page.getByRole('tab', { name, exact: true }).click();
    assert.equal((await inspect(page)).lightCount, 0, 'Settings tab ' + name + ' is dark');
  }
  await page.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'theme-boundary-fixture';
    host.innerHTML =
      '<div class="bg-white text-black" id="app-surface">Ứng dụng</div><div data-lp-canvas-root="1"><div class="bg-white text-black" id="authored-surface">Nội dung trang đã thiết kế</div></div><div class="sales-print-sheet bg-white text-black" id="print-surface">Phiếu in</div>';
    document.body.append(host);
  });
  const color = (id) =>
    page
      .locator('#' + id)
      .evaluate((el) => ({
        background: getComputedStyle(el).backgroundColor,
        text: getComputedStyle(el).color,
      }));
  assert.deepEqual(await color('app-surface'), {
    background: 'rgb(11, 33, 21)',
    text: 'rgb(242, 247, 243)',
  });
  assert.deepEqual(await color('authored-surface'), {
    background: 'rgb(255, 255, 255)',
    text: 'rgb(0, 0, 0)',
  });
  await page.emulateMedia({ media: 'print' });
  assert.deepEqual(
    await color('print-surface'),
    { background: 'rgb(255, 255, 255)', text: 'rgb(0, 0, 0)' },
    'Printed documents retain white paper and dark text',
  );
  await page.emulateMedia({ media: 'screen' });
  await page.locator('#theme-boundary-fixture').evaluate((el) => el.remove());
  assert.deepEqual(errors, []);
  const report = {
    contentSample: true,
    selectMenu: true,
    dialogs: true,
    settingsTabs: names.length,
    mobileWidths: [390, 320],
    authoredCanvasUnchanged: true,
    printUnchanged: true,
    uncaughtErrors: errors,
  };
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  await browser.close();
}
run().catch((error) => {
  console.error(error);
  process.exit(1);
});
