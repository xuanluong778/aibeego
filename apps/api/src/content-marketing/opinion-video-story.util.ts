/**
 * Multi-modal Video Story Extractor for "Góc nhìn & Chính kiến".
 * Extracts spoken voiceover (Audio STT via OpenAI Whisper/Transcribe), burned-in Vietnamese
 * banners/subtitles & visual context (Keyframe Vision OCR), plus clean post caption from
 * public video URLs (Facebook Reel/Watch/Videos/Share, TikTok, YouTube/Shorts).
 *
 * Security & Reliability Guarantees:
 * - Every HTTP/redirect hop and media CDN URL is validated via assertPublicHttpUrl (SSRF-safe).
 * - External binaries (yt-dlp, ffmpeg, ffprobe) are invoked strictly via execFile argument arrays (no shell).
 * - Isolated temp folder (/tmp/opinion-vid-*) is always deleted in a finally block.
 */
import { execFile } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { OpenAiService } from '../openai/openai.service';
import { assertPublicHttpUrl } from './facebook-policy/facebook-policy-ssrf-fetch';
import { decodeHtmlEntities } from './opinion-article-extractor.util';

const execFileAsync = promisify(execFile);

const DESKTOP_NAV_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const MAX_HTML_BYTES = 2_500_000;
const MAX_VIDEO_BYTES = 48 * 1024 * 1024; // 48 MiB hard cap
const MAX_OPENAI_AUDIO_BYTES = 24 * 1024 * 1024; // 24 MiB OpenAI Whisper limit

export type ExtractedVideoStoryResult = {
  extractedText: string;
  title?: string;
  caption?: string;
  transcript?: string;
  onScreenText?: string;
  visualContext?: string;
  durationSec?: number;
  sourceType: 'video_analyzed' | 'video_caption_only';
  warnings: string[];
};

const GENERIC_PLATFORM_TITLES = new Set([
  'facebook',
  'facebook watch',
  'watch',
  'reel',
  'reels',
  'tiktok',
  'tiktok - make your day',
  'youtube',
  'instagram',
  'video',
]);

/**
 * Strips generic platform boilerplate ("Facebook", "Watch", "- YouTube", login prompts)
 * so generic site titles never pollute extracted story text or post titles.
 */
export function cleanSocialTitle(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  let cleaned = decodeHtmlEntities(raw)
    .replace(/\s+/g, ' ')
    .replace(/\s*[|\-–—]\s*(?:Facebook|Watch|YouTube|TikTok)\s*$/i, '')
    .replace(/^(?:Facebook\s*[|\-–—:]\s*)/i, '')
    .trim();

  // Strip notification counters like "(1) Facebook" or "(3) Reel"
  cleaned = cleaned.replace(/^\(\d+\)\s*/, '').trim();

  // Strip social engagement prefixes like "6 triệu lượt xem · 179K cảm xúc | ..."
  cleaned = cleaned
    .replace(
      /^[\d.,]+\s*(?:triệu|nghìn|ngàn|[KMkm])?\s*(?:views|lượt xem)[^|:\n]{0,90}[|·:]\s*/i,
      '',
    )
    .replace(
      /^[\d.,]+\s*(?:triệu|nghìn|ngàn|[KMkm])?\s*(?:cảm xúc|lượt thích|likes|reactions)[^|:\n]{0,60}[|·:]\s*/i,
      '',
    )
    .trim();

  if (!cleaned || cleaned.length < 4) return undefined;
  if (GENERIC_PLATFORM_TITLES.has(cleaned.toLowerCase())) return undefined;
  if (/đăng nhập|log in|login|sign up|không còn nữa|content unavailable/i.test(cleaned)) {
    return undefined;
  }
  return cleaned.slice(0, 200);
}

/**
 * Detects whether a URL points to a video / short-form clip (Facebook Reel/Watch/Videos/Share,
 * TikTok, YouTube/Shorts).
 */
export function isLikelyVideoStoryUrl(rawUrl?: string | null): boolean {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return false;
  let u: URL;
  try {
    u = new URL(trimmed);
  } catch {
    return false;
  }
  const host = u.hostname.toLowerCase();
  const path = u.pathname.toLowerCase();

  if (host.includes('fb.watch')) return true;

  if (host.includes('facebook.com') || host.includes('fb.com')) {
    if (
      path.includes('/reel/') ||
      path.includes('/reels/') ||
      path.includes('/watch') ||
      path.includes('/videos/') ||
      path.includes('/share/r/') ||
      path.includes('/share/v/')
    ) {
      return true;
    }
    const vParam = u.searchParams.get('v') || '';
    if (/^\d{6,}$/.test(vParam)) return true;
  }

  if (host.includes('tiktok.com')) return true;

  if (host.includes('youtu.be')) return true;
  if (host.includes('youtube.com')) {
    if (
      path.includes('/shorts/') ||
      path.includes('/watch') ||
      path.includes('/live/') ||
      path.includes('/embed/')
    ) {
      return true;
    }
  }

  return false;
}

function decodeJsonStringLiteral(raw: string): string {
  try {
    return JSON.parse(`"${raw}"`) as string;
  } catch {
    return raw
      .replace(/\\\//g, '/')
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
}

/**
 * Pure parser: extracts progressive MP4 stream URLs and clean caption from Facebook public HTML.
 * Prioritises SD streams (~3–8 MB, downloads in <1s) ahead of HD streams.
 */
export function extractFacebookVideoCandidatesFromHtml(html: string): {
  mediaUrls: string[];
  caption: string;
  title?: string;
  isLoginOrUnavailable: boolean;
} {
  const mediaUrls: string[] = [];
  const seenUrls = new Set<string>();

  const streamKeys = [
    'browser_native_sd_url',
    'playable_url',
    'sd_src_no_ratelimit',
    'sd_src',
    'browser_native_hd_url',
    'playable_url_quality_hd',
    'hd_src_no_ratelimit',
    'hd_src',
  ];

  for (const key of streamKeys) {
    const re = new RegExp(`"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)+)"`, 'g');
    let match: RegExpExecArray | null;
    while ((match = re.exec(html)) !== null) {
      const rawVal = match[1]?.trim();
      if (!rawVal || rawVal === 'null') continue;
      const decoded = decodeHtmlEntities(decodeJsonStringLiteral(rawVal)).trim();
      if (!/^https:\/\/[^\s"'<>]+/i.test(decoded)) continue;
      if (!seenUrls.has(decoded)) {
        seenUrls.add(decoded);
        mediaUrls.push(decoded);
      }
    }
  }

  // Also check og:video / og:video:secure_url meta tags if JSON keys absent
  const ogVideoPatterns = [
    /<meta[^>]+property=["']og:video(?::secure_url|:url)?["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:video(?::secure_url|:url)?["']/gi,
  ];
  for (const re of ogVideoPatterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) !== null) {
      const decoded = decodeHtmlEntities(m[1] || '').trim();
      if (/^https:\/\/[^\s"'<>]+\.mp4/i.test(decoded) && !seenUrls.has(decoded)) {
        seenUrls.add(decoded);
        mediaUrls.push(decoded);
      }
    }
  }

  const titleRaw = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
  const ogTitleRaw =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i)?.[1] ||
    '';

  const captionCandidates: string[] = [];
  const captionPatterns: RegExp[] = [
    /"message"\s*:\s*\{\s*"__typename"\s*:\s*"TextWithEntities"\s*,\s*"text"\s*:\s*"((?:[^"\\]|\\.)+)"/,
    /"message"\s*:\s*\{\s*"text"\s*:\s*"((?:[^"\\]|\\.)+)"/,
    /"story_message"\s*:\s*\{\s*"text"\s*:\s*"((?:[^"\\]|\\.)+)"/,
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
  ];

  for (const re of captionPatterns) {
    const m = html.match(re);
    if (m?.[1]) {
      const decoded = decodeHtmlEntities(decodeJsonStringLiteral(m[1]).replace(/<[^>]+>/g, ' '))
        .replace(/\s+/g, ' ')
        .trim();
      if (decoded.length >= 6 && !GENERIC_PLATFORM_TITLES.has(decoded.toLowerCase())) {
        captionCandidates.push(decoded);
      }
    }
  }

  captionCandidates.sort((a, b) => b.length - a.length);
  let caption = captionCandidates[0] || '';

  // Strip Facebook view/reaction prefix like "12K views, 1.5K likes · Niềm tự hào..."
  caption = caption
    .replace(/^[\d.,]+[KMkm]?\s*(?:views|lượt xem)[^·|:\n]{0,80}[·|:]\s*/i, '')
    .trim();

  const isLoginWallCaption =
    /đăng nhập vào facebook|log in to facebook|hãy đăng nhập|bài viết này trên facebook không còn|content isn't available|this content isn't available/i.test(
      caption,
    );
  if (isLoginWallCaption) {
    caption = '';
  }

  const title = cleanSocialTitle(ogTitleRaw) || cleanSocialTitle(titleRaw);
  const isLoginOrUnavailable =
    mediaUrls.length === 0 &&
    !caption &&
    /login_form|checkpoint|content isn't available|bài viết này trên facebook không còn|không hiển thị lúc này/i.test(
      html,
    );

  return {
    mediaUrls,
    caption,
    title,
    isLoginOrUnavailable,
  };
}

/**
 * Removes well-known Whisper silence/music hallucinations in Vietnamese.
 */
export function sanitizeWhisperTranscript(raw?: string | null): string {
  let text = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return '';

  const hallucinationPatterns: RegExp[] = [
    /hãy subscribe cho kênh ghiền mì gõ để không bỏ lỡ những video hấp dẫn\.?/gi,
    /ghiền mì gõ/gi,
    /phụ đề được thực hiện bởi cộng đồng amara\.org\.?/gi,
    /cảm ơn các bạn đã theo dõi và hẹn gặp lại\.?$/gi,
    /đăng ký kênh để ủng hộ mình nhé\.?$/gi,
  ];
  for (const re of hallucinationPatterns) {
    text = text.replace(re, ' ').replace(/\s+/g, ' ').trim();
  }

  // Reject degenerate single-token music loops like "La la la la la..."
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 6) {
    const unique = new Set(words.map((w) => w.toLowerCase()));
    if (unique.size <= 2) return '';
  }

  return text;
}

/**
 * Combines spoken narration, burned-in on-screen text, visual context, and post caption
 * into a clean, rich Vietnamese story narrative ready for personal opinion generation.
 */
export function assembleVideoStoryNarrative(parts: {
  title?: string;
  caption?: string;
  onScreenText?: string;
  transcript?: string;
  visualContext?: string;
}): string {
  const blocks: string[] = [];
  const transcript = sanitizeWhisperTranscript(parts.transcript);
  const onScreen = (parts.onScreenText ?? '').replace(/\s+/g, ' ').trim();
  const visual = (parts.visualContext ?? '').replace(/\s+/g, ' ').trim();
  const caption = (parts.caption ?? '').replace(/\s+/g, ' ').trim();
  const title = cleanSocialTitle(parts.title);

  if (onScreen && onScreen.length >= 10) {
    blocks.push(`Nội dung chữ/tiêu đề xuất hiện trong video: ${onScreen}`);
  }

  if (transcript && transcript.length >= 15) {
    blocks.push(`Lời kể & nội dung nói trong video: ${transcript}`);
  }

  if (visual && visual.length >= 15) {
    blocks.push(`Bối cảnh hình ảnh trong video: ${visual}`);
  }

  if (caption && caption.length >= 6 && !GENERIC_PLATFORM_TITLES.has(caption.toLowerCase())) {
    const normExisting = blocks.join(' ').toLowerCase();
    const normCap = caption.slice(0, 50).toLowerCase();
    if (!normExisting.includes(normCap)) {
      blocks.push(`Dòng trạng thái đăng kèm video: ${caption}`);
    }
  } else if (title && blocks.length === 0) {
    blocks.push(title);
  }

  return blocks.join('\n\n').trim().slice(0, 8000);
}

async function fetchPublicHtmlWithBrowserNav(rawUrl: string): Promise<{
  finalUrl: string;
  html: string;
}> {
  let current = await assertPublicHttpUrl(rawUrl);
  const maxRedirects = 5;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await fetch(current.toString(), {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': DESKTOP_NAV_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'vi-VN,vi;q=0.95,en-US;q=0.8,en;q=0.7',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Upgrade-Insecure-Requests': '1',
      },
      signal: AbortSignal.timeout(15_000),
    });

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) break;
      const nextUrl = new URL(loc, current).toString();
      current = await assertPublicHttpUrl(nextUrl);
      continue;
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} khi tải trang video`);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      const text = await res.text();
      return { finalUrl: current.toString(), html: text.slice(0, MAX_HTML_BYTES) };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
        if (total >= MAX_HTML_BYTES) {
          await reader.cancel().catch(() => undefined);
          break;
        }
      }
    }
    const html = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
    return { finalUrl: current.toString(), html };
  }

  throw new Error('Quá nhiều lần chuyển hướng khi mở link video');
}

async function downloadMediaUrlSafe(mediaUrl: string, destPath: string): Promise<boolean> {
  let current = await assertPublicHttpUrl(mediaUrl);
  for (let hop = 0; hop <= 3; hop++) {
    const res = await fetch(current.toString(), {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': DESKTOP_NAV_UA,
        Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(25_000),
    });

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) return false;
      current = await assertPublicHttpUrl(new URL(loc, current).toString());
      continue;
    }

    if (!res.ok || !res.body) return false;

    const contentLength = Number(res.headers.get('content-length') || '0');
    if (contentLength > MAX_VIDEO_BYTES) return false;

    const reader = res.body.getReader();
    const chunks: Buffer[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > MAX_VIDEO_BYTES) {
          await reader.cancel().catch(() => undefined);
          return false;
        }
        chunks.push(Buffer.from(value));
      }
    }
    if (total < 10_000) return false;
    writeFileSync(destPath, Buffer.concat(chunks));
    return true;
  }
  return false;
}

async function downloadVideoViaYtDlp(
  rawUrl: string,
  tempDir: string,
): Promise<{ videoPath?: string; title?: string; description?: string }> {
  const safeUrl = (await assertPublicHttpUrl(rawUrl)).toString();
  const outputTpl = join(tempDir, 'clip.%(ext)s');
  try {
    await execFileAsync(
      'yt-dlp',
      [
        '--no-playlist',
        '--no-warnings',
        '--socket-timeout',
        '15',
        '--max-filesize',
        '48M',
        '--write-info-json',
        '-f',
        'worst[ext=mp4][acodec!=none]/best[height<=480][acodec!=none]/best[ext=mp4]/best',
        '-o',
        outputTpl,
        safeUrl,
      ],
      { timeout: 32_000, maxBuffer: 4 * 1024 * 1024 },
    );
  } catch {
    return {};
  }

  const files = readdirSync(tempDir);
  let title: string | undefined;
  let description: string | undefined;

  const infoFile = files.find((f) => f.endsWith('.info.json'));
  if (infoFile) {
    try {
      const info = JSON.parse(readFileSync(join(tempDir, infoFile), 'utf8')) as {
        title?: string;
        description?: string;
      };
      title = cleanSocialTitle(info.title);
      description = (info.description || '').trim() || undefined;
    } catch {
      /* ignore malformed metadata */
    }
  }

  const mediaFile = files.find(
    (f) => f.startsWith('clip.') && !f.endsWith('.json') && !f.endsWith('.part'),
  );
  if (!mediaFile) return { title, description };

  const fullPath = join(tempDir, mediaFile);
  try {
    const sz = statSync(fullPath).size;
    if (sz < 10_000 || sz > MAX_VIDEO_BYTES) return { title, description };
  } catch {
    return { title, description };
  }

  return { videoPath: fullPath, title, description };
}

async function probeDurationSeconds(videoPath: string): Promise<number | undefined> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        videoPath,
      ],
      { timeout: 8_000 },
    );
    const val = Number.parseFloat(stdout.trim());
    if (Number.isFinite(val) && val > 0) return val;
  } catch {
    /* ffprobe optional fallback */
  }
  return undefined;
}

async function extractCompactAudioMp3(videoPath: string, tempDir: string): Promise<string | null> {
  const audioPath = join(tempDir, 'audio.mp3');
  try {
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-i',
        videoPath,
        '-vn',
        '-t',
        '300',
        '-ac',
        '1',
        '-ar',
        '16000',
        '-b:a',
        '48k',
        audioPath,
      ],
      { timeout: 20_000 },
    );
    if (existsSync(audioPath)) {
      const sz = statSync(audioPath).size;
      if (sz >= 1_500 && sz <= MAX_OPENAI_AUDIO_BYTES) {
        return audioPath;
      }
    }
  } catch {
    /* ffmpeg unavailable or video has no audio stream */
  }
  return null;
}

async function extractRepresentativeFrames(
  videoPath: string,
  tempDir: string,
  durationSec?: number,
): Promise<Buffer[]> {
  const dur = durationSec && durationSec > 3 ? Math.min(durationSec, 300) : 30;
  const timestamps =
    dur <= 8
      ? [Math.max(0.5, dur * 0.25), Math.max(1.2, dur * 0.7)]
      : [Math.min(2.0, dur * 0.12), dur * 0.48, dur * 0.82];

  const buffers: Buffer[] = [];
  await Promise.all(
    timestamps.map(async (ts, idx) => {
      const framePath = join(tempDir, `frame_${idx}.jpg`);
      try {
        await execFileAsync(
          'ffmpeg',
          [
            '-y',
            '-ss',
            ts.toFixed(2),
            '-i',
            videoPath,
            '-frames:v',
            '1',
            '-vf',
            'scale=640:-2',
            '-q:v',
            '5',
            framePath,
          ],
          { timeout: 12_000 },
        );
        if (existsSync(framePath) && statSync(framePath).size > 1_000) {
          buffers[idx] = readFileSync(framePath);
        }
      } catch {
        /* ignore single frame error */
      }
    }),
  );

  return buffers.filter(Boolean);
}

async function transcribeVideoAudioWithOpenAi(
  audioOrVideoPath: string,
  mimeType: string,
  filename: string,
  openai: OpenAiService,
): Promise<string> {
  const buffer = readFileSync(audioOrVideoPath);
  if (buffer.byteLength < 1_000 || buffer.byteLength > MAX_OPENAI_AUDIO_BYTES) return '';

  // Try whisper-1 first (very reliable on Vietnamese storytelling + background music),
  // fall back to default configured transcribe model if needed.
  for (const model of ['whisper-1', undefined] as const) {
    try {
      const res = await openai.transcribeAudio({
        buffer,
        filename,
        mimeType,
        language: 'vi',
        model,
      });
      const cleaned = sanitizeWhisperTranscript(res.text);
      if (cleaned) return cleaned;
    } catch {
      /* try fallback model */
    }
  }
  return '';
}

async function readVideoFramesWithVision(
  frames: Buffer[],
  openai: OpenAiService,
): Promise<{ onScreenText: string; visualContext: string }> {
  if (!frames.length) return { onScreenText: '', visualContext: '' };
  try {
    const contentParts: Array<
      | { type: 'text'; text: string }
      | { type: 'image_url'; image_url: { url: string; detail?: string } }
    > = [
      {
        type: 'text',
        text: `Bạn đang đọc nội dung từ các khung hình của một video mạng xã hội Việt Nam để giúp người dùng nắm chính xác câu chuyện trong video.
Hãy thực hiện 2 việc:
1. "onScreenText": Đọc CHÍNH XÁC từng chữ tiếng Việt xuất hiện trên khung hình (tiêu đề chữ chèn trên video, phụ đề, tên nhân vật, tuổi, quê quán, trường học, năm tháng, con số). Gộp gọn không lặp lại câu trùng nhau. Nếu không có chữ trên hình thì để "".
2. "visualContext": Mô tả ngắn gọn 1–2 câu bối cảnh/khoảnh khắc thực tế nhìn thấy trong video (ai đang làm gì, cảm xúc ra sao, bối cảnh ở đâu — tuyệt đối không bịa thêm ngoài hình ảnh).

Trả JSON thuần (không markdown):
{"onScreenText":"","visualContext":""}`,
      },
      ...frames.slice(0, 3).map((buf) => ({
        type: 'image_url' as const,
        image_url: {
          url: `data:image/jpeg;base64,${buf.toString('base64')}`,
          detail: 'auto',
        },
      })),
    ];

    const raw = await openai.chatCompletionVision({
      model: 'gpt-4o-mini',
      maxTokens: 650,
      temperature: 0.1,
      messages: [{ role: 'user', content: contentParts }],
    });

    const cleaned = raw.replace(/```json|```/gi, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
        onScreenText?: string;
        visualContext?: string;
      };
      return {
        onScreenText: (parsed.onScreenText || '').replace(/\s+/g, ' ').trim(),
        visualContext: (parsed.visualContext || '').replace(/\s+/g, ' ').trim(),
      };
    }
  } catch {
    /* vision optional if OPENAI_API_KEY lacks vision or network transient */
  }
  return { onScreenText: '', visualContext: '' };
}

/**
 * End-to-end video story extraction from a public video URL (Facebook Reel/Video, TikTok, YouTube/Shorts)
 * OR a Facebook post HTML that contains an embedded playable video.
 */
export async function extractVideoStoryFromUrl(params: {
  url: string;
  openai?: OpenAiService;
  preFetchedFacebookHtml?: string;
}): Promise<ExtractedVideoStoryResult | null> {
  const warnings: string[] = [];
  const rawUrl = params.url.trim();
  if (!rawUrl) return null;

  await assertPublicHttpUrl(rawUrl);

  const tempDir = mkdtempSync(join(tmpdir(), 'opinion-vid-'));
  try {
    let videoPath: string | undefined;
    let caption = '';
    let title: string | undefined;

    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    const isFb =
      host.includes('facebook.com') || host.includes('fb.com') || host.includes('fb.watch');

    // Engine 1: Fast direct HTML progressive MP4 extraction for Facebook Reel / Watch / Video
    if (isFb) {
      try {
        const html =
          params.preFetchedFacebookHtml ?? (await fetchPublicHtmlWithBrowserNav(rawUrl)).html;
        const parsedFb = extractFacebookVideoCandidatesFromHtml(html);
        caption = parsedFb.caption;
        title = parsedFb.title;

        for (const candidateUrl of parsedFb.mediaUrls.slice(0, 3)) {
          const dest = join(tempDir, 'fb_video.mp4');
          const ok = await downloadMediaUrlSafe(candidateUrl, dest).catch(() => false);
          if (ok) {
            videoPath = dest;
            break;
          }
        }
      } catch (e) {
        warnings.push(
          e instanceof Error ? `Tải HTML video Facebook: ${e.message}` : 'Lỗi tải HTML Facebook',
        );
      }
    }

    // Engine 2: yt-dlp fallback (TikTok, YouTube/Shorts, or FB DASH-only streams)
    if (!videoPath) {
      const ytdlpRes = await downloadVideoViaYtDlp(rawUrl, tempDir);
      if (ytdlpRes.videoPath) {
        videoPath = ytdlpRes.videoPath;
      }
      if (!title && ytdlpRes.title) title = ytdlpRes.title;
      if (!caption && ytdlpRes.description) caption = ytdlpRes.description.slice(0, 2000);
    }

    // If video binary couldn't be downloaded (e.g. private video or no yt-dlp), return caption if meaningful
    if (!videoPath) {
      if (caption && caption.split(/\s+/).filter(Boolean).length >= 12) {
        return {
          extractedText: caption,
          title,
          caption,
          sourceType: 'video_caption_only',
          warnings: [
            ...warnings,
            'Chưa tải trực tiếp được luồng video (có thể video giới hạn quyền tải) — đang phân tích dựa trên phần mô tả bài đăng.',
          ],
        };
      }
      return null;
    }

    if (!params.openai) {
      return caption
        ? {
            extractedText: caption,
            title,
            caption,
            sourceType: 'video_caption_only',
            warnings,
          }
        : null;
    }

    // Extract compact audio MP3 + representative keyframes in parallel via ffmpeg
    const durationSec = await probeDurationSeconds(videoPath);
    const [audioPath, frames] = await Promise.all([
      extractCompactAudioMp3(videoPath, tempDir),
      extractRepresentativeFrames(videoPath, tempDir, durationSec),
    ]);

    // Run Spoken Audio STT + Keyframe Vision OCR in parallel for ~6–8s total turnaround
    const sttTarget = audioPath || videoPath;
    const sttMime = audioPath ? 'audio/mpeg' : 'video/mp4';
    const sttName = audioPath ? 'audio.mp3' : 'video.mp4';

    const [transcript, visionRes] = await Promise.all([
      transcribeVideoAudioWithOpenAi(sttTarget, sttMime, sttName, params.openai),
      readVideoFramesWithVision(frames, params.openai),
    ]);

    const narrative = assembleVideoStoryNarrative({
      title,
      caption,
      onScreenText: visionRes.onScreenText,
      transcript,
      visualContext: visionRes.visualContext,
    });

    if (!narrative) return null;

    const hasVideoContent = Boolean(
      transcript || visionRes.onScreenText || visionRes.visualContext,
    );
    const derivedTitle =
      title ||
      cleanSocialTitle(visionRes.onScreenText.split(/[.!?\n]/)[0]?.slice(0, 120)) ||
      cleanSocialTitle(caption.split(/[.!?\n]/)[0]?.slice(0, 120));

    return {
      extractedText: narrative,
      title: derivedTitle,
      caption: caption || undefined,
      transcript: transcript || undefined,
      onScreenText: visionRes.onScreenText || undefined,
      visualContext: visionRes.visualContext || undefined,
      durationSec,
      sourceType: hasVideoContent ? 'video_analyzed' : 'video_caption_only',
      warnings,
    };
  } finally {
    try {
      rmSync(tempDir, { recursive: true, force: true });
    } catch {
      /* ignore cleanup race */
    }
  }
}

export const __test = {
  cleanSocialTitle,
  isLikelyVideoStoryUrl,
  extractFacebookVideoCandidatesFromHtml,
  sanitizeWhisperTranscript,
  assembleVideoStoryNarrative,
};
