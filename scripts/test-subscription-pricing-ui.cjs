// Real pricing component with synthetic billing hooks; no live checkout or customer account.
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { chromium } = require(process.env.LP_PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..'),
  web = path.join(root, 'apps/web'),
  dir = path.join(root, 'tmp/subscription-pricing-ui');
const esbuild = require(
  path.join(
    root,
    'node_modules/.pnpm',
    fs.readdirSync(path.join(root, 'node_modules/.pnpm')).find((p) => p.startsWith('esbuild@')),
    'node_modules/esbuild',
  ),
);
const {
  buildPlanCatalog,
  planDefinition,
  planBonusMonths,
} = require('../packages/shared/dist/subscription-catalog');
async function main() {
  fs.mkdirSync(dir, { recursive: true });
  const write = (name, text) => fs.writeFileSync(path.join(dir, name), text);
  const plans = buildPlanCatalog().map((plan) => ({
    ...plan,
    id: plan.code,
    entitlement: planDefinition(plan.code),
    bonusMonths: planBonusMonths(plan.code),
    totalUsageMonths: plan.durationMonths + planBonusMonths(plan.code),
  }));
  write(
    'billing.ts',
    `const plans=${JSON.stringify(plans)};
    export const useBillingPlans=()=>({data:plans,isLoading:false,isError:false});
    export const useCurrentSubscription=()=>({data:null});export const usePlanEntitlements=()=>({data:null});
    export const usePaymentOrder=()=>({data:null,isLoading:false});
    export const useActivateTrial=()=>({isPending:false});export const useCancelPaymentOrder=()=>({isPending:false});
    export const useCreatePaymentOrder=()=>({isPending:false,mutateAsync:async(code)=>{window.selectedPlan=code;return{id:'fixture-order'}}});`,
  );
  write('auth.ts', `export const useCurrentUser=()=>({data:{id:'qa',name:'QA'},isLoading:false});`);
  write(
    'navigation.ts',
    `export const useRouter=()=>({push:()=>{},replace:()=>{}});export const useSearchParams=()=>new URLSearchParams();`,
  );
  write(
    'i18n.ts',
    `const labels={'pricing.title':'Chọn gói Ai Bee Go','pricingPage.registerNow':'Đăng ký ngay','pricingPage.compareBenefits':'So sánh quyền lợi','pricingPage.benefits':'Quyền lợi','pricingPage.price':'Giá thanh toán'};export const useT=()=>key=>labels[key]||key;`,
  );
  write('query.ts', 'export const useQueryClient=()=>({invalidateQueries:()=>Promise.resolve()});');
  write('subscription.ts', 'export const useSubscriptionDisplay=()=>({display:null});');
  write('shared.ts', `export * from '../../packages/shared/src/subscription-catalog';
    export * from '../../packages/shared/src/work-collaboration-policy';`);
  write(
    'entry.tsx',
    `import React from 'react';import{createRoot}from'react-dom/client';import Page from '../../apps/web/src/app/(app)/pricing/page';createRoot(document.getElementById('root')).render(<Page/>);`,
  );
  await esbuild.build({
    entryPoints: [path.join(dir, 'entry.tsx')],
    outfile: path.join(dir, 'ui.js'),
    bundle: true,
    platform: 'browser',
    jsx: 'automatic',
    alias: {
      '@': path.join(web, 'src'),
      '@marketingspa/shared': path.join(dir, 'shared.ts'),
      '@/hooks/use-billing': path.join(dir, 'billing.ts'),
      '@/hooks/use-auth': path.join(dir, 'auth.ts'),
      '@/hooks/use-subscription-display': path.join(dir, 'subscription.ts'),
      '@/i18n/i18n-provider': path.join(dir, 'i18n.ts'),
      'next/navigation': path.join(dir, 'navigation.ts'),
      '@tanstack/react-query': path.join(dir, 'query.ts'),
    },
    nodePaths: [path.join(web, 'node_modules')],
    define: { 'process.env': '{}', 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
  });
  write(
    'input.css',
    '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' +
      fs
        .readFileSync(path.join(web, 'src/app/globals.css'), 'utf8')
        .replace(/^@import[^\n]*\n/gm, ''),
  );
  execFileSync(
    process.execPath,
    [
      process.env.LP_TAILWIND_CLI || path.join(web, 'node_modules/tailwindcss/lib/cli.js'),
      '-c',
      path.join(web, 'tailwind.config.ts'),
      '-i',
      path.join(dir, 'input.css'),
      '-o',
      path.join(dir, 'ui.css'),
      '--content',
      'apps/web/src/app/(app)/pricing/page.tsx,apps/web/src/components/billing/*.tsx,apps/web/src/components/ui/*.tsx',
      '--minify',
    ],
    { cwd: root, stdio: 'pipe' },
  );
  const server = http.createServer((req, res) => {
    const name = req.url === '/ui.js' ? 'ui.js' : req.url === '/ui.css' ? 'ui.css' : null;
    res.setHeader(
      'Content-Type',
      name === 'ui.js' ? 'application/javascript' : name ? 'text/css' : 'text/html; charset=utf-8',
    );
    res.end(
      name
        ? fs.readFileSync(path.join(dir, name))
        : '<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><body><div id="root"></div><script src="/ui.js"></script></body></html>',
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      ...(process.env.LP_CHROME_PATH ? { executablePath: process.env.LP_CHROME_PATH } : { channel: 'msedge' }),
    });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/pricing`);
    for (const months of [1, 6, 12]) {
      await page
        .getByRole('button', {
          name: months === 12 ? '12 tháng · Tiết kiệm 2 tháng' : `${months} tháng`,
          exact: true,
        })
        .click();
      for (const tier of ['Basic', 'Pro', 'VIP'])
        await page
          .getByRole('heading', { name: tier, exact: true })
          .waitFor();
      assert.equal(await page.locator('#plans > article').count(), 3);
      for (const [tier, users, members] of [['BASIC', 2, 2], ['PRO', 5, 10], ['VIP', 15, 30]]) {
        const card = page.locator(`[data-plan-tier="${tier}"]`);
        const metrics = card.locator('dl > div');
        assert.equal(await metrics.filter({ hasText: 'Tài khoản sử dụng gói' }).locator('dd').innerText(), String(users));
        assert.equal(await metrics.filter({ hasText: 'Cộng tác Công việc & Dự án' }).locator('dd').innerText(), `${members} tài khoản`);
        const fixturePlan = plans.find(plan => plan.code === `abg-${tier.toLowerCase()}-${months}m`);
        assert.ok((await card.locator('[data-plan-price]').innerText()).includes(Number(fixturePlan.priceVnd).toLocaleString('vi-VN')));
        assert.ok((await card.locator('[data-plan-price]').innerText()).includes(`/ ${months} tháng`));
        if (months === 6 && tier !== 'BASIC') assert.ok((await card.innerText()).includes('Tặng 1 tháng · Tổng 7 tháng sử dụng'));
      }
      const explanation = await page.locator('section[aria-labelledby="pricing-accounts-title"]').innerText();
      assert.match(explanation.replace(/\s+/g, ' '), /Pro có 5 tài khoản.*mời thêm tối đa 5 tài khoản.*tổng cộng 10 tài khoản/);
    }
    const differences = page.getByRole('checkbox', { name: 'Chỉ xem điểm khác biệt' });
    assert.equal(await differences.isChecked(), true);
    assert.equal(await page.locator('[data-compare-row]').count(), 12);
    assert.equal(await page.locator('[data-compare-row="automation"]').innerText(), 'Marketing Autopilot & chăm sóc khách tự động\tKhông bao gồm\tCó\tCó');
    assert.equal(await page.locator('[data-compare-row="support"]').innerText(), 'Hỗ trợ ưu tiên\tKhông bao gồm\tKhông bao gồm\tCó');
    assert.equal(await page.locator('[data-compare-row="content_ai"]').count(), 0);
    await differences.uncheck();
    assert.ok(await page.locator('[data-compare-row]').count() > 40);
    assert.ok((await page.locator('[data-compare-row="content_ai"]').innerText()).includes('Có\tCó\tCó'));
    await differences.check();
    await page.getByText('Cách chia sẻ và phân quyền công việc/dự án', { exact: true }).click();
    assert.ok((await page.locator('section[aria-labelledby="pricing-accounts-title"]').innerText()).includes('chỉ tính một lần'));
    await page.getByText('Cách chia sẻ và phân quyền công việc/dự án', { exact: true }).click();
    await page.getByRole('button', { name: '1 tháng', exact: true }).click();
    await page.screenshot({ path: path.join(dir, 'desktop.png'), fullPage: true });
    await page.locator('#plans').screenshot({ path: path.join(dir, 'cards-desktop.png') });
    await page.getByRole('button', { name: '12 tháng · Tiết kiệm 2 tháng', exact: true }).click();
    await page.getByRole('button', { name: 'Chọn VIP', exact: true }).click();
    assert.equal(await page.evaluate(() => window.selectedPlan), 'abg-vip-12m');
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: '1 tháng', exact: true }).click();
    for (const width of [320, 390, 820, 1440]) {
      await page.setViewportSize({ width, height: 950 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `no page overflow at ${width}px`);
      assert(await page.locator('#plans > article').evaluateAll(cards => cards.every(card => {
        const r = card.getBoundingClientRect();
        return r.left >= -1 && r.right <= innerWidth + 1;
      })), `every card fits at ${width}px even with global overflow clipping`);
      assert(await page.locator('#plans dl > div').evaluateAll(metrics => metrics.every(metric => {
        const label = metric.querySelector('dt').getBoundingClientRect();
        const value = metric.querySelector('dd').getBoundingClientRect();
        return label.right <= value.left;
      })), `metric labels and values never overlap at ${width}px`);
      const boxes = await page.locator('#plans > article').evaluateAll(cards => cards.map(card => { const r = card.getBoundingClientRect(); return { y: r.y, height: r.height }; }));
      if (width === 1440) {
        assert.ok(boxes.every(box => Math.abs(box.y - boxes[0].y) < 1));
        assert.ok(Math.max(...boxes.map(box => box.height)) < 1000, 'compact cards avoid the original long repeated feature lists');
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const comparison = page.getByRole('region', { name: 'Bảng so sánh Basic, Pro, VIP' });
    await comparison.evaluate(region => { region.scrollLeft = region.scrollWidth; });
    assert(await comparison.evaluate(region => {
      const vip = region.querySelector('thead th:last-child').getBoundingClientRect();
      const r = region.getBoundingClientRect();
      return vip.right <= r.right + 1 && vip.left >= r.left;
    }), 'mobile users can scroll to the full VIP column');
    await comparison.evaluate(region => { region.scrollLeft = 0; });
    await page.screenshot({ path: path.join(dir, 'mobile.png'), fullPage: true, animations: 'disabled' });
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'no horizontal page overflow on mobile',
    );
    assert.deepEqual(errors, []);
    await page.locator('[data-plan-tier="PRO"]').screenshot({ path: path.join(dir, 'pro-collaboration.png') });
    console.log(
      'PASS: real pricing component, 3 tiers × 3 terms, exact checkout code, mobile layout, no browser errors',
    );
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
