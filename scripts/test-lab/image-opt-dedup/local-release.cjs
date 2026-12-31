const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/image-opt-dedup-20261231');
const compiledDir = path.join(dir, 'compiled');
const mode = process.argv[2] || 'all';
const baseWebCtx = path.join(root, 'tmp/lp-corner-text-wrap-deploy/web-ctx-7bda7830e3ba');

const API_TAG = 'aibeego-api:image-opt-dedup-20261231-local';
const API_OLD_TAG = 'aibeego-api:before-image-opt-dedup-20261231';
const WEB_TAG = 'aibeego-web:image-opt-dedup-20261231-local';
const WEB_OLD_TAG = 'aibeego-web:before-image-opt-dedup-20261231';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';

const P3_P4_WEB_OVERLAY_FILES = [
  'packages/shared/src/cdn-media.ts',
  'packages/shared/src/index.ts',
  'packages/shared/src/landing-page-html-import.ts',
  'packages/shared/src/landing-page-lifecycle.ts',
  'packages/shared/src/landing-page-template-content.ts',
  'apps/web/next.config.js',
  'apps/web/src/components/landing-pages/landing-page-agency-portfolio-blocks.tsx',
  'apps/web/src/components/landing-pages/landing-page-blank-starter-block.tsx',
  'apps/web/src/components/landing-pages/landing-page-industry-extras.tsx',
  'apps/web/src/components/landing-pages/landing-page-local-service-blocks.tsx',
  'apps/web/src/components/landing-pages/landing-page-media-modal.tsx',
  'apps/web/src/components/landing-pages/landing-page-renderer.tsx',
  'apps/web/src/components/landing-pages/landing-page-restaurant-blocks.tsx',
  'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
  'apps/web/src/components/landing-pages/landing-page-website-blocks.tsx',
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
const envMap = (c) =>
  Object.fromEntries(
    c.Config.Env.map((s) => {
      const i = s.indexOf('=');
      return [s.slice(0, i), s.slice(i + 1)];
    }),
  );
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
        ['/login', '/api/v1/health', '/api/v1/ready', '/landing-page-builder-version.json'].map(
          (p) => fetch('http://127.0.0.1:8080' + p, { signal: AbortSignal.timeout(3000) }).then((r) => r.status),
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
  assert(fs.existsSync(baseWebCtx), 'Missing verified Web base context: ' + baseWebCtx);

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
      '/workspace/scripts/test-lab/image-opt-dedup/compile-linux.cjs',
    ],
    'compile-linux',
    360000,
  );

  // Sync compiled @marketingspa/shared dist into repo so Windows Test Lab resolves latest shared types cleanly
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

  // 2. Build full Next.js standalone Web image from verified base context + ONLY P3/P4 changed files
  const webInfo = inspect('marketingspa-web');
  const webBaseImage = webInfo.Image;
  command(['tag', webBaseImage, WEB_OLD_TAG], 'tag-web-base');

  const webCtx = path.join(dir, 'web-ctx');
  fs.rmSync(webCtx, { recursive: true, force: true });
  fs.cpSync(baseWebCtx, webCtx, { recursive: true });
  for (const rel of P3_P4_WEB_OVERLAY_FILES) {
    const dest = path.join(webCtx, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(root, rel), dest);
  }

  const webEnv = envMap(webInfo);
  const buildId = `lpb-p4-${crypto.randomUUID().slice(0, 12)}`;
  const buildEnv = {
    NEXT_TELEMETRY_DISABLED: '1',
    DOCKER_BUILD: 'true',
    NODE_ENV: 'production',
    LP_RELEASE_BUILD: '1',
    LP_BUILDER_RELEASE_ID: buildId,
    NEXT_PUBLIC_APP_URL: webEnv.NEXT_PUBLIC_APP_URL || 'http://localhost:8080',
    NEXT_PUBLIC_API_URL: webEnv.NEXT_PUBLIC_API_URL || 'http://localhost:8080',
    NEXT_PUBLIC_WS_URL: webEnv.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080',
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: webEnv.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
    API_INTERNAL_URL: webEnv.API_INTERNAL_URL || 'http://api:4000',
  };

  const origWebDocker = fs.readFileSync(path.join(webCtx, 'apps/web/Dockerfile'), 'utf8');
  const runnerStage = origWebDocker.slice(origWebDocker.indexOf('FROM node:20-alpine AS runner'));
  assert(runnerStage.startsWith('FROM'), 'Missing runner stage in web Dockerfile');

  const webDockerfile = [
    `FROM ${BUILDDEPS_TAG} AS builder`,
    'RUN rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/scripts',
    'COPY . .',
    'ENV ' + Object.entries(buildEnv).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' '),
    "RUN find apps/web/src apps/api/src packages/shared/src scripts -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} + && sed -i 's/\\r$//' apps/web/next.config.js && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/web build",
    runnerStage,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(webCtx, 'Prompt4Web.Dockerfile'), webDockerfile);

  command(
    [
      'build',
      '--rm',
      '--force-rm',
      '--network=none',
      '-f',
      path.join(webCtx, 'Prompt4Web.Dockerfile'),
      '-t',
      WEB_TAG,
      webCtx,
    ],
    'build-web',
    1800000,
  );
  const actualBuildId = command(
    ['run', '--rm', '--network', 'none', '--entrypoint', 'cat', WEB_TAG, '/app/apps/web/.next/BUILD_ID'],
    'read-web-build-id',
  );
  assert.equal(actualBuildId, buildId, 'Next.js BUILD_ID mismatch inside built Web image');

  const apiCand = { tag: API_TAG, id: inspect(API_TAG).Id, baseImage: apiBaseImage };
  const webCand = {
    tag: WEB_TAG,
    id: inspect(WEB_TAG).Id,
    baseImage: webBaseImage,
    buildId: actualBuildId,
    overlayFiles: P3_P4_WEB_OVERLAY_FILES,
  };
  save('candidates.json', { api: apiCand, web: webCand });
  console.log('Prompt 4 API + Web candidates built:', apiCand.id.slice(0, 19), webCand.id.slice(0, 19), actualBuildId);
}

async function rollback() {
  if (fs.existsSync(path.join(root, 'deploy/local-image-opt-dedup-rollback.yml'))) {
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-image-opt-dedup-rollback.yml',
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
    const baselineFile = path.join(dir, 'deploy-baseline.json');
    if (fs.existsSync(baselineFile)) {
      const b = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
      if (b.builderVersionJson) {
        fs.writeFileSync(
          path.join(root, 'apps/web/public/landing-page-builder-version.json'),
          b.builderVersionJson,
        );
      }
    }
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
  const verJsonPath = path.join(root, 'apps/web/public/landing-page-builder-version.json');
  const builderVersionJson = fs.existsSync(verJsonPath) ? fs.readFileSync(verJsonPath, 'utf8') : null;
  save('deploy-baseline.json', {
    runtime: beforeRuntime,
    countsBefore,
    builderVersionJson,
    at: new Date().toISOString(),
  });

  const curApiImg = inspect('marketingspa-api').Image;
  const curWebImg = inspect('marketingspa-web').Image;
  if (curApiImg !== cands.api.id) command(['tag', curApiImg, API_OLD_TAG], 'tag-api-rollback');
  if (curWebImg !== cands.web.id) command(['tag', curWebImg, WEB_OLD_TAG], 'tag-web-rollback');

  fs.writeFileSync(
    path.join(root, 'deploy/local-image-opt-dedup.yml'),
    [
      '# Local DEV (localhost:8080); scoped Prompt 4 Image Optimization, Thumbnail & Per-Org Dedup API + Web images.',
      'services:',
      '  api:',
      `    image: ${API_TAG}`,
      '  web:',
      `    image: ${WEB_TAG}`,
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-image-opt-dedup-rollback.yml'),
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
        'deploy/local-image-opt-dedup.yml',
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
    fs.writeFileSync(verJsonPath, JSON.stringify({ buildId: cands.web.buildId }));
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
    console.log('DEV localhost:8080 updated cleanly with Prompt 4 API + Web images');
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
