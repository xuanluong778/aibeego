#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Idempotent migration tool: Local Landing Page public media (/uploads/public/landing-pages/...)
 * -> Backblaze B2 / Cloudflare R2 + Cloudflare CDN.
 *
 * Modes:
 *   --dry-run (default) : Stats, per-org size breakdown, missing-file scan; zero writes to B2 or DB.
 *   --execute           : Batched concurrent uploads with checkpoint resume, HEAD + GET SHA-256 verification,
 *                         MediaAsset DB registration, and oldUrl <-> newUrl mapping export. Never deletes local files.
 *   --switch-urls       : Verifies CDN HTTP 200 + Content-Length + Content-Type, then rewrites exact mapped
 *                         URLs inside LandingPage (draftSpec, publishedSpec, ogImage) with rollback ledger.
 *   --rollback-urls     : Reverts newUrl -> oldUrl across LandingPage fields using mapping ledger without pg_restore
 *                         and without overwriting edits made to text/styles after cutover.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ALLOWED_PUBLIC_EXT_MIME = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.mp4', 'video/mp4'],
  ['.webm', 'video/webm'],
]);

const SAFE_SEGMENT_RE = /^[A-Za-z0-9._-]{1,128}$/;

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function md5Hex(buf) {
  return crypto.createHash('md5').update(buf).digest('hex');
}

function redactError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/(X-Amz-(?:Signature|Credential|Security-Token)=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/(Credential=)[^\s,;"']+/gi, '$1[REDACTED]')
    .replace(
      /(secretAccessKey|STORAGE_S3_SECRET_ACCESS_KEY|password|token)\s*[:=]\s*[^\s,;]+/gi,
      '$1=[REDACTED]',
    );
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function saveJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, filePath);
}

function loadJsonIfExists(filePath, fallback) {
  if (!filePath || !fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function parseArgs(argv = process.argv.slice(2)) {
  const opts = {
    mode: 'dry-run',
    scope: 'public-landing-pages',
    orgId: null,
    batchSize: 50,
    concurrency: 3,
    maxFiles: null,
    verifyChecksumMode: 'get',
    uploadsDir: null,
    checkpointFile: null,
    mappingFile: null,
    rollbackLogFile: null,
  };
  let explicitModes = 0;
  for (const arg of argv) {
    if (arg === '--dry-run') {
      opts.mode = 'dry-run';
      explicitModes++;
    } else if (arg === '--execute') {
      opts.mode = 'execute';
      explicitModes++;
    } else if (arg === '--switch-urls') {
      opts.mode = 'switch-urls';
      explicitModes++;
    } else if (arg === '--rollback-urls') {
      opts.mode = 'rollback-urls';
      explicitModes++;
    } else if (arg.startsWith('--scope=')) {
      opts.scope = arg.slice('--scope='.length).trim();
    } else if (arg.startsWith('--org=')) {
      opts.orgId = arg.slice('--org='.length).trim() || null;
    } else if (arg.startsWith('--batch-size=')) {
      opts.batchSize = Math.min(500, Math.max(1, Number(arg.slice('--batch-size='.length)) || 50));
    } else if (arg.startsWith('--concurrency=')) {
      opts.concurrency = Math.min(10, Math.max(1, Number(arg.slice('--concurrency='.length)) || 3));
    } else if (arg.startsWith('--max-files=')) {
      const n = Number(arg.slice('--max-files='.length));
      opts.maxFiles = Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
    } else if (arg.startsWith('--verify-checksum=')) {
      opts.verifyChecksumMode = arg.slice('--verify-checksum='.length).trim() || 'get';
    } else if (arg.startsWith('--uploads-dir=')) {
      opts.uploadsDir = path.resolve(arg.slice('--uploads-dir='.length).trim());
    } else if (arg.startsWith('--checkpoint=')) {
      opts.checkpointFile = path.resolve(arg.slice('--checkpoint='.length).trim());
    } else if (arg.startsWith('--mapping=')) {
      opts.mappingFile = path.resolve(arg.slice('--mapping='.length).trim());
    } else if (arg.startsWith('--rollback-log=')) {
      opts.rollbackLogFile = path.resolve(arg.slice('--rollback-log='.length).trim());
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else {
      throw new Error(`Unsupported CLI flag: ${arg}`);
    }
  }
  if (explicitModes > 1) {
    throw new Error(
      'Specify only one mode: --dry-run | --execute | --switch-urls | --rollback-urls',
    );
  }
  if (opts.scope !== 'public-landing-pages') {
    throw new Error(
      `Unsupported --scope="${opts.scope}". Only "public-landing-pages" may migrate to public CDN.`,
    );
  }
  if (opts.orgId && (!SAFE_SEGMENT_RE.test(opts.orgId) || opts.orgId.includes('..'))) {
    throw new Error(`Unsafe --org identifier: ${opts.orgId}`);
  }
  return opts;
}

function loadRuntimeDependencies() {
  const root = path.resolve(__dirname, '..');
  const storageCandidates = [
    path.join(root, 'dist/common/storage/storage.service.js'),
    path.join(root, 'apps/api/dist/common/storage/storage.service.js'),
    path.join(root, 'apps/api/src/common/storage/storage.service.ts'),
  ];
  let StorageService;
  for (const p of storageCandidates) {
    if (fs.existsSync(p)) {
      ({ StorageService } = require(p));
      break;
    }
  }
  if (!StorageService) {
    throw new Error('Cannot resolve StorageService (run build first or load TypeScript hook).');
  }
  const { PrismaClient } = require('@marketingspa/database');
  return { root, StorageService, PrismaClient };
}

/**
 * Enumerates strictly `<uploadsDir>/public/landing-pages/<orgId>/<pageId>/<file>` items,
 * skipping private folders (/work, /hrm, /auto-post), symlinks, traversal segments, and thumbnails.
 */
function scanEligibleLocalFiles(uploadsDir, orgFilter, storage) {
  const lpRoot = path.join(uploadsDir, 'public', 'landing-pages');
  const items = [];
  const invalidOrSkipped = [];
  const byOrganization = {};

  if (!fs.existsSync(lpRoot)) {
    return { lpRoot, items, invalidOrSkipped, byOrganization };
  }

  const orgDirs = fs.readdirSync(lpRoot);
  for (const orgId of orgDirs) {
    if (orgFilter && orgId !== orgFilter) continue;
    if (!SAFE_SEGMENT_RE.test(orgId) || orgId.includes('..')) {
      invalidOrSkipped.push({ reason: 'unsafe_org_dir', path: orgId });
      continue;
    }
    const orgAbs = path.join(lpRoot, orgId);
    let orgStat;
    try {
      orgStat = fs.lstatSync(orgAbs);
    } catch {
      continue;
    }
    if (orgStat.isSymbolicLink() || !orgStat.isDirectory()) {
      invalidOrSkipped.push({ reason: 'non_dir_or_symlink', path: orgAbs });
      continue;
    }

    for (const pageId of fs.readdirSync(orgAbs)) {
      if (!SAFE_SEGMENT_RE.test(pageId) || pageId.includes('..')) {
        invalidOrSkipped.push({ reason: 'unsafe_page_dir', path: `${orgId}/${pageId}` });
        continue;
      }
      const pageAbs = path.join(orgAbs, pageId);
      let pageStat;
      try {
        pageStat = fs.lstatSync(pageAbs);
      } catch {
        continue;
      }
      if (pageStat.isSymbolicLink() || !pageStat.isDirectory()) {
        invalidOrSkipped.push({ reason: 'non_dir_or_symlink', path: pageAbs });
        continue;
      }

      const entries = fs.readdirSync(pageAbs);
      const entrySet = new Set(entries);
      for (const name of entries) {
        if (name.endsWith('.thumb.webp')) continue;
        if (!SAFE_SEGMENT_RE.test(name) || name.includes('..')) {
          invalidOrSkipped.push({ reason: 'unsafe_filename', path: `${orgId}/${pageId}/${name}` });
          continue;
        }
        const fileAbs = path.join(pageAbs, name);
        let st;
        try {
          st = fs.lstatSync(fileAbs);
        } catch (err) {
          invalidOrSkipped.push({ reason: 'stat_failed', path: fileAbs, error: redactError(err) });
          continue;
        }
        if (st.isSymbolicLink() || !st.isFile()) {
          invalidOrSkipped.push({ reason: 'symlink_or_not_file', path: fileAbs });
          continue;
        }
        const ext = path.extname(name).toLowerCase();
        const contentType = ALLOWED_PUBLIC_EXT_MIME.get(ext);
        if (!contentType) {
          invalidOrSkipped.push({ reason: 'unsupported_ext', path: fileAbs });
          continue;
        }
        if (st.size <= 0) {
          invalidOrSkipped.push({ reason: 'empty_file', path: fileAbs });
          continue;
        }

        const oldUrl = `/uploads/public/landing-pages/${orgId}/${pageId}/${name}`;
        const objectKey = storage.buildLandingPagePublicKey(orgId, pageId, name);
        const newUrl = storage.buildPublicUrl(objectKey);

        const baseNoExt = name.slice(0, name.length - ext.length);
        const thumbName = `${baseNoExt}.thumb.webp`;
        let thumb = null;
        if (entrySet.has(thumbName)) {
          const thumbAbs = path.join(pageAbs, thumbName);
          try {
            const tst = fs.lstatSync(thumbAbs);
            if (!tst.isSymbolicLink() && tst.isFile() && tst.size > 0) {
              const thumbKey = storage.buildLandingPagePublicKey(orgId, pageId, thumbName);
              thumb = {
                absPath: thumbAbs,
                sizeBytes: tst.size,
                objectKey: thumbKey,
                publicUrl: storage.buildPublicUrl(thumbKey),
                oldUrl: `/uploads/public/landing-pages/${orgId}/${pageId}/${thumbName}`,
              };
            }
          } catch {
            // optional thumbnail sidecar ignored on stat error
          }
        }

        byOrganization[orgId] ??= { files: 0, totalBytes: 0, thumbBytes: 0 };
        byOrganization[orgId].files += 1;
        byOrganization[orgId].totalBytes += st.size;
        byOrganization[orgId].thumbBytes += thumb ? thumb.sizeBytes : 0;

        items.push({
          organizationId: orgId,
          pageId,
          filename: name,
          absPath: fileAbs,
          sizeBytes: st.size,
          contentType,
          oldUrl,
          objectKey,
          newUrl,
          thumb,
        });
      }
    }
  }

  items.sort((a, b) => a.absPath.localeCompare(b.absPath));
  return { lpRoot, items, invalidOrSkipped, byOrganization };
}

/** Extracts exact `/uploads/public/landing-pages/...` URL references referenced across LP rows without matching private paths. */
function collectLandingPagePublicUploadRefs(val, found = new Set()) {
  if (!val) return found;
  if (typeof val === 'string') {
    const matches = val.match(
      /\/uploads\/public\/landing-pages\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+/g,
    );
    if (matches) {
      for (const m of matches) found.add(m);
    }
    return found;
  }
  if (Array.isArray(val)) {
    for (const item of val) collectLandingPagePublicUploadRefs(item, found);
    return found;
  }
  if (typeof val === 'object') {
    for (const v of Object.values(val)) collectLandingPagePublicUploadRefs(v, found);
  }
  return found;
}

/**
 * Precisely replaces ONLY exact mapped URLs inside JSON values / strings (including HTML src/CSS url(...)),
 * leaving all other strings (such as /uploads/work, /uploads/hrm, styles, sizes, layouts) untouched.
 */
function rewriteMappedUrlsInValue(val, urlMap, stats = { replacements: 0, matchedUrls: [] }) {
  if (typeof val === 'string') {
    if (urlMap.has(val)) {
      const target = urlMap.get(val);
      stats.replacements += 1;
      stats.matchedUrls.push([val, target]);
      return target;
    }
    if (!val.includes('/uploads/public/landing-pages/') && !val.includes('://')) {
      return val;
    }
    let next = val;
    for (const [fromUrl, toUrl] of urlMap.entries()) {
      if (!next.includes(fromUrl)) continue;
      const re = new RegExp(
        `(?<![A-Za-z0-9_./:-])${escapeRegExp(fromUrl)}(?![A-Za-z0-9_./-])`,
        'g',
      );
      const replaced = next.replace(re, () => {
        stats.replacements += 1;
        stats.matchedUrls.push([fromUrl, toUrl]);
        return toUrl;
      });
      next = replaced;
    }
    return next;
  }
  if (Array.isArray(val)) {
    let changed = false;
    const out = val.map((item) => {
      const updated = rewriteMappedUrlsInValue(item, urlMap, stats);
      if (updated !== item) changed = true;
      return updated;
    });
    return changed ? out : val;
  }
  if (val && typeof val === 'object') {
    let changed = false;
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      const updated = rewriteMappedUrlsInValue(v, urlMap, stats);
      if (updated !== v) changed = true;
      out[k] = updated;
    }
    return changed ? out : val;
  }
  return val;
}

async function runPool(items, concurrency, fn) {
  let cursor = 0;
  const workerCount = Math.min(concurrency, items.length || 1);
  const errors = [];
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < items.length) {
        const idx = cursor++;
        try {
          await fn(items[idx], idx);
        } catch (err) {
          errors.push({ item: items[idx], error: err });
        }
      }
    }),
  );
  return errors;
}

async function verifyRemoteChecksum(storage, item, bodyBuf, verifyMode) {
  const head = await storage.headObjectForOrg(item.organizationId, 'public', item.objectKey);
  if (!head.exists) {
    throw new Error(`HEAD verification failed: object missing on B2 (${item.objectKey})`);
  }
  if (Number(head.sizeBytes) !== bodyBuf.length) {
    throw new Error(
      `Byte-size mismatch after upload for ${item.objectKey}: expected ${bodyBuf.length}, got ${head.sizeBytes}`,
    );
  }
  const localMd5 = md5Hex(bodyBuf);
  if (head.etag && !head.etag.includes('-') && head.etag !== localMd5) {
    throw new Error(
      `ETag/MD5 mismatch after upload for ${item.objectKey}: expected ${localMd5}, got ${head.etag}`,
    );
  }
  const localSha = sha256Hex(bodyBuf);
  if (verifyMode === 'get') {
    // Prefer internal S3 adapter GET (never depends on public DNS when verifying object bytes before cutover)
    const obj = await storage.primaryAdapter.getObject('public', item.objectKey);
    const remoteSha = sha256Hex(obj.body);
    if (obj.body.length !== bodyBuf.length || remoteSha !== localSha) {
      throw new Error(
        `SHA-256 verification failed for ${item.objectKey}: expected ${localSha} (${bodyBuf.length}B), got ${remoteSha} (${obj.body.length}B)`,
      );
    }
  } else if (head.metadata?.sha256 && head.metadata.sha256 !== localSha) {
    throw new Error(`Metadata SHA-256 mismatch for ${item.objectKey}`);
  }
  return { sizeBytes: bodyBuf.length, sha256: localSha, md5: localMd5, etag: head.etag };
}

async function ensureDbMediaAssetRow(prisma, storage, item, checksum) {
  if (!prisma?.mediaAsset) return null;
  const driver = storage.config.driver;
  const bucket = storage.config.publicBucket;
  const existing = await prisma.mediaAsset.findFirst({
    where: {
      organizationId: item.organizationId,
      storageDriver: driver,
      objectKey: item.objectKey,
    },
  });
  if (existing) {
    return existing;
  }
  return prisma.mediaAsset.create({
    data: {
      organizationId: item.organizationId,
      storageDriver: driver,
      visibility: 'public',
      bucket,
      objectKey: item.objectKey,
      thumbObjectKey: item.thumb ? item.thumb.objectKey : null,
      publicUrl: item.newUrl,
      thumbPublicUrl: item.thumb ? item.thumb.publicUrl : null,
      module: 'landing_page',
      purpose: 'artwork',
      entityId: item.pageId,
      originalName: item.filename.slice(0, 500),
      mimeType: item.contentType,
      sizeBytes: BigInt(checksum.sizeBytes),
      thumbSizeBytes: BigInt(item.thumb ? item.thumb.sizeBytes : 0),
      sha256: checksum.sha256,
    },
  });
}

async function runDryRun(ctx) {
  const { opts, prisma, storage, uploadsDir } = ctx;
  const scan = scanEligibleLocalFiles(uploadsDir, opts.orgId, storage);
  const existingUrls = new Set(scan.items.map((x) => x.oldUrl));

  let pages = [];
  if (prisma?.landingPage?.findMany) {
    pages = await prisma.landingPage.findMany({
      where: opts.orgId ? { organizationId: opts.orgId } : undefined,
      select: {
        id: true,
        organizationId: true,
        name: true,
        draftSpec: true,
        publishedSpec: true,
        ogImage: true,
      },
    });
  }

  const missingReferencedUrls = [];
  let pagesWithLegacyRefs = 0;
  for (const page of pages) {
    const refs = new Set();
    collectLandingPagePublicUploadRefs(page.draftSpec, refs);
    collectLandingPagePublicUploadRefs(page.publishedSpec, refs);
    collectLandingPagePublicUploadRefs(page.ogImage, refs);
    if (refs.size > 0) pagesWithLegacyRefs += 1;
    for (const refUrl of refs) {
      if (!existingUrls.has(refUrl)) {
        missingReferencedUrls.push({
          organizationId: page.organizationId,
          landingPageId: page.id,
          url: refUrl,
        });
      }
    }
  }

  let alreadyMigratedCount = 0;
  if (prisma?.mediaAsset?.findMany && scan.items.length > 0) {
    const rows = await prisma.mediaAsset.findMany({
      where: {
        ...(opts.orgId ? { organizationId: opts.orgId } : {}),
        module: 'landing_page',
        visibility: 'public',
        deletedAt: null,
        purgedAt: null,
      },
      select: { objectKey: true, storageDriver: true },
    });
    const activeKeys = new Set(
      rows.filter((r) => r.storageDriver !== 'local').map((r) => r.objectKey),
    );
    alreadyMigratedCount = scan.items.filter((i) => activeKeys.has(i.objectKey)).length;
  }

  const totalBytes = scan.items.reduce((sum, i) => sum + i.sizeBytes, 0);
  const totalThumbBytes = scan.items.reduce((sum, i) => sum + (i.thumb ? i.thumb.sizeBytes : 0), 0);

  return {
    ok: true,
    mode: 'dry-run',
    scope: opts.scope,
    orgFilter: opts.orgId,
    uploadsDir,
    targetDriver: storage.config.driver,
    totalEligibleFiles: scan.items.length,
    totalThumbSidecars: scan.items.filter((i) => i.thumb).length,
    totalBytes,
    totalThumbBytes,
    estimatedB2Bytes: totalBytes + totalThumbBytes,
    alreadyMigratedCount,
    pagesScanned: pages.length,
    pagesWithLegacyRefs,
    missingReferencedUrls,
    invalidOrSkipped: scan.invalidOrSkipped,
    byOrganization: scan.byOrganization,
    mutationsPerformed: { b2Writes: 0, dbWrites: 0, localFilesDeleted: 0 },
  };
}

async function runExecute(ctx) {
  const { opts, prisma, storage, uploadsDir, checkpointFile, mappingFile } = ctx;
  if (!storage.isCloudDriver) {
    throw new Error(
      `--execute requires cloud storage driver (STORAGE_DRIVER=b2 or r2), currently "${storage.config.driver}".`,
    );
  }
  const scan = scanEligibleLocalFiles(uploadsDir, opts.orgId, storage);
  const checkpoint = loadJsonIfExists(checkpointFile, {
    version: 1,
    scope: opts.scope,
    driver: storage.config.driver,
    envPrefix: storage.config.envPrefix,
    updatedAt: null,
    items: {},
  });
  const mappingDoc = loadJsonIfExists(mappingFile, {
    version: 1,
    scope: opts.scope,
    envPrefix: storage.config.envPrefix,
    updatedAt: null,
    entries: {},
  });

  const targetList = opts.maxFiles ? scan.items.slice(0, opts.maxFiles) : scan.items;
  let resumedSkipped = 0;
  let uploadedCount = 0;
  let reusedRemoteCount = 0;
  let uploadedBytes = 0;
  const failedItems = [];

  const pending = [];
  for (const item of targetList) {
    const bodyBuf = fs.readFileSync(item.absPath);
    const localSha = sha256Hex(bodyBuf);
    const prev = checkpoint.items[item.oldUrl];
    if (
      prev &&
      prev.status === 'VERIFIED' &&
      prev.sha256 === localSha &&
      prev.sizeBytes === item.sizeBytes &&
      prev.objectKey === item.objectKey &&
      prev.newUrl === item.newUrl
    ) {
      resumedSkipped += 1;
      mappingDoc.entries[item.oldUrl] = {
        oldUrl: item.oldUrl,
        newUrl: item.newUrl,
        objectKey: item.objectKey,
        organizationId: item.organizationId,
        pageId: item.pageId,
        sizeBytes: item.sizeBytes,
        sha256: localSha,
        contentType: item.contentType,
        ...(item.thumb
          ? {
              thumbOldUrl: item.thumb.oldUrl,
              thumbNewUrl: item.thumb.publicUrl,
              thumbObjectKey: item.thumb.objectKey,
            }
          : {}),
      };
      continue;
    }
    pending.push({ item, bodyBuf, localSha });
  }

  for (let start = 0; start < pending.length; start += opts.batchSize) {
    const batch = pending.slice(start, start + opts.batchSize);
    const errors = await runPool(batch, opts.concurrency, async ({ item, bodyBuf, localSha }) => {
      const headBefore = await storage.headObjectForOrg(
        item.organizationId,
        'public',
        item.objectKey,
      );
      let needsUpload = true;
      if (
        headBefore.exists &&
        Number(headBefore.sizeBytes) === bodyBuf.length &&
        (!headBefore.etag || headBefore.etag.includes('-') || headBefore.etag === md5Hex(bodyBuf))
      ) {
        try {
          await verifyRemoteChecksum(storage, item, bodyBuf, opts.verifyChecksumMode);
          needsUpload = false;
          reusedRemoteCount += 1;
        } catch {
          needsUpload = true;
        }
      }

      if (needsUpload) {
        await storage.primaryAdapter.putObject({
          visibility: 'public',
          objectKey: item.objectKey,
          body: bodyBuf,
          contentType: item.contentType,
          cacheControl: 'public, max-age=31536000, immutable',
          contentDisposition: 'inline',
          sha256: localSha,
          metadata: {
            'organization-id': item.organizationId,
            module: 'landing_page',
            purpose: 'migrated',
            'entity-id': item.pageId,
            sha256: localSha,
          },
        });
        uploadedCount += 1;
        uploadedBytes += bodyBuf.length;
      }

      if (item.thumb) {
        const thumbBuf = fs.readFileSync(item.thumb.absPath);
        const thumbHead = await storage.headObjectForOrg(
          item.organizationId,
          'public',
          item.thumb.objectKey,
        );
        if (!thumbHead.exists || Number(thumbHead.sizeBytes) !== thumbBuf.length) {
          await storage.primaryAdapter.putObject({
            visibility: 'public',
            objectKey: item.thumb.objectKey,
            body: thumbBuf,
            contentType: 'image/webp',
            cacheControl: 'public, max-age=31536000, immutable',
            contentDisposition: 'inline',
            sha256: sha256Hex(thumbBuf),
            metadata: {
              'organization-id': item.organizationId,
              module: 'landing_page',
              variant: 'thumbnail',
            },
          });
        }
      }

      const verified = await verifyRemoteChecksum(storage, item, bodyBuf, opts.verifyChecksumMode);
      await ensureDbMediaAssetRow(prisma, storage, item, verified);

      checkpoint.items[item.oldUrl] = {
        status: 'VERIFIED',
        organizationId: item.organizationId,
        pageId: item.pageId,
        objectKey: item.objectKey,
        newUrl: item.newUrl,
        sizeBytes: verified.sizeBytes,
        sha256: verified.sha256,
        verifiedAt: new Date().toISOString(),
      };
      mappingDoc.entries[item.oldUrl] = {
        oldUrl: item.oldUrl,
        newUrl: item.newUrl,
        objectKey: item.objectKey,
        organizationId: item.organizationId,
        pageId: item.pageId,
        sizeBytes: verified.sizeBytes,
        sha256: verified.sha256,
        contentType: item.contentType,
        ...(item.thumb
          ? {
              thumbOldUrl: item.thumb.oldUrl,
              thumbNewUrl: item.thumb.publicUrl,
              thumbObjectKey: item.thumb.objectKey,
            }
          : {}),
      };
    });

    for (const errEntry of errors) {
      failedItems.push({
        oldUrl: errEntry.item.item.oldUrl,
        error: redactError(errEntry.error),
      });
    }
    checkpoint.updatedAt = new Date().toISOString();
    mappingDoc.updatedAt = checkpoint.updatedAt;
    saveJsonAtomic(checkpointFile, checkpoint);
    saveJsonAtomic(mappingFile, mappingDoc);
  }

  return {
    ok: failedItems.length === 0,
    mode: 'execute',
    scope: opts.scope,
    orgFilter: opts.orgId,
    eligibleTotal: scan.items.length,
    processedTargetCount: targetList.length,
    resumedSkipped,
    uploadedCount,
    reusedRemoteCount,
    uploadedBytes,
    verifiedMappingCount: Object.keys(mappingDoc.entries).length,
    failedItems,
    checkpointFile,
    mappingFile,
    localFilesDeleted: 0,
  };
}

async function verifyCdnUrlsHealthy(entries, concurrency, fetchImpl) {
  const verifiedUrlMap = new Map();
  const failedCdnChecks = [];
  await runPool(entries, concurrency, async (entry) => {
    const res = await fetchImpl(entry.newUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(15000),
    });
    if (res.status !== 200) {
      throw new Error(`CDN HTTP ${res.status} for ${entry.newUrl}`);
    }
    const ct = String(res.headers.get('content-type') || '').toLowerCase();
    const expectedMainType = entry.contentType.split('/')[0];
    if (ct && !ct.includes(expectedMainType)) {
      throw new Error(
        `CDN Content-Type mismatch for ${entry.newUrl}: expected ${entry.contentType}, got ${ct}`,
      );
    }
    const hdrLen = res.headers.get('content-length');
    const bodyBuf = Buffer.from(await res.arrayBuffer());
    const actualLen = hdrLen !== null && hdrLen !== '' ? Number(hdrLen) : bodyBuf.length;
    if (
      actualLen !== entry.sizeBytes ||
      (bodyBuf.length > 0 && bodyBuf.length !== entry.sizeBytes)
    ) {
      throw new Error(
        `CDN Content-Length mismatch for ${entry.newUrl}: expected ${entry.sizeBytes}, got hdr=${actualLen} body=${bodyBuf.length}`,
      );
    }
    verifiedUrlMap.set(entry.oldUrl, entry.newUrl);
    if (entry.thumbOldUrl && entry.thumbNewUrl) {
      verifiedUrlMap.set(entry.thumbOldUrl, entry.thumbNewUrl);
    }
  }).then((errs) => {
    for (const e of errs) {
      failedCdnChecks.push({
        url: e.item.newUrl,
        oldUrl: e.item.oldUrl,
        error: redactError(e.error),
      });
    }
  });
  return { verifiedUrlMap, failedCdnChecks };
}

async function runSwitchUrls(ctx) {
  const { opts, prisma, mappingFile, rollbackLogFile, fetchImpl } = ctx;
  const mappingDoc = loadJsonIfExists(mappingFile, null);
  if (!mappingDoc || !mappingDoc.entries) {
    throw new Error(`Missing mapping file for --switch-urls: ${mappingFile}`);
  }
  const allEntries = Object.values(mappingDoc.entries).filter(
    (e) => !opts.orgId || e.organizationId === opts.orgId,
  );
  const { verifiedUrlMap, failedCdnChecks } = await verifyCdnUrlsHealthy(
    allEntries,
    opts.concurrency,
    fetchImpl,
  );

  if (verifiedUrlMap.size === 0 && failedCdnChecks.length > 0) {
    return {
      ok: false,
      mode: 'switch-urls',
      verifiedCdnUrls: 0,
      failedCdnChecks,
      pagesUpdated: 0,
      totalReplacements: 0,
      rollbackLogFile,
    };
  }

  const pages = await prisma.landingPage.findMany({
    where: opts.orgId ? { organizationId: opts.orgId } : undefined,
    select: {
      id: true,
      organizationId: true,
      name: true,
      draftSpec: true,
      publishedSpec: true,
      ogImage: true,
    },
  });

  const rollbackLedger = loadJsonIfExists(rollbackLogFile, {
    version: 1,
    scope: opts.scope,
    history: [],
    activeMappings: {},
  });
  for (const [oldUrl, newUrl] of verifiedUrlMap.entries()) {
    rollbackLedger.activeMappings[newUrl] = oldUrl;
  }

  let pagesUpdated = 0;
  let totalReplacements = 0;
  const batchRecords = [];

  for (const page of pages) {
    const stats = { replacements: 0, matchedUrls: [] };
    const nextDraft = page.draftSpec
      ? rewriteMappedUrlsInValue(page.draftSpec, verifiedUrlMap, stats)
      : page.draftSpec;
    const nextPublished = page.publishedSpec
      ? rewriteMappedUrlsInValue(page.publishedSpec, verifiedUrlMap, stats)
      : page.publishedSpec;
    const nextOg = page.ogImage
      ? rewriteMappedUrlsInValue(page.ogImage, verifiedUrlMap, stats)
      : page.ogImage;

    if (stats.replacements === 0) continue;

    await prisma.$transaction(async (tx) => {
      await tx.landingPage.update({
        where: { id: page.id },
        data: {
          ...(nextDraft !== page.draftSpec ? { draftSpec: nextDraft } : {}),
          ...(nextPublished !== page.publishedSpec ? { publishedSpec: nextPublished } : {}),
          ...(nextOg !== page.ogImage ? { ogImage: nextOg } : {}),
        },
      });
    });

    pagesUpdated += 1;
    totalReplacements += stats.replacements;
    batchRecords.push({
      landingPageId: page.id,
      organizationId: page.organizationId,
      replacements: stats.replacements,
      switchedPairs: stats.matchedUrls,
      at: new Date().toISOString(),
    });
  }

  if (batchRecords.length > 0) {
    rollbackLedger.history.push({
      switchedAt: new Date().toISOString(),
      orgFilter: opts.orgId,
      pagesUpdated,
      totalReplacements,
      records: batchRecords,
    });
    saveJsonAtomic(rollbackLogFile, rollbackLedger);
  }

  return {
    ok: failedCdnChecks.length === 0,
    mode: 'switch-urls',
    verifiedCdnUrls: verifiedUrlMap.size,
    failedCdnChecks,
    pagesScanned: pages.length,
    pagesUpdated,
    totalReplacements,
    rollbackLogFile,
    localFilesDeleted: 0,
  };
}

async function runRollbackUrls(ctx) {
  const { opts, prisma, mappingFile, rollbackLogFile } = ctx;
  const mappingDoc = loadJsonIfExists(mappingFile, null);
  const rollbackLedger = loadJsonIfExists(rollbackLogFile, null);
  const reverseMap = new Map();

  if (mappingDoc?.entries) {
    for (const entry of Object.values(mappingDoc.entries)) {
      if (opts.orgId && entry.organizationId !== opts.orgId) continue;
      if (entry.newUrl && entry.oldUrl) reverseMap.set(entry.newUrl, entry.oldUrl);
      if (entry.thumbNewUrl && entry.thumbOldUrl)
        reverseMap.set(entry.thumbNewUrl, entry.thumbOldUrl);
    }
  }
  if (rollbackLedger?.activeMappings) {
    for (const [newUrl, oldUrl] of Object.entries(rollbackLedger.activeMappings)) {
      if (opts.orgId && !oldUrl.includes(`/landing-pages/${opts.orgId}/`)) continue;
      reverseMap.set(newUrl, oldUrl);
    }
  }
  if (reverseMap.size === 0) {
    throw new Error('No forward/rollback URL mapping entries available for --rollback-urls.');
  }

  const pages = await prisma.landingPage.findMany({
    where: opts.orgId ? { organizationId: opts.orgId } : undefined,
    select: {
      id: true,
      organizationId: true,
      draftSpec: true,
      publishedSpec: true,
      ogImage: true,
    },
  });

  let pagesReverted = 0;
  let totalRevertedUrls = 0;

  for (const page of pages) {
    const stats = { replacements: 0, matchedUrls: [] };
    const nextDraft = page.draftSpec
      ? rewriteMappedUrlsInValue(page.draftSpec, reverseMap, stats)
      : page.draftSpec;
    const nextPublished = page.publishedSpec
      ? rewriteMappedUrlsInValue(page.publishedSpec, reverseMap, stats)
      : page.publishedSpec;
    const nextOg = page.ogImage
      ? rewriteMappedUrlsInValue(page.ogImage, reverseMap, stats)
      : page.ogImage;

    if (stats.replacements === 0) continue;

    await prisma.$transaction(async (tx) => {
      await tx.landingPage.update({
        where: { id: page.id },
        data: {
          ...(nextDraft !== page.draftSpec ? { draftSpec: nextDraft } : {}),
          ...(nextPublished !== page.publishedSpec ? { publishedSpec: nextPublished } : {}),
          ...(nextOg !== page.ogImage ? { ogImage: nextOg } : {}),
        },
      });
    });

    pagesReverted += 1;
    totalRevertedUrls += stats.replacements;
  }

  return {
    ok: true,
    mode: 'rollback-urls',
    reverseMapSize: reverseMap.size,
    pagesScanned: pages.length,
    pagesReverted,
    totalRevertedUrls,
    usedPgRestore: false,
    localFilesDeleted: 0,
  };
}

async function runMigration(rawOptsOrArgv, hooks = {}) {
  const opts = Array.isArray(rawOptsOrArgv)
    ? parseArgs(rawOptsOrArgv)
    : { ...parseArgs([]), ...rawOptsOrArgv };
  const deps = hooks.storage && hooks.prisma ? null : loadRuntimeDependencies();
  const root = deps?.root || path.resolve(__dirname, '..');
  const storage = hooks.storage || new deps.StorageService();
  const ownPrisma = !hooks.prisma;
  const prisma = hooks.prisma || new deps.PrismaClient();
  const fetchImpl = hooks.fetchImpl || globalThis.fetch;

  const envTag = storage.config.envPrefix || 'dev';
  const uploadsDir =
    opts.uploadsDir || storage.config.localUploadsDir || path.join(root, 'uploads');
  const checkpointFile =
    opts.checkpointFile || path.join(root, 'tmp', `b2-migration-checkpoint-${envTag}.json`);
  const mappingFile =
    opts.mappingFile || path.join(root, 'tmp', `b2-migration-url-map-${envTag}.json`);
  const rollbackLogFile =
    opts.rollbackLogFile || path.join(root, 'tmp', `b2-migration-rollback-${envTag}.json`);

  const ctx = {
    opts,
    prisma,
    storage,
    uploadsDir,
    checkpointFile,
    mappingFile,
    rollbackLogFile,
    fetchImpl,
  };

  try {
    if (opts.mode === 'dry-run') return await runDryRun(ctx);
    if (opts.mode === 'execute') return await runExecute(ctx);
    if (opts.mode === 'switch-urls') return await runSwitchUrls(ctx);
    if (opts.mode === 'rollback-urls') return await runRollbackUrls(ctx);
    throw new Error(`Unsupported mode: ${opts.mode}`);
  } finally {
    if (ownPrisma && typeof prisma?.$disconnect === 'function') {
      await prisma.$disconnect();
    }
  }
}

if (require.main === module) {
  (async () => {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      console.log(
        'Usage: node scripts/migrate-media-to-b2.cjs [--dry-run|--execute|--switch-urls|--rollback-urls] --scope=public-landing-pages [--org=<id>] [--batch-size=50] [--concurrency=3] [--verify-checksum=get|head]',
      );
      process.exit(0);
    }
    const result = await runMigration(opts);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exit(1);
  })().catch((err) => {
    console.error('[MIGRATE_MEDIA_ERROR]', redactError(err));
    process.exit(1);
  });
}

module.exports = {
  parseArgs,
  scanEligibleLocalFiles,
  collectLandingPagePublicUploadRefs,
  rewriteMappedUrlsInValue,
  verifyRemoteChecksum,
  runMigration,
  sha256Hex,
  md5Hex,
};
