import type { StudioContentSource } from './studio.types';

export function normalizeStudioSource(
  raw: unknown,
  assetIds: string[],
): StudioContentSource | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'object') throw new Error('Nguồn nội dung không hợp lệ.');
  const p = raw as Record<string, unknown>;
  function parse(value: unknown): URL {
    if (typeof value !== 'string' || value.length > 2000)
      throw new Error('URL nguồn không hợp lệ.');
    const u = new URL(value.trim());
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password)
      throw new Error('URL nguồn không hợp lệ.');
    return u;
  }
  const original = parse(p.url),
    final = parse(p.finalUrl || p.url);
  const facebook = [original, final].filter((u) =>
    ['facebook.com', 'fb.com', 'fb.watch'].some(
      (host) => u.hostname === host || u.hostname.endsWith('.' + host),
    ),
  );
  const isReel = facebook.some((u) => /\/reels?\//i.test(u.pathname));
  const isVideo = facebook.some(
    (u) => /\/(?:share\/v|videos?|watch)(?:\/|$)/i.test(u.pathname) || u.hostname === 'fb.watch',
  );
  if (p.scope !== undefined && !['full_post', 'text_only'].includes(String(p.scope)))
    throw new Error('Phạm vi kiểm tra không hợp lệ.');
  return {
    url: original.toString(),
    finalUrl: final.toString(),
    kind: isReel
      ? 'facebook_reel'
      : isVideo
        ? 'facebook_video'
        : facebook.length
          ? 'facebook_post'
          : 'website',
    scope: p.scope === 'text_only' ? 'text_only' : 'full_post',
    mediaAssetIds: Array.isArray(p.mediaAssetIds)
      ? [
          ...new Set(
            p.mediaAssetIds.filter(
              (id): id is string => typeof id === 'string' && assetIds.includes(id),
            ),
          ),
        ]
      : [],
  };
}

export function studioSourceCoverage(
  source?: StudioContentSource,
): 'text_only' | 'missing_media' | 'provided_media' | undefined {
  if (!source || source.kind === 'website') return undefined;
  if (source.scope === 'text_only') return 'text_only';
  return source.mediaAssetIds.length ? 'provided_media' : 'missing_media';
}
