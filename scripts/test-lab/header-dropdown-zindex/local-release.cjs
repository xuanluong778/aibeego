const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/header-dropdown-zindex-20261229');
const mode = process.argv[2];

const WEB_TAG = 'aibeego-web:header-dropdown-zindex-20261229-local';
const WEB_OLD_TAG = 'aibeego-web:before-header-dropdown-zindex-20261229';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';
const PREV_CTX = path.join(root, 'tmp/lp-sidebar-section-insert-20261229/web-ctx');
const PREV_CANDIDATE = path.join(root, 'tmp/lp-sidebar-section-insert-20261229/web-candidate.json');

const OVERLAID_FILES = [
  'apps/web/src/components/ui/dropdown-menu.tsx',
  'apps/web/src/components/ui/sheet.tsx',
  'apps/web/src/components/layout/topbar.tsx',
  'apps/web/src/components/layout/app-shell.tsx',
  'apps/web/src/components/layout/messages-header-icon.tsx',
  'apps/web/src/components/layout/work-notifications-header-icon.tsx',
  'apps/web/src/styles/dark-theme-utilities.css',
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
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Local DEV health check failed');
}

function protect(beforeRuntime) {
  const now = B.runtime();
  const protectedOnes = beforeRuntime.filter((c) => c.name !== 'marketingspa-web');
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
  return now;
}

async function rollback() {
  if (fs.existsSync(path.join(root, 'deploy/local-header-dropdown-zindex-rollback.yml'))) {
    command(
      [
        ...composeWeb,
        '-f',
        'deploy/local-header-dropdown-zindex-rollback.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'web',
      ],
      'rollback-web',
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

function buildWeb() {
  assert(fs.existsSync(PREV_CTX), 'Previous running web-ctx missing');
  assert.equal(
    inspect('marketingspa-web').Image,
    JSON.parse(fs.readFileSync(PREV_CANDIDATE, 'utf8')).id,
    'Running Web release differs from expected base',
  );

  fs.mkdirSync(dir, { recursive: true });
  const ctx = path.join(dir, 'web-ctx');
  fs.rmSync(ctx, { recursive: true, force: true });
  fs.cpSync(PREV_CTX, ctx, { recursive: true });

  const sourceHashes = {};
  for (const rel of OVERLAID_FILES) {
    const src = path.join(root, rel);
    const dst = path.join(ctx, rel);
    fs.copyFileSync(src, dst);
    sourceHashes[rel] = B.sha(fs.readFileSync(dst));
  }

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

  fs.writeFileSync(path.join(ctx, 'HeaderDropdownZIndex.Dockerfile'), dockerfile);
  command(
    [
      'build',
      '--rm',
      '--force-rm',
      '-f',
      path.join(ctx, 'HeaderDropdownZIndex.Dockerfile'),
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
  });
  console.log('Full Web build PASS:', buildId);
}

async function deploy() {
  const webCand = json('web-candidate.json');
  assert.equal(inspect(WEB_TAG).Id, webCand.id, 'Web candidate tag mismatch');
  for (const rel of OVERLAID_FILES) {
    assert.equal(
      B.sha(fs.readFileSync(path.join(root, rel))),
      webCand.sourceHashes[rel],
      'Source changed since build: ' + rel,
    );
  }

  const beforeRuntime = B.runtime();
  save('deploy-baseline.json', { runtime: beforeRuntime, at: new Date().toISOString() });
  fs.copyFileSync(
    path.join(root, 'apps/web/public/landing-page-builder-version.json'),
    path.join(dir, 'version-before.json'),
  );
  command(['tag', inspect('marketingspa-web').Image, WEB_OLD_TAG], 'tag-web-rollback');

  fs.writeFileSync(
    path.join(root, 'deploy/local-header-dropdown-zindex.yml'),
    `# Local DEV (localhost:8080); scoped Web image only, zero DB/API/env changes.\nservices:\n  web:\n    image: ${WEB_TAG}\n`,
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-header-dropdown-zindex-rollback.yml'),
    `services:\n  web:\n    image: ${WEB_OLD_TAG}\n`,
  );

  let attempted = false;
  try {
    attempted = true;
    command(
      [
        ...composeWeb,
        '-f',
        'deploy/local-header-dropdown-zindex.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'web',
      ],
      'deploy-web',
      180000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
    await healthy();
    const afterRuntime = protect(beforeRuntime);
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
      web: webCand,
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
  else if (mode === 'deploy') await deploy();
  else if (mode === 'rollback') await rollback();
  else throw new Error('Unknown release mode: ' + mode);
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
