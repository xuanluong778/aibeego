/** Credit units are product allowances, not a cash balance. See docs/credit-economy-20261122.md. */
export const CREDIT_PRICING = [
  {
    featureCode: 'content_ai.generate',
    name: 'Content AI — tạo nội dung',
    creditCost: 5,
    description:
      'Trừ 1 lần trọn gói khi tạo bài viết/nội dung AI thành công; gợi ý và chỉnh sửa trong Content miễn phí',
    sortOrder: 10,
  },
  {
    featureCode: 'content_ai.suggest',
    name: 'Content AI — gợi ý ngắn',
    creditCost: 0,
    description: 'Miễn phí trong phần Content; không trừ credit khi bấm gợi ý',
    sortOrder: 15,
  },
  {
    featureCode: 'content_ai.image',
    name: 'Tạo ảnh & đồ họa 3D AI',
    creditCost: 80,
    description:
      'Tác vụ tạo ảnh/render 3D tốn tài nguyên GPU cao; chỉ tính trên mỗi ảnh thực tế tạo thành công',
    sortOrder: 20,
  },
  {
    featureCode: 'assistant.chat',
    name: 'Trợ lý AI — chat',
    creditCost: 2,
    description: 'Mỗi lượt trao đổi với Trợ lý AI hoặc trợ lý công việc',
    sortOrder: 30,
  },
  {
    featureCode: 'assistant.write',
    name: 'Trợ lý AI — soạn thảo',
    creditCost: 4,
    description: 'Mỗi lần yêu cầu Trợ lý AI soạn thảo văn bản dài',
    sortOrder: 40,
  },
  {
    featureCode: 'chatbot.reply',
    name: 'Chatbot CSKH',
    creditCost: 1,
    description: 'Mỗi câu trả lời tự động bằng AI; trả lời theo kịch bản/luật không tính credit',
    sortOrder: 50,
  },
  {
    featureCode: 'video.transcribe',
    name: 'Phiên âm video',
    creditCost: 15,
    description:
      'Mỗi phút âm thanh; tính chính xác theo giây, làm tròn credit; không tính trùng đoạn chồng lấn',
    sortOrder: 60,
  },
  {
    featureCode: 'funnel.ai_suggest',
    name: 'Phễu — gợi ý AI',
    creditCost: 5,
    description: 'Trừ 1 lần trọn gói cho mỗi lượt AI phân tích và gợi ý/thiết kế phễu',
    sortOrder: 70,
  },
  {
    featureCode: 'email_ai.subject',
    name: 'Email — gợi ý & nội dung AI',
    creditCost: 1,
    description: 'Mỗi lần AI gợi ý tiêu đề, viết nháp hoặc kiểm tra nội dung email',
    sortOrder: 80,
  },
  {
    featureCode: 'ads_ai.creative',
    name: 'Quảng cáo — creative AI',
    creditCost: 5,
    description: 'Trừ 1 lần trọn gói cho mỗi lượt AI tạo mẫu hoặc phân tích quảng cáo',
    sortOrder: 90,
  },
  {
    featureCode: 'rag.query',
    name: 'Knowledge Base — trả lời AI',
    creditCost: 2,
    description: 'Mỗi lần tổng hợp câu trả lời bằng AI; tìm kiếm dữ liệu thuần túy miễn phí',
    sortOrder: 100,
  },
  {
    featureCode: 'ai.analysis',
    name: 'Phân tích AI',
    creditCost: 3,
    description: 'Trừ 1 lần trọn gói cho mỗi lượt AI phân tích báo cáo hoặc dữ liệu',
    sortOrder: 110,
  },
  {
    featureCode: 'landing_page.inline_ai',
    name: 'Landing Page — gợi ý nhanh AI',
    creditCost: 1,
    description:
      'Mỗi lần bấm gợi ý ô thông tin, gợi ý dàn ý, viết lại chữ hoặc làm mới 1 Section đơn lẻ',
    sortOrder: 120,
  },
  {
    featureCode: 'landing_page.generate',
    name: 'Landing Page — tạo nội dung toàn trang',
    creditCost: 10,
    description:
      'Trừ 1 lần trọn gói cho toàn bộ trang (không nhân theo số Section hay bước sửa nội bộ; bản mẫu dự phòng không trừ credit)',
    sortOrder: 130,
  },
  {
    featureCode: 'ai.vision',
    name: 'Phân tích ảnh bằng AI',
    creditCost: 12,
    description: 'Mỗi ảnh phân tích/đọc nội dung bằng AI thị giác (Vision/OCR), không phải tạo ảnh',
    sortOrder: 140,
  },
  {
    featureCode: 'email.send',
    name: 'Gửi email Marketing',
    creditCost: 1,
    description: 'Mỗi người nhận email marketing; email hệ thống, hóa đơn và OTP không tính credit',
    sortOrder: 150,
  },
] as const;

export function transcriptionCreditAmount(ratePerMinute: number, seconds: number): number {
  if (
    !Number.isFinite(ratePerMinute) ||
    ratePerMinute <= 0 ||
    !Number.isFinite(seconds) ||
    seconds <= 0
  )
    throw new Error('Invalid transcription credit rate/duration');
  return Math.max(1, Math.ceil((ratePerMinute * seconds) / 60));
}

/**
 * Expensive models and extra-long contexts consume proportionally more than 1 basic unit,
 * without over-penalizing fast/economy models or structured JSON max_tokens ceilings.
 */
export function aiCreditUnits(params: {
  model: string;
  inputChars: number;
  maxTokens: number;
  vision?: boolean;
}): number {
  const model = params.model.toLowerCase();
  const multiplier = /mini|nano|flash|haiku|deepseek-chat|deepseek-v3|turbo|lite|small/.test(model)
    ? 1
    : /deepseek-reasoner|deepseek-r1|o1-mini|o3-mini|o4-mini/.test(model)
      ? 2
      : /gpt-4o|gpt-4\.1|claude-.*sonnet|gemini-.*pro/.test(model)
        ? 4
        : 6;
  const effectiveOutputBudget = Math.min(Math.max(1, params.maxTokens), 1500);
  const tokens = Math.ceil(Math.max(0, params.inputChars) / 3) + effectiveOutputBudget;
  return multiplier * Math.max(1, Math.ceil(tokens / 10000));
}

/** Only classifies actual provider calls; ordinary CRUD never consumes AI credit. */
export function creditFeatureForPath(path: string): string {
  path = path.split('?')[0]!.toLowerCase();
  if (/landing-pages/.test(path))
    return /inline|suggest|outline/.test(path) ? 'landing_page.inline_ai' : 'landing_page.generate';
  if (/funnel/.test(path)) return 'funnel.ai_suggest';
  if (/assistant/.test(path)) return 'assistant.chat';
  if (/chatbot/.test(path)) return 'chatbot.reply';
  if (/email-marketing/.test(path)) return 'email_ai.subject';
  if (/ai-ads|ad-performance|ads-manager/.test(path)) return 'ads_ai.creative';
  if (/rag|knowledge/.test(path)) return 'rag.query';
  if (/content-marketing|content-ai|auto-post|marketing-autopilot/.test(path))
    return /\/(?:[^/]*suggest[^/]*|[^/]*titles[^/]*|optimize-cta)\/?$/.test(path)
      ? 'content_ai.suggest'
      : 'content_ai.generate';
  return 'ai.analysis';
}
