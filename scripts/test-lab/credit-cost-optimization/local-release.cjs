const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
require('../studio/load-source.cjs');
const ts = require('typescript');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/credit-cost-optimization-20261229');
const mode = process.argv[2];

const API_TAG = 'aibeego-api:credit-cost-optimization-20261229-local';
const API_OLD_TAG = 'aibeego-api:before-credit-cost-optimization-20261229';
const WEB_TAG = 'aibeego-web:credit-cost-optimization-20261229-local';
const WEB_OLD_TAG = 'aibeego-web:before-credit-cost-optimization-20261229';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';

const PREV_WEB_CTX = path.join(root, 'tmp/header-dropdown-zindex-20261229/web-ctx');
const PREV_WEB_CANDIDATE = path.join(root, 'tmp/header-dropdown-zindex-20261229/web-candidate.json');

const API_TARGET_FILES = [
  'apps/api/src/openai/credit-context.interceptor.ts',
  'apps/api/src/openai/openai.service.ts',
  'apps/api/src/platform-admin/credit-costs-admin.service.ts',
];

const API_EMITTED_REL = [
  'openai/credit-context.interceptor.js',
  'openai/credit-context.interceptor.js.map',
  'openai/openai.service.js',
  'openai/openai.service.js.map',
  'platform-admin/credit-costs-admin.service.js',
  'platform-admin/credit-costs-admin.service.js.map',
];

const WEB_OVERLAID_FILES = [
  'packages/shared/src/credit-pricing.ts',
  'apps/web/src/app/(app)/admin/credit-costs/page.tsx',
  'apps/web/src/app/(app)/credits/page.tsx',
  'apps/web/src/styles/dark-theme-utilities.css',
];

const composeBase = [
  'compose',
  '-p',
  'aibeego',
  '-f',
  'docker-compose.yml',
  '-f',
  'docker-compose.local-db.yml',
];

const inspect = (n) => JSON.parse(B.docker(['inspect', n]))[0];
const json = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const save = (f, v) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 2));
};

function command(args, label, timeout = 180000) {
  fs.mkdirSync(dir, { recursive: true });
  const o = fs.openSync(path.join(dir, label + '.out.log'), 'w');
  const e = fs.openSync(path.join(dir, label + '.err.log'), 'w');
  let r;
  try {
    r = spawnSync('docker', args, {
      cwd: root,
      windowsHide: true,
      timeout,
      stdio: ['ignore', o, e],
    });
  } finally {
    fs.closeSync(o);
    fs.closeSync(e);
  }
  const outLog = fs.readFileSync(path.join(dir, label + '.out.log'), 'utf8');
  const errLog = fs.readFileSync(path.join(dir, label + '.err.log'), 'utf8');
  assert.equal(
    r.status,
    0,
    `${label} failed (exit=${r.status}): ${(errLog || outLog).slice(-1800)}`,
  );
  return outLog.trim();
}

const digestScript =
  "const fs=require('fs'),p=require('path'),c=require('crypto'),o={};function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);if(e.isDirectory())w(f);else if(e.isFile())o[p.relative('/app/dist',f).replace(/\\\\/g,'/')]=c.createHash('sha256').update(fs.readFileSync(f)).digest('hex');}}w('/app/dist');console.log(JSON.stringify(o));";

function apiDistHashes(imageOrContainer, live = false) {
  return JSON.parse(
    B.docker(
      live
        ? ['exec', imageOrContainer, 'node', '-e', digestScript]
        : ['run', '--rm', '--network', 'none', '--entrypoint', 'node', imageOrContainer, '-e', digestScript],
    ),
  );
}

function readDbLedgerSnapshot() {
  const probe = [
    "const {PrismaClient}=require('@marketingspa/database');",
    '(async()=>{',
    '  const p=new PrismaClient();',
    '  try{',
    '    const [pricing,walletAgg,txAgg]=await Promise.all([',
    "      p.creditFeaturePricing.findMany({orderBy:[{sortOrder:'asc'},{featureCode:'asc'}]}),",
    '      p.creditWallet.aggregate({_count:{_all:true},_sum:{balance:true,reservedBalance:true,lifetimeEarned:true,lifetimeUsed:true}}),',
    '      p.creditTransaction.aggregate({_count:{_all:true},_sum:{amount:true}}),',
    '    ]);',
    '    console.log(JSON.stringify({pricing,walletAgg,txAgg}));',
    '  }finally{await p.$disconnect();}',
    '})();',
  ].join('');
  return JSON.parse(B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]));
}

async function healthy() {
  for (let i = 0; i < 45; i++) {
    try {
      const codes = await Promise.all(
        ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
          fetch('http://127.0.0.1:8080' + p, { signal: AbortSignal.timeout(3000) }).then((r) => r.status),
        ),
      );
      if (codes.every((x) => x === 200)) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Local DEV health check failed');
}

function protect(beforeRuntime) {
  const now = B.runtime();
  const protectedOnes = beforeRuntime.filter(
    (c) => !['marketingspa-api', 'marketingspa-web'].includes(c.name),
  );
  assert.equal(now.length, beforeRuntime.length, 'Container count changed');
  for (const prev of protectedOnes) {
    const curr = now.find((n) => n.name === prev.name);
    assert(curr && eq(curr, prev), 'Protected container changed: ' + prev.name);
  }
  assert.equal(
    now.find((c) => c.name === 'marketingspa-api').envDigest,
    beforeRuntime.find((c) => c.name === 'marketingspa-api').envDigest,
    'API environment changed',
  );
  assert.equal(
    now.find((c) => c.name === 'marketingspa-web').envDigest,
    beforeRuntime.find((c) => c.name === 'marketingspa-web').envDigest,
    'Web environment changed',
  );
  return now;
}

function compileShared() {
  const sharedOut = path.join(dir, 'shared-dist');
  fs.rmSync(sharedOut, { recursive: true, force: true });
  fs.mkdirSync(sharedOut, { recursive: true });
  command(
    [
      'run',
      '--rm',
      '--network',
      'none',
      '-v',
      root + ':/workspace:ro',
      '-v',
      sharedOut + ':/output',
      'aibeego9999-build:20261203-92e05e9',
      'node',
      '/workspace/scripts/test-lab/content-ads-p0/compile-shared-linux.cjs',
    ],
    'compile-shared',
    180000,
  );
  assert(fs.existsSync(path.join(sharedOut, 'credit-pricing.js')), 'Missing compiled credit-pricing.js');
  assert(fs.existsSync(path.join(sharedOut, 'index.d.ts')), 'Missing compiled shared index.d.ts');
  return sharedOut;
}

function compileApi(sharedOut) {
  const apiOut = path.join(dir, 'api-emit');
  fs.rmSync(apiOut, { recursive: true, force: true });
  fs.mkdirSync(apiOut, { recursive: true });

  const base = JSON.parse(
    fs.readFileSync(path.join(root, 'packages/config/tsconfig.base.json'), 'utf8'),
  ).compilerOptions;

  const options = ts.convertCompilerOptionsFromJson(
    {
      ...base,
      module: 'CommonJS',
      moduleResolution: 'Node',
      target: 'ES2022',
      lib: ['ES2022', 'DOM', 'DOM.Iterable'],
      experimentalDecorators: true,
      emitDecoratorMetadata: true,
      sourceMap: true,
      declaration: false,
      declarationMap: false,
      noEmit: false,
      incremental: false,
      rootDir: path.join(root, 'apps/api/src'),
      outDir: apiOut,
      baseUrl: root,
      paths: {
        '@marketingspa/shared': [path.join(sharedOut, 'index.d.ts')],
        '@marketingspa/shared/dist/*': [path.join(sharedOut, '*')],
        '@marketingspa/database': ['packages/database/dist/index.d.ts'],
        rxjs: [
          path.join(path.dirname(require.resolve('rxjs/package.json')), 'dist/types/index.d.ts'),
        ],
        multer: [
          path.join(path.dirname(require.resolve('@types/multer/package.json')), 'index.d.ts'),
        ],
      },
    },
    root,
  ).options;
  options.typeRoots = [
    path.dirname(path.dirname(require.resolve('@types/node/package.json'))),
  ];

  const host = ts.createCompilerHost(options);
  host.resolveModuleNames = (names, containing) =>
    names.map((name) => {
      const found = ts.resolveModuleName(name, containing, options, host).resolvedModule;
      if (found) return found;
      try {
        let file;
        try {
          file = require.resolve(name, { paths: [path.dirname(containing)] });
        } catch {
          file = require.resolve(name);
        }
        if (file.endsWith('.js') && fs.existsSync(file.replace(/\.js$/, '.d.ts'))) {
          file = file.replace(/\.js$/, '.d.ts');
        }
        if (!/\.[cm]?tsx?$/.test(file)) {
          let directory = path.dirname(file);
          for (let i = 0; i < 8; i++) {
            const pkg = path.join(directory, 'package.json');
            if (fs.existsSync(pkg)) {
              const meta = JSON.parse(fs.readFileSync(pkg, 'utf8'));
              if (meta.name === name && (meta.types || meta.typings)) {
                const candidate = path.resolve(directory, meta.types || meta.typings);
                if (fs.existsSync(candidate)) {
                  file = candidate;
                  break;
                }
              }
            }
            directory = path.dirname(directory);
          }
        }
        if (!/\.[cm]?tsx?$/.test(file)) return undefined;
        return {
          resolvedFileName: file,
          extension: file.endsWith('.d.ts') ? ts.Extension.Dts : ts.Extension.Ts,
          isExternalLibraryImport: !name.startsWith('.'),
        };
      } catch {
        return undefined;
      }
    });

  const program = ts.createProgram(
    API_TARGET_FILES.map((f) => path.join(root, f)),
    options,
    host,
  );
  const allDiagnostics = ts.getPreEmitDiagnostics(program);
  const ownDiagnostics = allDiagnostics.filter((d) => {
    const fn = d.file?.fileName.replace(/\\/g, '/') || '';
    return API_TARGET_FILES.some((t) => fn.endsWith(t));
  });
  const format = (ds) =>
    ts.formatDiagnosticsWithColorAndContext(ds, {
      getCanonicalFileName: (f) => f,
      getCurrentDirectory: () => root,
      getNewLine: () => '\n',
    });
  fs.writeFileSync(path.join(dir, 'api-typecheck.log'), format(allDiagnostics));
  assert.equal(ownDiagnostics.length, 0, 'API typecheck errors:\n' + format(ownDiagnostics));

  const emitted = program.emit();
  assert(!emitted.emitSkipped, 'API emit skipped');
  for (const rel of API_EMITTED_REL) {
    assert(fs.existsSync(path.join(apiOut, rel)), 'Missing emitted API file: ' + rel);
  }
  return apiOut;
}

function buildApi() {
  fs.mkdirSync(dir, { recursive: true });
  const beforeDist = apiDistHashes('marketingspa-api', true);
  save('api-dist-before.json', beforeDist);

  const sharedOut = compileShared();
  const apiOut = compileApi(sharedOut);

  const ctx = path.join(dir, 'api-ctx');
  fs.rmSync(ctx, { recursive: true, force: true });
  fs.mkdirSync(path.join(ctx, 'shared-dist'), { recursive: true });
  fs.mkdirSync(path.join(ctx, 'dist/openai'), { recursive: true });
  fs.mkdirSync(path.join(ctx, 'dist/platform-admin'), { recursive: true });

  for (const name of ['credit-pricing.js', 'credit-pricing.d.ts', 'credit-pricing.js.map']) {
    const p = path.join(sharedOut, name);
    if (fs.existsSync(p)) {
      fs.copyFileSync(p, path.join(ctx, 'shared-dist', name));
    }
  }
  for (const rel of API_EMITTED_REL) {
    fs.copyFileSync(path.join(apiOut, rel), path.join(ctx, 'dist', rel));
  }

  const baseImage = inspect('marketingspa-api').Image;
  command(['tag', baseImage, API_OLD_TAG], 'tag-api-base');
  const sharedContainerDir =
    '/app/node_modules/.pnpm/@marketingspa+shared@file+packages+shared/node_modules/@marketingspa/shared/dist/';
  const dockerfile = [
    `FROM ${API_OLD_TAG}`,
    `COPY shared-dist/ ${sharedContainerDir}`,
    'COPY dist/openai/ /app/dist/openai/',
    'COPY dist/platform-admin/ /app/dist/platform-admin/',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(ctx, 'Dockerfile'), dockerfile);

  command(['build', '--rm', '--force-rm', '-t', API_TAG, ctx], 'build-api', 300000);
  const candidateId = inspect(API_TAG).Id;
  const afterDist = apiDistHashes(API_TAG, false);
  const changed = [...new Set([...Object.keys(beforeDist), ...Object.keys(afterDist)])].filter(
    (f) => beforeDist[f] !== afterDist[f],
  );
  assert(
    changed.every((f) => API_EMITTED_REL.includes(f)),
    'Unexpected /app/dist changes outside overlay: ' +
      changed.filter((f) => !API_EMITTED_REL.includes(f)).join(', '),
  );

  const sourceHashes = Object.fromEntries(
    ['packages/shared/src/credit-pricing.ts', ...API_TARGET_FILES].map((rel) => [
      rel,
      B.sha(fs.readFileSync(path.join(root, rel))),
    ]),
  );
  save('api-candidate.json', {
    tag: API_TAG,
    id: candidateId,
    baseImage,
    changedDistFiles: changed,
    protectedDistFiles: Object.keys(beforeDist).length - changed.length,
    sourceHashes,
  });
  console.log('API overlay build PASS:', candidateId.slice(0, 19), 'changed:', changed.length);
}

function buildWeb() {
  assert(fs.existsSync(PREV_WEB_CTX), 'Previous running web-ctx missing');
  assert.equal(
    inspect('marketingspa-web').Image,
    JSON.parse(fs.readFileSync(PREV_WEB_CANDIDATE, 'utf8')).id,
    'Running Web image differs from expected header-dropdown-zindex base',
  );

  fs.mkdirSync(dir, { recursive: true });
  const ctx = path.join(dir, 'web-ctx');
  fs.rmSync(ctx, { recursive: true, force: true });
  fs.cpSync(PREV_WEB_CTX, ctx, { recursive: true });

  const sourceHashes = {};
  for (const rel of WEB_OVERLAID_FILES) {
    const src = path.join(root, rel);
    const dst = path.join(ctx, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    sourceHashes[rel] = B.sha(fs.readFileSync(dst));
  }

  const runningWeb = inspect('marketingspa-web');
  const config = Object.fromEntries(
    (runningWeb.Config.Env || []).map((s) => {
      const i = s.indexOf('=');
      return [s.slice(0, i), s.slice(i + 1)];
    }),
  );
  const env = {
    NEXT_TELEMETRY_DISABLED: '1',
    DOCKER_BUILD: 'true',
    NODE_ENV: 'production',
    LP_RELEASE_BUILD: '1',
    ...Object.fromEntries(
      [
        'NEXT_PUBLIC_APP_URL',
        'NEXT_PUBLIC_API_URL',
        'NEXT_PUBLIC_WS_URL',
        'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
        'API_INTERNAL_URL',
      ].map((k) => [k, config[k] || '']),
    ),
  };

  const original = fs.readFileSync(path.join(ctx, 'apps/web/Dockerfile'), 'utf8');
  const runnerPart = original.slice(original.indexOf('FROM node:20-alpine AS runner'));
  const dockerfile = [
    `FROM ${BUILDDEPS_TAG} AS builder`,
    'RUN rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/scripts',
    'COPY . .',
    'ENV ' + Object.entries(env).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' '),
    "RUN find apps/web/src apps/api/src packages/shared/src scripts -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} + && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/web build",
    runnerPart,
  ].join('\n');

  fs.writeFileSync(path.join(ctx, 'CreditCostOptimization.Dockerfile'), dockerfile);
  command(
    [
      'build',
      '--rm',
      '--force-rm',
      '-f',
      path.join(ctx, 'CreditCostOptimization.Dockerfile'),
      '-t',
      WEB_TAG,
      ctx,
    ],
    'build-web',
    1500000,
  );
  const buildId = B.docker([
    'run',
    '--rm',
    '--network',
    'none',
    '--entrypoint',
    'cat',
    WEB_TAG,
    '/app/apps/web/.next/BUILD_ID',
  ]);
  save('web-candidate.json', {
    tag: WEB_TAG,
    id: inspect(WEB_TAG).Id,
    buildId,
    env,
    overlaidFiles: WEB_OVERLAID_FILES,
    sourceHashes,
  });
  console.log('Full Web build PASS:', buildId);
}

function applyPricingRows(rows) {
  const payloadB64 = Buffer.from(JSON.stringify(rows), 'utf8').toString('base64');
  const script = [
    "const {PrismaClient}=require('@marketingspa/database');",
    `const rows=JSON.parse(Buffer.from('${payloadB64}','base64').toString('utf8'));`,
    '(async()=>{',
    '  const p=new PrismaClient();',
    '  try{',
    '    await p.$transaction(rows.map((r)=>p.creditFeaturePricing.upsert({',
    '      where:{featureCode:r.featureCode},',
    '      create:{featureCode:r.featureCode,name:r.name,creditCost:r.creditCost,description:r.description,sortOrder:r.sortOrder,isActive:r.isActive??true},',
    '      update:{name:r.name,creditCost:r.creditCost,description:r.description,sortOrder:r.sortOrder},',
    '    })));',
    '    console.log("OK:"+rows.length);',
    '  }finally{await p.$disconnect();}',
    '})();',
  ].join('');
  return B.docker(['exec', 'marketingspa-api', 'node', '-e', script]);
}

async function rollback() {
  if (fs.existsSync(path.join(dir, 'ledger-before.json'))) {
    const beforeLedger = json('ledger-before.json');
    if (Array.isArray(beforeLedger.pricing) && beforeLedger.pricing.length > 0) {
      applyPricingRows(beforeLedger.pricing);
    }
  }
  if (fs.existsSync(path.join(root, 'deploy/local-credit-cost-optimization-rollback.yml'))) {
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-credit-cost-optimization-rollback.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'api',
        'web',
      ],
      'rollback-containers',
      180000,
    );
  }
  if (fs.existsSync(path.join(dir, 'version-before.json'))) {
    fs.copyFileSync(
      path.join(dir, 'version-before.json'),
      path.join(root, 'apps/web/public/landing-page-builder-version.json'),
    );
  }
  command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'rollback-nginx');
  await healthy();
  save('rollback.json', { at: new Date().toISOString(), databaseRestore: false });
}

async function deploy() {
  const apiCand = json('api-candidate.json');
  const webCand = json('web-candidate.json');
  assert.equal(inspect(API_TAG).Id, apiCand.id, 'API candidate tag mismatch');
  assert.equal(inspect(WEB_TAG).Id, webCand.id, 'Web candidate tag mismatch');

  const beforeRuntime = B.runtime();
  const beforeLedger = readDbLedgerSnapshot();
  save('deploy-baseline.json', { runtime: beforeRuntime, at: new Date().toISOString() });
  save('ledger-before.json', beforeLedger);
  fs.copyFileSync(
    path.join(root, 'apps/web/public/landing-page-builder-version.json'),
    path.join(dir, 'version-before.json'),
  );

  command(['tag', inspect('marketingspa-api').Image, API_OLD_TAG], 'tag-api-rollback');
  command(['tag', inspect('marketingspa-web').Image, WEB_OLD_TAG], 'tag-web-rollback');

  fs.writeFileSync(
    path.join(root, 'deploy/local-credit-cost-optimization.yml'),
    [
      '# Local DEV (localhost:8080); scoped Credit Cost Optimization API + Web images.',
      'services:',
      '  api:',
      `    image: ${API_TAG}`,
      '  web:',
      `    image: ${WEB_TAG}`,
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-credit-cost-optimization-rollback.yml'),
    [
      'services:',
      '  api:',
      `    image: ${API_OLD_TAG}`,
      '  web:',
      `    image: ${WEB_OLD_TAG}`,
      '',
    ].join('\n'),
  );

  // Load new CREDIT_PRICING from compiled shared-dist/credit-pricing.js
  const { CREDIT_PRICING } = require(path.join(dir, 'shared-dist/credit-pricing.js'));

  let attempted = false;
  try {
    attempted = true;
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-credit-cost-optimization.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'api',
        'web',
      ],
      'deploy-containers',
      180000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
    await healthy();

    // Update credit_feature_pricing 16 rows (non-destructive; zero wallet/transaction mutations)
    applyPricingRows(CREDIT_PRICING);

    const afterRuntime = protect(beforeRuntime);
    const afterLedger = readDbLedgerSnapshot();
    save('ledger-after.json', afterLedger);

    // Assert wallet balances and transaction history were 100% untouched
    assert.deepEqual(
      afterLedger.walletAgg,
      beforeLedger.walletAgg,
      'Wallet balances changed during pricing table update!',
    );
    assert.deepEqual(
      afterLedger.txAgg,
      beforeLedger.txAgg,
      'Transaction history changed during pricing table update!',
    );

    assert.equal(inspect('marketingspa-api').Image, apiCand.id);
    assert.equal(inspect('marketingspa-web').Image, webCand.id);
    assert.equal(
      B.docker(['exec', 'marketingspa-web', 'cat', '/app/apps/web/.next/BUILD_ID']),
      webCand.buildId,
    );
    fs.writeFileSync(
      path.join(root, 'apps/web/public/landing-page-builder-version.json'),
      JSON.stringify({ buildId: webCand.buildId }),
    );
    const ver = await fetch('http://127.0.0.1:8080/landing-page-builder-version.json').then((r) =>
      r.json(),
    );
    assert.equal(ver.buildId, webCand.buildId);
    save('deployed.json', {
      at: new Date().toISOString(),
      api: apiCand,
      web: webCand,
      version: ver,
      walletsUntouched: eq(afterLedger.walletAgg, beforeLedger.walletAgg),
      transactionsUntouched: eq(afterLedger.txAgg, beforeLedger.txAgg),
      protectedContainers: afterRuntime.length - 2,
      noDatabaseRestore: true,
    });
    console.log('DEV localhost:8080 API + Web + credit_feature_pricing updated cleanly:', webCand.buildId);
  } catch (e) {
    if (attempted) await rollback();
    throw e;
  }
}

(async () => {
  if (mode === 'build-api') buildApi();
  else if (mode === 'build-web') buildWeb();
  else if (mode === 'deploy') await deploy();
  else if (mode === 'rollback') await rollback();
  else throw new Error('Unknown release mode: ' + mode);
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
