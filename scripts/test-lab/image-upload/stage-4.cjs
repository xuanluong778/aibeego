const fs = require('node:fs'),
  path = require('node:path');
const sharp = require('../../../apps/api/node_modules/sharp');
const {
  ImageProcessingService,
  imageProcessingConfig,
} = require('../../../apps/api/src/common/uploads/image-processing.service.ts');
const {
  resolveLocalAutoPostUploadFile,
} = require('../../../apps/api/src/auto-post/auto-post-media.util.ts');
const { fixture } = require('./integration-fixture.cjs');
const processor = () => new ImageProcessingService(imageProcessingConfig({}));
const input = (buffer, originalname, mimetype) => ({ buffer, originalname, mimetype });
module.exports = [
  {
    title: 'Artwork chữ/ô QR giữ từng pixel và độ phân giải',
    input: { size: 2048, policy: 'artwork-lossless-no-resize' },
    expected: { width: 2048, height: 2048, samePixels: true },
    run: async () => {
      const width = 2048,
        raw = Buffer.alloc(width * width * 3);
      for (let y = 0; y < width; y++)
        for (let x = 0; x < width; x++) {
          const v = ((x >> 3) ^ (y >> 3)) & 1 ? 255 : 0;
          raw.fill(v, (y * width + x) * 3, (y * width + x) * 3 + 3);
        }
      const b = await sharp(raw, { raw: { width, height: width, channels: 3 } })
        .png()
        .toBuffer();
      const r = await processor().process(input(b, 'qr.png', 'image/png'), 'artwork');
      const decoded = await sharp(r.buffer).removeAlpha().raw().toBuffer();
      return { width: r.width, height: r.height, samePixels: decoded.equals(raw) };
    },
  },
  {
    title: 'Bản chứng từ được giữ nguyên byte theo purpose preserve',
    input: { purpose: 'preserve', orientation: 6 },
    expected: { sameBytes: true, optimized: false },
    run: async () => {
      const b = await sharp({
        create: { width: 64, height: 32, channels: 3, background: '#eeeeee' },
      })
        .jpeg()
        .withMetadata({ orientation: 6 })
        .toBuffer();
      const r = await processor().process(input(b, 'scan.jpg', 'image/jpeg'), 'preserve');
      return { sameBytes: r.buffer.equals(b), optimized: r.optimized };
    },
  },
  {
    title: 'GIF hai frame không bị biến thành ảnh tĩnh',
    input: { frames: 2, delay: [100, 200] },
    expected: { animated: true, sameBytes: true, pages: 2 },
    run: async () => {
      const raw = Buffer.concat([Buffer.alloc(16 * 16 * 3, 0), Buffer.alloc(16 * 16 * 3, 255)]);
      const b = await sharp(raw, { raw: { width: 16, height: 32, channels: 3, pageHeight: 16 } })
        .gif({ loop: 0, delay: [100, 200] })
        .toBuffer();
      const r = await processor().process(input(b, 'animation.gif', 'image/gif'), 'content');
      const m = await sharp(r.buffer, { animated: true }).metadata();
      return { animated: r.animated, sameBytes: r.buffer.equals(b), pages: m.pages };
    },
  },
  {
    title: 'Social chuyển WebP tĩnh thành PNG tương thích, giữ alpha',
    input: { format: 'webp', alpha: true },
    expected: { mime: 'image/png', ext: '.png', alpha: true },
    run: async () => {
      const b = await sharp({
        create: { width: 64, height: 32, channels: 4, background: '#11997780' },
      })
        .webp({ lossless: true })
        .toBuffer();
      const r = await processor().process(input(b, 'social.webp', 'image/webp'), 'social');
      const m = await sharp(r.buffer).metadata();
      return { mime: r.mime, ext: r.ext, alpha: m.hasAlpha };
    },
  },
  {
    title: 'Resolver thật đọc đúng file Auto Post qua URL có query',
    input: { org: 'org-fixture', url: 'https://fixture.invalid/uploads/auto-post/...?exp=...' },
    expected: { found: true, mime: 'image/jpeg', type: 'image', sameBytes: true },
    run: async ({ directory }) => {
      const f = fixture(directory);
      const b = await sharp({
        create: { width: 64, height: 32, channels: 3, background: '#119977' },
      })
        .jpeg()
        .toBuffer();
      const r = await f.auto.uploadMedia(f.user, {
        buffer: b,
        size: b.length,
        originalname: 'social.jpg',
        mimetype: 'image/jpeg',
      });
      const local = resolveLocalAutoPostUploadFile(r.url, directory);
      return {
        found: Boolean(local),
        mime: local?.mimeType,
        type: local?.mediaType,
        sameBytes: local ? fs.readFileSync(local.absPath).length === r.size : false,
      };
    },
  },
  {
    title: 'Không tái mã hóa đầu vào OCR, HRM, work attachment',
    input: {
      modules: [
        'work-management/work-collab',
        'hrm/hrm-leave',
        'content-marketing/content-ads-studio/studio',
        'content-marketing/content-marketing',
      ],
    },
    expected: { reencoded: [] },
    run: ({ root }) => {
      const modules = [
        'work-management/work-collab',
        'hrm/hrm-leave',
        'content-marketing/content-ads-studio/studio',
        'content-marketing/content-marketing',
      ];
      return {
        reencoded: modules.filter((f) =>
          /prepareImageUpload|imageProcessor\(/.test(
            fs.readFileSync(path.join(root, 'apps/api/src', f + '.service.ts'), 'utf8'),
          ),
        ),
      };
    },
  },
];
