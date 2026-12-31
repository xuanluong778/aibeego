const assert = require('node:assert/strict');

function makeSidebarContactSpec() {
  return {
    version: 1,
    theme: 'MODERN',
    themeTokens: {
      primary: '#0A3D30',
      secondary: '#0F172A',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      text: '#0F172A',
      muted: '#64748B',
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      radius: '8px',
    },
    seo: {
      title: 'Bảo Spa - Phun môi 3D QA',
      metaDescription: 'QA fixture Sidebar & Contact Widget',
      canonical: null,
      ogImage: null,
      robotsIndex: true,
    },
    blocks: [
      {
        id: 'sec_hero_sc',
        type: 'Hero',
        enabled: true,
        spacing: 'normal',
        background: '#0A3D30',
        variant: 'split',
        layerName: 'Section · Hero',
        headline: 'Phun môi 3D tự nhiên',
        subheadline: 'Liệu trình cá nhân hóa tại Bảo Spa',
        ctaLabel: 'Gửi yêu cầu tư vấn',
        ctaHref: '#lead-form',
        items: [],
      },
      {
        id: 'sec_benefits_sc',
        type: 'Benefits',
        enabled: true,
        spacing: 'normal',
        background: '#FFFFFF',
        variant: 'cards',
        layerName: 'Section · Lợi ích',
        headline: 'Cam kết liệu trình rõ ràng',
        subheadline: 'Chuyên viên đồng hành 1:1',
        items: ['Không sưng đau', 'Bảo hành màu chuẩn'],
      },
      {
        id: 'sec_lead_sc',
        type: 'LeadForm',
        enabled: true,
        spacing: 'normal',
        background: '#F8FAFC',
        variant: 'card',
        layerName: 'Section · Form đăng ký',
        headline: 'Đăng ký tư vấn ngay',
        subheadline: 'Nhận tư vấn 1:1 trong 15 phút',
        submitLabel: 'Gửi yêu cầu',
        fields: [
          { name: 'name', label: 'Họ và tên', type: 'text', required: true },
          { name: 'phone', label: 'Số điện thoại', type: 'tel', required: true },
        ],
      },
    ],
    meta: { clientRevision: 1 },
  };
}

async function openBuilderCreamWithSpec(openHarness, spec, viewport = { width: 1680, height: 1000 }) {
  const ctx = await openHarness(viewport);
  ctx.setCreamParitySpec(spec);
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-canvas-root]').waitFor({ timeout: 10000 });
  await ctx.page.waitForTimeout(450);
  return ctx;
}

async function selectHeroHeadline(page) {
  await page.locator('[data-lp-section-chrome="1"]').first().click();
  await page.waitForTimeout(150);
  const headline = page.locator('[data-lp-section-chrome="1"] h1, [data-lp-editable-field="headline"]').first();
  if ((await headline.count()) > 0) {
    await headline.click({ force: true });
    await page.waitForTimeout(150);
  }
}

async function measureContrast(locator) {
  return locator.evaluate((el) => {
    function parseColor(str) {
      const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
      if (!m) return null;
      return {
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        a: m[4] === undefined ? 1 : Number(m[4]),
      };
    }
    function luminance({ r, g, b }) {
      const toLin = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    }
    const fg = parseColor(getComputedStyle(el).color);
    let bg = null;
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const c = parseColor(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0.05) {
        bg = c;
        break;
      }
      cur = cur.parentElement;
    }
    if (!bg) bg = { r: 255, g: 255, b: 255, a: 1 };
    const l1 = luminance(fg || { r: 15, g: 23, b: 42 });
    const l2 = luminance(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    return Number(ratio.toFixed(2));
  });
}

function makeRichPublicContactConfig(presetId) {
  const channels = [
    {
      id: 'ch_phone_qa',
      type: 'phone',
      enabled: true,
      label: 'Gọi Hotline',
      shortLabel: 'Gọi ngay',
      rawValue: '0909 123 456',
      href: 'tel:0909123456',
      displayValue: '0909 123 456',
      color: '#dc2626',
    },
    {
      id: 'ch_zalo_qa',
      type: 'zalo',
      enabled: true,
      label: 'Chat Zalo',
      shortLabel: 'Zalo',
      rawValue: '0909123456',
      href: 'https://zalo.me/0909123456',
      displayValue: 'Zalo 0909123456',
      color: '#0068FF',
    },
    {
      id: 'ch_msg_qa',
      type: 'messenger',
      enabled: true,
      label: 'Nhắn Messenger',
      shortLabel: 'Messenger',
      rawValue: 'https://m.me/baospa.vn',
      href: 'https://m.me/baospa.vn',
      displayValue: 'm.me/baospa.vn',
      color: '#7c3aed',
    },
  ];
  return {
    enabled: true,
    presetId,
    position: 'stack-above-chatbot',
    showOnDesktop: true,
    showOnMobile: true,
    primaryColor: '#059669',
    labelText: 'Tư vấn trực tiếp Bảo Spa',
    pulseEffect: false,
    channels,
  };
}

module.exports = async function runSidebarContactCases({ runCase, step, openHarness }) {
  await runCase(
    'LP-SC-UI-01',
    'Rail 6 nút có nhãn tiếng Việt, tách Trang (5 sub-tab) / Kỹ thuật, Tracking blur-save & 0 tràn ngang tại 1680px/1280px',
    { viewports: ['1680x1000', '1280x1000'], tabs: 6 },
    async () => {
      const { page, requests, errors } = await openBuilderCreamWithSpec(
        openHarness,
        makeSidebarContactSpec(),
        { width: 1680, height: 1000 },
      );

      await step(
        'Kiểm tra 6 nút Rail có nhãn ngắn tiếng Việt & bề rộng >= 64px',
        { expectedIds: ['add-components', 'content', 'design', 'page-theme', 'page-settings', 'advanced'] },
        {
          count: 6,
          ids: ['add-components', 'content', 'design', 'page-theme', 'page-settings', 'advanced'],
          labels: ['Thêm', 'Nội dung', 'Kiểu dáng', 'Giao diện', 'Trang', 'Kỹ thuật'],
          minWidthOk: true,
        },
        async () => {
          return page.evaluate(() => {
            const rail = document.querySelector('[data-lp-inspector-rail="1"]');
            const btns = [...document.querySelectorAll('[data-lp-inspector-rail-btn]')];
            return {
              count: btns.length,
              ids: btns.map((b) => b.getAttribute('data-lp-inspector-rail-btn')),
              labels: btns.map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim()),
              minWidthOk: (rail ? rail.getBoundingClientRect().width : 0) >= 64,
            };
          });
        },
      );

      await step(
        'Mở tab Trang -> tiêu đề CÀI ĐẶT TOÀN TRANG & đủ 5 sub-tab',
        { clickRail: 'page-settings' },
        {
          title: 'CÀI ĐẶT TOÀN TRANG',
          hasContainer: true,
          subtabs: ['contact', 'chatbot', 'seo', 'tracking', 'versions'],
        },
        async () => {
          await page.locator('[data-lp-inspector-rail-btn="page-settings"]').click();
          await page.locator('[data-lp-page-settings="1"]').waitFor({ timeout: 5000 });
          return page.evaluate(() => ({
            title: (document.querySelector('[data-lp-inspector-title]')?.textContent || '').trim(),
            hasContainer: !!document.querySelector('[data-lp-page-settings="1"]'),
            subtabs: [...document.querySelectorAll('[data-lp-page-subtab]')].map((b) =>
              b.getAttribute('data-lp-page-subtab'),
            ),
          }));
        },
      );

      await step(
        'Chọn phần tử -> mở tab Kỹ thuật chỉ còn 4 nhóm kỹ thuật + nút sang Cài đặt trang',
        { clickRail: 'advanced' },
        {
          hasVisibility: true,
          hasResponsive: true,
          hasPosition: true,
          hasCustomCss: true,
          hasShortcutToPageSettings: true,
          leakedPageGroupsCount: 0,
        },
        async () => {
          await selectHeroHeadline(page);
          await page.locator('[data-lp-inspector-rail-btn="advanced"]').click();
          await page.locator('[data-lp-inspector-advanced]').waitFor({ timeout: 5000 });
          return page.evaluate(() => {
            const root = document.querySelector('[data-lp-inspector-advanced]');
            const leaked = [
              'advanced-seo',
              'advanced-chatbot',
              'advanced-tracking',
              'advanced-versions',
            ].filter((k) => root?.querySelector(`[data-lp-inspector-accordion="${k}"]`));
            return {
              hasVisibility: !!root?.querySelector('[data-lp-inspector-accordion="advanced-visibility"]'),
              hasResponsive: !!root?.querySelector('[data-lp-inspector-accordion="advanced-responsive"]'),
              hasPosition: !!root?.querySelector('[data-lp-inspector-accordion="advanced-position"]'),
              hasCustomCss: !!root?.querySelector('[data-lp-inspector-accordion="advanced-custom-css"]'),
              hasShortcutToPageSettings: !!root?.querySelector('[data-lp-advanced-goto-page-settings="1"]'),
              leakedPageGroupsCount: leaked.length,
            };
          });
        },
      );

      await step(
        'Nút chuyển từ Kỹ thuật -> Trang mở CÀI ĐẶT TOÀN TRANG & Tracking tự lưu khi blur',
        { ga4Id: 'G-QA123456' },
        {
          openedPageSettings: true,
          savedIndicatorVisible: true,
          patchedGa4: 'G-QA123456',
          errors: [],
        },
        async () => {
          await page.locator('[data-lp-advanced-goto-page-settings="1"]').click();
          await page.locator('[data-lp-page-settings="1"]').waitFor({ timeout: 5000 });
          await page.locator('[data-lp-page-subtab="tracking"]').click();
          const gaInput = page.locator('[data-lp-page-settings="1"] input').first();
          await gaInput.fill('G-QA123456');
          await gaInput.blur();
          await page.waitForTimeout(300);
          const text = await page.locator('[data-lp-page-settings="1"]').innerText();
          const patchReq = [...requests]
            .reverse()
            .find((r) => r.method === 'PATCH' && r.path === '/landing-pages/qa-page-cream-parity');
          return {
            openedPageSettings: await page.locator('[data-lp-page-settings="1"]').isVisible(),
            savedIndicatorVisible: text.includes('Đã lưu GA4'),
            patchedGa4: patchReq?.body?.trackingConfig?.ga4MeasurementId || null,
            errors: [...errors],
          };
        },
      );

      for (const vp of [
        { width: 1680, height: 1000 },
        { width: 1280, height: 1000 },
      ]) {
        await page.setViewportSize(vp);
        await page.waitForTimeout(200);
        await step(
          `Không tràn ngang trên cả 6 tab ở viewport ${vp.width}x${vp.height}`,
          vp,
          { allClear: true, overflowTabs: [] },
          async () => {
            const overflowTabs = [];
            for (const railId of [
              'add-components',
              'content',
              'design',
              'page-theme',
              'page-settings',
              'advanced',
            ]) {
              await page.locator(`[data-lp-inspector-rail-btn="${railId}"]`).click();
              await page.waitForTimeout(120);
              const metrics = await page.evaluate(() => {
                const sc = document.querySelector('[data-lp-inspector-scroll]');
                const docOverflow = Math.max(
                  0,
                  document.documentElement.scrollWidth - document.documentElement.clientWidth,
                );
                const panelOverflow = sc
                  ? Math.max(0, sc.scrollWidth - sc.clientWidth)
                  : 0;
                return { docOverflow, panelOverflow };
              });
              if (metrics.docOverflow > 1 || metrics.panelOverflow > 1) {
                overflowTabs.push({ railId, ...metrics });
              }
            }
            return { allClear: overflowTabs.length === 0, overflowTabs };
          },
        );
      }
    },
  );

  await runCase(
    'LP-SC-UI-02',
    'Click Canvas giữ nguyên tab Trang/Giao diện (không giật tab), Nội dung bỏ lặp Typography + shortcut Kiểu dáng & Contrast/Padding chuẩn',
    { viewport: '1440x900' },
    async () => {
      const { page, errors } = await openBuilderCreamWithSpec(
        openHarness,
        makeSidebarContactSpec(),
        { width: 1440, height: 900 },
      );

      await step(
        'Đang mở tab Trang hoặc Giao diện, click phần tử trên Canvas KHÔNG bị nhảy tab',
        { clickCanvasWhileOn: ['page-settings', 'page-theme'] },
        {
          stayedOnPageSettings: true,
          stayedOnPageTheme: true,
          titlePageTheme: 'Thiết kế tổng thể',
        },
        async () => {
          await page.locator('[data-lp-inspector-rail-btn="page-settings"]').click();
          await page.locator('[data-lp-page-settings="1"]').waitFor();
          await selectHeroHeadline(page);
          await page.waitForTimeout(200);
          const stayedOnPageSettings = await page.locator('[data-lp-page-settings="1"]').isVisible();

          await page.locator('[data-lp-inspector-rail-btn="page-theme"]').click();
          await page.waitForTimeout(150);
          await selectHeroHeadline(page);
          await page.waitForTimeout(200);
          const titlePageTheme = await page.locator('[data-lp-inspector-title]').innerText();
          const activeRail = await page.evaluate(() =>
            document
              .querySelector('[data-lp-inspector-rail-btn][aria-current], [data-lp-inspector-rail-btn][data-active="1"]')
              ?.getAttribute('data-lp-inspector-rail-btn') || null,
          );
          const hasThemePanel = (await page.locator('[data-lp-inspector-theme]').count()) > 0;
          return {
            stayedOnPageSettings,
            stayedOnPageTheme: Boolean(activeRail === 'page-theme' || hasThemePanel || titlePageTheme.trim() === 'Thiết kế tổng thể'),
            titlePageTheme: titlePageTheme.trim(),
          };
        },
      );

      await step(
        'Tab Nội dung giữ box nhanh, bỏ lặp Hiệu ứng Motion & có nút Sang tab Kiểu dáng -> hoạt động',
        { rail: 'content' },
        {
          hasQuickPanel: true,
          hasDesignShortcut: true,
          duplicatedMotionCount: 0,
          navigatedToDesign: true,
        },
        async () => {
          await page.locator('[data-lp-inspector-rail-btn="content"]').click();
          await page.locator('[data-lp-text-box-dock="inspector"]').waitFor({ timeout: 5000 });
          const info = await page.evaluate(() => {
            const sc = document.querySelector('[data-lp-inspector-scroll]');
            const txt = sc ? sc.textContent || '' : '';
            const motionHits = (txt.match(/Hiệu ứng xuất hiện|Animation/gi) || []).length;
            return {
              hasQuickPanel: !!document.querySelector('[data-lp-text-box-dock="inspector"]'),
              hasDesignShortcut: !!document.querySelector('[data-lp-goto-design-shortcut="1"]'),
              duplicatedMotionCount: motionHits,
            };
          });
          await page.locator('[data-lp-goto-design-shortcut="1"]').click();
          await page.waitForTimeout(150);
          const tabAfter = await page.evaluate(
            () => document.querySelector('[data-lp-inspector-fixed="1"]')?.getAttribute('data-lp-inspector-tab'),
          );
          return { ...info, navigatedToDesign: tabAfter === 'design' };
        },
      );

      await step(
        'Kiểm tra tương phản nút Hiển thị >= 4.5:1 & các ô nhập Padding không bị cắt mép',
        { minContrast: 4.5 },
        { contrastOk: true, inputsInsideScrollOk: true, paddingInputsCount: 4, errors: [] },
        async () => {
          await page.locator('[data-lp-inspector-rail-btn="content"]').click();
          await page.locator('[data-lp-text-box-dock="inspector"]').waitFor({ timeout: 5000 });
          const visBtn = page.locator('[data-lp-text-box-visibility-mode="all"]').first();
          await visBtn.scrollIntoViewIfNeeded();
          const contrast = await measureContrast(visBtn);
          if ((await page.locator('[data-lp-text-box-padding="1"]').count()) === 0) {
            await page.locator('[data-lp-text-box-toggle="padding"]').click();
            await page.locator('[data-lp-text-box-padding="1"]').waitFor({ timeout: 3000 });
          }
          const boxCheck = await page.evaluate(() => {
            const sc = document.querySelector('[data-lp-inspector-scroll]');
            if (!sc) return { ok: false, count: 0 };
            const sr = sc.getBoundingClientRect();
            const inputs = [
              ...sc.querySelectorAll('[data-lp-text-box-padding="1"] input'),
            ].filter((inp) => inp.getAttribute('type') !== 'checkbox');
            return {
              count: inputs.length,
              ok:
                inputs.length >= 4 &&
                inputs.every((inp) => {
                  const r = inp.getBoundingClientRect();
                  return r.width >= 20 && r.left >= sr.left - 1 && r.right <= sr.right + 1;
                }),
            };
          });
          return {
            contrastOk: contrast >= 4.5,
            inputsInsideScrollOk: boxCheck.ok,
            paddingInputsCount: boxCheck.count,
            errors: [...errors],
          };
        },
      );
    },
  );

  await runCase(
    'LP-SC-UI-03',
    'Widget Liên hệ Nổi: Autofill 1 chạm từ Hồ sơ Doanh nghiệp, 5 mẫu giao diện, Live Preview & Autosave spec.contactWidget',
    { autofill: true, presetsCount: 5 },
    async () => {
      const { page, requests, errors } = await openBuilderCreamWithSpec(
        openHarness,
        makeSidebarContactSpec(),
        { width: 1440, height: 900 },
      );

      await page.route('**/landing-pages/business-profile*', async (route) => {
        await route.fulfill({
          json: {
            brandName: 'Thẩm Mỹ Viện Bảo Spa',
            hotline: '0909 123 456',
            facebookUrl: 'https://m.me/baospa.vn',
            address: '123 Lê Lợi, Q.1, TP.HCM',
            brandColor: '#059669',
            socialLinks: { zalo: '0909123456' },
            description: 'Chăm sóc da chuẩn y khoa',
            targetCustomer: 'Khách hàng 22-45 tuổi',
          },
        });
      });

      await page.locator('[data-lp-inspector-rail-btn="page-settings"]').click();
      await page.locator('[data-lp-page-subtab="contact"]').click();
      await page.locator('[data-lp-inspector-contact="1"]').waitFor({ timeout: 5000 });

      await step(
        'Bấm Lấy từ Hồ sơ Doanh nghiệp 1 chạm -> bật widget & chuẩn hóa link Zalo',
        { hotline: '0909 123 456', zalo: '0909123456' },
        {
          enabledChecked: true,
          defaultPosition: 'stack-above-chatbot',
          hasNormalizedZaloPreview: true,
          statusShown: true,
        },
        async () => {
          await page.locator('[data-lp-contact-autofill="1"]').click();
          await page.waitForTimeout(300);
          return page.evaluate(() => {
            const root = document.querySelector('[data-lp-inspector-contact="1"]');
            const toggle = root?.querySelector('[data-lp-contact-toggle="1"]');
            const pos = root?.querySelector('[data-lp-contact-position="1"]');
            const text = root?.textContent || '';
            return {
              enabledChecked: Boolean(toggle?.checked),
              defaultPosition: pos?.value || null,
              hasNormalizedZaloPreview: text.includes('https://zalo.me/0909123456'),
              statusShown: text.includes('Đã nạp Hotline'),
            };
          });
        },
      );

      const expectedPresets = [
        'floating-dock-circles',
        'soft-pill-bar',
        'expandable-fab',
        'bottom-sticky-bar',
        'mini-concierge-card',
      ];
      await step(
        'Chuyển đổi qua lại cả 5 mẫu giao diện & cập nhật khung Live Preview',
        { presets: expectedPresets },
        { activatedPresets: expectedPresets, livePreviewHasContact: true },
        async () => {
          const activatedPresets = [];
          for (const preset of expectedPresets) {
            const btn = page.locator(`button[data-lp-contact-preset="${preset}"]`);
            await btn.click();
            await page.waitForTimeout(80);
            if ((await btn.getAttribute('aria-pressed')) === 'true') {
              activatedPresets.push(preset);
            }
          }
          const livePreviewHasContact = await page.evaluate(
            () =>
              !!document.querySelector(
                '[data-lp-contact-preview="1"] [data-lp-contact-widget="1"][data-lp-contact-preset="mini-concierge-card"]',
              ),
          );
          return { activatedPresets, livePreviewHasContact };
        },
      );

      await step(
        'Autosave lưu draftSpec.contactWidget xuống API fixture với preset mini-concierge-card & position stack-above-chatbot',
        { triggerAutosaveWaitMs: 2600 },
        {
          autosaveCalled: true,
          savedEnabled: true,
          savedPreset: 'mini-concierge-card',
          savedPosition: 'stack-above-chatbot',
          savedChannelsCount: 3,
          savedMapValue: '123 Lê Lợi, Q.1, TP.HCM',
          errors: [],
        },
        async () => {
          // Wait for builder 1.2s autosave debounce
          await page.waitForTimeout(2600);
          const autoReq = [...requests]
            .reverse()
            .find((r) => r.method === 'POST' && r.path === '/landing-pages/qa-page-cream-parity/autosave');
          const cw = autoReq?.body?.draftSpec?.contactWidget;
          const mapCh = Array.isArray(cw?.channels) ? cw.channels.find((c) => c.type === 'map') : null;
          return {
            autosaveCalled: Boolean(autoReq),
            savedEnabled: Boolean(cw?.enabled),
            savedPreset: cw?.presetId || null,
            savedPosition: cw?.position || null,
            savedChannelsCount: Array.isArray(cw?.channels) ? cw.channels.filter((c) => c.enabled).length : 0,
            savedMapValue: mapCh?.value || null,
            errors: [...errors],
          };
        },
      );
    },
  );

  await runCase(
    'LP-SC-UI-04',
    'Responsive Desktop/Tablet/Mobile: Desktop tách Contact khỏi Chatbot + Hover pill gọn, Mobile mọi mẫu nằm ngang dưới Chatbot & tắt hover',
    { desktop: '1440x900', tablet: '768x1024', mobile: '390x844', channelsCount: 5 },
    async () => {
      function makeFiveChannelContact(presetId) {
        const base = makeRichPublicContactConfig(presetId);
        return {
          ...base,
          channels: [
            ...base.channels.map((ch) =>
              ch.type === 'messenger'
                ? {
                    ...ch,
                    href: 'https://www.facebook.com/xuanluongmaz',
                    displayValue: 'https://www.facebook.com/xuanluongmaz',
                  }
                : ch,
            ),
            {
              id: 'ch_email_qa',
              type: 'email',
              enabled: true,
              label: 'Gửi Email',
              shortLabel: 'Email',
              rawValue: 'cskh@baospa.vn',
              href: 'mailto:cskh@baospa.vn',
              displayValue: 'cskh@baospa.vn',
              color: '#0284c7',
            },
            {
              id: 'ch_map_qa',
              type: 'map',
              enabled: true,
              label: 'Chỉ đường',
              shortLabel: 'Bản đồ',
              rawValue: '123 Lê Lợi, Q.1, TP.HCM',
              href: 'https://www.google.com/maps/search/?api=1&query=123+Le+Loi',
              displayValue: '123 Lê Lợi, Q.1, TP.HCM',
              color: '#0d9488',
            },
          ],
        };
      }

      async function openPublicWithContact(viewport, presetId, useFiveChannels = false) {
        const ctx = await openHarness(viewport);
        const { page, errors } = ctx;
        const spec = makeSidebarContactSpec();
        const cc = useFiveChannels
          ? makeFiveChannelContact(presetId)
          : makeRichPublicContactConfig(presetId);
        await page.evaluate(
          ({ s, c }) => {
            window.__lpPublicPayload = {
              id: 'qa-page-1',
              slug: 'qa-landing-page',
              name: 'QA Landing Page',
              spec: s,
              seo: s.seo,
              contactConfig: c,
              chatbotConfig: {
                enabled: true,
                displayName: 'Trợ lý AI Spa',
                greeting: 'Xin chào! Tôi có thể tư vấn gì ạ?',
                primaryColor: '#059669',
                accentColor: '#047857',
                position: 'bottom-right',
                enableHandoff: true,
                pageId: 'qa-page-1',
                slug: 'qa-landing-page',
              },
            };
          },
          { s: spec, c: cc },
        );
        await page.getByRole('button', { name: 'View Builder', exact: true }).click();
        await page.waitForTimeout(100);
        await page.getByRole('button', { name: 'View Public', exact: true }).click();
        await page.locator('[data-lp-contact-widget="1"]').waitFor({ timeout: 8000 });
        await page.locator('[aria-label="Mở chatbot"]').waitFor({ timeout: 8000 });
        await page.waitForTimeout(250);
        return { page, errors };
      }

      async function inspectPublicPreset(viewport, presetId, useFiveChannels = false) {
        const { page, errors } = await openPublicWithContact(viewport, presetId, useFiveChannels);
        const closedMetrics = await page.evaluate(() => {
          const contact = document.querySelector('[data-lp-contact-widget="1"]');
          const botBtn = document.querySelector('[aria-label="Mở chatbot"]');
          const cr = contact.getBoundingClientRect();
          const br = botBtn.getBoundingClientRect();
          const docOverflow = Math.max(
            0,
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          return {
            contactAboveChatbot: cr.bottom <= br.top + 2,
            contactGapPx: Math.round(br.top - cr.bottom),
            docOverflow,
            withinViewport:
              cr.top >= 0 &&
              cr.left >= 0 &&
              cr.right <= window.innerWidth + 1 &&
              cr.bottom <= window.innerHeight + 1,
          };
        });

        await page.locator('[aria-label="Mở chatbot"]').click();
        await page.locator('[data-lp-chat-popup="1"]').waitFor({ timeout: 5000 });
        await page.waitForTimeout(200);

        const openMetrics = await page.evaluate(() => {
          const contact = document.querySelector('[data-lp-contact-widget="1"]');
          const popup = document.querySelector('[data-lp-chat-popup="1"]');
          const cr = contact.getBoundingClientRect();
          const pr = popup.getBoundingClientRect();
          const overlapW = Math.max(0, Math.min(cr.right, pr.right) - Math.max(cr.left, pr.left));
          const overlapH = Math.max(0, Math.min(cr.bottom, pr.bottom) - Math.max(cr.top, pr.top));
          const overlapArea = Math.round(overlapW * overlapH);
          const centerEl = document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2);
          const contactNotCoveredByPopup = !popup.contains(centerEl);
          const docOverflow = Math.max(
            0,
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          return {
            overlapArea,
            contactNotCoveredByPopup,
            docOverflow,
            contactVisibleInsideVp:
              cr.top >= 0 &&
              cr.left >= 0 &&
              cr.right <= window.innerWidth + 1 &&
              cr.bottom <= window.innerHeight + 1,
          };
        });

        return { closedMetrics, openMetrics, errors: [...errors], page };
      }

      await step(
        'Desktop 1440px (floating-dock-circles 5 kênh): Tách Contact lên cao hơn Chatbot (>=24px), hover pill gọn không chứa URL & Popup Chat không che',
        { viewport: '1440x900', preset: 'floating-dock-circles', hoverTarget: 'messenger' },
        {
          contactAboveChatbot: true,
          contactGapOk: true,
          hoverTooltipText: 'Nhắn Messenger',
          hoverTooltipNoRawUrl: true,
          hoverTooltipVisible: true,
          nativeTitleAbsent: true,
          overlapArea: 0,
          contactNotCoveredByPopup: true,
          contactVisibleInsideVp: true,
          phoneHref: 'tel:0909123456',
          errors: [],
        },
        async () => {
          const res = await inspectPublicPreset(
            { width: 1440, height: 900 },
            'floating-dock-circles',
            true,
          );
          const msgLink = res.page.locator('[data-lp-contact-channel="messenger"]').first();
          const nativeTitleAbsent = (await msgLink.getAttribute('title')) === null;
          await msgLink.hover();
          await res.page.waitForTimeout(220);
          const hoverStats = await res.page.evaluate(() => {
            const tip = document.querySelector(
              '[data-lp-contact-channel="messenger"] [data-lp-contact-tooltip="1"]',
            );
            const st = tip ? getComputedStyle(tip) : null;
            const text = (tip?.textContent || '').replace(/\s+/g, ' ').trim();
            return {
              text,
              visible: Boolean(
                tip && st && st.visibility !== 'hidden' && Number(st.opacity) > 0.85,
              ),
            };
          });
          const phoneHref = await res.page
            .locator('[data-lp-contact-channel="phone"]')
            .first()
            .getAttribute('href');
          return {
            contactAboveChatbot: res.closedMetrics.contactAboveChatbot,
            contactGapOk: res.closedMetrics.contactGapPx >= 24,
            hoverTooltipText: hoverStats.text,
            hoverTooltipNoRawUrl: !hoverStats.text.includes('https://'),
            hoverTooltipVisible: hoverStats.visible,
            nativeTitleAbsent,
            overlapArea: res.openMetrics.overlapArea,
            contactNotCoveredByPopup: res.openMetrics.contactNotCoveredByPopup,
            contactVisibleInsideVp: res.openMetrics.contactVisibleInsideVp,
            phoneHref,
            errors: res.errors,
          };
        },
      );

      await step(
        'Desktop 1440px (mini-concierge-card): Tách trên Chatbot & mở Popup Chat sang trái, không che card Liên hệ',
        { viewport: '1440x900', preset: 'mini-concierge-card' },
        {
          contactAboveChatbot: true,
          contactGapOk: true,
          overlapArea: 0,
          contactNotCoveredByPopup: true,
          contactVisibleInsideVp: true,
          errors: [],
        },
        async () => {
          const res = await inspectPublicPreset(
            { width: 1440, height: 900 },
            'mini-concierge-card',
          );
          return {
            contactAboveChatbot: res.closedMetrics.contactAboveChatbot,
            contactGapOk: res.closedMetrics.contactGapPx >= 24,
            overlapArea: res.openMetrics.overlapArea,
            contactNotCoveredByPopup: res.openMetrics.contactNotCoveredByPopup,
            contactVisibleInsideVp: res.openMetrics.contactVisibleInsideVp,
            errors: res.errors,
          };
        },
      );

      await step(
        'Tablet 768x1024 (floating-dock-circles): Gọn trong viewport, tách Contact khỏi Chatbot & mở Popup Chat 0 tràn ngang',
        { viewport: '768x1024', preset: 'floating-dock-circles' },
        {
          contactAboveChatbot: true,
          contactGapOk: true,
          withinViewport: true,
          docOverflow: 0,
          overlapArea: 0,
          contactNotCoveredByPopup: true,
          errors: [],
        },
        async () => {
          const res = await inspectPublicPreset(
            { width: 768, height: 1024 },
            'floating-dock-circles',
            true,
          );
          return {
            contactAboveChatbot: res.closedMetrics.contactAboveChatbot,
            contactGapOk: res.closedMetrics.contactGapPx >= 24,
            withinViewport: res.closedMetrics.withinViewport,
            docOverflow: res.openMetrics.docOverflow,
            overlapArea: res.openMetrics.overlapArea,
            contactNotCoveredByPopup: res.openMetrics.contactNotCoveredByPopup,
            errors: res.errors,
          };
        },
      );

      await step(
        'Mobile 390x844 (mọi mẫu Contact với 5 kênh): Nằm ngang 1 hàng đáy, Chatbot đưa LÊN TRÊN & hoàn toàn không có hover',
        {
          viewport: '390x844',
          presets: ['floating-dock-circles', 'soft-pill-bar', 'bottom-sticky-bar'],
        },
        {
          allHorizontalSingleRow5: true,
          allChatbotAboveBarWithGap: true,
          allPopupOverlapZero: true,
          allNoHoverTooltipOrTitle: true,
          allNoOverflow: true,
          errors: [],
        },
        async () => {
          const results = [];
          const allErrors = [];
          for (const preset of ['floating-dock-circles', 'soft-pill-bar', 'bottom-sticky-bar']) {
            const { page, errors } = await openPublicWithContact(
              { width: 390, height: 844 },
              preset,
              true,
            );
            await page.locator('[data-lp-contact-mobile-bar="1"]').waitFor({ timeout: 5000 });
            const links = page.locator('[data-lp-contact-mobile-bar="1"] [data-lp-contact-channel]');
            const cnt = await links.count();
            for (let i = 0; i < cnt; i++) {
              await links.nth(i).hover();
            }
            await page.waitForTimeout(150);

            const closedStats = await page.evaluate(() => {
              const bar = document.querySelector('[data-lp-contact-mobile-bar="1"]');
              const bot = document.querySelector('[aria-label="Mở chatbot"]');
              const items = [...bar.querySelectorAll('[data-lp-contact-channel]')];
              const tops = items.map((el) => Math.round(el.getBoundingClientRect().top));
              const singleRow = tops.length === 5 && Math.max(...tops) - Math.min(...tops) <= 4;
              const tooltipDomCount = document.querySelectorAll('[data-lp-contact-tooltip]').length;
              const nativeTitleCount = items.filter((el) => el.hasAttribute('title')).length;
              const barRect = bar.getBoundingClientRect();
              const botRect = bot.getBoundingClientRect();
              return {
                channelCount: items.length,
                singleRow,
                tooltipDomCount,
                nativeTitleCount,
                chatbotGapAboveBar: Math.round(barRect.top - botRect.bottom),
                chatbotAboveBar: botRect.bottom <= barRect.top + 2,
              };
            });

            await page.locator('[aria-label="Mở chatbot"]').click();
            await page.locator('[data-lp-chat-popup="1"]').waitFor({ timeout: 5000 });
            await page.waitForTimeout(200);

            const openStats = await page.evaluate(() => {
              const bar = document.querySelector('[data-lp-contact-mobile-bar="1"]');
              const pop = document.querySelector('[data-lp-chat-popup="1"]');
              const br = bar.getBoundingClientRect();
              const pr = pop.getBoundingClientRect();
              const ovW = Math.max(0, Math.min(br.right, pr.right) - Math.max(br.left, pr.left));
              const ovH = Math.max(0, Math.min(br.bottom, pr.bottom) - Math.max(br.top, pr.top));
              return {
                overlapWithPopup: Math.round(ovW * ovH),
                docOverflow: Math.max(
                  0,
                  document.documentElement.scrollWidth - document.documentElement.clientWidth,
                ),
              };
            });

            allErrors.push(...errors);
            results.push({ preset, ...closedStats, ...openStats });
          }

          return {
            allHorizontalSingleRow5: results.every((r) => r.channelCount === 5 && r.singleRow),
            allChatbotAboveBarWithGap: results.every(
              (r) => r.chatbotAboveBar && r.chatbotGapAboveBar >= 8,
            ),
            allPopupOverlapZero: results.every((r) => r.overlapWithPopup === 0),
            allNoHoverTooltipOrTitle: results.every(
              (r) => r.tooltipDomCount === 0 && r.nativeTitleCount === 0,
            ),
            allNoOverflow: results.every((r) => r.docOverflow === 0),
            errors: allErrors,
          };
        },
      );
    },
  );

  await runCase(
    'LP-SC-UI-05',
    'Section Tree chuẩn Flatsome (Section -> Row -> Column 4/12 -> Element): gom 3 cột ngang, bỏ nhãn "Nội dung" & bỏ thư mục "Hộp"',
    { variant: 'numbered', itemCount: 3, legacyLabels: ['Tiêu đề', 'Nội dung'] },
    async () => {
      const spec = makeSidebarContactSpec();
      spec.blocks[1] = {
        id: 'sec_benefits_3',
        type: 'Benefits',
        enabled: true,
        spacing: 'normal',
        background: '#FFFFFF',
        variant: 'numbered',
        headline: 'Đôi môi đẹp theo cách của riêng bạn',
        subheadline: 'Mỗi người có một mong muốn khác nhau.',
        items: [
          { id: 'it_1', title: 'Mong muốn riêng', description: 'Mô tả 1' },
          { id: 'it_2', title: 'Giữ nét tự nhiên', description: 'Mô tả 2' },
          { id: 'it_3', title: 'Tư vấn 1:1', description: 'Mô tả 3' },
        ],
        style: {
          lpRows: [
            {
              id: 'row_legacy_hdr',
              label: 'Tiêu đề',
              mode: 'grid12',
              presetId: 'one-col',
              nativeFlow: 'preserve',
              columns: [{ id: 'col_hdr', spanDesktop: 12, nativeSlots: ['headline', 'subheadline'] }],
            },
            {
              id: 'row_legacy_1',
              label: 'Nội dung',
              mode: 'grid12',
              presetId: 'one-col',
              nativeFlow: 'preserve',
              columns: [{ id: 'col_1', spanDesktop: 12, nativeSlots: ['item:it_1'] }],
            },
            {
              id: 'row_legacy_2',
              label: 'Nội dung',
              mode: 'grid12',
              presetId: 'one-col',
              nativeFlow: 'preserve',
              columns: [{ id: 'col_2', spanDesktop: 12, nativeSlots: ['item:it_2'] }],
            },
            {
              id: 'row_legacy_3',
              label: 'Nội dung',
              mode: 'grid12',
              presetId: 'one-col',
              nativeFlow: 'preserve',
              columns: [{ id: 'col_3', spanDesktop: 12, nativeSlots: ['item:it_3'] }],
            },
          ],
        },
      };

      const { page, errors } = await openBuilderCreamWithSpec(openHarness, spec, {
        width: 1680,
        height: 1000,
      });

      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.locator('[data-lp-add-tab="layers"]').click();
      await page.locator('[data-lp-tree-toggle="sec:sec_benefits_3"]').click();
      const secNode = page.locator('[data-lp-tree-section="sec_benefits_3"]');
      await secNode.locator('[data-lp-tree-row]').first().waitFor({ timeout: 5000 });

      await step(
        'Mở Section Benefits 3 mục từ DB cũ: gộp thành 2 Row chuẩn tên "Row" & chia 3 Column 4/12 thay vì "Nội dung" 12/12',
        { sectionId: 'sec_benefits_3' },
        {
          rowCount: 2,
          rowLabels: ['Row', 'Row'],
          secondRowColLabels: ['Column 4/12', 'Column 4/12', 'Column 4/12'],
          forbiddenSystemRowLabels: 0,
        },
        async () => {
          return secNode.evaluate((el) => {
            const rows = [...el.querySelectorAll('[data-lp-tree-row]')];
            const rowLabels = rows.map((r) => {
              const lbl = r.querySelector('[data-lp-tree-row-label]');
              return (lbl?.textContent || '').replace(/\s+/g, ' ').trim();
            });
            const secondRowColLabels = rows[1]
              ? [...rows[1].querySelectorAll('[data-lp-tree-col-label]')].map((c) =>
                  (c.textContent || '').replace(/\s+/g, ' ').trim(),
                )
              : [];
            const forbidden = rowLabels.filter((t) =>
              /^(Tiêu đề|Nội dung|Điều hướng|Phần tử bổ sung)$/i.test(t),
            ).length;
            return {
              rowCount: rows.length,
              rowLabels,
              secondRowColLabels,
              forbiddenSystemRowLabels: forbidden,
            };
          });
        },
      );

      await step(
        'Mở rộng cả 3 Column 4/12: hiện thẳng Element (Text) bên trong Column, hoàn toàn không có thư mục trung gian "Hộp"',
        { expandCols: 3 },
        {
          colDirectElementCounts: [2, 2, 2],
          hopNodesInSection: 0,
          hopTextOccurrences: 0,
        },
        async () => {
          const secondRowCols = secNode.locator('[data-lp-tree-row]').nth(1).locator('[data-lp-tree-col]');
          const colCount = await secondRowCols.count();
          for (let i = 0; i < colCount; i++) {
            const colId = await secondRowCols.nth(i).getAttribute('data-lp-tree-col');
            const toggle = secNode.locator(`[data-lp-tree-toggle="col:${colId}"]`);
            if ((await toggle.count()) > 0) {
              await toggle.click();
            }
          }
          await page.waitForTimeout(150);
          return secNode.evaluate((el) => {
            const secondRow = el.querySelectorAll('[data-lp-tree-row]')[1];
            const cols = secondRow ? [...secondRow.querySelectorAll('[data-lp-tree-col]')] : [];
            const colDirectElementCounts = cols.map(
              (c) => c.querySelectorAll('[data-lp-tree-native]').length,
            );
            const hopNodesInSection = el.querySelectorAll('[data-lp-tree-native*=":item:"]').length;
            const hopTextOccurrences = [...el.querySelectorAll('span')].filter(
              (s) => (s.textContent || '').trim() === 'Hộp',
            ).length;
            return {
              colDirectElementCounts,
              hopNodesInSection,
              hopTextOccurrences,
            };
          });
        },
      );

      await step(
        'Chọn trực tiếp Element trong Column 4/12 cột 2 & click Element trên Canvas mở Nội dung mượt, không lỗi runtime',
        { treeNode: 'sec_benefits_3:native:itemTitle:it_2', clickCanvasText: 'Giữ nét tự nhiên' },
        {
          selectedDirectTreeNode: true,
          secondRowCols: 3,
          switchedToContentOnCanvasClick: true,
          errors: [],
        },
        async () => {
          const directNode = secNode.locator(
            '[data-lp-tree-native="sec_benefits_3:native:itemTitle:it_2"]',
          );
          await directNode.click();
          await page.waitForTimeout(150);
          const selectedDirectTreeNode =
            (await directNode.getAttribute('data-lp-tree-selected')) === '1';
          const secondRowCols = await secNode
            .locator('[data-lp-tree-row]')
            .nth(1)
            .locator('[data-lp-tree-col-label]')
            .count();

          const target = page
            .locator('[data-lp-section-chrome="1"]')
            .nth(1)
            .getByText('Giữ nét tự nhiên')
            .first();
          await target.click({ force: true });
          await page.waitForTimeout(200);
          const activeTab = await page.evaluate(
            () =>
              document
                .querySelector('[data-lp-inspector-fixed="1"]')
                ?.getAttribute('data-lp-inspector-tab') || null,
          );
          return {
            selectedDirectTreeNode,
            secondRowCols,
            switchedToContentOnCanvasClick: activeTab === 'content',
            errors: [...errors],
          };
        },
      );
    },
  );

  await runCase(
    'LP-SC-UI-06',
    'Chatbot thiếu botId khi Publish: cảnh báo rõ ở tab Chatbot + Publish Dialog, chọn nhanh Bot hoạt động RAG KB (0 gọi endpoint lỗi 400) & tắt Chatbot xuất bản ngay',
    { botsCount: 2, readyRagDocs: 2 },
    async () => {
      const spec = makeSidebarContactSpec();
      spec.chatbot = {
        enabled: true,
        displayName: 'Bạch cốt mèo',
        greeting: 'Xin chào, mình là trợ lý Sương spa.',
        position: 'bottom-right',
        enableHandoff: true,
      };

      const ACTIVE_BOT_ID = '11111111-1111-4111-8111-111111111111';
      const DRAFT_BOT_ID = '22222222-2222-4222-8222-222222222222';
      const KB_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
      let deprecatedKnowledgeCalls = 0;
      let latestDraftSpec = spec;
      const publishCalls = [];

      const ctx = await openHarness({ width: 1680, height: 1000 });
      const { page, errors } = ctx;
      await page.route('**/api/v1/**', async (route) => {
        const req = route.request();
        const url = new URL(req.url());
        const apiPath = url.pathname.replace(/^\/api\/v1/, '');

        if (apiPath === '/chatbot-cskh/bots') {
          return route.fulfill({
            json: [
              {
                id: ACTIVE_BOT_ID,
                organizationId: 'org-qa',
                botName: 'Lượng Auto',
                status: 'ACTIVE',
                consultationTone: 'friendly',
                createdAt: '2026-12-01T00:00:00Z',
                updatedAt: '2026-12-31T00:00:00Z',
              },
              {
                id: DRAFT_BOT_ID,
                organizationId: 'org-qa',
                botName: 'Bot Nháp',
                status: 'DRAFT',
                consultationTone: 'friendly',
                createdAt: '2026-12-01T00:00:00Z',
                updatedAt: '2026-12-31T00:00:00Z',
              },
            ],
          });
        }
        if (apiPath === '/rag-kb/chatbots') {
          return route.fulfill({
            json: [
              {
                id: ACTIVE_BOT_ID,
                botName: 'Lượng Auto',
                status: 'ACTIVE',
                knowledgeBaseId: KB_ID,
                knowledgeBaseName: 'Kho chính',
                existingSourceCount: 2,
                zaloConnected: false,
                zaloAutoReply: false,
              },
            ],
          });
        }
        if (apiPath === '/rag-kb') {
          return route.fulfill({
            json: [
              {
                id: KB_ID,
                name: 'Kho chính',
                isDefault: true,
                createdAt: '2026-12-01T00:00:00Z',
                updatedAt: '2026-12-31T00:00:00Z',
                stats: {
                  documentCount: 2,
                  chunkCount: 4,
                  embeddingCount: 4,
                  embeddingTotal: 4,
                  tokenCount: 200,
                  tokenLabel: '200',
                },
                documents: [
                  {
                    id: '33333333-3333-4333-8333-333333333333',
                    title: 'Bảng giá Phun môi 3D',
                    sourceType: 'MANUAL',
                    chunkCount: 2,
                    tokenCount: 100,
                    embeddingCount: 2,
                    status: 'ready',
                    preview: 'Phun môi 3D',
                    createdAt: '2026-12-31T00:00:00Z',
                  },
                  {
                    id: '44444444-4444-4444-8444-444444444444',
                    title: 'Quy trình bảo hành',
                    sourceType: 'MANUAL',
                    chunkCount: 2,
                    tokenCount: 100,
                    embeddingCount: 2,
                    status: 'active',
                    preview: 'Bảo hành',
                    createdAt: '2026-12-31T00:00:00Z',
                  },
                ],
              },
            ],
          });
        }
        if (apiPath.startsWith('/chatbot-cskh/knowledge')) {
          deprecatedKnowledgeCalls += 1;
          return route.fulfill({ status: 400, json: { message: 'Deprecated endpoint' } });
        }
        if (apiPath === '/landing-pages/qa-page-cream-parity/refresh-public-cache') {
          return route.fulfill({ status: 200, json: { ok: true } });
        }
        if (
          (apiPath === '/landing-pages/qa-page-cream-parity' ||
            apiPath.startsWith('/landing-pages/qa-page-cream-parity/autosave')) &&
          req.method() !== 'GET'
        ) {
          try {
            const payload = req.postDataJSON();
            if (payload?.draftSpec) latestDraftSpec = payload.draftSpec;
          } catch {}
          return route.fallback();
        }
        if (apiPath === '/landing-pages/qa-page-cream-parity/publish') {
          const cb = latestDraftSpec?.chatbot;
          if (cb?.enabled && !cb?.botId) {
            publishCalls.push({ status: 400, chatbot: cb });
            return route.fulfill({
              status: 400,
              json: {
                code: 'CHATBOT_BOT_REQUIRED',
                message:
                  'Chatbot: thiếu bot — Bạn đang bật Chatbot trên trang nhưng chưa chọn Bot CSKH.',
              },
            });
          }
          publishCalls.push({ status: 200, chatbot: cb });
          return route.fulfill({
            status: 200,
            json: {
              id: 'qa-page-cream-parity',
              name: 'Agency Cream Editorial Parity',
              slug: 'agency-cream-editorial-parity-qa',
              status: 'PUBLISHED',
              publicPath: '/p/agency-cream-editorial-parity-qa',
              draftSpec: latestDraftSpec,
            },
          });
        }
        return route.fallback();
      });

      ctx.setCreamParitySpec(spec);
      await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
      await page.locator('[data-lp-canvas-root]').waitFor({ timeout: 10000 });
      await page.waitForTimeout(450);

      await page.locator('[data-lp-inspector-rail-btn="page-settings"]').click();
      await page.locator('[data-lp-page-subtab="chatbot"]').click();
      await page.locator('[data-lp-inspector-chatbot]').waitFor({ timeout: 5000 });
      await page.waitForTimeout(200);

      await step(
        'Tab Trang -> Chatbot hiển thị cảnh báo thiếu bot ngay dưới Bot CSKH với nút Chọn nhanh (không hiện nút Tạo chatbot lớn gây nhầm & 0 gọi endpoint 400)',
        { hasBots: 2, enabledWithoutBot: true },
        {
          hasMissingAlert: true,
          hasQuickPickBtn: true,
          hasQuickDisableBtn: true,
          primaryCreateBtnCount: 0,
          deprecatedKnowledgeCalls: 0,
        },
        async () => ({
          hasMissingAlert: await page.locator('[data-lp-chatbot-missing-bot="1"]').isVisible(),
          hasQuickPickBtn: await page
            .locator(`[data-lp-chatbot-quick-pick="${ACTIVE_BOT_ID}"]`)
            .isVisible(),
          hasQuickDisableBtn: await page.locator('[data-lp-chatbot-quick-disable="1"]').isVisible(),
          primaryCreateBtnCount: await page
            .locator('a[data-lp-chatbot-setup-action="create"].bg-emerald-400')
            .count(),
          deprecatedKnowledgeCalls,
        }),
      );

      await step(
        'Mở Publish khi chưa chọn bot: hộp thoại cảnh báo ngay + nút Chọn Bot Chatbot đưa thẳng tới tab Chatbot',
        { clickPublish: true },
        {
          warningVisible: true,
          hasOpenChatbotBtn: true,
          hasDisablePublishBtn: true,
          navigatedToChatbotTab: true,
        },
        async () => {
          await page.locator('[data-lp-publish-btn]').click();
          await page.locator('[data-lp-publish-dialog]').waitFor({ timeout: 5000 });
          const warningVisible = await page
            .locator('[data-lp-publish-chatbot-warning="1"]')
            .isVisible();
          const hasOpenChatbotBtn = await page
            .locator('[data-lp-publish-open-chatbot="1"]')
            .isVisible();
          const hasDisablePublishBtn = await page
            .locator('[data-lp-publish-disable-chatbot="1"]')
            .isVisible();
          await page.locator('[data-lp-publish-open-chatbot="1"]').click();
          await page.waitForTimeout(200);
          const navigatedToChatbotTab = await page
            .locator('[data-lp-inspector-chatbot]')
            .isVisible();
          return {
            warningVisible,
            hasOpenChatbotBtn,
            hasDisablePublishBtn,
            navigatedToChatbotTab,
          };
        },
      );

      await step(
        'Bấm Chọn nhanh Lượng Auto -> nhận diện 2 nguồn tri thức RAG KB sẵn sàng, action=edit & bật lại toggle tự chọn bot ACTIVE',
        { pickBot: 'Lượng Auto' },
        {
          selectedBotId: ACTIVE_BOT_ID,
          showsReadyCount: true,
          setupAction: 'edit',
          autoPickedOnReenable: ACTIVE_BOT_ID,
          deprecatedKnowledgeCalls: 0,
        },
        async () => {
          await page.locator(`[data-lp-chatbot-quick-pick="${ACTIVE_BOT_ID}"]`).click();
          await page.waitForTimeout(200);
          const selectedBotId = await page.locator('[data-lp-chatbot-bot-select="1"]').inputValue();
          const text = await page.locator('[data-lp-inspector-chatbot]').innerText();
          const setupAction = await page
            .locator('[data-lp-chatbot-setup-action]')
            .first()
            .getAttribute('data-lp-chatbot-setup-action');
          await page.locator('[data-lp-chatbot-bot-select="1"]').selectOption('');
          await page.locator('[data-lp-chatbot-quick-disable="1"]').click();
          await page.locator('[data-lp-inspector-chatbot] input[role="switch"]').click({ force: true });
          await page.waitForTimeout(150);
          const autoPickedOnReenable = await page
            .locator('[data-lp-chatbot-bot-select="1"]')
            .inputValue();
          return {
            selectedBotId,
            showsReadyCount: text.includes('2 nguồn tri thức'),
            setupAction,
            autoPickedOnReenable,
            deprecatedKnowledgeCalls,
          };
        },
      );

      await step(
        'Xóa botId rồi bấm Tắt chatbot & Xuất bản ngay -> giữ displayName cũ, tắt enabled=false và Publish thành công 200',
        { clearBotThenDisableAndPublish: true },
        {
          dialogClosed: true,
          publishStatus: 200,
          publishedChatbotEnabled: false,
          preservedDisplayName: 'Bạch cốt mèo',
          errors: [],
        },
        async () => {
          await page.locator('[data-lp-chatbot-bot-select="1"]').selectOption('');
          await page.locator('[data-lp-publish-btn]').click();
          await page.locator('[data-lp-publish-disable-chatbot="1"]').waitFor({ timeout: 5000 });
          await page.locator('[data-lp-publish-disable-chatbot="1"]').click();
          await page.locator('[data-lp-publish-dialog]').waitFor({ state: 'detached', timeout: 6000 });
          const lastPub = publishCalls.at(-1);
          return {
            dialogClosed: true,
            publishStatus: lastPub?.status ?? null,
            publishedChatbotEnabled: lastPub?.chatbot?.enabled ?? null,
            preservedDisplayName: lastPub?.chatbot?.displayName ?? null,
            errors: [...errors],
          };
        },
      );
    },
  );
};
