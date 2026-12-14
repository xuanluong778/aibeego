const fs = require('node:fs'),
  path = require('node:path');
const sharp = require('../../../apps/api/node_modules/sharp');
const { fixture } = require('./integration-fixture.cjs');
const png = () =>
  sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#149a74' } })
    .png()
    .toBuffer();
const upload = (b) => ({
  buffer: b,
  originalname: 'sample.png',
  mimetype: 'image/png',
  size: b.length,
});
module.exports = [
  {
    title: 'Landing lưu đúng bytes/MIME/size/quota và response contract',
    input: { org: 'org-fixture', page: 'page-fixture', purpose: 'artwork' },
    expected: {
      keys: ['mimeType', 'ok', 'originalName', 'sizeBytes', 'url'],
      actualSize: true,
      ledgerSize: true,
      format: true,
      tenantPath: true,
    },
    run: async ({ directory }) => {
      const f = fixture(directory);
      const r = await f.landing.uploadPublicImage(f.user, 'page-fixture', upload(await png()));
      const b = fs.readFileSync(path.join(directory, r.url));
      const m = await sharp(b).metadata();
      return {
        keys: Object.keys(r).sort(),
        actualSize: r.sizeBytes === b.length,
        ledgerSize: f.ledger[0].sizeBytes === BigInt(b.length),
        format: r.mimeType === `image/${m.format}` && r.url.endsWith('.' + m.format),
        tenantPath: r.url.includes('/org-fixture/page-fixture/'),
      };
    },
  },
  {
    title: 'Quyền page bị từ chối trước khi tạo file',
    input: { org: 'other-org' },
    expected: { status: 403, writes: 0 },
    run: async ({ directory }) => {
      const dir = path.join(directory, 'denied');
      fs.mkdirSync(dir);
      const f = fixture(dir);
      let status = 200;
      try {
        await f.landing.uploadPublicImage(
          { ...f.user, organizationId: 'other-org' },
          'page',
          upload(await png()),
        );
      } catch (e) {
        status = e.getStatus();
      }
      return { status, writes: fs.readdirSync(dir).length };
    },
  },
  {
    title: 'Background video giữ nguyên byte và response',
    input: { filename: 'background.mp4', bytes: 'fixture-video-no-transcode' },
    expected: { mime: 'video/mp4', sameBytes: true, originalName: 'background.mp4' },
    run: async ({ directory }) => {
      const f = fixture(directory);
      const b = Buffer.from('fixture-video-no-transcode');
      const r = await f.landing.uploadPublicBackground(f.user, 'page-video', {
        buffer: b,
        size: b.length,
        originalname: 'background.mp4',
        mimetype: 'video/mp4',
      });
      return {
        mime: r.mimeType,
        sameBytes: fs.readFileSync(path.join(directory, r.url)).equals(b),
        originalName: r.originalName,
      };
    },
  },
  {
    title: 'Auto Post trả contract cũ và file social JPEG/PNG đọc được',
    input: { filename: 'sample.png', org: 'org-fixture' },
    expected: {
      keys: ['filename', 'mediaType', 'path', 'size', 'url'],
      valid: true,
      size: true,
      ledger: 1,
    },
    run: async ({ directory }) => {
      const f = fixture(directory);
      const r = await f.auto.uploadMedia(f.user, upload(await png()));
      const b = fs.readFileSync(path.join(directory, r.path.replace('/uploads/', '')));
      const m = await sharp(b).metadata();
      return {
        keys: Object.keys(r).sort(),
        valid: ['jpeg', 'png'].includes(m.format) && r.mediaType === 'image',
        size: r.size === b.length,
        ledger: f.ledger.length,
      };
    },
  },
  {
    title: 'Giới hạn upload của gói áp dụng cả byte đầu vào',
    input: { uploadMb: 0.001, source: '2400×1200 PNG' },
    expected: { code: 'PLAN_LIMIT_REACHED', writes: 0 },
    run: async ({ directory }) => {
      const dir = path.join(directory, 'input-limit');
      fs.mkdirSync(dir);
      const f = fixture(dir, { uploadMb: 0.001 });
      let code = 'none';
      try {
        await f.landing.uploadPublicImage(f.user, 'page', upload(await png()));
      } catch (e) {
        code = e.code;
      }
      return { code, writes: fs.readdirSync(dir).length };
    },
  },
  {
    title: 'Lỗi COMMIT phải xóa file đã ghi và rollback ledger',
    input: { commitFail: true },
    expected: { failed: true, fileExists: false, ledger: 0 },
    run: async ({ directory }) => {
      const f = fixture(directory, { commitFail: true }),
        dest = path.join(directory, 'commit-failure.bin');
      let failed = false;
      try {
        await f.storage.writeImagePlanFile(f.db, 'org-fixture', dest, Buffer.from('test'));
      } catch {
        failed = true;
      }
      return { failed, fileExists: fs.existsSync(dest), ledger: f.ledger.length };
    },
  },
];
