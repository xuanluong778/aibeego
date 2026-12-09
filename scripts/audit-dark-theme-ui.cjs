/* Read-only fixture audit. No real API data is read or changed. */
const fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require(process.env.BG_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.THEME_QA_BASE_URL || 'http://localhost:8080';
const out = path.resolve(process.env.THEME_QA_OUTPUT || 'tmp/dark-theme-20261208');
const stage = process.env.THEME_QA_STAGE || 'baseline';
const only = process.env.THEME_QA_ONLY?.split(',');
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((item) =>
      item.isDirectory() ? walk(path.join(dir, item.name)) : [path.join(dir, item.name)],
    );
const app = path.resolve('apps/web/src/app/(app)');
const routes = walk(app)
  .filter((file) => file.endsWith(path.sep + 'page.tsx') && !file.includes('['))
  .map(
    (file) =>
      '/' + path.relative(app, path.dirname(file)).split(path.sep).filter(Boolean).join('/'),
  );
const content = ['ad', 'advanced', 'personal', 'facebook-check', 'video-transcript'].map(
  (section) => '/content?tab=create&section=' + section,
);
const navigation = [...fs.readFileSync('apps/web/src/config/navigation.ts','utf8').matchAll(/href:\s*['"]([^'"]+\?[^'"]+)['"]/g)].map(match=>match[1]);
content.push(
  ...['library', 'auto-post', 'schedule', 'channels'].map((tab) => '/content?tab=' + tab),
);
const urls = [
  ...new Set([...routes, ...content, ...navigation, '/login', '/register', '/', '/privacy', '/terms']),
].filter((route) => !only || only.some((prefix) => route.startsWith(prefix)));
const user = {
  id: 'theme-qa-user',
  email: 'qa@example.invalid',
  name: 'Kiểm tra giao diện',
  role: 'SUPER_ADMIN',
  roleName: 'Super Admin',
  organizationId: 'theme-qa-org',
  organization: { id: 'theme-qa-org', name: 'Ai Bee Go', slug: 'qa' },
  employee: null,
  uiLocale: 'vi',
};
const empty = { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
async function fixture(route) {
  const req = route.request(),
    p = new URL(req.url()).pathname;
  let data = empty;
  if (p.endsWith('/auth/me')) data = user;
  else if (p.endsWith('/content-marketing/status'))
    data = { aiConfigured: true, model: 'gpt-4o-mini' };
  else if (p.endsWith('/admin/subscriptions'))
    data = { plans: [], subscriptions: [], organizations: [], items: [] };
  else if (p.includes('/admin/billing/')) data = empty;
  else if (p.endsWith('/rag-kb/zalo-oas')) data = [];
  else if (/\/(zalo\/connections|leads\/assignment-rules|leads\/pipeline-stages|integrations)$/.test(p)) data=[];
  else if (/\/(rag-kb|hrm\/departments|hrm\/shift-policies|work-management\/notifications)$/.test(p)) data=[];
  else if (
    /\/(automation\/(flows|channel-connections)|messaging-identities|zalo-marketing\/(oa|templates)|sales\/categories|chatbot-cskh\/(knowledge|leads))$/.test(
      p,
    )
  )
    data = [];
  else if (p.endsWith('/work-management/dashboard'))
    data = {
      summary: { inProgress: 0, completed: 0, overdue: 0, total: 0 },
      byStatus: [],
      byProject: [],
      byEmployee: [],
      byPriority: [],
      groups: [],
      items: [],
    };
  else if (p.endsWith('/work-management/my-work'))
    data = {
      today: '2026-12-08',
      timezone: 'Asia/Ho_Chi_Minh',
      buckets: {
        today: [],
        overdue: [],
        upcoming: [],
        assigned: [],
        pendingReview: [],
        review: [],
        noDeadline: [],
        completed: [],
      },
      counts: { today: 0, overdue: 0, upcoming: 0 },
    };
  else if (p.endsWith('/sales/stock/alerts'))
    data = {
      counts: {
        lowStock: 0,
        outOfStock: 0,
        expiringSoon: 0,
        expired: 0,
        expiring7: 0,
        expiring30: 0,
        expiring60: 0,
      },
      lowStock: [],
      outOfStock: [],
      expiringSoon: [],
      expired: [],
      negativeStock: [],
      expiring7: [],
      expiring30: [],
      expiring60: [],
    };
  else if (p.endsWith('/sales/stock/reconcile'))
    data = { ok: true, counts: { mismatches: 0 }, mismatches: [] };
  else if (p.endsWith('/sales/reports/summary'))
    data = {
      summary: { revenue: 0, profit: 0, orders: 0 },
      revenue: 0,
      totalOrders: 0,
      totalRevenue: 0,
      byDay: [],
      topProducts: [],
    };
  else if (p.endsWith('/landing-pages/analytics'))
    data = {
      metrics: {
        pageViews: 0,
        uniqueVisitors: 0,
        ctaClicks: 0,
        formStarts: 0,
        formSubmits: 0,
        leads: 0,
        conversionRate: 0,
        bookingsOrSales: 0,
      },
      byDevice: [],
      byUtm: [],
      viewsByDay: [],
      ctaByBlock: [],
      formByBlock: [],
    };
  else if (p.endsWith('/landing-pages/domains'))
    data = {
      items: [],
      architecture: {
        platformReady: false,
        message: 'Dữ liệu kiểm thử',
        platformBaseDomain: 'example.invalid',
      },
      pages: [],
    };
  else if (p.endsWith('/auto-post/facebook/status') || p.endsWith('/auto-post/status'))
    data = { connected: false, hasConnection: false, pages: [], accounts: [], selectedPages: [] };
  else if (
    /\/(admin\/credit-costs|appointments\/calendar|appointments\/services|organizations\/branches|leads\/alerts\/stale|leads\/saved-views|marketing\/lead-sources|chatbot-cskh\/bots|chatbot-cskh\/channels|chatbot-cskh\/inbox\/channel-options|chatbot-cskh\/facebook\/pages|rag-kb\/chatbots|credits\/packages|credits\/pricing|billing\/plans|billing\/orders|funnel-builder\/recommendations|work-management\/projects|work-workspaces\/projects)$/.test(
      p,
    )
  )
    data = [];
  else if (p.endsWith('/leads/kanban'))
    data = { NEW: [], CONTACTED: [], BOOKED: [], VISITED: [], PURCHASED: [], LOST: [] };
  else if (p.endsWith('/leads/pipeline-counts'))
    data = { NEW: 0, CONTACTED: 0, BOOKED: 0, VISITED: 0, PURCHASED: 0 };
  else if (/subscription/.test(p))
    data = {
      hasPlan: true,
      isExpired: false,
      status: 'ACTIVE',
      subscriptionStatus: 'ACTIVE',
      remainingDays: 281,
      plan: { code: 'VIP', name: 'VIP' },
    };
  else if (/entitlements/.test(p)) data = { features: [], limits: {}, planCode: 'VIP' };
  else if (/balance/.test(p)) data = { balance: 237 };
  else if (/unread/.test(p)) data = { count: 0, unreadCount: 0 };
  else if (/ai.*status|ai.*config|ai.*health/.test(p))
    data = { ready: true, available: true, model: 'gpt-4o-mini', configured: true };
  else if (/channels\/capabilities/.test(p))
    data = { channels: [], facebook: { available: true }, zalo: { available: false } };
  else if (/permissions$/.test(p)) data = [];
  else if (/dashboard\/stats/.test(p))
    data = {
      leads: 0,
      customers: 0,
      appointments: 0,
      revenue: 0,
      totalLeads: 0,
      totalCustomers: 0,
      totalRevenue: 0,
      activeCampaigns: 0,
    };
  else if (/work-management\/.*(summary|stats)/.test(p))
    data = { total: 0, completed: 0, inProgress: 0, overdue: 0, items: [], tasks: [] };
  else if (/templates\/categories|products\/categories|content.*options/.test(p)) data = [];
  await route.fulfill({ status: 200, json: data });
}
async function inspect(page) {
  return page.evaluate(() => {
    const preserved = (el) =>
      el.closest(
        '[data-theme-preserve],[data-lp-canvas-root],[data-lp-public-root],[data-email-preview]',
      );
    const rgb = (s) => {
      const a = (s.match(/[\d.]+/g) || []).map(Number);
      return a.length >= 3 ? [a[0] / 255, a[1] / 255, a[2] / 255, a[3] ?? 1] : [0, 0, 0, 0];
    };
    const lum = (a) => {
      const b = a.slice(0, 3).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * b[0] + 0.7152 * b[1] + 0.0722 * b[2];
    };
    const list = [...document.querySelectorAll('body *')].filter((el) => {
      const r = el.getBoundingClientRect(),
        s = getComputedStyle(el);
      return (
        r.width > 0 &&
        r.height > 0 &&
        s.visibility !== 'hidden' &&
        !preserved(el) &&
        !el.closest('svg,canvas,iframe')
      );
    });
    const light = list.filter((el) => {
      const s = getComputedStyle(el),
        b = rgb(s.backgroundColor),
        r = el.getBoundingClientRect();
      // Provider logos are image content, including Google's small white G tile.
      if (el.querySelector('svg') && !el.textContent.trim() && r.width*r.height < 2000) return false;
      return (
        b[3] > 0.8 &&
        lum(b) > 0.65 &&
        r.width * r.height > 700 &&
        !el.matches('img,video,input[type=color]')
      );
    });
    const low = [];
    for (const el of list) {
      if (
        ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ||
        el.closest('[disabled],[aria-disabled=true]')
      )
        continue;
      const s = getComputedStyle(el);
      if (Number(s.opacity) < 0.85) continue;
      let bg = [0, 0, 0, 0],
        anc = el;
      while (anc) {
        const c = rgb(getComputedStyle(anc).backgroundColor);
        bg = [
          bg[0] * bg[3] + c[0] * c[3] * (1 - bg[3]),
          bg[1] * bg[3] + c[1] * c[3] * (1 - bg[3]),
          bg[2] * bg[3] + c[2] * c[3] * (1 - bg[3]),
          bg[3] + c[3] * (1 - bg[3]),
        ];
        if (bg[3] > 0.99) break;
        anc = anc.parentElement;
      }
      if (bg[3] < 0.99) continue;
      const fg = rgb(
        s.webkitTextFillColor === 'currentcolor' ? s.color : s.webkitTextFillColor || s.color,
      );
      const mixed = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
      const ratio = (Math.max(lum(mixed), lum(bg)) + 0.05) / (Math.min(lum(mixed), lum(bg)) + 0.05);
      const size = parseFloat(s.fontSize),
        large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
      if (ratio < (large ? 3 : 4.5))
        low.push({
          text: el.textContent.trim().slice(0, 70),
          class: el.className,
          ratio: Math.round(ratio * 100) / 100,
          color: s.color,
          fill: s.webkitTextFillColor,
          background: getComputedStyle(el).backgroundColor,
        });
    }
    return {
      title: document.querySelector('main h1,h1')?.textContent || '',
      lightSurfaces: light
        .map((el) => ({
          tag: el.tagName,
          class: el.className,
          color: getComputedStyle(el).backgroundColor,
          text: el.textContent?.trim().slice(0, 70),
        }))
        .slice(0, 25),
      lightCount: light.length,
      lowContrast: low.slice(0, 25),
      lowCount: low.length,
      bodyOverflow: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });
}
async function run() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.BG_BROWSER_CHANNEL || 'msedge',
  });
  const results = [];
  const queue = [...urls];
  async function worker() {
    while (queue.length) {
      const url = queue.shift();
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      const page = await context.newPage();
      const errors = [],
        requests = [];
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
      await context.addInitScript(
        ({ token }) => {
          localStorage.setItem('ms_access_token', token);
          localStorage.setItem('aibeego.sidebar.collapsed:theme-qa-user', '1');
        },
        { token },
      );
      await page.route('**/api/v1/**', (route) => {
        requests.push(new URL(route.request().url()).pathname);
        return fixture(route);
      });
      await page.route('**/socket.io/**', (route) => route.abort());
      page.on('pageerror', (error) => errors.push(error.message));
      try {
        await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 7000 }).catch(() => {});
        await page.evaluate(
          () =>
            new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
        if (url.startsWith('/content') || url === '/ai') {
          if (!url.includes('tab=') || url.includes('tab=create'))
            await page
              .locator('.content-create-tab')
              .waitFor({ timeout: 15000 })
              .catch(() => {});
          if (!url.includes('section=') || url.includes('section=ad'))
            await page
              .locator('.content-create-tab input')
              .first()
              .waitFor({ timeout: 15000 })
              .catch(() => {});
        }
      if (url.startsWith('/settings?') || url === '/knowledge-base')
          await page
            .getByRole('tab')
            .first()
            .waitFor({ timeout: 15000 })
            .catch(() => {});
        await page
          .locator('main h1,main h2,main h3,h1')
          .first()
          .waitFor({ timeout: 10000 })
          .catch(() => {});
        await page.evaluate(() => document.fonts.ready);
        const data = await inspect(page);
        results.push({
          url,
          actual: new URL(page.url()).pathname,
          ...data,
          errors,
          requests: [...new Set(requests)],
        });
        if (
          [
            '/content?tab=create&section=ad',
            '/content?tab=create&section=advanced',
            '/pricing',
            '/customers',
            '/overview',
            '/settings',
            '/login',
          ].includes(url)
        )
          await page.screenshot({
            path: path.join(out, stage + '-' + url.replace(/[^a-z0-9]/gi, '-') + '.png'),
            fullPage: true,
          });
      } catch (error) {
        results.push({ url, errors: [...errors, error.message], requests: [...new Set(requests)] });
      }
      await context.close();
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  await browser.close();
  results.sort((a, b) => a.url.localeCompare(b.url));
  fs.writeFileSync(path.join(out, stage + '-audit.json'), JSON.stringify(results, null, 2));
  console.log(
    JSON.stringify(
      {
        stage,
        routes: results.length,
        lightSurfaces: results.reduce((n, p) => n + (p.lightCount || 0), 0),
        lowContrast: results.reduce((n, p) => n + (p.lowCount || 0), 0),
        fixtureErrors: results
          .filter((p) => p.errors.length)
          .map((p) => ({ url: p.url, errors: p.errors })),
        lightRoutes: results
          .filter((p) => p.lightCount)
          .map((p) => ({ url: p.url, count: p.lightCount })),
      },
      null,
      2,
    ),
  );
}
module.exports = { fixture, inspect, user };
if (require.main === module)
  run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
