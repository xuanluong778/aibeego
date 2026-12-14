import type { ConnectedSiteItem, SeoCheckItem, SeoScoreResult } from './types';

export function normalizeSiteHostClient(raw?: string | null): string {
  const s = (raw || '').trim().toLowerCase();
  if (!s) return '';
  return (
    s
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0] ?? ''
  );
}

export function resolveConnectedSiteId(
  sites: ConnectedSiteItem[],
  targetWebsite?: string | null,
  preferredId?: string | null,
): string {
  const norm = normalizeSiteHostClient(targetWebsite);
  if (norm) {
    const matched = sites.find((s) => s.siteUrlNorm === norm);
    if (matched) return matched.id;
  }
  if (preferredId && sites.some((s) => s.id === preferredId)) {
    return preferredId;
  }
  return sites[0]?.id || '';
}

export function stripHtmlClient(html: string): string {
  return (html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyViClient(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function computeSeoScoreClient(input: {
  primaryKeyword: string;
  title: string;
  slug: string;
  metaDescription: string;
  content: string;
  targetWordCount: number;
}): SeoScoreResult {
  const kw = (input.primaryKeyword || '').trim();
  const kwLower = kw.toLowerCase();
  const title = (input.title || '').trim();
  const slug = (input.slug || '').trim();
  const meta = (input.metaDescription || '').trim();
  const html = input.content || '';
  const plain = stripHtmlClient(html);
  const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  const chars = plain.length;
  const sentences = plain ? plain.split(/[.!?…]+/).filter((s) => s.trim().length > 2).length : 0;
  const paragraphs = html
    ? Math.max(
        (html.match(/<p\b/gi) || []).length,
        plain ? plain.split(/\n{2,}/).filter((p) => p.trim().length > 0).length : 0,
      )
    : 0;

  const h2Matches = html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi) || [];
  const h3Matches = html.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi) || [];
  const imgMatches = html.match(/<img\b[^>]*>/gi) || [];
  const linkMatches = html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>/gi) || [];

  let keywordCount = 0;
  if (kwLower && plain) {
    const escaped = kwLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    keywordCount = (plain.match(new RegExp(escaped, 'gi')) || []).length;
  }
  const kwWordCount = kw ? kw.split(/\s+/).filter(Boolean).length : 1;
  const keywordDensityPct =
    words > 0 ? Number((((keywordCount * kwWordCount) / words) * 100).toFixed(2)) : 0;

  const targetWc = input.targetWordCount > 0 ? input.targetWordCount : 1000;
  const minAccepted = Math.round(targetWc * 0.85);
  const kwSlug = slugifyViClient(kw);

  const checks: SeoCheckItem[] = [
    {
      id: 'title_keyword',
      label: 'Từ khóa chính nằm trong Title',
      passed: Boolean(kwLower && title.toLowerCase().includes(kwLower)),
      severity: kwLower && title.toLowerCase().includes(kwLower) ? 'good' : 'critical',
      points: kwLower && title.toLowerCase().includes(kwLower) ? 15 : 0,
      maxPoints: 15,
      detail:
        kwLower && title.toLowerCase().includes(kwLower)
          ? `Title (${title.length} ký tự) đã chứa "${kw}".`
          : 'Title chưa chứa từ khóa chính.',
    },
    {
      id: 'title_length',
      label: 'Độ dài Title chuẩn SEO (35–70 ký tự)',
      passed: title.length >= 35 && title.length <= 70,
      severity: title.length >= 35 && title.length <= 70 ? 'good' : 'warning',
      points: title.length >= 35 && title.length <= 70 ? 10 : title.length > 0 ? 5 : 0,
      maxPoints: 10,
      detail: `Hiện tại ${title.length} ký tự.`,
    },
    {
      id: 'slug_keyword',
      label: 'Slug chứa từ khóa chính không dấu',
      passed: Boolean(kwSlug && slug.toLowerCase().includes(kwSlug)),
      severity: kwSlug && slug.toLowerCase().includes(kwSlug) ? 'good' : 'warning',
      points: kwSlug && slug.toLowerCase().includes(kwSlug) ? 10 : 0,
      maxPoints: 10,
      detail: slug ? `Slug: /${slug}` : 'Chưa có slug.',
    },
    {
      id: 'meta_description',
      label: 'Meta Description (110–165 ký tự, chứa từ khóa)',
      passed: Boolean(
        kwLower && meta.toLowerCase().includes(kwLower) && meta.length >= 110 && meta.length <= 165,
      ),
      severity:
        kwLower && meta.toLowerCase().includes(kwLower) && meta.length >= 110 && meta.length <= 165
          ? 'good'
          : meta.length === 0
            ? 'critical'
            : 'warning',
      points:
        kwLower && meta.toLowerCase().includes(kwLower) && meta.length >= 110 && meta.length <= 165
          ? 10
          : meta.length > 0
            ? 5
            : 0,
      maxPoints: 10,
      detail: meta ? `${meta.length} ký tự.` : 'Chưa nhập Meta Description.',
    },
    {
      id: 'word_count',
      label: `Độ dài nội dung đạt mục tiêu (${targetWc} từ)`,
      passed: words >= minAccepted,
      severity: words >= minAccepted ? 'good' : words < 300 ? 'critical' : 'warning',
      points:
        words >= minAccepted
          ? 15
          : words > 0
            ? Math.min(12, Math.round((words / minAccepted) * 12))
            : 0,
      maxPoints: 15,
      detail: `Hiện có ${words} / ${targetWc} từ.`,
    },
    {
      id: 'headings_structure',
      label: 'Cấu trúc thẻ H2/H3 rõ ràng (tối thiểu 3 H2)',
      passed: h2Matches.length >= 3,
      severity: h2Matches.length >= 3 ? 'good' : h2Matches.length === 0 ? 'critical' : 'warning',
      points: h2Matches.length >= 3 ? 15 : h2Matches.length > 0 ? 8 : 0,
      maxPoints: 15,
      detail: `${h2Matches.length} thẻ H2, ${h3Matches.length} thẻ H3.`,
    },
    {
      id: 'keyword_density',
      label: 'Mật độ từ khóa hợp lý (0.5% – 2.5%)',
      passed: keywordDensityPct >= 0.4 && keywordDensityPct <= 2.8,
      severity:
        keywordDensityPct >= 0.4 && keywordDensityPct <= 2.8
          ? 'good'
          : keywordCount === 0
            ? 'critical'
            : 'warning',
      points: keywordDensityPct >= 0.4 && keywordDensityPct <= 2.8 ? 10 : keywordCount > 0 ? 5 : 0,
      maxPoints: 10,
      detail: `Lặp ${keywordCount} lần (${keywordDensityPct}%).`,
    },
    {
      id: 'internal_links',
      label: 'Liên kết nội bộ / tham khảo (tối thiểu 1 link)',
      passed: linkMatches.length >= 1,
      severity: linkMatches.length >= 1 ? 'good' : 'warning',
      points: linkMatches.length >= 1 ? 8 : 0,
      maxPoints: 8,
      detail: `${linkMatches.length} liên kết trong bài.`,
    },
    {
      id: 'images_alt',
      label: 'Ảnh minh họa trong bài viết',
      passed: imgMatches.length >= 1,
      severity: imgMatches.length >= 1 ? 'good' : 'warning',
      points: imgMatches.length >= 1 ? 7 : 0,
      maxPoints: 7,
      detail: `${imgMatches.length} ảnh trong nội dung.`,
    },
  ];

  const score = Math.min(
    100,
    checks.reduce((sum, c) => sum + c.points, 0),
  );
  const grade =
    score >= 90
      ? 'Xuất sắc (Chuẩn Top SEO)'
      : score >= 75
        ? 'Tốt (Sẵn sàng đăng)'
        : score >= 50
          ? 'Trung bình (Cần tối ưu thêm)'
          : 'Yếu (Cần bổ sung nội dung & thẻ SEO)';

  return {
    score,
    grade,
    stats: {
      words,
      chars,
      sentences,
      paragraphs,
      h2Count: h2Matches.length,
      h3Count: h3Matches.length,
      internalLinks: linkMatches.length,
      images: imgMatches.length,
      keywordCount,
      keywordDensityPct,
    },
    checks,
    fixableIssues: checks.filter((c) => !c.passed).map((c) => `${c.label}: ${c.detail}`),
  };
}
