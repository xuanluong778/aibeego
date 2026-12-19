import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { STUDIO_LIMITS, type StudioAsset } from './studio.types';
import { analyzeStudioImage, type StudioVisionAi } from './studio.image';

export async function mediaCommand(
  binary: string,
  args: string[],
  timeoutMs = 30000,
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, {
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '',
      stderr = '',
      done = false;
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish(new Error('Quá thời gian xử lý media'));
    }, timeoutMs);
    function finish(error?: Error) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve({ stdout, stderr });
    }
    child.stdout.on('data', (b) => {
      stdout += b;
      if (stdout.length > 2000000) {
        child.kill('SIGKILL');
        finish(new Error('Kết quả media vượt giới hạn'));
      }
    });
    child.stderr.on('data', (b) => {
      stderr = (stderr + b).slice(-1000000);
    });
    child.on('error', () =>
      finish(new Error('Chưa cài ffmpeg/ffprobe hoặc không chạy được bộ giải mã.')),
    );
    child.on('close', (code) =>
      finish(code === 0 ? undefined : new Error('Không giải mã được tệp media.')),
    );
  });
}
const ffmpeg = () => process.env.FFMPEG_PATH?.trim() || 'ffmpeg';
const ffprobe = () => process.env.FFPROBE_PATH?.trim() || 'ffprobe';
export async function probeStudioVideo(file: string) {
  const r = await mediaCommand(ffprobe(), [
    '-v',
    'error',
    '-protocol_whitelist',
    'file,pipe',
    '-show_format',
    '-show_streams',
    '-of',
    'json',
    file,
  ]);
  const parsed = JSON.parse(r.stdout),
    duration = Number(parsed.format?.duration);
  if (
    !parsed.streams?.some((s: any) => s.codec_type === 'video') ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    duration > STUDIO_LIMITS.videoSeconds
  )
    throw new Error('Video phải có hình và dài tối đa 180 giây.');
  const video = parsed.streams.find((s: any) => s.codec_type === 'video');
  const [a = 0, b = 1] = String(video.avg_frame_rate || '0/1')
    .split('/')
    .map(Number);
  const fps = a / b;
  return {
    duration,
    hasAudio: parsed.streams.some((s: any) => s.codec_type === 'audio'),
    frameDuration: Number.isFinite(fps) && fps > 0 ? 1 / fps : 0.1,
  };
}
export function planStudioFrames(duration: number, scenes: number[] = []): number[] {
  const end = Math.max(0, duration - 0.05),
    points = new Set<number>([0, end]);
  for (const s of scenes)
    if (Number.isFinite(s) && s >= 0 && s <= end) points.add(Math.round(s * 1000) / 1000);
  const step = Math.max(1, duration / Math.max(1, STUDIO_LIMITS.frames - scenes.length - 2));
  for (let t = step; t < end; t += step) points.add(Math.round(t * 1000) / 1000);
  const all = [...points].sort((a, b) => a - b);
  if (all.length <= STUDIO_LIMITS.frames) return all;
  return Array.from(
    { length: STUDIO_LIMITS.frames },
    (_, i) => all[Math.round((i * (all.length - 1)) / (STUDIO_LIMITS.frames - 1))]!,
  );
}
export async function analyzeStudioVideo(
  asset: StudioAsset,
  file: string,
  work: string,
  options: {
    ai?: StudioVisionAi;
    transcribe?: (buffer: Buffer, start: number, end: number) => Promise<string>;
    progress?: (value: number) => Promise<void>;
  } = {},
): Promise<StudioAsset> {
  const result: StudioAsset = {
    ...asset,
    state: 'processing',
    progress: 5,
    visualCoverage: 'unavailable',
    audioCoverage: 'unavailable',
    warnings: [],
    findings: [],
    ocrText: '',
    transcript: '',
    sampledAt: [],
  };
  try {
    const meta = await probeStudioVideo(file);
    result.durationSec = meta.duration;
    let scenes: number[] = [];
    try {
      const change = await mediaCommand(ffmpeg(), [
        '-hide_banner',
        '-nostdin',
        '-protocol_whitelist',
        'file,pipe',
        '-i',
        file,
        '-an',
        '-vf',
        "select='gt(scene,0.32)',showinfo",
        '-frames:v',
        String(STUDIO_LIMITS.frames),
        '-f',
        'null',
        '-',
      ]);
      scenes = [...change.stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
    } catch {
      result.warnings.push('Không lấy được mốc đổi cảnh; dùng khung định kỳ.');
    }
    // Seeking after the last presentation timestamp produces no image on low-FPS video.
    const lastFrame = Math.max(0, meta.duration - meta.frameDuration);
    const times = [
      ...new Set(planStudioFrames(meta.duration, scenes).map((t) => Math.min(t, lastFrame))),
    ];
    let visualComplete = true;
    for (const [index, t] of times.entries()) {
      const frame = join(work, `frame-${index}.jpg`);
      try {
        await mediaCommand(ffmpeg(), [
          '-hide_banner',
          '-loglevel',
          'error',
          '-nostdin',
          '-protocol_whitelist',
          'file,pipe',
          '-ss',
          String(t),
          '-i',
          file,
          '-frames:v',
          '1',
          '-vf',
          'scale=960:-2',
          '-q:v',
          '3',
          '-y',
          frame,
        ]);
        const inspected = await analyzeStudioImage(
          { ...asset, kind: 'image', mime: 'image/jpeg' },
          await fs.readFile(frame),
          options.ai,
        );
        visualComplete &&= inspected.visualCoverage === 'complete';
        if (inspected.visualCoverage === 'complete' || inspected.findings.length)
          result.sampledAt!.push(t);
        if (inspected.ocrText) result.ocrText += `[${t.toFixed(2)}s] ${inspected.ocrText}\n`;
        result.findings.push(
          ...inspected.findings.map((f) => ({
            ...f,
            id: `${f.id}:${t}`,
            evidence: { ...f.evidence, startSec: t, endSec: Math.min(meta.duration, t + 1) },
          })),
        );
        result.warnings.push(...inspected.warnings);
      } catch {
        visualComplete = false;
        result.warnings.push(`Chưa kiểm tra được khung ${t.toFixed(2)} giây.`);
      } finally {
        await fs.unlink(frame).catch(() => {});
      }
      result.progress = 10 + Math.round((65 * (index + 1)) / times.length);
      await options.progress?.(result.progress);
    }
    result.visualCoverage = visualComplete ? 'complete' : 'partial';
    result.samplingNote = `Đã xử lý ${result.sampledAt!.length}/${times.length} khung theo mẫu định kỳ và đổi cảnh; không kiểm tra mọi khung hình.`;
    if (!meta.hasAudio) result.audioCoverage = 'not_provided';
    else if (!options.transcribe) {
      result.audioCoverage = 'unavailable';
      result.warnings.push(
        'Video có âm thanh chưa được phiên âm; bật phiên âm hoặc kiểm tra bổ sung.',
      );
    } else {
      let audioComplete = true;
      for (let start = 0; start < meta.duration; start += 30) {
        const end = Math.min(meta.duration, start + 30),
          audio = join(work, `audio-${start}.mp3`);
        try {
          await mediaCommand(ffmpeg(), [
            '-hide_banner',
            '-loglevel',
            'error',
            '-nostdin',
            '-protocol_whitelist',
            'file,pipe',
            '-ss',
            String(start),
            '-i',
            file,
            '-t',
            String(end - start),
            '-vn',
            '-ac',
            '1',
            '-ar',
            '16000',
            '-b:a',
            '48k',
            '-y',
            audio,
          ]);
          const text = (await options.transcribe(await fs.readFile(audio), start, end)).trim();
          // Empty STT output is not proof that a non-silent track contains no speech.
          if (!text) {
            audioComplete = false;
            result.warnings.push(`Chưa đọc được âm thanh ${start}-${end} giây.`);
          } else result.transcript += `[${start.toFixed(2)}-${end.toFixed(2)}s] ${text}\n`;
        } catch {
          audioComplete = false;
          result.warnings.push(`Chưa phiên âm được đoạn ${start}-${end} giây.`);
        } finally {
          await fs.unlink(audio).catch(() => {});
        }
      }
      result.audioCoverage = audioComplete ? 'complete' : 'partial';
    }
    result.state =
      result.visualCoverage === 'complete' &&
      ['complete', 'not_provided'].includes(result.audioCoverage)
        ? 'complete'
        : 'partial';
  } catch (e) {
    result.state = 'failed';
    result.warnings.push(e instanceof Error ? e.message : 'Không xử lý được video.');
  }
  result.warnings = [...new Set(result.warnings)].slice(0, 40);
  result.progress = 100;
  await options.progress?.(100);
  return result;
}
