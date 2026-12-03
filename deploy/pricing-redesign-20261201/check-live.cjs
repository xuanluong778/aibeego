// Real app HTML/chunks/styles; isolated auth and API responses, no customer writes.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require(path.resolve('.tmp/image-frame-qa/node_modules/playwright'));
const base = process.env.PRICING_BASE || 'http://localhost:18083';
const phase = process.env.PRICING_PHASE || 'candidate';
const out = path.resolve('docs/reports/pricing-redesign-2026-12-01');
const plans = JSON.parse(fs.readFileSync(path.join(out, 'catalog-readonly.json'), 'utf8'));
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const errors = [], failures = [], orders = [], checks = [], assets = [];
  const ok = (condition, label) => { assert.ok(condition, label); checks.push(label); };
  let page;
  try {
    page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.url().includes('/_next/')) { assets.push(response.url()); if (response.status() >= 400) failures.push({ url: response.url(), status: response.status() }); } });
    await page.addInitScript(() => localStorage.setItem('ms_access_token', `fixture.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, sub: 'pricing-qa', organizationId: 'pricing-qa' }))}.fixture`));
    await page.route('**/api/v1/**', async route => {
      const request = route.request(), pathname = new URL(request.url()).pathname.replace('/api/v1', '');
      const headers = { 'access-control-allow-origin': new URL(base).origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      let json = [];
      if (pathname === '/auth/me') json = { id: 'pricing-qa', name: 'Kiểm tra bảng giá', email: 'pricing@qa.invalid', role: 'OWNER', organizationId: 'pricing-qa', organization: { id: 'pricing-qa', name: 'Kiểm tra giao diện', slug: 'pricing-qa' } };
      else if (pathname === '/billing/plans') json = plans;
      else if (pathname === '/billing/entitlements') json = { tier: 'PRO', scheduled: [] };
      else if (pathname === '/billing/subscription') json = { hasPlan: true, isExpired: false, status: 'ACTIVE', subscriptionStatus: 'ACTIVE', daysRemaining: 289 };
      else if (pathname === '/billing/orders' && request.method() === 'POST') { orders.push(request.postDataJSON().planCode); json = { id: 'pricing-qa-order' }; }
      else if (pathname === '/billing/orders/pricing-qa-order') json = { id: 'pricing-qa-order', code: 'QA-ONLY', amountVnd: 399000, status: 'PENDING', statusLabel: 'Chờ thanh toán', transferContent: 'QA-ONLY', bankCode: 'QA', accountNumber: 'QA', accountName: 'QA', qrUrl: null, expiresAt: '2027-01-01T00:00:00Z', createdAt: '2026-12-01T00:00:00Z' };
      else if (request.method() !== 'GET') throw Error('Unexpected write: ' + pathname);
      return route.fulfill({ json, headers });
    });
    await page.goto(base + '/pricing', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Basic', exact: true }).waitFor();
    ok(await page.locator('#plans > article').count() === 3, 'New three-card pricing UI loaded');
    ok(await page.locator('#pricing-redesign').count() === 1, 'Scoped new UI root');
    for (const months of [1, 6, 12]) {
      await page.getByRole('button', { name: months === 12 ? '12 tháng · Tiết kiệm 2 tháng' : `${months} tháng`, exact: true }).click();
      for (const [tier, users, members] of [['BASIC', 2, 2], ['PRO', 5, 10], ['VIP', 15, 30]]) {
        const card = page.locator(`[data-plan-tier="${tier}"]`), plan = plans.find(plan => plan.code === `abg-${tier.toLowerCase()}-${months}m`);
        const text = await card.innerText();
        ok(text.includes(Number(plan.priceVnd).toLocaleString('vi-VN')) && text.includes(`/ ${months} tháng`), `Correct ${tier} price and term ${months}`);
        ok(await card.locator('dl > div').filter({ hasText: 'Tài khoản sử dụng gói' }).locator('dd').innerText() === String(users), `${tier} full accounts ${users}`);
        ok(await card.locator('dl > div').filter({ hasText: 'Cộng tác Công việc & Dự án' }).locator('dd').innerText() === `${members} tài khoản`, `${tier} work accounts ${members}`);
        if (months === 6 && tier !== 'BASIC') ok(text.includes('Tặng 1 tháng · Tổng 7 tháng sử dụng'), `${tier} six-month bonus`);
        await card.getByRole('button', { name: `Chọn ${plan.entitlement.name}`, exact: true }).click();
        await page.getByRole('dialog').waitFor();
        ok(orders.at(-1) === plan.code, `Checkout retains exact code ${plan.code}`);
        await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
      }
    }
    const toggle = page.getByRole('checkbox', { name: 'Chỉ xem điểm khác biệt' });
    ok(await toggle.isChecked() && await page.locator('[data-compare-row]').count() === 12, 'Default shows 12 differences');
    await toggle.uncheck(); ok(await page.locator('[data-compare-row]').count() > 40, 'Full comparison expands'); await toggle.check();
    await page.getByText('Cả 3 gói đều bao gồm 12 tính năng chung', { exact: true }).click();
    ok(await page.getByText('Tổng quan kinh doanh', { exact: true }).last().isVisible(), 'Common features expand');
    await page.getByText('Cả 3 gói đều bao gồm 12 tính năng chung', { exact: true }).click();
    await page.getByText('Cách chia sẻ và phân quyền công việc/dự án', { exact: true }).click();
    ok((await page.locator('section[aria-labelledby="pricing-accounts-title"]').innerText()).includes('chỉ tính một lần'), 'Sharing and seat counting explained');
    await page.getByText('Cách chia sẻ và phân quyền công việc/dự án', { exact: true }).click();
    await page.getByRole('button', { name: '1 tháng', exact: true }).click();
    for (const width of [1440, 1024, 820, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      ok(await page.locator('#plans > article').evaluateAll(cards => cards.every(card => { const r = card.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; })), `Cards fit ${width}px`);
      ok(await page.locator('#plans dl > div').evaluateAll(rows => rows.every(row => row.querySelector('dt').getBoundingClientRect().right <= row.querySelector('dd').getBoundingClientRect().left)), `No metric overlap ${width}px`);
      if (width === 1440) {
        ok(await page.locator('#plans > article').evaluateAll(cards => cards.every(card => Math.abs(card.getBoundingClientRect().y - cards[0].getBoundingClientRect().y) < 1)), 'Desktop has three aligned cards');
        ok(await page.locator('[data-plan-tier="PRO"]').evaluate(card => getComputedStyle(card).backgroundColor === 'rgb(16, 72, 60)'), 'New scoped stylesheet applied');
        await page.screenshot({ path: path.join(out, phase + '-desktop.png'), fullPage: true, animations: 'disabled' });
      }
      if (width === 390) await page.screenshot({ path: path.join(out, phase + '-mobile.png'), fullPage: true, animations: 'disabled' });
    }
    await page.reload({ waitUntil: 'networkidle' }); await page.getByRole('heading', { name: 'VIP', exact: true }).waitFor();
    ok(await page.locator('#plans > article').count() === 3, 'New UI remains after reload');
    const scripts = await page.locator('script[src]').evaluateAll(nodes => nodes.map(node => node.src));
    ok(assets.some(url => url.includes('/pricing/page-a1e21559777ed9f2.js')), 'Fresh versioned pricing asset');
    assert.deepEqual(errors, []); assert.deepEqual(failures, []);
    fs.writeFileSync(path.join(out, phase + '.json'), JSON.stringify({ status: 'PASS', base, checks, mockedCheckoutCodes: orders, errors, assetFailures: failures, apiWrites: 'intercepted only; no writes to live API', scripts }, null, 2));
    console.log(`PASS ${phase}: ${checks.length} checks, 9 exact checkout codes, 5 viewport sizes, no JS/asset errors`);
  } catch (error) {
    if (page) await page.screenshot({ path: path.join(out, phase + '-failure.png'), fullPage: true }).catch(() => {});
    fs.writeFileSync(path.join(out, phase + '.json'), JSON.stringify({ status: 'FAIL', error: error.stack, errors, failures, checks }, null, 2));
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
