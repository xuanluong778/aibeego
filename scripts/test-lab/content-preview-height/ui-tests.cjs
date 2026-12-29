const fs = require('fs'),
  path = require('path'),
  { isDeepStrictEqual: eq } = require('util');
const sizes = [
  [320, 568],
  [390, 844],
  [1024, 768],
  [1366, 768],
  [1917, 1080],
  [844, 390],
  [667, 320],
];
const LONG =
  Array.from(
    { length: 24 },
    (_, i) =>
      `Đoạn ${i + 1}: Nội dung kiểm tra vùng xem lớn, giữ nguyên câu chữ và các thao tác chỉnh sửa. Đây là dữ liệu fixture trong browser riêng.`,
  ).join('\n\n') + '\n\nKẾT THÚC HEIGHT FIXTURE';
module.exports = async ({ B, out, mode, origin, runCase, step, setBrowser }) => {
  const pw = path.join(
    B.root,
    'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core',
  );
  process.env.BG_PLAYWRIGHT_MODULE = pw;
  const legacy = require('../../audit-dark-theme-ui.cjs'),
    browser = await require(pw).chromium.launch({ headless: true }),
    ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      serviceWorkers: 'block',
    });
  setBrowser(browser, ctx);
  const seed = JSON.parse(
      fs.readFileSync(
        path.join(B.root, 'tmp/content-preview-height-20261228/fixture.json'),
        'utf8',
      ),
    ),
    errors = [],
    blocked = [];
  await ctx.addInitScript(
    ({ seed }) => {
      localStorage.setItem(
        'ms_access_token',
        'fixture.' +
          btoa(JSON.stringify({ sub: 'toolbar-user', exp: Math.floor(Date.now() / 1000) + 3600 })) +
          '.fixture',
      );
      localStorage.setItem('maz.uiLocale', 'vi');
      if (!localStorage.getItem('ms_personal_post_draft_toolbar-user'))
        localStorage.setItem('ms_personal_post_draft_toolbar-user', seed);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => (window.__heightCopied = text) },
        configurable: true,
      });
    },
    { seed },
  );
  await ctx.route('**/*', async (r) => {
    const u = new URL(r.request().url()),
      p = u.pathname.replace(/^\/api\/v1/, '');
    if (u.pathname.startsWith('/api/v1/')) {
      if (p === '/auth/me' || p === '/auth/locale')
        return r.fulfill({ json: { ...legacy.user, id: 'toolbar-user' } });
      if (p === '/content-marketing/status')
        return r.fulfill({ json: { aiConfigured: true, model: 'fixture' } });
      if (p === '/content-marketing/opinion/voice-profile')
        return r.fulfill({ json: { user: null, organization: null, resolved: null } });
      if (!['GET', 'HEAD'].includes(r.request().method())) {
        blocked.push(r.request().method() + ' ' + p);
        return r.abort();
      }
      return legacy.fixture(r);
    }
    if (u.origin !== origin || u.pathname.startsWith('/socket.io/')) return r.fulfill({ body: '' });
    if (!['GET', 'HEAD'].includes(r.request().method())) {
      blocked.push(r.request().method() + ' ' + u.pathname);
      return r.abort();
    }
    return r.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + (mode === 'local' ? '/content?tab=create&section=personal' : '/'));
  const dialog = (kind) => page.getByTestId('content-' + kind + '-dialog'),
    body = (kind) => page.getByTestId('content-' + kind + '-scroll');
  async function open(category = 'Thương hiệu', kind = 'preview', text = LONG, editable = true) {
    if (mode === 'source') {
      await page.evaluate((cfg) => window.__openHeight(cfg), { category, kind, text, editable });
    } else {
      if (await dialog('preview').isVisible())
        await page.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).click();
      await page
        .getByRole('tab', {
          name: category === 'Thương hiệu' ? 'Xây dựng thương hiệu' : 'Góc nhìn & Chính kiến',
          exact: true,
        })
        .click();
      await page
        .locator('.content-result-box')
        .getByRole('button', { name: 'Xem lớn', exact: true })
        .click();
    }
    await dialog(kind).waitFor();
    await dialog(kind).evaluate((el) =>
      Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))),
    );
  }
  async function close() {
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
  }
  async function geometry(kind, width, height) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await dialog(kind).evaluate(async (el) => {
      for (let pass = 0; pass < 3; pass++) {
        await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {})));
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });
    fs.writeFileSync(
      path.join(out, 'geometry-' + kind + '-' + width + 'x' + height + '.json'),
      JSON.stringify(
        await dialog(kind).evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            rect: el.getBoundingClientRect().toJSON(),
            width: innerWidth,
            height: innerHeight,
            transform: s.transform,
            top: s.top,
            left: s.left,
            cssHeight: s.height,
            cssWidth: s.width,
            animations: el
              .getAnimations()
              .map((a) => ({ state: a.playState, time: a.currentTime })),
            className: el.className,
          };
        }),
        null,
        2,
      ),
    );
    await step(
      'Vùng đọc ' + kind + ' ' + width + 'x' + height,
      { kind, width, height },
      {
        heightFilled: true,
        insideViewport: true,
        bodyLarge: true,
        footerVisible: true,
        paddingZero: true,
        noHorizontal: true,
      },
      () =>
        dialog(kind).evaluate(
          (el, { kind }) => {
            const r = el.getBoundingClientRect(),
              b = el.querySelector('[data-testid="content-' + kind + '-scroll"]'),
              br = b.getBoundingClientRect(),
              f = el.querySelector('[data-testid="content-' + kind + '-footer"]'),
              fr = f.getBoundingClientRect(),
              threshold =
                innerHeight >= 768 && innerWidth >= 1024 ? 0.65 : innerHeight >= 568 ? 0.55 : 0.3;
            return {
              heightFilled: r.height >= innerHeight - 18,
              insideViewport:
                r.top >= 7 &&
                r.bottom <= innerHeight - 7 &&
                r.left >= 0 &&
                r.right <= innerWidth + 1,
              bodyLarge: br.height >= innerHeight * threshold,
              footerVisible:
                fr.top >= r.top &&
                fr.bottom <= r.bottom &&
                [...f.querySelectorAll('button')].every((x) => {
                  const q = x.getBoundingClientRect();
                  return (
                    q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth
                  );
                }),
              paddingZero:
                getComputedStyle(el).paddingTop === '0px' &&
                getComputedStyle(el).paddingBottom === '0px',
              noHorizontal: b.scrollWidth <= b.clientWidth + 1,
            };
          },
          { kind },
        ),
    );
    await body(kind).evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await step('Cuộn tới cuối ' + kind, { width, height }, true, () =>
      body(kind).evaluate((el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 2),
    );
  }
  async function editCopy() {
    const changed = 'Nội dung HEIGHT đã chỉnh, giữ đúng callback và raw copy.';
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Sửa bài viết', exact: true })
      .click();
    const edit = dialog('preview').locator('textarea');
    await edit.fill(changed);
    await step('Editor dùng đầy vùng giữa', { changed }, true, () =>
      edit.evaluate((el) => {
        const b = el.parentElement;
        return el.clientHeight >= b.clientHeight - 30 && el.clientHeight <= b.clientHeight;
      }),
    );
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Copy bài viết', exact: true })
      .click();
    await step('Copy đúng text chỉnh', { changed }, changed, () =>
      page.evaluate(() => window.__heightCopied),
    );
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Xem bài viết', exact: true })
      .click();
    await step('Callback cập nhật bài', { changed }, true, () =>
      dialog('preview').getByText(changed, { exact: true }).isVisible(),
    );
  }
  if (mode === 'source') {
    await runCase(
      'CPH01',
      'Shared preview bốn category và bảy viewport',
      { categories: ['Thương hiệu', 'Chính kiến', 'Quảng cáo', 'Nâng cao'], sizes },
      async () => {
        for (const category of ['Thương hiệu', 'Chính kiến', 'Quảng cáo', 'Nâng cao']) {
          await open(category);
          for (const [w, h] of sizes) await geometry('preview', w, h);
          await close();
        }
      },
    );
    await runCase(
      'CPH02',
      'Bài ngắn,editor đầy khung vàCopy',
      { text: 'Nội dung ngắn' },
      async () => {
        for (const [w, h] of [
          [1366, 768],
          [320, 568],
        ]) {
          await open('Thương hiệu', 'preview', 'Nội dung ngắn');
          await geometry('preview', w, h);
          await editCopy();
          await close();
        }
        await open('Chỉ đọc', 'preview', 'Nội dung chỉ đọc', false);
        await step('Readonly không thêm nút sửa', { editable: false }, 0, () =>
          dialog('preview').getByRole('button', { name: 'Sửa bài viết', exact: true }).count(),
        );
        await close();
      },
    );
    await runCase(
      'CPH03',
      'History layout vàcallback',
      { tabs: ['personal', 'ad', 'advanced'], sizes },
      async () => {
        for (const category of ['Thương hiệu', 'Quảng cáo', 'Nâng cao']) {
          await open(category, 'history');
          for (const [w, h] of sizes) await geometry('history', w, h);
          await close();
        }
        await page.setViewportSize({ width: 1366, height: 768 });
        await open('Thương hiệu', 'history', 'HISTORY HEIGHT RAW');
        await dialog('history').getByRole('button', { name: 'Copy bài viết', exact: true }).click();
        await step('History copy raw', { text: 'HISTORY HEIGHT RAW' }, 'HISTORY HEIGHT RAW', () =>
          page.evaluate(() => window.__heightCopied),
        );
        await dialog('history').getByRole('button', { name: 'Sửa bài viết', exact: true }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        await step('History edit callback', { id: 'height-isolated-item' }, true, () =>
          page.evaluate(() =>
            window.__heightEvents.some(
              (x) =>
                x.type === 'edit' &&
                x.id === 'height-isolated-item' &&
                x.content === 'HISTORY HEIGHT RAW',
            ),
          ),
        );
        await open('Thương hiệu', 'history', 'HISTORY AUTOPOST RAW');
        await dialog('history').getByRole('button', { name: 'Gửi Auto Post', exact: true }).click();
        await step(
          'History AutoPost giữpayload',
          { text: 'HISTORY AUTOPOST RAW' },
          'HISTORY AUTOPOST RAW',
          () =>
            page.evaluate(
              () => JSON.parse(sessionStorage.getItem('ms_auto_post_from_ai') || '{}').content,
            ),
        );
      },
    );
    await runCase(
      'CPH04',
      'Đóng/mởlại vàDialog đối chứng',
      { close: ['Escape', 'Đóng', 'X'] },
      async () => {
        await open();
        await dialog('preview').getByRole('button', { name: 'Sửa bài viết', exact: true }).click();
        await close();
        await open();
        await step('Reopen trở về đọc', { reopen: true }, 0, () =>
          dialog('preview').locator('textarea').count(),
        );
        await dialog('preview').getByRole('button', { name: 'Đóng', exact: true }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        await open();
        await dialog('preview').getByRole('button', { name: 'Close', exact: true }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        await page.evaluate(() => window.__openHeight({ kind: 'control' }));
        await page.getByTestId('height-control').waitFor();
        await step('Dialog chung không bị tăng height', { kind: 'control' }, true, () =>
          page
            .getByTestId('height-control')
            .evaluate((el) => el.getBoundingClientRect().height < innerHeight * 0.8),
        );
        await close();
      },
    );
    await runCase('CPH05', 'Source scope vàerrors', { allowed: 2 }, scope);
  } else {
    await page.getByTestId('opinion-result-toolbar').waitFor();
    await runCase(
      'CPH-P01',
      'Brand/Opinion mởXem lớn production vàgeometry',
      { categories: ['Thương hiệu', 'Chính kiến'], sizes },
      async () => {
        for (const cat of ['Thương hiệu', 'Chính kiến']) {
          await open(cat);
          for (const [w, h] of sizes) await geometry('preview', w, h);
          await page.setViewportSize({ width: 1366, height: 768 });
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          await dialog('preview').evaluate(async el=>{
            for(let pass=0;pass<3;pass++){
              await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})));
              await new Promise(resolve=>requestAnimationFrame(resolve));
            }
          });
          await page.screenshot({ path: path.join(out, 'desktop.png') });
          await close();
        }
      },
    );
    await runCase(
      'CPH-P02',
      'Copy/edit/đóng vàreopen production',
      { content: 'edited in isolated browser' },
      async () => {
        await open();
        await editCopy();
        await close();
        await open();
        await step(
          'Reopen về đọc vàgiữ nội dung chỉnh',
          { reopen: true },
          { editors: 0, text: true },
          async () => ({
            editors: await dialog('preview').locator('textarea').count(),
            text: await dialog('preview')
              .getByText('Nội dung HEIGHT đã chỉnh, giữ đúng callback và raw copy.', {
                exact: true,
              })
              .isVisible(),
          }),
        );
        await dialog('preview').getByRole('button', { name: 'Đóng', exact: true }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        await open();
        await dialog('preview').getByRole('button', { name: 'Close', exact: true }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
      },
    );
    await runCase('CPH-P03', 'Source/runtime scope vàkhông JSerror', { allowed: 2 }, scope);
  }
  async function scope() {
    const before = JSON.parse(
        fs.readFileSync(path.join(B.root, 'tmp/content-preview-height-20261228/baseline.json')),
      ).source,
      current = B.source(),
      allowed = [
        'apps/web/src/components/content-marketing/content-preview-dialog.tsx',
        'apps/web/src/components/content-marketing/content-history-modal.tsx',
      ];
    for (const f of allowed) {
      delete before[f];
      delete current[f];
    }
    await step(
      'Ngoài2file giữ nguyên,không error/outside writes',
      { allowed },
      { unchanged: true, errors: [], blocked: [] },
      async () => ({ unchanged: eq(before, current), errors, blocked }),
    );
  }
};
