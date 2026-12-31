/**
 * Runs inside Linux build/API container (`--network none`, zero DB access) using real Sharp + libvips
 * to benchmark ImageProcessingService across hero, content, avatar, artwork (alpha/lossless),
 * social (JPEG), animated GIF, small icons, fake/corrupt inputs, and pixel/frame guardrails.
 */
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');

const apiRequire = Module.createRequire('/app/apps/api/package.json');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...args) {
  if (request === '@marketingspa/shared') {
    return origResolve.call(this, '/app/packages/shared/dist/index.js', parent, ...args);
  }
  try {
    return origResolve.call(this, request, parent, ...args);
  } catch (err) {
    if (!request.startsWith('.') && !request.startsWith('/')) {
      return apiRequire.resolve(request);
    }
    throw err;
  }
};
require.extensions['.ts'] = (mod, filename) => {
  const code = fs.readFileSync(filename, 'utf8');
  mod._compile(
    ts.transpileModule(code, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
        esModuleInterop: true,
      },
    }).outputText,
    filename,
  );
};

const sharp = require('sharp');
const {
  ImageProcessingService,
  imageProcessingConfig,
} = require(process.env.IMAGE_PROC_PATH || '/workspace/apps/api/src/common/uploads/image-processing.service.ts');

async function buildValidGif(frameCount = 3, width = 64, height = 64) {
  const raw = Buffer.alloc(width * height * frameCount * 4);
  for (let f = 0; f < frameCount; f++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = ((f * height + y) * width + x) * 4;
        raw[idx] = (f * 37 + x * 4) & 0xff;
        raw[idx + 1] = (f * 53 + y * 4) & 0xff;
        raw[idx + 2] = (f * 19 + x + y) & 0xff;
        raw[idx + 3] = 255;
      }
    }
  }
  return sharp(raw, {
    raw: { width, height: height * frameCount, channels: 4, pageHeight: height },
  })
    .gif({ delay: Array.from({ length: frameCount }, () => 80) })
    .toBuffer();
}

async function synthesizeNoisyPng(width, height, channels = 3, compressionLevel = 6) {
  const raw = Buffer.alloc(width * height * channels);
  let seed = 0x1234567;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * channels;
      if ((x & 15) === 0) seed = (seed * 1664525 + 1013904223) >>> 0;
      raw[idx] = ((x >> 2) + (y >> 2) + ((seed >>> 24) & 31)) & 0xff;
      raw[idx + 1] = ((y >> 1) + ((seed >>> 16) & 31)) & 0xff;
      raw[idx + 2] = (((x * 3 + y * 5) >> 3) + ((seed >>> 8) & 31)) & 0xff;
      if (channels === 4) {
        raw[idx + 3] = x % 32 < 4 || y % 32 < 4 ? 200 : 255;
      }
    }
  }
  return sharp(raw, { raw: { width, height, channels } })
    .png({ compressionLevel })
    .toBuffer();
}

async function synthesizeNoisyJpeg(width, height, quality = 98) {
  const raw = Buffer.alloc(width * height * 3);
  let seed = 0x7654321;
  for (let i = 0; i < raw.length; i += 3) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    raw[i] = (seed >>> 24) & 0xff;
    raw[i + 1] = (seed >>> 16) & 0xff;
    raw[i + 2] = (seed >>> 8) & 0xff;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality })
    .toBuffer();
}

(async () => {
  const cfg = imageProcessingConfig();
  const svc = new ImageProcessingService(cfg);

  const heroPng = await synthesizeNoisyPng(2200, 1300, 3, 4);
  const avatarPng = await synthesizeNoisyPng(1024, 1024, 3, 4);
  const contentJpg = await synthesizeNoisyJpeg(2000, 1200, 98);
  const artworkAlphaPng = await synthesizeNoisyPng(900, 700, 4, 4);
  const socialJpg = await synthesizeNoisyJpeg(1600, 1000, 98);
  const smallIconPng = await sharp({
    create: { width: 64, height: 64, channels: 3, background: { r: 30, g: 110, b: 220 } },
  })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const animatedGif = await buildValidGif(3, 64, 64);
  const tooManyFramesGif = await buildValidGif(62, 16, 16);

  const t0 = Date.now();
  const heroRes = await svc.process(
    { buffer: heroPng, originalname: 'hero.png', mimetype: 'image/png' },
    'hero',
    { withThumbnail: true },
  );
  const heroMs = Date.now() - t0;

  const avatarRes = await svc.process(
    { buffer: avatarPng, originalname: 'avatar.png', mimetype: 'image/png' },
    'avatar',
    { withThumbnail: true },
  );
  const contentRes = await svc.process(
    { buffer: contentJpg, originalname: 'section.jpg', mimetype: 'image/jpeg' },
    'content',
    { withThumbnail: true },
  );
  const artworkRes = await svc.process(
    { buffer: artworkAlphaPng, originalname: 'qr-badge.png', mimetype: 'image/png' },
    'artwork',
    { withThumbnail: true },
  );
  const socialRes = await svc.process(
    { buffer: socialJpg, originalname: 'fb-post.jpg', mimetype: 'image/jpeg' },
    'social',
    { withThumbnail: false },
  );
  const gifRes = await svc.process(
    { buffer: animatedGif, originalname: 'promo.gif', mimetype: 'image/gif' },
    'hero',
    { withThumbnail: true },
  );
  const smallRes = await svc.process(
    { buffer: smallIconPng, originalname: 'icon.png', mimetype: 'image/png' },
    'artwork',
    { withThumbnail: true },
  );

  // Rejections: fake executable (.exe renamed to .png), corrupt jpg, >60 frames GIF, oversized >24MP PNG header
  const fakeExe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00This program cannot be run in DOS mode');
  let rejectedFakeExe = false;
  try {
    await svc.process({ buffer: fakeExe, originalname: 'evil.png', mimetype: 'image/png' }, 'hero');
  } catch {
    rejectedFakeExe = true;
  }

  const corruptJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00, 0x99, 0x88, 0x77]);
  let rejectedCorruptJpg = false;
  try {
    await svc.process({ buffer: corruptJpg, originalname: 'bad.jpg', mimetype: 'image/jpeg' }, 'content');
  } catch {
    rejectedCorruptJpg = true;
  }

  let rejectedTooManyFrames = false;
  try {
    await svc.process(
      { buffer: tooManyFramesGif, originalname: 'heavy.gif', mimetype: 'image/gif' },
      'content',
    );
  } catch {
    rejectedTooManyFrames = true;
  }

  // Synthesize a PNG whose IHDR claims 6000x5000 = 30,000,000 pixels > 24MP limit
  const hugeHeaderPng = Buffer.from(heroPng);
  hugeHeaderPng.writeUInt32BE(6000, 16);
  hugeHeaderPng.writeUInt32BE(5000, 20);
  let rejectedOverMaxPixels = false;
  try {
    await svc.process(
      { buffer: hugeHeaderPng, originalname: 'bomb.png', mimetype: 'image/png' },
      'hero',
    );
  } catch {
    rejectedOverMaxPixels = true;
  }

  console.log(
    'SHARP_PROBE_JSON=' +
      JSON.stringify({
        sharpConcurrency: sharp.concurrency(),
        config: {
          maxPixels: cfg.maxPixels,
          maxFrames: cfg.maxFrames,
          thumbSize: cfg.thumbSize,
          heroSize: cfg.heroSize,
          contentSize: cfg.contentSize,
          avatarSize: cfg.avatarSize,
        },
        benchmarks: {
          hero: {
            inputBytes: heroRes.originalBytes,
            outputBytes: heroRes.sizeBytes,
            width: heroRes.width,
            height: heroRes.height,
            mime: heroRes.mime,
            thumbBytes: heroRes.thumbnail?.sizeBytes ?? 0,
            thumbWidth: heroRes.thumbnail?.width ?? 0,
            thumbHeight: heroRes.thumbnail?.height ?? 0,
            thumbMime: heroRes.thumbnail?.mime ?? null,
            elapsedMs: heroMs,
          },
          avatar: {
            inputBytes: avatarRes.originalBytes,
            outputBytes: avatarRes.sizeBytes,
            width: avatarRes.width,
            height: avatarRes.height,
            mime: avatarRes.mime,
            thumbBytes: avatarRes.thumbnail?.sizeBytes ?? 0,
            thumbWidth: avatarRes.thumbnail?.width ?? 0,
          },
          content: {
            inputBytes: contentRes.originalBytes,
            outputBytes: contentRes.sizeBytes,
            width: contentRes.width,
            height: contentRes.height,
            mime: contentRes.mime,
            thumbBytes: contentRes.thumbnail?.sizeBytes ?? 0,
            thumbWidth: contentRes.thumbnail?.width ?? 0,
          },
          artworkAlpha: {
            inputBytes: artworkRes.originalBytes,
            outputBytes: artworkRes.sizeBytes,
            width: artworkRes.width,
            height: artworkRes.height,
            mime: artworkRes.mime,
            thumbBytes: artworkRes.thumbnail?.sizeBytes ?? 0,
            thumbWidth: artworkRes.thumbnail?.width ?? 0,
          },
          social: {
            inputBytes: socialRes.originalBytes,
            outputBytes: socialRes.sizeBytes,
            mime: socialRes.mime,
            ext: socialRes.ext,
          },
          animatedGif: {
            animated: gifRes.animated,
            mime: gifRes.mime,
            ext: gifRes.ext,
            inputBytes: gifRes.originalBytes,
            outputBytes: gifRes.sizeBytes,
            thumbGenerated: Boolean(gifRes.thumbnail),
          },
          smallIcon: {
            inputBytes: smallRes.originalBytes,
            outputBytes: smallRes.sizeBytes,
            thumbGenerated: Boolean(smallRes.thumbnail),
          },
        },
        rejections: {
          rejectedFakeExe,
          rejectedCorruptJpg,
          rejectedTooManyFrames,
          rejectedOverMaxPixels,
        },
      }),
  );
})();
