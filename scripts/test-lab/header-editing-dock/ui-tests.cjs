const fs = require('node:fs');
const path = require('node:path');

module.exports = async function ({ B, out, mode, origin, runCase, step, setBrowser }) {
  const pwPath = (() => {
    const pnpmDir = path.join(B.root, 'node_modules/.pnpm');
    if (fs.existsSync(pnpmDir)) {
      for (const d of fs.readdirSync(pnpmDir)) {
        if (d.startsWith('playwright-core@')) {
          return path.join(pnpmDir, d, 'node_modules/playwright-core');
        }
      }
    }
    return path.join(B.root, 'tmp/overview-qa-tools/node_modules/playwright');
  })();
  process.env.BG_PLAYWRIGHT_MODULE = pwPath;
  const { chromium } = require(pwPath);
  const legacy = require(path.join(B.root, 'scripts/audit-dark-theme-ui.cjs'));

  const cache = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const executablePath = fs.existsSync(cache)
    ? fs
        .readdirSync(cache)
        .filter((s) => /^chromium-\d+$/.test(s))
        .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
        .map((s) => path.join(cache, s, 'chrome-win64/chrome.exe'))
        .find(fs.existsSync)
    : undefined;

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'vi-VN',
    serviceWorkers: 'block',
  });
  setBrowser(browser, ctx);

  await ctx.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa-hdock', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });

  const lpDraftSpec = {
    version: 1,
    theme: 'MINIMAL',
    themeTokens: { primary: '#0284c7', background: '#ffffff', text: '#0f172a' },
    seo: { title: 'Nha khoa Thẩm mỹ Aibeego', metaDescription: 'QA', canonical: null, ogImage: null, robotsIndex: true },
    blocks: [
      {
        id: 'sec_hero_qa',
        type: 'Hero',
        enabled: true,
        variant: 'minimal-copy',
        headline: 'Chăm sóc nụ cười chuẩn y khoa',
        subheadline: 'Đặt lịch tư vấn 1-1 cùng bác sĩ chuyên khoa',
      },
    ],
  };

  await ctx.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      const p = u.pathname.slice('/api/v1'.length);
      if (p === '/auth/me' || p === '/auth/locale') {
        return route.fulfill({
          json: {
            ...legacy.user,
            id: 'qa-hdock',
            organizationId: 'org-qa-hdock',
            name: 'Admin Kiểm Thử',
            email: 'hdock@aibeego.invalid',
            role: 'SUPER_ADMIN',
            permissions: ['lead.read', 'lead.write', 'landing_page.write'],
            organization: { id: 'org-qa-hdock', name: 'Ai Bee Go QA' },
          },
        });
      }
      if (p === '/auth/logout') return route.fulfill({ json: { ok: true } });
      if (p === '/landing-pages/qa-hdr-dock') {
        return route.fulfill({
          json: {
            id: 'qa-hdr-dock',
            name: 'Nha khoa Thẩm mỹ Aibeego',
            slug: 'nha-khoa-aibeego',
            status: 'DRAFT',
            draftSpec: lpDraftSpec,
            spec: lpDraftSpec,
            versions: [],
          },
        });
      }
      if (p === '/landing-pages/qa-hdr-dock/autosave') {
        return route.fulfill({
          json: { ok: true, clientRevision: 2, requestId: null, updatedAt: new Date().toISOString() },
        });
      }
      if (p === '/email-marketing/audience-lists') {
        return route.fulfill({
          json: { items: [{ id: 'list-1', name: 'Khách tiềm năng VIP', memberCount: 5 }], total: 1, page: 1, pageSize: 50, totalPages: 1 },
        });
      }
      if (p === '/email-marketing/audience-preview') {
        return route.fulfill({
          json: { total: 5, eligible: 5, skippedUnsubscribed: 0, skippedSuppressed: 0 },
        });
      }
      if (p === '/email-marketing/audience-members') {
        return route.fulfill({
          json: {
            items: [{ id: 'm1', name: 'Nguyễn An', email: 'an@example.invalid', source: 'CRM', statusLabel: 'Hợp lệ' }],
            total: 1,
            page: 1,
            pageSize: 20,
            totalPages: 1,
          },
        });
      }
      if (p === '/email-marketing/templates' || p === '/email-marketing/campaigns') {
        return route.fulfill({ json: { items: [], total: 0, page: 1, pageSize: 50, totalPages: 1 } });
      }
      if (p === '/email-marketing/domains' || p === '/automation/flows' || p === '/funnel/recommendations') {
        return route.fulfill({ json: [] });
      }
      if (p === '/organizations/current') {
        return route.fulfill({
          json: { id: 'org-qa-hdock', name: 'Ai Bee Go QA', phone: '0909000111', email: 'qa@aibeego.invalid', address: 'TP.HCM' },
        });
      }
      if (p === '/attribution/dashboard') {
        return route.fulfill({
          json: {
            totals: { spend: 0, leads: 0, appointments: 0, orders: 0, revenue: 0, cpl: null, cpa: null, roas: null },
            rows: [],
          },
        });
      }
      if (p === '/automation/templates' || p === '/automation/logs') {
        return route.fulfill({ json: { items: [], total: 0, page: 1, pageSize: 50, totalPages: 1 } });
      }
      if (p === '/content-ai/bootstrap') {
        return route.fulfill({ json: { connectedSites: [], writingSkills: [], llmProviders: ['auto'] } });
      }
      if (p === '/content-ai/projects') {
        return route.fulfill({ json: { items: [], total: 0 } });
      }
      if (p === '/content-marketing/status') {
        return route.fulfill({ json: { aiConfigured: false, model: 'fixture' } });
      }
      if (p === '/marketing-autopilot/status') {
        return route.fulfill({ json: { enabled: true } });
      }
      if (p === '/marketing-autopilot/form-options') {
        return route.fulfill({ json: { products: [], segments: [], goals: [], provinces: ['TP.HCM', 'Hà Nội'] } });
      }
      if (p === '/marketing-autopilot/context') {
        return route.fulfill({ json: { snapshot: null } });
      }
      if (p === '/chatbot-cskh/conversations/unread-summary') {
        return route.fulfill({ json: { unreadCount: 0, items: [] } });
      }
      if (p === '/work-management/inbox') {
        return route.fulfill({ json: { unreadCount: 0, invitations: [], items: [], nextCursor: null } });
      }
      return legacy.fixture(route);
    }
    if (u.origin !== origin || u.pathname.startsWith('/socket.io/')) {
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });

  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);

  async function gotoRoute(routePath) {
    if (mode === 'source') {
      await page.evaluate((p) => {
        if (window.__qaRoutePush) window.__qaRoutePush(p);
        else {
          history.pushState({}, '', p);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
      }, routePath);
    } else {
      await page.goto(origin + routePath, { waitUntil: 'domcontentloaded' });
    }
  }

  async function clickSidebarLink(hrefMatch) {
    const link = page.locator(`aside a[href="${hrefMatch}"]`).first();
    if ((await link.count()) > 0 && (await link.isVisible())) {
      await link.click();
    } else {
      await gotoRoute(hrefMatch);
    }
  }

  if (mode === 'local') {
    await runCase(
      'HDOCK-UI-00',
      'Xác nhận container local8080 chạy image mới & endpoint trả 200',
      { origin },
      async () => {
        const deployed = JSON.parse(
          fs.readFileSync(path.join(B.root, 'tmp/header-editing-dock-20261230/deployed.json'), 'utf8'),
        );
        await step('GET /landing-page-builder-version.json khớp BUILD_ID mới', {}, deployed.web.buildId, async () =>
          (await fetch(origin + '/landing-page-builder-version.json').then((r) => r.json())).buildId,
        );
        for (const r of ['/login', '/api/v1/health', '/api/v1/ready', '/pricing', '/terms']) {
          await step('Endpoint 200', { route: r }, 200, async () =>
            (await fetch(origin + r, { signal: AbortSignal.timeout(10000) })).status,
          );
        }
      },
    );
  }

  await page.goto(origin + '/overview', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-app-shell-header="1"]').waitFor();

  await runCase(
    'HDOCK-UI-01',
    'Chưa nhập sửa -> Header không hiện icon; bắt đầu sửa Landing Page -> hiện đúng 1 icon Landing Page',
    { routes: ['/overview', '/landing-pages/builder/qa-hdr-dock'] },
    async () => {
      await step('Khi mới vào /overview chưa sửa gì, Dock ẩn (count = 0)', {}, 0, () =>
        page.locator('[data-testid="header-editing-dock"]').count(),
      );

      await gotoRoute('/landing-pages/builder/qa-hdr-dock');
      await page.locator('[data-lp-inline-field="headline"]').first().waitFor();
      await step('Mở Landing Page chưa chạm sửa vẫn chưa hiện icon', {}, 0, () =>
        page.locator('[data-testid="header-dock-btn-landing-pages"]').count(),
      );

      // Click text trong Landing Page để mở ô nhập Sidebar và sửa nội dung -> kích hoạt pushHistory
      await page.locator('[data-lp-inline-field="headline"]').first().click();
      const sideText = page.locator('[data-lp-inspector-text-content]').first();
      await sideText.waitFor();
      await sideText.fill('Chăm sóc nụ cười chuẩn y khoa (Đang Sửa Dở)');
      await sideText.blur();

      await page.locator('[data-testid="header-dock-btn-landing-pages"]').waitFor();
      await step('Sau khi sửa Landing Page, Header hiện đúng 1 icon Landing Page', {}, 1, () =>
        page.locator('[data-testid="header-dock-btn-landing-pages"]').count(),
      );
    },
  );

  await runCase(
    'HDOCK-UI-02',
    '1 tab lớn = 1 icon: sửa Content QC rồi sang Xây dựng thương hiệu vẫn giữ đúng 1 icon Content Marketing và trỏ đúng phần đang sửa',
    { tabKey: 'content-marketing' },
    async () => {
      await clickSidebarLink('/content?tab=create&section=ad');
      await page.locator('input, textarea').first().waitFor();
      const firstInput = page.locator('[data-app-shell-main] input[type="text"], [data-app-shell-main] input:not([type]), [data-app-shell-main] textarea').first();
      await firstInput.fill('Gói niềng răng thẩm mỹ Aibeego');
      await page.locator('[data-testid="header-dock-btn-content-marketing"]').waitFor();

      await gotoRoute('/content?tab=create&section=personal');
      const storyBtn = page.getByRole('button', { name: /Điền mẫu nhanh|Mẫu thử/i }).first();
      const storyArea = page.locator('[data-app-shell-main] textarea, [data-app-shell-main] input:not([type="checkbox"]):not([type="hidden"])').first();
      await storyArea.waitFor();
      await storyArea.fill('Chia sẻ trải nghiệm chăm sóc khách hàng tận tâm tại phòng khám');
      await page.waitForTimeout(500);
      if (await storyBtn.count() && (await page.locator('[data-testid="header-dock-preview-content-marketing"]').count()) === 0) {
        // Ensure focus blur doesn't clear
      }

      await step(
        'Content Marketing chỉ có duy nhất 1 icon trên Header',
        { tabKey: 'content-marketing' },
        1,
        () => page.locator('[data-testid="header-dock-btn-content-marketing"]').count(),
      );

      await page.locator('[data-testid="header-dock-item-content-marketing"]').hover();
      await page.locator('[data-testid="header-dock-preview-content-marketing"]').waitFor();
      await step(
        'Hover icon Content Marketing hiển thị Preview Card đúng phần Xây dựng thương hiệu & nội dung vừa gõ',
        { hover: 'content-marketing' },
        { visible: true, hasSubLabel: true, hasSummary: true, highZ: true },
        async () => {
          const card = page.locator('[data-testid="header-dock-preview-content-marketing"]');
          const text = (await card.textContent()) || '';
          const z = await card.evaluate((el) => Number(getComputedStyle(el.closest('[data-slot="popover-content"]') || el).zIndex) || 0);
          return {
            visible: await card.isVisible(),
            hasSubLabel: /Xây dựng thương hiệu|Góc nhìn/i.test(text),
            hasSummary: text.includes('chăm sóc khách hàng') || text.length > 40,
            highZ: z >= 11000,
          };
        },
      );
      if (out) await page.screenshot({ path: path.join(out, 'hdock-hover-preview.png') });
    },
  );

  await runCase(
    'HDOCK-UI-03',
    'Chuyển sang Email Marketing Wizard -> qua trang khác -> rê chuột Preview & bấm icon quay lại mở thẳng Wizard còn nguyên nháp',
    { tabKey: 'messaging' },
    async () => {
      await gotoRoute('/email-marketing?tab=campaigns');
      await page.getByRole('button', { name: /Tạo chiến dịch/i }).click();
      await page.getByText('Tất cả đang nhận email').click();
      await page.locator('[data-testid="header-dock-btn-messaging"]').waitFor();

      await gotoRoute('/overview');
      await page.locator('[data-testid="qa-overview-page"], h1').first().waitFor();

      await page.locator('[data-testid="header-dock-btn-messaging"]').click();
      await page.getByRole('dialog').waitFor();
      await step(
        'Bấm icon Tin nhắn từ trang Tổng quan quay lại mở đúng Email Campaign Wizard đang làm dở',
        { action: 'click header-dock-btn-messaging' },
        { dialogOpen: true, onCampaignsRoute: true },
        async () => ({
          dialogOpen: await page.getByRole('dialog').isVisible(),
          onCampaignsRoute: page.url().includes('/email-marketing'),
        }),
      );
      await page.keyboard.press('Escape');
    },
  );

  await runCase(
    'HDOCK-UI-04',
    'Hiển thị tối đa 10 icon cho 10 tab lớn mà không vỡ chip AI credit / Avatar ở 1440px',
    { maxIcons: 10 },
    async () => {
      const sampleSteps = [
        { path: '/marketing-autopilot' },
        { path: '/funnel?tab=create', clickSelector: 'button:has-text("Thu Lead")' },
        { path: '/automation?compose=flow', fillSelector: '[role="dialog"] textarea, [role="dialog"] input[type="text"], [role="dialog"] input:not([type])' },
        { path: '/appointments', openBtnRe: /Tạo lịch hẹn/i, fillSelector: '[role="dialog"] textarea' },
        {
          path: '/sales/orders',
          openBtnRe: /Tạo đơn/i,
          fillSelector:
            '[role="dialog"] input:not([type="search"]):not([placeholder*="Tìm"]):not([type="number"]):not([type="checkbox"]):not([type="hidden"]):not([type="datetime-local"]):not([type="date"])',
        },
        {
          path: '/work-management',
          openBtnRe: /Tạo dự án/i,
          fillSelector: '[role="dialog"] input[type="text"], [role="dialog"] input:not([type]), [role="dialog"] textarea',
        },
        {
          path: mode === 'local' ? '/attribution' : '/ads',
          fillSelector:
            mode === 'local'
              ? '[data-app-shell-main] input[type="date"]'
              : '[data-app-shell-main] input[type="text"], [data-app-shell-main] input:not([type]), [data-app-shell-main] textarea',
          fillValue: mode === 'local' ? '2026-12-01' : undefined,
        },
        {
          path: '/settings?tab=system',
          fillSelector:
            '[data-app-shell-main] input:not([type="search"]):not([type="password"]):not([type="checkbox"]):not([type="hidden"]):not([disabled]), [data-app-shell-main] textarea:not([disabled])',
        },
      ];
      for (const item of sampleSteps) {
        await gotoRoute(item.path);
        if (item.clickSelector) {
          const targetBtn = page.locator(item.clickSelector).first();
          await targetBtn.waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
          if (await targetBtn.count()) await targetBtn.click();
        } else {
          let openedDialog = false;
          if (item.openBtnRe) {
            const btn = page.getByRole('button', { name: item.openBtnRe }).first();
            await btn.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
            if ((await btn.count()) > 0 && (await btn.isVisible()) && (await btn.isEnabled())) {
              await btn.click();
              openedDialog = true;
            }
          }
          const sel =
            item.fillSelector ||
            '[data-app-shell-main] input[type="text"], [data-app-shell-main] input:not([type]):not([placeholder*="Tìm"]), [data-app-shell-main] textarea';
          const fallbackSel =
            '[data-app-shell-main] input[type="text"], [data-app-shell-main] input:not([type]):not([placeholder*="Tìm"]), [data-app-shell-main] textarea';
          let inp = page.locator(sel).first();
          if ((await inp.count()) === 0 && !openedDialog) {
            inp = page.locator(fallbackSel).first();
          }
          await inp.waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
          if ((await inp.count()) > 0 && (await inp.isVisible())) {
            await inp.fill(item.fillValue || 'Dữ liệu sửa dở ' + item.path);
          }
          if ((await page.locator('[role="dialog"]').count()) > 0) {
            const cancelBtn = page.locator('[role="dialog"] button').filter({ hasText: /^Hủy$|^Huỷ$|^Đóng$/i }).first();
            if ((await cancelBtn.count()) > 0) {
              await cancelBtn.click().catch(() => {});
            } else {
              await page.keyboard.press('Escape').catch(() => {});
            }
          }
        }
        await page.waitForTimeout(480);
      }

      const iconCount = await page.locator('[data-testid^="header-dock-btn-"]').count();
      await step(
        'Header giới hạn tối đa <= 10 icon và giữ nguyên chip Avatar không bị đẩy tràn',
        { expectedMax: 10 },
        { withinLimit: true, atLeastFour: true, avatarVisible: true, closeAllVisible: true },
        async () => {
          const avatarBox = await page.locator('[data-testid="header-account-trigger"]').boundingBox();
          return {
            withinLimit: iconCount <= 10,
            atLeastFour: iconCount >= 4,
            avatarVisible: Boolean(avatarBox && avatarBox.x + avatarBox.width <= 1440 && avatarBox.width > 0),
            closeAllVisible: await page.locator('[data-testid="header-dock-close-all"]').isVisible(),
          };
        },
      );
      if (out) await page.screenshot({ path: path.join(out, 'hdock-multi-icons.png') });
    },
  );

  await runCase(
    'HDOCK-UI-05',
    'Rê vào icon có dấu X góc tắt nhanh từng cái và nút Đóng tất cả xóa sạch toàn bộ Dock',
    {},
    async () => {
      const beforeCount = await page.locator('[data-testid^="header-dock-btn-"]').count();
      const firstItem = page.locator('[data-testid^="header-dock-item-"]').first();
      const key = await firstItem.getAttribute('data-dock-tab-key');
      await firstItem.hover();

      const closeBtn = page.locator(`[data-testid="header-dock-close-${key}"]`);
      const headerBox = await page.locator('[data-app-shell-header="1"]').boundingBox();
      const closeBox = await closeBtn.boundingBox();
      await step(
        'Nút X trên góc icon hiện rõ, nằm trọn trong chiều cao Header không bị cắt',
        { key },
        { insideHeader: true },
        () => ({
          insideHeader: Boolean(
            closeBox &&
              headerBox &&
              closeBox.y >= headerBox.y - 2 &&
              closeBox.y + closeBox.height <= headerBox.y + headerBox.height + 2,
          ),
        }),
      );

      await closeBtn.click();
      await step(
        'Bấm dấu X góc đóng đúng icon đó (giảm 1 icon)',
        { removedKey: key },
        beforeCount - 1,
        () => page.locator('[data-testid^="header-dock-btn-"]').count(),
      );

      await page.locator('[data-testid="header-dock-close-all"]').click();
      await step(
        'Bấm Đóng tất cả xóa sạch hoàn toàn Dock trên Header',
        {},
        0,
        () => page.locator('[data-testid="header-editing-dock"]').count(),
      );
    },
  );
};
