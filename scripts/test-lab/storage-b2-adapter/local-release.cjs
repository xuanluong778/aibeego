const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../spa-review-g0/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/storage-b2-prompt2-20261231');
const compiledDir = path.join(dir, 'compiled');
const mode = process.argv[2];

const API_TAG = 'aibeego-api:storage-b2-prompt2-20261231-local';
const API_OLD_TAG = 'aibeego-api:before-storage-b2-prompt2-20261231';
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
  const protectedOnes = beforeRuntime.filter((c) => c.name !== 'marketingspa-api');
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
  return now;
}

function readDbCounts() {
  const probe = [
    "const {PrismaClient}=require('@marketingspa/database');",
    '(async()=>{',
    '  const p=new PrismaClient();',
    '  try{',
    '    const [planFiles,pages,autoPosts,wallets]=await Promise.all([',
    '      p.planStoredFile.count(),',
    '      p.landingPage.count(),',
    '      p.autoPost.count(),',
    '      p.creditWallet.count(),',
    '    ]);',
    '    console.log(JSON.stringify({planFiles,pages,autoPosts,wallets}));',
    '  }finally{await p.$disconnect();}',
    '})();',
  ].join('');
  return JSON.parse(B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]));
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
      '/workspace/scripts/test-lab/storage-b2-adapter/compile-linux.cjs',
    ],
    'compile-linux',
    360000,
  );

  // Discover exact paths inside currently running marketingspa-api container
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

  assert(prismaClientDest.startsWith('/app/'), 'Could not locate .prisma/client in marketingspa-api');
  assert(dbDistDest.startsWith('/app/'), 'Could not locate @marketingspa/database dist in marketingspa-api');
  assert(sharedDistDest.startsWith('/app/'), 'Could not locate @marketingspa/shared dist in marketingspa-api');

  const baseImage = inspect('marketingspa-api').Image;
  command(['tag', baseImage, API_OLD_TAG], 'tag-api-base');

  const ctx = path.join(dir, 'api-ctx');
  fs.rmSync(ctx, { recursive: true, force: true });
  fs.cpSync(compiledDir, ctx, { recursive: true });

  const dockerfile = [
    `FROM ${API_OLD_TAG}`,
    `COPY prisma-client/ ${prismaClientDest}/`,
    `COPY database-dist/ ${dbDistDest}/`,
    `COPY shared-dist/ ${sharedDistDest}/`,
    'COPY api-dist/ /app/dist/',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(ctx, 'Dockerfile'), dockerfile);

  command(['build', '--rm', '--force-rm', '-t', API_TAG, ctx], 'build-api', 300000);
  const candidateId = inspect(API_TAG).Id;
  save('api-candidate.json', {
    tag: API_TAG,
    id: candidateId,
    baseImage,
    prismaClientDest,
    dbDistDest,
    sharedDistDest,
  });
  console.log('API Storage P2 image built:', candidateId.slice(0, 19));
}

async function rollback() {
  if (fs.existsSync(path.join(root, 'deploy/local-storage-b2-prompt2-rollback.yml'))) {
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-storage-b2-prompt2-rollback.yml',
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
  const apiCand = JSON.parse(fs.readFileSync(path.join(dir, 'api-candidate.json'), 'utf8'));
  assert.equal(inspect(API_TAG).Id, apiCand.id, 'API candidate image mismatch');

  const beforeRuntime = B.runtime();
  const countsBefore = readDbCounts();
  save('deploy-baseline.json', { runtime: beforeRuntime, countsBefore, at: new Date().toISOString() });

  command(['tag', inspect('marketingspa-api').Image, API_OLD_TAG], 'tag-api-rollback');

  // Apply additive SQL migration to marketingspa-postgres via psql inside postgres container
  const sqlPath = path.join(
    root,
    'packages/database/prisma/migrations/20261231112000_unified_storage_media_assets/migration.sql',
  );
  const sqlB64 = Buffer.from(fs.readFileSync(sqlPath, 'utf8'), 'utf8').toString('base64');
  B.docker([
    'exec',
    'marketingspa-api',
    'node',
    '-e',
    [
      "const {PrismaClient}=require('@marketingspa/database');",
      `const sql=Buffer.from('${sqlB64}','base64').toString('utf8');`,
      '(async()=>{',
      '  const p=new PrismaClient();',
      '  try{',
      '    const stmts=[',
      '      `ALTER TABLE "plan_stored_files" ADD COLUMN IF NOT EXISTS "storage_driver" VARCHAR(16) NOT NULL DEFAULT \'local\'`,',
      '      `CREATE TABLE IF NOT EXISTS "media_assets" ("id" TEXT NOT NULL,"organization_id" TEXT NOT NULL,"storage_driver" VARCHAR(16) NOT NULL DEFAULT \'local\',"visibility" VARCHAR(16) NOT NULL DEFAULT \'public\',"bucket" VARCHAR(120),"object_key" VARCHAR(500) NOT NULL,"thumb_object_key" VARCHAR(500),"public_url" VARCHAR(1000),"thumb_public_url" VARCHAR(1000),"module" VARCHAR(40) NOT NULL,"purpose" VARCHAR(32) NOT NULL DEFAULT \'artwork\',"entity_id" VARCHAR(64),"original_name" VARCHAR(500) NOT NULL,"mime_type" VARCHAR(120) NOT NULL,"size_bytes" BIGINT NOT NULL,"thumb_size_bytes" BIGINT NOT NULL DEFAULT 0,"width" INTEGER,"height" INTEGER,"sha256" VARCHAR(64) NOT NULL,"uploaded_by_id" VARCHAR(64),"deleted_at" TIMESTAMP(3),"purged_at" TIMESTAMP(3),"created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMP(3) NOT NULL, CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id"))`,',
      '      `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'media_assets_organization_id_fkey\') THEN ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$`,',
      '      `CREATE UNIQUE INDEX IF NOT EXISTS "media_assets_storage_driver_object_key_key" ON "media_assets"("storage_driver", "object_key")`,',
      '      `CREATE INDEX IF NOT EXISTS "media_assets_organization_id_module_deleted_at_created_at_idx" ON "media_assets"("organization_id", "module", "deleted_at", "created_at")`,',
      '      `CREATE INDEX IF NOT EXISTS "media_assets_organization_id_entity_id_deleted_at_idx" ON "media_assets"("organization_id", "entity_id", "deleted_at")`,',
      '      `CREATE INDEX IF NOT EXISTS "media_assets_organization_id_visibility_sha256_purpose_dele_idx" ON "media_assets"("organization_id", "visibility", "sha256", "purpose", "deleted_at")`,',
      '    ];',
      '    for(const s of stmts) await p.$executeRawUnsafe(s);',
      '    console.log("MIGRATION_OK");',
      '  }finally{await p.$disconnect();}',
      '})();',
    ].join(''),
  ]);

  fs.writeFileSync(
    path.join(root, 'deploy/local-storage-b2-prompt2.yml'),
    `# Local DEV (localhost:8080); scoped Unified Storage Service API image (default STORAGE_DRIVER=local).\nservices:\n  api:\n    image: ${API_TAG}\n`,
  );
  fs.writeFileSync(
    path.join(root, 'deploy/local-storage-b2-prompt2-rollback.yml'),
    `services:\n  api:\n    image: ${API_OLD_TAG}\n`,
  );

  let attempted = false;
  try {
    attempted = true;
    command(
      [
        ...composeBase,
        '-f',
        'deploy/local-storage-b2-prompt2.yml',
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
    assert.deepEqual(countsAfter, countsBefore, 'Existing DB table row counts changed during additive migration!');
    assert.equal(inspect('marketingspa-api').Image, apiCand.id);

    save('deployed.json', {
      at: new Date().toISOString(),
      api: apiCand,
      countsUnchanged: eq(countsAfter, countsBefore),
      protectedContainers: afterRuntime.length - 1,
      noDatabaseRestore: true,
    });
    console.log('DEV localhost:8080 updated cleanly with Storage P2 API & media_assets schema');
  } catch (e) {
    if (attempted) await rollback();
    throw e;
  }
}

(async () => {
  if (mode === 'build-api') compileAndBuildApi();
  else if (mode === 'deploy') await deploy();
  else if (mode === 'rollback') await rollback();
  else throw new Error('Unknown release mode: ' + mode);
})().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
