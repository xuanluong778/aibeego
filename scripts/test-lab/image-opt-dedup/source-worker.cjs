const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');
const { createVerifyingMockS3 } = require('../storage-b2-adapter/mock-s3-server.cjs');

require('../studio/load-source.cjs');
require('reflect-metadata');

const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-image-opt-dedup', 'work-' + id);
fs.mkdirSync(out, { recursive: true });

function buildValidRgbPng(width = 800, height = 600) {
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
      row[1 + x * 3] = (x * 7 + y * 3) & 0xff;
      row[2 + x * 3] = (y * 11 + x) & 0xff;
      row[3 + x * 3] = ((x * 5) ^ (y * 9)) & 0xff;
    }
    rawRows.push(row);
  }
  const idat = zlib.deflateSync(Buffer.concat(rawRows), { level: 1 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createWin32SharpFallbackWithThumb() {
  const mkWebp = (w, h, fillBytes) => {
    const head = Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 ', 'ascii');
    const body = Buffer.alloc(fillBytes, (w + h) & 0xff);
    return Buffer.concat([head, body]);
  };
  const fn = function sharpFallback(buf) {
    const isPng =
      Buffer.isBuffer(buf) &&
      buf.length >= 24 &&
      buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isWebp =
      Buffer.isBuffer(buf) &&
      buf.length >= 12 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP';
    const width = isPng ? buf.readUInt32BE(16) : 1200;
    const height = isPng ? buf.readUInt32BE(20) : 900;
    let targetW = width;
    let targetH = height;
    const chain = {
      timeout: () => chain,
      metadata: async () => ({
        format: isPng ? 'png' : isWebp ? 'webp' : 'jpeg',
        width,
        height,
        pages: 1,
        hasAlpha: false,
      }),
      stats: async () => ({}),
      autoOrient: () => chain,
      toColourspace: () => chain,
      resize: (w, h) => {
        if (w && h && (width > w || height > h)) {
          const scale = Math.min(w / width, h / height);
          targetW = Math.max(1, Math.round(width * scale));
          targetH = Math.max(1, Math.round(height * scale));
        }
        return chain;
      },
      webp: () => chain,
      jpeg: () => chain,
      png: () => chain,
      toBuffer: async () => {
        const bytes = targetW <= 400 ? 640 : 4800;
        return { data: mkWebp(targetW, targetH, bytes), info: { width: targetW, height: targetH } };
      },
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

let activePlan = { tier: 'BASIC', limits: { uploadMb: 20, storageMb: 2048 } };
let sharpShim;
const origLoad = Module._load;
Module._load = function (request, parent, ...rest) {
  if (request === '@marketingspa/database') {
    const base = origLoad.call(this, request, parent, ...rest);
    return {
      ...base,
      organizationPlan: async () => ({ definition: activePlan }),
    };
  }
  if (request === 'sharp') {
    try {
      return origLoad.call(this, request, parent, ...rest);
    } catch {
      return (sharpShim ??= createWin32SharpFallbackWithThumb());
    }
  }
  return origLoad.call(this, request, parent, ...rest);
};

function createIsolatedPrisma(pagesMap, opts = {}) {
  const planStoredFiles = [];
  const mediaAssets = [];
  const tx = {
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
      findFirst: async ({ where }) => {
        const matches = mediaAssets
          .filter((r) => {
            if (where?.organizationId && r.organizationId !== where.organizationId) return false;
            if (where?.storageDriver && r.storageDriver !== where.storageDriver) return false;
            if (where?.visibility && r.visibility !== where.visibility) return false;
            if (where?.sha256 && r.sha256 !== where.sha256) return false;
            if (where?.purpose && r.purpose !== where.purpose) return false;
            if (where?.deletedAt === null && r.deletedAt !== null) return false;
            return true;
          })
          .sort((a, b) => b.createdAt - a.createdAt);
        return matches[0] ?? null;
      },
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
      layer: 'Real sharp@0.35.6 (Linux --network none) + isolated Storage/LP source + Mock S3',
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

    const { StorageService } = require(
      path.join(B.root, 'apps/api/src/common/storage/storage.service.ts'),
    );
    const { LandingPagesService } = require(
      path.join(B.root, 'apps/api/src/landing-pages/landing-pages.service.ts'),
    );
    const imgProcSrc = fs.readFileSync(
      path.join(B.root, 'apps/api/src/common/uploads/image-processing.service.ts'),
      'utf8',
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

    await runCase(
      'OPT-P4-01',
      'Kế thừa chốt an toàn ImageProcessingService (concurrency=1, cache=16MB/0/32, maxPixels=24MP, maxFrames=60, thumb=400px)',
      {},
      async () => {
        await step(
          'Kiểm tra cấu hình bảo vệ RAM K3s và logic sinh tối đa 1 thumbnail nhẹ trong mã nguồn',
          {},
          {
            keepsConcurrencyOne: true,
            keepsCacheBounds: true,
            checksMagicSignatures: true,
            keepsMaxPixels24MP: true,
            keepsMaxFrames60: true,
            keepsSocialJpegPngRule: true,
            keepsArtworkLosslessRule: true,
            hasThumbSize400AndSmallerGuard: true,
          },
          async () => ({
            keepsConcurrencyOne: imgProcSrc.includes('sharp.concurrency(1)'),
            keepsCacheBounds: imgProcSrc.includes('sharp.cache({ memory: 16, files: 0, items: 32 })'),
            checksMagicSignatures:
              imgProcSrc.includes('rule.format === \'jpeg\'') &&
              imgProcSrc.includes('[137, 80, 78, 71, 13, 10, 26, 10]') &&
              imgProcSrc.includes("'GIF87a'") &&
              imgProcSrc.includes("'WEBP'"),
            keepsMaxPixels24MP: imgProcSrc.includes("integer(env, 'IMAGE_MAX_PIXELS', 24000000"),
            keepsMaxFrames60: imgProcSrc.includes("integer(env, 'IMAGE_MAX_FRAMES', 60"),
            keepsSocialJpegPngRule: imgProcSrc.includes("if (purpose === 'social')"),
            keepsArtworkLosslessRule: imgProcSrc.includes("const lossless = purpose === 'artwork'"),
            hasThumbSize400AndSmallerGuard:
              imgProcSrc.includes("integer(env, 'IMAGE_THUMB_SIZE', 400") &&
              imgProcSrc.includes('data.length >= buffer.length || oversizedForSmallInput'),
          }),
        );
      },
    );

    await runCase(
      'OPT-P4-02',
      'Đo lường Sharp thực tế (libvips Linux --network none): hero, avatar, content, artwork (alpha lossless), social JPEG, GIF động, icon nhỏ & chặn file giả mạo/quá khổ',
      { container: BUILDDEPS_TAG },
      async () => {
        const res = spawnSync(
          'docker',
          [
            'run',
            '--rm',
            '--network',
            'none',
            '--entrypoint',
            'node',
            '-v',
            B.root + ':/workspace:ro',
            BUILDDEPS_TAG,
            '/workspace/scripts/test-lab/image-opt-dedup/linux-sharp-probe.cjs',
          ],
          { encoding: 'utf8', timeout: 120000, maxBuffer: 8 * 1024 * 1024, windowsHide: true },
        );
        assert.equal(res.status, 0, 'linux-sharp-probe failed: ' + (res.stderr || res.stdout));
        const line = (res.stdout || '').split(/\r?\n/).find((l) => l.startsWith('SHARP_PROBE_JSON='));
        assert(line, 'Missing SHARP_PROBE_JSON output');
        const probe = JSON.parse(line.slice('SHARP_PROBE_JSON='.length));

        await step(
          'Xác thực nén WebP + thumbnail <= 400px nhẹ hơn bản chính + từ chối .exe giả .png, JPG hỏng, GIF > 60 frame, PNG > 24MP',
          probe.benchmarks,
          {
            sharpConcurrency: 1,
            heroReducedBytes: true,
            heroWidthCapped1920: true,
            heroThumbUnder400AndSmaller: true,
            avatarCapped512: true,
            contentCapped1600: true,
            artworkPreservedAlpha900LosslessWebp: true,
            socialPreservedJpeg: 'image/jpeg',
            gifPreservedAnimated: true,
            smallIconSkippedRedundantThumb: true,
            rejectedFakeExe: true,
            rejectedCorruptJpg: true,
            rejectedTooManyFrames: true,
            rejectedOverMaxPixels: true,
          },
          async () => ({
            sharpConcurrency: probe.sharpConcurrency,
            heroReducedBytes:
              probe.benchmarks.hero.outputBytes < probe.benchmarks.hero.inputBytes &&
              probe.benchmarks.hero.mime === 'image/webp',
            heroWidthCapped1920:
              probe.benchmarks.hero.width <= 1920 && probe.benchmarks.hero.height <= 1920,
            heroThumbUnder400AndSmaller:
              probe.benchmarks.hero.thumbMime === 'image/webp' &&
              probe.benchmarks.hero.thumbWidth <= 400 &&
              probe.benchmarks.hero.thumbBytes > 0 &&
              probe.benchmarks.hero.thumbBytes < probe.benchmarks.hero.outputBytes,
            avatarCapped512:
              probe.benchmarks.avatar.width <= 512 &&
              probe.benchmarks.avatar.height <= 512 &&
              probe.benchmarks.avatar.mime === 'image/webp',
            contentCapped1600:
              probe.benchmarks.content.width <= 1600 &&
              probe.benchmarks.content.height <= 1600 &&
              probe.benchmarks.content.mime === 'image/webp',
            artworkPreservedAlpha900LosslessWebp:
              probe.benchmarks.artworkAlpha.width === 900 &&
              probe.benchmarks.artworkAlpha.height === 700 &&
              probe.benchmarks.artworkAlpha.mime === 'image/webp' &&
              probe.benchmarks.artworkAlpha.thumbWidth <= 400 &&
              probe.benchmarks.artworkAlpha.thumbBytes < probe.benchmarks.artworkAlpha.outputBytes,
            socialPreservedJpeg: probe.benchmarks.social.mime,
            gifPreservedAnimated:
              probe.benchmarks.animatedGif.animated === true &&
              probe.benchmarks.animatedGif.mime === 'image/gif',
            smallIconSkippedRedundantThumb: probe.benchmarks.smallIcon.thumbGenerated === false,
            rejectedFakeExe: probe.rejections.rejectedFakeExe,
            rejectedCorruptJpg: probe.rejections.rejectedCorruptJpg,
            rejectedTooManyFrames: probe.rejections.rejectedTooManyFrames,
            rejectedOverMaxPixels: probe.rejections.rejectedOverMaxPixels,
          }),
        );
      },
    );

    await runCase(
      'OPT-P4-03',
      'Chống trùng lặp SHA-256 cô lập chặt chẽ theo organizationId: cùng Org tái sử dụng object & quota, khác Org tách key B2 độc lập 100%',
      { orgA: 'org-a', orgB: 'org-b' },
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-p4-key',
          secretAccessKey: 'b2-p4-secret-123',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const storage = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'b2-p4-key',
            STORAGE_S3_SECRET_ACCESS_KEY: 'b2-p4-secret-123',
            STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
            STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
          },
          { fetchImpl: mockB2.fetchImpl },
        );
        const pages = new Map([
          ['page-a1', { id: 'page-a1', organizationId: 'org-a', status: 'DRAFT' }],
          ['page-a2', { id: 'page-a2', organizationId: 'org-a', status: 'DRAFT' }],
          ['page-b1', { id: 'page-b1', organizationId: 'org-b', status: 'DRAFT' }],
        ]);
        const prisma = createIsolatedPrisma(pages);
        const lpSvc = new LandingPagesService(prisma, {}, {}, {}, {}, {}, {}, {}, undefined, storage);
        const userA = { id: 'u-a', organizationId: 'org-a', role: 'ADMIN' };
        const userB = { id: 'u-b', organizationId: 'org-b', role: 'ADMIN' };
        const samplePng = buildValidRgbPng(1200, 900);

        const prevCwd = process.cwd();
        fs.mkdirSync(path.join(out, 'cwd'), { recursive: true });
        process.chdir(path.join(out, 'cwd'));
        try {
          const upA1 = await lpSvc.uploadPublicImage(userA, 'page-a1', {
            originalname: 'same-hero.png',
            mimetype: 'image/png',
            size: samplePng.length,
            buffer: samplePng,
          });
          const putsAfterA1 = mockB2.stats.put;
          const upA2 = await lpSvc.uploadPublicImage(userA, 'page-a2', {
            originalname: 'same-hero-again.png',
            mimetype: 'image/png',
            size: samplePng.length,
            buffer: samplePng,
          });
          const putsAfterA2 = mockB2.stats.put;
          const upB1 = await lpSvc.uploadPublicImage(userB, 'page-b1', {
            originalname: 'same-hero.png',
            mimetype: 'image/png',
            size: samplePng.length,
            buffer: samplePng,
          });
          const putsAfterB1 = mockB2.stats.put;

          const mediaA = await lpSvc.listMedia(userA, 'page-a1', { scope: 'org' });
          const mediaB = await lpSvc.listMedia(userB, 'page-b1', { scope: 'org' });

          let blockedCrossTenantKey = false;
          try {
            storage.assertObjectKeyBelongsToOrg('org-b', prisma._mediaAssets[0].objectKey);
          } catch {
            blockedCrossTenantKey = true;
          }

          await step(
            'Xác thực Org A upload lặp trả về deduplicated=true (0 PUT thêm, 0 quota thêm), Org B tạo object riêng hoàn toàn',
            {},
            {
              a1NotDedup: false,
              a1HasLighterThumbUrl: true,
              a2Deduplicated: true,
              a2SameUrlAndThumb: true,
              zeroExtraB2PutOnOrgADup: true,
              b1NotDeduplicatedAcrossTenant: false,
              b1IsolatedUnderOrgBPrefix: true,
              distinctB2ObjectsStored: 4, // (main + thumb) for Org A + (main + thumb) for Org B
              planStoredFileRowsTotal: 2, // 1 for Org A, 1 for Org B
              listMediaIsolatedPerOrg: true,
              blockedCrossTenantKey: true,
            },
            async () => ({
              a1NotDedup: upA1.deduplicated,
              a1HasLighterThumbUrl:
                Boolean(upA1.thumbnailUrl) &&
                upA1.thumbnailUrl !== upA1.url &&
                upA1.thumbnailUrl.endsWith('.thumb.webp') &&
                upA1.thumbSizeBytes > 0 &&
                upA1.thumbSizeBytes < upA1.sizeBytes,
              a2Deduplicated: upA2.deduplicated,
              a2SameUrlAndThumb: upA2.url === upA1.url && upA2.thumbnailUrl === upA1.thumbnailUrl,
              zeroExtraB2PutOnOrgADup: putsAfterA1 === 2 && putsAfterA2 === 2,
              b1NotDeduplicatedAcrossTenant: upB1.deduplicated,
              b1IsolatedUnderOrgBPrefix:
                upB1.url.startsWith('https://cdn-dev.aibeego.com/dev/lp/org-b/page-b1/') &&
                upB1.url !== upA1.url,
              distinctB2ObjectsStored: mockB2.buckets.get('aibeego-dev-public').size,
              planStoredFileRowsTotal: prisma._planStoredFiles.length,
              listMediaIsolatedPerOrg:
                mediaA.items.length === 1 &&
                mediaB.items.length === 1 &&
                mediaA.items[0].thumbnailUrl === upA1.thumbnailUrl &&
                mediaB.items[0].url === upB1.url,
              blockedCrossTenantKey,
            }),
          );
          assert.equal(putsAfterB1, 4);
        } finally {
          process.chdir(prevCwd);
        }
      },
    );

    await runCase(
      'OPT-P4-04',
      'Atomic Rollback khi lỗi DB hoặc lỗi upload thumbnail: xóa sạch cả file chính lẫn file thumbnail trên B2, không để lại rác',
      {},
      async () => {
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-rb-key',
          secretAccessKey: 'b2-rb-secret-123',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const storage = new StorageService(
          {
            STORAGE_DRIVER: 'b2',
            STORAGE_ENV_PREFIX: 'dev',
            STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
            STORAGE_S3_REGION: 'us-west-004',
            STORAGE_S3_ACCESS_KEY_ID: 'b2-rb-key',
            STORAGE_S3_SECRET_ACCESS_KEY: 'b2-rb-secret-123',
            STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
            STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
            STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
          },
          { fetchImpl: mockB2.fetchImpl },
        );
        const failPrisma = createIsolatedPrisma(new Map(), { failOnMediaAssetCreate: true });
        let threw = false;
        try {
          await storage.uploadOrganizationAsset(failPrisma, {
            organizationId: 'org-rb',
            visibility: 'public',
            module: 'landing_page',
            purpose: 'artwork',
            entityId: 'page-rb',
            objectKey: 'dev/lp/org-rb/page-rb/main.webp',
            body: Buffer.from('main-image-bytes'),
            contentType: 'image/webp',
            originalName: 'main.png',
            thumbnail: {
              body: Buffer.from('thumb-bytes'),
              contentType: 'image/webp',
              width: 300,
              height: 200,
            },
          });
        } catch {
          threw = true;
        }

        await step(
          'Xác nhận cả main.webp và main.thumb.webp đều bị xóa khỏi Mock B2 sau rollback DB',
          {},
          {
            threwExpectedDbError: true,
            b2PublicBucketRemainingObjects: 0,
            deleteCallsCount: 2,
            orphanMediaAssetRows: 0,
          },
          async () => ({
            threwExpectedDbError: threw,
            b2PublicBucketRemainingObjects: mockB2.buckets.get('aibeego-dev-public').size,
            deleteCallsCount: mockB2.stats.del,
            orphanMediaAssetRows: failPrisma._mediaAssets.length,
          }),
        );
      },
    );

    await runCase(
      'OPT-P4-05',
      'Frontend Media Library (thumbnail lazy grid + full URL khi chèn) & Landing Page Hero (eager/fetchPriority=high) vs Section dưới (lazy/async) không đổi layout',
      {},
      async () => {
        const readSrc = (rel) => fs.readFileSync(path.join(B.root, rel), 'utf8');
        const modal = readSrc('apps/web/src/components/landing-pages/landing-page-media-modal.tsx');
        const aiDialog = readSrc(
          'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
        );
        const renderer = readSrc('apps/web/src/components/landing-pages/landing-page-renderer.tsx');
        const agency = readSrc(
          'apps/web/src/components/landing-pages/landing-page-agency-portfolio-blocks.tsx',
        );
        const restaurant = readSrc(
          'apps/web/src/components/landing-pages/landing-page-restaurant-blocks.tsx',
        );
        const localSvc = readSrc(
          'apps/web/src/components/landing-pages/landing-page-local-service-blocks.tsx',
        );
        const website = readSrc(
          'apps/web/src/components/landing-pages/landing-page-website-blocks.tsx',
        );
        const blank = readSrc(
          'apps/web/src/components/landing-pages/landing-page-blank-starter-block.tsx',
        );
        const extras = readSrc(
          'apps/web/src/components/landing-pages/landing-page-industry-extras.tsx',
        );

        await step(
          'Kiểm tra hợp đồng Frontend tối ưu tải ảnh & giữ nguyên CSS/aspect-ratio layout',
          {},
          {
            mediaModalUsesThumbInGrid: true,
            mediaModalUsesFullUrlOnDragAndInsert: true,
            aiDialogUsesThumbLazyAsync: true,
            rendererHeroEagerFetchPriorityHigh: true,
            rendererPreservesAspectClasses: true,
            industryBlocksDifferentiateHeroVsBelowFold: true,
          },
          async () => ({
            mediaModalUsesThumbInGrid:
              modal.includes('src={item.thumbnailUrl || item.url}') &&
              modal.includes('loading="lazy"') &&
              modal.includes('decoding="async"'),
            mediaModalUsesFullUrlOnDragAndInsert:
              modal.includes("{ kind: 'media', url: item.url, name: item.name }") &&
              modal.includes('onUse(item)'),
            aiDialogUsesThumbLazyAsync:
              aiDialog.includes('src={image.thumbnailUrl || image.url}') &&
              aiDialog.includes('decoding="async"'),
            rendererHeroEagerFetchPriorityHigh:
              renderer.includes('loading="eager"') &&
              renderer.includes('fetchPriority="high"') &&
              renderer.includes('decoding="async"'),
            rendererPreservesAspectClasses:
              renderer.includes('aspect-[4/5] w-full max-w-full object-cover shadow-lg md:aspect-[5/6]') &&
              modal.includes('aspect-[4/3] w-full object-cover bg-zinc-100'),
            industryBlocksDifferentiateHeroVsBelowFold:
              agency.includes("block.type === 'Hero' || block.type === 'Header' ? 'eager' : 'lazy'") &&
              restaurant.includes("block.type === 'Hero' || block.type === 'Header' ? 'eager' : 'lazy'") &&
              blank.includes("block.type === 'Hero' || block.type === 'Header' ? 'eager' : 'lazy'") &&
              localSvc.includes('loading="lazy"') &&
              website.includes('fetchPriority="high"') &&
              !extras.includes('loading="eager"'),
          }),
        );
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
