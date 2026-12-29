const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const suite = process.argv[2];
const id = process.argv[3];
assert.match(id || '', /^[a-f0-9]{12}$/);

const out = path.join(B.root, 'tmp/test-lab', id);
fs.mkdirSync(out, { recursive: true });

let failed = false;
let beforeSource;
let beforeRuntime;

const TARGET_LINT_FILES = [
  'src/config/legal.ts',
  'src/components/brand/brand-logo.tsx',
  'src/components/shared/ecommerce-notice-badge.tsx',
  'src/components/shared/legal-company-card.tsx',
  'src/components/shared/legal-footer.tsx',
  'src/components/shared/public-policy-header.tsx',
  'src/components/billing/pricing-legal-sections.tsx',
  'src/components/billing/pricing-orders-history.tsx',
  'src/components/billing/pricing-page-client.tsx',
  'src/app/pricing/page.tsx',
  'src/app/(auth)/layout.tsx',
  'src/app/(auth)/login/page.tsx',
  'src/app/(auth)/register/page.tsx',
  'src/app/(app)/credits/page.tsx',
  'src/app/terms/page.tsx',
  'src/app/terms-of-use/page.tsx',
  'src/app/privacy/page.tsx',
  'src/app/privacy-policy/page.tsx',
  'src/app/payment-policy/page.tsx',
  'src/app/service-delivery-policy/page.tsx',
  'src/app/refund-policy/page.tsx',
  'src/app/complaint-policy/page.tsx',
  'src/app/facebook-integration/page.tsx',
  'src/app/facebook/data-deletion/page.tsx',
  'src/app/facebook/data-deletion/status/[code]/page.tsx',
  'src/app/page.tsx',
  'src/app/robots.ts',
  'src/app/sitemap.ts',
  'src/components/home/spa-home.tsx',
];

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

async function runCase(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer: 'Isolated source/build verification; zero website DB writes',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e;
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}

const { ts } = require('../../helpers/security-regression-harness.cjs');

function loadLegalModule() {
  const src = fs.readFileSync(path.join(B.root, 'apps/web/src/config/legal.ts'), 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', transpiled);
  fn(mod.exports, require, mod);
  return mod.exports;
}

function runDockerCheck(cmd, logName, timeout = 300000) {
  const r = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--network',
      'none',
      '-v',
      `${path.join(B.root, 'apps/web/src')}:/workspace-web:ro`,
      '-v',
      `${path.join(B.root, 'apps/api/src')}:/workspace-api:ro`,
      '-v',
      `${path.join(B.root, 'packages/shared/src')}:/workspace-shared:ro`,
      'aibeego-content-ads-landing-route-builddeps:20261229',
      'sh',
      '-c',
      cmd,
    ],
    { cwd: B.root, windowsHide: true, encoding: 'utf8', timeout, maxBuffer: 8 * 1024 * 1024 },
  );
  fs.writeFileSync(path.join(out, logName), (r.stdout || '') + '\n' + (r.stderr || ''));
  return r.status ?? 1;
}

(async () => {
  try {
    beforeSource = B.source();
    beforeRuntime = B.runtime();
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { dbWrites: 0 },
      actual: { dbWrites: 0, suite },
    });

    if (suite === 'ecom-logic') {
      const legal = loadLegalModule();

      await runCase(
        'ECOM-LOGIC-01',
        'LEGAL_ENTITY & PUBLIC_CREDIT_PACKAGES khớp dữ liệu xác thực, không placeholder',
        { source: 'apps/web/src/config/legal.ts' },
        async () => {
          const e = legal.LEGAL_ENTITY;
          await step(
            'Thông tin pháp nhân CÔNG TY TNHH THẾ GIỚI DIGI chính xác',
            { fields: ['companyName', 'taxId', 'representative', 'phone', 'email', 'paymentBank'] },
            {
              companyName: 'CÔNG TY TNHH THẾ GIỚI DIGI',
              taxId: '0319164563',
              representative: 'LƯU XUÂN LƯỢNG',
              operatingSince: '18/09/2025',
              address: '134/93 Lý Chính Thắng, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam',
              phone: '0976 086 500',
              email: 'thegioimarketingdigi@gmail.com',
              bankCode: 'ACB',
              accountNumber: '7982468',
              accountName: 'CONG TY TNHH THE GIOI DIGI',
              orderTtlMinutes: 30,
            },
            () => ({
              companyName: e.companyName,
              taxId: e.taxId,
              representative: e.representative,
              operatingSince: e.operatingSince,
              address: e.address,
              phone: e.phone,
              email: e.email,
              bankCode: e.paymentBank.bankCode,
              accountNumber: e.paymentBank.accountNumber,
              accountName: e.paymentBank.accountName,
              orderTtlMinutes: e.paymentBank.orderTtlMinutes,
            }),
          );
          await step(
            'Bảng gói AI Credit giữ nguyên 99k / 249k / 699k',
            { packages: 'PUBLIC_CREDIT_PACKAGES' },
            [
              { code: 'credit-500', name: 'AI Credit 500', credits: 500, priceVnd: 99000 },
              { code: 'credit-1500', name: 'AI Credit 1500', credits: 1500, priceVnd: 249000 },
              { code: 'credit-5000', name: 'AI Credit 5000', credits: 5000, priceVnd: 699000 },
            ],
            () => legal.PUBLIC_CREDIT_PACKAGES,
          );
          await step('Không có placeholder giả định trong config pháp lý', {}, false, () =>
            /\bTODO\b|\bXXX\b|\[Điền sau\]|0934 077 360/i.test(JSON.stringify(e)),
          );
        },
      );

      await runCase(
        'ECOM-LOGIC-02',
        'Cổng an toàn resolveEcommerceNotice(env) chặn URL rỗng/không an toàn/cờ tắt',
        { cases: 5 },
        async () => {
          const cases = [
            {
              name: 'flag=false + https url',
              env: {
                NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED: 'false',
                NEXT_PUBLIC_ECOMMERCE_VERIFY_URL: 'https://online.gov.vn/Home/WebDetails/12345',
              },
              expected: { enabled: false, verifyUrl: '' },
            },
            {
              name: 'flag=true + empty url',
              env: {
                NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED: 'true',
                NEXT_PUBLIC_ECOMMERCE_VERIFY_URL: '',
              },
              expected: { enabled: false, verifyUrl: '' },
            },
            {
              name: 'flag=true + http insecure',
              env: {
                NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED: 'true',
                NEXT_PUBLIC_ECOMMERCE_VERIFY_URL: 'http://insecure.example/verify',
              },
              expected: { enabled: false, verifyUrl: '' },
            },
            {
              name: 'flag=true + javascript xss',
              env: {
                NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED: 'true',
                NEXT_PUBLIC_ECOMMERCE_VERIFY_URL: 'javascript:alert(1)',
              },
              expected: { enabled: false, verifyUrl: '' },
            },
            {
              name: 'flag=true + valid https + metadata',
              env: {
                NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED: 'true',
                NEXT_PUBLIC_ECOMMERCE_VERIFY_URL: 'https://online.gov.vn/Home/WebDetails/12345',
                NEXT_PUBLIC_ECOMMERCE_NOTICE_CODE: 'TB-2026-001',
                NEXT_PUBLIC_ECOMMERCE_NOTICE_DATE: '29/12/2026',
                NEXT_PUBLIC_ECOMMERCE_NOTICE_AUTHORITY: 'UBND TP.HCM',
              },
              expected: {
                enabled: true,
                verifyUrl: 'https://online.gov.vn/Home/WebDetails/12345',
                confirmationCode: 'TB-2026-001',
                confirmedDate: '29/12/2026',
                authorityLabel: 'UBND TP.HCM',
              },
            },
          ];
          for (const c of cases) {
            await step(`resolveEcommerceNotice: ${c.name}`, c.env, c.expected, () => {
              const r = legal.resolveEcommerceNotice(c.env);
              return Object.fromEntries(Object.keys(c.expected).map((k) => [k, r[k]]));
            });
          }
        },
      );

      await runCase(
        'ECOM-LOGIC-03',
        'Danh mục gói Basic/Pro/VIP trong @marketingspa/shared giữ nguyên chính sách giá',
        { source: 'packages/shared/src/subscription-catalog.ts' },
        async () => {
          const src = fs.readFileSync(
            path.join(B.root, 'packages/shared/src/subscription-catalog.ts'),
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
          const catalog = mod.exports.buildPlanCatalog();
          await step(
            '9 gói Basic/Pro/VIP (1/6/12 tháng) và khuyến mãi 6m/12m không đổi',
            { count: 9 },
            {
              'abg-basic-1m': { priceVnd: 399000, bonusMonths: 0 },
              'abg-basic-6m': { priceVnd: 2394000, bonusMonths: 0 },
              'abg-basic-12m': { priceVnd: 3990000, bonusMonths: 0 },
              'abg-pro-1m': { priceVnd: 800000, bonusMonths: 0 },
              'abg-pro-6m': { priceVnd: 4800000, bonusMonths: 1 },
              'abg-pro-12m': { priceVnd: 8000000, bonusMonths: 0 },
              'abg-vip-1m': { priceVnd: 1799000, bonusMonths: 0 },
              'abg-vip-6m': { priceVnd: 10794000, bonusMonths: 1 },
              'abg-vip-12m': { priceVnd: 17990000, bonusMonths: 0 },
            },
            () =>
              Object.fromEntries(
                catalog.map((p) => [
                  p.code,
                  { priceVnd: p.priceVnd, bonusMonths: mod.exports.planBonusMonths(p.code) },
                ]),
              ),
          );
        },
      );

      await runCase(
        'ECOM-LOGIC-04',
        'Đầy đủ file route công khai & sitemap chính sách TMĐT (không nằm dưới (app)/AuthGuard)',
        { routes: ['/pricing', '/terms', '/privacy', '/payment-policy', '/service-delivery-policy', '/refund-policy', '/complaint-policy'] },
        async () => {
          const checkFiles = {
            publicPricingExists: fs.existsSync(path.join(B.root, 'apps/web/src/app/pricing/page.tsx')),
            legacyGatedPricingRemoved: !fs.existsSync(
              path.join(B.root, 'apps/web/src/app/(app)/pricing/page.tsx'),
            ),
            termsExists: fs.existsSync(path.join(B.root, 'apps/web/src/app/terms/page.tsx')),
            termsAliasExists: fs.existsSync(
              path.join(B.root, 'apps/web/src/app/terms-of-use/page.tsx'),
            ),
            privacyExists: fs.existsSync(path.join(B.root, 'apps/web/src/app/privacy/page.tsx')),
            privacyAliasExists: fs.existsSync(
              path.join(B.root, 'apps/web/src/app/privacy-policy/page.tsx'),
            ),
            paymentExists: fs.existsSync(
              path.join(B.root, 'apps/web/src/app/payment-policy/page.tsx'),
            ),
            deliveryExists: fs.existsSync(
              path.join(B.root, 'apps/web/src/app/service-delivery-policy/page.tsx'),
            ),
            refundExists: fs.existsSync(
              path.join(B.root, 'apps/web/src/app/refund-policy/page.tsx'),
            ),
            complaintExists: fs.existsSync(
              path.join(B.root, 'apps/web/src/app/complaint-policy/page.tsx'),
            ),
          };
          await step(
            'Tất cả route công khai tồn tại ngoài (app)/AuthGuard',
            {},
            {
              publicPricingExists: true,
              legacyGatedPricingRemoved: true,
              termsExists: true,
              termsAliasExists: true,
              privacyExists: true,
              privacyAliasExists: true,
              paymentExists: true,
              deliveryExists: true,
              refundExists: true,
              complaintExists: true,
            },
            () => checkFiles,
          );
        },
      );
    } else if (suite === 'ecom-typecheck') {
      await runCase(
        'ECOM-TYPE-01',
        'Full Next.js TypeScript check (tsc --noEmit) trên toàn bộ apps/web',
        { scope: 'apps/web' },
        async () => {
          const code = runDockerCheck(
            "rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src && cp -r /workspace-web /app/apps/web/src && cp -r /workspace-api /app/apps/api/src && cp -r /workspace-shared /app/packages/shared/src && find /app/apps/web/src /app/apps/api/src /app/packages/shared/src -type f \\( -name '*.ts' -o -name '*.tsx' \\) -exec sed -i 's/\\r$//' {} + && pnpm --filter @marketingspa/shared build && cd /app/apps/web && rm -f tsconfig.tsbuildinfo && ./node_modules/.bin/tsc --noEmit",
            'tsc.log',
          );
          await step('tsc --noEmit exit code 0', { tsconfig: 'apps/web/tsconfig.json' }, 0, () => code);
        },
      );

      await runCase(
        'ECOM-LINT-01',
        'ESLint + Prettier check trên toàn bộ 28 file pháp lý/giá/auth/trang chủ',
        { files: TARGET_LINT_FILES.length },
        async () => {
          const quoted = TARGET_LINT_FILES.map((f) => `'${f}'`).join(' ');
          const code = runDockerCheck(
            `rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src && cp -r /workspace-web /app/apps/web/src && cp -r /workspace-api /app/apps/api/src && cp -r /workspace-shared /app/packages/shared/src && find /app/apps/web/src -type f \\( -name '*.ts' -o -name '*.tsx' \\) -exec sed -i 's/\\r$//' {} + && cd /app/apps/web && ./node_modules/.bin/eslint ${quoted}`,
            'eslint.log',
          );
          await step('eslint exit code 0', { files: TARGET_LINT_FILES.length }, 0, () => code);
        },
      );
    } else if (suite === 'ecom-build') {
      await runCase(
        'ECOM-BUILD-01',
        'Full Next.js production build cho marketingspa-web candidate',
        { tag: 'aibeego-web:ecommerce-compliance-2026-local' },
        async () => {
          const r = spawnSync(
            process.execPath,
            ['scripts/test-lab/ecommerce-compliance/release.cjs', 'build-web'],
            { cwd: B.root, windowsHide: true, encoding: 'utf8', timeout: 1500000, maxBuffer: 4e6 },
          );
          fs.writeFileSync(path.join(out, 'build-web.log'), (r.stdout || '') + '\n' + (r.stderr || ''));
          await step('Build full Web Docker image exit 0', {}, 0, () => r.status);
        },
      );

      await runCase(
        'ECOM-BUILD-02',
        'Build Spa Home production image (aibeego-spa-home:local-v3) từ source hiện tại',
        { tag: 'aibeego-spa-home:local-v3' },
        async () => {
          const r = spawnSync(
            process.execPath,
            ['scripts/test-lab/ecommerce-compliance/release.cjs', 'build-spa-home'],
            { cwd: B.root, windowsHide: true, encoding: 'utf8', timeout: 600000, maxBuffer: 4e6 },
          );
          fs.writeFileSync(
            path.join(out, 'build-spa-home.log'),
            (r.stdout || '') + '\n' + (r.stderr || ''),
          );
          await step('Build Spa Home Docker image exit 0', {}, 0, () => r.status);
        },
      );
    } else {
      throw new Error('Unknown suite: ' + suite);
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const afterSource = B.source();
    const afterRuntime = B.runtime();
    const clean = {
      sourceUnchanged: JSON.stringify(beforeSource) === JSON.stringify(afterSource),
      runtimeUnchanged: JSON.stringify(beforeRuntime) === JSON.stringify(afterRuntime),
    };
    const pass = clean.sourceUnchanged && clean.runtimeUnchanged;
    emit({
      type: 'cleanup',
      status: pass ? 'PASS' : 'FAILED',
      expected: { sourceUnchanged: true, runtimeUnchanged: true },
      actual: clean,
    });
    if (!pass) failed = true;
    process.exitCode = failed ? 1 : 0;
  }
})();
