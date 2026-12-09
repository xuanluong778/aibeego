/* Run against an isolated Next dev server. API fixtures never contact real accounts. */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.BG_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BG_QA_BASE_URL || 'http://127.0.0.1:3100';
const output = path.resolve(process.env.BG_QA_OUTPUT || 'tmp/business-goals-qa');

async function run() {
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.BG_BROWSER_CHANNEL ? { channel: process.env.BG_BROWSER_CHANNEL } : {}),
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const user = {
    id: 'qa-user',
    email: 'qa@example.invalid',
    name: 'Kiểm thử',
    role: 'SUPER_ADMIN',
    roleName: 'Super Admin',
    organizationId: 'qa-org',
    organization: { id: 'qa-org', name: 'QA', slug: 'qa' },
    employee: null,
    uiLocale: 'vi',
  };
  const legacy = {
    id: 'legacy-scenario',
    name: 'Kịch bản cũ QA',
    averageRevenuePerTransaction: 1_500_000,
    currentTransactionCount: 200,
    variableCostRate: 33.33,
    fixedCost: 90_000_000,
    leadConversionRate: 20,
    targetProfit: 80_000_000,
    calculatedNetProfit: 110_010_000,
    createdAt: '2026-12-08T00:00:00.000Z',
    planner: null,
  };
  const scenarios = [legacy];
  let failSave = false;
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
  await page.addInitScript((token) => {
    localStorage.setItem('ms_access_token', token);
    localStorage.setItem('aibeego.sidebar.collapsed:qa-user', '1');
  }, token);
  await page.route('**/api/v1/**', async (route) => {
    const endpoint = new URL(route.request().url()).pathname;
    let data = { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
    if (endpoint.endsWith('/auth/me')) data = user;
    else if (endpoint.includes('/subscription'))
      data = {
        hasPlan: true,
        isExpired: false,
        status: 'ACTIVE',
        subscriptionStatus: 'ACTIVE',
        remainingDays: 281,
      };
    else if (endpoint.includes('/entitlements'))
      data = { features: [], limits: {}, planCode: 'VIP' };
    else if (endpoint.includes('/balance')) data = { balance: 237 };
    else if (endpoint.includes('/unread')) data = { count: 0, unreadCount: 0 };
    else if (endpoint.endsWith('/business-goals')) {
      if (route.request().method() === 'POST') {
        if (failSave) {
          await route.fulfill({ status: 500, json: { message: 'Lỗi lưu kiểm thử' } });
          return;
        }
        const body = route.request().postDataJSON();
        const created = {
          ...body,
          id: 'qa-scenario-' + scenarios.length,
          calculatedNetProfit:
            body.currentTransactionCount *
              body.averageRevenuePerTransaction *
              (1 - body.variableCostRate / 100) -
            body.fixedCost,
          createdAt: '2026-12-08T00:00:00.000Z',
        };
        scenarios.unshift(created);
        data = created;
      } else
        data = { items: scenarios, total: scenarios.length, page: 1, pageSize: 20, totalPages: 1 };
    } else if (endpoint.includes('/business-goals/') && route.request().method() === 'DELETE') {
      const id = endpoint.split('/').pop();
      const index = scenarios.findIndex((item) => item.id === id);
      if (index >= 0) scenarios.splice(index, 1);
      data = { success: true };
    }
    await route.fulfill({ json: data });
  });
  await page.route('**/socket.io/**', (route) => route.abort());
  await page.goto(base + '/business-goals', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.getByRole('tab', { name: 'Tính mục tiêu', exact: true }).waitFor({ timeout: 120000 });
  const stage = process.env.BG_QA_STAGE || 'baseline';
  for (const [name, label] of [
    ['ad-goal', 'Tính mục tiêu quảng cáo'],
    ['ad-performance', 'Hiệu quả quảng cáo'],
  ]) {
    await page.getByRole('tab', { name: label, exact: true }).click();
    const panel = page.getByRole('tabpanel');
    await panel.locator('input,button').first().waitFor();
    await page.screenshot({ path: path.join(output, stage + '-' + name + '.png'), fullPage: true });
    const snapshot = await panel.evaluate((el) => ({
      text: el.innerText,
      inputs: [...el.querySelectorAll('input')].map((e) => ({ id: e.id, value: e.value })),
      buttons: [...el.querySelectorAll('button')].map((e) => e.textContent),
    }));
    if (stage === 'baseline')
      await fs.writeFile(
        path.join(output, name + '-baseline.json'),
        JSON.stringify(snapshot, null, 2),
      );
    else
      assert.deepEqual(
        snapshot,
        JSON.parse(await fs.readFile(path.join(output, name + '-baseline.json'), 'utf8')),
        label + ' must remain unchanged',
      );
    if (stage === 'final') {
      if (name === 'ad-goal') {
        await panel.getByRole('button', { name: 'Dữ liệu mẫu', exact: true }).click();
        assert.match(await panel.innerText(), /162/);
      } else {
        await panel.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).first().click();
        assert.match(await panel.innerText(), /327.600.000/);
        await panel.getByRole('button', { name: 'Tính toán', exact: true }).click();
        assert.ok(!(await panel.innerText()).includes('NaN'));
      }
      await panel.getByRole('button', { name: 'Reset', exact: true }).click();
    }
  }
  await page.getByRole('tab', { name: 'Tính mục tiêu', exact: true }).click();
  if (!['baseline', 'step-2'].includes(stage)) {
    const originalPrice = await page.locator('#plan-price').inputValue();
    await page.locator('#plan-model').selectOption('food');
    assert.equal(
      await page.locator('#plan-price').inputValue(),
      originalPrice,
      'Model switch must preserve values',
    );
    await page.locator('#plan-industry').selectOption('pho');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
    if (!['step-3'].includes(stage)) {
      assert.match(await page.getByTestId('plan-capacity-status').innerText(), /Trong công suất/);
      await page.locator('#plan-dailyCapacity').fill('80');
      await page.locator('#plan-dailyCapacity').blur();
      assert.equal(await page.getByTestId('plan-capacity-status').innerText(), 'Vượt công suất');
      await page.locator('#plan-dailyCapacity').fill('0');
      await page.locator('#plan-dailyCapacity').blur();
      assert.equal(await page.getByTestId('plan-capacity-status').innerText(), 'Vượt công suất');
      await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
    }
    assert.equal(await page.locator('#plan-price').inputValue(), '50.000');
    assert.match(await page.getByTestId('plan-main-value').innerText(), /^100\s/);
    await page.getByRole('button', { name: 'Cả hai', exact: true }).click();
    await page.locator('#plan-targetRevenue').fill('180.000.000');
    await page.locator('#plan-targetRevenue').blur();
    assert.match(await page.getByTestId('plan-main-value').innerText(), /^120\s/);
    await page.locator('#plan-variableMode').selectOption('percent');
    assert.equal(await page.locator('#plan-variablePercent').inputValue(), '40');
    await page.locator('#plan-price').fill('0');
    await page.locator('#plan-price').blur();
    assert.equal(
      await page.getByTestId('plan-main-value').count(),
      0,
      'Invalid input must not leave stale results',
    );
    assert.equal(await page.locator('#plan-price').getAttribute('aria-invalid'), 'true');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
  }
  if (!['baseline', 'step-2', 'step-3', 'step-4'].includes(stage)) {
    await page.locator('#plan-model').selectOption('appointment');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
    assert.match(await page.getByTestId('plan-main-value').innerText(), /^12\s/);
    assert.equal(await page.getByTestId('plan-capacity-status').innerText(), 'Vượt công suất');
    assert.match(await page.getByRole('tabpanel').innerText(), /334 lịch/);
    await page.getByText('Công suất lịch hẹn (tùy chọn)', { exact: true }).click();
    await page.locator('#plan-completionPercent').fill('100');
    await page.locator('#plan-completionPercent').blur();
    assert.match(await page.getByTestId('plan-capacity-status').innerText(), /Trong công suất/);
    await page.locator('#plan-serviceMinutes').fill('0');
    await page.locator('#plan-serviceMinutes').blur();
    assert.equal(await page.getByTestId('plan-main-value').count(), 0);
    await page.locator('#plan-serviceMinutes').fill('90');
    await page.locator('#plan-serviceMinutes').blur();
    await page.locator('#plan-model').selectOption('food');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
  }
  await page.screenshot({ path: path.join(output, stage + '-goals-desktop.png'), fullPage: true });
  if (!['baseline', 'step-2', 'step-3', 'step-4', 'step-5'].includes(stage)) {
    await page.locator('#plan-model').selectOption('project');
    await page.locator('#plan-industry').selectOption('agency');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
    assert.match(await page.getByTestId('plan-main-value').innerText(), /^6\s.*hợp đồng \/ tháng/);
    assert.match(await page.getByTestId('plan-capacity-status').innerText(), /Trong công suất/);
    await page.getByText('Giờ công & kỳ doanh thu (tùy chọn)', { exact: true }).click();
    await page.locator('#plan-monthlyHours').fill('250');
    await page.locator('#plan-monthlyHours').blur();
    assert.equal(await page.getByTestId('plan-capacity-status').innerText(), 'Vượt công suất');
    await page.locator('#plan-projectRecognition').selectOption('monthly-allocation');
    assert.equal(
      await page.getByLabel('Doanh thu / hợp đồng trong tháng', { exact: true }).inputValue(),
      '15.000.000',
    );
    await page.locator('#plan-model').selectOption('food');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
  }
  if (!['baseline', 'step-2'].includes(stage)) {
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const layout = await page
        .getByTestId('business-goal-planner')
        .evaluate((el) => ({ width: el.clientWidth, scroll: el.scrollWidth }));
      assert.ok(
        layout.scroll <= layout.width + 1,
        'Planner must fit at ' + width + 'px: ' + JSON.stringify(layout),
      );
      await page.screenshot({
        path: path.join(output, stage + '-goals-' + width + '.png'),
        fullPage: true,
      });
    }
  }
  if (!['baseline', 'step-2', 'step-3', 'step-4', 'step-5', 'step-6'].includes(stage)) {
    assert.match(await page.getByTestId('plan-summary').innerText(), /3.000 đơn\/tháng/);
    assert.ok(!(await page.getByTestId('business-goal-planner').innerText()).includes('An toàn'));
    await page.getByRole('button', { name: 'Hướng dẫn', exact: true }).click();
    await page.getByRole('dialog').getByText('Tính mục tiêu trong 3 bước').waitFor();
    await page.keyboard.press('Escape');
    await page.getByText('Xem bảng tính chi tiết', { exact: true }).click();
    assert.match(await page.getByRole('tabpanel').innerText(), /Lợi nhuận tại công suất tối đa/);
    await page.getByText('Xem bảng tính chi tiết', { exact: true }).click();
  }
  if (!['baseline', 'step-2', 'step-3', 'step-4', 'step-5', 'step-6', 'step-7'].includes(stage)) {
    await page.getByText('Mục tiêu khách mới (tùy chọn)', { exact: true }).click();
    for (const [field, value] of [
      ['newCustomers', '150'],
      ['leadConversionPercent', '20'],
      ['costPerLead', '15.000'],
    ]) {
      await page.locator('#plan-' + field).fill(value);
      await page.locator('#plan-' + field).blur();
    }
    assert.equal(await page.getByTestId('plan-marketing-leads').innerText(), '750');
    assert.match(await page.getByTestId('plan-marketing-budget').innerText(), /11.250.000/);
    await page.locator('#plan-conversionMode').selectOption('booking');
    await page.locator('#plan-marketingCompletionPercent').fill('90');
    await page.locator('#plan-marketingCompletionPercent').blur();
    assert.equal(await page.getByTestId('plan-marketing-leads').innerText(), '834');
    await page.locator('#plan-leadConversionPercent').fill('0');
    await page.locator('#plan-leadConversionPercent').blur();
    assert.equal(await page.getByTestId('plan-marketing-leads').innerText(), '—');
    assert.match(
      await page.getByTestId('plan-main-value').innerText(),
      /^100\s/,
      'Marketing must not alter core financial targets',
    );
    await page.getByText('Mục tiêu khách mới (tùy chọn)', { exact: true }).click();
  }
  if (['step-9', 'final'].includes(stage)) {
    await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
    await page.locator('#plan-model').selectOption('appointment');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
    await page.reload();
    await page.locator('#plan-price').waitFor();
    assert.equal(await page.locator('#plan-industry').inputValue(), 'pho');
    assert.equal(await page.locator('#plan-price').inputValue(), '50.000');
    assert.equal(await page.locator('#plan-dailyCapacity').inputValue(), '120');
    await page.getByRole('button', { name: 'Lưu kịch bản', exact: true }).click();
    await page.locator('#scenario-name').fill('Quán phở QA');
    failSave = true;
    await page.getByRole('dialog').getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByRole('dialog').getByRole('alert').waitFor();
    failSave = false;
    await page.getByRole('dialog').getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    assert.equal(scenarios[0].planner.model, 'food');
    assert.equal(scenarios[0].planner.dailyCapacity, 120);
    await page.getByRole('button', { name: 'Lịch sử', exact: true }).click();
    const legacyRow = page
      .getByRole('dialog')
      .locator('div.rounded-lg')
      .filter({ has: page.getByText('Kịch bản cũ QA', { exact: true }) });
    await legacyRow.getByRole('button', { name: 'Tải vào form', exact: true }).click();
    assert.equal(await page.locator('#plan-days').inputValue(), '');
    assert.equal(await page.locator('#plan-variableMode').inputValue(), 'percent');
    await page.getByRole('button', { name: 'Lịch sử', exact: true }).click();
    const savedRow = page
      .getByRole('dialog')
      .locator('div.rounded-lg')
      .filter({ has: page.getByText('Quán phở QA', { exact: true }) });
    await savedRow.getByRole('button', { name: 'Tải vào form', exact: true }).click();
    assert.equal(await page.locator('#plan-industry').inputValue(), 'pho');
    assert.equal(await page.locator('#plan-dailyCapacity').inputValue(), '120');
  }
  if (stage === 'final') {
    await page.getByText('Ước tính công suất từ chỗ ngồi', { exact: true }).click();
    await page.locator('#plan-capacityMode').selectOption('estimate');
    for (const [field, value] of [
      ['seats', '40'],
      ['seatTurns', '4'],
      ['guestsPerOrder', '2'],
      ['takeawayCapacity', '20'],
      ['sharedDailyLimit', '90'],
    ]) {
      await page.locator('#plan-' + field).fill(value);
      await page.locator('#plan-' + field).blur();
    }
    assert.equal(await page.getByTestId('plan-capacity-status').innerText(), 'Vượt công suất');
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
    await page.getByText('Ước tính công suất từ chỗ ngồi', { exact: true }).click();
    await page.getByRole('button', { name: 'Lịch sử', exact: true }).click();
    await page.getByRole('button', { name: 'Xóa kịch bản Quán phở QA', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xóa', exact: true }).click();
    await page.getByText('Quán phở QA', { exact: true }).waitFor({ state: 'hidden' });
    assert.equal(scenarios.length, 1);
    await page.getByRole('dialog').getByRole('button', { name: 'Xóa', exact: true }).waitFor({ state: 'hidden' });
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
  }
  if (stage === 'final') {
    for (const model of ['retail', 'food', 'appointment', 'project']) {
      await page.locator('#plan-model').selectOption(model);
      await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
      await page.getByRole('button', { name: 'Cả hai', exact: true }).click();
      const root = page.getByTestId('business-goal-planner');
      assert.equal(await root.locator('.goal-finances').count(), 1);
      assert.equal(
        await root.locator('.goal-disclosure[open]').count(),
        0,
        'Advanced options start collapsed',
      );
      for (const width of [1440, 1024, 736, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        const layout = await root.evaluate((el) => {
          const bounds = el.getBoundingClientRect();
          const visible = [
            ...el.querySelectorAll('input,select,button,label,summary,.goal-panel,.goal-hero'),
          ].filter(
            (item) => item.getBoundingClientRect().width && item.getBoundingClientRect().height,
          );
          return {
            overflow: visible
              .filter((item) => {
                const rect = item.getBoundingClientRect();
                return rect.left < bounds.left - 1 || rect.right > bounds.right + 1;
              })
              .map((item) => item.id || item.className),
            smallInputs: visible
              .filter(
                (item) =>
                  item.matches('input:not([type=checkbox])') &&
                  (item.getBoundingClientRect().height < 44 ||
                    parseFloat(getComputedStyle(item).fontSize) < 16),
              )
              .map((item) => item.id),
          };
        });
        assert.deepEqual(layout.overflow, [], model + ' elements fit at ' + width);
        assert.deepEqual(layout.smallInputs, [], model + ' fields remain readable at ' + width);
        if ([1440, 320].includes(width))
          await page.screenshot({
            path: path.join(output, 'readable-' + model + '-' + width + '.png'),
            fullPage: true,
          });
      }
    }
    await page.locator('#plan-price').fill('0');
    await page.getByRole('button', { name: 'Tính mục tiêu', exact: true }).click();
    assert.equal(
      await page.locator('#plan-price').evaluate((el) => el === document.activeElement),
      true,
      'Calculate focuses the invalid field',
    );
    await page.getByRole('button', { name: 'Dùng dữ liệu mẫu', exact: true }).click();
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
  assert.deepEqual(errors, []);
  console.log('PASS ' + stage + ' UI renders; both advertising tabs checked; no uncaught errors');
  await browser.close();
}
run().catch((error) => {
  console.error(error);
  process.exit(1);
});
