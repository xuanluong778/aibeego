const fs = require('node:fs'),
  path = require('node:path');
const sharp = require('../../../apps/api/node_modules/sharp');
const {
  ImageProcessingService,
  imageProcessingConfig,
} = require('../../../apps/api/src/common/uploads/image-processing.service.ts');
const { fixture } = require('./integration-fixture.cjs');
const httpFixture = require('./http-fixture.cjs'),
  postgresFixture = require('./postgres-fixture.cjs');
const apngFixture = require('./apng-fixture.cjs');
const png = () =>
  sharp({ create: { width: 320, height: 160, channels: 3, background: '#39a478' } })
    .png()
    .toBuffer();
const input = (buffer, name = 'fixture.png', mime = 'image/png') => ({
  buffer,
  originalname: name,
  mimetype: mime,
});
const processor = (env) => new ImageProcessingService(imageProcessingConfig(env || {}));
let httpPromise, pgPromise;
const http = (ctx) => (httpPromise ??= httpFixture(ctx)),
  pg = (ctx) => (pgPromise ??= postgresFixture(ctx));
module.exports = [
  {
    title: 'Đo ảnh tổng hợp: giảm byte, resize đúng và PSNR ≥35 dB',
    input: {
      source: [2400, 1600],
      policy: 'content',
      quality: 82,
      psnrMinimum: 35,
      synthetic: true,
    },
    expected: { smaller: true, width: 1600, height: 1067, qualityGate: true },
    run: async (ctx) => {
      const w = 2400,
        h = 1600,
        raw = Buffer.alloc(w * h * 3);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 3;
          raw[i] = Math.round(40 + (150 * x) / w + 20 * Math.sin(y / 80));
          raw[i + 1] = Math.round(40 + (150 * y) / h + 20 * Math.sin(x / 80));
          raw[i + 2] = Math.round(80 + (80 * (x + y)) / (w + h));
        }
      const source = await sharp(raw, { raw: { width: w, height: h, channels: 3 } })
        .png()
        .toBuffer();
      const start = performance.now(),
        r = await processor().process(input(source), 'content');
      const elapsedMs = performance.now() - start;
      const ref = await sharp(source)
          .resize(1600, 1600, { fit: 'inside' })
          .removeAlpha()
          .raw()
          .toBuffer(),
        actual = await sharp(r.buffer).removeAlpha().raw().toBuffer();
      let mse = 0;
      for (let i = 0; i < ref.length; i++) mse += (ref[i] - actual[i]) ** 2;
      mse /= ref.length;
      const psnr = 10 * Math.log10((255 * 255) / mse);
      ctx.evidence('sample-input.png', source);
      ctx.evidence('sample-output.webp', r.buffer);
      ctx.evidence('quality-metrics.json', {
        synthetic: true,
        inputBytes: source.length,
        outputBytes: r.sizeBytes,
        width: r.width,
        height: r.height,
        elapsedMs,
        psnrDb: psnr,
        humanReview: 'required for real customer photo corpus',
      });
      return {
        smaller: r.sizeBytes < source.length,
        width: r.width,
        height: r.height,
        qualityGate: psnr >= 35,
      };
    },
  },
  {
    title: 'Không giữ EXIF riêng tư trên ảnh tối ưu thông thường',
    input: { exifArtist: 'QA fixture', purpose: 'content' },
    expected: { sourceExif: true, outputExif: false },
    run: async () => {
      const source = await sharp(await png())
        .jpeg()
        .withExif({ IFD0: { Artist: 'QA fixture' } })
        .toBuffer();
      const r = await processor().process(input(source, 'fixture.jpg', 'image/jpeg'), 'content');
      return {
        sourceExif: Boolean((await sharp(source).metadata()).exif),
        outputExif: Boolean((await sharp(r.buffer).metadata()).exif),
      };
    },
  },
  {
    title: 'Tắt nén vẫn validate và giữ nguyên ảnh hợp lệ',
    input: { IMAGE_OPTIMIZATION_ENABLED: 'false' },
    expected: { sameBytes: true, corrupt: 400 },
    run: async () => {
      const s = processor({ IMAGE_OPTIMIZATION_ENABLED: 'false' }),
        b = await png(),
        r = await s.process(input(b), 'content');
      let corrupt = 200;
      try {
        await s.process(input(b.subarray(0, 40)), 'content');
      } catch (e) {
        corrupt = e.getStatus();
      }
      return { sameBytes: r.buffer.equals(b), corrupt };
    },
  },
  {
    title: 'Giữ ảnh đã tối ưu và không làm mất animation APNG',
    input: { source: '1×1 lossless WebP', animated: '8×8 APNG hai frame' },
    expected: { sameBytes: true, notLarger: true, apngAnimated: true, apngUnchanged: true },
    run: async () => {
      const b = await sharp({ create: { width: 1, height: 1, channels: 3, background: '#000000' } })
        .webp({ lossless: true })
        .toBuffer();
      const r = await processor().process(input(b, 'tiny.webp', 'image/webp'), 'content');
      const animation = apngFixture();
      const animated = await processor().process(input(animation), 'content');
      return {
        sameBytes: r.buffer.equals(b),
        notLarger: r.sizeBytes <= b.length,
        apngAnimated: animated.animated,
        apngUnchanged: animated.buffer.equals(animation),
      };
    },
  },
  {
    title: 'HTTP multipart upload 201 và ảnh public tải được 200',
    input: { identity: 'fixture owner', image: '320×160 PNG', page: 'page-fixture' },
    expected: {
      upload: 201,
      download: 200,
      mime: true,
      bytes: true,
      keys: ['mimeType', 'ok', 'originalName', 'sizeBytes', 'url'],
    },
    run: async (ctx) => {
      const f = await http(ctx),
        res = await f.upload(await png()),
        body = await res.json(),
        download = await fetch(f.origin + body.url),
        b = Buffer.from(await download.arrayBuffer());
      const m = await sharp(b).metadata();
      return {
        upload: res.status,
        download: download.status,
        mime:
          download.headers.get('content-type').startsWith(body.mimeType) &&
          body.mimeType === `image/${m.format}`,
        bytes: b.length === body.sizeBytes,
        keys: Object.keys(body).sort(),
      };
    },
  },
  {
    title: 'HTTP file giả PNG bị từ chối và không ghi ledger',
    input: { filename: 'fake.png', bytes: 'not an image' },
    expected: { status: 400, ledgerUnchanged: true },
    run: async (ctx) => {
      const f = await http(ctx),
        before = f.f.ledger.length,
        res = await f.upload(Buffer.from('not an image'));
      return { status: res.status, ledgerUnchanged: f.f.ledger.length === before };
    },
  },
  {
    title: 'HTTP giữ quyền upload và chặn URL work/hrm trực tiếp',
    input: {
      requests: [
        'anonymous upload',
        'other-org upload',
        'GET /uploads/work/...',
        'GET /uploads/hrm/...',
      ],
    },
    expected: [401, 403, 403, 403],
    run: async (ctx) => {
      const f = await http(ctx),
        b = await png();
      return [
        (await f.upload(b, { auth: false })).status,
        (await f.upload(b, { org: 'other-org' })).status,
        (await fetch(f.origin + '/uploads/work/org-fixture/proof.png')).status,
        (await fetch(f.origin + '/uploads/hrm/org-fixture/proof.png')).status,
      ];
    },
  },
  {
    title: 'PostgreSQL thật: hai upload cùng org không vượt quota',
    input: {
      storageBytes: 10,
      uploads: [8, 8],
      billingPolicy: 'fixture',
      isolation: 'Docker internal/tmpfs',
    },
    expected: { success: 1, rejected: 1, rows: 1, bytes: 8, files: 1 },
    run: async (ctx) => (await pg(ctx)).concurrent,
  },
  {
    title: 'PostgreSQL thật: quota hai tổ chức độc lập',
    input: { storageBytesPerOrg: 10, orgA: 8, orgB: 8 },
    expected: { orgA: 1, orgB: 1 },
    run: async (ctx) => (await pg(ctx)).tenants,
  },
  {
    title: 'PostgreSQL COMMIT lỗi và EEXIST: không mất file/quota',
    input: { commit: 'deferred FK violation', existing: 'keep-original' },
    expected: {
      failed: true,
      fileExists: false,
      rows: 0,
      collision: 'EEXIST',
      protectedFile: 'keep-original',
    },
    run: async (ctx) => (await pg(ctx)).commitAndCollision,
  },
  {
    title: 'Octet-stream hợp lệ nhận MIME thực; HEIC không tự được bật',
    input: { pngMime: 'application/octet-stream', unsupported: 'image.heic' },
    expected: { validMime: true, unsupported: 400 },
    run: async () => {
      const b = await png(),
        r = await processor().process(
          input(b, 'fixture.png', 'application/octet-stream'),
          'artwork',
        );
      const m = await sharp(r.buffer).metadata();
      let unsupported = 200;
      try {
        await processor().process(input(b, 'image.heic', 'image/heic'), 'content');
      } catch (e) {
        unsupported = e.getStatus();
      }
      return { validMime: r.mime === `image/${m.format}`, unsupported };
    },
  },
  {
    title: 'Baseline DB fixture sạch và writer tài liệu cũ giữ hành vi',
    input: { legacy: 'raw document write', policy: 'no subscription' },
    expected: { dbBefore: 0, dbAfter: 0, files: 0, legacyBytes: true, legacyLedger: 0 },
    run: async (ctx) => {
      const p = await pg(ctx);
      const f = fixture(ctx.directory, { noPlan: true }),
        dest = path.join(ctx.directory, 'legacy-document.txt');
      await f.storage.writePlanFile(f.db, 'org-fixture', dest, 4, () =>
        fs.promises.writeFile(dest, 'test'),
      );
      return {
        dbBefore: p.baseline.before,
        dbAfter: p.baseline.after,
        files: p.baseline.files,
        legacyBytes: fs.readFileSync(dest, 'utf8') === 'test',
        legacyLedger: f.ledger.length,
      };
    },
  },
];
