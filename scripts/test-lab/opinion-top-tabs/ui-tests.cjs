const fs = require('fs'),
  path = require('path'),
  { isDeepStrictEqual: eq } = require('util');
module.exports = async function ({ B, out, mode, origin, runCase, step, setBrowser }) {
  const { chromium } = require(
    path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
  );
  process.env.BG_PLAYWRIGHT_MODULE = path.join(
    B.root,
    'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core',
  );
  const legacy = require('../../audit-dark-theme-ui.cjs');
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 950 },
    serviceWorkers: 'block',
  });
  setBrowser(browser, ctx);
  const seedPath = path.join(B.root, 'tmp/opinion-tabs-20261228/fixture.json');
  const seed = mode === 'local' ? JSON.parse(fs.readFileSync(seedPath, 'utf8')) : null;
  await ctx.addInitScript(
    ({ seed }) => {
      localStorage.setItem(
        'ms_access_token',
        'fixture.' +
          btoa(JSON.stringify({ sub: 'toolbar-user', exp: Math.floor(Date.now() / 1000) + 3600 })) +
          '.fixture',
      );
      localStorage.setItem('maz.uiLocale', 'vi');
      if (seed && !localStorage.getItem('ms_personal_post_draft_toolbar-user'))
        localStorage.setItem('ms_personal_post_draft_toolbar-user', seed);
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.__copiedText = text;
          },
        },
        configurable: true,
      });
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'ms_auto_post_from_ai') window.__autoPostPayload = value;
        if (key === 'ms_teleprompter_from_opinion') window.__videoPayload = value;
        return setItem.call(this, key, value);
      };
    },
    { seed },
  );
  let aiConfigured = true;
  const errors = [],
    blocked = [];
  await ctx.route('**/*', async (r) => {
    const req = r.request(),
      u = new URL(req.url()),
      p = u.pathname.replace(/^\/api\/v1/, '');
    if (u.pathname.startsWith('/api/v1/')) {
      if (p === '/auth/me' || p === '/auth/locale') {
        await new Promise((r) => setTimeout(r, 250));
        return r.fulfill({ json: { ...legacy.user, id: 'toolbar-user' } });
      }
      if (p === '/content-marketing/status')
        return r.fulfill({ json: { aiConfigured, model: 'fixture' } });
      if (p === '/content-marketing/opinion/voice-profile')
        return r.fulfill({ json: { user: null, organization: null, resolved: null } });
      if (p === '/content-marketing/industry-preference')
        return r.fulfill({ json: { industryId: null, customIndustry: null } });
      if (p === '/content-marketing/industries') return r.fulfill({ json: { items: [] } });

      if (p === '/content-marketing/opinion/generate' && req.method() === 'POST') {
        await req.frame().evaluate((body) => {
          (window.__capturedOpinion ||= []).push(body);
        }, req.postDataJSON());
        return r.fulfill({
          json: {
            facebookPost: 'TOP kết quả Opinion',
            videoScript: 'TOP script Opinion',
            videoHook: 'TOP hook',
            warnings: [],
          },
        });
      }
      if (p === '/content-marketing/generate' && req.method() === 'POST') {
        await req.frame().evaluate((body) => {
          (window.__capturedPersonal ||= []).push(body);
        }, req.postDataJSON());
        return r.fulfill({
          json: {
            content: 'TOP kết quả Brand',
            score: null,
            hooks: [],
            openers: [],
            punchlines: [],
          },
        });
      }
      if (!['GET', 'HEAD'].includes(req.method()) && p !== '/auth/locale') {
        blocked.push(req.method() + ' ' + u.pathname);
        return r.abort();
      }
      return legacy.fixture(r);
    }
    if (
      u.origin !== origin ||
      !['GET', 'HEAD'].includes(req.method()) ||
      u.pathname.startsWith('/socket.io/')
    ) {
      if (
        !u.pathname.startsWith('/socket.io/') &&
        !['fonts.googleapis.com', 'fonts.gstatic.com'].includes(u.hostname)
      )
        blocked.push(req.method() + ' ' + u.origin + u.pathname);
      return r.fulfill({ status: 200, body: '' });
    }
    return r.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => errors.push(e.message));
  const href = origin + (mode === 'local' ? '/content?tab=create&section=personal' : '/');
  const toolbar = () => page.getByTestId('opinion-result-toolbar');
  const arrow = () => page.getByTestId('opinion-more-trigger');
  const panel = () => page.getByTestId('opinion-more-panel');
  const post = () => page.getByTestId('opinion-out-tab-post');
  const video = () => page.getByTestId('opinion-out-tab-video');
  const article = () => page.getByTestId('opinion-article-textarea');
  const script = () => page.getByTestId('opinion-video-script-textarea');
  async function ready() {
    await page.goto(href);
    try { await toolbar().waitFor(); } catch(e) {
      fs.writeFileSync(path.join(out,'setup-errors.json'),JSON.stringify(errors));
      fs.writeFileSync(path.join(out,'setup.html'),await page.content());
      await page.screenshot({path:path.join(out,'setup.png'),fullPage:true});
      throw e;
    }
    await article().waitFor();
  }
  async function state() {
    return {
      article: (await article().count()) ? await article().inputValue() : null,
      script: (await script().count()) ? await script().inputValue() : null,
      post: await post().getAttribute('aria-pressed'),
    };
  }
  async function openClick() {
    await arrow().scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await arrow().click();
    await panel().waitFor({ state: 'visible' });
  }
  await ready();
  if (mode === 'source')
    fs.writeFileSync(seedPath, JSON.stringify(await page.evaluate(() => window.__toolbarSeed)));
  const articleText = await article().inputValue();
  await runCase(
    'TOP01',
    'Bốn tab trên, bỏ hai nút dưới và box AI model',
    { legacyMode: 'opinion', authDelayMs: 250 },
    async () => {
      await page.getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true }).waitFor();
      await step(
        'Header khớp draft cũ và không còn selector cũ',
        { legacy: true },
        {
          tabs: [
            'Quảng cáo bán hàng',
            'Viết bài nâng cao',
            'Xây dựng thương hiệu',
            'Góc nhìn & Chính kiến',
          ],
          opinionSelected: 'true',
          oldSelector: 0,
          readyBox: 0,
          form: 1,
        },
        async () => ({
          tabs: (await page.getByRole('tab', {name:'Góc nhìn & Chính kiến',exact:true}).locator('..').getByRole('tab').allTextContents()).map((s) => s.trim()),
          opinionSelected: await page
            .getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true })
            .getAttribute('aria-selected'),
          oldSelector: await page.getByRole('tablist', { name: 'Chế độ viết bài' }).count(),
          readyBox: await page.getByText(/AI đã sẵn sàng.*model/).count(),
          form: await page
            .getByRole('heading', { name: 'Form ý tưởng bài viết', exact: true })
            .count(),
        }),
      );
    },
  );
  await runCase(
    'TOP02',
    'Chuyển hai mode không remount, giữ draft và F5',
    { article: 'TOP bài đang sửa trước400ms', script: 'TOP kịch bản đang sửa trước400ms' },
    async () => {
      await article().fill('TOP bài đang sửa trước400ms');
      await article().evaluate((el) => {
        window.__sameResultNode = el;
      });
      await video().click();
      await script().fill('TOP kịch bản đang sửa trước400ms');
      await post().click();
      await article().evaluate(el => {window.__sameResultNode=el});
      await page.getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true }).click();
      await page.locator('.content-result-box textarea').first().waitFor();
      await step(
        'Cùng node article và nội dung vừa gõ khi sang Brand',
        { elapsed: 'no debounce wait' },
        true,
        () =>
          page
            .locator('.content-result-box textarea')
            .first()
            .evaluate(
              (el) => el === window.__sameResultNode && el.value === 'TOP bài đang sửa trước400ms',
            ),
      );
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem('ms_personal_post_draft_toolbar-user') || '{}').form
            ?.creationMode === 'topic',
      );
      await page.reload();
      await page.getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true }).waitFor();
      await step(
        'Brand F5 khớp mode và text',
        { mode: 'topic' },
        { selected: 'true', text: 'TOP bài đang sửa trước400ms' },
        async () => ({
          selected: await page
            .getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true })
            .getAttribute('aria-selected'),
          text: await page.locator('.content-result-box textarea').first().inputValue(),
        }),
      );
      await page.getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true }).click();
      await toolbar().waitFor();
      await video().click();
      await step(
        'Script không mất sau đổi mode/F5',
        { mode: 'opinion' },
        'TOP kịch bản đang sửa trước400ms',
        () => script().inputValue(),
      );
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem('ms_personal_post_draft_toolbar-user') || '{}').form
            ?.creationMode === 'opinion',
      );
      await page.reload();
      await toolbar().waitFor();
      await step('Opinion F5 khớp header', { mode: 'opinion' }, 'true', () =>
        page
          .getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true })
          .getAttribute('aria-selected'),
      );
    },
  );
  await runCase(
    'TOP03',
    'Nhãn một dòng, màu xanh đồng bộ, responsive',
    { widths: [320, 390, 768, 1024, 1440, 1917] },
    async () => {
      for (const width of [320, 390, 768, 1024, 1440, 1917]) {
        await page.setViewportSize({ width, height: 950 });
        for (const view of ['post', 'video']) {
          await (view === 'post' ? post() : video()).click();
          await page.mouse.move(0,0);
          await page.waitForFunction(()=>{
            const el=document.querySelector('[data-testid="opinion-result-toolbar"]');
            const buttons=[...el.querySelectorAll('button')].filter(b=>b.getClientRects().length);
            return getComputedStyle(buttons[0]).backgroundColor===getComputedStyle(buttons[3]).backgroundColor;
          });
          await step(
            'Toolbar ' + width + 'px ' + view,
            { width, view },
            {
              lineCount: 1,
              overflow: false,
              inside: true,
              buttons: 5,
              sameGreen: true,
              labelsFit: true,
            },
            () =>
              toolbar().evaluate((el) => {
                const p = el.querySelector('[data-testid="opinion-out-tab-post"]'),
                  buttons = [...el.querySelectorAll('button')].filter(
                    (b) => b.getClientRects().length,
                  );
                const copy = buttons[3],
                  r = document.createRange();
                r.selectNodeContents(p);
                const b = el.getBoundingClientRect();
                return {
                  lineCount: r.getClientRects().length,
                  overflow: el.scrollWidth > el.clientWidth + 1,
                  inside: b.left >= -1 && b.right <= innerWidth + 1,
                  buttons: buttons.length,
                  sameGreen:
                    getComputedStyle(p).backgroundColor === getComputedStyle(copy).backgroundColor,
                  labelsFit: buttons.every(
                    (b) =>
                      b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1,
                  ),
                };
              }),
          );
        }
      }
      await page.setViewportSize({ width: 1440, height: 950 });
      await post().click();
      await toolbar().scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, 'desktop.png') });
    },
  );
  await runCase(
    'TOP04',
    'Nhãn mới và đúng generator cho từng mode',
    { opinion: 'Tạo bài viết & Kịch bản', brand: 'Tạo bài viết' },
    async () => {
      await page.getByRole('button', { name: 'Tạo bài viết & Kịch bản', exact: true }).click();
      await page.waitForFunction(() => window.__capturedOpinion?.length === 1);
      await article().waitFor();
      await step(
        'Opinion nhận bài viết + script từ đúng request',
        { endpoint: '/opinion/generate' },
        { post: 'TOP kết quả Opinion', requests: 1, personal: 0 },
        async () => ({
          post: await article().inputValue(),
          requests: await page.evaluate(() => window.__capturedOpinion.length),
          personal: await page.evaluate(() => window.__capturedPersonal?.length || 0),
        }),
      );
      await video().click();
      await step('Có kịch bản mới', { endpoint: '/opinion/generate' }, 'TOP script Opinion', () =>
        script().inputValue(),
      );
      await page.getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true }).click();
      await page.getByRole('button', { name: 'Dùng mẫu', exact: true }).click();
      await page.getByRole('button', { name: 'Tạo bài viết', exact: true }).click();
      await page.waitForFunction(() => window.__capturedPersonal?.length === 1);
      await page.locator('.content-result-box textarea').first().waitFor();
      await step(
        'Brand vẫn gọi generator personal',
        { endpoint: '/generate' },
        'TOP kết quả Brand',
        () => page.locator('.content-result-box textarea').first().inputValue(),
      );
      await page.getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true }).click();
      await toolbar().waitFor();
      await post().click();
    },
  );

  await runCase(
    'OTB02',
    'Hover/click ngoài không thay đổi nội dung',
    { hover: 'trigger → panel → outside', outside: 'click article' },
    async () => {
      const before = await state();
      await arrow().hover();
      await panel().waitFor({ state: 'visible' });
      await panel().getByRole('button', { name: 'Làm video', exact: true }).hover();
      await step(
        'Hover vào panel không đóng',
        { pointer: 'Làm video' },
        { visible: true, buttons: ['Gửi Auto Post', 'Làm video', 'Check Ads'] },
        async () => ({
          visible: await panel().isVisible(),
          buttons: (await panel().getByRole('button').allTextContents()).map((x) => x.trim()),
        }),
      );
      await page.mouse.move(0, 0);
      await panel().waitFor({ state: 'hidden' });
      await openClick();
      await article().click();
      await panel().waitFor({ state: 'hidden' });
      await step('Rời vùng/click ngoài giữ state', { action: 'outside' }, before, state);
    },
  );
  await runCase(
    'OTB03',
    'Bàn phím và touch dùng được dropdown',
    { keys: ['Enter', 'Escape', 'ArrowDown', 'ArrowUp', 'Home', 'End'], touch: 390 },
    async () => {
      await arrow().focus();
      await page.keyboard.press('Enter');
      await panel().waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await step(
        'Escape đóng và trả focus',
        { key: 'Escape' },
        { expanded: 'false', focused: true },
        async () => ({
          expanded: await arrow().getAttribute('aria-expanded'),
          focused: await arrow().evaluate((el) => el === document.activeElement),
        }),
      );
      for (const [key, label] of [
        ['ArrowDown', 'Gửi Auto Post'],
        ['ArrowDown', 'Làm video'],
        ['End', 'Check Ads'],
        ['Home', 'Gửi Auto Post'],
        ['ArrowUp', 'Check Ads'],
      ]) {
        await page.keyboard.press(key);
        await page.waitForFunction(
          (label) => document.activeElement?.textContent?.trim() === label,
          label,
        );
        await step('Focus ' + key, { key }, label, () =>
          page.evaluate(() => document.activeElement.textContent.trim()),
        );
      }
      await page.keyboard.press('Escape');
      await page.keyboard.press('Tab');
      await step('Tab không lọt vào menu ẩn', { key: 'Tab' }, false, () =>
        panel().evaluate((el) => el.contains(document.activeElement)),
      );
      const touch = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        serviceWorkers: 'block',
      });
      // Reuse fixture interception and storage without granting access to real APIs.
      try {
        await touch.addInitScript(
          ({ storage }) => {
            for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v);
          },
          { storage: await page.evaluate(() => ({ ...localStorage })) },
        );
        await touch.route('**/*', async (r) => {
          const u = new URL(r.request().url());
          if (u.pathname.startsWith('/api/v1/')) {
            const p = u.pathname.replace(/^\/api\/v1/, '');
            if (p === '/auth/me')
              return r.fulfill({ json: { ...legacy.user, id: 'toolbar-user' } });
            if (p === '/content-marketing/status')
              return r.fulfill({ json: { aiConfigured: true } });
            if (!['GET', 'HEAD'].includes(r.request().method())) return r.fulfill({ json: {} });
            return legacy.fixture(r);
          }
          if (u.origin !== origin || u.pathname.startsWith('/socket.io/'))
            return r.fulfill({ body: '' });
          return r.continue();
        });
        const mobile = await touch.newPage();
        await mobile.goto(href);
        const a = mobile.getByTestId('opinion-more-trigger'),
          p = mobile.getByTestId('opinion-more-panel');
        await a.waitFor();
        await a.tap();
        await p.waitFor({ state: 'visible' });
        await step('Touch mở ổn định sau pointerup', { tap: 1 }, true, async () => {
          await mobile.waitForTimeout(250);
          return p.isVisible();
        });
        await mobile.screenshot({ path: path.join(out, 'mobile.png') });
        await a.tap();
        await p.waitFor({ state: 'hidden' });
      } finally {
        await touch.close();
      }
    },
  );
  const editedArticle = 'Bài viết đã chỉnh: Lắng nghe đầy đủ trước khi đưa ra chính kiến.',
    editedScript = 'Kịch bản đã chỉnh / Mỗi câu chuyện đều cần được lắng nghe.';
  await runCase(
    'OTB04',
    'Chuyển tab, chỉnh sửa, Copy và Xem lớn',
    { editedArticle, editedScript, preview: 'article contract' },
    async () => {
      await post().click();
      await article().fill(editedArticle);
      await toolbar().getByRole('button', { name: 'Copy', exact: true }).click();
      await step('Copy bài viết', { text: editedArticle }, editedArticle, () =>
        page.evaluate(() => window.__copiedText),
      );
      await video().click();
      await script().fill(editedScript);
      await toolbar().getByRole('button', { name: 'Copy kịch bản', exact: true }).click();
      await step('Copy kịch bản', { text: editedScript }, editedScript, () =>
        page.evaluate(() => window.__copiedText),
      );
      await toolbar().getByRole('button', { name: 'Xem lớn', exact: true }).click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await step('Preview giữ nội dung article hiện có', { active: 'video' }, true, () =>
        dialog.getByText(editedArticle, { exact: true }).isVisible(),
      );
      await page.keyboard.press('Escape');
      await post().click();
      await step('Chuyển lại vẫn giữ bài sửa', { tab: 'post' }, editedArticle, () =>
        article().inputValue(),
      );
      await video().click();
      await step('Chuyển lại vẫn giữ kịch bản sửa', { tab: 'video' }, editedScript, () =>
        script().inputValue(),
      );
      await page.waitForFunction(
        (text) =>
          JSON.parse(localStorage.getItem('ms_personal_post_draft_toolbar-user') || '{}')
            .videoScript === text,
        editedScript,
      );
    },
  );
  await runCase(
    'OTB05',
    'Ba thao tác phụ giữ nguyên payload và Drawer',
    { AutoPost: editedArticle, video: editedScript, CheckAds: 'article prefill' },
    async () => {
      await openClick();
      await panel().getByRole('button', { name: 'Gửi Auto Post', exact: true }).click();
      await step(
        'Auto Post handoff',
        { action: 'Gửi Auto Post' },
        { tab: 'personal', content: editedArticle },
        () =>
          page.evaluate(() => {
            const p = JSON.parse(window.__autoPostPayload || '{}');
            return { tab: p.tab, content: p.content };
          }),
      );
      if (mode === 'local') {
        await page.waitForURL('**/content?tab=auto-post');
        await ready();
      }
      await video().click();
      await openClick();
      await panel().getByRole('button', { name: 'Làm video', exact: true }).click();
      await step(
        'Video handoff',
        { action: 'Làm video' },
        { editedScript, sourceType: 'opinion', facebookPost: editedArticle },
        () =>
          page.evaluate(() => {
            const p = JSON.parse(window.__videoPayload || '{}');
            return {
              editedScript: p.editedScript,
              sourceType: p.sourceType,
              facebookPost: p.facebookPost,
            };
          }),
      );
      if (mode === 'local') {
        await page.waitForURL('**/teleprompter');
        await ready();
      }
      await openClick();
      await panel().getByRole('button', { name: 'Check Ads', exact: true }).click();
      const drawer = page
        .getByRole('dialog')
        .filter({ has: page.getByText('Check Content Ads', { exact: true }) });
      await drawer.waitFor();
      await step(
        'Drawer tồn tại khi menu đã đóng',
        { action: 'Check Ads' },
        { drawer: true, menu: false, prefilled: true },
        async () => ({
          drawer: await drawer.isVisible(),
          menu: await panel().isVisible(),
          prefilled: await drawer
            .locator('textarea')
            .evaluateAll((els, text) => els.some((el) => el.value === text), editedArticle),
        }),
      );
      await page.keyboard.press('Escape');
      await drawer.waitFor({ state: 'hidden' });
      await step('Đóng Drawer trả focus mũi tên', { key: 'Escape' }, true, () =>
        arrow().evaluate((el) => el === document.activeElement),
      );
    },
  );
  await runCase(
    'TOP06',
    'Brand, keyboard và scope không ảnh hưởng tab khác',
    { allowedFiles: 3 },
    async () => {
      await page.getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true }).focus();
      await page.keyboard.press('ArrowLeft');
      await page.getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true }).waitFor();
      await page
        .locator('.content-result-box > .overflow-x-auto')
        .getByRole('button', { name: 'Copy', exact: true })
        .waitFor();
      await step(
        'Bàn phím sang Brand, giữ năm action',
        { key: 'ArrowLeft' },
        {
          selected: 'true',
          actions: ['Xem lớn', 'Copy', 'Gửi Auto Post', 'Làm video', 'Check Ads'],
          dropdown: 0,
        },
        async () => ({
          selected: await page
            .getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true })
            .getAttribute('aria-selected'),
          actions: (
            await page
              .locator('.content-result-box > .overflow-x-auto')
              .getByRole('button')
              .allTextContents()
          ).map((s) => s.trim()),
          dropdown: await arrow().count(),
        }),
      );
      await page.getByRole('tab', { name: 'Viết bài nâng cao', exact: true }).click();
      await step('Tab nâng cao vẫn được chọn', { tab: 'advanced' }, 'true', () =>
        page
          .getByRole('tab', { name: 'Viết bài nâng cao', exact: true })
          .getAttribute('aria-selected'),
      );
      await page.getByRole('tab', { name: 'Quảng cáo bán hàng', exact: true }).click();
      await step('Tab quảng cáo vẫn được chọn', { tab: 'ad' }, 'true', () =>
        page
          .getByRole('tab', { name: 'Quảng cáo bán hàng', exact: true })
          .getAttribute('aria-selected'),
      );
      await page.getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true }).click();
      await toolbar().waitFor();
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ms_personal_post_draft_toolbar-user')||'{}').form?.creationMode==='opinion');
      aiConfigured = false;
      await ready();
      await step('Vẫn cảnh báo AI chưa cấu hình', { aiConfigured: false }, true, () =>
        page.getByText(/OPENAI_API_KEY chưa được API đọc/).isVisible(),
      );
      aiConfigured = true;
      await ready();
      const initial = JSON.parse(
          fs.readFileSync(path.join(B.root, 'tmp/opinion-tabs-20261228/baseline.json')),
        ).source,
        current = B.source(),
        allowed = [
          'apps/web/src/components/content-auto-post/content-create-panel.tsx',
          'apps/web/src/components/content-marketing/personal-post-studio.tsx',
          'apps/web/src/components/content-marketing/personal-opinion-form.tsx',
        ];
      for (const f of allowed) {
        delete initial[f];
        delete current[f];
      }
      await step(
        'Source khác giữ nguyên, không JS errors/outside writes',
        { allowed },
        { sourceUnchanged: true, errors: [], blocked: [] },
        async () => ({ sourceUnchanged: eq(initial, current), errors, blocked }),
      );
    },
  );
  fs.writeFileSync(path.join(out, 'requests.json'), JSON.stringify({ errors, blocked }, null, 2));
};
