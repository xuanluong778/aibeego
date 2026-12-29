const fs = require('fs'),
  path = require('path'),
  assert = require('assert/strict'),
  { spawnSync } = require('child_process'),
  { isDeepStrictEqual: eq } = require('util'),
  B = require('../spa-review-g0/baseline.cjs');
const dir = path.join(B.root, 'tmp/content-ads-p0-20261228'),
  mode = process.argv[2],
  tags = {
    api: 'aibeego-api:content-ads-p0-20261228-local',
    web: 'aibeego-web:content-ads-p0-20261228-local',
  },
  old = {
    api: 'aibeego-api:before-content-ads-p0-20261228',
    web: 'aibeego-web:before-content-ads-p0-20261228',
  };
const files = [
  'studio.types',
  'studio.source',
  'studio.contract',
  'studio.results',
  'studio.context',
  'studio.text',
  'studio.rewrite-verification',
  'studio.optimize',
  'studio.policy',
]
  .map((n) => 'apps/api/src/content-marketing/content-ads-studio/' + n + '.ts')
  .concat('apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.tsx');
const compose = [
  'compose',
  '-p',
  'aibeego',
  '-f',
  'docker-compose.yml',
  '-f',
  'docker-compose.local-db.yml',
];
function cmd(args, label, timeout = 30000) {
  const o = fs.openSync(path.join(dir, label + '.out.log'), 'w'),
    e = fs.openSync(path.join(dir, label + '.err.log'), 'w');
  let r;
  try {
    r = spawnSync('docker', args, {
      cwd: B.root,
      windowsHide: true,
      timeout,
      stdio: ['ignore', o, e],
    });
  } finally {
    fs.closeSync(o);
    fs.closeSync(e);
  }
  assert.equal(r.status, 0, label + ' failed; see logs');
  return fs.readFileSync(path.join(dir, label + '.out.log'), 'utf8').trim();
}
const inspect = (n) => JSON.parse(B.docker(['inspect', n]))[0];
function externalWorkspace() {
  const f = path.join(dir, 'external-workspace-observation.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)).changes : [];
}
function protectedSource() {
  const original = JSON.parse(fs.readFileSync(path.join(dir, 'baseline.json'))).source,
    current = B.source(),
    changed = [...new Set([...Object.keys(original), ...Object.keys(current)])].filter(
      (f) => original[f] !== current[f],
    );
  assert(
    changed.every(
      (f) =>
        files.includes(f) ||
        externalWorkspace().some((e) => e.file === f && e.current === current[f]),
    ),
    'Unexpected product source change: ' + changed.filter((f) => !files.includes(f)).join(','),
  );
  return { source: current, changed };
}
function accepted(suite) {
  const reports = fs
    .readdirSync(path.join(B.root, 'tmp/test-lab-content-ads-p0'))
    .filter((x) => /^[a-f0-9]{12}\.json$/.test(x))
    .map((x) => JSON.parse(fs.readFileSync(path.join(B.root, 'tmp/test-lab-content-ads-p0', x))))
    .filter((x) => x.suite === suite)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const r = reports[0];
  assert(r?.status === 'PASS' && r.cleanup === 'PASS', suite + ' must PASS and cleanup PASS');
  return r.id;
}
function guard(base) {
  const expected = { ...base.source };
  for (const e of externalWorkspace()) {
    assert(!files.includes(e.file), 'External observation cannot replace Studio source');
    if (e.current === undefined) delete expected[e.file];
    else expected[e.file] = e.current;
  }
  assert(eq(expected, B.source()), 'Source changed since freeze/explicit external observation');
  assert(eq(base.runtime, B.runtime()), 'Runtime changed since freeze');
}
async function ready() {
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
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw Error('Local8080 health failed');
}
async function rollback() {
  cmd(
    [
      ...compose,
      '-f',
      'deploy/local-content-ads-p0-rollback.yml',
      'up',
      '-d',
      '--no-deps',
      '--no-build',
      'api',
      'web',
    ],
    'rollback',
    180000,
  );
  fs.copyFileSync(
    path.join(dir, 'version-before.json'),
    path.join(B.root, 'apps/web/public/landing-page-builder-version.json'),
  );
  cmd(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'rollback-nginx');
  await ready();
  fs.writeFileSync(
    path.join(dir, 'rollback.json'),
    JSON.stringify({ at: new Date().toISOString(), databaseRestore: false }),
  );
}
(async () => {
  if (mode === 'prepare') {
    const gates = Object.fromEntries(
      [
        'ads-p0-design',
        'ads-p0-scope',
        'ads-p0-scope-ui',
        'ads-p0-context',
        'ads-p0-rewrite',
        'ads-p0-rewrite-ui',
        'studio-final-regression',
        'ads-p0-compile',
      ].map((s) => [s, accepted(s)]),
    );
    const state = protectedSource(),
      runtime = B.runtime(),
      ctx = path.join(dir, 'context'),
      previous = path.join(B.root, 'tmp/content-preview-height-20261228/context');
    assert(!fs.existsSync(ctx), 'Frozen context already exists');
    fs.cpSync(previous, ctx, { recursive: true });
    for (const f of files) {
      fs.mkdirSync(path.dirname(path.join(ctx, f)), { recursive: true });
      fs.copyFileSync(path.join(B.root, f), path.join(ctx, f));
    }
    for (const [f, h] of Object.entries(state.source).filter(([f]) =>
      /^(apps|packages)\/.+\/src\//.test(f),
    ))
      assert.equal(B.sha(fs.readFileSync(path.join(ctx, f))), h, 'Frozen source differs ' + f);
    assert(eq(runtime, B.runtime()), 'Runtime changed while preparing');
    fs.writeFileSync(
      path.join(dir, 'release-baseline.json'),
      JSON.stringify({ ...state, runtime, gates, at: new Date().toISOString() }, null, 2),
    );
    fs.copyFileSync(
      path.join(B.root, 'apps/web/public/landing-page-builder-version.json'),
      path.join(dir, 'version-before.json'),
    );
    for (const service of ['api', 'web'])
      cmd(['tag', inspect('marketingspa-' + service).Image, old[service]], 'backup-' + service);
    fs.writeFileSync(
      path.join(B.root, 'deploy/local-content-ads-p0.yml'),
      '# Local8080 only; no migrations, OAuth or worker changes.\nservices:\n  api:\n    image: ' +
        tags.api +
        '\n  web:\n    image: ' +
        tags.web +
        '\n',
    );
    fs.writeFileSync(
      path.join(B.root, 'deploy/local-content-ads-p0-rollback.yml'),
      'services:\n  api:\n    image: ' + old.api + '\n  web:\n    image: ' + old.web + '\n',
    );
    console.log('Frozen context ready; protected source unchanged');
    return;
  }
  const base = JSON.parse(fs.readFileSync(path.join(dir, 'release-baseline.json')));
  if (mode === 'observe-external') {
    const current = B.source(),
      runtime = B.runtime();
    assert(eq(base.runtime, runtime), 'A different release is already deployed; do not overwrite');
    const changes = [...new Set([...Object.keys(base.source), ...Object.keys(current)])]
      .filter((f) => base.source[f] !== current[f])
      .map((file) => ({ file, before: base.source[file], current: current[file] }));
    assert(
      changes.length &&
        changes.every((e) => !files.includes(e.file) && e.file.startsWith('apps/web/src/')),
      'Only explicit unrelated Web source edits may be observed',
    );
    // Deployment uses the already-tested immutable candidate, never these external edits.
    for (const [f, h] of Object.entries(base.source).filter(([f]) =>
      /^(apps|packages)\/.+\/src\//.test(f),
    ))
      assert.equal(
        B.sha(fs.readFileSync(path.join(dir, 'context', f))),
        h,
        'Frozen context changed ' + f,
      );
    assert(
      eq(current, B.source()),
      'Workspace is still being edited; retry after stable observation',
    );
    fs.writeFileSync(
      path.join(dir, 'external-workspace-observation.json'),
      JSON.stringify(
        {
          at: new Date().toISOString(),
          changes,
          runningReleaseUnchanged: true,
          frozenContextUnchanged: true,
          strategy:
            'Deploy accepted frozen candidate; preserve unrelated workspace edits without including or overwriting them. Original guard rejection remains recorded.',
        },
        null,
        2,
      ),
    );
    console.log(
      'Observed ' +
        changes.length +
        ' unrelated source edits; frozen candidate and running baseline unchanged',
    );
    return;
  }
  if (mode === 'rollback') {
    await rollback();
    return;
  }
  if (mode === 'sync-version') {
    const candidate = JSON.parse(fs.readFileSync(path.join(dir, 'web-candidate.json')));
    assert.equal(inspect('marketingspa-web').Image, candidate.id, 'Wrong live web image');
    assert.equal(
      B.docker(['exec', 'marketingspa-web', 'cat', '/app/apps/web/.next/BUILD_ID']),
      candidate.buildId,
    );
    const file = path.join(B.root, 'apps/web/public/landing-page-builder-version.json');
    fs.copyFileSync(file, path.join(dir, 'version-before-sync.json'));
    fs.writeFileSync(file, JSON.stringify({ buildId: candidate.buildId }));
    const live = await fetch('http://127.0.0.1:8080/landing-page-builder-version.json').then((r) =>
      r.json(),
    );
    assert.equal(
      live.buildId,
      candidate.buildId,
      'Public version differs from compiled Next build',
    );
    const deployedFile = path.join(dir, 'deployed.json'),
      deployed = JSON.parse(fs.readFileSync(deployedFile));
    fs.copyFileSync(deployedFile, path.join(dir, 'deployed-before-version-sync.json'));
    deployed.version = live;
    deployed.versionSyncedAt = new Date().toISOString();
    fs.writeFileSync(deployedFile, JSON.stringify(deployed, null, 2));
    console.log('Public mounted version synchronized ' + candidate.buildId);
    return;
  }
  if (mode === 'build-api') {
    guard(base);
    const ctx = path.join(dir, 'api-context'),
      target = path.join(ctx, 'dist');
    fs.mkdirSync(target, { recursive: true });
    for (const f of files.filter((f) => f.startsWith('apps/api/'))) {
      const n = path.basename(f, '.ts') + '.js',
        compiled = path.join(
          B.root,
          'tmp/content-ads-studio/build/api/content-marketing/content-ads-studio',
          n,
        );
      assert(fs.existsSync(compiled), 'Missing compile ' + n);
      fs.copyFileSync(compiled, path.join(target, n));
    }
    fs.writeFileSync(
      path.join(ctx, 'release.json'),
      JSON.stringify({
        at: new Date().toISOString(),
        sourceFiles: files
          .filter((f) => f.startsWith('apps/api/'))
          .map((f) => ({ file: f, sha: base.source[f] })),
        scope: 'Studio compiled modules only; rest of API inherited unchanged',
      }),
    );
    fs.writeFileSync(
      path.join(ctx, 'Dockerfile'),
      'ARG BASE_IMAGE\nFROM ${BASE_IMAGE}\nCOPY dist/ /app/dist/content-marketing/content-ads-studio/\nCOPY release.json /app/content-ads-p0-release.json\n',
    );
    cmd(
      ['build', '--build-arg', 'BASE_IMAGE=' + old.api, '-t', tags.api, ctx],
      'build-api',
      300000,
    );
    guard(base);
    fs.writeFileSync(
      path.join(dir, 'api-candidate.json'),
      JSON.stringify({ tag: tags.api, id: inspect(tags.api).Id }),
    );
    console.log('API Studio overlay build PASS');
    return;
  }
  if (mode === 'build-web') {
    guard(base);
    const ctx = path.join(dir, 'context'),
      env = Object.fromEntries(
        inspect('marketingspa-web').Config.Env.map((s) => {
          const i = s.indexOf('=');
          return [s.slice(0, i), s.slice(i + 1)];
        }),
      ),
      args = [
        'build',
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
    ])
      args.push('--build-arg', key + '=' + (env[key] || ''));
    cmd([...args, '-t', tags.web, ctx], 'build-web', 1500000);
    guard(base);
    const buildId = B.docker([
      'run',
      '--rm',
      '--network',
      'none',
      '--entrypoint',
      'cat',
      tags.web,
      '/app/apps/web/.next/BUILD_ID',
    ]);
    fs.writeFileSync(
      path.join(dir, 'web-candidate.json'),
      JSON.stringify({ tag: tags.web, id: inspect(tags.web).Id, buildId }),
    );
    console.log('Full Next production build PASS ' + buildId);
    return;
  }
  if (mode === 'deploy') {
    guard(base);
    accepted('ads-p0-build');
    accepted('ads-p0-artifact');
    accepted('ads-p0-candidate-ui');
    for (const service of ['api', 'web'])
      assert.equal(
        inspect(tags[service]).Id,
        JSON.parse(fs.readFileSync(path.join(dir, service + '-candidate.json'))).id,
        'Candidate tag changed after acceptance ' + service,
      );
    let attempted = false;
    try {
      attempted = true;
      cmd(
        [
          ...compose,
          '-f',
          'deploy/local-content-ads-p0.yml',
          'up',
          '-d',
          '--no-deps',
          '--no-build',
          'api',
          'web',
        ],
        'deploy-api-web',
        180000,
      );
      cmd(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
      await ready();
      const current = B.runtime();
      assert(
        base.runtime
          .filter((c) => !['marketingspa-api', 'marketingspa-web'].includes(c.name))
          .every((c) => current.some((n) => eq(c, n))),
        'Protected runtime changed',
      );
      for (const service of ['api', 'web'])
        assert.equal(
          current.find((c) => c.name === 'marketingspa-' + service).envDigest,
          base.runtime.find((c) => c.name === 'marketingspa-' + service).envDigest,
          'Environment changed ' + service,
        );
      const version = {
        buildId: JSON.parse(fs.readFileSync(path.join(dir, 'web-candidate.json'))).buildId,
      };
      assert.equal(
        B.docker(['exec', 'marketingspa-web', 'cat', '/app/apps/web/.next/BUILD_ID']),
        version.buildId,
      );
      fs.writeFileSync(
        path.join(B.root, 'apps/web/public/landing-page-builder-version.json'),
        JSON.stringify(version),
      );
      fs.writeFileSync(
        path.join(dir, 'deployed.json'),
        JSON.stringify(
          {
            at: new Date().toISOString(),
            version,
            runtime: current,
            source: base.source,
            noDatabaseRestore: true,
          },
          null,
          2,
        ),
      );
      console.log('Local8080 updated ' + version.buildId);
    } catch (e) {
      if (attempted) await rollback();
      throw e;
    }
    return;
  }
  if (mode === 'accept') {
    accepted('ads-p0-local-ui');
    accepted('ads-p0-local-artifact');
    const current = B.runtime();
    assert(
      base.runtime
        .filter((c) => !['marketingspa-api', 'marketingspa-web'].includes(c.name))
        .every((c) => current.some((n) => eq(c, n))),
      'Protected containers changed',
    );
    protectedSource();
    fs.writeFileSync(
      path.join(dir, 'accepted.json'),
      JSON.stringify(
        {
          at: new Date().toISOString(),
          gates: base.gates,
          localUI: accepted('ads-p0-local-ui'),
          localAPI: accepted('ads-p0-local-artifact'),
          protectedContainers: base.runtime.length - 2,
          configurationUnchanged: true,
          noDatabaseRestore: true,
        },
        null,
        2,
      ),
    );
    console.log('Local8080 accepted');
    return;
  }
  throw Error('Unknown mode');
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
