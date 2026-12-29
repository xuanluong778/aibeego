const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/ecommerce-compliance-2026');
const mode = process.argv[2];

const WEB_TAG = 'aibeego-web:ecommerce-compliance-2026-local';
const WEB_OLD_TAG = 'aibeego-web:before-ecommerce-compliance-2026';
const SPA_TAG = 'aibeego-spa-home:local-v3';
const SPA_OLD_TAG = 'aibeego-spa-home:before-ecommerce-compliance-2026';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';

const composeWeb = [
  'compose',
  '-p',
  'aibeego',
  '-f',
  'docker-compose.yml',
  '-f',
  'docker-compose.local-db.yml',
];
const composeSpa = [
  'compose',
  '-p',
  'aibeego',
  '-f',
  'docker-compose.yml',
  '-f',
  'docker-compose.local.yml',
  '-f',
  'deploy/spa-home-local.compose.yml',
];

const inspect = (n) => JSON.parse(B.docker(['inspect', n]))[0];
const json = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const save = (f, v) => fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 2));

function command(args, label, timeout = 120000) {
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
    `${label} failed (exit=${r.status}): ${(errLog || outLog).slice(-1500)}`,
  );
  return outLog.trim();
}

async function healthy() {
  const routes = [
    '/',
    '/pricing',
    '/terms',
    '/privacy',
    '/payment-policy',
    '/service-delivery-policy',
    '/refund-policy',
    '/complaint-policy',
    '/login',
    '/register',
    '/api/v1/health',
    '/api/v1/ready',
  ];
  for (let i = 0; i < 45; i++) {
    try {
      const codes = await Promise.all(
        routes.map((p) =>
          fetch('http://127.0.0.1:8080' + p, { signal: AbortSignal.timeout(3000) }).then(
            (r) => r.status,
          ),
        ),
      );
      if (codes.every((x) => x === 200)) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw Error('Local DEV health check failed across public routes');
}

function copyTree(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.lstatSync(src);
  if (stat.isSymbolicLink()) return;
  if (stat.isFile()) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    return;
  }
  if (!stat.isDirectory()) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.next') continue;
    copyTree(path.join(src, entry.name), path.join(dest, entry.name));
  }
}

function buildWeb() {
  fs.mkdirSync(dir, { recursive: true });
  const ctx = path.join(dir, 'web-ctx');
  fs.rmSync(ctx, { recursive: true, force: true });
  fs.mkdirSync(ctx, { recursive: true });

  const depFiles = [
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'package.json',
    'apps/web/package.json',
    'apps/api/package.json',
    'packages/shared/package.json',
    'packages/database/package.json',
  ];
  const proof =
    "const f=require('fs'),c=require('crypto');console.log(JSON.stringify(Object.fromEntries(" +
    JSON.stringify(depFiles) +
    ".map(p=>[p,c.createHash('sha256').update(f.readFileSync('/app/'+p)).digest('hex')]))));";
  const depHashes = JSON.parse(
    command(['run', '--rm', '--network', 'none', '--entrypoint', 'node', BUILDDEPS_TAG, '-e', proof], 'dep-proof'),
  );
  for (const f of depFiles) {
    assert.equal(
      depHashes[f],
      B.sha(fs.readFileSync(path.join(root, f))),
      'Dependency mismatch vs builddeps cache: ' + f,
    );
  }

  for (const rel of [
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'tsconfig.base.json',
    'tsconfig.json',
    'turbo.json',
    '.eslintrc.cjs',
    '.prettierrc',
  ]) {
    const srcPath = path.join(root, rel);
    if (fs.existsSync(srcPath) && fs.statSync(srcPath).isFile()) {
      fs.copyFileSync(srcPath, path.join(ctx, rel));
    }
  }
  for (const copyDir of [
    'apps/web/src',
    'apps/web/public',
    'apps/api/src',
    'packages/shared/src',
    'packages/config',
    'scripts',
  ]) {
    copyTree(path.join(root, copyDir), path.join(ctx, copyDir));
  }
  for (const rel of [
    'apps/web/Dockerfile',
    'apps/web/package.json',
    'apps/web/next.config.js',
    'apps/web/postcss.config.js',
    'apps/web/tailwind.config.ts',
    'apps/web/tsconfig.json',
    'apps/web/.eslintrc.json',
    'apps/web/next-env.d.ts',
    'packages/shared/package.json',
    'packages/shared/tsconfig.json',
  ]) {
    if (fs.existsSync(path.join(root, rel))) {
      fs.mkdirSync(path.dirname(path.join(ctx, rel)), { recursive: true });
      fs.copyFileSync(path.join(root, rel), path.join(ctx, rel));
    }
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
  for (const v of Object.values(env)) {
    assert(!/[\r\n"$\\]/.test(v), 'Unsupported public build env value');
  }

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

  fs.writeFileSync(path.join(ctx, 'EcommerceWeb.Dockerfile'), dockerfile);
  command(
    ['build', '--rm', '--force-rm', '-f', path.join(ctx, 'EcommerceWeb.Dockerfile'), '-t', WEB_TAG, ctx],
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
  save('web-candidate.json', { tag: WEB_TAG, id: inspect(WEB_TAG).Id, buildId, env });
  console.log('Full Web build PASS:', buildId);
}

function buildSpaHome() {
  fs.mkdirSync(dir, { recursive: true });
  const spaDir = path.join(dir, 'spa-home-ctx');
  fs.rmSync(spaDir, { recursive: true, force: true });
  fs.mkdirSync(spaDir, { recursive: true });

  command(
    [
      'run',
      '--rm',
      '--network',
      'none',
      '-e',
      'SPA_HOME_LOCAL_DEPLOY=1',
      '--mount',
      `type=bind,source=${root},target=/workspace,readonly`,
      '--mount',
      `type=bind,source=${spaDir},target=/output`,
      'aibeego-spa-home-tools:next-15.5.29',
      'node',
      '/workspace/scripts/test-lab/spa-home/build.cjs',
    ],
    'build-spa-home-route',
    450000,
  );

  const buildResult = JSON.parse(fs.readFileSync(path.join(spaDir, 'build-result.json'), 'utf8'));
  assert.equal(buildResult.exit, 0);
  copyTree(path.join(root, 'apps/web/public'), path.join(spaDir, 'public'));
  fs.writeFileSync(
    path.join(spaDir, 'Dockerfile'),
    [
      'FROM aibeego-spa-home-tools:next-15.5.29',
      'COPY candidate/.next /srv/home/.next',
      'COPY candidate/package.json candidate/next.config.js /srv/home/',
      'COPY public /srv/public',
      'RUN ln -s /app/apps/web/node_modules /srv/home/node_modules && ln -s /srv/public /srv/home/public',
      'ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1',
      'CMD ["node", "/app/apps/web/node_modules/next/dist/bin/next", "start", "/srv/home", "--hostname", "0.0.0.0", "--port", "3000"]',
    ].join('\n'),
  );
  command(
    ['build', '--rm', '--force-rm', '-f', path.join(spaDir, 'Dockerfile'), '-t', SPA_TAG, spaDir],
    'build-spa-home-image',
    300000,
  );
  save('spa-home-candidate.json', { tag: SPA_TAG, id: inspect(SPA_TAG).Id, buildResult });
  console.log('Spa Home build PASS:', inspect(SPA_TAG).Id);
}

function protect(beforeRuntime) {
  const now = B.runtime();
  const protectedOnes = beforeRuntime.filter(
    (c) => !['marketingspa-web', 'aibeego-spa-home-local'].includes(c.name),
  );
  assert.equal(now.length, beforeRuntime.length, 'Container count changed');
  for (const prev of protectedOnes) {
    const curr = now.find((n) => n.name === prev.name);
    assert(curr && eq(curr, prev), 'Protected container changed: ' + prev.name);
  }
  assert.equal(
    now.find((c) => c.name === 'marketingspa-web').envDigest,
    beforeRuntime.find((c) => c.name === 'marketingspa-web').envDigest,
    'Web environment changed',
  );
  assert.equal(
    now.find((c) => c.name === 'aibeego-spa-home-local').envDigest,
    beforeRuntime.find((c) => c.name === 'aibeego-spa-home-local').envDigest,
    'Spa Home environment changed',
  );
  return now;
}

async function rollback() {
  if (fs.existsSync(path.join(root, 'deploy/local-ecommerce-compliance-rollback.yml'))) {
    command(
      [...composeWeb, '-f', 'deploy/local-ecommerce-compliance-rollback.yml', 'up', '-d', '--no-deps', '--no-build', 'web'],
      'rollback-web',
      180000,
    );
  }
  if (fs.existsSync(path.join(root, 'deploy/local-spa-home-ecommerce-rollback.yml'))) {
    command(
      [...composeSpa, '-f', 'deploy/local-spa-home-ecommerce-rollback.yml', 'up', '-d', '--no-deps', '--no-build', 'spa_home'],
      'rollback-spa-home',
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
  save('rollback.json', { at: new Date().toISOString(), databaseRestore: false });
}

async function deploy() {
  const webCand = json('web-candidate.json');
  const spaCand = json('spa-home-candidate.json');
  assert.equal(inspect(WEB_TAG).Id, webCand.id, 'Web candidate tag mismatch');
  assert.equal(inspect(SPA_TAG).Id, spaCand.id, 'Spa Home candidate tag mismatch');

  const beforeRuntime = B.runtime();
  save('deploy-baseline.json', { runtime: beforeRuntime, at: new Date().toISOString() });
  fs.copyFileSync(
    path.join(root, 'apps/web/public/landing-page-builder-version.json'),
    path.join(dir, 'version-before.json'),
  );
  command(['tag', inspect('marketingspa-web').Image, WEB_OLD_TAG], 'tag-web-rollback');
  command(['tag', inspect('aibeego-spa-home-local').Image, SPA_OLD_TAG], 'tag-spa-rollback');

  fs.writeFileSync(
    path.join(root, 'deploy/local-ecommerce-compliance.yml'),
    `# Local DEV (localhost:8080); scoped Web image only, zero DB/API/env changes.\nservices:\n  web:\n    image: ${WEB_TAG}\n`,
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-ecommerce-compliance-rollback.yml'),
    `services:\n  web:\n    image: ${WEB_OLD_TAG}\n`,
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-spa-home-ecommerce.yml'),
    `# Local DEV (localhost:8080); scoped Spa Home image only.\nservices:\n  spa_home:\n    image: ${SPA_TAG}\n`,
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-spa-home-ecommerce-rollback.yml'),
    `services:\n  spa_home:\n    image: ${SPA_OLD_TAG}\n`,
  );

  let attempted = false;
  try {
    attempted = true;
    command(
      [...composeWeb, '-f', 'deploy/local-ecommerce-compliance.yml', 'up', '-d', '--no-deps', '--no-build', 'web'],
      'deploy-web',
      180000,
    );
    command(
      [...composeSpa, '-f', 'deploy/local-spa-home-ecommerce.yml', 'up', '-d', '--no-deps', '--no-build', 'spa_home'],
      'deploy-spa-home',
      180000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
    await healthy();
    const afterRuntime = protect(beforeRuntime);
    assert.equal(inspect('marketingspa-web').Image, webCand.id);
    assert.equal(inspect('aibeego-spa-home-local').Image, spaCand.id);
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
      web: webCand,
      spaHome: spaCand,
      runtime: afterRuntime,
      version: ver,
      noDatabaseRestore: true,
    });
    console.log('DEV localhost:8080 updated cleanly:', webCand.buildId);
  } catch (e) {
    if (attempted) await rollback();
    throw e;
  }
}

(async () => {
  if (mode === 'build-web') buildWeb();
  else if (mode === 'build-spa-home') buildSpaHome();
  else if (mode === 'deploy') await deploy();
  else if (mode === 'rollback') await rollback();
  else throw new Error('Unknown release mode: ' + mode);
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
