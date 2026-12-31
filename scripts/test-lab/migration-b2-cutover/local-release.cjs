const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/migration-b2-cutover-20261231');
const compiledDir = path.join(dir, 'compiled');
const mode = process.argv[2] || 'all';

const API_TAG = 'aibeego-api:migration-b2-cutover-20261231-local';
const API_OLD_TAG = 'aibeego-api:before-migration-b2-cutover-20261231';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';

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
const save = (f, v) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 2));
};

function command(args, label, timeout = 300000) {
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
    `${label} failed (exit=${r.status}): ${(errLog || outLog).slice(-2500)}`,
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
  const protectedOnes = beforeRuntime.filter((c) => c.name !== 'marketingspa-api');
  assert.equal(now.length, beforeRuntime.length, 'Container count changed');
  for (const prev of protectedOnes) {
    const curr = now.find((n) => n.name === prev.name);
    assert(curr && eq(curr, prev), 'Protected container changed: ' + prev.name);
  }
  assert.equal(
    now.find((c) => c.name === 'marketingspa-api').envDigest,
    beforeRuntime.find((c) => c.name === 'marketingspa-api').envDigest,
    'marketingspa-api environment changed unexpectedly',
  );
  return now;
}

function readDbCounts() {
  const probe = [
    "const {PrismaClient}=require('@marketingspa/database');",
    '(async()=>{',
    '  const p=new PrismaClient();',
    '  try{',
    '    const [planFiles,mediaAssets,pages,autoPosts]=await Promise.all([',
    '      p.planStoredFile.count(),p.mediaAsset.count(),p.landingPage.count(),p.autoPost.count()',
    '    ]);',
    '    console.log("COUNTS_JSON="+JSON.stringify({planFiles,mediaAssets,pages,autoPosts}));',
    '  }finally{await p.$disconnect();}',
    '})();',
  ].join('');
  const raw = B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]);
  const line = raw.split(/\r?\n/).find((l) => l.startsWith('COUNTS_JSON='));
  if (!line) throw new Error('Missing COUNTS_JSON marker: ' + raw);
  return JSON.parse(line.slice('COUNTS_JSON='.length));
}

function compileAndBuildApi() {
  fs.rmSync(compiledDir, { recursive: true, force: true });
  fs.mkdirSync(compiledDir, { recursive: true });
  command(
    [
      'run',
      '--rm',
      '--network',
      'none',
      '-e',
      'DATABASE_URL=postgresql://ci:ci@localhost:5432/ci?schema=public',
      '--entrypoint',
      'node',
      '-v',
      root + ':/workspace:ro',
      '-v',
      compiledDir + ':/output',
      BUILDDEPS_TAG,
      '/workspace/scripts/test-lab/migration-b2-cutover/compile-linux.cjs',
    ],
    'compile-linux',
    360000,
  );

  const hostSharedDist = path.join(root, 'packages/shared/dist');
  fs.rmSync(hostSharedDist, { recursive: true, force: true });
  fs.cpSync(path.join(compiledDir, 'shared-dist'), hostSharedDist, { recursive: true });

  const prismaClientDest = B.docker([
    'exec',
    'marketingspa-api',
    'sh',
    '-c',
    "find /app/node_modules/.pnpm -type d -path '*/node_modules/.prisma/client' | head -1",
  ]).trim();
  const dbDistDest = B.docker([
    'exec',
    'marketingspa-api',
    'node',
    '-e',
    "const fs=require('fs'),p=require('path');console.log(p.dirname(fs.realpathSync(require.resolve('@marketingspa/database'))))",
  ]).trim();
  const sharedDistDest = B.docker([
    'exec',
    'marketingspa-api',
    'node',
    '-e',
    "const fs=require('fs'),p=require('path');console.log(p.dirname(fs.realpathSync(require.resolve('@marketingspa/shared'))))",
  ]).trim();

  const apiBaseImage = inspect('marketingspa-api').Image;
  command(['tag', apiBaseImage, API_OLD_TAG], 'tag-api-base');

  const apiCtx = path.join(dir, 'api-ctx');
  fs.rmSync(apiCtx, { recursive: true, force: true });
  fs.cpSync(compiledDir, apiCtx, { recursive: true });
  fs.writeFileSync(
    path.join(apiCtx, 'Dockerfile'),
    [
      `FROM ${API_OLD_TAG}`,
      `COPY prisma-client/ ${prismaClientDest}/`,
      `COPY database-dist/ ${dbDistDest}/`,
      `COPY shared-dist/ ${sharedDistDest}/`,
      'COPY api-dist/ /app/dist/',
      '',
    ].join('\n'),
  );
  command(['build', '--rm', '--force-rm', '-t', API_TAG, apiCtx], 'build-api', 300000);

  const apiCand = { tag: API_TAG, id: inspect(API_TAG).Id, baseImage: apiBaseImage };
  save('candidates.json', { api: apiCand });
  console.log('Prompt 6 API candidate built:', apiCand.id.slice(0, 19));
}

async function rollback() {
  if (fs.existsSync(path.join(root, 'deploy/local-migration-b2-cutover-rollback.yml'))) {
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-migration-b2-cutover-rollback.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'api',
      ],
      'rollback-api',
      180000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'rollback-nginx');
    await healthy();
  }
}

async function deploy() {
  const cands = JSON.parse(fs.readFileSync(path.join(dir, 'candidates.json'), 'utf8'));
  assert.equal(inspect(API_TAG).Id, cands.api.id, 'API candidate ID mismatch');

  const beforeRuntime = B.runtime();
  const countsBefore = readDbCounts();
  save('deploy-baseline.json', {
    runtime: beforeRuntime,
    countsBefore,
    at: new Date().toISOString(),
  });

  const curApiImg = inspect('marketingspa-api').Image;
  if (curApiImg !== cands.api.id) command(['tag', curApiImg, API_OLD_TAG], 'tag-api-rollback');

  fs.writeFileSync(
    path.join(root, 'deploy/local-migration-b2-cutover.yml'),
    [
      '# Local DEV (localhost:8080); scoped Prompt 6 API image updating listMedia dedup across migrated + safety-net disk files.',
      'services:',
      '  api:',
      `    image: ${API_TAG}`,
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-migration-b2-cutover-rollback.yml'),
    ['services:', '  api:', `    image: ${API_OLD_TAG}`, ''].join('\n'),
  );

  let attempted = false;
  try {
    attempted = true;
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-migration-b2-cutover.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'api',
      ],
      'deploy-api',
      180000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
    await healthy();

    const afterRuntime = protect(beforeRuntime);
    const countsAfter = readDbCounts();
    assert.deepEqual(countsAfter, countsBefore, 'DB counts changed unexpectedly during deploy');
    assert.equal(inspect('marketingspa-api').Image, cands.api.id);

    save('deployed.json', {
      at: new Date().toISOString(),
      api: cands.api,
      countsUnchanged: eq(countsAfter, countsBefore),
      protectedContainers: afterRuntime.length - 1,
      noDatabaseRestore: true,
    });
    console.log('DEV localhost:8080 API updated cleanly for Prompt 6');
  } catch (e) {
    if (attempted) await rollback();
    throw e;
  }
}

(async () => {
  if (mode === 'build') compileAndBuildApi();
  else if (mode === 'deploy') await deploy();
  else if (mode === 'rollback') await rollback();
  else if (mode === 'all') {
    compileAndBuildApi();
    await deploy();
  } else {
    throw new Error('Unknown mode: ' + mode);
  }
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
