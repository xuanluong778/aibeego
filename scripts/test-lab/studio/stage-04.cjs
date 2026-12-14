const { join } = require('node:path'),
  fs = require('node:fs');
const {
  mediaCommand,
  analyzeStudioVideo,
  planStudioFrames,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.video.ts');
const { asset, vision } = require('./fixtures.cjs');
const clean = () => vision({ ocrText: '', observations: [], uncertain: false });
async function fixture(dir, audio = false) {
  const file = join(dir, 'fixture.mp4');
  const args = [
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=green:s=64x64:r=5:d=2',
  ];
  if (audio) args.push('-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', '-shortest');
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-y', file);
  await mediaCommand('ffmpeg', args);
  return file;
}
module.exports = [
  {
    title: 'Lịch lấy mẫu giữ khung đầu/cuối và mốc đổi cảnh',
    input: { duration: 10, scenes: [1.2, 4.4] },
    expected: { start: 0, end: 9.95, scenes: true, bounded: true },
    run: (_, p) => {
      const v = planStudioFrames(p.duration, p.scenes);
      return {
        start: v[0],
        end: v.at(-1),
        scenes: p.scenes.every((t) => v.includes(t)),
        bounded: v.length <= 24,
      };
    },
  },
  {
    title: 'Giải mã video thật không âm thanh, hình vẫn được kiểm tra',
    input: { duration: 2, audio: false },
    expected: { state: 'complete', audio: 'not_provided', sampled: true, filesClean: true },
    run: async ({ directory }) => {
      const file = await fixture(directory),
        r = await analyzeStudioVideo(asset('video'), file, directory, { ai: clean() });
      return {
        state: r.state,
        audio: r.audioCoverage,
        sampled: r.sampledAt.length > 0,
        filesClean: fs.readdirSync(directory).every((n) => n === 'fixture.mp4'),
      };
    },
  },
  {
    title: 'Cảnh giữa video có bằng chứng đúng mốc thời gian',
    input: { riskyFrame: 1 },
    expected: { found: true, temporal: true },
    run: async ({ directory }, p) => {
      const file = await fixture(directory);
      let i = 0;
      const ai = {
        isConfigured: () => true,
        chatCompletionVision: async () =>
          JSON.stringify({
            ocrText: '',
            uncertain: false,
            observations:
              i++ === p.riskyFrame
                ? [
                    {
                      policyId: 'violence',
                      severity: 'high',
                      title: 'Fixture cảnh giữa',
                      description: 'Cảnh fixture',
                      box: { x: 0, y: 0, w: 1, h: 1 },
                    },
                  ]
                : [],
          }),
      };
      const r = await analyzeStudioVideo(asset('video'), file, directory, { ai });
      return {
        found: r.findings.length === 1,
        temporal: r.findings[0]?.evidence.startSec > 0 && r.findings[0]?.evidence.endSec <= 2,
      };
    },
  },
  {
    title: 'Video có audio chưa phiên âm phải giữ partial',
    input: { audio: true, consent: false },
    expected: { state: 'partial', audio: 'unavailable' },
    run: async ({ directory }) => {
      const r = await analyzeStudioVideo(
        asset('video'),
        await fixture(directory, true),
        directory,
        { ai: clean() },
      );
      return { state: r.state, audio: r.audioCoverage };
    },
  },
  {
    title: 'Trích âm thanh thật và ghép transcript theo khoảng thời gian',
    input: { audio: true, stt: 'Lời nói fixture' },
    expected: { state: 'complete', audio: 'complete', transcript: true, bytes: true },
    run: async ({ directory }, p) => {
      let bytes = 0;
      const r = await analyzeStudioVideo(
        asset('video'),
        await fixture(directory, true),
        directory,
        {
          ai: clean(),
          transcribe: async (b) => {
            bytes = b.length;
            return p.stt;
          },
        },
      );
      return {
        state: r.state,
        audio: r.audioCoverage,
        transcript: r.transcript.includes('[0.00-2.00s] ' + p.stt),
        bytes: bytes > 100,
      };
    },
  },
  {
    title: 'Tệp video hỏng không được báo đã phân tích',
    input: { bytes: 'invalid' },
    expected: 'failed',
    run: async ({ directory }, p) => {
      const file = join(directory, 'invalid.mp4');
      fs.writeFileSync(file, p.bytes);
      return (await analyzeStudioVideo(asset('video'), file, directory, { ai: clean() })).state;
    },
  },
  {
    title: 'Provider hình ảnh lỗi giữ video chưa kiểm tra đủ',
    input: { provider: 'unavailable' },
    expected: { state: 'partial', coverage: 'partial' },
    run: async ({ directory }) => {
      const r = await analyzeStudioVideo(asset('video'), await fixture(directory), directory);
      return { state: r.state, coverage: r.visualCoverage };
    },
  },
];
