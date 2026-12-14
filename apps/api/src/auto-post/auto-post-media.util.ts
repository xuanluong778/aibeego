/**
 * Chuẩn hóa media Auto Post trước khi gọi Meta Graph.
 * Tránh gửi URL trang HTML vào /photos (gây Invalid parameter #100/1366046).
 */

const IMAGE_PATH_RE = /\.(jpe?g|png|gif|webp|tiff?|heic|heif)(\?|#|$)/i;
const VIDEO_PATH_RE = /\.(mp4|mov|webm)(\?|#|$)/i;
const PUBLIC_UPLOAD_PATH_RE = /^\/uploads\/public\/.+/i;
const IMAGE_HOST_RE =
  /(fbcdn\.net|cdninstagram\.com|scontent\.|cloudinary\.com|imgur\.com|googleusercontent\.com|twimg\.com)/i;

export function isLocalPublicUploadPath(value: string): boolean {
  const clean = value.trim();
  if (!PUBLIC_UPLOAD_PATH_RE.test(clean)) return false;
  return !clean.includes('..') && !clean.includes('\0');
}

export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isHttpOrPublicUploadUrl(value: string): boolean {
  return isHttpUrl(value) || isLocalPublicUploadPath(value);
}

/** Heuristic: URL trỏ tới file ảnh trực tiếp (không phải trang HTML). */
export function looksLikeDirectImageUrl(url: string): boolean {
  if (isLocalPublicUploadPath(url)) {
    return IMAGE_PATH_RE.test(url);
  }
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    if (IMAGE_PATH_RE.test(u.pathname)) return true;
    if (IMAGE_HOST_RE.test(u.hostname)) return true;
    return false;
  } catch {
    return false;
  }
}

/** Heuristic: URL trỏ tới file video trực tiếp (MP4, MOV, WebM). */
export function looksLikeDirectVideoUrl(url: string): boolean {
  if (isLocalPublicUploadPath(url)) {
    return VIDEO_PATH_RE.test(url);
  }
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return VIDEO_PATH_RE.test(u.pathname);
  } catch {
    return false;
  }
}

export type NormalizedPublishMedia = {
  imageUrl?: string;
  videoUrl?: string;
  linkUrl?: string;
  /** Ghi chú nội bộ (không lộ token). */
  note?: string;
};

/**
 * - URL là video trực tiếp → chuyển sang videoUrl.
 * - imageUrl không phải ảnh/video → chuyển sang link (nếu chưa có link) hoặc bỏ qua.
 * - Có cả ảnh/video + link → ưu tiên ảnh/video, bỏ link.
 * - URL rỗng / không http(s) hoặc /uploads/public/... → báo lỗi rõ.
 */
export function normalizePublishMedia(input: {
  imageUrl?: string | null;
  linkUrl?: string | null;
}): NormalizedPublishMedia {
  let image = input.imageUrl?.trim() || undefined;
  let video: string | undefined;
  let link = input.linkUrl?.trim() || undefined;
  let note: string | undefined;

  if (image) {
    if (!isHttpOrPublicUploadUrl(image)) {
      throw new Error('URL ảnh/video phải là đường dẫn http/https hợp lệ');
    }
    if (looksLikeDirectVideoUrl(image)) {
      video = image;
      image = undefined;
    } else if (!looksLikeDirectImageUrl(image)) {
      if (!link) {
        link = image;
        image = undefined;
        note = 'URL không phải file ảnh/video — sẽ đăng dạng liên kết thay vì media.';
      } else {
        // Có link hợp lệ sẵn → bỏ URL media giả (trang HTML) thay vì fail toàn bộ
        image = undefined;
        note = 'URL media không phải file trực tiếp — đã bỏ media, đăng kèm liên kết.';
      }
    }
  }

  if (link) {
    if (!isHttpUrl(link)) {
      throw new Error('URL liên kết phải là đường dẫn http/https hợp lệ');
    }
  }

  if ((image || video) && link) {
    link = undefined;
    note = note
      ? `${note} Ưu tiên đăng media (bỏ link).`
      : 'Ưu tiên đăng media — link kèm theo đã được bỏ qua.';
  }

  return { imageUrl: image, videoUrl: video, linkUrl: link, note };
}
