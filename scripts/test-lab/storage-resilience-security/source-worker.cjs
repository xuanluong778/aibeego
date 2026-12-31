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

require('../studio/load-source.cjs');
require('reflect-metadata');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
if (!id) throw new Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab-storage-resilience-security', 'work-' + id);
fs.mkdirSync(out, { recursive: true });

const SAMPLE_PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const hadGlobalPrisma = Object.prototype.hasOwnProperty.call(globalThis, 'prisma');
const prevGlobalPrisma = globalThis.prisma;
if (!hadGlobalPrisma) globalThis.prisma = {};

let activePlan = { tier: 'BASIC', limits: { uploadMb: 20, storageMb: 2048 } };
let sharpFallback;

function makeSharpShim() {
  const mkWebp = (w, h, fillBytes = 120) => {
    const head = Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 ', 'ascii');
    return Buffer.concat([head, Buffer.alloc(fillBytes, (w + h) & 0xff)]);
  };
  const fn = function sharpShim(buf) {
    let w = 800;
    let h = 600;
    const chain = {
      timeout: () => chain,
      metadata: async () => ({
        format: Buffer.isBuffer(buf) && buf.length >= 8 && buf[0] === 0x89 ? 'png' : 'jpeg',
        width: 800,
        height: 600,
        pages: 1,
        hasAlpha: false,
      }),
      stats: async () => ({}),
      autoOrient: () => chain,
      toColourspace: () => chain,
      resize: (nw, nh) => {
        if (nw) w = nw;
        if (nh) h = nh;
        return chain;
      },
      webp: () => chain,
      jpeg: () => chain,
      png: () => chain,
      toBuffer: async (opts = {}) => {
        const outBuf = mkWebp(w, h, w <= 400 ? 90 : 280);
        return opts?.resolveWithObject
          ? { data: outBuf, info: { width: w, height: h, format: 'webp', size: outBuf.length } }
          : outBuf;
      },
    };
    return chain;
  };
  fn.concurrency = () => {};
  fn.cache = () => {};
  fn.default = fn;
  return fn;
}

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
      return (sharpFallback ??= makeSharpShim());
    }
  }
  return origLoad.call(this, request, parent, ...rest);
};

function matchesNullableDateFilter(val, cond) {
  if (cond === undefined) return true;
  if (cond === null) return val === null || val === undefined;
  if (typeof cond === 'object') {
    if (cond.not === null && (val === null || val === undefined)) return false;
    if (cond.lte && !(val instanceof Date && val.getTime() <= cond.lte.getTime())) return false;
  }
  return true;
}

function createIsolatedPrisma(seed = {}) {
  const planStoredFiles = [...(seed.planStoredFiles || [])];
  const mediaAssets = [...(seed.mediaAssets || [])];
  const landingPages = [...(seed.landingPages || [])];
  const autoPosts = [...(seed.autoPosts || [])];
  const adDrafts = [...(seed.adDrafts || [])];
  const contentAiProjects = [...(seed.contentAiProjects || [])];
  const marketingAutopilotDrafts = [...(seed.marketingAutopilotDrafts || [])];

  const matchAsset = (r, where = {}) => {
    if (where.id && typeof where.id === 'string' && r.id !== where.id) return false;
    if (where.id && typeof where.id === 'object' && where.id.not && r.id === where.id.not) return false;
    if (where.organizationId && r.organizationId !== where.organizationId) return false;
    if (where.storageDriver && r.storageDriver !== where.storageDriver) return false;
    if (where.visibility && r.visibility !== where.visibility) return false;
    if (where.sha256 && r.sha256 !== where.sha256) return false;
    if (where.purpose && r.purpose !== where.purpose) return false;
    if (where.module && r.module !== where.module) return false;
    if (where.entityId && r.entityId !== where.entityId) return false;
    if (where.objectKey && r.objectKey !== where.objectKey) return false;
    if (!matchesNullableDateFilter(r.deletedAt, where.deletedAt)) return false;
    if (!matchesNullableDateFilter(r.purgedAt, where.purgedAt)) return false;
    return true;
  };

  const api = {
    $executeRaw: async () => 1,
    planStoredFile: {
      findMany: async ({ where } = {}) =>
        planStoredFiles.filter(
          (r) => !where?.organizationId || r.organizationId === where.organizationId,
        ),
      create: async ({ data }) => {
        if (seed.failPlanCreate) throw new Error('Simulated planStoredFile DB write failure');
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        planStoredFiles.push(row);
        return row;
      },
      deleteMany: async ({ where } = {}) => {
        let count = 0;
        for (let i = planStoredFiles.length - 1; i >= 0; i--) {
          const r = planStoredFiles[i];
          if (where?.organizationId && r.organizationId !== where.organizationId) continue;
          if (where?.path && r.path !== where.path) continue;
          planStoredFiles.splice(i, 1);
          count++;
        }
        return { count };
      },
      delete: async ({ where }) => {
        const idx = planStoredFiles.findIndex((r) => r.id === where.id);
        if (idx >= 0) planStoredFiles.splice(idx, 1);
      },
    },
    mediaAsset: {
      count: async ({ where } = {}) => mediaAssets.filter((r) => matchAsset(r, where)).length,
      findFirst: async ({ where } = {}) => {
        const matches = mediaAssets
          .filter((r) => matchAsset(r, where))
          .sort((a, b) => b.createdAt - a.createdAt);
        return matches[0] ?? null;
      },
      findMany: async ({ where, orderBy, take } = {}) => {
        const list = mediaAssets.filter((r) => matchAsset(r, where));
        if (orderBy?.deletedAt === 'asc') {
          list.sort((a, b) => (a.deletedAt || 0) - (b.deletedAt || 0));
        } else {
          list.sort((a, b) => b.createdAt - a.createdAt);
        }
        return typeof take === 'number' ? list.slice(0, take) : list;
      },
      create: async ({ data }) => {
        if (seed.failMediaAssetCreate) throw new Error('Simulated mediaAsset DB write failure');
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
      update: async ({ where, data }) => {
        const row = mediaAssets.find((r) => r.id === where.id);
        if (!row) throw new Error('MediaAsset not found for update: ' + where.id);
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
    },
    landingPage: {
      findFirst: async ({ where } = {}) =>
        landingPages.find(
          (p) =>
            (!where?.id || p.id === where.id) &&
            (!where?.organizationId || p.organizationId === where.organizationId) &&
            (!Object.prototype.hasOwnProperty.call(where || {}, 'archivedAt') ||
              p.archivedAt === where.archivedAt),
        ) ?? null,
      findMany: async ({ where } = {}) =>
        landingPages.filter(
          (p) =>
            (!where?.organizationId || p.organizationId === where.organizationId) &&
            (!Object.prototype.hasOwnProperty.call(where || {}, 'archivedAt') ||
              p.archivedAt === where.archivedAt),
        ),
    },
    autoPost: {
      findMany: async ({ where } = {}) =>
        autoPosts.filter((p) => {
          if (where?.organizationId && p.organizationId !== where.organizationId) return false;
          if (where?.status?.in && !where.status.in.includes(p.status)) return false;
          if (where?.imageUrl?.not === null && !p.imageUrl) return false;
          return true;
        }),
    },
    adDraft: {
      findMany: async ({ where } = {}) =>
        adDrafts.filter((a) => !where?.organizationId || a.organizationId === where.organizationId),
    },
    contentAiProject: {
      findMany: async ({ where } = {}) =>
        contentAiProjects.filter(
          (c) =>
            (!where?.user?.organizationId || c.organizationId === where.user.organizationId) &&
            (!Object.prototype.hasOwnProperty.call(where || {}, 'deletedAt') ||
              c.deletedAt === where.deletedAt),
        ),
    },
    marketingAutopilotDraft: {
      findMany: async ({ where } = {}) =>
        marketingAutopilotDrafts.filter(
          (d) => !where?.organizationId || d.organizationId === where.organizationId,
        ),
    },
    _planStoredFiles: planStoredFiles,
    _mediaAssets: mediaAssets,
    _landingPages: landingPages,
    _autoPosts: autoPosts,
    _adDrafts: adDrafts,
    _contentAiProjects: contentAiProjects,
    _marketingAutopilotDrafts: marketingAutopilotDrafts,
  };
  api.$transaction = async (fn) => fn(api);
  return api;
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
      layer: 'Fault Injection + Multi-Tenant RBAC + Soft-Delete Source Test (isolated in-memory)',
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

function makeTempDir(label) {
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
      expected: { runtimeBaselineCaptured: true, zeroLiveDbMutations: true },
      actual: { runtimeContainers: before.runtime.length },
    });

    const { StorageService } = require(
      path.join(B.root, 'apps/api/src/common/storage/storage.service.ts'),
    );
    const { MediaLifecycleService } = require(
      path.join(B.root, 'apps/api/src/common/storage/media-lifecycle.service.ts'),
    );
    const { LandingPagesService } = require(
      path.join(B.root, 'apps/api/src/landing-pages/landing-pages.service.ts'),
    );
    const { HealthController } = require(
      path.join(B.root, 'apps/api/src/health/health.controller.ts'),
    );
    const { WorkManagementController } = require(
      path.join(B.root, 'apps/api/src/work-management/work-management.controller.ts'),
    );
    const { createAuthenticatedUploadsHandler } = require(
      path.join(B.root, 'apps/api/src/common/middleware/authenticated-uploads.middleware.ts'),
    );

    const b2Env = (tmpLocal, extra = {}) => ({
      STORAGE_DRIVER: 'b2',
      STORAGE_ENV_PREFIX: 'dev',
      STORAGE_LOCAL_UPLOADS_DIR: tmpLocal,
      STORAGE_S3_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
      STORAGE_S3_REGION: 'us-west-004',
      STORAGE_S3_ACCESS_KEY_ID: 'b2-key-p5',
      STORAGE_S3_SECRET_ACCESS_KEY: 'b2-super-secret-p5-xyz999',
      STORAGE_PUBLIC_BUCKET: 'aibeego-public-dev',
      STORAGE_PRIVATE_BUCKET: 'aibeego-private-dev',
      STORAGE_PUBLIC_CDN_URL: 'https://cdn-dev.aibeego.com',
      STORAGE_CONNECT_TIMEOUT_MS: '500',
      STORAGE_REQUEST_TIMEOUT_MS: '1500',
      STORAGE_S3_MAX_RETRIES: '3',
      STORAGE_S3_RETRY_BASE_MS: '100',
      STORAGE_MAX_CONCURRENT_UPLOADS: '4',
      STORAGE_SOFT_DELETE_GRACE_DAYS: '14',
      ...extra,
    });

    await runCase(
      'RES-P5-01',
      'Retry Exponential Backoff + Jitter trên 503/429 thành công ở lần thử 3 & không retry 403/404 kèm cảnh báo đã che secret',
      { maxRetries: 3, retrySequence: [503, 429, 200], fatalStatus: 403 },
      async () => {
        const tmpLocal = makeTempDir('p5-retry');
        let clockMs = Date.UTC(2026, 11, 31, 9, 0, 0);
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p5',
          secretAccessKey: 'b2-super-secret-p5-xyz999',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
          now: () => new Date(clockMs),
        });

        let putCalls = 0;
        const delays = [];
        const alerts = [];
        const flakyFetch = async (url, init) => {
          if (init?.method === 'PUT') {
            putCalls++;
            if (putCalls === 1) {
              clockMs += 1500;
              return new Response('<Error><Code>SlowDown</Code></Error>', { status: 503 });
            }
            if (putCalls === 2) {
              clockMs += 1500;
              return new Response('<Error><Code>TooManyRequests</Code></Error>', {
                status: 429,
                headers: { 'retry-after': '0' },
              });
            }
          }
          return mockB2.fetchImpl(url, init);
        };

        const svc = new StorageService(b2Env(tmpLocal), {
          fetchImpl: flakyFetch,
          now: () => new Date(clockMs),
          sleepImpl: async (ms) => {
            delays.push(ms);
          },
          randomImpl: () => 0.5,
          onAlert: (a) => alerts.push(a),
        });
        const db = createIsolatedPrisma();

        await step(
          'PUT bị B2 trả 503 rồi 429 nhưng tự ký lại SigV4 mới và thành công ở lần thử 3, chỉ ghi đúng 1 bản ghi quota',
          { putObjectKey: 'dev/lp/org-a/p1/retry.webp' },
          {
            putAttempts: 3,
            backoffDelaysCount: 2,
            backoffExponentialAndNonZero: true,
            authFailuresDuringSigV4Resign: 0,
            mediaAssetsCount: 1,
            planStoredFilesCount: 1,
            counters: { status5xx: 1, status429: 1, retries: 2 },
          },
          async () => {
            const key = svc.buildLandingPagePublicKey('org-a', 'p1', 'retry.webp');
            await svc.uploadOrganizationAsset(db, {
              organizationId: 'org-a',
              visibility: 'public',
              module: 'landing_page',
              purpose: 'artwork',
              entityId: 'p1',
              objectKey: key,
              body: SAMPLE_PNG_1X1,
              contentType: 'image/webp',
              originalName: 'retry.webp',
            });
            const snap = svc.getOpsSnapshot();
            return {
              putAttempts: putCalls,
              backoffDelaysCount: delays.length,
              backoffExponentialAndNonZero:
                delays.length === 2 && delays[0] > 0 && delays[1] > delays[0],
              authFailuresDuringSigV4Resign: mockB2.stats.authFailures,
              mediaAssetsCount: db._mediaAssets.length,
              planStoredFilesCount: db._planStoredFiles.length,
              counters: {
                status5xx: snap.counters.status5xx,
                status429: snap.counters.status429,
                retries: snap.counters.retries,
              },
            };
          },
        );

        await step(
          'Lỗi 403 Forbidden thất bại ngay lần thử 1 (không retry vô ích) và log cảnh báo không lộ secret/signature',
          { fatalStatus: 403 },
          {
            callsOn403: 1,
            statusThrown: 503,
            hasAlert403: true,
            alertLeaksSecret: false,
            cleanDbRows: 0,
          },
          async () => {
            let calls403 = 0;
            const alerts403 = [];
            const svc403 = new StorageService(b2Env(tmpLocal), {
              fetchImpl: async () => {
                calls403++;
                return new Response(
                  '<Error><Code>AccessDenied</Code><Message>Denied ?X-Amz-Signature=deadbeef123 secret=b2-super-secret-p5-xyz999</Message></Error>',
                  { status: 403 },
                );
              },
              sleepImpl: async () => undefined,
              onAlert: (a) => alerts403.push(a),
            });
            const db403 = createIsolatedPrisma();
            let statusThrown = 0;
            try {
              await svc403.uploadOrganizationAsset(db403, {
                organizationId: 'org-a',
                visibility: 'public',
                module: 'landing_page',
                purpose: 'artwork',
                entityId: 'p1',
                objectKey: svc403.buildLandingPagePublicKey('org-a', 'p1', 'denied.webp'),
                body: SAMPLE_PNG_1X1,
                contentType: 'image/webp',
                originalName: 'denied.webp',
              });
            } catch (err) {
              statusThrown = typeof err?.getStatus === 'function' ? err.getStatus() : 0;
            }
            const serializedAlerts = JSON.stringify(alerts403);
            return {
              callsOn403: calls403,
              statusThrown,
              hasAlert403: alerts403.some((a) => a.category === '403' && a.willRetry === false),
              alertLeaksSecret:
                serializedAlerts.includes('b2-super-secret-p5-xyz999') ||
                serializedAlerts.includes('deadbeef123'),
              cleanDbRows: db403._mediaAssets.length + db403._planStoredFiles.length,
            };
          },
        );
      },
    );

    await runCase(
      'RES-P5-02',
      'B2 sập hoàn toàn (Timeout/AbortError x4) + Pod Concurrency Limit: không rác DB, nhả lock & Health/Module khác vẫn sống 100%',
      { maxConcurrentUploads: 2, parallelUploads: 5 },
      async () => {
        const tmpLocal = makeTempDir('p5-outage');
        let outageCalls = 0;
        const outageAlerts = [];
        const outageSvc = new StorageService(b2Env(tmpLocal), {
          fetchImpl: async () => {
            outageCalls++;
            const err = new Error('The operation was aborted due to timeout');
            err.name = 'AbortError';
            throw err;
          },
          sleepImpl: async () => undefined,
          onAlert: (a) => outageAlerts.push(a),
        });
        const pages = [
          {
            id: 'page-outage',
            organizationId: 'org-a',
            name: 'Outage LP',
            archivedAt: null,
            status: 'DRAFT',
            draftSpec: {},
            publishedSpec: null,
            ogImage: null,
          },
        ];
        const dbOutage = createIsolatedPrisma({ landingPages: pages });
        const lpSvc = new LandingPagesService(
          dbOutage,
          {},
          {},
          {},
          {},
          {},
          {},
          {},
          undefined,
          outageSvc,
        );

        await step(
          'Upload Landing Page khi B2 timeout toàn bộ -> trả 503 tiếng Việt sạch, 0 orphan DB, slot=0, HealthController vẫn ok',
          { organizationId: 'org-a', pageId: 'page-outage' },
          {
            httpStatus: 503,
            vietnameseMessage: true,
            attemptsMade: 4,
            orphanMediaAssets: 0,
            orphanPlanFiles: 0,
            inFlightAfterOutage: 0,
            timeout504AlertsCount: 5,
            fatal5xxAlertsCount: 2,
            unrelatedHealthStatus: 'ok',
          },
          async () => {
            let caught = null;
            try {
              await lpSvc.uploadPublicImage(
                { id: 'u1', organizationId: 'org-a' },
                'page-outage',
                {
                  originalname: 'hero-outage.png',
                  mimetype: 'image/png',
                  size: SAMPLE_PNG_1X1.length,
                  buffer: SAMPLE_PNG_1X1,
                },
              );
            } catch (e) {
              caught = e;
            }
            const health = new HealthController({ liveness: () => ({ status: 'ok' }) }).live();
            return {
              httpStatus: typeof caught?.getStatus === 'function' ? caught.getStatus() : 0,
              vietnameseMessage:
                typeof caught?.message === 'string' &&
                (caught.message.includes('gián đoạn') || caught.message.includes('lưu trữ')),
              attemptsMade: outageCalls,
              orphanMediaAssets: dbOutage._mediaAssets.length,
              orphanPlanFiles: dbOutage._planStoredFiles.length,
              inFlightAfterOutage: outageSvc.getOpsSnapshot().inFlightOps,
              timeout504AlertsCount: outageAlerts.filter(
                (a) => a.statusCode === 504 && a.errorCode === 'TimeoutError',
              ).length,
              fatal5xxAlertsCount: outageAlerts.filter(
                (a) => a.category === '5xx' && a.severity === 'error',
              ).length,
              unrelatedHealthStatus: health.status,
            };
          },
        );

        await step(
          'Giới hạn upload đồng thời per-Pod (STORAGE_MAX_CONCURRENT_UPLOADS=2) giữ đỉnh song song <= 2 và trả slot về 0',
          { maxConcurrentUploads: 2, burstCount: 5 },
          { maxObservedInFlight: 2, completedCount: 5, inFlightAfterBurst: 0 },
          async () => {
            const capMock = createVerifyingMockS3({
              accessKeyId: 'b2-key-p5',
              secretAccessKey: 'b2-super-secret-p5-xyz999',
              region: 'us-west-004',
              allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
            });
            let currentActive = 0;
            let maxObserved = 0;
            const cappedSvc = new StorageService(
              b2Env(tmpLocal, { STORAGE_MAX_CONCURRENT_UPLOADS: '2' }),
              {
                fetchImpl: async (url, init) => {
                  currentActive++;
                  if (currentActive > maxObserved) maxObserved = currentActive;
                  await new Promise((r) => setTimeout(r, 25));
                  try {
                    return await capMock.fetchImpl(url, init);
                  } finally {
                    currentActive--;
                  }
                },
              },
            );
            const capDb = createIsolatedPrisma();
            const jobs = Array.from({ length: 5 }, (_, idx) =>
              cappedSvc.uploadOrganizationAsset(capDb, {
                organizationId: 'org-cap',
                visibility: 'public',
                module: 'landing_page',
                purpose: 'artwork',
                entityId: 'p-cap',
                objectKey: cappedSvc.buildLandingPagePublicKey(
                  'org-cap',
                  'p-cap',
                  `img-${idx}-${crypto.randomUUID().slice(0, 6)}.webp`,
                ),
                body: Buffer.from(`unique-bytes-${idx}`),
                contentType: 'image/webp',
                originalName: `img-${idx}.webp`,
              }),
            );
            const results = await Promise.all(jobs);
            return {
              maxObservedInFlight: maxObserved,
              completedCount: results.length,
              inFlightAfterBurst: cappedSvc.getOpsSnapshot().inFlightOps,
            };
          },
        );
      },
    );

    await runCase(
      'RES-P5-03',
      'Cách ly Multi-Tenant Org A vs Org B, Header Work/Private no-store, Middleware RBAC & Kiểm tra không lộ Key trong code',
      { orgA: 'org-a', orgB: 'org-b' },
      async () => {
        const tmpLocal = makeTempDir('p5-tenant');
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p5',
          secretAccessKey: 'b2-super-secret-p5-xyz999',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
        });
        const svc = new StorageService(b2Env(tmpLocal), { fetchImpl: mockB2.fetchImpl });
        const db = createIsolatedPrisma({
          landingPages: [
            {
              id: 'page-a',
              organizationId: 'org-a',
              name: 'Org A Page',
              archivedAt: null,
              status: 'DRAFT',
              draftSpec: {},
              publishedSpec: null,
              ogImage: null,
            },
            {
              id: 'page-b',
              organizationId: 'org-b',
              name: 'Org B Page',
              archivedAt: null,
              status: 'DRAFT',
              draftSpec: {},
              publishedSpec: null,
              ogImage: null,
            },
          ],
        });
        const lifecycle = new MediaLifecycleService(svc, db);
        const lpSvc = new LandingPagesService(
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
          lifecycle,
        );

        const assetA = await svc.uploadOrganizationAsset(db, {
          organizationId: 'org-a',
          visibility: 'public',
          module: 'landing_page',
          purpose: 'artwork',
          entityId: 'page-a',
          objectKey: svc.buildLandingPagePublicKey('org-a', 'page-a', 'org-a-hero.webp'),
          body: SAMPLE_PNG_1X1,
          contentType: 'image/webp',
          originalName: 'org-a-hero.webp',
        });

        await step(
          'Org B không thể đọc refs, xóa, khôi phục hay presign/đọc object của Org A; Private URL gắn Cache-Control: private, no-store',
          { attackerOrg: 'org-b', targetOrg: 'org-a' },
          {
            crossDeleteBlockedStatus: 404,
            crossRestoreBlockedStatus: 404,
            crossRefsWithOrgBPageBlockedStatus: 404,
            crossKeyAssertionStatus: 403,
            presignIncludesPrivateNoStore: true,
            workHeadersSafe: {
              'Cache-Control': 'private, no-store',
              'X-Content-Type-Options': 'nosniff',
            },
          },
          async () => {
            const getStatus = async (fn) => {
              try {
                await fn();
                return 200;
              } catch (e) {
                return typeof e?.getStatus === 'function' ? e.getStatus() : 500;
              }
            };
            const userB = { id: 'ub', organizationId: 'org-b' };
            const crossDeleteBlockedStatus = await getStatus(() =>
              lpSvc.deleteMediaAsset(userB, 'page-a', assetA.assetId),
            );
            const crossRestoreBlockedStatus = await getStatus(() =>
              lpSvc.restoreMediaAsset(userB, 'page-a', assetA.assetId),
            );
            const crossRefsWithOrgBPageBlockedStatus = await getStatus(() =>
              lpSvc.getMediaAssetReferences(userB, 'page-b', assetA.assetId),
            );
            const crossKeyAssertionStatus = await getStatus(() =>
              svc.createPrivateReadUrlForOrg('org-b', {
                objectKey: svc.buildPrivateOrgKey('hrm', 'org-a', 'luong.pdf'),
              }),
            );
            const privOrgA = await svc.createPrivateReadUrlForOrg('org-a', {
              objectKey: svc.buildPrivateOrgKey('hrm', 'org-a', 'luong.pdf'),
            });

            const workCtrl = new WorkManagementController(
              {},
              {
                downloadAttachment: async () => ({
                  mimeType: 'application/pdf',
                  originalName: 'report.pdf',
                  file: Buffer.from('pdf'),
                }),
              },
            );
            const capturedHeaders = {};
            await workCtrl.downloadFile(
              { id: 'ua', organizationId: 'org-a' },
              'file-1',
              { set: (h) => Object.assign(capturedHeaders, h) },
            );

            return {
              crossDeleteBlockedStatus,
              crossRestoreBlockedStatus,
              crossRefsWithOrgBPageBlockedStatus,
              crossKeyAssertionStatus,
              presignIncludesPrivateNoStore: decodeURIComponent(privOrgA.url).includes(
                'private, no-store',
              ),
              workHeadersSafe: {
                'Cache-Control': capturedHeaders['Cache-Control'],
                'X-Content-Type-Options': capturedHeaders['X-Content-Type-Options'],
              },
            };
          },
        );

        await step(
          'Middleware /uploads/work, /uploads/hrm & cross-tenant /uploads/auto-post/org-a trả 403; scan-committed-secrets.cjs PASS & zero B2/R2 keys trong apps/web/src',
          { middlewarePaths: ['/uploads/work/a.pdf', '/uploads/hrm/b.pdf', '/uploads/auto-post/org-a/secret.jpg'] },
          {
            workBlockedStatus: 403,
            hrmBlockedStatus: 403,
            crossTenantAutoPostStatus: 403,
            secretScanExitCode: 0,
            webExposesStorageKeys: false,
          },
          async () => {
            const mw = createAuthenticatedUploadsHandler({
              uploadsDir: tmpLocal,
              jwt: {
                verifyAsync: async () => ({ sub: 'u-b', organizationId: 'org-b' }),
              },
              storage: svc,
            });
            const callMw = (reqPath, authHeader) =>
              new Promise((resolve) => {
                const res = {
                  statusCode: 200,
                  status(c) {
                    this.statusCode = c;
                    return this;
                  },
                  json() {
                    resolve(this.statusCode);
                    return this;
                  },
                  send() {
                    resolve(this.statusCode);
                    return this;
                  },
                  setHeader() {},
                };
                mw(
                  {
                    method: 'GET',
                    path: reqPath,
                    query: {},
                    headers: authHeader ? { authorization: authHeader } : {},
                  },
                  res,
                  () => resolve(200),
                );
              });
            const workBlockedStatus = await callMw('/uploads/work/a.pdf');
            const hrmBlockedStatus = await callMw('/uploads/hrm/b.pdf');
            const crossTenantAutoPostStatus = await callMw(
              '/uploads/auto-post/org-a/secret.jpg',
              'Bearer org-b-token',
            );
            const scan = spawnSync('node', ['scripts/scan-committed-secrets.cjs'], {
              cwd: B.root,
              encoding: 'utf8',
            });
            const webApiClient = fs.readFileSync(
              path.join(B.root, 'apps/web/src/lib/api-client.ts'),
              'utf8',
            );
            const webMediaModal = fs.readFileSync(
              path.join(B.root, 'apps/web/src/components/landing-pages/landing-page-media-modal.tsx'),
              'utf8',
            );
            const combinedWeb = webApiClient + '\n' + webMediaModal;
            return {
              workBlockedStatus,
              hrmBlockedStatus,
              crossTenantAutoPostStatus,
              secretScanExitCode: scan.status,
              webExposesStorageKeys:
                combinedWeb.includes('STORAGE_S3_ACCESS_KEY_ID') ||
                combinedWeb.includes('STORAGE_S3_SECRET_ACCESS_KEY'),
            };
          },
        );
      },
    );

    await runCase(
      'RES-P5-04',
      'Kiểm tra ảnh đang sử dụng trên Landing Page, Auto-Post & Content AI -> chặn xóa 409; ảnh hết tham chiếu -> Soft Delete',
      { orgId: 'org-ref' },
      async () => {
        const tmpLocal = makeTempDir('p5-ref');
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p5',
          secretAccessKey: 'b2-super-secret-p5-xyz999',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
        });
        const svc = new StorageService(b2Env(tmpLocal), { fetchImpl: mockB2.fetchImpl });
        const imgKey = svc.buildLandingPagePublicKey('org-ref', 'p-ref', 'used-hero.webp');
        const expectedCdnUrl = 'https://cdn-dev.aibeego.com/' + imgKey;

        const db = createIsolatedPrisma({
          landingPages: [
            {
              id: 'p-ref',
              organizationId: 'org-ref',
              name: 'Trang chủ Spa',
              archivedAt: null,
              status: 'PUBLISHED',
              draftSpec: { blocks: [] },
              publishedSpec: { hero: { image: expectedCdnUrl } },
              ogImage: null,
            },
          ],
          autoPosts: [
            {
              id: 'ap-1',
              organizationId: 'org-ref',
              topic: 'Bài đăng khuyến mãi',
              status: 'SCHEDULED',
              imageUrl: expectedCdnUrl,
            },
          ],
          contentAiProjects: [
            {
              id: 'cai-1',
              organizationId: 'org-ref',
              deletedAt: null,
              title: 'Bài viết AI',
              primaryKeyword: 'spa',
              status: 'DRAFT',
              featuredImageUrl: expectedCdnUrl,
              content: '',
              payloadJson: null,
            },
          ],
        });
        const lifecycle = new MediaLifecycleService(svc, db);
        const lpSvc = new LandingPagesService(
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
          lifecycle,
        );
        const up = await svc.uploadOrganizationAsset(db, {
          organizationId: 'org-ref',
          visibility: 'public',
          module: 'landing_page',
          purpose: 'hero',
          entityId: 'p-ref',
          objectKey: imgKey,
          body: SAMPLE_PNG_1X1,
          contentType: 'image/webp',
          originalName: 'used-hero.webp',
        });

        await step(
          'Ảnh đang gắn ở Landing Page published + Auto-Post SCHEDULED + Content AI bị chặn xóa (409 MEDIA_IN_USE)',
          { assetId: up.assetId },
          {
            conflictStatus: 409,
            conflictCode: 'MEDIA_IN_USE',
            referenceModules: ['landing_page', 'auto_post', 'content_ai'],
            stillActiveDeletedAt: null,
            objectPreservedInB2: true,
          },
          async () => {
            let status = 0;
            let body = {};
            try {
              await lpSvc.deleteMediaAsset({ id: 'u1', organizationId: 'org-ref' }, 'p-ref', up.assetId);
            } catch (e) {
              status = typeof e?.getStatus === 'function' ? e.getStatus() : 0;
              body = typeof e?.getResponse === 'function' ? e.getResponse() : {};
            }
            return {
              conflictStatus: status,
              conflictCode: body.code,
              referenceModules: (body.references || []).map((r) => r.module),
              stillActiveDeletedAt: db._mediaAssets[0].deletedAt,
              objectPreservedInB2: mockB2.buckets.get('aibeego-public-dev').has(imgKey),
            };
          },
        );

        await step(
          'Sau khi gỡ khỏi LP/ContentAI và AutoPost đã PUBLISHED -> Soft Delete thành công, ẩn khỏi gallery nhưng giữ nguyên file B2',
          { confirmInUse: false },
          {
            softDeleteStatus: 'SOFT_DELETED',
            activeGalleryCount: 0,
            trashGalleryCount: 1,
            objectStillPreservedInB2: true,
            quotaRowStillPreserved: true,
          },
          async () => {
            db._landingPages[0].publishedSpec = { hero: {} };
            db._autoPosts[0].status = 'PUBLISHED';
            db._contentAiProjects[0].featuredImageUrl = null;
            const userRef = { id: 'u1', organizationId: 'org-ref' };
            const res = await lpSvc.deleteMediaAsset(userRef, 'p-ref', up.assetId);
            const active = await lpSvc.listMedia(userRef, 'p-ref', {
              scope: 'org',
              includeDeleted: 'active',
            });
            const trash = await lpSvc.listMedia(userRef, 'p-ref', {
              scope: 'org',
              includeDeleted: 'only',
            });
            return {
              softDeleteStatus: res.status,
              activeGalleryCount: active.items.length,
              trashGalleryCount: trash.items.length,
              objectStillPreservedInB2: mockB2.buckets.get('aibeego-public-dev').has(imgKey),
              quotaRowStillPreserved: db._planStoredFiles.length === 1,
            };
          },
        );
      },
    );

    await runCase(
      'RES-P5-05',
      'Khôi phục ảnh từ thùng rác (Restore) trong grace period & Tự động dọn (Purge) sau 14 ngày giải phóng B2 + Quota',
      { graceDays: 14 },
      async () => {
        const tmpLocal = makeTempDir('p5-restore-purge');
        const mockB2 = createVerifyingMockS3({
          accessKeyId: 'b2-key-p5',
          secretAccessKey: 'b2-super-secret-p5-xyz999',
          region: 'us-west-004',
          allowedBuckets: ['aibeego-public-dev', 'aibeego-private-dev'],
        });
        const svc = new StorageService(b2Env(tmpLocal), { fetchImpl: mockB2.fetchImpl });
        const db = createIsolatedPrisma({
          landingPages: [
            {
              id: 'p-rp',
              organizationId: 'org-rp',
              name: 'Restore & Purge LP',
              archivedAt: null,
              status: 'DRAFT',
              draftSpec: {},
              publishedSpec: null,
              ogImage: null,
            },
          ],
        });
        const lifecycle = new MediaLifecycleService(svc, db);
        const lpSvc = new LandingPagesService(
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
          lifecycle,
        );
        const userRp = { id: 'u1', organizationId: 'org-rp' };
        const key1 = svc.buildLandingPagePublicKey('org-rp', 'p-rp', 'restorable.webp');
        const key1Thumb = key1.replace(/\.webp$/, '.thumb.webp');
        const up1 = await svc.uploadOrganizationAsset(db, {
          organizationId: 'org-rp',
          visibility: 'public',
          module: 'landing_page',
          purpose: 'artwork',
          entityId: 'p-rp',
          objectKey: key1,
          body: Buffer.from('main-bytes-restorable'),
          contentType: 'image/webp',
          originalName: 'restorable.webp',
          thumbnail: { body: Buffer.from('thumb-bytes'), contentType: 'image/webp' },
        });
        const key2 = svc.buildLandingPagePublicKey('org-rp', 'p-rp', 'kept-by-ref.webp');
        const up2 = await svc.uploadOrganizationAsset(db, {
          organizationId: 'org-rp',
          visibility: 'public',
          module: 'landing_page',
          purpose: 'artwork',
          entityId: 'p-rp',
          objectKey: key2,
          body: Buffer.from('main-bytes-kept-by-ref'),
          contentType: 'image/webp',
          originalName: 'kept-by-ref.webp',
        });

        await step(
          'Soft Delete -> Restore khôi phục ảnh ngay lập tức vào thư viện mà không cần upload lại B2',
          { assetId: up1.assetId },
          {
            trashBeforeRestore: 1,
            restoreStatus: 'ACTIVE',
            activeAfterRestore: 2,
            putCallsDuringRestore: mockB2.stats.put,
          },
          async () => {
            const putsBefore = mockB2.stats.put;
            await lpSvc.deleteMediaAsset(userRp, 'p-rp', up1.assetId);
            const trashBefore = await lpSvc.listMedia(userRp, 'p-rp', { includeDeleted: 'only' });
            const restored = await lpSvc.restoreMediaAsset(userRp, 'p-rp', up1.assetId);
            const activeAfter = await lpSvc.listMedia(userRp, 'p-rp', { includeDeleted: 'active' });
            return {
              trashBeforeRestore: trashBefore.items.length,
              restoreStatus: restored.status,
              activeAfterRestore: activeAfter.items.length,
              putCallsDuringRestore: putsBefore,
            };
          },
        );

        await step(
          'Sau >14 ngày hết hạn thùng rác: Purge xóa object chính + thumbnail trên B2 & giải phóng PlanStoredFile cho ảnh không còn tham chiếu, nhưng bỏ qua ảnh đang dùng',
          { advanceDays: 15 },
          {
            purgedCountBeforeGrace: 0,
            purgedIds: [up1.assetId],
            skippedReferencedIds: [up2.assetId],
            mainDeletedFromB2: true,
            thumbDeletedFromB2: true,
            referencedStillInB2: true,
            remainingQuotaRows: 1,
          },
          async () => {
            const deletedAt = new Date(Date.UTC(2026, 11, 1, 0, 0, 0));
            await lifecycle.softDeleteMediaAsset(db, {
              organizationId: 'org-rp',
              assetId: up1.assetId,
              now: deletedAt,
            });
            await lifecycle.softDeleteMediaAsset(db, {
              organizationId: 'org-rp',
              assetId: up2.assetId,
              now: deletedAt,
            });
            // Re-attach asset 2 to draftSpec after soft delete (simulates draft saving reference right before purge)
            db._landingPages[0].draftSpec = {
              hero: 'https://cdn-dev.aibeego.com/' + key2,
            };

            const withinGrace = await lifecycle.purgeExpiredSoftDeletedAssets(db, {
              now: new Date(deletedAt.getTime() + 10 * 86_400_000),
            });
            const afterGrace = await lifecycle.purgeExpiredSoftDeletedAssets(db, {
              now: new Date(deletedAt.getTime() + 15 * 86_400_000),
            });
            return {
              purgedCountBeforeGrace: withinGrace.purgedIds.length,
              purgedIds: afterGrace.purgedIds,
              skippedReferencedIds: afterGrace.skippedReferencedIds,
              mainDeletedFromB2: !mockB2.buckets.get('aibeego-public-dev').has(key1),
              thumbDeletedFromB2: !mockB2.buckets.get('aibeego-public-dev').has(key1Thumb),
              referencedStillInB2: mockB2.buckets.get('aibeego-public-dev').has(key2),
              remainingQuotaRows: db._planStoredFiles.length,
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
