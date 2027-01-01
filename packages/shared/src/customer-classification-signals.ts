/**
 * Prompt 6.2 — Trích xuất tín hiệu & bằng chứng từ hội thoại tiếng Việt cho contract 6.1.
 *
 * Nguyên tắc bắt buộc:
 * - Tận dụng detectAskPrice hiện có + mở rộng nhận diện phủ định, phân vân có bằng chứng, nhiều sản phẩm.
 * - KHÔNG BAO GIỜ suy ra "Đang phân vân" từ sự im lặng.
 * - Trạng thái mua NEVER suy từ hội thoại (chỉ dùng giao dịch).
 * - Cho phép kết quả chưa xác định ('UNKNOWN') khi câu nói mơ hồ hoặc AI thiếu độ tin cậy/nguồn.
 * - AI chỉ bổ sung suy luận khi có nguồn hội thoại (conversationId), thời gian và confidence >= ngưỡng.
 */

import { detectAskPrice } from './funnel-scoring';
import type {
  ConversationSignalInput,
  CustomerBarrierCode,
  CustomerClassificationEvidence,
  CustomerIntentCode,
} from './customer-classification';

export interface DialogueMessageFact {
  id: string;
  conversationId: string;
  channel: string;
  senderRole: 'user' | 'assistant' | 'staff' | 'bot' | 'customer';
  direction?: 'INBOUND' | 'OUTBOUND';
  message: string;
  occurredAt: string;
}

export interface ProductSignalSummary {
  productRef: string;
  stateHint: 'INQUIRY' | 'PRICE_INQUIRY' | 'HESITATION' | 'DECLINED' | 'BOOKING_OR_PAY';
  lastOccurredAt: string;
  messageId: string;
  excerpt: string;
  confidence: number;
}

export interface ExtractedMessageSignals {
  intents: CustomerIntentCode[];
  barriers: CustomerBarrierCode[];
  isPriceInquiry: boolean;
  isQuoteReply: boolean;
  isHesitation: boolean;
  isDeclined: boolean;
  isUncertain: boolean;
  hesitationNegated: boolean;
  productRefs: string[];
  confidence: number | null;
  rationale: string;
}

export interface AiInferenceSupplement {
  conversationId?: string | null;
  messageId?: string | null;
  occurredAt?: string | null;
  excerpt?: string | null;
  intent?: CustomerIntentCode | string | null;
  barrier?: CustomerBarrierCode | null;
  confidence?: number | null;
  productRef?: string | null;
}

export interface ConversationExtractionResult {
  conversationSignal: ConversationSignalInput;
  productBreakdown: ProductSignalSummary[];
  evidence: CustomerClassificationEvidence[];
  hasUncertainTurns: boolean;
}

const PRICE_NEGATION_RE =
  /(?:không|khỏi|chưa|đừng|thôi)\s*(?:cần\s*)?(?:hỏi|xem|gửi|báo|biết)?\s*giá/i;

const HESITATION_NEGATION_RE =
  /(?:không|chẳng|hết|đừng|đâu\s+có)\s*(?:còn\s*)?(?:phân\s*vân|đắn\s*đo|lưỡng\s*lự|ngần\s*ngại|băn\s*khoăn|suy\s*nghĩ\s*(?:nữa|thêm|gì)|cân\s*nhắc\s*(?:nữa|gì))/i;

const DECLINE_RE =
  /(?:^|\b)(?:thôi\s*(?:nhé|nha|ạ|em|shop|bên|mình|tôi|chị|anh)?\s*(?:không|chắc\s*không)|không\s+(?:mua|lấy|đặt|làm|đăng\s*ký|theo|dùng|lấy\s*nữa|mua\s*nữa|làm\s*nữa)|hủy\s*(?:không|đơn|nhé|nha|đi|giúp)?|huỷ\s*(?:không|đơn|nhé|nha|đi|giúp)?|không\s+có\s+nhu\s+cầu|chưa\s+có\s+nhu\s+cầu|không\s+quan\s+tâm\s*nữa|bỏ\s+qua\s*(?:giúp|nhé|nha)?|chắc\s+không\s+lấy|thôi\s+bên\s+mình\s+không\s+làm|đắt\s+quá\s+không\s+(?:mua|làm)|ko\s+(?:mua|lấy|đặt|làm|cần\s*nữa))\b/i;

const READY_OR_BOOKING_NEGATION_RE =
  /(?:không|chưa)\s*(?:đặt\s*lịch|chốt|thanh\s*toán|chuyển\s*khoản|mua)\s*(?:được|nữa|đâu|nhé|nha)?/i;

const BOOKING_INTENT_RE =
  /(?:đặt\s*lịch|book\s*lịch|hẹn\s*(?:ngày|giờ|tuần|mai|hôm)|giữ\s*chỗ|đăng\s*ký\s*làm|ghé\s*(?:spa|tiệm|cửa\s*hàng|chi\s*nhánh)|qua\s*(?:làm|xem))/i;

const READY_TO_PAY_RE =
  /(?:gửi\s*(?:số\s*tài\s*khoản|stk|mã\s*qr|qr)|chốt\s*(?:đơn|gói|nhé|nha|luôn|đi)|lên\s*đơn|tôi\s*(?:lấy|mua|chốt|đặt)\s*(?:gói|luôn|nhé)|lấy\s*cho\s*(?:chị|anh|em|mình)|thanh\s*toán\s*(?:luôn|ngay|nhé)|chuyển\s*cọc|đặt\s*cọc\s*luôn)/i;

const HESITATION_PHRASES_RE =
  /(?:phân\s*vân|đắn\s*đo|lưỡng\s*lự|băn\s*khoăn|suy\s*nghĩ\s*thêm|suy\s*nghĩ\s*lại|suy\s*nghĩ\s*đã|cân\s*nhắc\s*(?:thêm|lại|giữa)?|để\s*(?:em|anh|chị|mình|tôi)\s*(?:xem\s*(?:lại|thêm)|tính\s*(?:lại|thêm)|hỏi\s*(?:lại|ý\s*kiến)|suy\s*nghĩ|cân\s*nhắc)|hỏi\s*(?:lại\s*)?(?:chồng|vợ|gia\s*đình|người\s*nhà|sếp|bạn)|chưa\s*(?:quyết\s*định|chắc\s*chắn|chốt\s*được)|đợi\s*(?:thêm|xem\s*sao|lương))/i;

const BARRIER_PATTERNS: Array<{ code: CustomerBarrierCode; re: RegExp }> = [
  {
    code: 'PRICE_CONCERN',
    re: /(?:giá\s*(?:hơi\s*)?(?:cao|chát|mắc|đắt)|hơi\s*(?:đắt|mắc|cao|chát)|đắt\s*quá|vượt\s*ngân\s*sách|chưa\s*đủ\s*(?:tiền|kinh\s*phí)|có\s*(?:giảm|bớt|ưu\s*đãi|trả\s*góp)\s*không|chi\s*phí\s*cao)/i,
  },
  {
    code: 'TIME_CONSTRAINT',
    re: /(?:bận\s*(?:quá|công\s*tác|việc)?|chưa\s*(?:sắp\s*xếp|thu\s*xếp)\s*được|chưa\s*rảnh|tuần\s*sau\s*(?:mới|tính|xem)|tháng\s*sau\s*(?:mới|tính|xem)|để\s*(?:hôm|dịp|khi)\s*khác)/i,
  },
  {
    code: 'TRUST_OR_SAFETY',
    re: /(?:có\s*an\s*toàn\s*không|sợ\s*(?:đau|sưng|kích\s*ứng|biến\s*chứng|hỏng)|có\s*hiệu\s*quả\s*(?:thật\s*)?không|bảo\s*hành|cam\s*kết|lo\s*(?:lắng|ngại)|tác\s*dụng\s*phụ)/i,
  },
  {
    code: 'COMPARING_OPTIONS',
    re: /(?:so\s*sánh|bên\s*khác|chỗ\s*khác|đang\s*tham\s*khảo\s*thêm|cân\s*nhắc\s*giữa|phân\s*vân\s*giữa|gói\s*nào\s*(?:tốt|hợp|ổn)\s*hơn|khác\s*gì\s*nhau)/i,
  },
  {
    code: 'PAYMENT_FRICTION',
    re: /(?:không\s*chuyển\s*khoản\s*được|lỗi\s*thanh\s*toán|chưa\s*có\s*thẻ|trả\s*góp\s*sao)/i,
  },
];

const QUOTE_OUTBOUND_RE =
  /(?:\d+(?:[.,]\d+)?\s*(?:k|tr|triệu|nghìn|ngàn|đ|vnđ|vnd|%)|\b(?:bảng\s*giá|báo\s*giá|học\s*phí|chi\s*phí|giá\s*gói|giá\s*ưu\s*đãi|ưu\s*đãi\s*còn)\b)/i;

const ACKNOWLEDGEMENT_ONLY_RE =
  /^(?:dạ|vâng|ok|oke|okay|ừ|uhm|à|ạ|cảm\s*ơn|thanks|thank\s*you|tks|để\s*coi|chào|hi|hello|alo)[\s.!?,~]*$/i;

const PRODUCT_EXTRACT_RES: RegExp[] = [
  /\b(?:gói|dịch\s*vụ|liệu\s*trình|sản\s*phẩm|khóa\s*học|khoá\s*học|combo|mẫu|kem|serum|máy)\s+([^\d,.!?;:\n]{2,36})/gi,
  /\b(trị\s*nám|trị\s*mụn|trẻ\s*hóa\s*da|cấy\s*collagen|triệt\s*lông|giảm\s*béo|gội\s*đầu\s*dưỡng\s*sinh|thiết\s*kế\s*website|chạy\s*ads|seo\s*tổng\s*thể|seo)\b/gi,
];

const STOP_PRODUCT_TAIL_RE =
  /\s+(?:này|đó|kia|giá|bao\s*nhiêu|thế\s*nào|ra\s*sao|không|ko|nhé|nha|ạ|thì|mà|với|còn|như|bên|được|nhỉ).*$/i;

export function extractProductRefsFromText(text: string): string[] {
  const found = new Set<string>();
  const raw = (text || '').trim();
  if (!raw) return [];
  for (const re of PRODUCT_EXTRACT_RES) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw)) !== null) {
      const candidate = (m[1] ?? m[0] ?? '').replace(STOP_PRODUCT_TAIL_RE, '').trim().toLowerCase();
      if (candidate.length >= 2 && candidate.length <= 40) {
        found.add(candidate);
      }
    }
  }
  return Array.from(found);
}

function isInboundMessage(msg: DialogueMessageFact): boolean {
  if (msg.direction === 'INBOUND') return true;
  if (msg.direction === 'OUTBOUND') return false;
  return msg.senderRole === 'user' || msg.senderRole === 'customer';
}

/**
 * Phân tích một câu nhắn tiếng Việt theo quy tắc có kiểm soát phủ định.
 */
export function analyzeVietnameseCustomerMessage(
  text: string,
  sender: 'inbound' | 'outbound' = 'inbound',
): ExtractedMessageSignals {
  const clean = (text || '').trim();
  if (!clean) {
    return {
      intents: ['UNKNOWN'],
      barriers: ['NONE'],
      isPriceInquiry: false,
      isQuoteReply: false,
      isHesitation: false,
      isDeclined: false,
      isUncertain: true,
      hesitationNegated: false,
      productRefs: [],
      confidence: null,
      rationale: 'Tin nhắn rỗng — giữ chưa xác định.',
    };
  }

  if (sender === 'outbound') {
    const isQuoteReply = QUOTE_OUTBOUND_RE.test(clean);
    return {
      intents: [],
      barriers: [],
      isPriceInquiry: false,
      isQuoteReply,
      isHesitation: false,
      isDeclined: false,
      isUncertain: false,
      hesitationNegated: false,
      productRefs: extractProductRefsFromText(clean),
      confidence: isQuoteReply ? 0.85 : null,
      rationale: isQuoteReply
        ? 'Phản hồi outbound có nội dung báo giá.'
        : 'Phản hồi outbound thông thường.',
    };
  }

  const productRefs = extractProductRefsFromText(clean);
  const hesitationNegated = HESITATION_NEGATION_RE.test(clean);
  const priceNegated = PRICE_NEGATION_RE.test(clean);
  const readyNegated = READY_OR_BOOKING_NEGATION_RE.test(clean);
  const explicitDecline = DECLINE_RE.test(clean);

  const barriers: CustomerBarrierCode[] = [];
  for (const pat of BARRIER_PATTERNS) {
    if (pat.re.test(clean)) barriers.push(pat.code);
  }

  const hasHesitationPhrase = HESITATION_PHRASES_RE.test(clean);
  // Phủ định phân vân ("không phân vân nữa, chốt luôn") hoặc phủ định mua hẳn ("thôi không mua đâu") KHÔNG tính là Đang phân vân
  const isHesitation =
    !hesitationNegated && !explicitDecline && (hasHesitationPhrase || barriers.length > 0);

  const isPriceInquiry = !priceNegated && !explicitDecline && detectAskPrice(clean);
  const hasBooking = !readyNegated && !explicitDecline && BOOKING_INTENT_RE.test(clean);
  const hasReadyToPay = !readyNegated && !explicitDecline && READY_TO_PAY_RE.test(clean);

  const intents: CustomerIntentCode[] = [];
  if (explicitDecline && !hasBooking && !hasReadyToPay && !isPriceInquiry) {
    intents.push('DECLINED');
  }
  if (hasReadyToPay) intents.push('READY_TO_PAY');
  if (hasBooking) intents.push('BOOKING_INTENT');
  if (isPriceInquiry) intents.push('PRICE_INQUIRY');
  if (
    barriers.includes('TRUST_OR_SAFETY') ||
    /tư\s*vấn|sản\s*phẩm|dịch\s*vụ|liệu\s*trình/i.test(clean)
  ) {
    if (!explicitDecline || productRefs.length > 0) intents.push('PRODUCT_INQUIRY');
  }

  if (intents.length === 0 && !isHesitation && !explicitDecline) {
    const isAck = ACKNOWLEDGEMENT_ONLY_RE.test(clean);
    return {
      intents: ['UNKNOWN'],
      barriers: ['NONE'],
      isPriceInquiry: false,
      isQuoteReply: false,
      isHesitation: false,
      isDeclined: false,
      isUncertain: true,
      hesitationNegated,
      productRefs,
      confidence: isAck ? 0.25 : 0.35,
      rationale: 'Nội dung hội thoại chưa đủ bằng chứng để kết luận ý định cụ thể (UNKNOWN).',
    };
  }

  const isDeclined =
    explicitDecline && !hasBooking && !hasReadyToPay && !isPriceInquiry && !hasHesitationPhrase;
  const finalIntents = intents.length > 0 ? intents : (['PRODUCT_INQUIRY'] as CustomerIntentCode[]);
  const confidence =
    hasReadyToPay || isDeclined || isPriceInquiry
      ? 0.9
      : hasHesitationPhrase || barriers.length > 0 || hasBooking
        ? 0.85
        : 0.7;

  return {
    intents: finalIntents,
    barriers: barriers.length > 0 ? barriers : ['NONE'],
    isPriceInquiry,
    isQuoteReply: false,
    isHesitation,
    isDeclined,
    isUncertain: false,
    hesitationNegated,
    productRefs,
    confidence,
    rationale: isDeclined
      ? 'Phát hiện câu phủ định/từ chối rõ ràng.'
      : isHesitation
        ? 'Phát hiện bằng chứng do dự hoặc trở ngại cụ thể trong hội thoại.'
        : 'Nhận diện ý định có bằng chứng trực tiếp từ nội dung tin nhắn.',
  };
}

/**
 * Phân tách hội thoại đa lượt (kể cả câu ghép nhiều sản phẩm) thành các đoạn tín hiệu theo sản phẩm/mệnh đề.
 */
function analyzeMultiProductClauses(
  msg: DialogueMessageFact,
): Array<{ productRef: string; signal: ExtractedMessageSignals; text: string }> {
  const parts = (msg.message || '')
    .split(/(?:[;\n]|(?:\s+(?:nhưng|còn|riêng|tuy nhiên)\s+))/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const clauses = parts.length > 1 ? parts : [msg.message];
  return clauses.map((clause) => {
    const signal = analyzeVietnameseCustomerMessage(clause, 'inbound');
    const productRef = signal.productRefs[0] ?? 'chung';
    return { productRef, signal, text: clause };
  });
}

/**
 * Tổng hợp chuỗi tin nhắn của một hội thoại thành ConversationSignalInput + bằng chứng chi tiết + từng sản phẩm.
 */
export function extractConversationSignals(
  messages: DialogueMessageFact[],
  meta: { conversationId: string; channel: string },
): ConversationExtractionResult {
  const sorted = [...messages].sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));

  let lastInboundAt: string | null = null;
  let lastOutboundAt: string | null = null;
  let lastPriceInquiryAt: string | null = null;
  let lastQuoteSentAt: string | null = null;
  let lastQuoteMessageId: string | null = null;
  let lastHesitationAt: string | null = null;
  let lastHesitationMessageId: string | null = null;
  let lastHesitationExcerpt: string | null = null;
  let hesitationConfidence: number | null = null;
  let lastDeclinedAt: string | null = null;
  let lastDeclinedMessageId: string | null = null;
  let lastDeclinedExcerpt: string | null = null;
  let hasUncertainTurns = false;

  const intentsSet = new Set<CustomerIntentCode>();
  const barriersSet = new Set<CustomerBarrierCode>();
  const productRefsSet = new Set<string>();
  const evidence: CustomerClassificationEvidence[] = [];
  const productMap = new Map<string, ProductSignalSummary>();

  for (const msg of sorted) {
    if (!isInboundMessage(msg)) {
      lastOutboundAt = msg.occurredAt;
      const outSig = analyzeVietnameseCustomerMessage(msg.message, 'outbound');
      if (outSig.isQuoteReply && lastPriceInquiryAt) {
        lastQuoteSentAt = msg.occurredAt;
        lastQuoteMessageId = msg.id;
        evidence.push({
          id: `quote:${msg.id}`,
          dimension: 'currentOpportunity',
          kind: 'QUOTE_SENT',
          sourceModule: 'chatbot',
          sourceId: msg.id,
          conversationId: meta.conversationId,
          messageId: msg.id,
          excerpt: msg.message.slice(0, 180),
          occurredAt: msg.occurredAt,
          confidence: outSig.confidence,
        });
      }
      continue;
    }

    lastInboundAt = msg.occurredAt;
    const clauses = analyzeMultiProductClauses(msg);
    let anyActiveIntentInMessage = false;

    for (const clause of clauses) {
      const sig = clause.signal;
      for (const ref of sig.productRefs) productRefsSet.add(ref);
      for (const i of sig.intents) {
        if (i !== 'UNKNOWN') intentsSet.add(i);
      }
      for (const b of sig.barriers) {
        if (b !== 'NONE') barriersSet.add(b);
      }

      if (sig.isUncertain) hasUncertainTurns = true;

      if (sig.hesitationNegated && !sig.isHesitation) {
        // Khách khẳng định không còn phân vân -> xóa hesitation cũ nếu có cùng sản phẩm/chung
        lastHesitationAt = null;
        lastHesitationExcerpt = null;
        lastHesitationMessageId = null;
      }

      if (sig.isDeclined) {
        lastDeclinedAt = msg.occurredAt;
        lastDeclinedMessageId = msg.id;
        lastDeclinedExcerpt = clause.text.slice(0, 180);
        productMap.set(clause.productRef, {
          productRef: clause.productRef,
          stateHint: 'DECLINED',
          lastOccurredAt: msg.occurredAt,
          messageId: msg.id,
          excerpt: clause.text.slice(0, 180),
          confidence: sig.confidence ?? 0.9,
        });
        evidence.push({
          id: `decline:${msg.id}:${clause.productRef}`,
          dimension: 'currentOpportunity',
          kind: 'DECLINE_SIGNAL',
          sourceModule: 'chatbot',
          sourceId: msg.id,
          conversationId: meta.conversationId,
          messageId: msg.id,
          excerpt: clause.text.slice(0, 180),
          productRef: clause.productRef,
          occurredAt: msg.occurredAt,
          confidence: sig.confidence,
        });
        continue;
      }

      if (sig.isPriceInquiry) {
        anyActiveIntentInMessage = true;
        lastPriceInquiryAt = msg.occurredAt;
        productMap.set(clause.productRef, {
          productRef: clause.productRef,
          stateHint: 'PRICE_INQUIRY',
          lastOccurredAt: msg.occurredAt,
          messageId: msg.id,
          excerpt: clause.text.slice(0, 180),
          confidence: sig.confidence ?? 0.9,
        });
        evidence.push({
          id: `price:${msg.id}:${clause.productRef}`,
          dimension: 'intentAndBarrier',
          kind: 'PRICE_INQUIRY',
          sourceModule: 'chatbot',
          sourceId: msg.id,
          conversationId: meta.conversationId,
          messageId: msg.id,
          excerpt: clause.text.slice(0, 180),
          productRef: clause.productRef,
          occurredAt: msg.occurredAt,
          confidence: sig.confidence,
        });
      }

      if (sig.isHesitation) {
        anyActiveIntentInMessage = true;
        lastHesitationAt = msg.occurredAt;
        lastHesitationMessageId = msg.id;
        lastHesitationExcerpt = clause.text.slice(0, 180);
        hesitationConfidence = sig.confidence ?? 0.85;
        productMap.set(clause.productRef, {
          productRef: clause.productRef,
          stateHint: 'HESITATION',
          lastOccurredAt: msg.occurredAt,
          messageId: msg.id,
          excerpt: clause.text.slice(0, 180),
          confidence: sig.confidence ?? 0.85,
        });
        evidence.push({
          id: `hesitation:${msg.id}:${clause.productRef}`,
          dimension: 'currentOpportunity',
          kind: 'HESITATION_SIGNAL',
          sourceModule: 'chatbot',
          sourceId: msg.id,
          conversationId: meta.conversationId,
          messageId: msg.id,
          excerpt: clause.text.slice(0, 180),
          productRef: clause.productRef,
          occurredAt: msg.occurredAt,
          confidence: sig.confidence,
        });
      } else if (sig.intents.includes('BOOKING_INTENT') || sig.intents.includes('READY_TO_PAY')) {
        anyActiveIntentInMessage = true;
        productMap.set(clause.productRef, {
          productRef: clause.productRef,
          stateHint: 'BOOKING_OR_PAY',
          lastOccurredAt: msg.occurredAt,
          messageId: msg.id,
          excerpt: clause.text.slice(0, 180),
          confidence: sig.confidence ?? 0.9,
        });
      } else if (sig.intents.includes('PRODUCT_INQUIRY')) {
        anyActiveIntentInMessage = true;
        if (!productMap.has(clause.productRef)) {
          productMap.set(clause.productRef, {
            productRef: clause.productRef,
            stateHint: 'INQUIRY',
            lastOccurredAt: msg.occurredAt,
            messageId: msg.id,
            excerpt: clause.text.slice(0, 180),
            confidence: sig.confidence ?? 0.7,
          });
        }
      }
    }

    // Hội thoại nhiều sản phẩm: nếu trong cùng tin nhắn hoặc tin nhắn sau khách mở nhu cầu cho sản phẩm mới -> không khóa đóng cơ hội bởi lần từ chối trước đó
    if (
      anyActiveIntentInMessage &&
      lastDeclinedAt &&
      Date.parse(msg.occurredAt) >= Date.parse(lastDeclinedAt)
    ) {
      lastDeclinedAt = null;
      lastDeclinedMessageId = null;
      lastDeclinedExcerpt = null;
    }
  }

  return {
    conversationSignal: {
      conversationId: meta.conversationId,
      channel: meta.channel,
      lastInboundAt,
      lastOutboundAt,
      lastPriceInquiryAt,
      lastQuoteSentAt,
      lastQuoteMessageId,
      lastHesitationAt,
      lastHesitationMessageId,
      lastHesitationExcerpt,
      hesitationConfidence,
      lastDeclinedAt,
      lastDeclinedMessageId,
      lastDeclinedExcerpt,
      detectedIntents: intentsSet.size > 0 ? Array.from(intentsSet) : ['UNKNOWN'],
      detectedBarriers: barriersSet.size > 0 ? Array.from(barriersSet) : ['NONE'],
      productRefs: Array.from(productRefsSet),
    },
    productBreakdown: Array.from(productMap.values()),
    evidence,
    hasUncertainTurns,
  };
}

/**
 * Suy luận AI chỉ được phép bổ sung tín hiệu khi:
 * 1. Có nguồn hội thoại (conversationId), thời gian (occurredAt) và excerpt.
 * 2. Confidence >= minConfidence (mặc định 0.6).
 * 3. Không bao giờ suy trạng thái mua (chỉ dựa giao dịch) và không đè kết quả từ chối (DECLINED).
 */
export function mergeAiInferenceIntoSignals(
  base: ConversationExtractionResult,
  aiSupplements: AiInferenceSupplement[],
  minConfidence = 0.6,
): ConversationExtractionResult {
  const sig = { ...base.conversationSignal };
  const intents = new Set<CustomerIntentCode>(sig.detectedIntents ?? []);
  const barriers = new Set<CustomerBarrierCode>(sig.detectedBarriers ?? []);
  const evidence = [...base.evidence];

  for (const item of aiSupplements) {
    if (!item.conversationId || item.conversationId !== sig.conversationId) continue;
    if (!item.occurredAt || !Number.isFinite(Date.parse(item.occurredAt))) continue;
    if (!item.excerpt?.trim()) continue;
    if (typeof item.confidence !== 'number' || item.confidence < minConfidence) continue;

    // Cấm AI suy luận trạng thái đã mua hoặc ép đóng giao dịch không căn cứ
    const rawIntent = String(item.intent || '').toUpperCase();
    if (rawIntent === 'PURCHASED' || rawIntent === 'PAID' || rawIntent === 'FIRST_TIME_BUYER') {
      continue;
    }

    // Nếu rule đã phát hiện từ chối mới hơn, không để AI đảo ngược
    if (sig.lastDeclinedAt && Date.parse(sig.lastDeclinedAt) > Date.parse(item.occurredAt)) {
      continue;
    }

    if (rawIntent === 'CONSIDERING' || item.barrier) {
      if (
        !sig.lastHesitationAt ||
        Date.parse(item.occurredAt) >= Date.parse(sig.lastHesitationAt)
      ) {
        sig.lastHesitationAt = item.occurredAt;
        sig.lastHesitationMessageId = item.messageId ?? null;
        sig.lastHesitationExcerpt = item.excerpt.slice(0, 180);
        sig.hesitationConfidence = item.confidence;
      }
      if (item.barrier && item.barrier !== 'NONE') barriers.add(item.barrier);
      evidence.push({
        id: `ai-hesitation:${item.messageId ?? item.occurredAt}`,
        dimension: 'currentOpportunity',
        kind: 'HESITATION_SIGNAL',
        sourceModule: 'chatbot',
        sourceId: item.messageId ?? item.conversationId,
        conversationId: item.conversationId,
        messageId: item.messageId ?? null,
        excerpt: item.excerpt.slice(0, 180),
        productRef: item.productRef ?? null,
        occurredAt: item.occurredAt,
        confidence: item.confidence,
      });
    } else if (rawIntent === 'PRICE_INQUIRY') {
      intents.add('PRICE_INQUIRY');
      if (
        !sig.lastPriceInquiryAt ||
        Date.parse(item.occurredAt) > Date.parse(sig.lastPriceInquiryAt)
      ) {
        sig.lastPriceInquiryAt = item.occurredAt;
      }
    } else if (
      rawIntent === 'PRODUCT_INQUIRY' ||
      rawIntent === 'BOOKING_INTENT' ||
      rawIntent === 'READY_TO_PAY' ||
      rawIntent === 'REPEAT_PURCHASE_INTENT' ||
      rawIntent === 'COMPLAINT_OR_SUPPORT'
    ) {
      intents.add(rawIntent as CustomerIntentCode);
    }
  }

  intents.delete('UNKNOWN');
  sig.detectedIntents = intents.size > 0 ? Array.from(intents) : ['UNKNOWN'];
  if (barriers.size > 1) barriers.delete('NONE');
  sig.detectedBarriers = barriers.size > 0 ? Array.from(barriers) : ['NONE'];

  return {
    ...base,
    conversationSignal: sig,
    evidence,
  };
}
