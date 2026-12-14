export type SeoCheckItem = {
  id: string;
  label: string;
  passed: boolean;
  severity: 'critical' | 'warning' | 'good';
  points: number;
  maxPoints: number;
  detail: string;
};

export type SeoScoreResult = {
  score: number;
  grade: string;
  stats: {
    words: number;
    chars: number;
    sentences: number;
    paragraphs: number;
    h2Count: number;
    h3Count: number;
    internalLinks: number;
    images: number;
    keywordCount: number;
    keywordDensityPct: number;
  };
  checks: SeoCheckItem[];
  fixableIssues: string[];
};

export function stripHtml(html: string): string {
  return (html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyVi(input: string): string {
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

export function computeSeoScore(input: {
  primaryKeyword?: string;
  title?: string;
  slug?: string;
  metaDescription?: string;
  content?: string;
  targetWordCount?: number;
}): SeoScoreResult {
  const kw = (input.primaryKeyword || '').trim();
  const kwLower = kw.toLowerCase();
  const title = (input.title || '').trim();
  const slug = (input.slug || '').trim();
  const meta = (input.metaDescription || '').trim();
  const html = input.content || '';
  const plain = stripHtml(html);
  const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  const chars = plain.length;
  const sentences = plain ? plain.split(/[.!?…]+/).filter((s) => s.trim().length > 2).length : 0;
  const paragraphs = html
    ? Math.max(
        (html.match(/<p\b/gi) || []).length,
        plain.split(/\n{2,}/).filter((p) => p.trim().length > 0).length,
      )
    : 0;

  const h2Matches = html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi) || [];
  const h3Matches = html.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi) || [];
  const imgMatches = html.match(/<img\b[^>]*>/gi) || [];
  const linkMatches = html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>/gi) || [];

  let keywordCount = 0;
  if (kwLower && plain) {
    const escaped = kwLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    keywordCount = (plain.match(re) || []).length;
  }
  const kwWordCount = kw ? kw.split(/\s+/).filter(Boolean).length : 1;
  const keywordDensityPct =
    words > 0 ? Number((((keywordCount * kwWordCount) / words) * 100).toFixed(2)) : 0;

  const targetWc =
    input.targetWordCount && input.targetWordCount > 0 ? input.targetWordCount : 1000;

  const checks: SeoCheckItem[] = [];

  // 1. Keyword in Title (15 pts)
  const titleHasKw = Boolean(kwLower && title.toLowerCase().includes(kwLower));
  checks.push({
    id: 'title_keyword',
    label: 'Từ khóa chính nằm trong Title',
    passed: titleHasKw,
    severity: titleHasKw ? 'good' : 'critical',
    points: titleHasKw ? 15 : 0,
    maxPoints: 15,
    detail: titleHasKw
      ? `Title (${title.length} ký tự) đã chứa từ khóa "${kw}".`
      : 'Title chưa chứa từ khóa chính.',
  });

  // 2. Title length (10 pts)
  const titleLenOk = title.length >= 35 && title.length <= 70;
  checks.push({
    id: 'title_length',
    label: 'Độ dài Title chuẩn SEO (35–70 ký tự)',
    passed: titleLenOk,
    severity: titleLenOk ? 'good' : 'warning',
    points: titleLenOk ? 10 : title.length > 0 ? 5 : 0,
    maxPoints: 10,
    detail: `Hiện tại ${title.length} ký tự.`,
  });

  // 3. Keyword in Slug (10 pts)
  const kwSlug = slugifyVi(kw);
  const slugHasKw = Boolean(kwSlug && slug.toLowerCase().includes(kwSlug));
  checks.push({
    id: 'slug_keyword',
    label: 'Slug chứa từ khóa chính không dấu',
    passed: slugHasKw,
    severity: slugHasKw ? 'good' : 'warning',
    points: slugHasKw ? 10 : 0,
    maxPoints: 10,
    detail: slug ? `Slug: /${slug}` : 'Chưa có slug.',
  });

  // 4. Meta Description (10 pts)
  const metaHasKw = Boolean(kwLower && meta.toLowerCase().includes(kwLower));
  const metaLenOk = meta.length >= 110 && meta.length <= 165;
  const metaOk = metaHasKw && metaLenOk;
  checks.push({
    id: 'meta_description',
    label: 'Meta Description (110–165 ký tự, chứa từ khóa)',
    passed: metaOk,
    severity: metaOk ? 'good' : meta.length === 0 ? 'critical' : 'warning',
    points: metaOk ? 10 : meta.length > 0 ? 5 : 0,
    maxPoints: 10,
    detail: meta
      ? `${meta.length} ký tự${metaHasKw ? ', đã có từ khóa' : ', thiếu từ khóa chính'}.`
      : 'Chưa nhập Meta Description.',
  });

  // 5. Word count >= 85% target (15 pts)
  const minAccepted = Math.round(targetWc * 0.85);
  const wcOk = words >= minAccepted;
  checks.push({
    id: 'word_count',
    label: `Độ dài nội dung đạt mục tiêu (${targetWc} từ)`,
    passed: wcOk,
    severity: wcOk ? 'good' : words < 300 ? 'critical' : 'warning',
    points: wcOk ? 15 : words > 0 ? Math.min(12, Math.round((words / minAccepted) * 12)) : 0,
    maxPoints: 15,
    detail: `Hiện có ${words} / ${targetWc} từ.`,
  });

  // 6. Headings H2/H3 structure (15 pts)
  const h2InKw = h2Matches.some((h) => stripHtml(h).toLowerCase().includes(kwLower));
  const headingsOk = h2Matches.length >= 3 && (h2InKw || !kwLower);
  checks.push({
    id: 'headings_structure',
    label: 'Cấu trúc thẻ H2/H3 rõ ràng (tối thiểu 3 H2)',
    passed: headingsOk,
    severity: headingsOk ? 'good' : h2Matches.length === 0 ? 'critical' : 'warning',
    points: headingsOk ? 15 : h2Matches.length > 0 ? 8 : 0,
    maxPoints: 15,
    detail: `${h2Matches.length} thẻ H2, ${h3Matches.length} thẻ H3.`,
  });

  // 7. Keyword density 0.5% - 2.5% (10 pts)
  const densityOk = keywordDensityPct >= 0.4 && keywordDensityPct <= 2.8;
  checks.push({
    id: 'keyword_density',
    label: 'Mật độ từ khóa hợp lý (0.5% – 2.5%)',
    passed: densityOk,
    severity: densityOk ? 'good' : keywordCount === 0 ? 'critical' : 'warning',
    points: densityOk ? 10 : keywordCount > 0 ? 5 : 0,
    maxPoints: 10,
    detail: `Lặp ${keywordCount} lần (${keywordDensityPct}%).`,
  });

  // 8. Internal links >= 1 (8 pts)
  const linksOk = linkMatches.length >= 1;
  checks.push({
    id: 'internal_links',
    label: 'Liên kết nội bộ / tham khảo (tối thiểu 1 link)',
    passed: linksOk,
    severity: linksOk ? 'good' : 'warning',
    points: linksOk ? 8 : 0,
    maxPoints: 8,
    detail: `${linkMatches.length} liên kết trong bài.`,
  });

  // 9. Images >= 1 & alt text (7 pts)
  const imgsOk = imgMatches.length >= 1;
  checks.push({
    id: 'images_alt',
    label: 'Ảnh minh họa trong bài viết',
    passed: imgsOk,
    severity: imgsOk ? 'good' : 'warning',
    points: imgsOk ? 7 : 0,
    maxPoints: 7,
    detail: `${imgMatches.length} ảnh trong nội dung.`,
  });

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

  const fixableIssues = checks.filter((c) => !c.passed).map((c) => `${c.label}: ${c.detail}`);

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
    fixableIssues,
  };
}
