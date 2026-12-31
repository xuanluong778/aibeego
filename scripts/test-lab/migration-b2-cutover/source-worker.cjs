const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');
const { createVerifyingMockS3 } = require('../storage-b2-adapter/mock-s3-server.cjs');
const migrator = require('../../migrate-media-to-b2.cjs');

require('../studio/load-source.cjs');
require('reflect-metadata');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-migration-b2-cutover', 'work-' + id);
fs.mkdirSync(out, { recursive: true });

const hadGlobalPrisma = Object.prototype.hasOwnProperty.call(globalThis, 'prisma');
const prevGlobalPrisma = globalThis.prisma;
if (!hadGlobalPrisma) globalThis.prisma = {};

let activePlan = { tier: 'PRO', limits: { uploadMb: 20, storageMb: 5120 } };
let sharpShim;
const makeSharpShim = () => {
  const fn = () => ({
    timeout: () => ({}),
    metadata: async () => ({ format: 'png', width: 100, height: 100, pages: 1 }),
  });
  fn.concurrency = () => {};
  fn.cache = () => {};
  fn.default = fn;
  return fn;
};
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
      return (sharpShim ??= makeSharpShim());
    }
  }
  return origLoad.call(this, request, parent, ...rest);
};

function createIsolatedMigrationPrisma(initialPages = []) {
  const pages = initialPages.map((p) => structuredClone(p));
  const mediaAssets = [];
  const planStoredFiles = [];

  const matchesPageWhere = (p, where) => {
    if (!where) return true;
    if (where.id && p.id !== where.id) return false;
    if (where.organizationId && p.organizationId !== where.organizationId) return false;
    if (Object.prototype.hasOwnProperty.call(where, 'archivedAt') && p.archivedAt !== where.archivedAt) {
      return false;
    }
    if (where.slug && p.slug !== where.slug) return false;
    return true;
  };

  const db = {
    $executeRaw: async () => 1,
    $queryRaw: async () => [{ id: 'ok' }],
    landingPage: {
      findMany: async ({ where } = {}) =>
        pages.filter((p) => matchesPageWhere(p, where)).map((p) => structuredClone(p)),
      findFirst: async ({ where } = {}) => {
        const hit = pages.find((p) => matchesPageWhere(p, where));
        return hit ? structuredClone(hit) : null;
      },
      count: async ({ where } = {}) =>
        pages.filter(
          (p) =>
            matchesPageWhere(p, where) &&
            (!where?.status || p.status === where.status),
        ).length,
      create: async ({ data }) => {
        const row = {
          id: crypto.randomUUID(),
          archivedAt: null,
          publishedAt: null,
          publishedSpec: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...structuredClone(data),
        };
        pages.push(row);
        return structuredClone(row);
      },
      update: async ({ where, data }) => {
        const row = pages.find((p) => p.id === where.id);
        if (!row) throw new Error('LandingPage not found: ' + where.id);
        Object.assign(row, structuredClone(data), { updatedAt: new Date() });
        return structuredClone(row);
      },
    },
    landingPageVersion: {
      findMany: async () => [],
      findFirst: async () => null,
      create: async ({ data }) => ({ id: crypto.randomUUID(), ...data }),
    },
    landingPagePlatformDomain: {
      findFirst: async () => null,
      deleteMany: async () => ({ count: 0 }),
    },
    mediaAsset: {
      findFirst: async ({ where } = {}) =>
        mediaAssets.find(
          (m) =>
            (!where?.organizationId || m.organizationId === where.organizationId) &&
            (!where?.storageDriver || m.storageDriver === where.storageDriver) &&
            (!where?.objectKey || m.objectKey === where.objectKey),
        ) || null,
      findMany: async ({ where } = {}) =>
        mediaAssets
          .filter((m) => {
            if (where?.organizationId && m.organizationId !== where.organizationId) return false;
            if (where?.module && m.module !== where.module) return false;
            if (where?.visibility && m.visibility !== where.visibility) return false;
            if (where?.entityId && m.entityId !== where.entityId) return false;
            if (where?.deletedAt === null && m.deletedAt !== null) return false;
            if (where?.purgedAt === null && m.purgedAt !== null) return false;
            return true;
          })
          .map((m) => ({ ...m })),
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
    planStoredFile: {
      findMany: async () => [...planStoredFiles],
    },
    _pages: pages,
    _mediaAssets: mediaAssets,
  };
  db.$transaction = async (fn) => fn(db);
  return db;
}

function buildMockCdnFetch(mockB2, publicBucket) {
  return async (urlStr) => {
    const u = new URL(urlStr);
    const key = u.pathname.replace(/^\/+/, '');
    const store = mockB2.buckets.get(publicBucket);
    const obj = store?.get(key);
    if (!obj) {
      return new Response('Not Found', { status: 404 });
    }
    return new Response(obj.body, {
      status: 200,
      headers: {
        'content-type': obj.contentType,
        'content-length': String(obj.body.length),
        'cache-control': 'public, max-age=31536000, immutable',
        'cf-cache-status': 'HIT',
      },
    });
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
      layer: 'Idempotent B2 Migration + CDN Verification + Rollback Isolation Test',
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
const tempDirs = [];

function makeWorkDir(label) {
  const d = path.join(out, label);
  fs.mkdirSync(d, { recursive: true });
  tempDirs.push(d);
  return d;
}

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { runtimeCaptured: true, zeroLiveDbWrites: true },
      actual: { runtimeContainers: before.runtime.length },
    });

    const { StorageService } = require(
      path.join(B.root, 'apps/api/src/common/storage/storage.service.ts'),
    );
    const { LandingPagesService } = require(
      path.join(B.root, 'apps/api/src/landing-pages/landing-pages.service.ts'),
    );
    const { LandingPagePublicCacheService } = require(
      path.join(B.root, 'apps/api/src/landing-pages/landing-page-public-cache.service.ts'),
    );

    const b2Env = (tmpLocal) => ({
      STORAGE_DRIVER: 'b2',
      STORAGE_ENV_PREFIX: 'dev',
      STORAGE_LOCAL_UPLOADS_DIR: tmpLocal,
      STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
      STORAGE_S3_REGION: 'us-west-004',
      STORAGE_S3_ACCESS_KEY_ID: 'b2-key-p6',
      STORAGE_S3_SECRET_ACCESS_KEY: 'b2-secret-p6-xyz',
      STORAGE_PUBLIC_BUCKET: 'aibeego-dev-public',
      STORAGE_PRIVATE_BUCKET: 'aibeego-dev-private',
      STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
    });

    function seedSampleUploads(uploadsDir) {
      const heroPath = path.join(uploadsDir, 'public/landing-pages/org-a/page-1/hero.png');
      const heroThumbPath = path.join(
        uploadsDir,
        'public/landing-pages/org-a/page-1/hero.thumb.webp',
      );
      const cardPath = path.join(uploadsDir, 'public/landing-pages/org-a/page-1/card.webp');
      const bgPath = path.join(uploadsDir, 'public/landing-pages/org-b/page-2/bg.mp4');
      const workPath = path.join(uploadsDir, 'work/private-report.pdf');
      const hrmPath = path.join(uploadsDir, 'hrm/salary.pdf');
      const autoPostPath = path.join(uploadsDir, 'auto-post/org-a/post.jpg');
      const rogueExe = path.join(uploadsDir, 'public/landing-pages/org-a/page-1/bad.exe');
      const zeroByte = path.join(uploadsDir, 'public/landing-pages/org-a/page-1/empty.png');

      for (const p of [
        heroPath,
        heroThumbPath,
        cardPath,
        bgPath,
        workPath,
        hrmPath,
        autoPostPath,
        rogueExe,
        zeroByte,
      ]) {
        fs.mkdirSync(path.dirname(p), { recursive: true });
      }
      fs.writeFileSync(heroPath, Buffer.from('HERO-PNG-BYTES-FOR-MIGRATION-TEST-0001'));
      fs.writeFileSync(heroThumbPath, Buffer.from('HERO-THUMB-WEBP-0001'));
      fs.writeFileSync(cardPath, Buffer.from('CARD-WEBP-BYTES-FOR-MIGRATION-TEST-0002'));
      fs.writeFileSync(bgPath, Buffer.from('VIDEO-BG-MP4-BYTES-0003'));
      fs.writeFileSync(workPath, Buffer.from('PRIVATE-WORK-PDF'));
      fs.writeFileSync(hrmPath, Buffer.from('PRIVATE-HRM-PDF'));
      fs.writeFileSync(autoPostPath, Buffer.from('PRIVATE-AUTOPOST-JPG'));
      fs.writeFileSync(rogueExe, Buffer.from('MZ-BAD-EXE'));
      fs.writeFileSync(zeroByte, Buffer.alloc(0));

      return { heroPath, heroThumbPath, cardPath, bgPath, workPath, hrmPath, autoPostPath };
    }

    await runCase(
      'MIG-P6-01',
      '--dry-run (mặc định) với --scope=public-landing-pages: thống kê chính xác theo Org, phát hiện file thiếu, bỏ qua /work /hrm /auto-post & 0 ghi B2/DB',
      { scope: 'public-landing-pages', defaultMode: 'dry-run' },
      async () => {
        const workDir = makeWorkDir('p6-dryrun');
        const uploadsDir = path.join(workDir, 'uploads');
        seedSampleUploads(uploadsDir);
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p6',
          secretAccessKey: 'b2-secret-p6-xyz',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const svc = new StorageService(b2Env(uploadsDir), { fetchImpl: mockB2.fetchImpl });
        const db = createIsolatedMigrationPrisma([
          {
            id: 'page-1',
            organizationId: 'org-a',
            name: 'Spa Landing Page 1',
            slug: 'spa-1',
            status: 'PUBLISHED',
            theme: 'MODERN',
            archivedAt: null,
            ogImage: '/uploads/public/landing-pages/org-a/page-1/hero.png',
            draftSpec: {
              blocks: [
                {
                  id: 'b1',
                  type: 'Hero',
                  props: {
                    imageUrl: '/uploads/public/landing-pages/org-a/page-1/hero.png',
                    missingUrl: '/uploads/public/landing-pages/org-a/page-1/deleted-missing.png',
                  },
                },
              ],
            },
            publishedSpec: {
              blocks: [
                {
                  id: 'b1',
                  type: 'Hero',
                  props: { imageUrl: '/uploads/public/landing-pages/org-a/page-1/hero.png' },
                },
              ],
            },
          },
        ]);

        await step(
          'Dry-run đếm đúng 3 file hợp lệ (+1 thumb), phát hiện 1 URL thiếu file, bỏ qua /work /hrm .exe 0B & không ghi B2/DB',
          { mode: 'default (--dry-run)' },
          {
            mode: 'dry-run',
            totalEligibleFiles: 3,
            totalThumbSidecars: 1,
            orgAFiles: 2,
            orgBFiles: 1,
            missingReferencedCount: 1,
            skippedUnsupportedOrEmptyCount: 2,
            b2PutCalls: 0,
            mediaAssetsInDb: 0,
            invalidScopeRejected: true,
          },
          async () => {
            const dry = await migrator.runMigration([], { prisma: db, storage: svc });
            let invalidScopeRejected = false;
            try {
              migrator.parseArgs(['--scope=work-private']);
            } catch {
              invalidScopeRejected = true;
            }
            return {
              mode: dry.mode,
              totalEligibleFiles: dry.totalEligibleFiles,
              totalThumbSidecars: dry.totalThumbSidecars,
              orgAFiles: dry.byOrganization['org-a'].files,
              orgBFiles: dry.byOrganization['org-b'].files,
              missingReferencedCount: dry.missingReferencedUrls.length,
              skippedUnsupportedOrEmptyCount: dry.invalidOrSkipped.length,
              b2PutCalls: mockB2.stats.put,
              mediaAssetsInDb: db._mediaAssets.length,
              invalidScopeRejected,
            };
          },
        );
      },
    );

    await runCase(
      'MIG-P6-02',
      '--execute có checkpoint resume khi ngắt giữa chừng, không upload lặp, đối chiếu SHA-256 & giữ nguyên toàn bộ file gốc /uploads',
      { batchSize: 1, concurrency: 2 },
      async () => {
        const workDir = makeWorkDir('p6-exec');
        const uploadsDir = path.join(workDir, 'uploads');
        const files = seedSampleUploads(uploadsDir);
        const checkpointFile = path.join(workDir, 'checkpoint.json');
        const mappingFile = path.join(workDir, 'mapping.json');

        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p6',
          secretAccessKey: 'b2-secret-p6-xyz',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const svc = new StorageService(b2Env(uploadsDir), { fetchImpl: mockB2.fetchImpl });
        const db = createIsolatedMigrationPrisma();

        await step(
          'Chạy lần 1 tối đa 2 file -> dừng; chạy lần 2 tự resume bỏ qua 2 file đã xong (resumedSkipped=2), đối chiếu SHA-256 & giữ nguyên file gốc',
          { maxFilesRun1: 2 },
          {
            run1Uploaded: 2,
            run2ResumedSkipped: 2,
            run2NewlyUploaded: 1,
            totalB2PutIncludingThumb: 4,
            mediaAssetsRecorded: 3,
            mappingEntriesCount: 3,
            localFilesStillPresent: true,
            tamperDetectedByChecksum: true,
          },
          async () => {
            const r1 = await migrator.runMigration(
              [
                '--execute',
                '--scope=public-landing-pages',
                '--batch-size=1',
                '--concurrency=2',
                '--max-files=2',
                `--uploads-dir=${uploadsDir}`,
                `--checkpoint=${checkpointFile}`,
                `--mapping=${mappingFile}`,
              ],
              { prisma: db, storage: svc },
            );

            const r2 = await migrator.runMigration(
              [
                '--execute',
                '--scope=public-landing-pages',
                '--batch-size=2',
                '--concurrency=2',
                `--uploads-dir=${uploadsDir}`,
                `--checkpoint=${checkpointFile}`,
                `--mapping=${mappingFile}`,
              ],
              { prisma: db, storage: svc },
            );

            // Corrupt an object directly inside B2 bucket and verify verifyRemoteChecksum detects SHA-256 mismatch
            const pubBucket = mockB2.buckets.get('aibeego-dev-public');
            const firstKey = 'dev/lp/org-a/page-1/card.webp';
            const corrupted = pubBucket.get(firstKey);
            pubBucket.set(firstKey, {
              ...corrupted,
              body: Buffer.from('TAMPERED-CORRUPT-BYTES-DIFFERENT-SHA'),
            });
            let tamperDetectedByChecksum = false;
            try {
              await migrator.verifyRemoteChecksum(
                svc,
                { organizationId: 'org-a', objectKey: firstKey },
                fs.readFileSync(files.cardPath),
                'get',
              );
            } catch {
              tamperDetectedByChecksum = true;
            }
            // Restore uncorrupted bytes so mock remains faithful
            pubBucket.set(firstKey, corrupted);

            const localFilesStillPresent = [
              files.heroPath,
              files.heroThumbPath,
              files.cardPath,
              files.bgPath,
              files.workPath,
              files.hrmPath,
            ].every((p) => fs.existsSync(p));

            return {
              run1Uploaded: r1.uploadedCount,
              run2ResumedSkipped: r2.resumedSkipped,
              run2NewlyUploaded: r2.uploadedCount,
              totalB2PutIncludingThumb: mockB2.stats.put,
              mediaAssetsRecorded: db._mediaAssets.length,
              mappingEntriesCount: r2.verifiedMappingCount,
              localFilesStillPresent,
              tamperDetectedByChecksum,
            };
          },
        );
      },
    );

    await runCase(
      'MIG-P6-03',
      '--switch-urls kiểm tra CDN HTTP 200 trước khi đổi URL; giữ nguyên style/bố cục/nhân bản/xuất bản/Custom Domain/Media Library & không đụng /uploads/work|/hrm',
      { orgId: 'org-a' },
      async () => {
        const workDir = makeWorkDir('p6-switch');
        const uploadsDir = path.join(workDir, 'uploads');
        seedSampleUploads(uploadsDir);
        const checkpointFile = path.join(workDir, 'checkpoint.json');
        const mappingFile = path.join(workDir, 'mapping.json');
        const rollbackLogFile = path.join(workDir, 'rollback.json');

        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p6',
          secretAccessKey: 'b2-secret-p6-xyz',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const svc = new StorageService(b2Env(uploadsDir), { fetchImpl: mockB2.fetchImpl });

        const initialDraftSpec = {
          revision: 3,
          theme: 'MODERN',
          seo: { ogImage: '/uploads/public/landing-pages/org-a/page-1/hero.png', ogTitle: 'Spa X' },
          meta: {
            htmlSource:
              '<section style="background-image:url(/uploads/public/landing-pages/org-a/page-1/hero.png)"><img src="/uploads/public/landing-pages/org-a/page-1/card.webp" /></section>',
          },
          blocks: [
            {
              id: 'sec-1',
              type: 'Hero',
              style: { height: 640, paddingTop: 48 },
              backgroundImage: '/uploads/public/landing-pages/org-a/page-1/hero.png',
              rows: [
                {
                  id: 'row-1',
                  columns: [
                    {
                      id: 'col-1',
                      span: 6,
                      elements: [
                        {
                          id: 'el-img-1',
                          type: 'Image',
                          src: '/uploads/public/landing-pages/org-a/page-1/card.webp',
                          frame: { x: 24, y: 80, width: 420, height: 315, borderRadius: 12 },
                          style: { objectFit: 'cover' },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        };

        const db = createIsolatedMigrationPrisma([
          {
            id: 'page-1',
            organizationId: 'org-a',
            name: 'Spa Flagship',
            slug: 'spa-flagship',
            subdomainSlug: 'spa-flagship',
            customDomain: 'spa.khachhang.vn',
            customDomainStatus: 'ACTIVE',
            status: 'PUBLISHED',
            theme: 'MODERN',
            archivedAt: null,
            previewToken: 'prv-tok-1',
            ogImage: '/uploads/public/landing-pages/org-a/page-1/hero.png',
            seoTitle: 'Spa Flagship',
            seoDescription: 'Mo ta',
            robotsIndex: true,
            draftSpec: structuredClone(initialDraftSpec),
            publishedSpec: structuredClone(initialDraftSpec),
            trackingConfig: {
              untouchedPrivateAttachment: '/uploads/work/private-report.pdf',
              untouchedHrmAttachment: '/uploads/hrm/salary.pdf',
            },
          },
        ]);

        await migrator.runMigration(
          [
            '--execute',
            '--scope=public-landing-pages',
            '--org=org-a',
            `--uploads-dir=${uploadsDir}`,
            `--checkpoint=${checkpointFile}`,
            `--mapping=${mappingFile}`,
          ],
          { prisma: db, storage: svc },
        );

        await step(
          'Nếu CDN trả 404 -> từ chối --switch-urls; khi CDN HTTP 200 khớp size/MIME -> đổi đúng 11 vị trí URL CDN trong draft/published/ogImage/HTML, giữ nguyên frame/style & Media Library không trùng',
          { customDomain: 'spa.khachhang.vn' },
          {
            abortedWhenCdn404: true,
            switchedPagesUpdated: 1,
            totalReplacements: 11,
            heroUrlSwitched: 'https://cdn-dev.aibeego.com/dev/lp/org-a/page-1/hero.png',
            cardUrlSwitched: 'https://cdn-dev.aibeego.com/dev/lp/org-a/page-1/card.webp',
            frameStylePreservedExact: true,
            workAndHrmUntouched: true,
            duplicatedPageKeepsCdnUrl: true,
            mediaLibraryNoDuplicatesCount: 2,
          },
          async () => {
            // 1. Failing CDN check must not mutate LandingPage
            const blocked = await migrator.runMigration(
              [
                '--switch-urls',
                '--scope=public-landing-pages',
                '--org=org-a',
                `--mapping=${mappingFile}`,
                `--rollback-log=${rollbackLogFile}`,
              ],
              {
                prisma: db,
                storage: svc,
                fetchImpl: async () => new Response('missing', { status: 404 }),
              },
            );
            const stillOldAfter404 =
              db._pages[0].ogImage === '/uploads/public/landing-pages/org-a/page-1/hero.png';

            // 2. Real CDN 200 switch
            const switched = await migrator.runMigration(
              [
                '--switch-urls',
                '--scope=public-landing-pages',
                '--org=org-a',
                `--mapping=${mappingFile}`,
                `--rollback-log=${rollbackLogFile}`,
              ],
              {
                prisma: db,
                storage: svc,
                fetchImpl: buildMockCdnFetch(mockB2, 'aibeego-dev-public'),
              },
            );

            const p = db._pages[0];
            const el = p.draftSpec.blocks[0].rows[0].columns[0].elements[0];
            const origEl = initialDraftSpec.blocks[0].rows[0].columns[0].elements[0];

            // Verify duplicate + Media Library via real LandingPagesService
            const publicCache = new LandingPagePublicCacheService({ get: () => '' });
            const lpSvc = new LandingPagesService(
              db,
              { assertWithinLimit: async () => {} },
              {},
              {},
              {},
              {},
              {},
              publicCache,
              undefined,
              svc,
            );
            const origCwd = process.cwd();
            // Point process.cwd()/uploads temporarily to workDir so listMedia scans our isolated legacy local files alongside DB rows!
            let dup = null;
            let mediaList = null;
            try {
              process.chdir(workDir);
              dup = await lpSvc.duplicate({ id: 'u1', organizationId: 'org-a' }, 'page-1');
              mediaList = await lpSvc.listMedia({ id: 'u1', organizationId: 'org-a' }, 'page-1', {
                scope: 'org',
              });
            } finally {
              process.chdir(origCwd);
            }

            return {
              abortedWhenCdn404: blocked.ok === false && stillOldAfter404,
              switchedPagesUpdated: switched.pagesUpdated,
              totalReplacements: switched.totalReplacements,
              heroUrlSwitched: p.ogImage,
              cardUrlSwitched: el.src,
              frameStylePreservedExact:
                eq(el.frame, origEl.frame) &&
                eq(el.style, origEl.style) &&
                eq(p.draftSpec.blocks[0].style, initialDraftSpec.blocks[0].style),
              workAndHrmUntouched:
                p.trackingConfig.untouchedPrivateAttachment === '/uploads/work/private-report.pdf' &&
                p.trackingConfig.untouchedHrmAttachment === '/uploads/hrm/salary.pdf',
              duplicatedPageKeepsCdnUrl:
                dup.ogImage === 'https://cdn-dev.aibeego.com/dev/lp/org-a/page-1/hero.png',
              mediaLibraryNoDuplicatesCount: mediaList.items.length,
            };
          },
        );
      },
    );

    await runCase(
      'MIG-P6-04',
      '--rollback-urls khôi phục 100% URL /uploads cũ KHÔNG mất chỉnh sửa mới của người dùng & KHÔNG dùng pg_restore',
      { orgId: 'org-a' },
      async () => {
        const workDir = makeWorkDir('p6-rollback');
        const uploadsDir = path.join(workDir, 'uploads');
        seedSampleUploads(uploadsDir);
        const checkpointFile = path.join(workDir, 'checkpoint.json');
        const mappingFile = path.join(workDir, 'mapping.json');
        const rollbackLogFile = path.join(workDir, 'rollback.json');

        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p6',
          secretAccessKey: 'b2-secret-p6-xyz',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-dev-public', 'aibeego-dev-private'],
        });
        const svc = new StorageService(b2Env(uploadsDir), { fetchImpl: mockB2.fetchImpl });

        const db = createIsolatedMigrationPrisma([
          {
            id: 'page-rb',
            organizationId: 'org-a',
            name: 'Rollback Page',
            slug: 'rb-page',
            status: 'PUBLISHED',
            archivedAt: null,
            ogImage: '/uploads/public/landing-pages/org-a/page-1/hero.png',
            draftSpec: {
              headline: 'Tiêu đề ban đầu',
              heroImage: '/uploads/public/landing-pages/org-a/page-1/hero.png',
              style: { borderRadius: 8 },
            },
            publishedSpec: {
              headline: 'Tiêu đề ban đầu',
              heroImage: '/uploads/public/landing-pages/org-a/page-1/hero.png',
            },
          },
        ]);

        await migrator.runMigration(
          [
            '--execute',
            '--scope=public-landing-pages',
            '--org=org-a',
            `--uploads-dir=${uploadsDir}`,
            `--checkpoint=${checkpointFile}`,
            `--mapping=${mappingFile}`,
          ],
          { prisma: db, storage: svc },
        );
        await migrator.runMigration(
          [
            '--switch-urls',
            '--scope=public-landing-pages',
            '--org=org-a',
            `--mapping=${mappingFile}`,
            `--rollback-log=${rollbackLogFile}`,
          ],
          { prisma: db, storage: svc, fetchImpl: buildMockCdnFetch(mockB2, 'aibeego-dev-public') },
        );

        // User edits copy & border radius AFTER switching URLs!
        db._pages[0].draftSpec.headline = 'Ưu đãi mới sau cutover';
        db._pages[0].draftSpec.style.borderRadius = 24;

        await step(
          'Rollback đưa toàn bộ CDN URL về /uploads cũ trong khi vẫn giữ nguyên tiêu đề & style khách vừa sửa',
          {},
          {
            usedPgRestore: false,
            pagesReverted: 1,
            draftHeroReverted: '/uploads/public/landing-pages/org-a/page-1/hero.png',
            publishedHeroReverted: '/uploads/public/landing-pages/org-a/page-1/hero.png',
            ogImageReverted: '/uploads/public/landing-pages/org-a/page-1/hero.png',
            newHeadlinePreserved: 'Ưu đãi mới sau cutover',
            newBorderRadiusPreserved: 24,
            localFilesDeleted: 0,
          },
          async () => {
            const rb = await migrator.runMigration(
              [
                '--rollback-urls',
                '--scope=public-landing-pages',
                '--org=org-a',
                `--mapping=${mappingFile}`,
                `--rollback-log=${rollbackLogFile}`,
              ],
              { prisma: db, storage: svc },
            );
            const p = db._pages[0];
            return {
              usedPgRestore: rb.usedPgRestore,
              pagesReverted: rb.pagesReverted,
              draftHeroReverted: p.draftSpec.heroImage,
              publishedHeroReverted: p.publishedSpec.heroImage,
              ogImageReverted: p.ogImage,
              newHeadlinePreserved: p.draftSpec.headline,
              newBorderRadiusPreserved: p.draftSpec.style.borderRadius,
              localFilesDeleted: rb.localFilesDeleted,
            };
          },
        );
      },
    );

    await runCase(
      'MIG-P6-05',
      'Nghiệm thu tài liệu Runbook Go-Live/Rollback <1m, K3s render & Secret Hygiene',
      {},
      async () => {
        await step(
          'Xác nhận Runbook DEV/PROD + hướng dẫn Cloudflare/B2 + quét secret Git sạch 0 rò rỉ',
          {},
          {
            runbookExistsWithRollbackAndChecklist: true,
            setupGuideExistsWithB2Cloudflare: true,
            secretScanExitCode: 0,
            cliHelpExitCode: 0,
          },
          async () => {
            const runbook = fs.readFileSync(
              path.join(B.root, 'docs/storage-b2-migration-runbook.md'),
              'utf8',
            );
            const setup = fs.readFileSync(
              path.join(B.root, 'docs/storage-b2-cloudflare-setup.md'),
              'utf8',
            );
            const scan = spawnSync('node', ['scripts/scan-committed-secrets.cjs'], {
              cwd: B.root,
              encoding: 'utf8',
            });
            const help = spawnSync('node', ['scripts/migrate-media-to-b2.cjs', '--help'], {
              cwd: B.root,
              encoding: 'utf8',
            });
            return {
              runbookExistsWithRollbackAndChecklist:
                runbook.includes('--rollback-urls') &&
                runbook.includes('pg_restore') &&
                runbook.includes('aibeego-prod-public'),
              setupGuideExistsWithB2Cloudflare:
                setup.includes('cdn-dev.aibeego.com') && setup.includes('Full (strict)'),
              secretScanExitCode: scan.status,
              cliHelpExitCode: help.status,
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
      for (const d of tempDirs) fs.rmSync(d, { recursive: true, force: true });
      Module._load = origLoad;
      if (hadGlobalPrisma) globalThis.prisma = prevGlobalPrisma;
      else delete globalThis.prisma;

      const afterSource = B.source();
      const afterRuntime = B.runtime();
      const baselineOk =
        before &&
        afterRuntime.length === before.runtime.length &&
        eq(afterRuntime, before.runtime) &&
        eq(afterSource.status, before.source.status);
      if (!baselineOk || tempDirs.some((d) => fs.existsSync(d))) {
        cleanup = 'FAILED';
      }
      emit({
        type: 'cleanup',
        status: cleanup,
        expected: { tempDirsRemoved: true, runtimeUnchanged: true, websiteDbUntouched: true },
        actual: {
          tempDirsRemaining: tempDirs.filter((d) => fs.existsSync(d)).length,
          runtimeContainers: afterRuntime.length,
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
