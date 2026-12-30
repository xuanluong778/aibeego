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
    viewport: { width: 1366, height: 860 },
    locale: 'vi-VN',
    serviceWorkers: 'block',
  });
  setBrowser(browser, ctx);

  await ctx.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa-super-admin', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });

  const draftSpec = {
    version: 1,
    theme: 'MODERN',
    themeTokens: { primary: '#2563eb', background: '#ffffff', text: '#0f172a' },
    seo: {
      title: 'Bảo spa – Phun môi 3D chuyên sâu',
      metaDescription: 'QA Header Z-Index',
      canonical: null,
      ogImage: null,
      robotsIndex: true,
    },
    blocks: [
      {
        id: 'sec_hero',
        type: 'Hero',
        enabled: true,
        spacing: 'lg',
        headline: 'Bảo spa – Phun môi 3D chuyên sâu',
        subheadline: 'Tư vấn 1:1 theo mong muốn riêng',
        ctaLabel: 'Gửi yêu cầu tư vấn',
        ctaUrl: '#lead-form',
        imageUrl: null,
      },
      {
        id: 'sec_benefits',
        type: 'Benefits',
        enabled: true,
        spacing: 'md',
        title: 'Spa · Benefits',
        items: [{ id: 'b1', title: 'Liệu trình rõ ràng', description: 'Chăm sóc tận tâm' }],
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
            id: 'qa-super-admin',
            name: 'Platform Super',
            email: 'superadmin@aibeego.test',
            role: 'SUPER_ADMIN',
          },
        });
      }
      if (p === '/chatbot-cskh/conversations/unread-summary') {
        return route.fulfill({
          json: {
            unreadCount: 12,
            items: [
              {
                conversationId: 'conv-qa-1',
                visitorName: 'Khách hàng Bảo Spa',
                visitorAvatarUrl: null,
                unreadMessageCount: 3,
                preview: 'Cho mình hỏi lịch tư vấn phun môi 3D hôm nay',
                pageName: 'Bảo Spa Fanpage',
                channel: 'facebook',
                lastMessageAt: new Date(Date.now() - 180000).toISOString(),
              },
            ],
          },
        });
      }
      if (p === '/work-management/inbox') {
        return route.fulfill({
          json: {
            unreadCount: 5,
            invitations: [],
            items: [
              {
                id: 'wn-qa-1',
                title: 'Cập nhật tiến độ chiến dịch Bảo Spa',
                body: 'Đã hoàn tất thiết kế mẫu Landing Page mới.',
                isRead: false,
                createdAt: new Date(Date.now() - 300000).toISOString(),
                actor: { id: 'u2', name: 'Minh Anh' },
              },
            ],
            nextCursor: null,
          },
        });
      }
      if (p === '/landing-pages/qa-hdr-zindex') {
        return route.fulfill({
          json: {
            id: 'qa-hdr-zindex',
            name: 'Bảo spa – Phun môi 3D',
            slug: 'bao-spa-phun-moi-3d',
            status: 'PUBLISHED',
            draftSpec,
            spec: draftSpec,
            versions: [],
          },
        });
      }
      if (p === '/landing-pages/qa-hdr-zindex/autosave') {
        return route.fulfill({
          json: {
            ok: true,
            clientRevision: 1,
            requestId: null,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      if (p.endsWith('/versions')) return route.fulfill({ json: { versions: [] } });
      if (p.endsWith('/forms')) return route.fulfill({ json: [] });
      return legacy.fixture(route);
    }
    if (
      u.origin !== origin ||
      u.pathname.startsWith('/socket.io/') ||
      !['GET', 'HEAD'].includes(req.method())
    ) {
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });

  const page = await ctx.newPage();
  const builderUrl = origin + '/landing-pages/builder/qa-hdr-zindex';
  await page.goto(builderUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-app-shell-header="1"]').waitFor({ state: 'visible', timeout: 25000 });
  await page.locator('[data-lp-compact-toolbar="1"]').waitFor({ state: 'visible', timeout: 25000 });
  await page.locator('[data-lp-inspector]').first().waitFor({ state: 'visible', timeout: 25000 });

  await runCase(
    'HDR-Z-01',
    'Header bar trong Builder có z-index cao hơn Builder Toolbar và Inspector Panel',
    { viewport: '1366x860', route: '/landing-pages/builder/qa-hdr-zindex', role: 'SUPER_ADMIN' },
    async () => {
      await step(
        'Kiểm tra computed z-index của Header wrapper, Topbar, Builder Toolbar và Inspector',
        { selectors: ['[data-app-shell-header="1"]', 'header', '[data-lp-compact-toolbar="1"]', '[data-lp-inspector-shell="1"]'] },
        {
          headerWrapperZ: 65,
          topbarZ: 65,
          toolbarZ: 60,
          inspectorZ: 56,
          headerAboveToolbarAndInspector: true,
        },
        async () =>
          page.evaluate(() => {
            const zOf = (sel) => {
              const el = document.querySelector(sel);
              return el ? Number(getComputedStyle(el).zIndex) || 0 : -1;
            };
            const headerWrapperZ = zOf('[data-app-shell-header="1"]');
            const topbarZ = zOf('[data-app-shell-header="1"] header');
            const toolbarZ = zOf('[data-lp-compact-toolbar="1"]');
            const inspectorZ = zOf('[data-lp-inspector-shell="1"]');
            return {
              headerWrapperZ,
              topbarZ,
              toolbarZ,
              inspectorZ,
              headerAboveToolbarAndInspector:
                headerWrapperZ > toolbarZ && topbarZ > toolbarZ && headerWrapperZ > inspectorZ,
            };
          }),
      );
    },
  );

  await runCase(
    'HDR-Z-02',
    'Bấm icon Avatar góc phải mở menu Quản trị viên hiển thị trên cùng (z-index 11000) và hit-test không bị THÊM THÀNH PHẦN hay Toolbar che',
    { trigger: 'avatar button góc phải', menuItem: 'Quản trị viên' },
    async () => {
      const avatarBtn = page
        .locator('[data-app-shell-header="1"] button')
        .filter({ hasText: 'PS' })
        .first();
      await avatarBtn.click();
      const adminItem = page.locator('[role="menuitem"]').filter({ hasText: /Quản trị viên|Admin/i }).first();
      await adminItem.waitFor({ state: 'visible', timeout: 10000 });
      await page.screenshot({ path: path.join(out, 'hdr-z-02-account-dropdown.png') });

      await step(
        'Menu Quản trị viên có z-index 11000, chồng lên vùng Toolbar/THÊM THÀNH PHẦN và nhận trực tiếp hit-test tại tâm nút',
        { menuItem: 'Quản trị viên', belowLayers: ['[data-lp-compact-toolbar="1"]', '[data-lp-inspector]'] },
        {
          dropdownZ: 11000,
          overlapsBelowChrome: true,
          hitMenuCenterInsideDropdown: true,
          hitAdminItemInsideDropdown: true,
        },
        async () =>
          page.evaluate(() => {
            const menu = document.querySelector('[role="menu"][data-state="open"]');
            const items = Array.from(document.querySelectorAll('[role="menuitem"]'));
            const admin = items.find((el) => /Quản trị viên|Admin/i.test(el.textContent || ''));
            const toolbar = document.querySelector('[data-lp-compact-toolbar="1"]');
            const inspector = document.querySelector('[data-lp-inspector]');
            if (!menu || !admin || !toolbar || !inspector) {
              return { missing: { menu: !!menu, admin: !!admin, toolbar: !!toolbar, inspector: !!inspector } };
            }
            const mr = menu.getBoundingClientRect();
            const ar = admin.getBoundingClientRect();
            const tr = toolbar.getBoundingClientRect();
            const ir = inspector.getBoundingClientRect();
            const overlapsToolbar =
              mr.bottom > tr.top && mr.top < tr.bottom && mr.right > tr.left && mr.left < tr.right;
            const overlapsInspector =
              mr.bottom > ir.top && mr.top < ir.bottom && mr.right > ir.left && mr.left < ir.right;
            const centerHit = document.elementFromPoint(mr.left + mr.width / 2, mr.top + mr.height / 2);
            const adminHit = document.elementFromPoint(ar.left + ar.width / 2, ar.top + ar.height / 2);
            return {
              dropdownZ: Number(getComputedStyle(menu).zIndex) || 0,
              overlapsBelowChrome: overlapsToolbar || overlapsInspector,
              hitMenuCenterInsideDropdown: Boolean(centerHit && menu.contains(centerHit)),
              hitAdminItemInsideDropdown: Boolean(adminHit && (admin === adminHit || admin.contains(adminHit))),
            };
          }),
      );

      await step(
        'Click thực tế vào mục Quản trị viên điều hướng sang /admin (không bị chặn bởi panel bên dưới)',
        { action: 'click Quản trị viên' },
        { navigatedToAdmin: true },
        async () => {
          await adminItem.click();
          await page.waitForFunction(
            () => window.location.pathname.startsWith('/admin') || window.__headerNavHref === '/admin',
            null,
            { timeout: 10000 },
          );
          const ok = await page.evaluate(
            () => window.location.pathname.startsWith('/admin') || window.__headerNavHref === '/admin',
          );
          return { navigatedToAdmin: ok };
        },
      );

      // Return to builder route for subsequent header icon checks
      await page.goto(builderUrl, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-lp-inspector]').first().waitFor({ state: 'visible', timeout: 25000 });
    },
  );

  await runCase(
    'HDR-Z-03',
    'Bấm icon Tin nhắn trên header hiển thị box tin nhắn trên cùng (z-index 11000)',
    { trigger: 'MessagesHeaderIcon', unreadCount: 12 },
    async () => {
      const msgBtn = page
        .locator('[data-app-shell-header="1"] button[aria-label*="Tin nhắn"], [data-app-shell-header="1"] button[aria-label*="Messages"]')
        .first();
      await msgBtn.waitFor({ state: 'visible', timeout: 10000 });
      await msgBtn.click();
      const menu = page.locator('[role="menu"][data-state="open"]').first();
      await menu.waitFor({ state: 'visible', timeout: 10000 });

      await step(
        'Box Tin nhắn có z-index 11000, đè lên vùng Toolbar/THÊM THÀNH PHẦN và hit-test tại tâm trúng chính box Tin nhắn',
        { expectedZIndex: 11000 },
        {
          dropdownZ: 11000,
          overlapsBelowChrome: true,
          hitInsideMessagesBox: true,
        },
        async () =>
          page.evaluate(() => {
            const m = document.querySelector('[role="menu"][data-state="open"]');
            const toolbar = document.querySelector('[data-lp-compact-toolbar="1"]');
            const inspector = document.querySelector('[data-lp-inspector]');
            if (!m || !toolbar || !inspector) return { missing: true };
            const mr = m.getBoundingClientRect();
            const tr = toolbar.getBoundingClientRect();
            const ir = inspector.getBoundingClientRect();
            const overlapsToolbar =
              mr.bottom > tr.top && mr.top < tr.bottom && mr.right > tr.left && mr.left < tr.right;
            const overlapsInspector =
              mr.bottom > ir.top && mr.top < ir.bottom && mr.right > ir.left && mr.left < ir.right;
            const hit = document.elementFromPoint(mr.left + mr.width / 2, mr.top + mr.height / 2);
            return {
              dropdownZ: Number(getComputedStyle(m).zIndex) || 0,
              overlapsBelowChrome: overlapsToolbar || overlapsInspector,
              hitInsideMessagesBox: Boolean(hit && m.contains(hit)),
            };
          }),
      );
      await page.keyboard.press('Escape');
    },
  );

  await runCase(
    'HDR-Z-04',
    'Bấm icon Chuông thông báo công việc trên header hiển thị popover trên cùng (z-index 11000)',
    { trigger: '[data-testid="header-work-notifications-bell"]', unreadCount: 5 },
    async () => {
      const bellBtn = page.locator('[data-testid="header-work-notifications-bell"]').first();
      await bellBtn.waitFor({ state: 'visible', timeout: 10000 });
      await bellBtn.click();
      const pop = page.locator('[data-slot="popover-content"][data-state="open"]').first();
      await pop.waitFor({ state: 'visible', timeout: 10000 });

      await step(
        'Popover Thông báo công việc có z-index 11000, đè lên vùng Toolbar/THÊM THÀNH PHẦN và hit-test trúng chính Popover',
        { expectedZIndex: 11000 },
        {
          popoverZ: 11000,
          overlapsBelowChrome: true,
          hitInsidePopover: true,
        },
        async () =>
          page.evaluate(() => {
            const p = document.querySelector('[data-slot="popover-content"][data-state="open"]');
            const toolbar = document.querySelector('[data-lp-compact-toolbar="1"]');
            const inspector = document.querySelector('[data-lp-inspector]');
            if (!p || !toolbar || !inspector) return { missing: true };
            const pr = p.getBoundingClientRect();
            const tr = toolbar.getBoundingClientRect();
            const ir = inspector.getBoundingClientRect();
            const overlapsToolbar =
              pr.bottom > tr.top && pr.top < tr.bottom && pr.right > tr.left && pr.left < tr.right;
            const overlapsInspector =
              pr.bottom > ir.top && pr.top < ir.bottom && pr.right > ir.left && pr.left < ir.right;
            const hit = document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2);
            return {
              popoverZ: Number(getComputedStyle(p).zIndex) || 0,
              overlapsBelowChrome: overlapsToolbar || overlapsInspector,
              hitInsidePopover: Boolean(hit && p.contains(hit)),
            };
          }),
      );
      await page.keyboard.press('Escape');
    },
  );

  await runCase(
    'HDR-Z-05',
    'Menu góc phải Header vẫn hiển thị trên cùng kể cả khi bên dưới có overlay tác vụ z-index 10050',
    { syntheticTaskOverlayZIndex: 10050 },
    async () => {
      await page.evaluate(() => {
        const blocker = document.createElement('div');
        blocker.id = 'qa-high-z-task-overlay';
        Object.assign(blocker.style, {
          position: 'fixed',
          top: '56px',
          right: '0px',
          width: '360px',
          height: '320px',
          zIndex: '10050',
          background: 'rgba(15, 23, 42, 0.95)',
        });
        document.body.appendChild(blocker);
      });
      try {
        const avatarBtn = page
          .locator('[data-app-shell-header="1"] button')
          .filter({ hasText: 'PS' })
          .first();
        await avatarBtn.click();
        const adminItem = page
          .locator('[role="menuitem"]')
          .filter({ hasText: /Quản trị viên|Admin/i })
          .first();
        await adminItem.waitFor({ state: 'visible', timeout: 10000 });

        await step(
          'Menu Quản trị viên (z-index 11000) vẫn nhận trực tiếp hit-test phía trên overlay z-index 10050',
          { blockerZ: 10050, expectedDropdownZ: 11000 },
          {
            dropdownZ: 11000,
            blockerZ: 10050,
            hitAdminAboveBlocker: true,
          },
          async () =>
            page.evaluate(() => {
              const menu = document.querySelector('[role="menu"][data-state="open"]');
              const blocker = document.getElementById('qa-high-z-task-overlay');
              const items = Array.from(document.querySelectorAll('[role="menuitem"]'));
              const admin = items.find((el) => /Quản trị viên|Admin/i.test(el.textContent || ''));
              if (!menu || !blocker || !admin) return { missing: true };
              const ar = admin.getBoundingClientRect();
              const hit = document.elementFromPoint(ar.left + ar.width / 2, ar.top + ar.height / 2);
              return {
                dropdownZ: Number(getComputedStyle(menu).zIndex) || 0,
                blockerZ: Number(getComputedStyle(blocker).zIndex) || 0,
                hitAdminAboveBlocker: Boolean(hit && (hit === admin || admin.contains(hit))),
              };
            }),
        );
        await page.keyboard.press('Escape');
      } finally {
        await page.evaluate(() => {
          document.getElementById('qa-high-z-task-overlay')?.remove();
        });
      }
    },
  );
};
