const path = require('node:path');
module.exports = async ({ browser, origin, response, calls, out, runCase, step, gate }) => {
  async function open(fn) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errors = [], external = [];
    const jwt = [Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'), Buffer.from(JSON.stringify({ sub: 'p0-fixture-user', organizationId: 'p0-fixture-org', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'), 'fixture'].join('.');
    await ctx.addInitScript(t => { localStorage.setItem('ms_access_token', t); localStorage.setItem('maz.uiLocale', 'vi'); }, jwt);
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      // Renderer loads its optional font CSS; serve a local empty fixture without network access.
      if (url.hostname === 'fonts.googleapis.com' && route.request().resourceType() === 'stylesheet')
        return route.fulfill({ contentType: 'text/css', body: '/* isolated font fixture */' });
      if (url.origin !== origin) { external.push(route.request().url()); return route.abort(); }
      return route.continue();
    });
    const page = await ctx.newPage(); page.setDefaultTimeout(7000); page.on('pageerror', e => errors.push(e.message));
    try {
      await page.goto(origin); await page.locator('#ab-brand').waitFor();
      await page.locator('#ab-brand').fill('Sương Spa');
      await page.locator('#ab-service').fill('Điêu khắc chân mày 3D');
      await page.locator('#ab-description').fill('Tư vấn dáng chân mày hài hòa với khuôn mặt tại Sương Spa.');
      await page.locator('#ab-audience').fill('Khách muốn tìm hiểu dáng chân mày trước khi lựa chọn dịch vụ.');
      await fn(page, { errors, external });
    } finally { await ctx.close(); }
  }
  async function generate(page, whole = false) {
    if (whole) await page.locator('[data-content-scope="whole-page"]').check();
    await page.locator('[data-view="info"] [data-action="generate"]').click();
    await page.locator('[data-view="review"]').waitFor();
  }
  async function approve(page) {
    page.on('dialog', d => d.accept());
    await page.locator('[data-action="approve-whole-page"]').click();
  }
  if (gate === 'p001-ui') {
    await runCase('P001-U01', 'Phạm vi rõ ràng và Cancel không ghi đè', () => open(async page => {
      await step('Có hai phạm vi, mặc định giữ phần đã chỉnh', { open: true }, { choices: 2, preserveDefault: true }, async () => ({ choices: await page.locator('[data-content-scope]').count(), preserveDefault: await page.locator('[data-content-scope="preserve"]').isChecked().catch(() => false) }));
      await generate(page, true);
      await step('Toàn trang chưa duyệt bị khóa Apply và hiện phần giữ nguyên', {}, { disabled: true, protectedVisible: true, lockedVisible: true }, async () => ({ disabled: await page.locator('[data-action="apply"]').isDisabled(), protectedVisible: /giữ nguyên/i.test(await page.locator('[data-retained-content]').innerText()), lockedVisible: /khóa/i.test(await page.locator('[data-retained-content]').innerText()) }));
      const before = await page.evaluate(() => JSON.stringify(window.__QA_SPEC));
      let confirm = '';
      page.once('dialog', async d => { confirm = d.message(); await d.dismiss(); });
      await page.locator('[data-action="approve-whole-page"]').click();
      await step('Hủy duyệt không thay draft/public hoặc mở Apply', { confirm: 'Cancel' }, { confirmScoped: true, same: true, disabled: true, notApplied: true }, async () => ({ confirmScoped: /vị trí.*khóa|khóa.*vị trí/.test(confirm), same: await page.evaluate(v => JSON.stringify(window.__QA_SPEC) === v, before), disabled: await page.locator('[data-action="apply"]').isDisabled(), notApplied: await page.evaluate(() => window.__QA_APPLIED == null) }));
    }));
    await runCase('P001-U02', 'Duyệt toàn trang đổi đủ slot không khóa, giữ public', () => open(async (page, env) => {
      await generate(page, true); await approve(page);
      await step('Preview đã đổi H1/box/CTA không khóa, box khóa giữ', {}, { heroChanged: true, boxChanged: true, ctaChanged: true, lockedKept: true }, async () => {
        const text = await page.locator('[data-template-content-preview]').innerText();
        return { heroChanged: text.includes('Tìm dáng chân mày phù hợp cùng Sương Spa'), boxChanged: text.includes('Dáng mày bạn mong muốn'), ctaChanged: text.includes('Nhận tư vấn dáng mày'), lockedKept: text.includes('Đo lường SEO') };
      });
      await page.locator('[data-action="apply"]').click(); await page.locator('[data-view="applied"]').waitFor();
      await step('Apply atomic, giữ CRM/public, không gọi provider/Meta/publish', {}, { heroChanged: true, lockedKept: true, crmKept: true, publicKept: true, conflict: 0, external: [], forbiddenCalls: [] }, async () => ({ ...(await page.evaluate(() => ({ heroChanged: window.__QA_SPEC.blocks.find(b => b.id === 'hero').headline === 'Tìm dáng chân mày phù hợp cùng Sương Spa', lockedKept: window.__QA_SPEC.blocks.find(b => b.id === 'benefits').items[2].title === 'Đo lường SEO', crmKept: window.__QA_SPEC.blocks.find(b => b.id === 'lead-form').crm.pipelineId === 'fixture-pipeline', publicKept: window.__QA_PUBLISHED.blocks.find(b => b.id === 'hero').headline.includes('Học SEO'), conflict: window.__QA_APPLIED.conflicts.length }))), external: env.external, forbiddenCalls: calls.filter(x => /publish|facebook|crm|leads/.test(x)) }));
      await page.screenshot({ path: path.join(out, 'p001-applied.png'), fullPage: true });
    }));
    await runCase('P001-U03', 'Mặc định giữ user và responsive không lỗi', () => open(async (page, env) => {
      await generate(page);
      await step('Có cảnh báo giữ nguyên, không hứa toàn trang đã chuyển xong', {}, { retained: true, noPromise: true }, async () => ({ retained: /giữ nguyên/i.test(await page.locator('[data-retained-content]').innerText()), noPromise: !/đã chuyển xong toàn trang/i.test(await page.locator('[data-view="review"]').innerText()) }));
      const overflows = [];
      for (const width of [390, 320]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(100); overflows.push(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)); }
      await step('Mobile và JS', { widths: [390, 320] }, { overflows: [false, false], errors: [] }, async () => ({ overflows, errors: env.errors }));
      await page.locator('[data-view="review"] [data-action="step-info"]').click();
      await page.locator('[data-content-scope="whole-page"]').check();
      await page.locator('[data-content-scope="preserve"]').check();
      await step('Phạm vi vẫn chọn được trên mobile', { width: 320 }, true, () => page.locator('[data-content-scope="preserve"]').isChecked());
      await generate(page);
      page.on('dialog', d => d.accept()); await page.locator('[data-action="apply"]').click(); await page.locator('[data-view="applied"]').waitFor();
      await step('Apply mặc định giữ H1 và box user', {}, { heroKept: true, boxKept: true, publicKept: true }, () => page.evaluate(() => ({ heroKept: window.__QA_SPEC.blocks.find(b => b.id === 'hero').headline.includes('Học SEO'), boxKept: window.__QA_SPEC.blocks.find(b => b.id === 'benefits').items[0].title === 'Học SEO từ đâu?', publicKept: window.__QA_PUBLISHED.blocks.find(b => b.id === 'hero').headline.includes('Học SEO') })));
    }));
  } else {
    await runCase('P002-U01', 'Cảnh báo chữ cũ có nút tới đúng phần', () => open(async page => {
      await generate(page);
      await step('Review báo còn việc cần rà soát', {}, { issueCountPositive: true, noReadyPromise: true }, async () => ({ issueCountPositive: await page.locator('[data-review-issue]').count() > 0, noReadyPromise: !(await page.locator('[data-ready-title]').innerText()).includes('Đã tạo đủ nội dung') }));
      const issue = page.locator('[data-review-issue="features"]').first();
      await page.locator('[data-review-issues-details] > summary').click();
      await issue.click();
      await step('Đi tới Section lỗi và mở panel', { blockId: 'features' }, { active: 'features', opened: true }, async () => ({ active: await page.getByLabel('Đi tới phần trong mẫu', { exact: true }).inputValue(), opened: await page.locator('[data-template-content-block="features"]').evaluate(el => el.open) }));
      await page.screenshot({ path: path.join(out, 'p002-review-issues.png'), fullPage: true });
    }));
    await runCase('P002-U02', 'Bỏ description giảm hộp và summary theo thực áp dụng', () => open(async page => {
      await generate(page, true); await approve(page);
      const cov = page.locator('[data-application-boxes]');
      const before = Number(await cov.getAttribute('data-application-boxes'));
      const group = page.locator('[data-template-content-block="benefits"]'); await group.evaluate(el => { el.open = true; });
      await page.locator('[data-action="toggle-slot-options"]').check();
      await group.locator('[data-template-box="items:b2"] > summary').click();
      await group.locator('input[data-slot-select="benefits::items.b2.description"]').uncheck();
      await step('Bỏ chọn description không tính box hoàn tất', { omitted: 'benefits::items.b2.description' }, true, async () => Number(await cov.getAttribute('data-application-boxes')) === before - 1);
      await page.locator('[data-action="apply"]').click(); await page.locator('[data-view="applied"]').waitFor();
      await step('Kết quả giữ việc rà soát và số actual applied', {}, { needsReview: true, hasExactSlotCount: true, noAdvertisingPromise: true, publicKept: true }, async () => {
        const text = await page.locator('[data-view="applied"]').innerText(); const count = await page.evaluate(() => window.__QA_APPLIED.applied.length);
        return { needsReview: /cần rà soát/.test(text), hasExactSlotCount: text.includes(`${count} vị trí`), noAdvertisingPromise: !/sẵn sàng chạy quảng cáo/.test(text), publicKept: await page.evaluate(() => window.__QA_PUBLISHED.blocks.find(b => b.id === 'hero').headline.includes('Học SEO')) };
      });
    }));
    await runCase('P002-U03', 'Khóa còn chữ cũ không được báo hoàn tất, responsive', () => open(async (page, env) => {
      await generate(page, true); await approve(page);
      const gallery = page.locator('[data-template-content-block="gallery"]'); await gallery.evaluate(el => { el.open = true; });
      const imageRow = gallery.getByLabel('Đổi ảnh gallery::items.g1.imageUrl', { exact: true }).locator('..');
      await imageRow.locator('input[type="checkbox"]').last().uncheck();
      await step('Box khóa và ảnh giữ có lỗi đúng vị trí, H1 mới hết cảnh báo', { retainedImage: 'gallery::items.g1.imageUrl' }, { lockedIssue: true, imageIssue: true, heroUnapplied: false }, async () => ({ lockedIssue: await page.locator('[data-review-issue="benefits"][data-issue-slots*="b3"]').count() > 0, imageIssue: await page.locator('[data-review-issue="gallery"][data-issue-slots*="g1.imageUrl"]').count() > 0, heroUnapplied: await page.locator('[data-review-issue][data-issue-slots*="hero::headline"]').count() > 0 }));
      await page.locator('[data-action="apply"]').click(); await page.locator('[data-view="applied"]').waitFor();
      const overflow = [];
      for (const width of [1280, 390, 320]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(100); overflow.push(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)); }
      await step('Trạng thái sau Apply còn việc rà soát, UI ổn định', { widths: [1280, 390, 320] }, { retainedWarning: true, overflow: [false, false, false], errors: [], external: [] }, async () => ({ retainedWarning: /cần rà soát/.test(await page.locator('[data-view="applied"]').innerText()), overflow, errors: env.errors, external: env.external }));
      await page.screenshot({ path: path.join(out, 'p002-applied-mobile.png'), fullPage: true });
    }));
  }
};
