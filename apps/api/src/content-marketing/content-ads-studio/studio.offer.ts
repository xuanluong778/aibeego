import type { StudioFinding, StudioInput } from './studio.types';
export function assessStudioOffer(
  input: StudioInput,
  now = new Date(),
): { usable: boolean; problems: string[]; text: string } {
  const o = input.offer,
    problems: string[] = [];
  const body = [input.headline, input.primaryText, input.description, input.cta].join('\n');
  const mentioned =
    /(?:tặng|giảm giá|miễn phí vận chuyển|mã giảm|voucher|khuyến mãi)/i.test(body) &&
    !/(?:không có|không áp dụng)\s+(?:quà tặng|khuyến mãi|giảm giá)/i.test(body);
  if (o.type === 'none')
    return {
      usable: false,
      problems: mentioned ? ['Ưu đãi trong bài chưa có thông tin xác nhận.'] : [],
      text: '',
    };
  if (!o.confirmed) problems.push('Ưu đãi chưa được người dùng xác nhận.');
  if (!o.description.trim()) problems.push('Cần mô tả chính xác ưu đãi.');
  if (!o.conditions.trim()) problems.push('Cần điều kiện áp dụng ưu đãi.');
  if (o.startsAt && Date.parse(o.startsAt) > now.getTime()) problems.push('Ưu đãi chưa bắt đầu.');
  if (o.endsAt && Date.parse(o.endsAt) <= now.getTime()) problems.push('Ưu đãi đã hết hạn.');
  const rows = [
    o.description,
    o.conditions,
    o.startsAt ? 'Bắt đầu: ' + o.startsAt : '',
    o.endsAt ? 'Kết thúc: ' + o.endsAt : '',
    o.quantity ? 'Số lượng: ' + o.quantity : '',
  ].filter(Boolean);
  return { usable: problems.length === 0, problems, text: problems.length ? '' : rows.join('\n') };
}
function prices(text: string): number[] {
  return [...text.matchAll(/(\d[\d.,]*)\s*(?:₫|vnđ|vnd|đ)(?![a-zA-ZÀ-ỹ])/gi)]
    .map((m) => Number((m[1] || '').replace(/[.,]/g, '')))
    .filter(Number.isFinite);
}
export function studioOfferFindings(input: StudioInput, now = new Date()): StudioFinding[] {
  const out: StudioFinding[] = [],
    audit = assessStudioOffer(input, now);
  if (audit.problems.length) {
    const field = input.primaryText ? 'primaryText' : 'headline',
      text = input[field],
      quote =
        text.match(
          /(?:tặng|giảm giá|miễn phí vận chuyển|mã giảm|voucher|khuyến mãi)[^.!?\n]{0,120}/i,
        )?.[0] || input.offer.description;
    out.push({
      id: 'offer:verification',
      policyId: input.mode === 'meta_ads' ? 'misleading-claims' : 'fraud-privacy',
      severity: 'review',
      title: 'Cần xác minh ưu đãi',
      reason: audit.problems.join(' '),
      suggestion: 'Xác nhận mô tả, điều kiện và thời hạn thật hoặc bỏ ưu đãi khỏi bài.',
      evidence: {
        field,
        quote,
        start: quote && text.includes(quote) ? text.indexOf(quote) : undefined,
        end: quote && text.includes(quote) ? text.indexOf(quote) + quote.length : undefined,
      },
      source: 'rule',
    });
  }
  const adPrices = prices(input.primaryText + '\n' + input.headline),
    landingPrices = prices(input.landingText);
  if (
    input.mode === 'meta_ads' &&
    adPrices.length &&
    landingPrices.length &&
    !adPrices.some((v) => landingPrices.includes(v))
  ) {
    const quote = input.landingText.match(/\d[\d.,]*\s*(?:₫|vnđ|vnd|đ)/i)?.[0] || '';
    out.push({
      id: 'landing:price-mismatch',
      policyId: 'landing-consistency',
      severity: 'high',
      title: 'Giá quảng cáo và trang đích chưa khớp',
      reason:
        'Không tìm thấy giá được nêu trong quảng cáo trong các mức giá đã đọc trên trang đích.',
      suggestion: 'Đối chiếu cùng sản phẩm, biến thể và điều kiện giá trước khi tiếp tục.',
      evidence: {
        field: 'landing',
        quote,
        start: input.landingText.indexOf(quote),
        end: input.landingText.indexOf(quote) + quote.length,
      },
      source: 'rule',
    });
  }
  return out;
}
