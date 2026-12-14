import { createDecipheriv, scryptSync } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { basename, extname, join, resolve, sep } from 'path';
import {
  formatMetaGraphErrorTechnical,
  formatMetaGraphErrorUserFacing,
  type MetaGraphErrorShape,
} from './auto-post-publish-errors';
import { normalizePublishMedia } from './auto-post-media';

function mediaContentType(ext: string): string {
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.gif':
      return 'image/gif';
    case '.webp':
      return 'image/webp';
    case '.mp4':
      return 'video/mp4';
    case '.webm':
      return 'video/webm';
    case '.mov':
      return 'video/quicktime';
    default:
      return 'application/octet-stream';
  }
}

function resolveLocalPublicUpload(
  mediaUrl: string,
): { buffer: Buffer; filename: string; mimeType: string } | null {
  try {
    const trimmed = mediaUrl.trim();
    const pathname = trimmed.startsWith('/') ? trimmed : new URL(trimmed).pathname;
    if (!pathname.startsWith('/uploads/public/') || pathname.includes('..') || pathname.includes('\0')) {
      return null;
    }
    const uploadsRoot = resolve(join(process.cwd(), 'uploads'));
    const publicRoot = resolve(join(uploadsRoot, 'public'));
    const abs = resolve(join(uploadsRoot, pathname.slice('/uploads/'.length)));
    if (!abs.startsWith(publicRoot + sep) || !existsSync(abs)) {
      return null;
    }
    return {
      buffer: readFileSync(abs),
      filename: basename(abs),
      mimeType: mediaContentType(extname(abs).toLowerCase()),
    };
  } catch {
    return null;
  }
}

const SALT = 'marketingspa-integration-v1';

function getKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw || raw.length < 16) {
    throw new Error('ENCRYPTION_KEY chưa cấu hình');
  }
  return scryptSync(raw, SALT, 32);
}

export function decryptSecret(encrypted: string): string {
  const buf = Buffer.from(encrypted, 'base64');
  const iv = buf.subarray(0, 16);
  const tag = buf.subarray(16, 32);
  const data = buf.subarray(32);
  const decipher = createDecipheriv('aes-256-gcm', getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

function throwMetaError(err: MetaGraphErrorShape | undefined, fallback: string): never {
  const shape = err ?? { message: fallback };
  const user = formatMetaGraphErrorUserFacing(shape);
  const tech = formatMetaGraphErrorTechnical(shape);
  throw new Error(user === tech ? user : `${user} (${tech})`);
}

async function fetchPostPermalink(
  postId: string,
  pageAccessToken: string,
  apiVersion: string,
): Promise<string | null> {
  try {
    const url =
      `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(postId)}` +
      `?fields=permalink_url` +
      `&access_token=${encodeURIComponent(pageAccessToken)}`;
    const res = await fetch(url);
    const body = (await res.json()) as { permalink_url?: string; error?: MetaGraphErrorShape };
    if (!res.ok || body.error) return null;
    return body.permalink_url?.trim() || null;
  } catch {
    return null;
  }
}

export async function publishToFacebookPage(
  pageId: string,
  pageAccessToken: string,
  payload: { message: string; link?: string; imageUrl?: string },
  apiVersion = process.env.META_API_VERSION ?? 'v21.0',
): Promise<{ id: string; permalinkUrl: string | null }> {
  const media = normalizePublishMedia({
    imageUrl: payload.imageUrl,
    linkUrl: payload.link,
  });

  let postId: string;
  if (media.videoUrl) {
    const localFile = resolveLocalPublicUpload(media.videoUrl);
    let res: Response;
    if (localFile) {
      const form = new FormData();
      form.append(
        'source',
        new Blob([new Uint8Array(localFile.buffer)], { type: localFile.mimeType }),
        localFile.filename,
      );
      form.append('description', payload.message);
      form.append('published', 'true');
      form.append('access_token', pageAccessToken);
      res = await fetch(`https://graph-video.facebook.com/${apiVersion}/${pageId}/videos`, {
        method: 'POST',
        body: form,
      });
    } else {
      const params = new URLSearchParams({
        file_url: media.videoUrl,
        description: payload.message,
        published: 'true',
        access_token: pageAccessToken,
      });
      res = await fetch(
        `https://graph.facebook.com/${apiVersion}/${pageId}/videos?${params.toString()}`,
        { method: 'POST' },
      );
    }
    const body = (await res.json()) as { id?: string; error?: MetaGraphErrorShape };
    if (!res.ok || body.error) {
      throwMetaError(body.error, 'Meta publish failed');
    }
    if (!body.id) throw new Error('Meta không trả về post id');
    postId = body.id;
  } else if (media.imageUrl) {
    const localFile = resolveLocalPublicUpload(media.imageUrl);
    let res: Response;
    if (localFile) {
      const form = new FormData();
      form.append(
        'source',
        new Blob([new Uint8Array(localFile.buffer)], { type: localFile.mimeType }),
        localFile.filename,
      );
      form.append('caption', payload.message);
      form.append('published', 'true');
      form.append('access_token', pageAccessToken);
      res = await fetch(`https://graph.facebook.com/${apiVersion}/${pageId}/photos`, {
        method: 'POST',
        body: form,
      });
    } else {
      const params = new URLSearchParams({
        url: media.imageUrl,
        caption: payload.message,
        published: 'true',
        access_token: pageAccessToken,
      });
      res = await fetch(
        `https://graph.facebook.com/${apiVersion}/${pageId}/photos?${params.toString()}`,
        { method: 'POST' },
      );
    }
    const body = (await res.json()) as { id?: string; error?: MetaGraphErrorShape };
    if (!res.ok || body.error) {
      throwMetaError(body.error, 'Meta publish failed');
    }
    if (!body.id) throw new Error('Meta không trả về post id');
    postId = body.id;
  } else {
    const reqBody: Record<string, string> = {
      message: payload.message,
      published: 'true',
      access_token: pageAccessToken,
    };
    if (media.linkUrl) reqBody.link = media.linkUrl;

    const res = await fetch(`https://graph.facebook.com/${apiVersion}/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reqBody),
    });
    const body = (await res.json()) as { id?: string; error?: MetaGraphErrorShape };
    if (!res.ok || body.error) {
      throwMetaError(body.error, 'Meta publish failed');
    }
    if (!body.id) throw new Error('Meta không trả về post id');
    postId = body.id;
  }

  const permalinkUrl = await fetchPostPermalink(postId, pageAccessToken, apiVersion);
  return { id: postId, permalinkUrl };
}
