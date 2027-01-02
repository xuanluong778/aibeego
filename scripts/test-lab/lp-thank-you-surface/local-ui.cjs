const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('./baseline.cjs');

const root = B.root;
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab-lp-thank-you-surface', id);
fs.mkdirSync(out, { recursive: true });

const ORIGIN = 'http://127.0.0.1:8080';
const pwDir = fs.readdirSync(path.join(root, 'node_modules/.pnpm')).find((x) => x.startsWith('playwright-core@'));
const pwPath = path.join(root, 'node_modules/.pnpm', pwDir, 'node_modules/playwright-core');
const { chromium } = require(pwPath);

function readDbCounts() {
  const r = spawnSync(
    'docker',
    [
      'exec',
      'marketingspa-postgres',
      'psql',
      '-U',
      'marketingspa',
      '-d',
      'marketingspa',
      '-At',
      '-c',
      'SELECT (SELECT count(*) FROM landing_pages),(SELECT count(*) FROM leads),(SELECT count(*) FROM customers),(SELECT count(*) FROM users),(SELECT count(*) FROM work_tasks);',
    ],
    { encoding: 'utf8', windowsHide: true, timeout: 15000 },
  );
  assert.equal(r.status, 0, 'psql read failed: ' + r.stderr);
  return (r.stdout || '').trim();
}

function makeMultiFormSpec() {
  return {
    version: 1,
    theme: 'LUXURY',
    themeTokens: { primary: '#0f766e', background: '#ffffff', text: '#0f172a' },
    seo: { title: 'QA Multi-Form LP', metaDescription: 'QA', canonical: null, ogImage: null, robotsIndex: true },
    contactWidget: {
      enabled: true,
      presetId: 'floating-dock-circles',
      position: 'stack-above-chatbot',
      showOnDesktop: true,
      showOnMobile: true,
      primaryColor: '#0f766e',
      labelText: 'Liên hệ',
      pulseEffect: false,
      channels: [
        {
          id: 'z1',
          type: 'zalo',
          label: 'Chat Zalo',
          shortLabel: 'Zalo',
          displayValue: '0909111222',
          href: 'https://zalo.me/0909111222',
          color: '#0068FF',
        },
      ],
    },
    blocks: [
      { id: 'hero-1', type: 'Hero', enabled: true, spacing: 'md', headline: 'Ưu đãi đặc biệt tháng 1', subheadline: 'Đăng ký tại Form 1 hoặc Form 2' },
      {
        id: 'form-1',
        type: 'LeadForm',
        enabled: true,
        spacing: 'md',
        title: 'Đăng ký nhanh đầu trang',
        submitLabel: 'Gửi Form 1',
        fields: [
          { id: 'f1n', name: 'name', label: 'Họ tên', fieldType: 'text', required: true },
          { id: 'f1p', name: 'phone', label: 'Số điện thoại', fieldType: 'tel', required: true },
        ],
      },
      {
        id: 'cd-1',
        type: 'Countdown',
        enabled: true,
        spacing: 'md',
        headline: 'Chỉ còn hôm nay',
        endsAt: '2028-01-01T00:00:00+07:00',
        styleVariant: 'amethyst-flip',
        showSignup: true,
      },
      {
        id: 'form-2',
        type: 'LeadForm',
        enabled: true,
        spacing: 'md',
        title: 'Đăng ký cuối trang',
        submitLabel: 'Gửi Form 2',
        fields: [
          { id: 'f2n', name: 'name', label: 'Họ tên', fieldType: 'text', required: true },
          { id: 'f2p', name: 'phone', label: 'Số điện thoại', fieldType: 'tel', required: true },
        ],
      },
    ],
  };
}

let browser;
const contexts = new Set();
let failed = false;

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', status: 'PASS', title, input, expected, actual });
  } catch (e) {
    emit({ type: 'assertion', status: 'FAILED', title, input, expected, actual: actual ?? e.message });
    throw e;
  }
}

async function runCase(cid, title, input, fn) {
  await context.run(cid, async () => {
    emit({ type: 'case-start', id: cid, title, input, layer: 'Live http://127.0.0.1:8080 Docker (zero DB writes)' });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });
}

(async () => {
  const beforeSource = B.source();
  const beforeRuntime = B.runtime();
  const beforeDb = readDbCounts();
  let pageErrors = [];
  let savedPayloads = [];
  let mockDraftSpec = makeMultiFormSpec();

  try {
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBWrites: false, dbCounts: beforeDb },
      actual: { websiteDBWrites: false, dbCounts: beforeDb },
    });

    process.env.BG_PLAYWRIGHT_MODULE = pwPath;
    const legacy = require(path.join(root, 'scripts/audit-dark-theme-ui.cjs'));
    browser = await chromium.launch({ headless: true });

    const builderCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN', serviceWorkers: 'block' });
    contexts.add(builderCtx);
    await builderCtx.addInitScript(() => {
      localStorage.setItem(
        'ms_access_token',
        'fixture.' +
          btoa(JSON.stringify({ sub: 'qa-ty-surface', organizationId: 'theme-qa-org', exp: Math.floor(Date.now() / 1000) + 3600 })) +
          '.fixture',
      );
      localStorage.setItem('ms_auth_session_epoch', '0');
      localStorage.setItem('ms_auth_token_epoch', '0');
      localStorage.setItem('maz.uiLocale', 'vi');
    });

    await builderCtx.route('**/*', async (route) => {
      const req = route.request();
      const u = new URL(req.url());
      if (u.pathname.startsWith('/api/v1/')) {
        const p = u.pathname.slice('/api/v1'.length);
        if (p === '/auth/me' || p === '/auth/locale') {
          return route.fulfill({
            json: {
              ...legacy.user,
              id: 'qa-ty-surface',
              name: 'QA Thank You Surface',
              email: 'qa-ty@example.invalid',
              role: 'SUPER_ADMIN',
              accountScope: 'FULL',
              permissions: ['lead.read', 'lead.write', 'landing_page.read', 'landing_page.write'],
              organization: { ...legacy.user.organization, id: legacy.user.organizationId },
            },
          });
        }
        if (p === '/landing-pages/qa-ty-surface' && req.method() === 'GET') {
          return route.fulfill({
            json: {
              id: 'qa-ty-surface',
              name: 'QA Multi-Form Page',
              slug: 'qa-ty-public-sync',
              status: 'PUBLISHED',
              draftSpec: mockDraftSpec,
              publicPath: '/p/qa-ty-public-sync',
              publicUrl: 'http://127.0.0.1:8080/p/qa-ty-public-sync',
            },
          });
        }
        if (p === '/landing-pages/qa-ty-surface/autosave' && (req.method() === 'PUT' || req.method() === 'PATCH' || req.method() === 'POST')) {
          const body = req.postDataJSON();
          savedPayloads.push(body);
          if (body?.draftSpec) mockDraftSpec = body.draftSpec;
          return route.fulfill({
            json: {
              ok: true,
              id: 'qa-ty-surface',
              clientRevision: savedPayloads.length,
              draftSpec: mockDraftSpec,
            },
          });
        }
        if (p === '/landing-pages/qa-ty-surface/versions') {
          return route.fulfill({ json: [] });
        }
        if (p === '/landing-pages/templates') return route.fulfill({ json: [] });
        if (p === '/organizations/vertical-templates') return route.fulfill({ json: { packs: [] } });
        if (p === '/content-marketing/status') return route.fulfill({ json: { aiConfigured: true, model: 'fixture' } });
        if (p === '/content-ai/bootstrap') {
          return route.fulfill({ json: { user: { plan: 'PRO' }, connectedSites: [], writingSkills: [], defaultWritingSkillId: null } });
        }
        if (p.startsWith('/content-ai/projects')) return route.fulfill({ json: { items: [] } });
        return legacy.fixture(route);
      }
      if (u.origin !== ORIGIN || u.pathname.startsWith('/socket.io')) return route.abort();
      return route.continue();
    });

    const bPage = await builderCtx.newPage();
    bPage.on('pageerror', (e) => pageErrors.push(e.message));
    await bPage.goto(`${ORIGIN}/landing-pages/builder/qa-ty-surface`, { waitUntil: 'networkidle' });
    await bPage.locator('[data-lp-surface-switcher="1"]').waitFor({ timeout: 15000 });

    await runCase('TY-LOC-01', 'Builder trên localhost:8080 hiển thị cụm [ Trang chính | Trang cảm ơn ], chuyển đổi & responsive Desktop/Mobile + Xem trước', { url: '/landing-pages/builder/qa-ty-surface' }, async () => {
      const switcherBefore = await bPage.evaluate(() => ({
        hasSwitcher: Boolean(document.querySelector('[data-lp-surface-switcher="1"]')),
        mainSelectedInit: document.querySelector('[data-lp-surface-tab="main"]')?.getAttribute('aria-selected'),
        tySelectedInit: document.querySelector('[data-lp-surface-tab="thank-you"]')?.getAttribute('aria-selected'),
      }));

      await bPage.locator('[data-lp-surface-tab="thank-you"]').click();
      await bPage.locator('[data-lp-thank-you-canvas="1"] [data-lp-thank-you-root="1"]').waitFor({ timeout: 8000 });
      await bPage.waitForTimeout(200);
      await bPage.screenshot({ path: path.join(out, 'builder-thank-you-desktop.png'), fullPage: false });

      const afterSwitch = await bPage.evaluate(() => {
        const quickBar = document.querySelector('[data-lp-ty-canvas-quickbar="1"]');
        const presetBtn = document.querySelector('[data-lp-ty-quick-preset]');
        const swatchBtn = document.querySelector('[data-lp-ty-quick-theme]');
        const metaBtn = document.querySelector('[data-lp-ty-quick-meta="1"]');
        const auxBtn = document.querySelector('[data-lp-ty-quick-aux="1"]');
        const ctaLabelInput = document.querySelector('[data-lp-ty-canvas-input="ctaLabel"]');
        const qbRect = quickBar?.getBoundingClientRect();
        const pRect = presetBtn?.getBoundingClientRect();
        const sRect = swatchBtn?.getBoundingClientRect();
        const mRect = metaBtn?.getBoundingClientRect();
        const aRect = auxBtn?.getBoundingClientRect();
        const cRect = ctaLabelInput?.getBoundingClientRect();
        const pFont = presetBtn ? parseFloat(getComputedStyle(presetBtn).fontSize || '0') : 0;
        const mFont = metaBtn ? parseFloat(getComputedStyle(metaBtn).fontSize || '0') : 0;
        const topDockText = document.querySelector('[data-lp-ty-top-dock="1"]')?.textContent || '';
        return {
          tySelectedAfter: document.querySelector('[data-lp-surface-tab="thank-you"]')?.getAttribute('aria-selected'),
          hasTyCanvas: Boolean(document.querySelector('[data-lp-thank-you-canvas="1"]')),
          hasQuickBar: Boolean(quickBar),
          quickPresetCount: document.querySelectorAll('[data-lp-ty-quick-preset]').length,
          quickThemeCount: document.querySelectorAll('[data-lp-ty-quick-theme]').length,
          hasTyView: Boolean(document.querySelector('[data-lp-thank-you-canvas="1"] [data-lp-thank-you-root="1"]')),
          pageSettingsTyTabActive: document.querySelector('[data-lp-page-subtab="thank-you"]')?.className.includes('bg-emerald'),
          hasInspector: Boolean(document.querySelector('[data-lp-thank-you-inspector="1"]')),
          legacyHeaderCleaned:
            !topDockText.includes('Áp dụng chung tất cả Form') &&
            !document.querySelector('[data-lp-ty-quick-cta="1"]') &&
            !document.querySelector('[data-lp-ty-back-main="1"]'),
          quickBarSingleRowCompactOk: Boolean(
            quickBar &&
              quickBar.scrollWidth <= quickBar.clientWidth &&
              qbRect &&
              qbRect.height <= 50 &&
              pRect &&
              pRect.height >= 30 &&
              pFont >= 12 &&
              sRect &&
              sRect.width >= 20 &&
              mRect &&
              mRect.height >= 30 &&
              mFont >= 12 &&
              aRect &&
              aRect.height >= 30 &&
              Math.abs(pRect.top - mRect.top) <= 6 &&
              Math.abs(pRect.top - aRect.top) <= 6 &&
              cRect &&
              cRect.height >= 38,
          ),
        };
      });

      await bPage.locator('[data-lp-device-switcher] button[title="Mobile"]').click();
      await bPage.waitForTimeout(200);
      await bPage.screenshot({ path: path.join(out, 'builder-thank-you-mobile-frame.png'), fullPage: false });
      const mobileCheck = await bPage.evaluate(() => {
        const rootEl = document.querySelector('[data-lp-thank-you-canvas="1"] [data-lp-thank-you-root="1"]');
        const rootRect = rootEl?.getBoundingClientRect();
        const notchRect = document.querySelector('[data-lp-device-notch="1"]')?.getBoundingClientRect();
        const cardRect = document.querySelector('[data-lp-thank-you-canvas="1"] [data-lp-thank-you-card="1"]')?.getBoundingClientRect();
        return {
          hasFrame: Boolean(cardRect),
          rootFillsScreen: Boolean(rootRect && rootEl && rootEl.clientHeight >= 800),
          cardClearsNotch: Boolean(!notchRect || !cardRect || cardRect.top > notchRect.bottom),
        };
      });
      await bPage.locator('[data-lp-device-switcher] button[title="Desktop"]').click();

      await bPage.locator('[data-lp-preview-switch]').click();
      await bPage.waitForTimeout(200);
      const previewCheck = await bPage.evaluate(() => ({
        previewOn: document.querySelector('[data-lp-preview-toggle]')?.getAttribute('data-lp-preview-on'),
        hasTyInPreview: Boolean(document.querySelector('[data-lp-thank-you-root="1"]')),
        previewNotEditable: document.querySelectorAll('[data-lp-ty-inline-field]').length === 0,
      }));
      await bPage.locator('[data-lp-preview-switch]').click();

      await step('Toolbar switch + quickbar + canvas + mobile notch/height + fullscreen preview hoạt động đồng bộ', { viewport: 1440 }, {
        hasSwitcher: true,
        mainSelectedInit: 'true',
        tySelectedInit: 'false',
        tySelectedAfter: 'true',
        hasTyCanvas: true,
        hasQuickBar: true,
        quickPresetCount: 3,
        quickThemeCount: 4,
        hasTyView: true,
        pageSettingsTyTabActive: true,
        hasInspector: true,
        legacyHeaderCleaned: true,
        quickBarSingleRowCompactOk: true,
        mobileHasFrame: true,
        mobileRootFillsScreen: true,
        mobileCardClearsNotch: true,
        previewOn: '1',
        hasTyInPreview: true,
        previewNotEditable: true,
        pageErrorsCount: 0,
      }, () => ({
        hasSwitcher: switcherBefore.hasSwitcher,
        mainSelectedInit: switcherBefore.mainSelectedInit,
        tySelectedInit: switcherBefore.tySelectedInit,
        tySelectedAfter: afterSwitch.tySelectedAfter,
        hasTyCanvas: afterSwitch.hasTyCanvas,
        hasQuickBar: afterSwitch.hasQuickBar,
        quickPresetCount: afterSwitch.quickPresetCount,
        quickThemeCount: afterSwitch.quickThemeCount,
        hasTyView: afterSwitch.hasTyView,
        pageSettingsTyTabActive: afterSwitch.pageSettingsTyTabActive,
        hasInspector: afterSwitch.hasInspector,
        legacyHeaderCleaned: afterSwitch.legacyHeaderCleaned,
        quickBarSingleRowCompactOk: afterSwitch.quickBarSingleRowCompactOk,
        mobileHasFrame: mobileCheck.hasFrame,
        mobileRootFillsScreen: mobileCheck.rootFillsScreen,
        mobileCardClearsNotch: mobileCheck.cardClearsNotch,
        previewOn: previewCheck.previewOn,
        hasTyInPreview: previewCheck.hasTyInPreview,
        previewNotEditable: previewCheck.previewNotEditable,
        pageErrorsCount: pageErrors.length,
      }));
    });

    await runCase('TY-LOC-02', 'Sửa trực tiếp ngay trên canvas Trang Cảm ơn + quickbar + inline mode & đồng bộ toàn bộ Form 1, Form 2, Countdown', { edits: ['quick-preset', 'quick-theme', 'inline-heading', 'inline-time', 'canvas-cta', 'inline-mode-toggle'] }, async () => {
      await bPage.locator('[data-lp-ty-quick-preset="gift_voucher"]').click();
      await bPage.locator('[data-lp-ty-quick-theme="emerald"]').click();
      await bPage.locator('[data-lp-ty-quick-meta="1"]').click();

      // Inline click-to-edit Heading directly on canvas
      await bPage.locator('[data-lp-ty-inline-field="heading"]').click();
      const headingInput = bPage.locator('[data-lp-ty-inline-input="heading"]');
      await headingInput.fill('Cảm ơn từ Bộ đôi Form Test');
      await headingInput.blur();

      // Inline click-to-edit Time directly on canvas
      await bPage.locator('[data-lp-ty-inline-field="time"]').click();
      const timeInput = bPage.locator('[data-lp-ty-inline-input="time"]');
      await timeInput.fill('Thứ 7 20h00');
      await timeInput.press('Enter');

      // Inline CTA editor directly on canvas (click CTA button keeps editor open & focuses ctaLabel without navigating)
      const tabsBeforeCtaClick = builderCtx.pages().length;
      await bPage.locator('[data-lp-ty-canvas-cta-btn="1"]').click();
      await bPage.locator('[data-lp-ty-canvas-cta-editor="1"]').waitFor({ timeout: 5000 });
      const ctaFocusesLabel = await bPage.evaluate(
        () => document.activeElement?.getAttribute('data-lp-ty-canvas-input') === 'ctaLabel',
      );
      const canvasCtaLabel = bPage.locator('[data-lp-ty-canvas-input="ctaLabel"]');
      await canvasCtaLabel.fill('Nhận quà qua Zalo');
      const labelBox = await canvasCtaLabel.boundingBox();
      if (labelBox) {
        await bPage.mouse.dblclick(labelBox.x + 80, labelBox.y + labelBox.height / 2);
      }
      const dblClickSelectionPreserved = await bPage.evaluate(() => {
        const el = document.querySelector('[data-lp-ty-canvas-input="ctaLabel"]');
        return Boolean(el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number' && el.selectionEnd > el.selectionStart);
      });

      // Verify typing partial URL into ctaUrl never snaps/jumps cursor mid-typing while syncing normalized URL to Sidebar
      const canvasCtaUrl = bPage.locator('[data-lp-ty-canvas-input="ctaUrl"]');
      await canvasCtaUrl.click();
      await canvasCtaUrl.fill('');
      await canvasCtaUrl.pressSequentially('zalo.me/g/qa123', { delay: 12 });
      const midTypingDraftCheck = await bPage.evaluate(() => {
        const el = document.querySelector('[data-lp-ty-canvas-input="ctaUrl"]');
        const sb = document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="ctaUrl"]');
        return {
          draft: el?.value || '',
          sidebarSynced: sb?.value || '',
          caretAtEnd: Boolean(el && el.selectionStart === el.value.length && el.value.length === 15),
        };
      });
      await canvasCtaUrl.fill('0909888777');
      await canvasCtaUrl.blur();
      await bPage.waitForTimeout(300);

      // Test inline mode live notice preview + 1-click re-enable button
      await bPage.locator('[data-lp-ty-mode="inline"]').click();
      await bPage.locator('[data-lp-ty-inline-mode-preview="1"]').waitFor({ timeout: 5000 });
      const inlinePreviewVisible = await bPage.locator('[data-lp-ty-inline-mode-preview="1"]').isVisible();
      await bPage.locator('[data-lp-ty-enable-page-btn="1"]').click();
      await bPage.locator('[data-lp-thank-you-card="1"]').waitFor({ timeout: 5000 });

      await bPage.screenshot({ path: path.join(out, 'builder-thank-you-edited.png'), fullPage: false });
      const canvasLive = await bPage.evaluate(() => ({
        tabsCountDelta: 0,
        headingText: document.querySelector('[data-lp-thank-you-canvas="1"] [data-lp-thank-you-heading="1"]')?.textContent?.trim(),
        ctaText: document.querySelector('[data-lp-thank-you-canvas="1"] [data-lp-thank-you-cta="1"]')?.textContent?.trim(),
        inspectorHeading: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="heading"]')?.value,
        inspectorCtaUrl: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="ctaUrl"]')?.value,
      }));
      const tabsAfterCtaClick = builderCtx.pages().length;

      await bPage.locator('[data-lp-surface-tab="main"]').click();
      await bPage.locator('[data-lp-block-slot="form-1"]').waitFor({ timeout: 8000 });

      await bPage.locator('[data-lp-block-slot="form-1"]').scrollIntoViewIfNeeded();
      await bPage.locator('[data-lp-block-slot="form-1"]').click({ position: { x: 20, y: 12 } });
      await bPage.locator('[data-lp-thank-you-inspector="1"]').waitFor({ timeout: 8000 });
      const form1Inspector = await bPage.evaluate(() => ({
        heading: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="heading"]')?.value,
        ctaLabel: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="ctaLabel"]')?.value,
        scopeNote: document.querySelector('[data-lp-ty-scope-note="1"]')?.textContent?.trim(),
      }));

      await bPage.locator('[data-lp-block-slot="form-2"]').scrollIntoViewIfNeeded();
      await bPage.locator('[data-lp-block-slot="form-2"]').click({ position: { x: 20, y: 12 } });
      await bPage.waitForTimeout(200);
      const form2Inspector = await bPage.evaluate(() => ({
        heading: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="heading"]')?.value,
        ctaLabel: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="ctaLabel"]')?.value,
        hasOpenCanvasBtn: Boolean(document.querySelector('[data-lp-ty-open-canvas="1"]')),
      }));

      await bPage.locator('[data-lp-block-slot="cd-1"]').scrollIntoViewIfNeeded();
      await bPage.locator('[data-lp-block-slot="cd-1"]').click({ position: { x: 20, y: 12 } });
      await bPage.waitForTimeout(200);
      const cd1Inspector = await bPage.evaluate(() => ({
        heading: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="heading"]')?.value,
        ctaLabel: document.querySelector('[data-lp-thank-you-inspector="1"] [data-lp-ty-input="ctaLabel"]')?.value,
      }));

      await bPage.locator('[data-lp-ty-open-canvas="1"]').click();
      await bPage.locator('[data-lp-thank-you-canvas="1"]').waitFor({ timeout: 8000 });
      await bPage.waitForTimeout(2200);

      const latestSaved = savedPayloads[savedPayloads.length - 1];
      const savedBlocksWithOverride = (latestSaved?.draftSpec?.blocks || []).filter(
        (b) => 'afterSubmit' in b && b.afterSubmit !== undefined,
      ).length;

      await step('Sửa trực tiếp trên canvas đồng bộ 2 chiều với Inspector & toàn bộ Form (Form 1, Form 2, Countdown)', { autosaveCount: savedPayloads.length }, {
        canvasHeading: 'Cảm ơn từ Bộ đôi Form Test',
        canvasCta: 'Nhận quà qua Zalo',
        inspectorHeading: 'Cảm ơn từ Bộ đôi Form Test',
        inspectorCtaUrl: 'https://zalo.me/0909888777',
        noTabOpenedByCanvasCta: true,
        ctaFocusesLabel: true,
        dblClickSelectionPreserved: true,
        midTypingDraftExact: 'zalo.me/g/qa123',
        midTypingSidebarSynced: 'https://zalo.me/g/qa123',
        midTypingCaretAtEnd: true,
        inlinePreviewShown: true,
        form1Heading: 'Cảm ơn từ Bộ đôi Form Test',
        form2Heading: 'Cảm ơn từ Bộ đôi Form Test',
        cd1Heading: 'Cảm ơn từ Bộ đôi Form Test',
        form1Cta: 'Nhận quà qua Zalo',
        form2Cta: 'Nhận quà qua Zalo',
        cd1Cta: 'Nhận quà qua Zalo',
        hasScopeNote: true,
        hasOpenCanvasBtn: true,
        savedHeading: 'Cảm ơn từ Bộ đôi Form Test',
        savedTime: 'Thứ 7 20h00',
        savedCtaUrl: 'https://zalo.me/0909888777',
        savedBlocksWithOverride: 0,
      }, () => ({
        canvasHeading: canvasLive.headingText,
        canvasCta: canvasLive.ctaText,
        inspectorHeading: canvasLive.inspectorHeading,
        inspectorCtaUrl: canvasLive.inspectorCtaUrl,
        noTabOpenedByCanvasCta: tabsBeforeCtaClick === tabsAfterCtaClick,
        ctaFocusesLabel,
        dblClickSelectionPreserved,
        midTypingDraftExact: midTypingDraftCheck.draft,
        midTypingSidebarSynced: midTypingDraftCheck.sidebarSynced,
        midTypingCaretAtEnd: midTypingDraftCheck.caretAtEnd,
        inlinePreviewShown: inlinePreviewVisible,
        form1Heading: form1Inspector.heading,
        form2Heading: form2Inspector.heading,
        cd1Heading: cd1Inspector.heading,
        form1Cta: form1Inspector.ctaLabel,
        form2Cta: form2Inspector.ctaLabel,
        cd1Cta: cd1Inspector.ctaLabel,
        hasScopeNote: Boolean(form1Inspector.scopeNote && form1Inspector.scopeNote.includes('tất cả Form')),
        hasOpenCanvasBtn: form2Inspector.hasOpenCanvasBtn,
        savedHeading: latestSaved?.draftSpec?.thankYouPage?.thankYou?.heading || null,
        savedTime: latestSaved?.draftSpec?.thankYouPage?.thankYou?.time || null,
        savedCtaUrl: latestSaved?.draftSpec?.thankYouPage?.thankYou?.ctaUrl || null,
        savedBlocksWithOverride,
      }));
    });

    await runCase('TY-LOC-03', 'Public /p/spa-wellness-booking-first-2 & /p/spa-wellness-offer-conversion nộp form về /cam-on + F5 + /login & API health 200', { slugs: ['spa-wellness-booking-first-2', 'spa-wellness-offer-conversion'] }, async () => {
      const pubCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'vi-VN' });
      contexts.add(pubCtx);
      await pubCtx.route('**/api/v1/landing-pages/public/**/events*', (r) => r.fulfill({ status: 201, json: { ok: true } }));
      await pubCtx.route('**/api/v1/landing-pages/public/**/lead*', (r) =>
        r.fulfill({ status: 201, json: { ok: true, leadId: 'qa_live_lead', updated: false, landingPageId: 'qa_live_lp', submissionId: 'sub_live_qa' } }),
      );

      const camOnPageErrors = [];
      const p = await pubCtx.newPage();
      p.on('pageerror', (e) => {
        if (p.url().includes('/cam-on') || p.url().includes('/login')) camOnPageErrors.push(e.message);
      });

      // 1) spa-wellness-booking-first-2 -> submit -> /cam-on + F5 reload
      await p.goto(`${ORIGIN}/p/spa-wellness-booking-first-2`, { waitUntil: 'networkidle' });
      await p.locator('[data-lp-form-card]').last().locator('input[name="name"]').fill('Regression Test');
      await p.locator('[data-lp-form-card]').last().locator('input[name="phone"]').fill('0909888777');
      await p.locator('[data-lp-form-card]').last().locator('button[type="submit"]').click();
      await p.waitForURL(/\/p\/spa-wellness-booking-first-2\/cam-on/, { timeout: 10000 });
      await p.locator('[data-lp-thank-you-heading="1"]').waitFor({ timeout: 8000 });
      await p.reload({ waitUntil: 'networkidle' });
      await p.locator('[data-lp-thank-you-heading="1"]').waitFor({ timeout: 8000 });
      const bookingReloaded = await p.locator('[data-lp-thank-you-heading="1"]').isVisible();

      // 2) spa-wellness-offer-conversion -> submit -> /cam-on
      await p.goto(`${ORIGIN}/p/spa-wellness-offer-conversion`, { waitUntil: 'networkidle' });
      const offerForm = p.locator('[data-lp-form-card]').first();
      await offerForm.waitFor({ timeout: 8000 });
      if (await offerForm.locator('input[name="name"]').count()) {
        await offerForm.locator('input[name="name"]').fill('Offer Test');
      }
      await offerForm.locator('input[name="phone"]').fill('0909777666');
      await offerForm.locator('button[type="submit"]').click();
      await p.waitForURL(/\/p\/spa-wellness-offer-conversion\/cam-on/, { timeout: 10000 });
      await p.locator('[data-lp-thank-you-heading="1"]').waitFor({ timeout: 8000 });
      const offerCamOnVisible = await p.locator('[data-lp-thank-you-heading="1"]').isVisible();

      await p.goto(`${ORIGIN}/login`, { waitUntil: 'networkidle' });
      const [rLogin, rHealth, rReady] = await Promise.all([
        fetch(`${ORIGIN}/login`).then((x) => x.status),
        fetch(`${ORIGIN}/api/v1/health`).then((x) => x.status),
        fetch(`${ORIGIN}/api/v1/ready`).then((x) => x.status),
      ]);

      await step('Cả 2 Landing Page public điều hướng & F5 /cam-on mượt mà + /login & API health 200', { checkedPages: 2 }, {
        bookingReloaded: true,
        offerCamOnVisible: true,
        statuses: [200, 200, 200],
        camOnAndLoginPageErrorsCount: 0,
      }, () => ({
        bookingReloaded,
        offerCamOnVisible,
        statuses: [rLogin, rHealth, rReady],
        camOnAndLoginPageErrorsCount: camOnPageErrors.length,
      }));
    });

    await runCase('TY-LOC-04', 'Xác minh số dòng PostgreSQL giữ nguyên tuyệt đối (0 ghi/xóa/restore DB)', { beforeDb }, async () => {
      const nowDb = readDbCounts();
      await step('PostgreSQL table counts y hệt baseline trước test', { beforeDb }, { unchanged: true, counts: beforeDb }, () => ({
        unchanged: nowDb === beforeDb,
        counts: nowDb,
      }));
    });
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const errors = [];
    try {
      for (const c of contexts) await c.close().catch(() => {});
      await browser?.close().catch(() => {});
    } catch (e) {
      errors.push(e.message);
    }
    const cleanActual = {
      browserClosed: !browser || !browser.isConnected(),
      sourceUnchanged: eq(B.source(), beforeSource),
      runtimeUnchanged: eq(B.runtime(), beforeRuntime),
      websiteDBWrites: false,
      errors,
    };
    const cleanExpected = {
      browserClosed: true,
      sourceUnchanged: true,
      runtimeUnchanged: true,
      websiteDBWrites: false,
      errors: [],
    };
    const clean = eq(cleanActual, cleanExpected);
    emit({ type: 'cleanup', status: clean ? 'PASS' : 'FAILED', expected: cleanExpected, actual: cleanActual });
    process.exitCode = failed || !clean ? 1 : 0;
  }
})();
