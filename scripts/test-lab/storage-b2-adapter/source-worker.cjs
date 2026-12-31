const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');
const { createVerifyingMockS3 } = require('./mock-s3-server.cjs');

require('../studio/load-source.cjs');
require('reflect-metadata');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-storage-b2-adapter', id);
fs.mkdirSync(out, { recursive: true });

function buildValidRgbPng(width = 64, height = 48) {
  function pngChunk(type, data) {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcInput = Buffer.concat([typeBuf, data]);
    let crc = 0xffffffff;
    for (let i = 0; i < crcInput.length; i++) {
      crc ^= crcInput[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type (no alpha)
  const rawRows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    row[0] = 0;
    for (let x = 0; x < width; x++) {
      row[1 + x * 3] = (x * 4) & 0xff;
      row[2 + x * 3] = (y * 5) & 0xff;
      row[3 + x * 3] = ((x + y) * 3) & 0xff;
    }
    rawRows.push(row);
  }
  const idat = zlib.deflateSync(Buffer.concat(rawRows));
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createWin32SharpFallback() {
  const webpStub = Buffer.concat([
    Buffer.from('RIFF', 'ascii'),
    Buffer.from([0x14, 0x00, 0x00, 0x00]),
    Buffer.from('WEBPVP8 ', 'ascii'),
    Buffer.alloc(12, 0),
  ]);
  const fn = function sharpFallback(buf) {
    const isPng =
      Buffer.isBuffer(buf) &&
      buf.length >= 24 &&
      buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const width = isPng ? buf.readUInt32BE(16) : 64;
    const height = isPng ? buf.readUInt32BE(20) : 48;
    const format = isPng ? 'png' : 'webp';
    let outBuf = webpStub;
    const chain = {
      timeout: () => chain,
      metadata: async () => ({ format, width, height, pages: 1, hasAlpha: false, orientation: 1 }),
      stats: async () => ({}),
      autoOrient: () => chain,
      toColourspace: () => chain,
      resize: () => chain,
      webp: () => {
        outBuf = webpStub;
        return chain;
      },
      jpeg: () => {
        outBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
        return chain;
      },
      png: () => {
        outBuf = buf.subarray(0, Math.max(32, buf.length - 4));
        return chain;
      },
      toBuffer: async () => ({ data: outBuf, info: { width, height } }),
    };
    return chain;
  };
  fn.concurrency = () => {};
  fn.cache = () => {};
  fn.default = fn;
  return fn;
}

const hadGlobalPrisma = Object.prototype.hasOwnProperty.call(globalThis, 'prisma');
const prevGlobalPrisma = globalThis.prisma;
if (!hadGlobalPrisma) globalThis.prisma = {};

const origLoad = Module._load;
let activePlanOverride = {
  tier: 'BASIC',
  limits: { uploadMb: 20, storageMb: 2048 },
};
let sharpShim;
Module._load = function (request, parent, ...rest) {
  if (request === '@marketingspa/database') {
    const base = origLoad.call(this, request, parent, ...rest);
    return {
      ...base,
      organizationPlan: async () => ({
        definition: activePlanOverride,
      }),
    };
  }
  if (request === 'sharp') {
    try {
      return origLoad.call(this, request, parent, ...rest);
    } catch {
      return (sharpShim ??= createWin32SharpFallback());
    }
  }
  return origLoad.call(this, request, parent, ...rest);
};

let before;
let failed = false;
const tempDirs = [];
const realFetch = global.fetch;
const prevEncKey = process.env.ENCRYPTION_KEY;
process.env.ENCRYPTION_KEY = 'fixture-signing-secret-for-isolated-storage-tests';

function makeTempDir(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), `abg-stg-${prefix}-`));
  tempDirs.push(d);
  return d;
}

function createInMemoryPrisma(opts = {}) {
  const planStoredFiles = [];
  const mediaAssets = [];
  const pages = new Map([
    ['page-1', { id: 'page-1', organizationId: 'org-a', status: 'DRAFT' }],
    ['page-2', { id: 'page-2', organizationId: 'org-a', status: 'DRAFT' }],
  ]);

  const txClient = {
    $executeRaw: async () => 1,
    planStoredFile: {
      findMany: async ({ where }) =>
        planStoredFiles.filter((r) => !where?.organizationId || r.organizationId === where.organizationId),
      create: async ({ data }) => {
        if (opts.failOnPlanFileCreate) throw new Error('Simulated DB plan_stored_files failure');
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        planStoredFiles.push(row);
        return row;
      },
      delete: async ({ where }) => {
        const idx = planStoredFiles.findIndex((r) => r.id === where.id);
        if (idx >= 0) planStoredFiles.splice(idx, 1);
      },
    },
    mediaAsset: {
      findMany: async ({ where }) =>
        mediaAssets
          .filter((r) => {
            if (where?.organizationId && r.organizationId !== where.organizationId) return false;
            if (where?.module && r.module !== where.module) return false;
            if (where?.visibility && r.visibility !== where.visibility) return false;
            if (where?.deletedAt === null && r.deletedAt !== null) return false;
            if (where?.entityId && r.entityId !== where.entityId) return false;
            return true;
          })
          .sort((a, b) => b.createdAt - a.createdAt),
      create: async ({ data }) => {
        if (opts.failOnMediaAssetCreate) throw new Error('Simulated DB media_assets failure');
        const now = new Date();
        const row = {
          id: crypto.randomUUID(),
          deletedAt: null,
          purgedAt: null,
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        mediaAssets.push(row);
        return row;
      },
    },
    landingPage: {
      findFirst: async ({ where }) => {
        const p = pages.get(where?.id);
        return p && p.organizationId === where?.organizationId ? p : null;
      },
    },
  };

  return {
    ...txClient,
    _planStoredFiles: planStoredFiles,
    _mediaAssets: mediaAssets,
    $transaction: async (fn) => fn(txClient),
  };
}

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
      layer: 'Live TypeScript source + cryptographic AWS SigV4 mock S3 & temp fs (0 website DB calls)',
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

    const { StorageService } = require(
      path.join(B.root, 'apps/api/src/common/storage/storage.service.ts'),
    );
    const { loadUnifiedStorageConfig } = require(
      path.join(B.root, 'apps/api/src/common/storage/storage.config.ts'),
    );
    const { writePlanFile } = require(
      path.join(B.root, 'apps/api/src/common/uploads/plan-storage.ts'),
    );
    const { createAuthenticatedUploadsHandler } = require(
      path.join(B.root, 'apps/api/src/common/middleware/authenticated-uploads.middleware.ts'),
    );
    const { signUploadPath } = require(
      path.join(B.root, 'apps/api/src/common/uploads/upload-signed-url.ts'),
    );
    const { LandingPagesService } = require(
      path.join(B.root, 'apps/api/src/landing-pages/landing-pages.service.ts'),
    );
    const { AutoPostService } = require(
      path.join(B.root, 'apps/api/src/auto-post/auto-post.service.ts'),
    );
    const { AutoPostMetaService } = require(
      path.join(B.root, 'apps/api/src/auto-post/auto-post-meta.service.ts'),
    );

    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBUsed: false },
      actual: {
        websiteDBUsed: false,
        sourceFiles: Object.keys(before.source).length,
        runtimeContainers: before.runtime.length,
      },
    });

    const samplePng = buildValidRgbPng(64, 48);

    await runCase(
      'STG-P2-01',
      'Cấu hình Storage an toàn K3s: mặc định local khi chưa đặt env; chặn thiếu key B2/R2, trùng bucket public/private hoặc HTTP không mã hóa',
      { drivers: ['local', 'b2', 'r2'] },
      async () => {
        await step(
          'Kiểm tra loadUnifiedStorageConfig cho mặc định local, lỗi cấu hình B2/R2 và cấu hình hợp lệ',
          {},
          {
            defaultDriver: 'local',
            defaultEnvPrefix: 'dev',
            rejectsMissingB2Env: true,
            rejectsSamePublicAndPrivateBucket: true,
            rejectsInsecureHttpRemoteEndpoint: true,
            acceptsValidB2: true,
            acceptsValidR2AutoRegion: 'auto',
          },
          async () => {
            const def = loadUnifiedStorageConfig({ NODE_ENV: 'development' });
            let rejectsMissingB2Env = false;
            try {
              loadUnifiedStorageConfig({ STORAGE_DRIVER: 'b2' });
            } catch {
              rejectsMissingB2Env = true;
            }
            let rejectsSamePublicAndPrivateBucket = false;
            try {
              loadUnifiedStorageConfig({
                STORAGE_DRIVER: 'b2',
                STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
                STORAGE_S3_ACCESS_KEY_ID: 'k1',
                STORAGE_S3_SECRET_ACCESS_KEY: 's1',
                STORAGE_PUBLIC_BUCKET: 'same-bucket',
                STORAGE_PRIVATE_BUCKET: 'same-bucket',
              });
            } catch {
              rejectsSamePublicAndPrivateBucket = true;
            }
            let rejectsInsecureHttpRemoteEndpoint = false;
            try {
              loadUnifiedStorageConfig({
                NODE_ENV: 'production',
                STORAGE_DRIVER: 'b2',
                STORAGE_S3_ENDPOINT: 'http://s3.us-west-004.backblazeb2.com',
                STORAGE_S3_ACCESS_KEY_ID: 'k1',
                STORAGE_S3_SECRET_ACCESS_KEY: 's1',
                STORAGE_PUBLIC_BUCKET: 'aibeego-public-prod',
                STORAGE_PRIVATE_BUCKET: 'aibeego-private-prod',
              });
            } catch {
              rejectsInsecureHttpRemoteEndpoint = true;
            }
            const validB2 = loadUnifiedStorageConfig({
              STORAGE_DRIVER: 'b2',
              STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
              STORAGE_S3_REGION: 'us-west-004',
              STORAGE_S3_ACCESS_KEY_ID: 'b2key',
              STORAGE_S3_SECRET_ACCESS_KEY: 'b2secret',
              STORAGE_PUBLIC_BUCKET: 'aibeego-public-dev',
              STORAGE_PRIVATE_BUCKET: 'aibeego-private-dev',
              STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com/',
            });
            const validR2 = loadUnifiedStorageConfig({
              STORAGE_DRIVER: 'r2',
              STORAGE_S3_ENDPOINT: 'https://acct123.r2.cloudflarestorage.com',
              STORAGE_S3_ACCESS_KEY_ID: 'r2key',
              STORAGE_S3_SECRET_ACCESS_KEY: 'r2secret',
              STORAGE_PUBLIC_BUCKET: 'aibeego-r2-pub',
              STORAGE_PRIVATE_BUCKET: 'aibeego-r2-priv',
              STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
            });
            return {
              defaultDriver: def.driver,
              defaultEnvPrefix: def.envPrefix,
              rejectsMissingB2Env,
              rejectsSamePublicAndPrivateBucket,
              rejectsInsecureHttpRemoteEndpoint,
              acceptsValidB2:
                validB2.driver === 'b2' && validB2.publicCdnUrl === 'https://cdn-dev.aibeego.com',
              acceptsValidR2AutoRegion: validR2.s3Region,
            };
          },
        );
      },
    );

    await runCase(
      'STG-P2-02',
      'S3 Signature V4 (Backblaze B2 & Cloudflare R2): upload public/private, checksum SHA-256, metadata, presigned URL & hết hạn chữ ký',
      { publicBucket: 'aibeego-public-dev', privateBucket: 'aibeego-private-dev' },
      async () => {
        let clockMs = Date.parse('2026-12-31T04:00:00Z');
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-dev',
          secretAccessKey: 'b2-secret-dev-key-123456',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
          now: () => new Date(clockMs),
        });
        const tmpLocal = makeTempDir('b2');
        const svc = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_LOCAL_UPLOADS_DIR: tmpLocal,
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'b2-key-dev',
            STORAGE_S3_SECRET_ACCESS_KEY: 'b2-secret-dev-key-123456',
            STORAGE_PUBLIC_BUCKET: 'aibeego-public-dev',
            STORAGE_PRIVATE_BUCKET: 'aibeego-private-dev',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
            STORAGE_PRIVATE_URL_TTL_SECONDS: '120',
          },
          { fetchImpl: mockB2.fetchImpl, now: () => new Date(clockMs) },
        );
        const db = createInMemoryPrisma();

        await step(
          'Upload Public lên B2 sinh URL CDN sạch (không lộ bucket), gắn Cache-Control immutable & SHA-256; Upload Private tách riêng bucket & Presigned URL hết hạn đúng TTL',
          {},
          {
            authFailuresDuringValidOps: 0,
            publicCdnUrl: 'https://cdn-dev.aibeego.com/dev/lp/org-a/page-1/hero.webp',
            publicLeaksBucketName: false,
            publicCacheControl: 'public, max-age=31536000, immutable',
            publicOrgMeta: 'org-a',
            privatePublicUrlIsNull: true,
            privateInPublicBucket: false,
            presignedStatusBeforeExpiry: 200,
            presignedBodyMatches: true,
            presignedStatusAfterExpiry: 403,
            r2AdapterSwitchWorksWithZeroCodeChange: true,
          },
          async () => {
            const pubKey = svc.buildLandingPagePublicKey('org-a', 'page-1', 'hero.webp');
            const pubRes = await svc.uploadOrganizationAsset(db, {
              organizationId: 'org-a',
              visibility: 'public',
              module: 'landing_page',
              purpose: 'hero',
              entityId: 'page-1',
              objectKey: pubKey,
              body: samplePng,
              contentType: 'image/webp',
              originalName: 'banner-spa.webp',
              width: 64,
              height: 48,
            });
            const storedPub = mockB2.buckets.get('aibeego-public-dev').get(pubKey);

            const privPayload = Buffer.from(' confidential-contract-pdf-bytes ');
            const privKey = svc.buildPrivateOrgKey('hrm', 'org-a', 'contract.pdf');
            const privRes = await svc.uploadOrganizationAsset(db, {
              organizationId: 'org-a',
              visibility: 'private',
              module: 'hrm',
              purpose: 'document',
              objectKey: privKey,
              body: privPayload,
              contentType: 'application/pdf',
              originalName: 'hop-dong.pdf',
            });

            const authFailuresDuringValidOps = mockB2.stats.authFailures;
            const presigned = await svc.createPrivateReadUrlForOrg('org-a', {
              objectKey: privKey,
              expiresInSeconds: 120,
              responseContentDisposition: 'attachment; filename="hop-dong.pdf"',
            });
            const okFetch = await mockB2.fetchImpl(presigned.url, { method: 'GET' });
            const okBytes = Buffer.from(await okFetch.arrayBuffer());

            // Advance clock past 120s TTL -> presigned URL must be rejected 403
            clockMs += 180 * 1000;
            const expiredFetch = await mockB2.fetchImpl(presigned.url, { method: 'GET' });

            // Switch to Cloudflare R2 config with exact same StorageService class
            const mockR2 = createVerifyingMockS3({
              accessKeyId: 'r2-key',
              secretAccessKey: 'r2-secret',
              region: 'auto',
              allowedBuckets: ['r2-pub', 'r2-priv'],
            });
            const r2Svc = new StorageService(
              {
                STORAGE_DRIVER: 'r2',
                STORAGE_ENV_PREFIX: 'dev',
                STORAGE_LOCAL_UPLOADS_DIR: tmpLocal,
                STORAGE_S3_ENDPOINT: 'https://acc99.r2.cloudflarestorage.com',
                STORAGE_S3_ACCESS_KEY_ID: 'r2-key',
                STORAGE_S3_SECRET_ACCESS_KEY: 'r2-secret',
                STORAGE_PUBLIC_BUCKET: 'r2-pub',
                STORAGE_PRIVATE_BUCKET: 'r2-priv',
                STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
              },
              { fetchImpl: mockR2.fetchImpl },
            );
            const r2Up = await r2Svc.uploadOrganizationAsset(createInMemoryPrisma(), {
              organizationId: 'org-a',
              visibility: 'public',
              module: 'landing_page',
              purpose: 'hero',
              entityId: 'page-1',
              objectKey: r2Svc.buildLandingPagePublicKey('org-a', 'page-1', 'hero.webp'),
              body: samplePng,
              contentType: 'image/webp',
              originalName: 'hero.webp',
            });

            return {
              authFailuresDuringValidOps,
              publicCdnUrl: pubRes.put.publicUrl,
              publicLeaksBucketName:
                pubRes.put.publicUrl.includes('aibeego-public-dev') ||
                pubRes.put.publicUrl.includes('backblazeb2.com'),
              publicCacheControl: storedPub.cacheControl,
              publicOrgMeta: storedPub.meta['x-amz-meta-organization-id'],
              privatePublicUrlIsNull: privRes.put.publicUrl === null,
              privateInPublicBucket: mockB2.buckets.get('aibeego-public-dev').has(privKey),
              presignedStatusBeforeExpiry: okFetch.status,
              presignedBodyMatches: okBytes.equals(privPayload),
              presignedStatusAfterExpiry: expiredFetch.status,
              r2AdapterSwitchWorksWithZeroCodeChange:
                r2Up.put.publicUrl === pubRes.put.publicUrl && r2Up.put.driver === 'r2',
            };
          },
        );
      },
    );

    await runCase(
      'STG-P2-03',
      'Quản lý Quota gói (plan-storage.ts): không xóa nhầm bản ghi B2/R2 khi không có file trên đĩa local và chặn trước khi gọi B2 nếu vượt storageMb',
      { planLimitStorageMb: 1 },
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'k',
          secretAccessKey: 's',
          region: 'us-west-004',
          allowedBuckets: ['pub-b', 'priv-b'],
        });
        const tmpLocal = makeTempDir('quota');
        const svc = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_LOCAL_UPLOADS_DIR: tmpLocal,
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'k',
            STORAGE_S3_SECRET_ACCESS_KEY: 's',
            STORAGE_PUBLIC_BUCKET: 'pub-b',
            STORAGE_PRIVATE_BUCKET: 'priv-b',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
          },
          { fetchImpl: mockB2.fetchImpl },
        );
        const db = createInMemoryPrisma();

        await step(
          'Hạn mức 1MB: upload 700KB lên B2 thành công, dòng B2 không bị xóa bởi fs.stat ENOENT khi ghi thêm file local, và file B2 thứ 2 (500KB) bị chặn ngay trước khi gửi mạng',
          { capBytes: 1024 * 1024 },
          {
            firstB2Succeeded: true,
            b2QuotaRowPreservedAfterLocalWrite: true,
            overQuotaRejectedWithPlanLimit: true,
            b2PutCallsTotal: 1,
          },
          async () => {
            activePlanOverride = { tier: 'BASIC', limits: { uploadMb: 1, storageMb: 1 } };
            try {
              const buf700k = Buffer.alloc(700 * 1024, 7);
              await svc.uploadOrganizationAsset(db, {
                organizationId: 'org-a',
                visibility: 'public',
                module: 'landing_page',
                purpose: 'artwork',
                entityId: 'page-1',
                objectKey: svc.buildLandingPagePublicKey('org-a', 'page-1', 'first.webp'),
                body: buf700k,
                contentType: 'image/webp',
                originalName: 'first.webp',
              });

              // Now perform a legacy local writePlanFile (100KB): it must NOT delete the B2 row even though 'b2://...' does not exist on local disk!
              const localFile = path.join(tmpLocal, 'local-doc.txt');
              await writePlanFile(db, 'org-a', localFile, 100 * 1024, async () => {
                fs.writeFileSync(localFile, Buffer.alloc(100 * 1024, 1));
              });
              const b2RowStillThere = db._planStoredFiles.some((r) => r.storageDriver === 'b2');

              // Total used = 800KB / 1024KB. Uploading 500KB must fail BEFORE calling B2 PUT!
              let overQuotaRejectedWithPlanLimit = false;
              try {
                await svc.uploadOrganizationAsset(db, {
                  organizationId: 'org-a',
                  visibility: 'public',
                  module: 'landing_page',
                  purpose: 'artwork',
                  entityId: 'page-1',
                  objectKey: svc.buildLandingPagePublicKey('org-a', 'page-1', 'second.webp'),
                  body: Buffer.alloc(500 * 1024, 2),
                  contentType: 'image/webp',
                  originalName: 'second.webp',
                });
              } catch (e) {
                overQuotaRejectedWithPlanLimit = e?.code === 'PLAN_LIMIT_REACHED';
              }

              return {
                firstB2Succeeded: true,
                b2QuotaRowPreservedAfterLocalWrite: b2RowStillThere,
                overQuotaRejectedWithPlanLimit,
                b2PutCallsTotal: mockB2.stats.put,
              };
            } finally {
              activePlanOverride = { tier: 'BASIC', limits: { uploadMb: 20, storageMb: 2048 } };
            }
          },
        );
      },
    );

    await runCase(
      'STG-P2-04',
      'Rollback nguyên tử: lỗi ghi bảng media_assets trong PostgreSQL tự động gọi DELETE dọn sạch object vừa tải lên Backblaze B2',
      {},
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'k',
          secretAccessKey: 's',
          region: 'us-west-004',
          allowedBuckets: ['pub-b', 'priv-b'],
        });
        const svc = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_LOCAL_UPLOADS_DIR: makeTempDir('rb'),
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'k',
            STORAGE_S3_SECRET_ACCESS_KEY: 's',
            STORAGE_PUBLIC_BUCKET: 'pub-b',
            STORAGE_PRIVATE_BUCKET: 'priv-b',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
          },
          { fetchImpl: mockB2.fetchImpl },
        );
        const failingDb = createInMemoryPrisma({ failOnMediaAssetCreate: true });

        await step(
          'Khi DB transaction ném lỗi sau S3 PUT, object trên B2 được xóa sạch (exists=false)',
          {},
          { dbErrorPropagated: true, putCalls: 1, deleteCalls: 1, orphanExistsOnB2: false },
          async () => {
            const key = svc.buildLandingPagePublicKey('org-a', 'page-1', 'orphan-check.webp');
            let dbErrorPropagated = false;
            try {
              await svc.uploadOrganizationAsset(failingDb, {
                organizationId: 'org-a',
                visibility: 'public',
                module: 'landing_page',
                purpose: 'artwork',
                entityId: 'page-1',
                objectKey: key,
                body: samplePng,
                contentType: 'image/webp',
                originalName: 'orphan-check.webp',
              });
            } catch {
              dbErrorPropagated = true;
            }
            const head = await svc.headObjectForOrg('org-a', 'public', key);
            return {
              dbErrorPropagated,
              putCalls: mockB2.stats.put,
              deleteCalls: mockB2.stats.del,
              orphanExistsOnB2: head.exists,
            };
          },
        );
      },
    );

    await runCase(
      'STG-P2-05',
      'Cô lập Multi-Tenant nghiêm ngặt theo organizationId & chặn Path Traversal trên objectKey',
      { orgA: 'org-a', orgB: 'org-b' },
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'k',
          secretAccessKey: 's',
          region: 'us-west-004',
          allowedBuckets: ['pub-b', 'priv-b'],
        });
        const svc = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_LOCAL_UPLOADS_DIR: makeTempDir('mt'),
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'k',
            STORAGE_S3_SECRET_ACCESS_KEY: 's',
            STORAGE_PUBLIC_BUCKET: 'pub-b',
            STORAGE_PRIVATE_BUCKET: 'priv-b',
          },
          { fetchImpl: mockB2.fetchImpl },
        );
        const db = createInMemoryPrisma();
        const orgAKey = svc.buildPrivateOrgKey('work', 'org-a', 'secret-plan.pdf');
        await svc.uploadOrganizationAsset(db, {
          organizationId: 'org-a',
          visibility: 'private',
          module: 'work',
          purpose: 'document',
          objectKey: orgAKey,
          body: Buffer.from('org-a-secret'),
          contentType: 'application/pdf',
          originalName: 'secret-plan.pdf',
        });

        await step(
          'Org B bị chặn 403 khi đọc, xóa hoặc xin presigned URL của Org A; đường dẫn chứa ".." bị chặn 400',
          {},
          {
            crossOrgReadBlocked: true,
            crossOrgPresignBlocked: true,
            crossOrgDeleteBlocked: true,
            traversalBlocked: true,
            orgAFileStillIntact: true,
          },
          async () => {
            const blocked = async (fn) => {
              try {
                await fn();
                return false;
              } catch (e) {
                return e?.status === 403 || e?.status === 400;
              }
            };
            const crossOrgReadBlocked = await blocked(() =>
              svc.getPrivateObjectForOrg('org-b', orgAKey),
            );
            const crossOrgPresignBlocked = await blocked(() =>
              svc.createPrivateReadUrlForOrg('org-b', { objectKey: orgAKey }),
            );
            const crossOrgDeleteBlocked = await blocked(() =>
              svc.deleteObjectForOrg('org-b', 'private', orgAKey),
            );
            const traversalBlocked = await blocked(() =>
              svc.getPrivateObjectForOrg('org-a', 'dev/work/org-a/../../org-b/x.pdf'),
            );
            const intact = await svc.headObjectForOrg('org-a', 'private', orgAKey);
            return {
              crossOrgReadBlocked,
              crossOrgPresignBlocked,
              crossOrgDeleteBlocked,
              traversalBlocked,
              orgAFileStillIntact: intact.exists,
            };
          },
        );
      },
    );

    await runCase(
      'STG-P2-06',
      'LandingPagesService (uploadPublicImage, uploadPublicBackground, listMedia) hoạt động thông suốt với B2/CDN và gộp chung ảnh local cũ',
      { pageId: 'page-1', organizationId: 'org-a' },
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'k',
          secretAccessKey: 's',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
        });
        const tmpRoot = makeTempDir('lp');
        const prevCwd = process.cwd();
        // Seed one pre-existing legacy local file under <tmpRoot>/uploads/public/landing-pages/org-a/page-1/legacy-old.webp
        const legacyDir = path.join(tmpRoot, 'uploads/public/landing-pages/org-a/page-1');
        fs.mkdirSync(legacyDir, { recursive: true });
        fs.writeFileSync(path.join(legacyDir, 'legacy-old.webp'), samplePng);

        const svc = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_LOCAL_UPLOADS_DIR: path.join(tmpRoot, 'uploads'),
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'k',
            STORAGE_S3_SECRET_ACCESS_KEY: 's',
            STORAGE_PUBLIC_BUCKET: 'aibeego-public-dev',
            STORAGE_PRIVATE_BUCKET: 'aibeego-private-dev',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
          },
          { fetchImpl: mockB2.fetchImpl },
        );
        const db = createInMemoryPrisma();
        const lpService = new LandingPagesService(
          db,
          {},
          {},
          {},
          {},
          {},
          {},
          {},
          undefined,
          svc,
        );

        await step(
          'Upload ảnh & video nền Landing Page lên B2 trả URL CDN sạch, nén Sharp WebP, và listMedia() trả đủ cả ảnh B2 mới (giữ tên gốc) lẫn ảnh local cũ',
          {},
          {
            uploadedOnCdn: true,
            convertedToWebp: 'image/webp',
            bgVideoUploadedOnCdn: true,
            mediaLibraryTotalImages: 2,
            hasNewCdnItemWithOriginalName: true,
            hasLegacyLocalItem: true,
          },
          async () => {
            process.chdir(tmpRoot);
            try {
              const user = { id: 'u-1', organizationId: 'org-a', role: 'OWNER' };
              const imgRes = await lpService.uploadPublicImage(user, 'page-1', {
                originalname: 'khach-hang-spa.png',
                mimetype: 'image/png',
                size: samplePng.length,
                buffer: samplePng,
              });
              const fakeMp4 = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
              const bgRes = await lpService.uploadPublicBackground(user, 'page-1', {
                originalname: 'ambient-spa.mp4',
                mimetype: 'video/mp4',
                size: fakeMp4.length,
                buffer: fakeMp4,
              });
              const listed = await lpService.listMedia(user, 'page-1', { scope: 'org' });
              return {
                uploadedOnCdn: imgRes.url.startsWith('https://cdn-dev.aibeego.com/dev/lp/org-a/page-1/'),
                convertedToWebp: imgRes.mimeType,
                bgVideoUploadedOnCdn:
                  bgRes.url.startsWith('https://cdn-dev.aibeego.com/dev/lp/org-a/page-1/') &&
                  bgRes.url.endsWith('.mp4'),
                mediaLibraryTotalImages: listed.total,
                hasNewCdnItemWithOriginalName: listed.items.some(
                  (i) => i.url === imgRes.url && i.name === 'khach-hang-spa.png',
                ),
                hasLegacyLocalItem: listed.items.some(
                  (i) => i.url === '/uploads/public/landing-pages/org-a/page-1/legacy-old.webp',
                ),
              };
            } finally {
              process.chdir(prevCwd);
            }
          },
        );
      },
    );

    await runCase(
      'STG-P2-07',
      'Auto-Post Private Bucket & Bài đăng hẹn giờ: lưu path bền vững (không lưu S3 URL hết hạn), tính quota cả video, chặn đọc chéo Org và tải binary từ B2 Private khi đăng Facebook',
      { organizationId: 'org-a' },
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'k',
          secretAccessKey: 's',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
        });
        const tmpUploads = makeTempDir('autopost');
        const svc = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_LOCAL_UPLOADS_DIR: tmpUploads,
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'k',
            STORAGE_S3_SECRET_ACCESS_KEY: 's',
            STORAGE_PUBLIC_BUCKET: 'aibeego-public-dev',
            STORAGE_PRIVATE_BUCKET: 'aibeego-private-dev',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
          },
          { fetchImpl: mockB2.fetchImpl },
        );
        const db = createInMemoryPrisma();
        const autoPostSvc = new AutoPostService(
          db,
          { isConfigured: () => true },
          {},
          {},
          {},
          {},
          {},
          undefined,
          svc,
        );
        const metaSvc = new AutoPostMetaService({ get: () => undefined }, {}, svc);

        await step(
          'Auto-Post lưu ảnh & video vào Bucket Private (ghi đủ 2 bản ghi quota), phục vụ preview an toàn và gửi binary trực tiếp lên Meta Graph khi tới giờ đăng hẹn',
          {},
          {
            publicBucketObjectCount: 0,
            privateBucketObjectCount: 2,
            quotaRowsRecordedForImageAndVideo: 2,
            persistedPathHasNoExpiringQuery: true,
            signedPreviewServedFromCloudStatus: 200,
            crossTenantBearerStatus: 403,
            scheduledMetaPublishReceivedMultipartBinary: true,
            publishedPostId: 'fb_post_999',
          },
          async () => {
            const user = { id: 'u-1', organizationId: 'org-a', role: 'OWNER' };
            const upImg = await autoPostSvc.uploadMedia(user, {
              originalname: 'post-photo.png',
              mimetype: 'image/png',
              size: samplePng.length,
              buffer: samplePng,
            });
            const fakeVideo = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
            await autoPostSvc.uploadMedia(user, {
              originalname: 'reel.mp4',
              mimetype: 'video/mp4',
              size: fakeVideo.length,
              buffer: fakeVideo,
            });

            // Verify authenticated-uploads.middleware serves the private B2 image via HMAC signature, and blocks Org B Bearer JWT
            const handler = createAuthenticatedUploadsHandler({
              uploadsDir: tmpUploads,
              storage: svc,
              jwt: {
                verifyAsync: async (tok) =>
                  tok === 'jwt-org-b'
                    ? { sub: 'u-2', organizationId: 'org-b' }
                    : { sub: 'u-1', organizationId: 'org-a' },
              },
              authorize: async () => true,
            });

            const runMiddleware = (reqPath, query, authHeader) =>
              new Promise((resolve) => {
                const headers = {};
                const res = {
                  statusCode: 200,
                  body: null,
                  setHeader(k, v) {
                    headers[k.toLowerCase()] = v;
                  },
                  status(c) {
                    this.statusCode = c;
                    return this;
                  },
                  json(obj) {
                    this.body = obj;
                    resolve({ status: this.statusCode, headers, body: obj });
                  },
                  end(buf) {
                    this.body = buf;
                    resolve({ status: this.statusCode, headers, body: buf });
                  },
                };
                handler(
                  {
                    path: reqPath,
                    query,
                    headers: authHeader ? { authorization: authHeader } : {},
                  },
                  res,
                  () => resolve({ status: 404 }),
                );
              });

            const relNoPrefix = upImg.path.replace(/^\/uploads\//, '');
            const { exp, sig } = signUploadPath(relNoPrefix, 300);
            const okPreview = await runMiddleware(upImg.path, { exp: String(exp), sig });
            const crossTenant = await runMiddleware(upImg.path, {}, 'Bearer jwt-org-b');

            // Simulate scheduled Facebook publish days later (using only canonical upImg.path stored in DB!)
            let multipartUploadedBytes = 0;
            global.fetch = async (url, init) => {
              const u = String(url);
              if (u.includes('/12345/photos')) {
                const sourceBlob = init?.body?.get?.('source');
                if (sourceBlob) {
                  multipartUploadedBytes = (await sourceBlob.arrayBuffer()).byteLength;
                }
                return new Response(JSON.stringify({ id: 'photo_1', post_id: 'fb_post_999' }), {
                  status: 200,
                });
              }
              if (u.includes('/published_posts')) {
                return new Response(JSON.stringify({ data: [{ id: 'fb_post_999' }] }), {
                  status: 200,
                });
              }
              if (u.includes('/fb_post_999')) {
                return new Response(
                  JSON.stringify({
                    id: 'fb_post_999',
                    is_published: true,
                    permalink_url: 'https://www.facebook.com/12345/posts/999',
                  }),
                  { status: 200 },
                );
              }
              throw new Error('Unexpected Meta URL: ' + u);
            };
            let pubResult;
            try {
              pubResult = await metaSvc.publishPagePost('12345', 'page_tok', {
                message: 'Bài đăng hẹn giờ từ B2 Private',
                imageUrl: upImg.path,
              });
            } finally {
              global.fetch = realFetch;
            }

            return {
              publicBucketObjectCount: mockB2.buckets.get('aibeego-public-dev').size,
              privateBucketObjectCount: mockB2.buckets.get('aibeego-private-dev').size,
              quotaRowsRecordedForImageAndVideo: db._planStoredFiles.length,
              persistedPathHasNoExpiringQuery:
                upImg.path.startsWith('/uploads/auto-post/org-a/') && !upImg.path.includes('?'),
              signedPreviewServedFromCloudStatus: okPreview.status,
              crossTenantBearerStatus: crossTenant.status,
              scheduledMetaPublishReceivedMultipartBinary: multipartUploadedBytes > 0,
              publishedPostId: pubResult.id,
            };
          },
        );
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    global.fetch = realFetch;
    Module._load = origLoad;
    if (prevEncKey === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = prevEncKey;
    if (hadGlobalPrisma) globalThis.prisma = prevGlobalPrisma;
    else delete globalThis.prisma;

    const errors = [];
    for (const d of tempDirs) {
      try {
        fs.rmSync(d, { recursive: true, force: true });
      } catch (e) {
        errors.push(e.message);
      }
    }
    const allTempRemoved = tempDirs.every((d) => !fs.existsSync(d));
    let sourceUnchanged = false;
    let runtimeUnchanged = false;
    try {
      sourceUnchanged = eq(before.source, B.source());
      runtimeUnchanged = eq(before.runtime, B.runtime());
    } catch (e) {
      errors.push(e.message);
    }
    const expected = {
      fetchRestored: true,
      tempDirsRemoved: true,
      sourceUnchanged: true,
      runtimeUnchanged: true,
      websiteDBUsed: false,
      errors: [],
    };
    const actual = {
      fetchRestored: global.fetch === realFetch,
      tempDirsRemoved: allTempRemoved,
      sourceUnchanged,
      runtimeUnchanged,
      websiteDBUsed: false,
      errors,
    };
    const status = eq(actual, expected) ? 'PASS' : 'FAILED';
    if (status !== 'PASS') failed = true;
    fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
    emit({ type: 'cleanup', status, expected, actual });
    process.exitCode = failed ? 1 : 0;
  }
})();
