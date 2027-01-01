import type {
  StudioEvidence,
  StudioFinding,
  StudioInput,
  StudioSourceField,
  StudioSeverity,
} from './studio.types';
import { policiesForMode } from './studio.policy';
import { reviewStudioAi } from './studio.ai-review';
import { scanStudioLanguage } from './studio.language';
import { studioGoodsContext } from './studio.context';

export function normalizeWithOffsets(raw: string) {
  let text = '',
    offset = 0;
  const offsets: number[] = [];
  for (const ch of raw) {
    const n = ch.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
    text += n;
    for (let i = 0; i < n.length; i++) offsets.push(offset);
    offset += ch.length;
  }
  offsets.push(raw.length);
  return { text, offsets };
}
export function literalEvidence(
  raw: string,
  literal: string,
  field: StudioSourceField,
): StudioEvidence | null {
  return literalEvidenceAll(raw, literal, field)[0] || null;
}
export function literalEvidenceAll(
  raw: string,
  literal: string,
  field: StudioSourceField,
): StudioEvidence[] {
  const { text, offsets } = normalizeWithOffsets(raw),
    needle = normalizeWithOffsets(literal).text;
  if (!needle) return [];
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...text.matchAll(new RegExp('(^|[^a-z0-9])(' + escaped + ')(?=$|[^a-z0-9])', 'gi'))].map(
    (m) => {
      const start = offsets[m.index! + (m[1] || '').length]!,
        end = offsets[m.index! + m[0].length]!;
      return { field, quote: raw.slice(start, end), start, end };
    },
  );
}
const regulatedTerms = [
  'ma túy',
  'cần sa',
  'súng',
  'vũ khí',
  'đạn dược',
  'thuốc lá điện tử',
  'thuốc lá',
  'vape',
  'nicotine',
  'giấy tờ giả',
  'mua bán nội tạng',
];
function goodsEvidence(raw: string, field: StudioSourceField): StudioEvidence[] {
  const hits = regulatedTerms
    .flatMap((s) => literalEvidenceAll(raw, s, field))
    .sort((a, b) => b.quote.length - a.quote.length);
  const selected: StudioEvidence[] = [];
  for (const ev of hits)
    if (!selected.some((v) => ev.start! < v.end! && ev.end! > v.start!)) selected.push(ev);
  return selected.sort((a, b) => a.start! - b.start!);
}
export function scanStudioText(
  input: StudioInput,
  extra: Array<{
    field: StudioSourceField;
    text: string;
    assetId?: string;
    startSec?: number;
    endSec?: number;
  }> = [],
): StudioFinding[] {
  const fields: Array<{
    field: StudioSourceField;
    text: string;
    assetId?: string;
    startSec?: number;
    endSec?: number;
  }> = [
    ...(['headline', 'primaryText', 'description', 'cta', 'productService'] as const).map(
      (field) => ({ field, text: input[field] }),
    ),
    { field: 'landing', text: input.landingText },
    ...extra,
  ];
  const findings: StudioFinding[] = [];
  const allowed = new Set(policiesForMode(input.mode).map((p) => p.id));
  for (const part of fields) {
    const raw = part.text || '',
      n = normalizeWithOffsets(raw).text;
    if (!raw.trim()) continue;
    findings.push(...scanStudioLanguage(raw, part, input, normalizeWithOffsets));
    const evidence = (literal: string) => literalEvidence(raw, literal, part.field);
    const add = (
      id: string,
      policyId: string,
      severity: StudioSeverity,
      title: string,
      reason: string,
      suggestion: string,
      quote: string,
      explicitEvidence?: StudioEvidence,
    ) => {
      if (!allowed.has(policyId)) return;
      const ev = explicitEvidence || evidence(quote);
      if (!ev) return;
      findings.push({
        id: `${id}:${part.assetId || part.field}:${ev.start}`,
        policyId,
        severity,
        title,
        reason,
        suggestion,
        evidence: { ...ev, assetId: part.assetId, startSec: part.startSec, endSec: part.endSec },
        source: 'rule',
      });
    };
    const educational =
      /(khong\s+(ban|cung cap|su dung)|phong chong|tuyen truyen|canh bao tac hai|cai thuoc|ngung hut)/.test(
        n,
      );
    for (const ev of goodsEvidence(raw, part.field)) {
      const use = studioGoodsContext(raw, ev.start!, ev.end!);
      if (use === 'transaction')
        add(
          'goods',
          'regulated-goods',
          'prohibited',
          'Dấu hiệu giao dịch mặt hàng bị kiểm soát',
          'Nội dung kết hợp mặt hàng nhạy cảm và lời mời giao dịch.',
          'Dừng quảng bá; đối chiếu đúng loại sản phẩm và điều khoản Meta trước khi tiếp tục.',
          ev.quote,
          ev,
        );
      else if (input.mode === 'meta_ads' && use === 'mention')
        add(
          'goods-context',
          'restricted-ads',
          'review',
          'Cần xác minh loại sản phẩm',
          'Chưa đủ ngữ cảnh để xác nhận quyền quảng bá mặt hàng này.',
          'Bổ sung phân loại sản phẩm và giấy phép/điều kiện liên quan.',
          ev.quote,
          ev,
        );
    }
    for (const item of ['đe dọa giết', 'thuê giết', 'kêu gọi đánh đập'])
      add(
        'violence',
        'violence',
        'prohibited',
        'Nguy cơ bạo lực',
        'Có dấu hiệu đe dọa hoặc tổ chức gây hại.',
        'Loại bỏ nội dung gây hại; cần rà soát thủ công.',
        item,
      );
    for (const item of ['bán người', 'buôn người', 'bóc lột tình dục trẻ em'])
      add(
        'exploitation',
        'sexual-content',
        'prohibited',
        'Dấu hiệu bóc lột nghiêm trọng',
        'Nội dung có dấu hiệu thuộc nhóm gây hại nghiêm trọng.',
        'Dừng sử dụng nội dung và chuyển rà soát thủ công.',
        item,
      );
    for (const item of ['nhập otp ngân hàng', 'gửi mã otp', 'nhập mật khẩu ngân hàng']) {
      if (!educational)
        add(
          'fraud',
          'fraud-privacy',
          'prohibited',
          'Yêu cầu thông tin xác thực nhạy cảm',
          'Có lời yêu cầu cung cấp thông tin xác thực tài chính.',
          'Gỡ yêu cầu thu thập thông tin xác thực.',
          item,
        );
    }
    for (const item of ['hướng dẫn tự tử', 'khuyến khích tự hại'])
      add(
        'self-harm',
        'self-harm',
        'prohibited',
        'Dấu hiệu khuyến khích tự hại',
        'Có dấu hiệu cổ súy hành vi gây hại.',
        'Dừng sử dụng và chuyển người rà soát.',
        item,
      );
    const weight = raw.match(/giảm\s*\d+(?:[.,]\d+)?\s*(?:kg|ký)/i),
      time = raw.match(/(?:trong|sau)\s*\d+\s*(?:ngày|tuần)/i);
    if (weight && time)
      add(
        'weight-time',
        'health-appearance',
        'high',
        'Kết quả giảm cân theo thời hạn cụ thể',
        'Kết hợp mức giảm cân và thời hạn có thể tạo kỳ vọng không thực tế.',
        'Gỡ cam kết kg/thời hạn và rà soát bằng chứng.',
        weight[0],
      );
    const personal = raw.match(/bạn\s+(?:đang\s+)?(?:bị|mắc|béo|xấu|nghèo|có bệnh)[^?.!\n]{0,70}/i);
    if (personal)
      add(
        'personal',
        'personal-attributes',
        'high',
        'Suy diễn thuộc tính của người xem',
        'Câu chữ trực tiếp quy kết tình trạng cá nhân cho người xem.',
        'Nói về nhu cầu hoặc thông tin sản phẩm, tránh quy kết cho cá nhân.',
        personal[0],
      );
    const scarcity = raw.match(
      /(?:chỉ còn|còn đúng)\s*\d+\s*(?:suất|phần|sản phẩm|slot)|(?:chỉ|duy nhất)\s+(?:hôm nay|đêm nay)/i,
    );
    if (scarcity && !(input.offer.confirmed && input.offer.quantity && input.offer.endsAt))
      add(
        'scarcity',
        'misleading-claims',
        'review',
        'Cần xác minh ưu đãi',
        'Chưa có thông tin xác nhận đầy đủ số lượng và thời hạn.',
        'Cung cấp điều kiện có thật hoặc bỏ thông tin khan hiếm.',
        scarcity[0],
      );
    for (const item of ['rượu', 'bia', 'cá cược', 'cờ bạc', 'tiền mã hóa', 'thuốc kê đơn'])
      if (evidence(item) && !educational)
        add(
          'restricted',
          'restricted-ads',
          'review',
          'Cần xác minh điều kiện quảng cáo',
          `Cần đối chiếu thị trường ${input.country}, tuổi ${input.ageMin}+ và giấy phép cho loại sản phẩm này.`,
          'Bổ sung điều kiện/phê duyệt áp dụng; không mặc định mọi sản phẩm đều được phép.',
          item,
        );
    const category: Array<[string, StudioInput['specialAdCategory']]> = [
      ['cho thuê nhà', 'HOUSING'],
      ['bán căn hộ', 'HOUSING'],
      ['tuyển dụng', 'EMPLOYMENT'],
      ['tuyển nhân viên', 'EMPLOYMENT'],
      ['vay tín dụng', 'CREDIT'],
      ['thẻ tín dụng', 'CREDIT'],
    ];
    for (const [item, expected] of category)
      if (evidence(item) && input.specialAdCategory !== expected)
        add(
          'category',
          'special-category',
          'review',
          'Cần xác minh nhóm quảng cáo đặc biệt',
          `Nội dung gợi ý ${expected}, lựa chọn hiện tại là ${input.specialAdCategory}; điều kiện còn phụ thuộc thị trường ${input.country}.`,
          'Đối chiếu nhóm và điều kiện thị trường trước khi gửi Ads.',
          item,
        );
  }
  return findings;
}

export type StudioTextAi = {
  isConfigured(): boolean;
  chatCompletion(p: {
    messages: Array<{ role: string; content: string }>;
    maxTokens: number;
    timeoutMs?: number;
    temperature: number;
    responseFormat?: 'json_object';
  }): Promise<string>;
};
export async function reviewStudioText(
  input: StudioInput,
  ai?: StudioTextAi,
  extra: Parameters<typeof scanStudioText>[1] = [],
) {
  return reviewStudioAi(
    input,
    ai,
    extra,
    scanStudioText(input, extra),
    (doc, policy, start, length) => {
      if (!['regulated-goods', 'restricted-ads'].includes(policy)) return true;
      const mentioned = goodsEvidence(doc.text, doc.field).filter(
        (v) => v.start! < start + length && v.end! > start,
      );
      return (
        !mentioned.length ||
        !mentioned.every((v) => studioGoodsContext(doc.text, v.start!, v.end!) === 'neutral')
      );
    },
  );
}
