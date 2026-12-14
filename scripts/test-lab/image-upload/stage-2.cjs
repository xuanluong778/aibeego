const { createRequire } = require('node:module');
const sharp = createRequire(require('node:path').resolve('apps/api/package.json'))('sharp');
const {
  ImageProcessingService,
  imageProcessingConfig,
} = require('../../../apps/api/src/common/uploads/image-processing.service.ts');
const processor = () => new ImageProcessingService(imageProcessingConfig({}));
const input = (buffer, name = 'fixture.png', mime = 'image/png') => ({
  buffer,
  originalname: name,
  mimetype: mime,
});
async function png(w, h, alpha = false) {
  return sharp({
    create: {
      width: w,
      height: h,
      channels: alpha ? 4 : 3,
      background: alpha ? '#44aa8880' : '#44aa88',
    },
  })
    .png()
    .toBuffer();
}
module.exports = [
  {
    title: 'Content resize giữ tỷ lệ 3200×2400 → 1600×1200',
    input: { width: 3200, height: 2400, purpose: 'content' },
    expected: { width: 1600, height: 1200 },
    run: async () => {
      const r = await processor().process(input(await png(3200, 2400)), 'content');
      return { width: r.width, height: r.height };
    },
  },
  {
    title: 'Không phóng lớn ảnh nhỏ',
    input: { width: 80, height: 40 },
    expected: { width: 80, height: 40 },
    run: async () => {
      const r = await processor().process(input(await png(80, 40)), 'content');
      return { width: r.width, height: r.height };
    },
  },
  {
    title: 'Giữ alpha khi nén ảnh PNG',
    input: { alpha: 128 },
    expected: { hasAlpha: true, alpha: 128 },
    run: async () => {
      const r = await processor().process(input(await png(80, 40, true)), 'artwork');
      const m = await sharp(r.buffer).metadata();
      const p = await sharp(r.buffer).ensureAlpha().raw().toBuffer();
      return { hasAlpha: m.hasAlpha, alpha: p[3] };
    },
  },
  {
    title: 'Chỉnh EXIF orientation và loại EXIF',
    input: { width: 80, height: 40, orientation: 6 },
    expected: { width: 40, height: 80, exif: false },
    run: async () => {
      const b = await sharp(await png(80, 40))
        .jpeg()
        .withMetadata({ orientation: 6 })
        .toBuffer();
      const r = await processor().process(input(b, 'x.jpg', 'image/jpeg'), 'content');
      const m = await sharp(r.buffer).metadata();
      return { width: m.width, height: m.height, exif: Boolean(m.exif) };
    },
  },
  {
    title: 'Avatar và hero giới hạn riêng',
    input: { width: 2400, height: 1200 },
    expected: [512, 1920],
    run: async () => {
      const b = input(await png(2400, 1200));
      const s = processor();
      return [(await s.process(b, 'avatar')).width, (await s.process(b, 'hero')).width];
    },
  },
  {
    title: 'Không tin extension/MIME: text giả PNG bị từ chối',
    input: { filename: 'x.png', bytes: 'not an image' },
    expected: { status: 400 },
    run: async () => {
      try {
        await processor().process(input(Buffer.from('not an image')), 'content');
      } catch (e) {
        return { status: e.getStatus() };
      }
      return { status: 200 };
    },
  },
  {
    title: 'Đầu ra metadata khớp file thật',
    input: { width: 160, height: 80 },
    expected: { size: true, mime: true, ext: true },
    run: async () => {
      const r = await processor().process(input(await png(160, 80)), 'content');
      const m = await sharp(r.buffer).metadata();
      return {
        size: r.sizeBytes === r.buffer.length,
        mime: r.mime === `image/${m.format}`,
        ext: r.ext === `.${m.format}`,
      };
    },
  },
  {
    title: 'Mặc định quality82 và một tác vụ/process',
    input: {},
    expected: { quality: 82, concurrent: 1, enabled: true },
    run: () => {
      const c = imageProcessingConfig({});
      return { quality: c.quality, concurrent: c.maxConcurrent, enabled: c.enabled };
    },
  },
];
