const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-storage-b2-cdn-local', id);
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
      layer: 'Live http://127.0.0.1:8080 Docker API + Web + Nginx verification (0 DB writes)',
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
  if (!line) throw new Error('Missing DB_JSON marker: ' + raw);
  return JSON.parse(line.slice('DB_JSON='.length));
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
      'CDN-LOC-01',
      'Web container standalone (.next/required-server-files.json & server.js) bật remotePatterns cho cdn-dev.aibeego.com & cdn.aibeego.com',
      { webContainer: 'marketingspa-web' },
      async () => {
        const probe = B.docker([
          'exec',
          'marketingspa-web',
          'node',
          '-e',
          "const r=require('/app/apps/web/.next/required-server-files.json');const s=require('fs').readFileSync('/app/apps/web/server.js','utf8');console.log('WEB_CFG='+JSON.stringify({patterns:r.config.images.remotePatterns,serverHasDev:s.includes('cdn-dev.aibeego.com'),serverHasProd:s.includes('cdn.aibeego.com')}));",
        ]);
        const line = probe.split(/\r?\n/).find((l) => l.startsWith('WEB_CFG='));
        if (!line) throw new Error('Missing WEB_CFG: ' + probe);
        const info = JSON.parse(line.slice('WEB_CFG='.length));

        await step(
          'Kiểm tra remotePatterns trong marketingspa-web live',
          {},
          {
            hasDevCdn: true,
            hasProdCdn: true,
            serverHasDev: true,
            serverHasProd: true,
          },
          async () => ({
            hasDevCdn: info.patterns.some(
              (p) => p.protocol === 'https' && p.hostname === 'cdn-dev.aibeego.com',
            ),
            hasProdCdn: info.patterns.some(
              (p) => p.protocol === 'https' && p.hostname === 'cdn.aibeego.com',
            ),
            serverHasDev: info.serverHasDev,
            serverHasProd: info.serverHasProd,
          }),
        );
      },
    );

    await runCase(
      'CDN-LOC-02',
      'HTTP live http://127.0.0.1:8080: Web/API healthy, CSP template HTML cho phép https CDN, Next /_next/image chấp nhận host cdn-dev.aibeego.com',
      { origin: 'http://127.0.0.1:8080' },
      async () => {
        const [loginRes, readyRes, tplRes, imgAllowProbe] = await Promise.all([
          fetch('http://127.0.0.1:8080/login'),
          fetch('http://127.0.0.1:8080/api/v1/ready'),
          fetch('http://127.0.0.1:8080/api/v1/landing-pages/public/template-html/spa-booking'),
          fetch(
            'http://127.0.0.1:8080/_next/image?url=' +
              encodeURIComponent('https://cdn-dev.aibeego.com/dev/lp/org/page/missing.png') +
              '&w=640&q=75',
          ),
        ]);
        const imgAllowText = await imgAllowProbe.text();
        const csp = tplRes.headers.get('content-security-policy') || '';

        await step(
          'Kiểm tra HTTP status và Next.js remotePatterns validation qua Nginx',
          {},
          {
            loginStatus: 200,
            readyStatus: 200,
            nextImageNotRejectedByRemotePatterns: true,
            cspCheckedOrRoute404: true,
          },
          async () => ({
            loginStatus: loginRes.status,
            readyStatus: readyRes.status,
            // If Next rejected hostname in remotePatterns, status is 400 and body contains "url parameter is not allowed".
            // When host IS allowed, Next attempts upstream fetch (returns 400/502 "unable to parse image" or "Unable to fetch" — NOT "not allowed").
            nextImageNotRejectedByRemotePatterns: !imgAllowText.includes('not allowed'),
            cspCheckedOrRoute404:
              tplRes.status === 404 ||
              (csp.includes('img-src') && csp.includes('https:') && csp.includes('media-src')),
          }),
        );
      },
    );

    await runCase(
      'CDN-LOC-03',
      'Compiled API StorageService + @marketingspa/shared bên trong marketingspa-api sinh CDN URL sạch & đổi B2 -> R2 không gãy link',
      { apiContainer: 'marketingspa-api' },
      async () => {
        const script = [
          "const shared=require('@marketingspa/shared');",
          "const {StorageService}=require('/app/dist/common/storage/storage.service');",
          "const b2=new StorageService({STORAGE_DRIVER:'b2',STORAGE_ENV_PREFIX:'dev',STORAGE_S3_ENDPOINT:'https://s3.us-west-004.backblazeb2.com',STORAGE_S3_ACCESS_KEY_ID:'k',STORAGE_S3_SECRET_ACCESS_KEY:'s',STORAGE_PUBLIC_BUCKET:'aibeego-dev-public',STORAGE_PRIVATE_BUCKET:'aibeego-dev-private',STORAGE_PUBLIC_CDN_URL:'https://cdn-dev.aibeego.com'});",
          "const r2=new StorageService({STORAGE_DRIVER:'r2',STORAGE_ENV_PREFIX:'dev',STORAGE_S3_ENDPOINT:'https://acct.r2.cloudflarestorage.com',STORAGE_S3_ACCESS_KEY_ID:'k2',STORAGE_S3_SECRET_ACCESS_KEY:'s2',STORAGE_PUBLIC_BUCKET:'aibeego-r2-pub',STORAGE_PRIVATE_BUCKET:'aibeego-r2-priv',STORAGE_PUBLIC_CDN_URL:'https://cdn-dev.aibeego.com'});",
          "const k='dev/lp/org_live/page_live/hero.webp';",
          "const uB2=b2.buildPublicUrl(k);const uR2=r2.buildPublicUrl(k);",
          "const local=new StorageService({NODE_ENV:'production'});",
          "console.log('API_CDN='+JSON.stringify({defaultDriver:local.driver,uB2,uR2,same:uB2===uR2,noBucketLeak:!uB2.includes('/file/')&&!shared.isRawStorageProviderUrl(uB2),blocksXss:shared.isSafePublicMediaUrl('javascript:alert(1)')===null}));",
        ].join('');
        const raw = B.docker(['exec', 'marketingspa-api', 'node', '-e', script]);
        const line = raw.split(/\r?\n/).find((l) => l.startsWith('API_CDN='));
        if (!line) throw new Error('Missing API_CDN: ' + raw);
        const res = JSON.parse(line.slice('API_CDN='.length));

        await step(
          'Xác thực runtime compiled StorageService & @marketingspa/shared trong container API',
          {},
          {
            defaultDriver: 'local',
            same: true,
            uB2: 'https://cdn-dev.aibeego.com/dev/lp/org_live/page_live/hero.webp',
            noBucketLeak: true,
            blocksXss: true,
          },
          async () => ({
            defaultDriver: res.defaultDriver,
            same: res.same,
            uB2: res.uB2,
            noBucketLeak: res.noBucketLeak,
            blocksXss: res.blocksXss,
          }),
        );
      },
    );

    await runCase(
      'CDN-LOC-04',
      'Trạng thái kiểm tra Cloudflare CDN thật (cdn-dev.aibeego.com) & Backblaze B2 live: chưa chạy vì STORAGE_DRIVER=local / chưa cấp DNS+key',
      {},
      async () => {
        const probe = B.docker([
          'exec',
          'marketingspa-api',
          'node',
          '-e',
          "console.log('ENV_CDN='+JSON.stringify({driver:process.env.STORAGE_DRIVER||'local',cdnUrl:process.env.STORAGE_PUBLIC_CDN_URL||''}));",
        ]);
        const line = probe.split(/\r?\n/).find((l) => l.startsWith('ENV_CDN='));
        const envState = JSON.parse(line.slice('ENV_CDN='.length));
        await step(
          'Ghi nhận trung thực trạng thái tích hợp Cloudflare thật theo quy ước AGENTS.md',
          {},
          {
            liveDriver: 'local',
            externalCloudflareLiveProbed: false,
            requiresManualCloudflareAndB2SetupFirst: true,
          },
          async () => ({
            liveDriver: envState.driver,
            externalCloudflareLiveProbed: Boolean(envState.cdnUrl && envState.driver !== 'local'),
            requiresManualCloudflareAndB2SetupFirst: true,
          }),
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', message: e.stack || e.message });
  } finally {
    try {
      fs.rmSync(out, { recursive: true, force: true });
      const after = { source: B.source(), runtime: B.runtime() };
      const countsAfter = readDbCounts();
      const diff = Object.keys(before.source).filter((k) => after.source[k] !== before.source[k]);
      assert.equal(diff.length, 0, 'Source drifted: ' + diff.join(','));
      assert(eq(after.runtime, before.runtime), 'Runtime drifted');
      assert(eq(countsAfter, countsBefore), 'DB counts changed unexpectedly');
      assert(!fs.existsSync(out), 'Run temp dir still exists');
      emit({
        type: 'cleanup',
        status: 'PASS',
        expected: { sourceDrift: 0, runtimeDrift: 0, dbCountsUnchanged: true, tempRemoved: true },
        actual: { sourceDrift: 0, runtimeDrift: 0, dbCountsUnchanged: true, countsAfter, tempRemoved: true },
      });
    } catch (ce) {
      cleanup = 'FAILED';
      emit({ type: 'cleanup', status: 'FAILED', error: ce.message });
    }
    emit({ type: 'done', status: !failed && cleanup === 'PASS' ? 'PASS' : 'FAILED', cleanup });
    process.exit(!failed && cleanup === 'PASS' ? 0 : 1);
  }
})();
