const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/storage-b2-cdn-20261231');
const compiledDir = path.join(dir, 'compiled');
const mode = process.argv[2] || 'all';
const reuseCompiled = process.argv.includes('--reuse-compiled');

const API_TAG = 'aibeego-api:storage-b2-cdn-20261231-local';
const API_OLD_TAG = 'aibeego-api:before-storage-b2-cdn-20261231';
const WEB_TAG = 'aibeego-web:storage-b2-cdn-20261231-local';
const WEB_OLD_TAG = 'aibeego-web:before-storage-b2-cdn-20261231';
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
    `${label} failed (exit=${r.status}): ${(errLog || outLog).slice(-2000)}`,
  );
  return outLog.trim();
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
    (c) => c.name !== 'marketingspa-api' && c.name !== 'marketingspa-web',
  );
  assert.equal(now.length, beforeRuntime.length, 'Container count changed');
  for (const prev of protectedOnes) {
    const curr = now.find((n) => n.name === prev.name);
    assert(curr && eq(curr, prev), 'Protected container changed: ' + prev.name);
  }
  for (const target of ['marketingspa-api', 'marketingspa-web']) {
    assert.equal(
      now.find((c) => c.name === target).envDigest,
      beforeRuntime.find((c) => c.name === target).envDigest,
      `${target} environment changed unexpectedly`,
    );
  }
  return now;
}

function readDbCounts() {
  const probe = [
    "const {PrismaClient}=require('@marketingspa/database');",
    '(async()=>{',
    '  const p=new PrismaClient();',
    '  try{',
    '    const [planFiles,mediaAssets,pages,autoPosts]=await Promise.all([',
    '      p.planStoredFile.count(),',
    '      p.mediaAsset.count(),',
    '      p.landingPage.count(),',
    '      p.autoPost.count(),',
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

function compileAndBuildCandidates() {
  if (!reuseCompiled || !fs.existsSync(path.join(compiledDir, 'api-dist/main.js'))) {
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
        '/workspace/scripts/test-lab/storage-b2-cdn/compile-linux.cjs',
      ],
      'compile-linux',
      360000,
    );
  }

  // Sync compiled @marketingspa/shared dist into repo so Windows Test Lab resolves latest cdn-media helpers cleanly
  const hostSharedDist = path.join(root, 'packages/shared/dist');
  fs.rmSync(hostSharedDist, { recursive: true, force: true });
  fs.cpSync(path.join(compiledDir, 'shared-dist'), hostSharedDist, { recursive: true });

  // 1. Build scoped API overlay image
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

  // 2. Build scoped Web overlay image (updates standalone images.remotePatterns from apps/web/next.config.js without touching verified UI bundles)
  const webBaseImage = inspect('marketingspa-web').Image;
  command(['tag', webBaseImage, WEB_OLD_TAG], 'tag-web-base');

  const nextCfgFactory = require(path.join(root, 'apps/web/next.config.js'));
  const nextCfg = nextCfgFactory('phase-production-server');
  const targetRemotePatterns = nextCfg.images?.remotePatterns || [];
  assert(
    targetRemotePatterns.some((p) => p.hostname === 'cdn-dev.aibeego.com') &&
      targetRemotePatterns.some((p) => p.hostname === 'cdn.aibeego.com'),
    'next.config.js must configure cdn-dev.aibeego.com & cdn.aibeego.com in images.remotePatterns',
  );

  const webCtx = path.join(dir, 'web-ctx');
  fs.rmSync(webCtx, { recursive: true, force: true });
  fs.mkdirSync(webCtx, { recursive: true });
  const patchScript = [
    "const fs = require('node:fs');",
    `const patterns = ${JSON.stringify(targetRemotePatterns)};`,
    "const reqPath = '/app/apps/web/.next/required-server-files.json';",
    'const reqJson = JSON.parse(fs.readFileSync(reqPath, "utf8"));',
    'reqJson.config = reqJson.config || {};',
    'reqJson.config.images = reqJson.config.images || {};',
    'reqJson.config.images.remotePatterns = patterns;',
    'fs.writeFileSync(reqPath, JSON.stringify(reqJson));',
    "const srvPath = '/app/apps/web/server.js';",
    'const srvSrc = fs.readFileSync(srvPath, "utf8");',
    'const marker = "const nextConfig = ";',
    'const idx = srvSrc.indexOf(marker);',
    'if (idx < 0) throw new Error("Missing nextConfig line in server.js");',
    'const lineEnd = srvSrc.indexOf("\\n", idx);',
    'const cfgObj = JSON.parse(srvSrc.slice(idx + marker.length, lineEnd).trim());',
    'cfgObj.images = cfgObj.images || {};',
    'cfgObj.images.remotePatterns = patterns;',
    'const updatedSrv = srvSrc.slice(0, idx) + marker + JSON.stringify(cfgObj) + srvSrc.slice(lineEnd);',
    'fs.writeFileSync(srvPath, updatedSrv);',
    'console.log("PATCHED_WEB_CDN_REMOTE_PATTERNS_OK");',
  ].join('\n');
  fs.writeFileSync(path.join(webCtx, 'patch-web-cdn.cjs'), patchScript);
  fs.writeFileSync(
    path.join(webCtx, 'Dockerfile'),
    [
      `FROM ${WEB_OLD_TAG}`,
      'USER root',
      'COPY patch-web-cdn.cjs /tmp/patch-web-cdn.cjs',
      'RUN node /tmp/patch-web-cdn.cjs && rm -f /tmp/patch-web-cdn.cjs && chown nextjs:nodejs /app/apps/web/.next/required-server-files.json /app/apps/web/server.js',
      'USER nextjs',
      '',
    ].join('\n'),
  );
  command(['build', '--rm', '--force-rm', '-t', WEB_TAG, webCtx], 'build-web', 180000);

  const apiCand = { tag: API_TAG, id: inspect(API_TAG).Id, baseImage: apiBaseImage };
  const webCand = { tag: WEB_TAG, id: inspect(WEB_TAG).Id, baseImage: webBaseImage, remotePatterns: targetRemotePatterns };
  save('candidates.json', { api: apiCand, web: webCand });
  console.log('Prompt 3 API + Web candidates built:', apiCand.id.slice(0, 19), webCand.id.slice(0, 19));
}

async function rollback() {
  if (fs.existsSync(path.join(root, 'deploy/local-storage-b2-cdn-rollback.yml'))) {
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-storage-b2-cdn-rollback.yml',
        'up',
        '-d',
        '--no-deps',
        '--no-build',
        'api',
        'web',
      ],
      'rollback-api-web',
      180000,
    );
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'rollback-nginx');
    await healthy();
  }
}

async function deploy() {
  const cands = JSON.parse(fs.readFileSync(path.join(dir, 'candidates.json'), 'utf8'));
  assert.equal(inspect(API_TAG).Id, cands.api.id, 'API candidate ID mismatch');
  assert.equal(inspect(WEB_TAG).Id, cands.web.id, 'Web candidate ID mismatch');

  const beforeRuntime = B.runtime();
  const countsBefore = readDbCounts();
  save('deploy-baseline.json', { runtime: beforeRuntime, countsBefore, at: new Date().toISOString() });

  command(['tag', inspect('marketingspa-api').Image, API_OLD_TAG], 'tag-api-rollback');
  command(['tag', inspect('marketingspa-web').Image, WEB_OLD_TAG], 'tag-web-rollback');

  fs.writeFileSync(
    path.join(root, 'deploy/local-storage-b2-cdn.yml'),
    [
      '# Local DEV (localhost:8080); scoped B2 + Cloudflare CDN Prompt 3 API + Web images (default STORAGE_DRIVER=local).',
      'services:',
      '  api:',
      `    image: ${API_TAG}`,
      '  web:',
      `    image: ${WEB_TAG}`,
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-storage-b2-cdn-rollback.yml'),
    [
      'services:',
      '  api:',
      `    image: ${API_OLD_TAG}`,
      '  web:',
      `    image: ${WEB_OLD_TAG}`,
      '',
    ].join('\n'),
  );

  let attempted = false;
  try {
    attempted = true;
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-storage-b2-cdn.yml',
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
    command(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'reload-nginx');
    await healthy();

    const afterRuntime = protect(beforeRuntime);
    const countsAfter = readDbCounts();
    assert.deepEqual(countsAfter, countsBefore, 'DB counts changed unexpectedly during deploy');
    assert.equal(inspect('marketingspa-api').Image, cands.api.id);
    assert.equal(inspect('marketingspa-web').Image, cands.web.id);

    save('deployed.json', {
      at: new Date().toISOString(),
      api: cands.api,
      web: cands.web,
      countsUnchanged: eq(countsAfter, countsBefore),
      protectedContainers: afterRuntime.length - 2,
      noDatabaseRestore: true,
    });
    console.log('DEV localhost:8080 updated cleanly with Prompt 3 API + Web images');
  } catch (e) {
    if (attempted) await rollback();
    throw e;
  }
}

(async () => {
  if (mode === 'build') compileAndBuildCandidates();
  else if (mode === 'deploy') await deploy();
  else if (mode === 'rollback') await rollback();
  else if (mode === 'all') {
    compileAndBuildCandidates();
    await deploy();
  } else {
    throw new Error('Unknown release mode: ' + mode);
  }
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
