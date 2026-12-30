const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const B = require('./content-ads-rewrite-repair/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/header-editing-dock-20261230');
const prevDeploy = JSON.parse(
  fs.readFileSync(path.join(root, 'tmp/lp-flatsome-ux-20261230/deployed.json'), 'utf8'),
);
const prevCtx = prevDeploy.web.context;

const WEB_TAG = 'aibeego-web:header-dock-20261230-local';
const WEB_OLD_TAG = 'aibeego-web:before-header-dock-20261230';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';
const BUILD_RUN_ID = 'header-dock-' + Date.now();

const OVERLAID_FILES = [...new Set(require('./header-editing-dock/files.json'))];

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
    `LABEL aibeego.header-dock.build="${BUILD_RUN_ID}"`,
    'RUN rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/scripts',
    'COPY . .',
    'ENV ' + Object.entries(env).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' '),
    "RUN find apps/web/src apps/api/src packages/shared/src scripts -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} + && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/web build",
    runnerPart,
    `LABEL aibeego.header-dock.build="${BUILD_RUN_ID}"`,
  ].join('\n');

  fs.writeFileSync(path.join(ctx, 'HeaderDock.Dockerfile'), dockerfile);
  command(
    [
      'build',
      '--rm',
      '--force-rm',
      '-f',
      path.join(ctx, 'HeaderDock.Dockerfile'),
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
    if (old.name === 'marketingspa-web') {
      assert.equal(now.envDigest, old.envDigest, 'Service environment changed ' + old.name);
    } else {
      assert.deepEqual(now, old, 'Protected service changed ' + old.name);
    }
  }
  return after;
}

async function rollbackWeb() {
  const file = path.join(root, 'deploy/local-header-dock-rollback.yml');
  assert(fs.existsSync(file), 'No scoped rollback file');
  command(
    [
      ...composeWeb,
      '-f',
      'deploy/local-header-dock-rollback.yml',
      'up',
      '-d',
      '--no-deps',
      '--no-build',
      'web',
    ],
    'rollback-web-image',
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

async function deployWeb() {
  const web = load('web-candidate.json');
  assert.equal(inspect(WEB_TAG).Id, web.id);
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
  fs.writeFileSync(
    path.join(root, 'deploy/local-header-dock.yml'),
    `# Local DEV (localhost:8080); scoped Header Editing Dock + Flatsome UX Web image, zero DB/env changes.\nservices:\n  web:\n    image: ${WEB_TAG}\n`,
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-header-dock-rollback.yml'),
    `services:\n  web:\n    image: ${WEB_OLD_TAG}\n`,
  );
  let attempted = false;
  try {
    attempted = true;
    command(
      [
        ...composeWeb,
        '-f',
        'deploy/local-header-dock.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'web',
      ],
      'deploy-web',
      240000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
    await healthy();
    assert.equal(inspect('marketingspa-web').Image, web.id);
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
      runtime: after,
      version,
      databaseRestore: false,
    });
    console.log('Local8080 scoped Web updated:', web.buildId);
  } catch (err) {
    if (attempted) await rollbackWeb();
    throw err;
  }
}

const mode = process.argv[2];
(async () => {
  if (mode === 'build-web') buildWeb();
  else if (mode === 'deploy') await deployWeb();
  else if (mode === 'rollback') await rollbackWeb();
  else if (mode === 'all') {
    buildWeb();
    await deployWeb();
  } else throw new Error('Unknown release mode: ' + mode);
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
