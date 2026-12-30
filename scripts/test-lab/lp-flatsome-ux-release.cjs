const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('./content-ads-rewrite-repair/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/lp-flatsome-ux-20261230');
const prevDeploy = JSON.parse(
  fs.readFileSync(path.join(root, 'tmp/lp-canonical-rows-20261229/deployed.json'), 'utf8'),
);
const prevCtx = prevDeploy.web.context;
const compiledSharedDir = path.join(root, 'tmp/lp-canonical-rows-20261229/shared-compiled');

const API_TAG = 'aibeego-api:flatsome-ux-20261230-local';
const API_OLD_TAG = 'aibeego-api:before-flatsome-ux-20261230';
const WEB_TAG = 'aibeego-web:flatsome-ux-20261230-local';
const WEB_OLD_TAG = 'aibeego-web:before-flatsome-ux-20261230';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';
const BUILD_RUN_ID = 'flatsome-ux-' + Date.now();

const OVERLAID_FILES = [
  ...new Set([
    ...require('./lp-canonical-rows/product-files.json'),
    'apps/web/src/components/landing-pages/landing-page-blank-starter-block.tsx',
    'apps/web/src/components/landing-pages/landing-page-local-service-blocks.tsx',
    'apps/web/src/components/landing-pages/landing-page-website-blocks.tsx',
    'apps/web/src/components/landing-pages/landing-page-restaurant-blocks.tsx',
    'apps/web/src/components/landing-pages/landing-page-section-settings.ts',
    'apps/web/src/components/landing-pages/landing-page-section-settings-panel.tsx',
    'apps/web/src/components/landing-pages/landing-page-title-presets.tsx',
    'apps/web/src/components/landing-pages/landing-page-inspector-text-content.tsx',
  ]),
];

const composeWeb = [
  'compose',
  '-p',
  'aibeego',
  '-f',
  'docker-compose.yml',
  '-f',
  'docker-compose.local-db.yml',
];

const inspect = (n) => JSON.parse(B.docker(['inspect', n]))[0];
const save = (f, v) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 2));
};
const load = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

function command(args, label, timeout = 120000) {
  fs.mkdirSync(dir, { recursive: true });
  const o = fs.openSync(path.join(dir, label + '.out.log'), 'w');
  const e = fs.openSync(path.join(dir, label + '.err.log'), 'w');
  let r;
  try {
    const composeExe = 'C:/Program Files/Docker/cli-plugins/docker-compose.exe';
    const directCompose =
      args[0] === 'compose' && process.platform === 'win32' && fs.existsSync(composeExe);
    r = spawnSync(directCompose ? composeExe : 'docker', directCompose ? args.slice(1) : args, {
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
    `${label} failed (exit=${r.status}): ${(errLog || outLog).slice(-1500)}`,
  );
  return outLog.trim();
}

async function healthy() {
  for (let i = 0; i < 45; i++) {
    try {
      const codes = await Promise.all(
        ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
          fetch('http://127.0.0.1:8080' + p, { signal: AbortSignal.timeout(3000) }).then(
            (r) => r.status,
          ),
        ),
      );
      if (codes.every((x) => x === 200)) return;
    } catch {
      /* wait */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Local DEV health check failed on http://127.0.0.1:8080');
}

function buildApi() {
  assert(fs.existsSync(compiledSharedDir), 'Missing compiled shared directory');
  const current = inspect('marketingspa-api');
  const sharedDir = command(
    [
      'run',
      '--rm',
      '--network',
      'none',
      '--entrypoint',
      'node',
      current.Image,
      '-e',
      "console.log(require('path').dirname(require.resolve('@marketingspa/shared')))",
    ],
    'api-shared-location',
  );
  assert(
    sharedDir.startsWith('/app/node_modules/') &&
      sharedDir.endsWith('/dist') &&
      !/[\s\r\n]/.test(sharedDir),
    'Unexpected API shared dist location: ' + sharedDir,
  );
  const ctx = path.join(dir, 'api-ctx-' + crypto.randomUUID());
  fs.mkdirSync(path.join(ctx, 'shared'), { recursive: true });
  const modules = [
    'index',
    'landing-page-section-rows',
    'landing-page-template-rows',
    'landing-page-element-insert',
    'landing-page-lifecycle',
    'landing-page-template-expand',
    'landing-page-blank-starter',
    'landing-page-canvas',
  ];
  const overlaid = [];
  for (const name of modules) {
    for (const ext of ['.js', '.js.map', '.d.ts']) {
      const file = name + ext;
      const source = path.join(compiledSharedDir, file);
      assert(fs.existsSync(source), 'Missing compiled artifact ' + file);
      fs.copyFileSync(source, path.join(ctx, 'shared', file));
      overlaid.push(file);
    }
  }
  const base = API_TAG + '-base';
  command(['tag', current.Image, base], 'api-base-tag');
  fs.writeFileSync(
    path.join(ctx, 'Api.Dockerfile'),
    `FROM ${base}\nLABEL aibeego.flatsome-ux.build="${BUILD_RUN_ID}"\nCOPY shared/ ${sharedDir}/\n`,
  );
  command(
    ['build', '--rm', '--force-rm', '-f', path.join(ctx, 'Api.Dockerfile'), '-t', API_TAG, ctx],
    'build-api',
    300000,
  );
  save('api-candidate.json', {
    tag: API_TAG,
    id: inspect(API_TAG).Id,
    baseImageId: current.Image,
    sharedDir,
    overlaid,
    context: ctx,
  });
  console.log('Scoped API build PASS:', API_TAG);
}

function buildWeb() {
  assert(fs.existsSync(prevCtx), 'Previous web context missing: ' + prevCtx);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = path.join(dir, 'web-ctx-' + crypto.randomUUID());
  fs.cpSync(prevCtx, ctx, { recursive: true });

  const sourceHashes = {};
  for (const rel of OVERLAID_FILES) {
    const src = path.join(root, rel);
    const dst = path.join(ctx, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    sourceHashes[rel] = B.sha(fs.readFileSync(dst));
  }

  const runningWeb = inspect('marketingspa-web');
  try {
    command(['tag', runningWeb.Image, WEB_OLD_TAG], 'pretag-web-rollback');
  } catch {
    /* fallback to existing WEB_OLD_TAG */
  }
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
  for (const v of Object.values(env)) {
    assert(!/[\r\n"$\\]/.test(v), 'Unsupported public build env value');
  }

  const original = fs.readFileSync(path.join(ctx, 'apps/web/Dockerfile'), 'utf8');
  const runnerPart = original.slice(original.indexOf('FROM node:20-alpine AS runner'));
  const dockerfile = [
    `FROM ${BUILDDEPS_TAG} AS builder`,
    `LABEL aibeego.flatsome-ux.build="${BUILD_RUN_ID}"`,
    'RUN rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/scripts',
    'COPY . .',
    'ENV ' + Object.entries(env).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' '),
    "RUN find apps/web/src apps/api/src packages/shared/src scripts -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} + && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/web build",
    runnerPart,
    `LABEL aibeego.flatsome-ux.build="${BUILD_RUN_ID}"`,
  ].join('\n');

  fs.writeFileSync(path.join(ctx, 'FlatsomeUx.Dockerfile'), dockerfile);
  command(
    [
      'build',
      '--rm',
      '--force-rm',
      '-f',
      path.join(ctx, 'FlatsomeUx.Dockerfile'),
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
    overlaidFiles: OVERLAID_FILES,
    sourceHashes,
    context: ctx,
  });
  console.log('Full Web build PASS:', buildId);
}

function protectRuntime(before) {
  const after = B.runtime();
  assert.equal(after.length, before.length, 'Persistent service count changed');
  for (const old of before) {
    const now = after.find((c) => c.name === old.name);
    assert(now, 'Missing service ' + old.name);
    if (['marketingspa-api', 'marketingspa-web'].includes(old.name)) {
      assert.equal(now.envDigest, old.envDigest, 'Service environment changed ' + old.name);
    } else {
      assert.deepEqual(now, old, 'Protected service changed ' + old.name);
    }
  }
  return after;
}

async function rollbackBoth() {
  const file = path.join(root, 'deploy/local-flatsome-ux-rollback.yml');
  assert(fs.existsSync(file), 'No scoped rollback file');
  command(
    [
      ...composeWeb,
      '-f',
      'deploy/local-flatsome-ux-rollback.yml',
      'up',
      '-d',
      '--no-deps',
      '--no-build',
      'api',
      'web',
    ],
    'rollback-images',
    240000,
  );
  command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'rollback-nginx');
  if (fs.existsSync(path.join(dir, 'version-before.json'))) {
    fs.copyFileSync(
      path.join(dir, 'version-before.json'),
      path.join(root, 'apps/web/public/landing-page-builder-version.json'),
    );
  }
  await healthy();
  save('rollback.json', { at: new Date().toISOString(), databaseRestore: false });
}

async function deployBoth() {
  const web = load('web-candidate.json');
  const api = load('api-candidate.json');
  assert.equal(inspect(WEB_TAG).Id, web.id);
  assert.equal(inspect(API_TAG).Id, api.id);
  for (const rel of OVERLAID_FILES) {
    assert.equal(
      B.sha(fs.readFileSync(path.join(root, rel))),
      web.sourceHashes[rel],
      'Source changed since build ' + rel,
    );
  }
  const before = B.runtime();
  fs.copyFileSync(
    path.join(root, 'apps/web/public/landing-page-builder-version.json'),
    path.join(dir, 'version-before.json'),
  );
  try {
    command(['tag', inspect('marketingspa-web').Image, WEB_OLD_TAG], 'tag-web-rollback');
  } catch {
    assert(inspect(WEB_OLD_TAG).Id, 'Missing WEB_OLD_TAG rollback image');
  }
  try {
    command(['tag', inspect('marketingspa-api').Image, API_OLD_TAG], 'tag-api-rollback');
  } catch {
    assert(inspect(API_OLD_TAG).Id, 'Missing API_OLD_TAG rollback image');
  }
  fs.writeFileSync(
    path.join(root, 'deploy/local-flatsome-ux.yml'),
    `# Local DEV (localhost:8080); scoped Flatsome UX API + Web images, zero DB/env changes.\nservices:\n  api:\n    image: ${API_TAG}\n  web:\n    image: ${WEB_TAG}\n`,
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-flatsome-ux-rollback.yml'),
    `services:\n  api:\n    image: ${API_OLD_TAG}\n  web:\n    image: ${WEB_OLD_TAG}\n`,
  );
  let attempted = false;
  try {
    attempted = true;
    command(
      [
        ...composeWeb,
        '-f',
        'deploy/local-flatsome-ux.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'api',
        'web',
      ],
      'deploy-api-web',
      240000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
    await healthy();
    assert.equal(inspect('marketingspa-web').Image, web.id);
    assert.equal(inspect('marketingspa-api').Image, api.id);
    const after = protectRuntime(before);
    fs.writeFileSync(
      path.join(root, 'apps/web/public/landing-page-builder-version.json'),
      JSON.stringify({ buildId: web.buildId }),
    );
    const version = await fetch('http://127.0.0.1:8080/landing-page-builder-version.json').then(
      (r) => r.json(),
    );
    assert.equal(version.buildId, web.buildId);
    save('deployed.json', {
      at: new Date().toISOString(),
      web,
      api,
      runtime: after,
      version,
      databaseRestore: false,
    });
    console.log('Local8080 scoped API/Web updated:', web.buildId);
  } catch (err) {
    if (attempted) await rollbackBoth();
    throw err;
  }
}

const mode = process.argv[2];
(async () => {
  if (mode === 'build-api') buildApi();
  else if (mode === 'build-web') buildWeb();
  else if (mode === 'deploy') await deployBoth();
  else if (mode === 'rollback') await rollbackBoth();
  else if (mode === 'all') {
    buildApi();
    buildWeb();
    await deployBoth();
  } else throw new Error('Unknown release mode: ' + mode);
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
