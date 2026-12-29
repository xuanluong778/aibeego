const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const id = process.argv[2];
const mode = process.argv.includes('--local') ? 'local' : 'candidate';
const cleanupOnly = process.argv.includes('--cleanup-only');
assert.match(id || '', /^[a-f0-9]{12}$/);

const out = path.join(root, 'tmp/test-lab', id);
fs.mkdirSync(out, { recursive: true });

const label = `aibeego.ecom-ui=${id}`;
const containerName = `ecom-ui-${id}`;
const networkName = `${containerName}-net`;

const pw = require(
  path.join(root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
);
const chrome = path.join(
  process.env.LOCALAPPDATA,
  'ms-playwright/chromium-1217/chrome-win64/chrome.exe',
);

const QR_SVG_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="#fff"/><rect x="16" y="16" width="44" height="44" fill="#111"/><rect x="100" y="16" width="44" height="44" fill="#111"/><rect x="16" y="100" width="44" height="44" fill="#111"/><rect x="76" y="76" width="36" height="36" fill="#111"/></svg>',
  );

let browser;
let origin = mode === 'local' ? 'http://localhost:8080' : '';
let beforeSource;
let beforeRuntime;
let failed = false;
const contexts = new Set();
const pageErrors = [];
const httpErrors = [];
const writes = [];

const { ts } = require('../../helpers/security-regression-harness.cjs');

function loadSharedCatalog() {
  const src = fs.readFileSync(
    path.join(root, 'packages/shared/src/subscription-catalog.ts'),
    'utf8',
  );
  const mod = { exports: {} };
  new Function(
    'exports',
    'require',
    'module',
    ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
  )(mod.exports, require, mod);
  return mod.exports.buildPlanCatalog().map((p) => ({
    ...p,
    id: p.code,
    creditGrant: p.creditsIncluded,
    entitlement: mod.exports.planDefinition(p.code),
    bonusMonths: mod.exports.planBonusMonths(p.code),
    totalUsageMonths: p.durationMonths + mod.exports.planBonusMonths(p.code),
  }));
}

async function step(title, input, expected, read) {
  let actual;
  try {
    actual = await read();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? e.message,
      status: 'FAILED',
    });
    throw e;
  }
}

async function testCase(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer:
        mode === 'local'
          ? 'Deployed DEV http://localhost:8080; zero website DB writes (authenticated flow uses isolated Playwright fixture)'
          : 'Isolated Next production candidate container; zero website DB writes',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e;
      for (const c of contexts) {
        for (const p of c.pages()) {
          await p.screenshot({ path: path.join(out, `failed-${caseId}.png`), fullPage: true }).catch(() => {});
        }
      }
    } finally {
      for (const c of contexts) {
        await c.close().catch(() => {});
        contexts.delete(c);
      }
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}

const catalogPlans = loadSharedCatalog();

async function openPublicContext(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, locale: 'vi-VN', reducedMotion: 'reduce' });
  contexts.add(ctx);
  await ctx.route('**/*', (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/socket.io/')) return route.abort();
    if (req.method() !== 'GET' && req.method() !== 'HEAD') {
      writes.push(`${req.method()} ${u.pathname}`);
      return route.abort();
    }
    if (mode === 'candidate' && u.pathname === '/api/v1/billing/plans') {
      return route.fulfill({ status: 200, json: catalogPlans });
    }
    if (u.origin === origin) return route.continue();
    return route.abort();
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => pageErrors.push(`${page.url()}: ${e.message}`));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('/api/v1/auth/me')) {
      httpErrors.push({ path: new URL(r.url()).pathname, status: r.status() });
    }
  });
  return { ctx, page };
}

async function openAuthenticatedPricingContext() {
  const pendingOrder = {
    id: 'order-fixture-1',
    code: 'MKTA123456',
    organizationId: '11111111-1111-4111-8111-11111111111a',
    planId: 'abg-basic-1m',
    kind: 'subscription',
    amountVnd: 399000,
    status: 'PENDING',
    statusLabel: 'Chờ thanh toán',
    transferContent: 'MKTA123456',
    bankCode: 'ACB',
    accountNumber: '7982468',
    accountName: 'CONG TY TNHH THE GIOI DIGI',
    qrUrl: QR_SVG_DATA_URI,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    paidAt: null,
    cancelledAt: null,
    reviewNote: null,
    createdAt: new Date().toISOString(),
    plan: {
      code: 'abg-basic-1m',
      name: 'Ai Bee Go Basic — 1 tháng',
      durationMonths: 1,
      priceVnd: 399000,
      bonusMonths: 0,
      totalUsageMonths: 1,
    },
  };

  let createdOrders = [];
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'vi-VN',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  contexts.add(ctx);
  await ctx.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' + btoa(JSON.stringify({ sub: 'qa', exp: Math.floor(Date.now() / 1000) + 3600 })) + '.fixture',
    );
    localStorage.setItem('maz.uiLocale', 'vi');
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
  });

  await ctx.route('**/*', (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      const apiPath = u.pathname.slice(7);
      if (apiPath === '/auth/me') {
        return route.fulfill({
          status: 200,
          json: {
            id: 'qa-user',
            name: 'Lưu Xuân Lượng QA',
            email: 'qa@marketingautoaz.com',
            role: 'OWNER',
            roleName: 'Chủ sở hữu',
            accountScope: 'ORG',
            permissions: [],
            organizationId: pendingOrder.organizationId,
            organization: { id: pendingOrder.organizationId, name: 'QA Spa', slug: 'qa-spa' },
          },
        });
      }
      if (apiPath === '/billing/plans') return route.fulfill({ status: 200, json: catalogPlans });
      if (apiPath === '/billing/subscription') {
        return route.fulfill({
          status: 200,
          json: {
            hasPlan: false,
            status: 'NONE',
            subscriptionStatus: 'NONE',
            isExpired: true,
            remainingDays: 0,
            daysRemaining: 0,
            trial: {
              enabled: true,
              eligible: true,
              activated: false,
              status: null,
              trialStartedAt: null,
              trialEndsAt: null,
              remainingMs: 0,
              remainingDays: 0,
              remainingHours: 0,
              warningWithin24h: false,
              allowedFeatures: ['content-marketing', 'auto-post'],
              trialDays: 3,
            },
          },
        });
      }
      if (apiPath === '/billing/entitlements') {
        return route.fulfill({
          status: 200,
          json: { tier: null, features: [], limits: null, monthlyCredits: 0, legacy: false, scheduled: [] },
        });
      }
      if (apiPath === '/billing/orders' && req.method() === 'GET') {
        return route.fulfill({ status: 200, json: createdOrders });
      }
      if (apiPath === '/billing/orders' && req.method() === 'POST') {
        createdOrders = [pendingOrder];
        return route.fulfill({ status: 201, json: pendingOrder });
      }
      if (apiPath === `/billing/orders/${pendingOrder.id}` && req.method() === 'GET') {
        return route.fulfill({ status: 200, json: pendingOrder });
      }
      if (apiPath === '/credits/balance') {
        return route.fulfill({
          status: 200,
          json: { balance: 0, reserved: 0, available: 0, lifetimeEarned: 0, lifetimeUsed: 0 },
        });
      }
      if (apiPath === '/credits/packages') {
        return route.fulfill({ status: 200, json: [] });
      }
      if (apiPath === '/work-workspaces/inbox') {
        return route.fulfill({
          status: 200,
          json: { unreadCount: 0, nextCursor: null, items: [], invitations: [] },
        });
      }
      if (apiPath === '/chatbot-cskh/inbox/unread-summary') {
        return route.fulfill({ status: 200, json: { unreadCount: 0, items: [] } });
      }
      if (apiPath === '/messages/unread-count' || apiPath === '/work-management/notifications/unread-count') {
        return route.fulfill({ status: 200, json: { count: 0 } });
      }
      return route.fulfill({
        status: 200,
        json: { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 },
      });
    }
    if (u.pathname.startsWith('/socket.io/')) return route.abort();
    if (u.origin === origin && (req.method() === 'GET' || req.method() === 'HEAD')) {
      return route.continue();
    }
    return route.abort();
  });

  const page = await ctx.newPage();
  page.on('pageerror', (e) => pageErrors.push(`${page.url()}: ${e.message}`));
  return { ctx, page };
}

(async () => {
  try {
    beforeSource = B.source();
    beforeRuntime = B.runtime();

    if (cleanupOnly) {
      const owned = B.docker(['ps', '-aq', '--filter', 'label=' + label]).split(/\s+/).filter(Boolean);
      if (owned.length) B.docker(['rm', '-f', ...owned]);
      const ownedNets = B.docker(['network', 'ls', '-q', '--filter', 'label=' + label])
        .split(/\s+/)
        .filter(Boolean);
      if (ownedNets.length) B.docker(['network', 'rm', ...ownedNets]);
      const rem = B.docker(['ps', '-aq', '--filter', 'label=' + label]);
      const remNets = B.docker(['network', 'ls', '-q', '--filter', 'label=' + label]);
      emit({
        type: 'cleanup',
        status: rem || remNets ? 'FAILED' : 'PASS',
        expected: { ownedContainers: '', ownedNetworks: '' },
        actual: { ownedContainers: rem, ownedNetworks: remNets },
      });
      process.exitCode = rem || remNets ? 1 : 0;
      return;
    }

    if (mode === 'candidate') {
      const cand = JSON.parse(
        fs.readFileSync(path.join(root, 'tmp/ecommerce-compliance-2026/web-candidate.json'), 'utf8'),
      );
      B.docker(['network', 'create', '--label', label, networkName]);
      const r = spawnSync(
        'docker',
        [
          'run',
          '-d',
          '--name',
          containerName,
          '--label',
          label,
          '--network',
          networkName,
          '-p',
          '127.0.0.1::3000',
          '-e',
          'API_INTERNAL_URL=http://127.0.0.1:9',
          cand.tag,
        ],
        { cwd: root, encoding: 'utf8', windowsHide: true },
      );
      assert.equal(r.status, 0, r.stderr || r.stdout);
      const portMap = B.docker(['port', containerName, '3000/tcp']);
      const port = Number(portMap.split(':').at(-1));
      assert(Number.isInteger(port) && port > 0);
      origin = `http://127.0.0.1:${port}`;
      let ready = false;
      for (let i = 0; i < 40; i++) {
        try {
          if ((await fetch(origin + '/login', { signal: AbortSignal.timeout(2000) })).status === 200) {
            ready = true;
            break;
          }
        } catch {
          /* wait */
        }
        await new Promise((res) => setTimeout(res, 400));
      }
      assert(ready, 'Candidate container failed to start');
    }

    emit({
      type: 'setup',
      status: 'PASS',
      expected: { dbWrites: 0 },
      actual: { dbWrites: 0, mode, origin },
    });

    browser = await pw.chromium.launch({ executablePath: chrome, headless: true });

    await testCase(
      'ECOM-01',
      'Định danh pháp lý CÔNG TY TNHH THẾ GIỚI DIGI tại Footer và các trang liên quan',
      {
        routes: [
          '/',
          '/pricing',
          '/terms',
          '/privacy',
          '/payment-policy',
          '/service-delivery-policy',
          '/refund-policy',
          '/complaint-policy',
          '/facebook-integration',
          '/facebook/data-deletion',
          '/login',
          '/register',
        ],
      },
      async () => {
        const routes = [
          '/',
          '/pricing',
          '/terms',
          '/privacy',
          '/payment-policy',
          '/service-delivery-policy',
          '/refund-policy',
          '/complaint-policy',
          '/facebook-integration',
          '/facebook/data-deletion',
          '/login',
          '/register',
        ];
        const { page } = await openPublicContext();
        const summary = [];
        for (const r of routes) {
          const resp = await page.goto(origin + r, { waitUntil: 'networkidle' });
          const info = await page.evaluate(() => {
            const text = document.body.innerText || '';
            const footer = document.querySelector('footer');
            const fText = footer?.innerText || '';
            const hasTel = Boolean(footer?.querySelector('a[href="tel:0976086500"]'));
            const hasMail = Boolean(
              footer?.querySelector('a[href="mailto:thegioimarketingdigi@gmail.com"]'),
            );
            return {
              pathname: location.pathname,
              hasCompany: text.includes('CÔNG TY TNHH THẾ GIỚI DIGI'),
              hasTax: text.includes('0319164563'),
              footerOk:
                fText.includes('CÔNG TY TNHH THẾ GIỚI DIGI') &&
                fText.includes('0319164563') &&
                fText.includes('LƯU XUÂN LƯỢNG') &&
                fText.includes('134/93 Lý Chính Thắng') &&
                fText.includes('0976 086 500') &&
                fText.includes('thegioimarketingdigi@gmail.com') &&
                hasTel &&
                hasMail,
              hasPlaceholder: /\bTODO\b|\bXXX\b|\[Điền sau\]/i.test(text),
            };
          });
          summary.push({ route: r, status: resp?.status(), ...info });
        }
        await step(
          'Mọi route công khai đều hiển thị đầy đủ pháp nhân & không chứa placeholder',
          { count: routes.length },
          routes.map((r) => ({
            route: r,
            status: 200,
            pathname: r,
            hasCompany: true,
            hasTax: true,
            footerOk: true,
            hasPlaceholder: false,
          })),
          () => summary,
        );
      },
    );

    await testCase(
      'ECOM-02',
      '8 nhóm nội dung chính sách bắt buộc truy cập công khai không cần đăng nhập',
      {
        routes: ['/terms', '/terms-of-use', '/privacy', '/privacy-policy', '/payment-policy', '/service-delivery-policy', '/refund-policy', '/complaint-policy'],
      },
      async () => {
        const { page } = await openPublicContext();
        const checks = [
          { path: '/terms', finalPath: '/terms', mustContain: ['kinh doanh trực tiếp', 'giao kết hợp đồng', '122/2025/QH15'] },
          { path: '/terms-of-use', finalPath: '/terms', mustContain: ['Điều khoản dịch vụ'] },
          { path: '/privacy', finalPath: '/privacy', mustContain: ['AES-256-GCM', 'thời gian lưu trữ', 'khiếu nại'] },
          { path: '/privacy-policy', finalPath: '/privacy', mustContain: ['Chính sách bảo mật'] },
          { path: '/payment-policy', finalPath: '/payment-policy', mustContain: ['CONG TY TNHH THE GIOI DIGI', 'ACB', '30 phút', 'hóa đơn điện tử'] },
          { path: '/service-delivery-policy', finalPath: '/service-delivery-policy', mustContain: ['0 VNĐ', '5–60 giây', 'Điều 9 Nghị định 248/2026/NĐ-CP', 'gia hạn', 'Hủy đơn'] },
          { path: '/refund-policy', finalPath: '/refund-policy', mustContain: ['100%', 'AI Credit', '5–7 ngày làm việc'] },
          { path: '/complaint-policy', finalPath: '/complaint-policy', mustContain: ['24 giờ làm việc', '1 – 3 ngày làm việc', '5 – 7 ngày làm việc', '15 ngày làm việc', 'Thành phố Hồ Chí Minh'] },
        ];
        const actual = [];
        for (const c of checks) {
          const resp = await page.goto(origin + c.path, { waitUntil: 'networkidle' });
          const res = await page.evaluate((needles) => {
            const text = document.body.innerText || '';
            return {
              finalPath: location.pathname,
              hasH1: Boolean(document.querySelector('h1')?.textContent?.trim()),
              hasToc: document.querySelectorAll('nav a[href^="#"]').length >= 4,
              hasCompanyCard: Boolean(document.querySelector('[data-legal-company-card="1"]')),
              hasFooter: Boolean(document.querySelector('[data-legal-footer="1"]')),
              missing: needles.filter((n) => !text.toLowerCase().includes(n.toLowerCase())),
            };
          }, c.mustContain);
          actual.push({ route: c.path, httpOk: (resp?.status() || 0) === 200, ...res });
        }
        await step(
          'Tất cả trang chính sách trả 200/redirect hợp lệ, không về /login và đủ nội dung luật định',
          { routes: checks.map((c) => c.path) },
          checks.map((c) => ({
            route: c.path,
            httpOk: true,
            finalPath: c.finalPath,
            hasH1: true,
            hasToc: true,
            hasCompanyCard: true,
            hasFooter: true,
            missing: [],
          })),
          () => actual,
        );
      },
    );

    await testCase(
      'ECOM-03',
      'Bảng giá công khai /pricing, AI Credit, quy trình mua gói, VietQR, lịch sử đơn & /register',
      { guestPricing: true, authCheckout: true, registerNotice: true },
      async () => {
        const { page } = await openPublicContext();
        await page.goto(origin + '/pricing', { waitUntil: 'networkidle' });
        await page.locator('[data-plan-tier="BASIC"]').waitFor();

        const pricesByTerm = {};
        for (const [label, key] of [
          ['1 tháng', '1m'],
          ['6 tháng', '6m'],
          ['12 tháng · Tiết kiệm 2 tháng', '12m'],
        ]) {
          await page.getByRole('button', { name: label, exact: true }).click();
          pricesByTerm[key] = await Promise.all(
            ['BASIC', 'PRO', 'VIP'].map((t) =>
              page.locator(`[data-plan-tier="${t}"] [data-plan-price]`).innerText(),
            ),
          );
        }

        await page.getByRole('checkbox', { name: 'Chỉ xem điểm khác biệt' }).uncheck();
        const guestSummary = await page.evaluate(() => {
          const text = document.body.innerText || '';
          return {
            path: location.pathname,
            hasCredits:
              text.includes('99.000') &&
              text.includes('249.000') &&
              text.includes('699.000') &&
              Boolean(document.querySelector('[data-credit-packages-section="1"]')),
            hasWorkflowAndSupport:
              Boolean(document.querySelector('[data-pricing-workflow-support="1"]')) &&
              text.includes('0 VNĐ') &&
              text.includes('0976 086 500') &&
              text.includes('thegioimarketingdigi@gmail.com'),
            hasFooter: Boolean(document.querySelector('[data-legal-footer="1"]')),
            compareRows: document.querySelectorAll('[data-compare-row]').length,
          };
        });

        await step(
          'Khách chưa đăng nhập xem đủ 3 gói, đổi kỳ 1/6/12 tháng, gói AI Credit, quy trình 4 bước & hỗ trợ',
          { unauthenticated: true },
          {
            path: '/pricing',
            hasCredits: true,
            hasWorkflowAndSupport: true,
            hasFooter: true,
            compareRowsGt20: true,
            term1mHas: ['399.000', '800.000', '1.799.000'],
            term6mHas: ['2.394.000', '4.800.000', '10.794.000'],
            term12mHas: ['3.990.000', '8.000.000', '17.990.000'],
          },
          () => ({
            path: guestSummary.path,
            hasCredits: guestSummary.hasCredits,
            hasWorkflowAndSupport: guestSummary.hasWorkflowAndSupport,
            hasFooter: guestSummary.hasFooter,
            compareRowsGt20: guestSummary.compareRows > 20,
            term1mHas: ['399.000', '800.000', '1.799.000'].filter((x, i) =>
              pricesByTerm['1m'][i].includes(x),
            ),
            term6mHas: ['2.394.000', '4.800.000', '10.794.000'].filter((x, i) =>
              pricesByTerm['6m'][i].includes(x),
            ),
            term12mHas: ['3.990.000', '8.000.000', '17.990.000'].filter((x, i) =>
              pricesByTerm['12m'][i].includes(x),
            ),
          }),
        );

        await page.locator('[data-plan-tier="BASIC"]').getByRole('button', { name: 'Chọn Basic', exact: true }).click();
        await page.waitForURL((u) => u.pathname === '/login' && u.searchParams.get('next') === '/pricing');
        await step('Bấm Chọn Basic điều hướng sang /login?next=/pricing', {}, '/login?next=/pricing', async () =>
          page.evaluate(() => {
            const u = new URL(location.href);
            return u.pathname + '?next=' + u.searchParams.get('next');
          }),
        );

        await page.goto(origin + '/register', { waitUntil: 'networkidle' });
        await step(
          'Trang /register hiển thị thông báo đồng ý Điều khoản & Bảo mật + LegalFooter',
          { route: '/register' },
          { hasNotice: true, hasTermsLink: true, hasPrivacyLink: true, hasFooter: true },
          () =>
            page.evaluate(() => ({
              hasNotice: Boolean(document.querySelector('[data-register-legal-notice="1"]')),
              hasTermsLink: Boolean(
                document.querySelector('[data-register-legal-notice="1"] a[href="/terms"]'),
              ),
              hasPrivacyLink: Boolean(
                document.querySelector('[data-register-legal-notice="1"] a[href="/privacy"]'),
              ),
              hasFooter: Boolean(document.querySelector('[data-legal-footer="1"]')),
            })),
        );

        const { page: authPage } = await openAuthenticatedPricingContext();
        await authPage.goto(origin + '/pricing', { waitUntil: 'domcontentloaded' });
        await authPage.locator('[data-plan-tier="BASIC"]').waitFor({ timeout: 25000 });
        await authPage
          .locator('[data-plan-tier="BASIC"]')
          .getByRole('button', { name: 'Chọn Basic', exact: true })
          .click();
        await authPage.getByRole('dialog').waitFor();
        await authPage.locator('img[alt="VietQR"]').waitFor();
        await authPage
          .locator('[data-pricing-orders-history="1"] [data-order-code="MKTA123456"]')
          .waitFor();
        const modalInfo = await authPage.evaluate(() => {
          const dlg = document.querySelector('[role="dialog"]');
          const text = dlg?.innerText || '';
          return {
            inAppShell: Boolean(document.querySelector('[data-testid="main-app-sidebar"]')),
            hasQr: Boolean(dlg?.querySelector('img[alt="VietQR"]')),
            hasCode: text.includes('MKTA123456'),
            hasAccount: text.includes('CONG TY TNHH THE GIOI DIGI') && text.includes('7982468') && text.includes('ACB'),
            hasCancelBtn: Boolean(
              [...(dlg?.querySelectorAll('button') || [])].find((b) =>
                b.textContent?.includes('Hủy đơn'),
              ),
            ),
            hasPolicyLinks: Boolean(dlg?.querySelector('[data-payment-legal-links="1"]')),
            hasOrderInHistory: Boolean(
              document.querySelector('[data-pricing-orders-history="1"] [data-order-code="MKTA123456"]'),
            ),
          };
        });
        await step(
          'Người dùng đã đăng nhập thấy AppShell, modal VietQR, liên kết chính sách & lịch sử đơn',
          { orderCode: 'MKTA123456' },
          {
            inAppShell: true,
            hasQr: true,
            hasCode: true,
            hasAccount: true,
            hasCancelBtn: true,
            hasPolicyLinks: true,
            hasOrderInHistory: true,
          },
          () => modalInfo,
        );
      },
    );

    await testCase(
      'ECOM-04',
      'Tương thích Desktop & Mobile (1440px, 768px, 390px, 320px)',
      { widths: [1440, 768, 390, 320] },
      async () => {
        const routes = [
          '/',
          '/pricing',
          '/terms',
          '/privacy',
          '/payment-policy',
          '/service-delivery-policy',
          '/refund-policy',
          '/complaint-policy',
          '/register',
        ];
        const results = [];
        for (const width of [1440, 768, 390, 320]) {
          const { ctx, page } = await openPublicContext({ width, height: 900 });
          try {
            for (const r of routes) {
              await page.goto(origin + r, { waitUntil: 'networkidle' });
              const check = await page.evaluate((w) => {
                const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
                let tableScrollOk = true;
                if (location.pathname === '/pricing') {
                  const region = document.querySelector('[role="region"][aria-label*="Basic, Pro, VIP"]');
                  tableScrollOk = Boolean(region) && document.documentElement.scrollWidth <= window.innerWidth + 2;
                }
                let tocUsable = true;
                if (
                  ['/terms', '/privacy', '/payment-policy', '/service-delivery-policy', '/refund-policy', '/complaint-policy'].includes(
                    location.pathname,
                  )
                ) {
                  tocUsable =
                    w >= 1024
                      ? document.querySelectorAll('aside nav a[href^="#"]').length >= 4
                      : Boolean(document.querySelector('details summary'));
                }
                return { overflow, tableScrollOk, tocUsable };
              }, width);
              results.push({ width, route: r, ...check });
              if (r === '/pricing' && (width === 1440 || width === 390)) {
                await page.screenshot({
                  path: path.join(out, width === 1440 ? 'desktop.png' : 'mobile.png'),
                  fullPage: true,
                });
              }
            }
          } finally {
            await ctx.close();
            contexts.delete(ctx);
          }
        }
        await step(
          'Không tràn ngang, mục lục & bảng so sánh responsive trên 1440/768/390/320px',
          { viewports: [1440, 768, 390, 320] },
          [],
          () => results.filter((x) => x.overflow || !x.tableScrollOk || !x.tocUsable),
        );
        await step(
          'Không phát sinh pageerror, lỗi HTTP >= 400 hay request ghi trái phép',
          {},
          { pageErrors: [], httpErrors: [], writes: [] },
          () => ({ pageErrors, httpErrors, writes }),
        );
      },
    );

    await testCase(
      'ECOM-05',
      'Vị trí xác nhận thông báo TMĐT tại Footer mặc định ẩn (chỉ kích hoạt khi có xác nhận chính thức)',
      { routes: ['/', '/pricing', '/terms', '/login'] },
      async () => {
        const { page } = await openPublicContext();
        const slots = [];
        for (const r of ['/', '/pricing', '/terms', '/login']) {
          await page.goto(origin + r, { waitUntil: 'networkidle' });
          const slot = page.locator('[data-ecommerce-notice-slot="footer"]');
          slots.push({
            route: r,
            count: await slot.count(),
            enabledAttr: await slot.getAttribute('data-enabled'),
            visible: await slot.isVisible(),
            bodyHasNoticeBadgeText: await page.evaluate(() =>
              (document.body.innerText || '').includes('Đã thông báo Thương mại điện tử'),
            ),
          });
        }
        await step(
          'Slot neo ở Footer có data-enabled="false" và hoàn toàn ẩn trên mọi trang',
          {},
          ['/', '/pricing', '/terms', '/login'].map((r) => ({
            route: r,
            count: 1,
            enabledAttr: 'false',
            visible: false,
            bodyHasNoticeBadgeText: false,
          })),
          () => slots,
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const problems = [];
    for (const c of contexts) {
      try {
        await c.close();
      } catch (e) {
        problems.push(e.message);
      }
    }
    contexts.clear();
    try {
      await browser?.close();
    } catch (e) {
      problems.push(e.message);
    }
    try {
      const owned = B.docker(['ps', '-aq', '--filter', 'label=' + label])
        .split(/\s+/)
        .filter(Boolean);
      if (owned.length) B.docker(['rm', '-f', ...owned]);
      const ownedNets = B.docker(['network', 'ls', '-q', '--filter', 'label=' + label])
        .split(/\s+/)
        .filter(Boolean);
      if (ownedNets.length) B.docker(['network', 'rm', ...ownedNets]);
    } catch (e) {
      problems.push(e.message);
    }
    const ownedLeft = B.docker(['ps', '-aq', '--filter', 'label=' + label]);
    const ownedNetsLeft = B.docker(['network', 'ls', '-q', '--filter', 'label=' + label]);
    const actual = {
      contexts: contexts.size,
      ownedContainers: ownedLeft,
      ownedNetworks: ownedNetsLeft,
      sourceUnchanged: JSON.stringify(beforeSource) === JSON.stringify(B.source()),
      runtimeUnchanged: JSON.stringify(beforeRuntime) === JSON.stringify(B.runtime()),
      problems,
    };
    fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify(actual, null, 2));
    const pass =
      actual.contexts === 0 &&
      !actual.ownedContainers &&
      !actual.ownedNetworks &&
      actual.sourceUnchanged &&
      actual.runtimeUnchanged &&
      problems.length === 0;
    emit({
      type: 'cleanup',
      status: pass ? 'PASS' : 'FAILED',
      expected: {
        contexts: 0,
        ownedContainers: '',
        ownedNetworks: '',
        sourceUnchanged: true,
        runtimeUnchanged: true,
        problems: [],
      },
      actual,
    });
    if (!pass) failed = true;
    process.exitCode = failed ? 1 : 0;
  }
})();

async function locationString(page) {
  return page.evaluate(() => location.pathname + location.search);
}
