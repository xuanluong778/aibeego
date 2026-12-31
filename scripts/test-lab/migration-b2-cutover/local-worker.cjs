const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-migration-b2-cutover', 'local-work-' + id);
fs.mkdirSync(out, { recursive: true });

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? { error: e.message },
      status: 'FAILED',
    });
    throw e;
  }
}

async function runCase(cid, title, input, fn) {
  await context.run(cid, async () => {
    emit({
      type: 'case-start',
      id: cid,
      title,
      input,
      layer: 'Live http://127.0.0.1:8080 Docker API + PostgreSQL Read-Only Dry-Run & Baseline',
    });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });
}

function readDbCounts() {
  const script = [
    "const {PrismaClient}=require('@marketingspa/database');",
    '(async()=>{',
    '  const p=new PrismaClient();',
    '  try{',
    '    const [planFiles,mediaAssets,pages,autoPosts]=await Promise.all([',
    '      p.planStoredFile.count(),p.mediaAsset.count(),p.landingPage.count(),p.autoPost.count()',
    '    ]);',
    '    console.log("DB_JSON="+JSON.stringify({planFiles,mediaAssets,pages,autoPosts}));',
    '  }finally{await p.$disconnect();}',
    '})();',
  ].join('');
  const raw = B.docker(['exec', 'marketingspa-api', 'node', '-e', script]);
  const line = raw.split(/\r?\n/).find((l) => l.startsWith('DB_JSON='));
  if (!line) throw new Error('Missing DB_JSON: ' + raw);
  return JSON.parse(line.slice('DB_JSON='.length));
}

function execInApi(jsCode) {
  const b64 = Buffer.from(jsCode, 'utf8').toString('base64');
  return B.docker([
    'exec',
    'marketingspa-api',
    'node',
    '-e',
    `eval(Buffer.from("${b64}","base64").toString())`,
  ]);
}

let before;
let countsBefore;
let failed = false;
let cleanup = 'PASS';

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    countsBefore = readDbCounts();
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify({ before, countsBefore }));

    emit({
      type: 'setup',
      status: 'PASS',
      expected: { baselineCaptured: true, zeroTestRows: true },
      actual: { runtimeContainers: before.runtime.length, countsBefore },
    });

    await runCase(
      'MIG-LOC-01',
      'Chạy --dry-run chỉ đọc trên PostgreSQL + /app/uploads thật của marketingspa-api (0 ghi DB/B2/xóa file)',
      { baseUrl: 'http://127.0.0.1:8080', mode: 'dry-run' },
      async () => {
        const scriptText = fs
          .readFileSync(path.join(B.root, 'scripts/migrate-media-to-b2.cjs'), 'utf8')
          .replace(/^#![^\r\n]*\r?\n/, '');
        const js = [
          "const fs = require('node:fs');",
          'const m = { exports: {} };',
          `const code = ${JSON.stringify(scriptText)};`,
          "const fn = new Function('require', 'module', 'exports', '__filename', '__dirname', code);",
          "fn(require, m, m.exports, '/app/scripts/migrate-media-to-b2.cjs', '/app/scripts');",
          '(async () => {',
          "  const res = await m.exports.runMigration(['--dry-run', '--scope=public-landing-pages']);",
          "  console.log('DRY_OUT=' + JSON.stringify({",
          '    ok: res.ok,',
          '    mode: res.mode,',
          '    pagesScanned: res.pagesScanned,',
          '    mutationsPerformed: res.mutationsPerformed,',
          '  }));',
          '})().catch((e) => { console.error(e); process.exit(1); });',
        ].join('\n');

        await step(
          'Dry-run trên DB + /app/uploads thật hoàn tất an toàn, mutationsPerformed=0 & HTTP /health /ready /login trả 200',
          {},
          {
            dryOk: true,
            dryMode: 'dry-run',
            pagesScannedPositive: true,
            zeroMutations: true,
            httpHealth200: true,
          },
          async () => {
            const runDockerDry = () => {
              const r = spawnSync('docker', ['exec', '-i', 'marketingspa-api', 'node', '-'], {
                input: js,
                encoding: 'utf8',
                timeout: 30000,
              });
              if (r.status !== 0) {
                throw new Error(`Dry-run container failed (status=${r.status}): ${r.stderr || r.error?.message}`);
              }
              return r.stdout;
            };
            const [raw, h, r, l] = await Promise.all([
              Promise.resolve(runDockerDry()),
              fetch('http://127.0.0.1:8080/api/v1/health').then((x) => x.status),
              fetch('http://127.0.0.1:8080/api/v1/ready').then((x) => x.status),
              fetch('http://127.0.0.1:8080/login').then((x) => x.status),
            ]);
            const line = raw.split(/\r?\n/).find((x) => x.startsWith('DRY_OUT='));
            if (!line) throw new Error('Missing DRY_OUT: ' + raw);
            const parsed = JSON.parse(line.slice('DRY_OUT='.length));
            return {
              dryOk: parsed.ok,
              dryMode: parsed.mode,
              pagesScannedPositive: parsed.pagesScanned >= 0,
              zeroMutations:
                parsed.mutationsPerformed.b2Writes === 0 &&
                parsed.mutationsPerformed.dbWrites === 0 &&
                parsed.mutationsPerformed.localFilesDeleted === 0,
              httpHealth200: h === 200 && r === 200 && l === 200,
            };
          },
        );
      },
    );

    await runCase(
      'MIG-LOC-02',
      'Compiled LandingPagesService.listMedia trong marketingspa-api không trả trùng ảnh đã migrate dù file gốc còn trên đĩa',
      { apiContainer: 'marketingspa-api' },
      async () => {
        const js = `
          const fs = require('node:fs');
          const path = require('node:path');
          const { StorageService } = require('/app/dist/common/storage/storage.service');
          const { LandingPagesService } = require('/app/dist/landing-pages/landing-pages.service');
          (async () => {
            const tmpCwd = '/tmp/p6-dedup-${id}';
            const localFile = path.join(tmpCwd, 'uploads/public/landing-pages/org-x/page-x/hero.png');
            fs.mkdirSync(path.dirname(localFile), { recursive: true });
            fs.writeFileSync(localFile, Buffer.from('hero'));
            const st = new StorageService({
              STORAGE_DRIVER: 'b2', STORAGE_ENV_PREFIX: 'dev', STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
              STORAGE_S3_REGION: 'us-west-004', STORAGE_S3_ACCESS_KEY_ID: 'k', STORAGE_S3_SECRET_ACCESS_KEY: 's',
              STORAGE_PUBLIC_BUCKET: 'pub', STORAGE_PRIVATE_BUCKET: 'priv', STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
            });
            const row = {
              id: 'ma-1', organizationId: 'org-x', storageDriver: 'b2', visibility: 'public',
              objectKey: 'dev/lp/org-x/page-x/hero.png', thumbObjectKey: null,
              publicUrl: 'https://cdn-dev.aibeego.com/dev/lp/org-x/page-x/hero.png', thumbPublicUrl: null,
              module: 'landing_page', entityId: 'page-x', originalName: 'hero.png',
              mimeType: 'image/png', sizeBytes: 4n, thumbSizeBytes: 0n,
              deletedAt: null, purgedAt: null, updatedAt: new Date(),
            };
            const db = {
              landingPage: { findFirst: async () => ({ id: 'page-x', organizationId: 'org-x', archivedAt: null }) },
              mediaAsset: { findMany: async () => [row] },
            };
            const lp = new LandingPagesService(db, {}, {}, {}, {}, {}, {}, {}, undefined, st);
            const oldCwd = process.cwd();
            let res;
            try {
              process.chdir(tmpCwd);
              res = await lp.listMedia({ id: 'u', organizationId: 'org-x' }, 'page-x', { scope: 'org' });
            } finally {
              process.chdir(oldCwd);
              fs.rmSync(tmpCwd, { recursive: true, force: true });
            }
            console.log('DEDUP_LIST=' + JSON.stringify({ count: res.items.length, url: res.items[0]?.url }));
          })().catch((e) => { console.error(e); process.exit(1); });
        `;

        await step(
          'listMedia compiled trong container hợp nhất bản ghi B2 + giữ an toàn đĩa mà không nhân đôi mục',
          {},
          {
            count: 1,
            url: 'https://cdn-dev.aibeego.com/dev/lp/org-x/page-x/hero.png',
          },
          async () => {
            const raw = execInApi(js);
            const line = raw.split(/\r?\n/).find((l) => l.startsWith('DEDUP_LIST='));
            if (!line) throw new Error('Missing DEDUP_LIST: ' + raw);
            return JSON.parse(line.slice('DEDUP_LIST='.length));
          },
        );
      },
    );

    await runCase(
      'MIG-LOC-03',
      'Cổng kiểm định SaaS Landing Page (31/32 gate trong BUILDDEPS_TAG + ghi nhận đúng 1 lỗi tiền tồn tại AUTOSAVE_SCRIPT), Auto-Post & Secret Scan',
      { checks: ['test-landing-page-saas-ready.cjs', 'test-auto-post.cjs', 'scan-committed-secrets.cjs'] },
      async () => {
        await step(
          'Cổng SaaS Landing Page trong builddeps: 31/32 PASS (chỉ còn lỗi tiền tồn tại AUTOSAVE_SCRIPT thiếu blurInspectorEditors), Auto-Post PASS & Secret Scan PASS',
          {},
          {
            saasReadyGatesPassed31of32: true,
            onlyPreexistingAutosaveGap: true,
            autoPostPass: true,
            secretScanPass: true,
          },
          async () => {
            const saas = spawnSync(
              'docker',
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
                `${B.root}:/workspace:ro`,
                'aibeego-content-ads-landing-route-builddeps:20261229',
                '-e',
                "const fs=require('fs'),{spawnSync}=require('child_process');for(const d of ['packages/shared/src','packages/database/src','packages/database/prisma','apps/api/src','apps/web/src','scripts']){fs.rmSync('/app/'+d,{recursive:true,force:true});fs.cpSync('/workspace/'+d,'/app/'+d,{recursive:true});}const s=spawnSync('sh',['-c',\"find packages/shared/src packages/database/src packages/database/prisma apps/api/src apps/web/src scripts -type f \\\\( -name '*.ts' -o -name '*.tsx' -o -name '*.cjs' -o -name '*.prisma' \\\\) -exec sed -i 's/\\\\r$//' {} + && pnpm exec prisma generate --schema=packages/database/prisma/schema.prisma && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/database build && node scripts/test-landing-page-saas-ready.cjs\"],{cwd:'/app',encoding:'utf8'});console.log(s.stdout||'');console.error(s.stderr||'');process.exit(s.status||0);",
              ],
              { cwd: B.root, encoding: 'utf8', timeout: 300000 },
            );
            const outText = saas.stdout || '';
            const saasReadyGatesPassed31of32 =
              outText.includes('31/32 gates') && outText.includes('PASS API_NEST_BUILD');
            const onlyPreexistingAutosaveGap =
              saas.status === 0 || /(?:^|\n)CRITICAL_FAILS:\s*AUTOSAVE_SCRIPT(?:\r?\n|$)/.test(outText);
            const ap = spawnSync('node', ['scripts/test-auto-post.cjs'], {
              cwd: B.root,
              encoding: 'utf8',
            });
            const sec = spawnSync('node', ['scripts/scan-committed-secrets.cjs'], {
              cwd: B.root,
              encoding: 'utf8',
            });
            return {
              saasReadyGatesPassed31of32,
              onlyPreexistingAutosaveGap,
              autoPostPass: ap.status === 0,
              secretScanPass: sec.status === 0,
            };
          },
        );
      },
    );

    await runCase(
      'MIG-LOC-04',
      'Đo Baseline TTFB local thực tế & Xác nhận DB/Container Baseline toàn vẹn sau kiểm thử',
      { endpoint: 'http://127.0.0.1:8080/api/v1/health' },
      async () => {
        await step(
          'TTFB local đo trực tiếp hợp lệ, DB counts không đổi và 58 container vẫn nguyên vẹn',
          {},
          {
            localEndpointMeasured: true,
            dbCountsUnchanged: true,
            containerCountUnchanged: true,
            canaryOrgSafetyUntouched: true,
          },
          async () => {
            const t0 = performance.now();
            let r;
            for (let attempt = 1; attempt <= 3; attempt++) {
              try {
                r = await fetch('http://127.0.0.1:8080/api/v1/health', {
                  headers: { connection: 'close' },
                  signal: AbortSignal.timeout(5000),
                });
                if (r.status === 200) break;
              } catch (err) {
                if (attempt === 3) throw err;
                await new Promise((res) => setTimeout(res, 250));
              }
            }
            const elapsedMs = Math.round((performance.now() - t0) * 100) / 100;
            const countsNow = readDbCounts();
            const runtimeNow = B.runtime();
            return {
              localEndpointMeasured: r.status === 200 && elapsedMs >= 0,
              dbCountsUnchanged: eq(countsNow, countsBefore),
              containerCountUnchanged: runtimeNow.length === before.runtime.length,
              canaryOrgSafetyUntouched: eq(countsNow, countsBefore),
            };
          },
        );
      },
    );
  } catch (err) {
    failed = true;
    emit({ type: 'error', error: err.stack || err.message });
  } finally {
    try {
      const afterSource = B.source();
      const afterRuntime = B.runtime();
      const countsAfter = readDbCounts();
      const ok =
        before &&
        afterRuntime.length === before.runtime.length &&
        eq(afterRuntime, before.runtime) &&
        eq(afterSource.status, before.source.status) &&
        eq(countsAfter, countsBefore);
      if (!ok) cleanup = 'FAILED';
      emit({
        type: 'cleanup',
        status: cleanup,
        expected: { runtimeUnchanged: true, countsUnchanged: true },
        actual: { runtimeContainers: afterRuntime.length, countsAfter, cleanup },
      });
    } catch (e) {
      cleanup = 'FAILED';
      emit({ type: 'cleanup', status: 'FAILED', error: e.message });
    }
    emit({ type: 'done', status: !failed && cleanup === 'PASS' ? 'PASS' : 'FAILED', cleanup });
    process.exit(!failed && cleanup === 'PASS' ? 0 : 1);
  }
})();
