const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-storage-resilience-security', 'local-work-' + id);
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
      layer: 'Live http://127.0.0.1:8080 Docker API + Web verification (0 website DB writes)',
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
      'RES-LOC-01',
      'http://127.0.0.1:8080 Health/Ready/Login 200, /uploads/work & /uploads/hrm 403, scan-committed-secrets PASS',
      { baseUrl: 'http://127.0.0.1:8080' },
      async () => {
        await step(
          'Kiểm tra live HTTP endpoints + chặn truy cập trực tiếp work/hrm + quét lộ secret',
          {},
          {
            health: 200,
            ready: 200,
            login: 200,
            workDirectStatus: 403,
            hrmDirectStatus: 403,
            secretScanExit: 0,
          },
          async () => {
            const [health, ready, login, workRes, hrmRes] = await Promise.all(
              [
                '/api/v1/health',
                '/api/v1/ready',
                '/login',
                '/uploads/work/nonexistent.pdf',
                '/uploads/hrm/nonexistent.pdf',
              ].map((p) =>
                fetch('http://127.0.0.1:8080' + p, {
                  signal: AbortSignal.timeout(5000),
                }).then((r) => r.status),
              ),
            );
            const scan = spawnSync('node', ['scripts/scan-committed-secrets.cjs'], {
              cwd: B.root,
              encoding: 'utf8',
            });
            return {
              health,
              ready,
              login,
              workDirectStatus: workRes,
              hrmDirectStatus: hrmRes,
              secretScanExit: scan.status,
            };
          },
        );
      },
    );

    await runCase(
      'RES-LOC-02',
      'Compiled S3V4Client + StorageService trong marketingspa-api live: Retry 503->200, Outage 503, Slot release & Secret-redacted OpsAlert',
      { apiContainer: 'marketingspa-api' },
      async () => {
        const script = [
          "const {StorageService}=require('/app/dist/common/storage/storage.service');",
          '(async()=>{',
          '  let calls=0;',
          '  const alerts=[];',
          '  const svc=new StorageService({',
          "    STORAGE_DRIVER:'b2',STORAGE_ENV_PREFIX:'dev',STORAGE_S3_ENDPOINT:'https://s3.us-west-004.backblazeb2.com',",
          "    STORAGE_S3_REGION:'us-west-004',STORAGE_S3_ACCESS_KEY_ID:'k',STORAGE_S3_SECRET_ACCESS_KEY:'sec-live-123',",
          "    STORAGE_PUBLIC_BUCKET:'pub-b',STORAGE_PRIVATE_BUCKET:'priv-b',STORAGE_S3_MAX_RETRIES:'2',STORAGE_S3_RETRY_BASE_MS:'10'",
          '  },{',
          '    fetchImpl:async()=>{',
          '      calls++;',
          "      if(calls===1) return new Response('<Error><Code>SlowDown</Code></Error>',{status:503});",
          "      return new Response(null,{status:200,headers:{etag:'\"et-1\"'}});",
          '    },',
          '    sleepImpl:async()=>{},',
          '    onAlert:(a)=>alerts.push(a),',
          '  });',
          "  const privKey=svc.buildPrivateOrgKey('hrm','org-1','doc.pdf');",
          "  const priv=await svc.createPrivateReadUrlForOrg('org-1',{objectKey:privKey});",
          "  const head=await svc.headObjectForOrg('org-1','private',privKey);",
          '  const outSvc=new StorageService({',
          "    STORAGE_DRIVER:'b2',STORAGE_ENV_PREFIX:'dev',STORAGE_S3_ENDPOINT:'https://s3.us-west-004.backblazeb2.com',",
          "    STORAGE_S3_REGION:'us-west-004',STORAGE_S3_ACCESS_KEY_ID:'k',STORAGE_S3_SECRET_ACCESS_KEY:'sec-live-123',",
          "    STORAGE_PUBLIC_BUCKET:'pub-b',STORAGE_PRIVATE_BUCKET:'priv-b',STORAGE_S3_MAX_RETRIES:'1',STORAGE_S3_RETRY_BASE_MS:'10'",
          '  },{',
          "    fetchImpl:async()=>{const e=new Error('timeout');e.name='AbortError';throw e;},",
          '    sleepImpl:async()=>{},',
          '  });',
          '  let outStatus=0;',
          '  const tx={$executeRaw:async()=>1,subscription:{findFirst:async()=>null},planStoredFile:{findMany:async()=>[],create:async()=>{}},mediaAsset:{findFirst:async()=>null,create:async()=>({id:"1"})}};',
          "  try{ await outSvc.uploadOrganizationAsset({...tx,$transaction:async(fn)=>fn(tx)},{organizationId:'org-1',visibility:'public',module:'landing_page',purpose:'artwork',entityId:'p1',objectKey:'dev/lp/org-1/p1/a.webp',body:Buffer.from('ab'),contentType:'image/webp',originalName:'a.webp'}); }",
          '  catch(e){ outStatus=typeof e.getStatus==="function"?e.getStatus():0; }',
          '  console.log("LOC_OUT="+JSON.stringify({calls,etag:head.etag,hasPrivateNoStore:decodeURIComponent(priv.url).includes("private, no-store"),outStatus,inFlightAfterOutage:outSvc.getOpsSnapshot().inFlightOps,retryCounter:svc.getOpsSnapshot().counters.retries}));',
          '})();',
        ].join('\n');

        await step(
          'Thực thi compiled /app/dist/common/storage/storage.service.js bên trong container live',
          {},
          {
            calls: 2,
            etag: 'et-1',
            hasPrivateNoStore: true,
            outStatus: 503,
            inFlightAfterOutage: 0,
            retryCounter: 1,
          },
          async () => {
            const b64 = Buffer.from(script, 'utf8').toString('base64');
            const raw = B.docker([
              'exec',
              'marketingspa-api',
              'node',
              '-e',
              `eval(Buffer.from("${b64}","base64").toString())`,
            ]);
            const line = raw.split(/\r?\n/).find((l) => l.startsWith('LOC_OUT='));
            if (!line) throw new Error('Missing LOC_OUT: ' + raw);
            return JSON.parse(line.slice('LOC_OUT='.length));
          },
        );
      },
    );

    await runCase(
      'RES-LOC-03',
      'Compiled MediaLifecycleService + WorkManagementController trong marketingspa-api live: 409 MEDIA_IN_USE, Soft Delete/Restore/Purge & header no-store',
      { apiContainer: 'marketingspa-api' },
      async () => {
        const script = [
          "const {StorageService}=require('/app/dist/common/storage/storage.service');",
          "const {MediaLifecycleService}=require('/app/dist/common/storage/media-lifecycle.service');",
          "const {WorkManagementController}=require('/app/dist/work-management/work-management.controller');",
          '(async()=>{',
          "  const asset={id:'a1',organizationId:'org-z',storageDriver:'local',visibility:'public',bucket:null,objectKey:'public/landing-pages/org-z/p1/h.webp',thumbObjectKey:null,publicUrl:'/uploads/public/landing-pages/org-z/p1/h.webp',thumbPublicUrl:null,sizeBytes:100n,thumbSizeBytes:0n,deletedAt:null,purgedAt:null};",
          '  let inUseCode="", restoredStatus="";',
          '  const db={',
          '    $transaction:async(fn)=>fn(db),',
          '    $executeRaw:async()=>1,',
          '    mediaAsset:{findFirst:async()=>asset,findMany:async()=>[asset],count:async()=>0,update:async({data})=>{Object.assign(asset,data);return asset;}},',
          "    planStoredFile:{deleteMany:async()=>({count:1})},",
          "    landingPage:{findMany:async()=>[{id:'p1',name:'LP Live',status:'PUBLISHED',ogImage:null,draftSpec:{},publishedSpec:{img:asset.publicUrl}}]},",
          '    autoPost:{findMany:async()=>[]},adDraft:{findMany:async()=>[]},contentAiProject:{findMany:async()=>[]},marketingAutopilotDraft:{findMany:async()=>[]},',
          '  };',
          '  const svc=new StorageService();',
          '  const lc=new MediaLifecycleService(svc);',
          "  try{await lc.softDeleteMediaAsset(db,{organizationId:'org-z',assetId:'a1'});}catch(e){inUseCode=e.getResponse().code;}",
          '  db.landingPage.findMany=async()=>[];',
          "  const sd=await lc.softDeleteMediaAsset(db,{organizationId:'org-z',assetId:'a1'});",
          "  const rs=await lc.restoreMediaAsset(db,{organizationId:'org-z',assetId:'a1'});",
          '  restoredStatus=rs.status;',
          '  const wc=new WorkManagementController({},{downloadAttachment:async()=>({mimeType:"application/pdf",originalName:"x.pdf",file:Buffer.from("x")})});',
          '  const hdrs={};',
          "  await wc.downloadFile({organizationId:'org-z',id:'u'},'f1',{set:(h)=>Object.assign(hdrs,h)});",
          '  console.log("LC_OUT="+JSON.stringify({inUseCode,softDeletedStatus:sd.status,restoredStatus,cacheControl:hdrs["Cache-Control"],nosniff:hdrs["X-Content-Type-Options"]}));',
          '})();',
        ].join('\n');

        await step(
          'Compiled MediaLifecycleService & WorkManagementController trả 409 MEDIA_IN_USE + Soft Delete/Restore + Cache-Control: private, no-store',
          {},
          {
            inUseCode: 'MEDIA_IN_USE',
            softDeletedStatus: 'SOFT_DELETED',
            restoredStatus: 'ACTIVE',
            cacheControl: 'private, no-store',
            nosniff: 'nosniff',
          },
          async () => {
            const b64 = Buffer.from(script, 'utf8').toString('base64');
            const raw = B.docker([
              'exec',
              'marketingspa-api',
              'node',
              '-e',
              `eval(Buffer.from("${b64}","base64").toString())`,
            ]);
            const line = raw.split(/\r?\n/).find((l) => l.startsWith('LC_OUT='));
            if (!line) throw new Error('Missing LC_OUT: ' + raw);
            return JSON.parse(line.slice('LC_OUT='.length));
          },
        );
      },
    );

    await runCase(
      'RES-LOC-04',
      'Live marketingspa-web compiled chunks chứa UI Thùng rác/Khôi phục & DB/Container Baseline nguyên vẹn',
      { webContainer: 'marketingspa-web' },
      async () => {
        await step(
          'Xác minh Web chunk có marker Thùng rác/Khôi phục & MEDIA_IN_USE và counts/containers không đổi',
          {},
          {
            trashUiInWebChunks: true,
            mediaInUseHandlingInWebChunks: true,
            dbCountsUnchanged: true,
            containerCountUnchanged: true,
          },
          async () => {
            const grepOut = B.docker([
              'exec',
              'marketingspa-web',
              'sh',
              '-c',
              "grep -R -q 'MEDIA_IN_USE' /app/apps/web/.next/static/chunks && echo 'HAS_MEDIA_IN_USE'; grep -R -q 'data-lp-media-restore' /app/apps/web/.next/static/chunks && echo 'HAS_RESTORE_BTN'; grep -R -q 'data-lp-media-delete' /app/apps/web/.next/static/chunks && echo 'HAS_DELETE_BTN'",
            ]);
            const countsNow = readDbCounts();
            const runtimeNow = B.runtime();
            return {
              trashUiInWebChunks:
                grepOut.includes('HAS_RESTORE_BTN') && grepOut.includes('HAS_DELETE_BTN'),
              mediaInUseHandlingInWebChunks: grepOut.includes('HAS_MEDIA_IN_USE'),
              dbCountsUnchanged: eq(countsNow, countsBefore),
              containerCountUnchanged: runtimeNow.length === before.runtime.length,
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
        actual: {
          runtimeContainers: afterRuntime.length,
          countsAfter,
          cleanup,
        },
      });
    } catch (e) {
      cleanup = 'FAILED';
      emit({ type: 'cleanup', status: 'FAILED', error: e.message });
    }
    emit({ type: 'done', status: !failed && cleanup === 'PASS' ? 'PASS' : 'FAILED', cleanup });
    process.exit(!failed && cleanup === 'PASS' ? 0 : 1);
  }
})();
