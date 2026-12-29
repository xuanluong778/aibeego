const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../spa-review-g0/baseline.cjs');

const dir = path.join(B.root, 'tmp/lp-ai-sidebar-height-20261228-v2');
const mode = process.argv[2];
const tag = 'aibeego-web:lp-ai-sidebar-height-20261228-local';
const oldTag = 'aibeego-web:before-lp-ai-sidebar-height-20261228';
const compose = [
  'compose',
  '-p',
  'aibeego',
  '-f',
  'docker-compose.yml',
  '-f',
  'docker-compose.local-db.yml',
];

const inspect = (n) => JSON.parse(B.docker(['inspect', n]))[0];

function cmd(args, label, timeout = 30000) {
  fs.mkdirSync(dir, { recursive: true });
  const of = fs.openSync(path.join(dir, label + '.out.log'), 'w');
  const ef = fs.openSync(path.join(dir, label + '.err.log'), 'w');
  let r;
  try {
    r = spawnSync('docker', args, {
      cwd: B.root,
      windowsHide: true,
      stdio: ['ignore', of, ef],
      timeout,
    });
  } finally {
    fs.closeSync(of);
    fs.closeSync(ef);
  }
  assert.equal(r.status, 0, label + ' failed; see logs in ' + dir);
  console.log(label + ' PASS');
}

function acceptance(suite) {
  const folder = path.join(B.root, 'tmp/test-lab-lp-ai-sidebar-height');
  const reports = fs
    .readdirSync(folder)
    .filter((f) => /^[a-f0-9]{12}\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8')));
  const r = reports
    .filter((item) => item.suite === suite)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  assert(r?.status === 'PASS' && r.cleanup === 'PASS', suite + ' must PASS with cleanup');
  return r;
}

const ALLOWED_FILES = [
  'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
  'apps/web/src/components/landing-pages/landing-page-template-content.css',
];
const isScopedPath = (f) =>
  f.startsWith('apps/web/src/components/landing-pages/') ||
  f.startsWith('apps/web/src/app/(app)/landing-pages/') ||
  f.startsWith('apps/api/src/landing-pages/') ||
  f.startsWith('packages/shared/') ||
  f.startsWith('packages/database/');

function sourceGuard(source) {
  const now = B.source();
  for (const [k, v] of Object.entries(source)) {
    if (isScopedPath(k)) {
      assert.equal(now[k], v, 'Scoped source changed since frozen build context: ' + k);
    }
  }
}

function envObject(env) {
  return Object.fromEntries(
    env.map((s) => {
      const i = s.indexOf('=');
      return [s.slice(0, i), s.slice(i + 1)];
    }),
  );
}

async function ready() {
  for (let i = 0; i < 40; i++) {
    try {
      const statuses = await Promise.all(
        ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
          fetch('http://127.0.0.1:8080' + p, { signal: AbortSignal.timeout(3000) }).then(
            (r) => r.status,
          ),
        ),
      );
      if (statuses.every((s) => s === 200)) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Local8080 health failed');
}

async function rollback() {
  fs.copyFileSync(
    path.join(dir, 'version-before.json'),
    path.join(B.root, 'apps/web/public/landing-page-builder-version.json'),
  );
  cmd(
    [
      ...compose,
      '-f',
      'deploy/local-lp-ai-sidebar-height-rollback.yml',
      'up',
      '-d',
      '--no-deps',
      '--no-build',
      'web',
    ],
    'rollback-web',
    180000,
  );
  cmd(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'rollback-nginx');
  await ready();
  fs.writeFileSync(
    path.join(dir, 'rollback.json'),
    JSON.stringify(
      { at: new Date().toISOString(), web: inspect('marketingspa-web').Image, noDBRestore: true },
      null,
      2,
    ),
  );
}

let attempted = false;
(async () => {
  if (mode === 'prepare') {
    const report = acceptance('lp-ai-sidebar-height-source');
    const source = B.source();
    const runtime = B.runtime();
    const acceptedSource = JSON.parse(
      fs.readFileSync(path.join(B.root, 'tmp/test-lab', report.id, 'baseline.json'), 'utf8'),
    ).source;
    for (const [k, v] of Object.entries(acceptedSource)) {
      if (isScopedPath(k)) {
        assert.equal(source[k], v, 'Scoped source differs from accepted test: ' + k);
      }
    }
    const ctx = path.join(dir, 'context');
    assert(!fs.existsSync(ctx), 'Context already prepared; never overwrite a frozen context');
    fs.mkdirSync(ctx, { recursive: true });
    const baseCtx = path.join(B.root, 'tmp/content-ads-p0-20261228/context');
    const liveWebCandidate = JSON.parse(
      fs.readFileSync(path.join(B.root, 'tmp/content-ads-p0-20261228/web-candidate.json'), 'utf8'),
    );
    const liveBaseSource = JSON.parse(
      fs.readFileSync(
        path.join(B.root, 'tmp/content-ads-p0-20261228/release-baseline.json'),
        'utf8',
      ),
    ).source;
    assert(fs.existsSync(baseCtx), 'Missing live web release base context');
    assert.equal(
      inspect('marketingspa-web').Image,
      liveWebCandidate.id,
      'Live marketingspa-web image does not match content-ads-p0-20261228 base context; stop to avoid overwriting another release',
    );
    fs.cpSync(baseCtx, ctx, { recursive: true });
    for (const rel of ALLOWED_FILES) {
      fs.copyFileSync(path.join(B.root, rel), path.join(ctx, rel));
    }
    for (const [f, hash] of Object.entries(liveBaseSource).filter(([f]) =>
      /^(apps|packages)\/.+\/src\//.test(f),
    )) {
      const expectedHash = ALLOWED_FILES.includes(f) ? source[f] : hash;
      assert.equal(B.sha(fs.readFileSync(path.join(ctx, f))), expectedHash, 'Staging differs ' + f);
    }
    sourceGuard(source);
    assert(eq(runtime, B.runtime()), 'Runtime changed during staging');
    fs.writeFileSync(
      path.join(dir, 'release-baseline.json'),
      JSON.stringify(
        { source, runtime, sourceRun: report.id, at: new Date().toISOString() },
        null,
        2,
      ),
    );
    fs.copyFileSync(
      path.join(B.root, 'apps/web/public/landing-page-builder-version.json'),
      path.join(dir, 'version-before.json'),
    );
    cmd(['tag', inspect('marketingspa-web').Image, oldTag], 'tag-rollback');
    fs.writeFileSync(
      path.join(B.root, 'deploy/local-lp-ai-sidebar-height.yml'),
      '# Local8080, web only. No API/worker/DB/environment changes.\nservices:\n  web:\n    image: ' +
        tag +
        '\n',
    );
    fs.writeFileSync(
      path.join(B.root, 'deploy/local-lp-ai-sidebar-height-rollback.yml'),
      'services:\n  web:\n    image: ' + oldTag + '\n',
    );
    console.log('Frozen source context ready');
    return;
  }

  const base = JSON.parse(fs.readFileSync(path.join(dir, 'release-baseline.json'), 'utf8'));
  sourceGuard(base.source);

  if (mode === 'build') {
    const ctx = path.join(dir, 'context');
    const env = envObject(inspect('marketingspa-web').Config.Env);
    const args = [
      'build',
      '--progress=plain',
      '-f',
      path.join(ctx, 'apps/web/Dockerfile'),
      '--build-arg',
      'LP_RELEASE_BUILD=1',
    ];
    for (const key of [
      'NEXT_PUBLIC_APP_URL',
      'NEXT_PUBLIC_API_URL',
      'NEXT_PUBLIC_WS_URL',
      'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
      'API_INTERNAL_URL',
    ]) {
      args.push('--build-arg', key + '=' + (env[key] || ''));
    }
    cmd([...args, '-t', tag, ctx], 'build-web', 1500000);
    sourceGuard(base.source);
    const candidate = {
      image: inspect(tag).Id,
      tag,
      buildId: B.docker([
        'run',
        '--rm',
        '--network',
        'none',
        '--entrypoint',
        'cat',
        tag,
        '/app/apps/web/.next/BUILD_ID',
      ]),
      at: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(dir, 'candidate.json'), JSON.stringify(candidate, null, 2));
    console.log('Build ready ' + candidate.buildId);
    return;
  }

  if (mode === 'rollback') {
    await rollback();
    return;
  }

  if (mode === 'accept') {
    const report = acceptance('lp-ai-sidebar-height-local');
    const now = B.runtime();
    const candidate = JSON.parse(fs.readFileSync(path.join(dir, 'candidate.json'), 'utf8'));
    assert(
      base.runtime
        .filter((c) => c.name !== 'marketingspa-web')
        .every((c) => now.some((n) => eq(c, n))),
      'Protected containers changed',
    );
    assert.equal(
      now.find((c) => c.name === 'marketingspa-web').envDigest,
      base.runtime.find((c) => c.name === 'marketingspa-web').envDigest,
    );
    assert.equal(inspect('marketingspa-web').Image, candidate.image);
    assert.equal(
      JSON.parse(
        await fetch('http://127.0.0.1:8080/landing-page-builder-version.json').then((r) =>
          r.text(),
        ),
      ).buildId,
      candidate.buildId,
    );
    fs.writeFileSync(
      path.join(dir, 'verification.json'),
      JSON.stringify(
        {
          status: 'PASS',
          sourceRun: base.sourceRun,
          productionRun: report.id,
          cleanup: report.cleanup,
          build: candidate.buildId,
          onlyWebUpdated: true,
          protectedContainersUnchanged: true,
          envUnchanged: true,
          noDBWrites: true,
          runtime: now,
          at: new Date().toISOString(),
        },
        null,
        2,
      ),
    );
    console.log('Local8080 accepted');
    return;
  }

  assert.equal(mode, 'deploy');
  const candidate = JSON.parse(fs.readFileSync(path.join(dir, 'candidate.json'), 'utf8'));
  assert(
    eq(base.runtime, B.runtime()),
    'Runtime changed since build baseline; stop instead of overwriting another release',
  );
  const config = JSON.parse(
    B.docker([
      ...compose,
      '-f',
      'deploy/local-lp-ai-sidebar-height.yml',
      'config',
      '--format',
      'json',
    ]),
  );
  const env = envObject(inspect('marketingspa-web').Config.Env);
  assert(
    Object.entries(config.services.web.environment).every(([k, v]) => String(v) === env[k]),
    'Compose would alter web environment',
  );
  attempted = true;
  fs.writeFileSync(
    path.join(B.root, 'apps/web/public/landing-page-builder-version.json'),
    JSON.stringify({ buildId: candidate.buildId }),
  );
  cmd(
    [
      ...compose,
      '-f',
      'deploy/local-lp-ai-sidebar-height.yml',
      'up',
      '-d',
      '--no-deps',
      '--no-build',
      'web',
    ],
    'deploy-web',
    180000,
  );
  cmd(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
  await ready();
  const now = B.runtime();
  assert(
    base.runtime
      .filter((c) => c.name !== 'marketingspa-web')
      .every((c) => now.some((n) => eq(c, n))),
    'Protected container changed',
  );
  assert.equal(
    now.find((c) => c.name === 'marketingspa-web').envDigest,
    base.runtime.find((c) => c.name === 'marketingspa-web').envDigest,
  );
  sourceGuard(base.source);
  fs.writeFileSync(
    path.join(dir, 'deployed.json'),
    JSON.stringify({ ...candidate, runtime: now, at: new Date().toISOString() }, null, 2),
  );
  console.log('Web deployed; production acceptance required');
})().catch(async (e) => {
  console.error(e.stack);
  if (attempted) {
    try {
      await rollback();
    } catch (err) {
      console.error('Rollback failed: ' + err.message);
    }
  }
  process.exitCode = 1;
});
