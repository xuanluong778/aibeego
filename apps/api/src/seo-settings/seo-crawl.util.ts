import { BadRequestException } from '@nestjs/common';
import { fetchPublicText } from './safe-crawl.util';

export function extractReadableTextFromHtml(
  html: string,
  fallbackTitle = 'Trang web',
): {
  title: string;
  text: string;
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = (titleMatch?.[1] || fallbackTitle).replace(/\s+/g, ' ').trim();
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|br)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return {
    title: rawTitle.slice(0, 200) || fallbackTitle,
    text: stripped.slice(0, 60_000),
  };
}

export async function crawlWebsiteUrlSafe(
  rawUrl: string,
): Promise<{ url: string; title: string; content: string }> {
  const result = await fetchPublicText(rawUrl.trim());
  const extracted = extractReadableTextFromHtml(result.html, new URL(result.url).hostname);
  if (extracted.text.length < 10) {
    throw new BadRequestException('Trang không có đủ nội dung văn bản để thu thập');
  }
  return { url: result.url.slice(0, 2000), title: extracted.title, content: extracted.text };
}
