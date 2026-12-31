const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-image-opt-dedup', 'local-work-' + id);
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
      'OPT-LOC-01',
      'Compiled ImageProcessingService trong marketingspa-api live với sharp@0.35.6 thật: concurrency=1, nén hero + thumbnail <= 400px & chặn fake .png',
      { apiContainer: 'marketingspa-api' },
      async () => {
        const script = [
          "const sharp=require('sharp');",
          "const {ImageProcessingService,imageProcessingConfig}=require('/app/dist/common/uploads/image-processing.service');",
          '(async()=>{',
          '  const cfg=imageProcessingConfig();',
          '  const svc=new ImageProcessingService(cfg);',
          '  const raw=Buffer.alloc(1600*1000*3);',
          '  let s=1337;for(let i=0;i<raw.length;i+=3){s=(s*1664525+1013904223)>>>0;raw[i]=(s>>>24)&255;raw[i+1]=(s>>>16)&255;raw[i+2]=(s>>>8)&255;}',
          '  const png=await sharp(raw,{raw:{width:1600,height:1000,channels:3}}).png({compressionLevel:1}).toBuffer();',
          '  const t0=Date.now();',
          "  const out=await svc.process({buffer:png,originalname:'hero.png',mimetype:'image/png'},'hero',{withThumbnail:true});",
          '  const elapsedMs=Date.now()-t0;',
          '  let fakeRejected=false;',
          "  try{await svc.process({buffer:Buffer.from('MZfakeexe'),originalname:'bad.png',mimetype:'image/png'},'hero');}catch{fakeRejected=true;}",
          "  console.log('LIVE_SHARP='+JSON.stringify({concurrency:sharp.concurrency(),inputBytes:png.length,outputBytes:out.sizeBytes,mime:out.mime,thumbBytes:out.thumbnail?.sizeBytes??0,thumbWidth:out.thumbnail?.width??0,elapsedMs,fakeRejected}));",
          '})();',
        ].join('');
        const raw = B.docker(['exec', 'marketingspa-api', 'node', '-e', script]);
        const line = raw.split(/\r?\n/).find((l) => l.startsWith('LIVE_SHARP='));
        if (!line) throw new Error('Missing LIVE_SHARP: ' + raw);
        const info = JSON.parse(line.slice('LIVE_SHARP='.length));

        await step(
          'Xác nhận hiệu năng Sharp live trong container marketingspa-api',
          info,
          {
            concurrency: 1,
            mime: 'image/webp',
            compressedSmaller: true,
            thumbUnder400AndLighter: true,
            fakeRejected: true,
          },
          async () => ({
            concurrency: info.concurrency,
            mime: info.mime,
            compressedSmaller: info.outputBytes < info.inputBytes,
            thumbUnder400AndLighter:
              info.thumbWidth > 0 &&
              info.thumbWidth <= 400 &&
              info.thumbBytes > 0 &&
              info.thumbBytes < info.outputBytes,
            fakeRejected: info.fakeRejected,
          }),
        );
      },
    );

    await runCase(
      'OPT-LOC-02',
      'Compiled StorageService + plan-storage trong marketingspa-api: per-Org SHA-256 dedup & cách ly tenant hoạt động chính xác',
      { apiContainer: 'marketingspa-api' },
      async () => {
        const script = [
          "const crypto=require('node:crypto');",
          "const {StorageService}=require('/app/dist/common/storage/storage.service');",
          '(async()=>{',
          '  let putCount=0;',
          '  const s3=new Map();',
          '  const fetchImpl=async(url,init)=>{',
          '    const u=new URL(url);',
          "    if(init.method==='PUT'){putCount++;s3.set(u.pathname,Buffer.from(init.body));return new Response('',{status:200,headers:{etag:'\"1\"'}});}",
          "    if(init.method==='DELETE'){s3.delete(u.pathname);return new Response('',{status:204});}",
          "    return new Response('',{status:404});",
          '  };',
          "  const st=new StorageService({STORAGE_DRIVER:'b2',STORAGE_ENV_PREFIX:'dev',STORAGE_S3_ENDPOINT:'https://s3.us-west-004.backblazeb2.com',STORAGE_S3_ACCESS_KEY_ID:'k',STORAGE_S3_SECRET_ACCESS_KEY:'s',STORAGE_PUBLIC_BUCKET:'pub',STORAGE_PRIVATE_BUCKET:'priv',STORAGE_PUBLIC_CDN_URL:'https://cdn-dev.aibeego.com'},{fetchImpl});",
          '  const assets=[];const files=[];',
          '  const tx={$executeRaw:async()=>1,subscription:{findFirst:async()=>null},planStoredFile:{findMany:async()=>[],create:async({data})=>{const r={id:crypto.randomUUID(),...data};files.push(r);return r;}},mediaAsset:{findFirst:async({where})=>assets.find(a=>a.organizationId===where.organizationId&&a.sha256===where.sha256&&a.purpose===where.purpose&&a.visibility===where.visibility&&a.deletedAt===null)||null,create:async({data})=>{const r={id:crypto.randomUUID(),deletedAt:null,...data};assets.push(r);return r;}}};',
          '  const db={...tx,$transaction:async(fn)=>fn(tx)};',
          "  const common={visibility:'public',module:'landing_page',purpose:'artwork',entityId:'p1',body:Buffer.from('same-payload'),contentType:'image/webp',originalName:'a.png',thumbnail:{body:Buffer.from('thumb'),contentType:'image/webp',width:200,height:150}};",
          "  const a1=await st.uploadOrganizationAsset(db,{...common,organizationId:'orgA',objectKey:'dev/lp/orgA/p1/a.webp'});",
          "  const a2=await st.uploadOrganizationAsset(db,{...common,organizationId:'orgA',objectKey:'dev/lp/orgA/p1/b.webp'});",
          "  const b1=await st.uploadOrganizationAsset(db,{...common,organizationId:'orgB',objectKey:'dev/lp/orgB/p1/a.webp'});",
          "  console.log('LIVE_DEDUP='+JSON.stringify({a1Dedup:a1.deduplicated,a2Dedup:a2.deduplicated,sameUrl:a1.put.publicUrl===a2.put.publicUrl,sameThumb:a1.put.thumbPublicUrl===a2.put.thumbPublicUrl,b1Dedup:b1.deduplicated,diffUrl:b1.put.publicUrl!==a1.put.publicUrl,putCount,assetCount:assets.length,fileCount:files.length}));",
          '})();',
        ].join('');
        const raw = B.docker(['exec', 'marketingspa-api', 'node', '-e', script]);
        const line = raw.split(/\r?\n/).find((l) => l.startsWith('LIVE_DEDUP='));
        if (!line) throw new Error('Missing LIVE_DEDUP: ' + raw);
        const res = JSON.parse(line.slice('LIVE_DEDUP='.length));

        await step(
          'Xác nhận runtime dedup + thumbnail trong container API',
          res,
          {
            a1Dedup: false,
            a2Dedup: true,
            sameUrl: true,
            sameThumb: true,
            b1Dedup: false,
            diffUrl: true,
            putCount: 4,
            assetCount: 2,
            fileCount: 2,
          },
          async () => res,
        );
      },
    );

    await runCase(
      'OPT-LOC-03',
      'Live Web container (http://127.0.0.1:8080): serve bundle chứa thumbnailUrl/fetchPriority/lazy-loading & giữ remotePatterns + BUILD_ID mới',
      { origin: 'http://127.0.0.1:8080' },
      async () => {
        const [loginRes, readyRes, verRes] = await Promise.all([
          fetch('http://127.0.0.1:8080/login'),
          fetch('http://127.0.0.1:8080/api/v1/ready'),
          fetch('http://127.0.0.1:8080/landing-page-builder-version.json'),
        ]);
        const verJson = await verRes.json();
        const webProbeRaw = B.docker([
          'exec',
          'marketingspa-web',
          'sh',
          '-c',
          "grep -rl 'thumbnailUrl' /app/apps/web/.next/static/chunks/ /app/apps/web/.next/server/ | head -n 1 && cat /app/apps/web/.next/BUILD_ID",
        ]);
        const lines = webProbeRaw.trim().split(/\r?\n/);

        await step(
          'Kiểm tra HTTP health, BUILD_ID live khớp artifact mới và bundle Web đã đóng gói thumbnailUrl',
          { buildId: verJson.buildId },
          {
            loginStatus: 200,
            readyStatus: 200,
            versionStatus: 200,
            hasCompiledThumbnailUrlInWebBundle: true,
            liveBuildIdMatchesDisk: true,
          },
          async () => ({
            loginStatus: loginRes.status,
            readyStatus: readyRes.status,
            versionStatus: verRes.status,
            hasCompiledThumbnailUrlInWebBundle: Boolean(lines[0] && lines[0].includes('thumbnailUrl') === false && lines[0].endsWith('.js')),
            liveBuildIdMatchesDisk: Boolean(verJson.buildId && lines[lines.length - 1] === verJson.buildId),
          }),
        );
      },
    );

    await runCase(
      'OPT-LOC-04',
      'Xác nhận toàn vẹn DB & Builder release markers (assertLandingPageBuilderBundle) trên marketingspa-web',
      {},
      async () => {
        const bundleProbe = B.docker([
          'exec',
          'marketingspa-web',
          'node',
          '-e',
          "const fs=require('fs'),p=require('path');const chunks=[];function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const n=p.join(d,f.name);if(f.isDirectory())walk(n);else if(n.endsWith('.js'))chunks.push(fs.readFileSync(n,'utf8'));}}walk('/app/apps/web/.next/static/chunks');const c=chunks.join('\\n');const req=require('/app/apps/web/.next/required-server-files.json');console.log('BUNDLE_OK='+JSON.stringify({hasElemModal:c.includes('data-lp-element-library-modal'),hasCountdown:c.includes('data-lp-countdown-library'),hasDevCdn:req.config.images.remotePatterns.some(x=>x.hostname==='cdn-dev.aibeego.com'),noNotice:!c.includes('data-lp-builder-version-notice')}));",
        ]);
        const line = bundleProbe.split(/\r?\n/).find((l) => l.startsWith('BUNDLE_OK='));
        if (!line) throw new Error('Missing BUNDLE_OK: ' + bundleProbe);
        const res = JSON.parse(line.slice('BUNDLE_OK='.length));

        await step(
          'Xác nhận Web bundle giữ đầy đủ tính năng Builder hiện hành + remotePatterns CDN',
          {},
          {
            hasElemModal: true,
            hasCountdown: true,
            hasDevCdn: true,
            noNotice: true,
          },
          async () => res,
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
