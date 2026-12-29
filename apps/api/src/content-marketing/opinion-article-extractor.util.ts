/**
 * Clean article / story extractor for "Góc nhìn & Chính kiến".
 * Extracts clean headline + article body from news websites, blogs, and oEmbed metadata
 * while staying 100% SSRF-safe via assertPublicHttpUrl / fetchPublicHtmlSafe.
 */
import {
  assertPublicHttpUrl,
  fetchPublicHtmlSafe,
} from './facebook-policy/facebook-policy-ssrf-fetch';

export type ExtractedWebStory = {
  title: string;
  content: string;
  excerpt?: string;
  siteType: 'article' | 'video_meta' | 'generic';
};

const BROWSER_COMPAT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&lsquo;|&rsquo;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&hellip;/gi, '…')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

/**
 * Detects if a user pasted a single URL directly into the story text box.
 */
export function detectSingleUrlInText(raw?: string | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  if (!/^https?:\/\/\S+$/i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function readMetaTag(html: string, attrValue: string): string {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name|itemprop)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      'i',
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name|itemprop)=["']${escaped}["']`,
      'i',
    ),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) {
      return decodeHtmlEntities(m[1]).replace(/\s+/g, ' ').trim();
    }
  }
  return '';
}

function extractFromJsonLd(html: string): { title?: string; body?: string; description?: string } {
  const scripts = Array.from(
    html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
  );
  let bestBody = '';
  let bestTitle = '';
  let bestDesc = '';

  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj.headline === 'string' && obj.headline.trim().length > bestTitle.length) {
      bestTitle = obj.headline.trim();
    } else if (typeof obj.name === 'string' && !bestTitle && obj.name.trim().length > 8) {
      bestTitle = obj.name.trim();
    }
    if (typeof obj.description === 'string' && obj.description.trim().length > bestDesc.length) {
      bestDesc = obj.description.trim();
    }
    if (typeof obj.articleBody === 'string' && obj.articleBody.trim().length > bestBody.length) {
      bestBody = obj.articleBody.trim();
    }
    if (obj['@graph']) visit(obj['@graph']);
  };

  for (const match of scripts) {
    const raw = (match[1] || '').trim();
    if (!raw) continue;
    try {
      visit(JSON.parse(raw));
    } catch {
      /* ignore malformed JSON-LD blocks */
    }
  }

  return {
    title: bestTitle ? decodeHtmlEntities(bestTitle) : undefined,
    body: bestBody ? decodeHtmlEntities(bestBody) : undefined,
    description: bestDesc ? decodeHtmlEntities(bestDesc) : undefined,
  };
}

function stripNoiseBlocks(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
}

function isBoilerplateParagraph(line: string): boolean {
  const lower = line.toLowerCase();
  if (line.length < 22) return true;
  if (
    /^(bản quyền thuộc|copyright ©|đăng ký nhận bản tin|theo dõi chúng tôi trên|chia sẻ bài viết|xem thêm:|tin liên quan|đọc thêm:|quảng cáo|liên hệ quảng cáo|tải ứng dụng|điều khoản sử dụng|chính sách bảo mật)/i.test(
      lower,
    )
  ) {
    return true;
  }
  return false;
}

function extractReadableParagraphs(regionHtml: string): string[] {
  const cleaned = stripNoiseBlocks(regionHtml);
  const blocks = Array.from(
    cleaned.matchAll(/<(?:p|h2|h3|blockquote)\b[^>]*>([\s\S]*?)<\/(?:p|h2|h3|blockquote)>/gi),
  );
  const lines: string[] = [];
  const seen = new Set<string>();

  for (const b of blocks) {
    const inner = b[1] || '';
    const text = decodeHtmlEntities(inner.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
      .replace(/[ \t]+/g, ' ')
      .trim();
    if (isBoilerplateParagraph(text)) continue;
    const key = text.slice(0, 80).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(text);
  }
  return lines;
}

function pickArticleContainer(html: string): string {
  const stripped = stripNoiseBlocks(html);
  // Common Vietnamese news & blog containers (VnExpress, DanTri, TuoiTre, ThanhNien, VietNamNet, Kenh14, WordPress...)
  const containerPatterns: RegExp[] = [
    /<article\b[^>]*>([\s\S]*?)<\/article>/i,
    /<div\b[^>]*class=["'][^"']*(?:fck_detail|singular-content|detail-content|article-content|article__body|content-detail|maincontent|post-content|entry-content|cms-body|knc-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
    /<main\b[^>]*>([\s\S]*?)<\/main>/i,
  ];
  for (const re of containerPatterns) {
    const m = stripped.match(re);
    if (m?.[1] && m[1].length >= 250) {
      return m[1];
    }
  }
  return stripped;
}

export function extractCleanArticleFromHtml(
  html: string,
  fallbackPlainText = '',
  fallbackTitle = '',
): ExtractedWebStory {
  const ogTitle =
    readMetaTag(html, 'og:title') ||
    readMetaTag(html, 'twitter:title') ||
    decodeHtmlEntities(
      (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '').replace(/<[^>]+>/g, ' '),
    )
      .replace(/\s+/g, ' ')
      .trim();

  const ogDesc =
    readMetaTag(html, 'og:description') ||
    readMetaTag(html, 'description') ||
    readMetaTag(html, 'twitter:description');

  const jsonLd = extractFromJsonLd(html);
  const title = (jsonLd.title || ogTitle || fallbackTitle || '').replace(/\s+/g, ' ').trim();

  if (jsonLd.body && jsonLd.body.length >= 160) {
    const body = [ogDesc && !jsonLd.body.includes(ogDesc.slice(0, 40)) ? ogDesc : '', jsonLd.body]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 8000);
    return {
      title,
      content: body,
      excerpt: ogDesc || jsonLd.description,
      siteType: 'article',
    };
  }

  const region = pickArticleContainer(html);
  let paragraphs = extractReadableParagraphs(region);
  if (paragraphs.join('\n').length < 160 && region !== html) {
    const fullParagraphs = extractReadableParagraphs(html);
    if (fullParagraphs.join('\n').length > paragraphs.join('\n').length) {
      paragraphs = fullParagraphs;
    }
  }

  const parts: string[] = [];
  if (ogDesc && ogDesc.length >= 25) {
    const dup = paragraphs.some((p) => p.includes(ogDesc.slice(0, 35)));
    if (!dup) parts.push(ogDesc);
  }
  if (paragraphs.length > 0) {
    parts.push(paragraphs.join('\n\n'));
  }

  const assembled = parts.join('\n\n').trim();
  if (assembled.length >= 80) {
    return {
      title,
      content: assembled.slice(0, 8000),
      excerpt: ogDesc || paragraphs[0]?.slice(0, 240),
      siteType: 'article',
    };
  }

  const fallback = [ogDesc, decodeHtmlEntities(fallbackPlainText).trim()]
    .filter(Boolean)
    .join('\n\n')
    .trim()
    .slice(0, 8000);

  return {
    title,
    content: fallback,
    excerpt: ogDesc || fallback.slice(0, 240),
    siteType: 'generic',
  };
}

async function tryFetchVideoOEmbed(rawUrl: string): Promise<ExtractedWebStory | null> {
  let host = '';
  try {
    host = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return null;
  }

  let endpoint: string | null = null;
  if (host.includes('youtube.com') || host.includes('youtu.be')) {
    endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(rawUrl)}&format=json`;
  } else if (host.includes('tiktok.com')) {
    endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(rawUrl)}`;
  }
  if (!endpoint) return null;

  try {
    await assertPublicHttpUrl(endpoint);
    const res = await fetch(endpoint, {
      headers: { 'User-Agent': BROWSER_COMPAT_UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    const title = (data.title || '').trim();
    if (title.length < 10) return null;
    const author = data.author_name ? ` (Kênh: ${data.author_name})` : '';
    return {
      title: title.slice(0, 200),
      content: `${title}${author}`.trim(),
      excerpt: title.slice(0, 220),
      siteType: 'video_meta',
    };
  } catch {
    return null;
  }
}

export async function fetchCleanPublicStory(rawUrl: string): Promise<ExtractedWebStory | null> {
  await assertPublicHttpUrl(rawUrl);

  const oembedPromise = tryFetchVideoOEmbed(rawUrl);

  try {
    const fetched = await fetchPublicHtmlSafe(rawUrl, {
      timeoutMs: 14_000,
      maxBytes: 2_000_000,
      maxRedirects: 4,
      userAgent: BROWSER_COMPAT_UA,
    });
    const extracted = extractCleanArticleFromHtml(fetched.html, fetched.text, fetched.title);
    if (extracted.content.length >= 60) {
      return {
        ...extracted,
        title: extracted.title || fetched.title,
      };
    }
    const oembed = await oembedPromise;
    if (oembed && oembed.content.length > extracted.content.length) {
      return oembed;
    }
    return extracted.content ? extracted : null;
  } catch (err) {
    const oembed = await oembedPromise;
    if (oembed) return oembed;
    throw err;
  }
}
