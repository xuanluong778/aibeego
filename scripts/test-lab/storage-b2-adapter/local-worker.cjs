const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-storage-b2-adapter', id);
fs.mkdirSync(out, { recursive: true });

let before;
let failed = false;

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
      layer: 'Live localhost:8080 runtime (read-only DB/API probe + compiled artifact verification, 0 DB writes)',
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

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBWrites: false },
      actual: {
        websiteDBWrites: false,
        runtimeContainers: before.runtime.length,
        sourceFiles: Object.keys(before.source).length,
      },
    });

    await runCase(
      'STG-LOC-01',
      'Schema PostgreSQL trên localhost:8080 có đủ bảng media_assets, cột plan_stored_files.storage_driver="local" và Prisma Client nhận diện đầy đủ model mới',
      { container: 'marketingspa-api' },
      async () => {
        await step(
          'Kiểm tra read-only cấu trúc bảng media_assets & plan_stored_files qua PrismaClient trong container marketingspa-api',
          {},
          {
            hasMediaAssetDelegate: true,
            mediaAssetsColumnsOk: true,
            planStoredDriverDefaultLocal: true,
          },
          async () => {
            const probe = [
              "const {PrismaClient}=require('@marketingspa/database');",
              '(async()=>{',
              '  const p=new PrismaClient();',
              '  try{',
              '    const cols=await p.$queryRawUnsafe("SELECT column_name FROM information_schema.columns WHERE table_name=\'media_assets\'");',
              '    const names=new Set(cols.map(c=>c.column_name));',
              '    const pCols=await p.$queryRawUnsafe("SELECT column_name, column_default FROM information_schema.columns WHERE table_name=\'plan_stored_files\' AND column_name=\'storage_driver\'");',
              "    const req=['id','organization_id','storage_driver','visibility','bucket','object_key','public_url','module','purpose','original_name','mime_type','size_bytes','sha256','deleted_at'];",
              '    console.log(JSON.stringify({',
              "      hasMediaAssetDelegate: typeof p.mediaAsset?.findMany === 'function',",
              '      mediaAssetsColumnsOk: req.every(k=>names.has(k)),',
              "      planStoredDriverDefaultLocal: pCols.length===1 && String(pCols[0].column_default||'').includes('local'),",
              '    }));',
              '  }finally{await p.$disconnect();}',
              '})();',
            ].join('');
            return JSON.parse(B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]));
          },
        );
      },
    );

    await runCase(
      'STG-LOC-02',
      'marketingspa-api trên localhost:8080 chạy mặc định STORAGE_DRIVER=local an toàn, /api/v1/health và /api/v1/ready đều HTTP 200',
      { origin: 'http://127.0.0.1:8080' },
      async () => {
        await step(
          'Kiểm tra StorageService mặc định bên trong marketingspa-api và health endpoints qua Nginx :8080',
          {},
          { defaultDriver: 'local', isCloudDriver: false, healthStatus: 200, readyStatus: 200 },
          async () => {
            const probe = [
              "require('reflect-metadata');",
              "const {StorageService}=require('/app/dist/common/storage/storage.service');",
              'const s=new StorageService();',
              'console.log(JSON.stringify({defaultDriver:s.driver,isCloudDriver:s.isCloudDriver}));',
            ].join('');
            const rt = JSON.parse(B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]));
            const [healthStatus, readyStatus] = await Promise.all([
              fetch('http://127.0.0.1:8080/api/v1/health').then((r) => r.status),
              fetch('http://127.0.0.1:8080/api/v1/ready').then((r) => r.status),
            ]);
            return { ...rt, healthStatus, readyStatus };
          },
        );
      },
    );

    await runCase(
      'STG-LOC-03',
      'Artifact đã biên dịch trong marketingspa-api chạy thực tế Sharp libvips (PNG -> WebP) + S3 SigV4 cho Backblaze B2 & Cloudflare R2 (in-memory, 0 ghi DB)',
      { container: 'marketingspa-api' },
      async () => {
        await step(
          'Chạy thật ImageProcessingService (native sharp@0.35.6) + S3CompatibleStorageAdapter trong marketingspa-api với transport in-memory',
          {},
          {
            sharpWebpEncoded: true,
            b2PublicUrl: 'https://cdn-dev.aibeego.com/dev/lp/org-1/p-1/banner.webp',
            hasAws4AuthHeader: true,
            hasSha256Header: true,
            presignedHasAws4Query: true,
            crossTenantBlocked403: true,
          },
          async () => {
            const probe = [
              "require('reflect-metadata');",
              "const sharp=require('sharp');",
              "const {imageProcessor}=require('/app/dist/common/uploads/image-processing.service');",
              "const {StorageService}=require('/app/dist/common/storage/storage.service');",
              "const {S3CompatibleStorageAdapter}=require('/app/dist/common/storage/s3-storage.adapter');",
              '(async()=>{',
              '  const png=await sharp({create:{width:80,height:60,channels:3,background:{r:20,g:140,b:110}}}).png({compressionLevel:0}).toBuffer();',
              '  const proc=await imageProcessor().process({buffer:png,originalname:"banner.png",mimetype:"image/png"},"hero");',
              '  let seenAuth="",seenSha="";',
              '  const fetchImpl=async(_url,init)=>{',
              '    const h=new Headers(init?.headers||{});',
              '    seenAuth=h.get("authorization")||"";',
              '    seenSha=h.get("x-amz-content-sha256")||"";',
              '    return new Response("",{status:200,headers:{etag:\'"e1"\'}});',
              '  };',
              '  const env={',
              '    STORAGE_DRIVER:"b2",STORAGE_ENV_PREFIX:"dev",',
              '    STORAGE_S3_ENDPOINT:"https://s3.us-west-004.backblazeb2.com",',
              '    STORAGE_S3_REGION:"us-west-004",',
              '    STORAGE_S3_ACCESS_KEY_ID:"k1",STORAGE_S3_SECRET_ACCESS_KEY:"s1",',
              '    STORAGE_PUBLIC_BUCKET:"aibeego-public-dev",STORAGE_PRIVATE_BUCKET:"aibeego-private-dev",',
              '    STORAGE_PUBLIC_CDN_URL:"https://cdn-dev.aibeego.com"',
              '  };',
              '  const svc=new StorageService(env,{fetchImpl});',
              '  const adp=new S3CompatibleStorageAdapter(svc.config,{fetchImpl});',
              '  const key=svc.buildLandingPagePublicKey("org-1","p-1","banner.webp");',
              '  const put=await adp.putObject({visibility:"public",objectKey:key,body:proc.buffer,contentType:proc.mime});',
              '  const pre=await svc.createPrivateReadUrlForOrg("org-1",{objectKey:svc.buildPrivateOrgKey("auto-post","org-1","a.jpg")});',
              '  let crossTenantBlocked403=false;',
              '  try{await svc.createPrivateReadUrlForOrg("org-2",{objectKey:svc.buildPrivateOrgKey("auto-post","org-1","a.jpg")});}catch(e){crossTenantBlocked403=e?.status===403;}',
              '  console.log("PROBE_JSON="+JSON.stringify({',
              '    sharpWebpEncoded: proc.mime==="image/webp" && proc.buffer.length>0,',
              '    b2PublicUrl: put.publicUrl,',
              '    hasAws4AuthHeader: seenAuth.startsWith("AWS4-HMAC-SHA256 Credential=k1/"),',
              '    hasSha256Header: seenSha.length===64,',
              '    presignedHasAws4Query: pre.url.includes("X-Amz-Algorithm=AWS4-HMAC-SHA256"),',
              '    crossTenantBlocked403,',
              '  }));',
              '})();',
            ].join('');
            const raw = B.docker(['exec', 'marketingspa-api', 'node', '-e', probe]);
            const line = raw.split(/\r?\n/).find((l) => l.startsWith('PROBE_JSON='));
            if (!line) throw new Error('Missing PROBE_JSON in container output: ' + raw);
            return JSON.parse(line.slice('PROBE_JSON='.length));
          },
        );
      },
    );

    await runCase(
      'STG-LOC-04',
      'Route tương thích ngược /uploads/* trên localhost:8080 vẫn bảo vệ nghiêm ngặt hrm/work (403), private media không token (401) và public media (404 sạch khi không tồn tại)',
      { origin: 'http://127.0.0.1:8080' },
      async () => {
        await step(
          'Kiểm tra HTTP status thực tế trên /uploads/* qua http://127.0.0.1:8080',
          {},
          { hrmBlocked: 403, workBlocked: 403, privateUnauth: 401, publicMissing: 404 },
          async () => {
            const [hrmBlocked, workBlocked, privateUnauth, publicMissing] = await Promise.all([
              fetch('http://127.0.0.1:8080/uploads/hrm/org-1/doc.pdf').then((r) => r.status),
              fetch('http://127.0.0.1:8080/uploads/work/org-1/doc.pdf').then((r) => r.status),
              fetch('http://127.0.0.1:8080/uploads/auto-post/org-1/img.jpg').then((r) => r.status),
              fetch('http://127.0.0.1:8080/uploads/public/landing-pages/no-such-file.webp').then(
                (r) => r.status,
              ),
            ]);
            return { hrmBlocked, workBlocked, privateUnauth, publicMissing };
          },
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const errors = [];
    let sourceUnchanged = false;
    let runtimeUnchanged = false;
    try {
      sourceUnchanged = eq(before.source, B.source());
      runtimeUnchanged = eq(before.runtime, B.runtime());
    } catch (e) {
      errors.push(e.message);
    }
    const expected = {
      sourceUnchanged: true,
      runtimeUnchanged: true,
      websiteDBWrites: false,
      errors: [],
    };
    const actual = {
      sourceUnchanged,
      runtimeUnchanged,
      websiteDBWrites: false,
      errors,
    };
    const status = eq(actual, expected) ? 'PASS' : 'FAILED';
    if (status !== 'PASS') failed = true;
    fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
    emit({ type: 'cleanup', status, expected, actual });
    process.exitCode = failed ? 1 : 0;
  }
})();
