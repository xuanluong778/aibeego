import type { ContentBuyingStage } from './content-context';

export const DEMAND_OBJECTION_CATEGORIES = [
  'PRICE_VALUE',
  'SAFETY_SIDE_EFFECT',
  'EFFECTIVENESS_EVIDENCE',
  'SCHEDULE_PROCESS',
  'PROMOTION_OFFER',
  'GENERAL_FAQ',
] as const;

export type DemandObjectionCategory = (typeof DEMAND_OBJECTION_CATEGORIES)[number];

export type DemandGroundingSource = {
  sourceType: 'RAG_KB_DOC' | 'CHATBOT_KB_SOURCE' | 'SALES_PRODUCT' | 'SERVICE';
  sourceId: string;
  title: string;
  excerpt: string;
  url?: string | null;
  priceVnd?: number | null;
  hasPromoInfo?: boolean;
  hasEvidenceInfo?: boolean;
};

export type DemandSupplementGap = {
  kind: 'PRICE' | 'PROMOTION' | 'EVIDENCE';
  marker: string;
  reason: string;
};

export type RedactedDemandCluster = {
  clusterKey: string;
  category: DemandObjectionCategory;
  title: string;
  frequency: number;
  recommendedBuyingStage: ContentBuyingStage;
  sampleQuestions: string[];
  piiRedacted: true;
  matchedSources: DemandGroundingSource[];
  missingSupplements: DemandSupplementGap[];
  needsHumanSupplement: boolean;
};

const PHONE_REGEX = /(?<!\d)(?:\+?84|0)(?:[\s.-]?\d){8,10}(?!\d)/g;
const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const ID_NUMBER_REGEX = /\b\d{9,12}\b/g;
const URL_QUERY_REGEX = /(https?:\/\/[^\s?#]+)\?[^\s#]+/gi;
const SELF_NAME_REGEX =
  /\b(?:em\s+tên|mình\s+tên|tôi\s+tên|anh\s+tên|chị\s+tên|khách\s+tên|họ\s+tên)\s*(?:là|:)?\s*[^\n,.!?]{2,35}/gi;
const ADDRESS_REGEX =
  /(?<=^|[\s,.;:!?()])(?:địa\s*chỉ|nhà\s*(?:em|mình|tôi|anh|chị)\s*ở)\s*(?:là|:)?\s*[^\n.!?]{4,80}/gi;

/**
 * Loại bỏ thông tin cá nhân không cần thiết (SĐT, email, CCCD, tên tự khai, địa chỉ, query URL)
 * trước khi phân tích hoặc sinh nội dung từ hội thoại khách hàng.
 */
export function redactConversationPii(raw: string): string {
  return String(raw ?? '')
    .replace(URL_QUERY_REGEX, '$1')
    .replace(EMAIL_REGEX, '[Email đã ẩn]')
    .replace(PHONE_REGEX, '[SĐT đã ẩn]')
    .replace(ID_NUMBER_REGEX, '[Mã định danh đã ẩn]')
    .replace(SELF_NAME_REGEX, '[Tên khách đã ẩn]')
    .replace(ADDRESS_REGEX, '[Địa chỉ đã ẩn]')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyDemandCategory(text: string): {
  category: DemandObjectionCategory;
  buyingStage: ContentBuyingStage;
} {
  const s = (text || '').toLowerCase();
  if (/ưu đãi|khuyến mãi|giảm giá|voucher|combo|tặng/.test(s)) {
    return { category: 'PROMOTION_OFFER', buyingStage: 'DECISION' };
  }
  if (/giá|bao nhiêu|chi phí|mất mấy tiền|đắt|rẻ|phí/.test(s)) {
    return { category: 'PRICE_VALUE', buyingStage: 'CONSIDERATION' };
  }
  if (/đau|sưng|kiêng|tác dụng phụ|kích ứng|an toàn|bầu|cho con bú|biến chứng/.test(s)) {
    return { category: 'SAFETY_SIDE_EFFECT', buyingStage: 'CONSIDERATION' };
  }
  if (/hiệu quả|hết không|tái phát|bao lâu|feedback|kết quả|chứng nhận|bảo hành/.test(s)) {
    return { category: 'EFFECTIVENESS_EVIDENCE', buyingStage: 'CONSIDERATION' };
  }
  if (/mấy buổi|quy trình|bao lâu xong|mở cửa|đặt lịch|chi nhánh/.test(s)) {
    return { category: 'SCHEDULE_PROCESS', buyingStage: 'DECISION' };
  }
  return { category: 'GENERAL_FAQ', buyingStage: 'AWARENESS' };
}

function defaultClusterTitle(category: DemandObjectionCategory): string {
  switch (category) {
    case 'PRICE_VALUE':
      return 'Giải đáp chi phí & giá trị liệu trình từ câu hỏi khách hàng';
    case 'SAFETY_SIDE_EFFECT':
      return 'Giải đáp mức độ an toàn, kiêng khem & chăm sóc sau thực hiện';
    case 'EFFECTIVENESS_EVIDENCE':
      return 'Bằng chứng hiệu quả, thời gian thấy kết quả & cam kết thực tế';
    case 'SCHEDULE_PROCESS':
      return 'Quy trình thực hiện, thời lượng & hướng dẫn đặt lịch';
    case 'PROMOTION_OFFER':
      return 'Thông tin ưu đãi & điều kiện áp dụng chính thức';
    default:
      return 'Giải đáp thắc mắc phổ biến từ hội thoại khách hàng';
  }
}

function tokenizeKeywords(text: string): string[] {
  return (text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((x) => x.trim())
    .filter((x) => x.length >= 2);
}

export function matchGroundingSources(
  queryText: string,
  allSources: DemandGroundingSource[],
): DemandGroundingSource[] {
  const tokens = Array.from(new Set(tokenizeKeywords(queryText)));
  if (tokens.length === 0) return allSources.slice(0, 3);

  const scored = allSources
    .map((src) => {
      const hay = `${src.title} ${src.excerpt}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      if (
        src.priceVnd != null &&
        /giá|bao nhiêu|chi phí|liệu trình/.test(queryText.toLowerCase())
      ) {
        score += 1;
      }
      return { src, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 5).map((x) => x.src);
}

export function evaluateSourceSupplements(input: {
  category: DemandObjectionCategory;
  questionText: string;
  matchedSources: DemandGroundingSource[];
}): DemandSupplementGap[] {
  const gaps: DemandSupplementGap[] = [];
  const lowerQ = input.questionText.toLowerCase();

  const hasPriceSource = input.matchedSources.some(
    (s) =>
      (s.priceVnd != null && s.priceVnd > 0) ||
      /(?:\d+[.,]?\d*\s*(?:đ|vnd|vnđ|triệu|tr|k\b)|bảng giá)/i.test(s.excerpt),
  );
  const needsPrice = input.category === 'PRICE_VALUE' || /giá|bao nhiêu|chi phí/.test(lowerQ);
  if (needsPrice && !hasPriceSource) {
    gaps.push({
      kind: 'PRICE',
      marker: '[CẦN BỔ SUNG NGUỒN GIÁ]',
      reason: 'Chưa có mức giá xác thực từ danh mục sản phẩm/dịch vụ hoặc tri thức doanh nghiệp.',
    });
  }

  const hasPromoSource = input.matchedSources.some(
    (s) =>
      s.hasPromoInfo ||
      /(?:ưu đãi|khuyến mãi|giảm\s*\d+%|tặng\s+kèm|voucher)/i.test(`${s.title} ${s.excerpt}`),
  );
  const needsPromo =
    input.category === 'PROMOTION_OFFER' || /ưu đãi|khuyến mãi|giảm giá|voucher|tặng/.test(lowerQ);
  if (needsPromo && !hasPromoSource) {
    gaps.push({
      kind: 'PROMOTION',
      marker: '[CẦN BỔ SUNG NGUỒN ƯU ĐÃI]',
      reason:
        'Chưa có chương trình ưu đãi được xác thực trong tri thức/danh mục của tổ chức — không tự bịa khuyến mãi.',
    });
  }

  const hasEvidenceSource = input.matchedSources.some(
    (s) =>
      s.hasEvidenceInfo ||
      /(?:chứng nhận|fda|bộ y tế|feedback|hiệu quả\s*sau|ca\s*thực\s*tế|nghiên cứu|kiểm chứng)/i.test(
        `${s.title} ${s.excerpt}`,
      ),
  );
  const needsEvidence =
    input.category === 'EFFECTIVENESS_EVIDENCE' ||
    input.category === 'SAFETY_SIDE_EFFECT' ||
    /hiệu quả|cam kết|an toàn|chứng nhận|bằng chứng|feedback/.test(lowerQ);
  if (needsEvidence && !hasEvidenceSource) {
    gaps.push({
      kind: 'EVIDENCE',
      marker: '[CẦN BỔ SUNG BẰNG CHỨNG]',
      reason:
        'Thiếu tài liệu kiểm chứng, chứng nhận hoặc ca thực tế có nguồn trong tri thức doanh nghiệp.',
    });
  }

  return gaps;
}

/**
 * Kiểm tra hậu kiểm bản nháp sinh ra: không chứa SĐT/email thô và không bịa giá/ưu đãi/cam kết ngoài nguồn.
 */
export function auditDraftGrounding(input: {
  draftText: string;
  matchedSources: DemandGroundingSource[];
}): {
  sanitizedText: string;
  ungroundedWarnings: DemandSupplementGap[];
} {
  const sanitized = redactConversationPii(input.draftText);
  const warnings: DemandSupplementGap[] = [];
  const sourceBlob = input.matchedSources
    .map((s) => `${s.title} ${s.excerpt} ${s.priceVnd ?? ''}`)
    .join(' ')
    .toLowerCase();

  // Check currency amounts not present in verified sources
  const priceMatches =
    sanitized.match(/\b\d[\d.,]{2,}\s*(?:vnđ|vnd|triệu|đ|k)(?=\s|$|[.,!?;:)])/gi) ?? [];
  for (const pm of priceMatches) {
    const numDigits = pm.replace(/\D/g, '');
    if (numDigits && !sourceBlob.includes(numDigits)) {
      warnings.push({
        kind: 'PRICE',
        marker: '[CẦN BỔ SUNG NGUỒN GIÁ]',
        reason: `Mức giá "${pm}" chưa đối chiếu được với nguồn dữ liệu trong tổ chức.`,
      });
      break;
    }
  }

  if (/(?:giảm\s*\d+%|tặng\s+(?:ngay|thêm|miễn phí)|ưu đãi\s+độc\s+quyền)/i.test(sanitized)) {
    const hasPromoInSrc = /(?:giảm\s*\d+%|tặng|ưu đãi|khuyến mãi)/i.test(sourceBlob);
    if (!hasPromoInSrc) {
      warnings.push({
        kind: 'PROMOTION',
        marker: '[CẦN BỔ SUNG NGUỒN ƯU ĐÃI]',
        reason: 'Nội dung có nhắc ưu đãi/giảm giá nhưng không có nguồn xác thực trong tổ chức.',
      });
    }
  }

  if (/(?:cam kết\s*100%|hết\s*vĩnh\s*viễn|chắc\s*chắn\s*khỏi)/i.test(sanitized)) {
    const hasEv = /(?:cam kết|100%|chứng nhận|fda)/i.test(sourceBlob);
    if (!hasEv) {
      warnings.push({
        kind: 'EVIDENCE',
        marker: '[CẦN BỔ SUNG BẰNG CHỨNG]',
        reason: 'Nội dung có cam kết hiệu quả mạnh nhưng thiếu nguồn kiểm chứng.',
      });
    }
  }

  return { sanitizedText: sanitized, ungroundedWarnings: warnings };
}

export function clusterDemandFromMessages(input: {
  messages: Array<{ message: string; createdAt?: Date | string }>;
  sources: DemandGroundingSource[];
  maxClusters?: number;
}): RedactedDemandCluster[] {
  const buckets = new Map<DemandObjectionCategory, { questions: string[]; count: number }>();

  for (const msg of input.messages) {
    const clean = redactConversationPii(msg.message);
    if (clean.length < 6) continue;
    const { category } = classifyDemandCategory(clean);
    const existing = buckets.get(category) ?? { questions: [], count: 0 };
    existing.count += 1;
    if (existing.questions.length < 3 && !existing.questions.includes(clean)) {
      existing.questions.push(clean);
    }
    buckets.set(category, existing);
  }

  const clusters: RedactedDemandCluster[] = [];
  for (const [category, data] of buckets.entries()) {
    const combinedQ = data.questions.join(' | ');
    const { buyingStage } = classifyDemandCategory(combinedQ);
    const matchedSources = matchGroundingSources(combinedQ, input.sources);
    const missingSupplements = evaluateSourceSupplements({
      category,
      questionText: combinedQ,
      matchedSources,
    });
    clusters.push({
      clusterKey: `demand:${category.toLowerCase()}`,
      category,
      title: defaultClusterTitle(category),
      frequency: data.count,
      recommendedBuyingStage: buyingStage,
      sampleQuestions: data.questions,
      piiRedacted: true,
      matchedSources,
      missingSupplements,
      needsHumanSupplement: missingSupplements.length > 0,
    });
  }

  clusters.sort((a, b) => b.frequency - a.frequency);
  return clusters.slice(0, input.maxClusters ?? 6);
}

export function buildGroundedDemandDraftContent(input: {
  cluster: RedactedDemandCluster;
  productName?: string | null;
}): {
  title: string;
  bodyText: string;
  htmlBody: string;
  videoScript: string;
  emailSubject: string;
  needsHumanSupplement: boolean;
} {
  const prod = input.productName?.trim() || 'dịch vụ của doanh nghiệp';
  const qList = input.cluster.sampleQuestions;
  const leadQ = qList[0] ?? 'Thắc mắc thường gặp từ khách hàng';

  const factLines: string[] = [];
  for (const s of input.cluster.matchedSources.slice(0, 3)) {
    const priceNote =
      s.priceVnd != null && s.priceVnd > 0
        ? ` — Giá tham khảo từ nguồn [${s.title}]: ${Math.round(s.priceVnd).toLocaleString('vi-VN')}đ`
        : '';
    const snippet = s.excerpt ? ` ${s.excerpt.slice(0, 220)}` : '';
    factLines.push(`• [Nguồn: ${s.title}]${priceNote}${snippet ? ` — ${snippet}` : ''}`);
  }

  const gapLines = input.cluster.missingSupplements.map((g) => `• ${g.marker} ${g.reason}`);

  const paragraphs = [
    `Giải đáp thắc mắc phổ biến về ${prod}: "${leadQ}"`,
    '',
    '1) Vấn đề khách hàng thường hỏi:',
    ...qList.map((q) => `- ${q}`),
    '',
    '2) Thông tin đối chiếu từ dữ liệu trong tổ chức:',
    ...(factLines.length > 0
      ? factLines
      : [
          '• Chưa tìm thấy trích đoạn tri thức khớp trực tiếp — cần chuyên viên bổ sung nội dung chi tiết trước khi duyệt.',
        ]),
    ...(gapLines.length > 0
      ? ['', '3) Hạng mục cần bổ sung nguồn trước khi phê duyệt:', ...gapLines]
      : []),
  ];

  const bodyText = redactConversationPii(paragraphs.join('\n'));
  const htmlBody = paragraphs
    .filter((l) => l.length > 0)
    .map((l) => `<p>${redactConversationPii(l)}</p>`)
    .join('\n');

  const videoScript = redactConversationPii(
    [
      `[Hook 5s]: Rất nhiều khách hàng hỏi về ${prod}: "${leadQ}"`,
      `[Nội dung chính]:`,
      ...(factLines.length > 0
        ? factLines
        : [`[CẦN BỔ SUNG THÔNG TIN TỪ NGUỒN CHÍNH THỨC CHO ${prod}]`]),
      ...(gapLines.length > 0 ? ['[Ghi chú kiểm duyệt cho biên tập viên]:', ...gapLines] : []),
    ].join('\n'),
  );

  return {
    title: `${input.cluster.title}${input.productName ? ` — ${input.productName}` : ''}`,
    bodyText,
    htmlBody,
    videoScript,
    emailSubject: `[Nháp giải đáp] ${leadQ.slice(0, 80)}`,
    needsHumanSupplement: input.cluster.missingSupplements.length > 0 || factLines.length === 0,
  };
}
