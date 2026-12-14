const sharp = require('../../../apps/api/node_modules/sharp');
const { spawnSync } = require('node:child_process');
const {
  ImageProcessingService,
  imageProcessingConfig,
} = require('../../../apps/api/src/common/uploads/image-processing.service.ts');
const input = (buffer, originalname = 'fixture.png', mimetype = 'image/png') => ({
  buffer,
  originalname,
  mimetype,
});
async function status(fn) {
  try {
    await fn();
    return 200;
  } catch (e) {
    return e.getStatus?.() || e.message;
  }
}
const png = (w = 100, h = 100) =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#3ab773' } })
    .png()
    .toBuffer();
module.exports = [
  {
    title: 'Chặn signature khác extension trước decoder',
    input: { actual: 'jpeg', declared: 'png' },
    expected: 400,
    run: async () => {
      const s = new ImageProcessingService(imageProcessingConfig({}));
      const b = await sharp(await png())
        .jpeg()
        .toBuffer();
      return status(() => s.process(input(b), 'content'));
    },
  },
  {
    title: 'Giới hạn pixel từ chối ảnh nén nhỏ nhưng giải mã lớn',
    input: { pixels: 2000000, maxPixels: 1000000 },
    expected: 400,
    run: async () => {
      const s = new ImageProcessingService(imageProcessingConfig({ IMAGE_MAX_PIXELS: '1000000' }));
      const b = await png(2000, 1000);
      return status(() => s.process(input(b), 'content'));
    },
  },
  {
    title: 'Giới hạn frame áp dụng cả GIF giữ nguyên',
    input: { frames: 3, maxFrames: 2 },
    expected: 400,
    run: async () => {
      const raw = Buffer.concat([
        Buffer.alloc(16 * 16 * 3, 0),
        Buffer.alloc(16 * 16 * 3, 128),
        Buffer.alloc(16 * 16 * 3, 255),
      ]);
      const b = await sharp(raw, { raw: { width: 16, height: 48, channels: 3, pageHeight: 16 } })
        .gif({ delay: [100, 100, 100] })
        .toBuffer();
      const s = new ImageProcessingService(imageProcessingConfig({ IMAGE_MAX_FRAMES: '2' }));
      return status(() => s.process(input(b, 'fixture.gif', 'image/gif'), 'content'));
    },
  },
  {
    title: 'Giới hạn đồng thời và giải phóng slot sau thành công/lỗi',
    input: { maxConcurrent: 1, twoSimultaneous: true },
    expected: { busy: 503, afterSuccess: 200, corrupt: 400, afterFailure: 200 },
    run: async () => {
      const s = new ImageProcessingService(imageProcessingConfig({})),
        b = await png(2000, 1000);
      const first = s.process(input(b), 'content');
      const busy = await status(() => s.process(input(b), 'content'));
      await first;
      const afterSuccess = await status(() => s.process(input(b), 'content'));
      const corrupt = await status(() => s.process(input(b.subarray(0, 40)), 'content'));
      const afterFailure = await status(() => s.process(input(b), 'content'));
      return { busy, afterSuccess, corrupt, afterFailure };
    },
  },
  {
    title: 'Ảnh Docker production nạp Sharp musl và chạy service đã compile',
    input: { image: 'aibeego-api:sharp-candidate', network: 'none', user: '1000:1000' },
    expected: {
      exit: 0,
      sharp: '0.35.6',
      width: 80,
      height: 40,
      imageWriter: true,
      apngPreserved: true,
    },
    run: ({ runId, addCleanup }) => {
      const name = 'aibeego-sharp-native-' + runId;
      addCleanup(() => {
        const p = spawnSync(
          'docker',
          ['ps', '-aq', '--filter', 'label=aibeego.image-test=' + runId],
          { encoding: 'utf8', windowsHide: true, timeout: 30000 },
        );
        if (p.status !== 0) throw Error('Docker cleanup state unknown');
        if (p.stdout.trim()) {
          const x = spawnSync('docker', ['rm', '-f', ...p.stdout.trim().split(/\s+/)], {
            encoding: 'utf8',
            windowsHide: true,
            timeout: 30000,
          });
          if (x.status !== 0) throw Error('Docker cleanup failed');
        }
        const after = spawnSync(
          'docker',
          ['ps', '-aq', '--filter', 'label=aibeego.image-test=' + runId],
          { encoding: 'utf8', windowsHide: true, timeout: 30000 },
        );
        if (after.status !== 0 || after.stdout.trim()) throw Error('Docker baseline not restored');
      });
      const code = `const sharp=require('sharp');const {ImageProcessingService,imageProcessingConfig}=require('./dist/common/uploads/image-processing.service');(async()=>{const b=await sharp({create:{width:80,height:40,channels:3,background:'#33aa77'}}).png().toBuffer();const r=await new ImageProcessingService(imageProcessingConfig({})).process({buffer:b,originalname:'x.png',mimetype:'image/png'},'content');const motionBytes=Buffer.from(${JSON.stringify(require('./apng-fixture.cjs')().toString('base64'))},'base64');const motion=await new ImageProcessingService(imageProcessingConfig({})).process({buffer:motionBytes,originalname:'motion.png',mimetype:'image/png'},'content');console.log('RESULT '+JSON.stringify({apngPreserved:motion.animated&&motion.buffer.equals(motionBytes),sharp:sharp.versions.sharp,width:r.width,height:r.height,imageWriter:typeof require('./dist/common/uploads/plan-storage').writeImagePlanFile==='function'}));})().catch(e=>{console.error(e);process.exitCode=1});`;
      const p = spawnSync(
        'docker',
        [
          'run',
          '--rm',
          '--name',
          name,
          '--label',
          'aibeego.image-test=' + runId,
          '--network',
          'none',
          '--read-only',
          '--user',
          '1000:1000',
          'aibeego-api:sharp-candidate',
          'node',
          '-e',
          code,
        ],
        { encoding: 'utf8', windowsHide: true, timeout: 60000 },
      );
      const line = p.stdout?.split('\n').find((x) => x.startsWith('RESULT '));
      if (!line) throw Error(p.stderr || p.error?.message || p.stdout);
      return { exit: p.status, ...JSON.parse(line.slice(7)) };
    },
  },
  {
    title: 'Cấu hình sai, quá byte và ảnh hỏng đều bị chặn',
    input: { quality: 20, bytes: 10485761, png: 'truncated' },
    expected: { configRejected: true, oversized: 400, truncated: 400 },
    run: async () => {
      let configRejected = false;
      try {
        imageProcessingConfig({ IMAGE_WEBP_QUALITY: '20' });
      } catch {
        configRejected = true;
      }
      const s = new ImageProcessingService(imageProcessingConfig({}));
      return {
        configRejected,
        oversized: await status(() => s.process(input(Buffer.alloc(10485761)), 'content')),
        truncated: await status(async () =>
          s.process(input((await png()).subarray(0, 40)), 'content'),
        ),
      };
    },
  },
];
