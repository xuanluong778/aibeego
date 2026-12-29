/** Pre-draft field assistance: suggestions never create or modify a landing page. */
import { z } from 'zod';
import { LP_INTERNAL_COPY_PATTERN, LP_PLACEHOLDER_PATTERN } from './landing-page-ai-draft';
import { hasUnconfirmedTemplateServiceClaim } from './landing-page-template-claims';
export const LANDING_PAGE_BRIEF_SUGGEST_FIELDS = [
  'description',
  'targetCustomer',
  'painPoint',
  'uspBenefits',
] as const;
export type LandingPageBriefSuggestField = (typeof LANDING_PAGE_BRIEF_SUGGEST_FIELDS)[number];
export const landingPageBriefSuggestInputSchema = z.object({
  field: z.enum(LANDING_PAGE_BRIEF_SUGGEST_FIELDS),
  businessType: z.string().max(80).optional().default(''),
  brandName: z.string().max(120).optional().default(''),
  productService: z.string().max(200).optional().default(''),
  description: z.string().max(2400).optional(),
  targetCustomer: z.string().max(400).optional().default(''),
  painPoint: z.string().max(400).optional().default(''),
  uspBenefits: z.string().max(800).optional().default(''),
  pageGoal: z
    .enum(['lead', 'sales', 'signup', 'consult', 'event', 'booking'])
    .optional()
    .default('lead'),
});
export type LandingPageBriefSuggestInput = z.infer<typeof landingPageBriefSuggestInputSchema>;
export type LandingPageBriefSuggestResponse = {
  field: LandingPageBriefSuggestField;
  options: [string, string, string];
  source: 'ai' | 'fallback';
  warning?: string;
};
export const LANDING_PAGE_BRIEF_SUGGEST_LABELS: Record<LandingPageBriefSuggestField, string> = {
  description: 'Mô tả dịch vụ / sản phẩm',
  targetCustomer: 'Khách hàng mục tiêu',
  painPoint: 'Vấn đề khách hàng cần giải quyết',
  uspBenefits: 'Điểm khác biệt / lợi ích thực tế',
};
export function normalizeLandingPageBriefSuggestInput(raw: unknown): LandingPageBriefSuggestInput {
  const value = landingPageBriefSuggestInputSchema.parse(raw);
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      typeof entry === 'string' ? entry.trim() : '',
    ]),
  ) as LandingPageBriefSuggestInput;
}
export function validateLandingPageBriefSuggestions(
  raw: unknown,
  input: LandingPageBriefSuggestInput,
): [string, string, string] {
  const maximum = input.field === 'description' ? 1200 : input.field === 'uspBenefits' ? 800 : 400;
  const result = z
    .object({ options: z.array(z.string().trim().min(8).max(maximum)).length(3) })
    .strict()
    .parse(raw);
  const normalized = result.options.map((option) => option.toLowerCase().replace(/\s+/g, ' '));
  if (new Set(normalized).size !== 3) throw new Error('BRIEF_SUGGEST_DUPLICATE');
  const facts = [
    input.businessType,
    input.brandName,
    input.productService,
    input.description || '',
    input.targetCustomer,
    input.painPoint,
    input.uspBenefits,
  ]
    .join(' ')
    .toLowerCase();
  for (const option of result.options) {
    if (hasUnconfirmedTemplateServiceClaim(option, facts))
      throw new Error('BRIEF_SUGGEST_UNSUPPORTED_CLAIM');
    if (
      LP_INTERNAL_COPY_PATTERN.test(option) ||
      LP_PLACEHOLDER_PATTERN.test(option) ||
      /<\/?[a-z][^>]*>|https?:\/\//i.test(option)
    )
      throw new Error('BRIEF_SUGGEST_INVALID_TEXT');
    for (const number of option.matchAll(
      /\d[\d.,]*(?:\s*(?:%|₫|đồng|vnđ|vnd|triệu|tỷ|ngày|giờ|năm|sao))?/gi,
    )) {
      if (!facts.includes(number[0].toLowerCase()))
        throw new Error('BRIEF_SUGGEST_UNSUPPORTED_NUMBER');
    }
    for (const claim of option.matchAll(
      /miễn phí|cam kết|đảm bảo|bảo hành|hoàn tiền|chứng nhận|chứng chỉ|hàng đầu|tốt nhất|duy nhất|không đau 100%|đẹp vĩnh viễn|trị dứt điểm|chuẩn y khoa|ISO|FDA/gi,
    )) {
      if (!facts.includes(claim[0].toLowerCase()))
        throw new Error('BRIEF_SUGGEST_UNSUPPORTED_CLAIM');
    }
    if (input.field === 'uspBenefits') {
      for (const capability of option.matchAll(
        /dễ sử dụng|tích hợp|tự động|tiết kiệm|nâng cao|tối ưu|phân chia nhiệm vụ|theo dõi tiến độ/gi,
      )) {
        if (!facts.includes(capability[0].toLowerCase()))
          throw new Error('BRIEF_SUGGEST_UNSUPPORTED_CAPABILITY');
      }
    }
  }
  return result.options as [string, string, string];
}
export function fallbackLandingPageBriefSuggestions(
  input: LandingPageBriefSuggestInput,
): [string, string, string] {
  const product = input.productService.slice(0, 120) || 'dịch vụ đang quan tâm';
  const brand = input.brandName.trim().slice(0, 80);
  const audience = input.targetCustomer.slice(0, 140) || 'khách hàng đang tìm giải pháp phù hợp';
  const digital = /saas|website|agency|seo|phần mềm|online|công nghệ|tự động/i.test(
    `${input.businessType} ${product}`,
  );
  const care =
    /spa|clinic|cosmetics|chăm sóc|sắc đẹp|nha khoa|chân mày|gội đầu|massage|thẩm mỹ|da liễu|triệt lông|phun xăm/i.test(
      `${input.businessType} ${brand} ${product}`,
    );
  const education = /course|coaching|webinar|khóa học|đào tạo/i.test(
    `${input.businessType} ${product}`,
  );
  let options: string[];
  if (input.field === 'description') {
    const place = brand ? ` tại ${brand}` : '';
    const brandHead = brand ? `${brand} giới thiệu` : 'Giới thiệu';
    options = care
      ? [
          `${product}${place} dành cho người yêu vẻ đẹp tự nhiên. Chia sẻ phong cách yêu thích và điều bạn mong muốn thay đổi.`,
          `${brandHead} dịch vụ ${product.toLowerCase()}. Cùng tìm hiểu lựa chọn hài hòa với đường nét và sở thích của bạn.`,
          `Tìm hiểu ${product.toLowerCase()}${place} từ nhu cầu của bạn. Gửi câu hỏi về phương án, chi phí và các lưu ý trước khi lựa chọn.`,
        ]
      : education
        ? [
            `${product}${place}. Gửi nhu cầu để trao đổi về nội dung chương trình, hình thức tham gia và lịch dự kiến.`,
            `${brandHead} ${product.toLowerCase()} dành cho ${audience.toLowerCase()}. Chia sẻ mục tiêu của bạn trước khi đăng ký.`,
            `Tìm hiểu thông tin về ${product.toLowerCase()}${place} và các câu hỏi cần xác nhận trước khi tham gia.`,
          ]
        : [
            `${product}${place} dành cho ${audience.toLowerCase()}. Trao đổi nhu cầu thực tế và các thông tin cần biết trước khi lựa chọn.`,
            `${brandHead} ${product.toLowerCase()}. Gửi yêu cầu để làm rõ phạm vi, chi phí và phương án phù hợp.`,
            `Tìm hiểu chi tiết về ${product.toLowerCase()}${place} và gửi câu hỏi cần trao đổi trước khi quyết định.`,
          ];
  } else if (input.field === 'targetCustomer') {
    options = digital
      ? [
          `Chủ doanh nghiệp nhỏ cần tìm ${product.toLowerCase()} phù hợp với hoạt động kinh doanh.`,
          `Các shop bán hàng online muốn tìm hiểu ${product.toLowerCase()} cho công việc hằng ngày.`,
          `Đội ngũ kinh doanh và vận hành đang cân nhắc ${product.toLowerCase()} theo nhu cầu thực tế.`,
        ]
      : care
        ? [
            `Chị em mong muốn sở hữu vẻ đẹp tự nhiên, hài hòa đường nét riêng khi chọn ${product.toLowerCase()}.`,
            `Khách hàng muốn tìm hiểu phương án ${product.toLowerCase()} hài hòa với phong cách và mong muốn riêng.`,
            `Người bận rộn cần tìm hiểu thời gian và chi phí của ${product.toLowerCase()} trước khi lựa chọn.`,
          ]
        : education
          ? [
              `Người có nhu cầu tìm hiểu ${product.toLowerCase()} để phục vụ mục tiêu học tập.`,
              'Người muốn xem xét nội dung và hình thức tham gia phù hợp với công việc.',
              'Người đang tìm lựa chọn phù hợp với kiến thức hiện có và thời gian tham gia.',
            ]
          : [
              `Khách hàng đang tìm ${product.toLowerCase()} phù hợp với nhu cầu của mình.`,
              `Người muốn tìm hiểu thông tin và chi phí của ${product.toLowerCase()} trước khi quyết định.`,
              `Khách hàng cần trao đổi yêu cầu cụ thể trước khi lựa chọn ${product.toLowerCase()}.`,
            ];
  } else if (input.field === 'painPoint') {
    options = [
      `${audience} khó lựa chọn ${product.toLowerCase()} vì chưa rõ phương án nào phù hợp với nhu cầu.`,
      `Khách hàng mất thời gian so sánh thông tin về ${product.toLowerCase()} nhưng vẫn chưa đủ cơ sở để quyết định.`,
      `Khách hàng cần làm rõ phạm vi, chi phí và cách bắt đầu với ${product.toLowerCase()} trước khi lựa chọn.`,
    ];
  } else if (input.uspBenefits.trim()) {
    const existing = input.uspBenefits.trim();
    options = [existing, `${product}: ${existing}`, `Dành cho ${audience}: ${existing}`];
  } else {
    options = [
      `${product} dành cho ${audience}.`,
      `Tập trung vào nhu cầu ${product.toLowerCase()} của ${audience}.`,
      `Định hướng ${product.toLowerCase()} theo những điều ${audience} đang quan tâm.`,
    ];
  }
  const maximum = input.field === 'description' ? 1200 : input.field === 'uspBenefits' ? 800 : 400;
  return options.map((option) => option.slice(0, maximum)) as [string, string, string];
}
