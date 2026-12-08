const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.join(process.cwd(), '.tmp/image-frame-qa/node_modules/playwright'));
(async () => {
  const output = path.resolve('docs/reports/cleanup-execution-2026-11-28/browser');
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  const results = [];
  try {
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const response = await page.goto('http://127.0.0.1:8080/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.locator('input[type="password"]').waitFor({ state: 'visible', timeout: 15000 });
      const fields = await page.locator('input').evaluateAll(xs => xs.map(x => ({ type: x.type, visible: !!x.getClientRects().length })));
      const submit = await page.locator('button[type="submit"]').count();
      const width = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      await page.screenshot({ path: path.join(output, `login-${viewport.width}.png`), fullPage: true });
      results.push({ page: '/login', viewport, status: response.status(), fields, submit, width, errors, passed: response.status() === 200 && fields.some(x => x.type === 'password' && x.visible) && submit > 0 && width.document <= viewport.width && errors.length === 0 });
      await page.close();
    }
    for (const route of ['/', '/privacy', '/terms']) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const response = await page.goto('http://127.0.0.1:8080' + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const textLength = await page.locator('body').innerText().then(x => x.trim().length);
      results.push({ page: route, status: response.status(), bodyTextCharacters: textLength, errors, passed: response.status() === 200 && textLength > 30 && errors.length === 0 });
      await page.close();
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
  }
  const summary = { checked: results.length, passed: results.filter(x => x.passed).length, failed: results.filter(x => !x.passed).length };
  console.log(JSON.stringify(summary));
  if (summary.failed || summary.checked !== 5) process.exitCode = 1;
})().catch(error => { console.error(error.message); process.exitCode = 1; });
