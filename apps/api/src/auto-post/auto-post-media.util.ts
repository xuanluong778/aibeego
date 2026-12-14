/**
 * Chuẩn hóa media Auto Post (ảnh & video) trước khi gọi Meta Graph.
 * Tránh gửi URL trang HTML vào /photos hoặc /videos (gây Invalid parameter).
 */
import { existsSync, statSync } from 'fs';
import { extname, normalize, resolve, sep } from 'path';

const IMAGE_PATH_RE = /\.(jpe?g|png|gif|webp|tiff?|heic|heif)(\?|#|$)/i;
const VIDEO_PATH_RE = /\.(mp4|mov|webm)(\?|#|$)/i;
const IMAGE_HOST_RE =
  /(fbcdn\.net|cdninstagram\.com|scontent\.|cloudinary\.com|imgur\.com|googleusercontent\.com|twimg\.com)/i;

const AUTO_POST_UPLOADS_FALLBACK_DIR =
  '/var/www/marketingaut_usr/data/releases/landing-page-graft-20260916/apps/api/uploads';

const LOCAL_MIME_BY_EXT: Record<string, { mimeType: string; mediaType: 'image' | 'video' }> = {
  '.jpg': { mimeType: 'image/jpeg', mediaType: 'image' },
  '.jpeg': { mimeType: 'image/jpeg', mediaType: 'image' },
  '.png': { mimeType: 'image/png', mediaType: 'image' },
  '.gif': { mimeType: 'image/gif', mediaType: 'image' },
  '.webp': { mimeType: 'image/webp', mediaType: 'image' },
  '.mp4': { mimeType: 'video/mp4', mediaType: 'video' },
  '.mov': { mimeType: 'video/quicktime', mediaType: 'video' },
  '.webm': { mimeType: 'video/webm', mediaType: 'video' },
};

export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isAutoPostUploadPath(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.startsWith('/uploads/auto-post/')) return true;
  try {
    const u = new URL(trimmed);
    return u.pathname.startsWith('/uploads/auto-post/');
  } catch {
    return false;
  }
}

function extractUrlPathname(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/auto-post/')) {
    return trimmed.split('?')[0]?.split('#')[0] || null;
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.pathname;
  } catch {
    return null;
  }
}

/** Heuristic: URL trỏ tới file ảnh trực tiếp (không phải trang HTML). */
export function looksLikeDirectImageUrl(url: string): boolean {
  const pathname = extractUrlPathname(url);
  if (!pathname) return false;
  if (IMAGE_PATH_RE.test(pathname)) return true;
  try {
    const u = new URL(url);
    if (IMAGE_HOST_RE.test(u.hostname) && !VIDEO_PATH_RE.test(u.pathname)) return true;
  } catch {
    // relative upload path already checked via pathname
  }
  return false;
}

/** Heuristic: URL trỏ tới file video trực tiếp (.mp4, .mov, .webm). */
export function looksLikeDirectVideoUrl(url: string): boolean {
  const pathname = extractUrlPathname(url);
  if (!pathname) return false;
  return VIDEO_PATH_RE.test(pathname);
}

export function resolveAutoPostUploadsRoot(): string {
  const configured = process.env.AUTO_POST_UPLOADS_DIR?.trim();
  if (configured && existsSync(configured)) return resolve(configured);
  const cwdUploads = resolve(process.cwd(), 'uploads');
  if (existsSync(resolve(cwdUploads, 'auto-post'))) return cwdUploads;
  if (existsSync(AUTO_POST_UPLOADS_FALLBACK_DIR)) return AUTO_POST_UPLOADS_FALLBACK_DIR;
  return cwdUploads;
}

export type LocalAutoPostUploadFile = {
  absPath: string;
  filename: string;
  mimeType: string;
  mediaType: 'image' | 'video';
};

/**
 * Resolve /uploads/auto-post/{orgId}/{file} thành đường dẫn file trên ổ đĩa
 * để API/Worker upload trực tiếp binary lên Meta Graph (không phụ thuộc URL signature hết hạn).
 */
export function resolveLocalAutoPostUploadFile(
  urlOrPath: string | null | undefined,
  uploadsRoot = resolveAutoPostUploadsRoot(),
): LocalAutoPostUploadFile | null {
  const raw = urlOrPath?.trim();
  if (!raw || !isAutoPostUploadPath(raw)) return null;
  const pathname = extractUrlPathname(raw);
  if (!pathname || !pathname.startsWith('/uploads/auto-post/')) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname.slice('/uploads/'.length));
  } catch {
    return null;
  }
  const normalized = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
  if (!normalized || normalized.includes('..') || normalized.includes('\0')) return null;

  const baseDir = resolve(uploadsRoot, 'auto-post');
  const absPath = resolve(uploadsRoot, normalized);
  if (!absPath.startsWith(baseDir + sep)) return null;
  if (!existsSync(absPath) || !statSync(absPath).isFile()) return null;

  const ext = extname(absPath).toLowerCase();
  const meta = LOCAL_MIME_BY_EXT[ext];
  if (!meta) return null;

  return {
    absPath,
    filename: absPath.split(sep).pop() || `media${ext}`,
    mimeType: meta.mimeType,
    mediaType: meta.mediaType,
  };
}

export type NormalizedPublishMedia = {
  imageUrl?: string;
  videoUrl?: string;
  linkUrl?: string;
  /** Ghi chú nội bộ (không lộ token). */
  note?: string;
};

/**
 * - video URL (.mp4/.mov/.webm) → videoUrl (ưu tiên hơn link).
 * - imageUrl không phải ảnh/video → chuyển sang link (nếu chưa có link) hoặc bỏ qua.
 * - Có cả media + link → ưu tiên media, bỏ link (Meta /photos & /videos không dùng link).
 */
export function normalizePublishMedia(input: {
  imageUrl?: string | null;
  linkUrl?: string | null;
}): NormalizedPublishMedia {
  const rawMedia = input.imageUrl?.trim() || undefined;
  let image: string | undefined;
  let video: string | undefined;
  let link = input.linkUrl?.trim() || undefined;
  let note: string | undefined;

  if (rawMedia) {
    if (!isHttpUrl(rawMedia) && !isAutoPostUploadPath(rawMedia)) {
      throw new Error('URL media phải là đường dẫn http/https hợp lệ');
    }
    if (looksLikeDirectVideoUrl(rawMedia)) {
      video = rawMedia;
    } else if (looksLikeDirectImageUrl(rawMedia)) {
      image = rawMedia;
    } else if (isHttpUrl(rawMedia)) {
      if (!link) {
        link = rawMedia;
        note = 'URL không phải file ảnh/video — sẽ đăng dạng liên kết thay vì media.';
      } else {
        note = 'URL media không phải file trực tiếp — đã bỏ media, đăng kèm liên kết.';
      }
    } else {
      throw new Error('Định dạng file media không được hỗ trợ');
    }
  }

  if (link && !isHttpUrl(link)) {
    throw new Error('URL liên kết phải là đường dẫn http/https hợp lệ');
  }

  if ((image || video) && link) {
    link = undefined;
    note = note
      ? `${note} Ưu tiên đăng media (bỏ link).`
      : 'Ưu tiên đăng media — link kèm theo đã được bỏ qua.';
  }

  return { imageUrl: image, videoUrl: video, linkUrl: link, note };
}
