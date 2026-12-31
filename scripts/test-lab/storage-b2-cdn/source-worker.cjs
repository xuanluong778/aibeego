const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const Module = require('node:module');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');
const { createVerifyingMockS3 } = require('../storage-b2-adapter/mock-s3-server.cjs');
const { startMockCloudflareEdge } = require('./mock-cloudflare-edge.cjs');

require('../studio/load-source.cjs');
require('reflect-metadata');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-storage-b2-cdn', 'work-' + id);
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
      for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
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
    let outBuf = webpStub;
    const chain = {
      timeout: () => chain,
      metadata: async () => ({ format: 'png', width, height, pages: 1, hasAlpha: false }),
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

const activePlan = { tier: 'BASIC', limits: { uploadMb: 20, storageMb: 2048 } };
let sharpShim;
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === '@marketingspa/database') {
    const base = origLoad.call(this, request, parent, isMain);
    return {
      ...base,
      organizationPlan: async () => ({ definition: activePlan }),
    };
  }
  if (request === 'sharp') {
    try {
      return origLoad.call(this, request, parent, isMain);
    } catch {
      return (sharpShim ??= createWin32SharpFallback());
    }
  }
  return origLoad.call(this, request, parent, isMain);
};

function createIsolatedPrisma(pagesMap) {
  const planStoredFiles = [];
  const mediaAssets = [];
  const tx = {
    $executeRaw: async () => 1,
    planStoredFile: {
      findMany: async ({ where }) =>
        planStoredFiles.filter((r) => !where?.organizationId || r.organizationId === where.organizationId),
      create: async ({ data }) => {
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
        const p = pagesMap.get(where?.id);
        return p && p.organizationId === where?.organizationId ? p : null;
      },
    },
  };
  return { ...tx, _planStoredFiles: planStoredFiles, _mediaAssets: mediaAssets, $transaction: async (fn) => fn(tx) };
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
      layer: 'Shared + API Storage/LP source + HTTP Cloudflare Edge Simulator (0 website DB calls)',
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

let before;
let failed = false;
let cleanup = 'PASS';

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));

    const shared = require(path.join(B.root, 'packages/shared/dist/index.js'));
    const { loadUnifiedStorageConfig } = require(
      path.join(B.root, 'apps/api/src/common/storage/storage.config.ts'),
    );
    const { StorageService } = require(
      path.join(B.root, 'apps/api/src/common/storage/storage.service.ts'),
    );
    const { LandingPagesService } = require(
      path.join(B.root, 'apps/api/src/landing-pages/landing-pages.service.ts'),
    );
    const { landingSpecFromHtml } = shared;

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
      'CDN-P3-01',
      'Xác thực nghiêm ngặt cấu hình Cloudflare CDN URL: chấp nhận HTTPS sạch, chặn path/query, chặn domain gốc B2/R2, bắt buộc CDN trên PROD',
      { devCdn: 'https://cdn-dev.aibeego.com', prodCdn: 'https://cdn.aibeego.com' },
      async () => {
        await step(
          'Kiểm tra loadUnifiedStorageConfig + normalizeCdnOrigin từ @marketingspa/shared',
          {},
          {
            devNormalized: 'https://cdn-dev.aibeego.com',
            prodNormalized: 'https://cdn.aibeego.com',
            rejectsRawB2HostAsCdn: true,
            rejectsCdnWithBucketPath: true,
            rejectsHttpCdnInProd: true,
            requiresCdnInProdCloudMode: true,
            rejectsDirectB2BucketPathLeak: true,
          },
          async () => {
            const devCfg = loadUnifiedStorageConfig({
              STORAGE_DRIVER: 'b2',
              STORAGE_ENV_PREFIX: 'dev',
              STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
              STORAGE_S3_ACCESS_KEY_ID: 'k-dev',
              STORAGE_S3_SECRET_ACCESS_KEY: 's-dev',
              STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
              STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
              STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com/',
            });
            const prodCfg = loadUnifiedStorageConfig({
              NODE_ENV: 'production',
              STORAGE_DRIVER: 'b2',
              STORAGE_ENV_PREFIX: 'prod',
              STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
              STORAGE_S3_ACCESS_KEY_ID: 'k-prod',
              STORAGE_S3_SECRET_ACCESS_KEY: 's-prod',
              STORAGE_PUBLIC_BUCKET: 'aibeego-prod-public',
              STORAGE_PRIVATE_BUCKET: 'aibeego-prod-private',
              STORAGE_PUBLIC_CDN_URL: 'https://cdn.aibeego.com',
            });

            let rejectsRawB2HostAsCdn = false;
            try {
              loadUnifiedStorageConfig({
                STORAGE_DRIVER: 'b2',
                STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
                STORAGE_S3_ACCESS_KEY_ID: 'k',
                STORAGE_S3_SECRET_ACCESS_KEY: 's',
                STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
                STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
                STORAGE_PUBLIC_CDN_URL: 'https://f004.backblazeb2.com',
              });
            } catch {
              rejectsRawB2HostAsCdn = true;
            }

            let rejectsCdnWithBucketPath = false;
            try {
              loadUnifiedStorageConfig({
                STORAGE_DRIVER: 'b2',
                STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
                STORAGE_S3_ACCESS_KEY_ID: 'k',
                STORAGE_S3_SECRET_ACCESS_KEY: 's',
                STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
                STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
                STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com/file/aibeego-dev-public',
              });
            } catch {
              rejectsCdnWithBucketPath = true;
            }

            let rejectsHttpCdnInProd = false;
            try {
              loadUnifiedStorageConfig({
                NODE_ENV: 'production',
                STORAGE_DRIVER: 'b2',
                STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
                STORAGE_S3_ACCESS_KEY_ID: 'k',
                STORAGE_S3_SECRET_ACCESS_KEY: 's',
                STORAGE_PUBLIC_BUCKET: 'aibeego-prod-public',
                STORAGE_PRIVATE_BUCKET: 'aibeego-prod-private',
                STORAGE_PUBLIC_CDN_URL: 'http://cdn.aibeego.com',
              });
            } catch {
              rejectsHttpCdnInProd = true;
            }

            let requiresCdnInProdCloudMode = false;
            try {
              loadUnifiedStorageConfig({
                NODE_ENV: 'production',
                STORAGE_DRIVER: 'b2',
                STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
                STORAGE_S3_ACCESS_KEY_ID: 'k',
                STORAGE_S3_SECRET_ACCESS_KEY: 's',
                STORAGE_PUBLIC_BUCKET: 'aibeego-prod-public',
                STORAGE_PRIVATE_BUCKET: 'aibeego-prod-private',
              });
            } catch {
              requiresCdnInProdCloudMode = true;
            }

            return {
              devNormalized: devCfg.publicCdnUrl,
              prodNormalized: prodCfg.publicCdnUrl,
              rejectsRawB2HostAsCdn,
              rejectsCdnWithBucketPath,
              rejectsHttpCdnInProd,
              requiresCdnInProdCloudMode,
              rejectsDirectB2BucketPathLeak: shared.isRawStorageProviderUrl(
                'https://cdn-dev.aibeego.com/file/aibeego-dev-public/dev/lp/o/p/x.webp',
              ),
            };
          },
        );
      },
    );

    await runCase(
      'CDN-P3-02',
      'Upload Landing Page qua StorageService (B2 + CDN): sinh URL sạch không lộ /file/<bucket>/, gắn Cache-Control immutable + Content-Disposition inline',
      { orgId: 'org-cdn-1', pageId: 'page-cdn-1' },
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-cdn-key',
          secretAccessKey: 'b2-cdn-secret-123',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const prevCwd = process.cwd();
        const workDir = path.join(out, 'work-cdn-p3-02');
        fs.mkdirSync(workDir, { recursive: true });
        process.chdir(workDir);
        try {
          const storage = new StorageService(
            {
              NODE_ENV: 'development',
              STORAGE_DRIVER: 'b2',
              STORAGE_ENV_PREFIX: 'dev',
              STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
              STORAGE_S3_REGION: 'us-west-004',
              STORAGE_S3_ACCESS_KEY_ID: 'b2-cdn-key',
              STORAGE_S3_SECRET_ACCESS_KEY: 'b2-cdn-secret-123',
              STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
              STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
              STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
            },
            { fetchImpl: mockB2.fetchImpl },
          );
          const pages = new Map([
            ['page-cdn-1', { id: 'page-cdn-1', organizationId: 'org-cdn-1', status: 'DRAFT' }],
          ]);
          const prisma = createIsolatedPrisma(pages);
          const lpSvc = new LandingPagesService(
            prisma,
            {},
            {},
            {},
            {},
            {},
            {},
            {},
            undefined,
            storage,
          );
          const user = { id: 'u1', organizationId: 'org-cdn-1', role: 'ADMIN' };
          const upImg = await lpSvc.uploadPublicImage(user, 'page-cdn-1', {
            originalname: 'hero-cdn.png',
            mimetype: 'image/png',
            size: samplePng.length,
            buffer: samplePng,
          });
          const upVid = await lpSvc.uploadPublicBackground(user, 'page-cdn-1', {
            originalname: 'bg-clip.mp4',
            mimetype: 'video/mp4',
            size: 16,
            buffer: Buffer.from([
              0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32, 0x00, 0x00,
              0x00, 0x00,
            ]),
          });
          const list = await lpSvc.listMedia(user, 'page-cdn-1', { scope: 'page' });
          const objKey = prisma._mediaAssets[0].objectKey;
          const storedB2 = mockB2.buckets.get('aibeego-dev-public').get(objKey);

          await step(
            'Kiểm tra URL sạch CDN + Cache-Control immutable + Content-Disposition inline + không lộ bucket',
            { objKey },
            {
              imgUrlStartsWithDevCdn: true,
              vidUrlStartsWithDevCdn: true,
              noBucketLeakInUrls: true,
              noB2HostLeakInUrls: true,
              immutableCacheHeader: 'public, max-age=31536000, immutable',
              inlineDispositionHeader: 'inline',
              listContainsCleanCdnUrl: true,
            },
            async () => ({
              imgUrlStartsWithDevCdn: upImg.url.startsWith(
                'https://cdn-dev.aibeego.com/dev/lp/org-cdn-1/page-cdn-1/',
              ),
              vidUrlStartsWithDevCdn: upVid.url.startsWith(
                'https://cdn-dev.aibeego.com/dev/lp/org-cdn-1/page-cdn-1/',
              ),
              noBucketLeakInUrls: !upImg.url.includes('/file/') && !upImg.url.includes('aibeego-dev-public'),
              noB2HostLeakInUrls: !upImg.url.includes('backblazeb2.com'),
              immutableCacheHeader: storedB2.cacheControl,
              inlineDispositionHeader: storedB2.contentDisposition,
              listContainsCleanCdnUrl: list.items.length === 1 && list.items[0].url === upImg.url,
            }),
          );
        } finally {
          process.chdir(prevCwd);
        }
      },
    );

    await runCase(
      'CDN-P3-03',
      'Độc lập nhà cung cấp B2 -> R2: chuyển driver qua Cloudflare R2 vẫn giữ nguyên 100% URL MediaAsset/LandingPage',
      { objectKey: 'dev/lp/org-cdn-1/page-cdn-1/hero-123.webp' },
      async () => {
        const b2Storage = new StorageService({
          STORAGE_DRIVER: 'b2',
          STORAGE_ENV_PREFIX: 'dev',
          STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
          STORAGE_S3_ACCESS_KEY_ID: 'k1',
          STORAGE_S3_SECRET_ACCESS_KEY: 's1',
          STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
          STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
          STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
        });
        const r2Storage = new StorageService({
          STORAGE_DRIVER: 'r2',
          STORAGE_ENV_PREFIX: 'dev',
          STORAGE_S3_ENDPOINT: 'https://acct.r2.cloudflarestorage.com',
          STORAGE_S3_ACCESS_KEY_ID: 'k2',
          STORAGE_S3_SECRET_ACCESS_KEY: 's2',
          STORAGE_PUBLIC_BUCKET: 'aibeego-r2-pub',
          STORAGE_PRIVATE_BUCKET: 'aibeego-r2-priv',
          STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
        });
        const key = 'dev/lp/org-cdn-1/page-cdn-1/hero-123.webp';
        const urlOnB2 = b2Storage.buildPublicUrl(key);
        const urlOnR2 = r2Storage.buildPublicUrl(key);
        const resolvedB2RowOnR2 = r2Storage.resolveAssetPublicUrl({
          storageDriver: 'b2',
          objectKey: key,
          publicUrl: urlOnB2,
        });
        const promotedToProd = shared.rewireMediaUrlCdnOrigin(
          urlOnB2,
          'https://cdn.aibeego.com',
          { knownCdnOrigins: ['https://cdn-dev.aibeego.com'] },
        );

        await step(
          'So sánh URL trước/sau khi đổi STORAGE_DRIVER=b2 sang STORAGE_DRIVER=r2',
          { key },
          {
            identicalUrlAcrossB2AndR2: true,
            url: 'https://cdn-dev.aibeego.com/dev/lp/org-cdn-1/page-cdn-1/hero-123.webp',
            resolvedRowUnchanged: true,
            rewiredToProdCleanly:
              'https://cdn.aibeego.com/dev/lp/org-cdn-1/page-cdn-1/hero-123.webp',
          },
          async () => ({
            identicalUrlAcrossB2AndR2: urlOnB2 === urlOnR2,
            url: urlOnB2,
            resolvedRowUnchanged: resolvedB2RowOnR2 === urlOnB2,
            rewiredToProdCleanly: promotedToProd,
          }),
        );
      },
    );

    await runCase(
      'CDN-P3-04',
      'Sanitizer & HTML Import/Spec @marketingspa/shared: cho phép CDN + Custom Domain, chặn XSS (javascript:, data:text/html) & SSRF & lộ bucket',
      {},
      async () => {
        const cleanUrl = 'https://cdn-dev.aibeego.com/dev/lp/org-1/page-1/hero.webp';
        const prodUrl = 'https://cdn.aibeego.com/prod/lp/org-1/page-1/og.webp';
        const importedHtml = landingSpecFromHtml(
          `<!doctype html><html><head><title>Spa CDN</title></head><body><section><h1>Spa Cao Cap</h1><img src="${cleanUrl}" alt="Hero" /><img src="javascript:alert(1)" alt="XSS" /><img src="data:text/html,<script>alert(1)</script>" alt="XSS2" /><a href="javascript:void(0)">Link</a></section></body></html>`,
          'Spa CDN',
        );
        const rawHtmlJoined = JSON.stringify(importedHtml);

        await step(
          'Kiểm tra isSafePublicMediaUrl + safeLandingPageAiMedia + sanitizeLandingPageSpec + landingSpecFromHtml',
          { cleanUrl },
          {
            allowsDevCdn: cleanUrl,
            allowsProdCdn: prodUrl,
            allowsLegacyUploads: '/uploads/public/landing-pages/org-1/hero.webp',
            blocksJavascript: null,
            blocksVbscript: null,
            blocksDataTextHtml: null,
            blocksSsrfMetadata: null,
            blocksLoopback: null,
            blocksRawB2BucketLeak: null,
            blocksUserinfoSmuggling: null,
            aiMediaAllowsDevCdn: cleanUrl,
            specPreservesCleanCdnUrl: true,
            htmlImportStripsXssKeepsCdn: true,
          },
          async () => {
            const spec = shared.sanitizeLandingPageSpec({
              version: 1,
              theme: 'MODERN',
              seo: { title: 'Spa', metaDescription: 'Mota', ogImage: prodUrl, robotsIndex: true },
              themeTokens: {},
              blocks: [
                {
                  id: 'hero-1',
                  type: 'Hero',
                  enabled: true,
                  content: {
                    headline: 'Hero',
                    imageUrl: cleanUrl,
                    ctaUrl: 'https://khachhang.example.com/dat-lich',
                  },
                },
              ],
            });
            return {
              allowsDevCdn: shared.isSafePublicMediaUrl(cleanUrl),
              allowsProdCdn: shared.isSafePublicMediaUrl(prodUrl),
              allowsLegacyUploads: shared.isSafePublicMediaUrl(
                '/uploads/public/landing-pages/org-1/hero.webp',
              ),
              blocksJavascript: shared.isSafePublicMediaUrl('javascript:alert(1)'),
              blocksVbscript: shared.isSafePublicMediaUrl('vbscript:msgbox(1)'),
              blocksDataTextHtml: shared.isSafePublicMediaUrl('data:text/html,<script>1</script>'),
              blocksSsrfMetadata: shared.isSafePublicMediaUrl('http://169.254.169.254/latest/meta-data/'),
              blocksLoopback: shared.isSafePublicMediaUrl('http://127.0.0.1:4000/uploads/x.png'),
              blocksRawB2BucketLeak: shared.isSafePublicMediaUrl(
                'https://f004.backblazeb2.com/file/aibeego-dev-public/dev/lp/o/p/x.webp',
              ),
              blocksUserinfoSmuggling: shared.isSafePublicMediaUrl(
                'https://user:pass@cdn-dev.aibeego.com/x.png',
              ),
              aiMediaAllowsDevCdn: shared.safeLandingPageAiMedia(cleanUrl),
              specPreservesCleanCdnUrl:
                spec.seo.ogImage === prodUrl && !JSON.stringify(spec).includes('/file/'),
              htmlImportStripsXssKeepsCdn:
                rawHtmlJoined.includes(cleanUrl) &&
                !rawHtmlJoined.includes('alert(1)') &&
                !rawHtmlJoined.includes('javascript:'),
            };
          },
        );
      },
    );

    await runCase(
      'CDN-P3-05',
      'Next.js images.remotePatterns, .env.example, CSP & Tài liệu vận hành docs/storage-b2-cloudflare-setup.md',
      {},
      async () => {
        const nextConfigFactory = require(path.join(B.root, 'apps/web/next.config.js'));
        const prevEnvCdn = process.env.NEXT_PUBLIC_CDN_URL;
        process.env.NEXT_PUBLIC_CDN_URL = 'https://cdn-staging.aibeego.com';
        let cfg;
        try {
          cfg = nextConfigFactory('phase-development-server');
        } finally {
          if (prevEnvCdn === undefined) delete process.env.NEXT_PUBLIC_CDN_URL;
          else process.env.NEXT_PUBLIC_CDN_URL = prevEnvCdn;
        }
        const envExample = fs.readFileSync(path.join(B.root, '.env.example'), 'utf8');
        const docsMd = fs.readFileSync(
          path.join(B.root, 'docs/storage-b2-cloudflare-setup.md'),
          'utf8',
        );
        const publicCtrl = fs.readFileSync(
          path.join(B.root, 'apps/api/src/landing-pages/landing-pages-public.controller.ts'),
          'utf8',
        );

        await step(
          'Kiểm tra remotePatterns, legacy /uploads rewrites, CSP img-src/media-src, .env.example không lộ secret và runbook đầy đủ',
          {},
          {
            hasDevCdnPattern: true,
            hasProdCdnPattern: true,
            supportsDynamicCdnEnv: true,
            keepsUploadsRewrite: true,
            cspAllowsHttpsImagesAndMedia: true,
            envExampleHasCdnHintsNoRealSecret: true,
            docsCoversAllRequiredSections: true,
          },
          async () => {
            const patterns = cfg.images?.remotePatterns || [];
            const rewrites = await cfg.rewrites();
            return {
              hasDevCdnPattern: patterns.some(
                (p) => p.protocol === 'https' && p.hostname === 'cdn-dev.aibeego.com',
              ),
              hasProdCdnPattern: patterns.some(
                (p) => p.protocol === 'https' && p.hostname === 'cdn.aibeego.com',
              ),
              supportsDynamicCdnEnv: patterns.some(
                (p) => p.protocol === 'https' && p.hostname === 'cdn-staging.aibeego.com',
              ),
              keepsUploadsRewrite: rewrites.some((r) => r.source === '/uploads/:path*'),
              cspAllowsHttpsImagesAndMedia:
                publicCtrl.includes("img-src 'self' https: data: blob:") &&
                publicCtrl.includes('media-src https: data:'),
              envExampleHasCdnHintsNoRealSecret:
                envExample.includes('STORAGE_PUBLIC_CDN_URL=https://cdn-dev.aibeego.com') &&
                envExample.includes('NEXT_PUBLIC_CDN_URL=https://cdn-dev.aibeego.com') &&
                !envExample.includes('sk-proj-'),
              docsCoversAllRequiredSections:
                docsMd.includes('Bandwidth Alliance') &&
                docsMd.includes('Full (strict)') &&
                docsMd.includes('concat("/file/aibeego-dev-public"') &&
                docsMd.includes('x-bz-file-id') &&
                docsMd.includes('X-Content-Type-Options') &&
                docsMd.includes('AbortIncompleteMultipartUpload') &&
                docsMd.includes('CORS') &&
                docsMd.includes('TUYỆT ĐỐI KHÔNG'),
            };
          },
        );
      },
    );

    await runCase(
      'CDN-P3-06',
      'Mô phỏng luồng Cloudflare Free Bandwidth Alliance Edge HTTP (Transform Rewrite /file/<bucket>, Strip x-bz-*, Cache HIT 0đ origin, chặn private & ../)',
      { host: 'cdn-dev.aibeego.com' },
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-edge-key',
          secretAccessKey: 'b2-edge-secret-999',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const storage = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'b2-edge-key',
            STORAGE_S3_SECRET_ACCESS_KEY: 'b2-edge-secret-999',
            STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
            STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
          },
          { fetchImpl: mockB2.fetchImpl },
        );

        const publicKey = storage.buildLandingPagePublicKey('org-edge-1', 'page-edge-1', 'hero-edge.png');
        const putRes = await storage.buildPublicUrl(publicKey);
        await new Promise((r) => setTimeout(r, 1));
        const prisma = createIsolatedPrisma(new Map());
        await storage.uploadOrganizationAsset(prisma, {
          organizationId: 'org-edge-1',
          visibility: 'public',
          module: 'landing_page',
          purpose: 'artwork',
          entityId: 'page-edge-1',
          objectKey: publicKey,
          body: samplePng,
          contentType: 'image/png',
          originalName: 'hero-edge.png',
        });

        const edge = await startMockCloudflareEdge({
          hostBucketMap: {
            'cdn-dev.aibeego.com': { bucket: 'aibeego-dev-public', allowedPrefix: '/dev/lp/' },
            'cdn.aibeego.com': { bucket: 'aibeego-prod-public', allowedPrefix: '/prod/lp/' },
          },
          b2OriginFetch: async (bucket, objectKey) => {
            const entry = mockB2.buckets.get(bucket)?.get(objectKey);
            if (!entry) return { status: 404, headers: {}, body: Buffer.from('Not Found') };
            return {
              status: 200,
              headers: {
                'content-type': entry.contentType,
                'cache-control': entry.cacheControl,
                'content-disposition': entry.contentDisposition,
                // Simulated Backblaze internal headers that Cloudflare Modify Response Header must strip:
                'x-bz-file-id': '4_z123_f999',
                'x-bz-file-name': objectKey,
                'x-bz-content-sha1': 'abc123',
                'x-bz-upload-timestamp': String(Date.now()),
              },
              body: entry.body,
            };
          },
        });

        try {
          const parsedClean = new URL(putRes);
          const first = await fetch(`${edge.origin}${parsedClean.pathname}`, {
            headers: { 'x-forwarded-host': 'cdn-dev.aibeego.com' },
          });
          const firstBuf = Buffer.from(await first.arrayBuffer());
          const second = await fetch(`${edge.origin}${parsedClean.pathname}`, {
            headers: { 'x-forwarded-host': 'cdn-dev.aibeego.com' },
          });
          const secondBuf = Buffer.from(await second.arrayBuffer());

          const privateProbe = await fetch(`${edge.origin}/file/aibeego-dev-private/dev/auto-post/secret.png`, {
            headers: { 'x-forwarded-host': 'cdn-dev.aibeego.com' },
          });
          const traversalProbe = await fetch(`${edge.origin}/dev/lp/../private/x.png`, {
            headers: { 'x-forwarded-host': 'cdn-dev.aibeego.com' },
          });

          await step(
            'Xác thực request 1 MISS -> rewrite /file/aibeego-dev-public -> request 2 HIT, xóa x-bz-*, CORS Custom Domain, chặn private/traversal',
            { cleanUrl: putRes },
            {
              firstStatus: 200,
              firstCacheStatus: 'MISS',
              secondStatus: 200,
              secondCacheStatus: 'HIT',
              bodyMatchesExactPng: true,
              originFetchesCount: 1,
              rewroteInternallyWithBucket: `/file/aibeego-dev-public/${publicKey}`,
              strippedAllBzHeaders: true,
              hasNoSniff: 'nosniff',
              hasCustomDomainCors: '*',
              cacheControlImmutable: 'public, max-age=31536000, immutable',
              privateBucketBlockedStatus: 403,
              traversalBlockedStatus: 403,
            },
            async () => ({
              firstStatus: first.status,
              firstCacheStatus: first.headers.get('cf-cache-status'),
              secondStatus: second.status,
              secondCacheStatus: second.headers.get('cf-cache-status'),
              bodyMatchesExactPng: firstBuf.equals(samplePng) && secondBuf.equals(samplePng),
              originFetchesCount: edge.stats.originFetches,
              rewroteInternallyWithBucket: edge.stats.rewrittenPaths[0],
              strippedAllBzHeaders:
                first.headers.get('x-bz-file-id') === null &&
                first.headers.get('x-bz-file-name') === null &&
                first.headers.get('x-bz-content-sha1') === null,
              hasNoSniff: first.headers.get('x-content-type-options'),
              hasCustomDomainCors: first.headers.get('access-control-allow-origin'),
              cacheControlImmutable: second.headers.get('cache-control'),
              privateBucketBlockedStatus: privateProbe.status,
              traversalBlockedStatus: traversalProbe.status,
            }),
          );
        } finally {
          await edge.close();
        }
      },
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', message: e.stack || e.message });
  } finally {
    try {
      Module._load = origLoad;
      if (hadGlobalPrisma) globalThis.prisma = prevGlobalPrisma;
      else delete globalThis.prisma;
      fs.rmSync(out, { recursive: true, force: true });
      const after = { source: B.source(), runtime: B.runtime() };
      const diff = Object.keys(before.source).filter((k) => after.source[k] !== before.source[k]);
      assert.equal(diff.length, 0, 'Source drifted: ' + diff.join(','));
      assert(eq(after.runtime, before.runtime), 'Runtime drifted');
      assert(!fs.existsSync(out), 'Run temp dir still exists');
      emit({
        type: 'cleanup',
        status: 'PASS',
        expected: { sourceDrift: 0, runtimeDrift: 0, tempRemoved: true },
        actual: { sourceDrift: diff.length, runtimeDrift: 0, tempRemoved: true },
      });
    } catch (ce) {
      cleanup = 'FAILED';
      emit({ type: 'cleanup', status: 'FAILED', error: ce.message });
    }
    emit({ type: 'done', status: !failed && cleanup === 'PASS' ? 'PASS' : 'FAILED', cleanup });
    process.exit(!failed && cleanup === 'PASS' ? 0 : 1);
  }
})();
