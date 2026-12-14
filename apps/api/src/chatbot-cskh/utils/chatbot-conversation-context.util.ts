import type { ChatbotBot } from '@marketingspa/database';
import { normalizeMessagingPhone } from '@marketingspa/database';
import { extractReadableKbExcerpt } from './chatbot-kb-content.util';

/** Intent hội thoại — dùng cho flow đa lượt */
export type ConversationIntent =
  'GREETING' | 'FAQ' | 'SERVICE_INQUIRY' | 'PRICING' | 'HUMAN_HANDOFF' | 'GENERAL';

export type SlotField = 'phone' | 'name' | 'email' | 'service' | 'need' | 'budget' | 'location';

export interface CollectedFields {
  phone?: string;
  name?: string;
  email?: string;
  service?: string;
  need?: string;
  budget?: string;
  location?: string;
}

export interface ConversationState {
  intent: ConversationIntent;
  collectedFields: CollectedFields;
  missingFields: SlotField[];
  handoffRequested: boolean;
  handoffCompleted: boolean;
  /** SĐT đã được khách cung cấp hợp lệ trong flow handoff — không suy từ CRM/history */
  phoneConfirmed?: boolean;
  currentTopic?: string;
  /** Bot vừa hỏi field nào ở lượt trước */
  lastBotAskedFor?: SlotField;
  updatedAt: string;
}

export interface HistoryMessage {
  role: string;
  message: string;
}

export interface ContextReplyResult {
  reply: string;
  state: ConversationState;
  usedAi: boolean;
  showLead: boolean;
  noData: boolean;
  leadCapture?: {
    phone: string;
    name?: string;
    need?: string;
  };
  humanHandoff?: boolean;
}

const HANDOFF_PATTERNS: RegExp[] = [
  /kết nối.{0,20}chuyên viên/i,
  /gặp.{0,20}(chuyên viên|tư vấn viên|nhân viên|người thật)/i,
  /gọi cho (tôi|em|mình)/i,
  /liên hệ.{0,15}(trực tiếp|cho tôi|với tôi)/i,
  /chuyển.{0,15}chuyên viên/i,
  /nói chuyện với (người|nhân viên|tư vấn)/i,
  /muốn gặp (tư vấn|chuyên viên|nhân viên)/i,
  /cho tôi gặp/i,
  /hỗ trợ trực tiếp/i,
  /cần hỗ trợ trực tiếp/i,
  /tư vấn trực tiếp/i,
  /muốn hỗ trợ trực tiếp/i,
  /liên hệ.{0,10}trực tiếp/i,
  /talk to (human|agent|staff)/i,
];

const SERVICE_PATTERNS: Array<{ key: string; re: RegExp }> = [
  { key: 'thiết kế website', re: /thiết kế website|làm website|tạo website|web site|trang web/i },
  { key: 'SEO', re: /\bseo\b|tối ưu tìm kiếm|top google/i },
  { key: 'quảng cáo', re: /quảng cáo|facebook ads|google ads|chạy ads/i },
  { key: 'đào tạo marketing', re: /đào tạo|khoá học|khóa học|học marketing/i },
  { key: 'branding', re: /branding|nhận diện thương hiệu|logo/i },
];

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

const CAMPAIGN_PREFIX = /^\[Chiến dịch:/;
const SPA_OFFBRAND_RE = /gội đầu|dưỡng sinh|\bspa\b|massage|trị mụn|facial|liệu trình gội/i;
const CONTEXT_USER_TURN_LIMIT = 6;

function getRecentUserMessages(
  history: HistoryMessage[],
  limit = CONTEXT_USER_TURN_LIMIT,
  bot?: ChatbotBot,
): string[] {
  return filterHistoryForAi(history, bot)
    .filter((m) => m.role === 'user')
    .map((m) => m.message.trim())
    .filter(Boolean)
    .slice(-limit);
}

/** Nhu cầu/dịch vụ không thuộc profile bot (vd spa topic trên bot DIGI) */
export function isOffBrandTopic(text: string, bot: ChatbotBot): boolean {
  const t = text.trim();
  if (!t || !SPA_OFFBRAND_RE.test(t)) return false;
  const profile =
    `${bot.mainServices ?? ''} ${bot.industry ?? ''} ${bot.businessName ?? ''} ${bot.botName ?? ''}`.toLowerCase();
  return !SPA_OFFBRAND_RE.test(profile);
}

function isMeaningfulUserTurn(text: string): boolean {
  const t = text.trim();
  if (!t || isPhoneOnlyMessage(t) || isGreetingMessage(t)) return false;
  if (CAMPAIGN_PREFIX.test(t)) return false;
  if (/^INBOX_UI_/i.test(t)) return false;
  if (t.length < 8) return false;
  return true;
}

/** Chủ đề đang active — chỉ từ tin hiện tại + vài lượt user gần nhất, không lấy DB cũ */
export function resolveActiveTopic(
  bot: ChatbotBot,
  userText: string,
  history: HistoryMessage[],
  state?: ConversationState,
): { service?: string; need?: string; topic?: string } {
  const fromCurrent = detectServiceTopic(userText);
  if (fromCurrent) {
    const need = extractNeedFromText(userText, bot);
    return { service: fromCurrent, need, topic: fromCurrent };
  }

  for (const msg of [...getRecentUserMessages(history, CONTEXT_USER_TURN_LIMIT, bot)].reverse()) {
    if (msg === userText.trim()) continue;
    if (!isMeaningfulUserTurn(msg)) continue;
    if (detectAskProvidePhone(msg, bot)) continue;
    if (isOffBrandTopic(msg, bot)) continue;
    const svc = detectServiceTopic(msg);
    if (svc) return { service: svc, need: extractNeedFromText(msg, bot), topic: svc };
    const need = extractNeedFromText(msg, bot);
    if (need && !isOffBrandTopic(need, bot)) {
      return { need };
    }
  }

  const svc = state?.collectedFields.service || state?.currentTopic;
  if (svc && !isOffBrandTopic(svc, bot)) {
    return { service: svc, topic: svc };
  }
  return {};
}

function applyActiveTopic(
  state: ConversationState,
  topic: ReturnType<typeof resolveActiveTopic>,
): ConversationState {
  if (topic.service) {
    state.collectedFields.service = topic.service;
    state.currentTopic = topic.service;
  }
  if (topic.need) {
    state.collectedFields.need = topic.need;
  }
  return state;
}

/** Tin nhắn mới mở chủ đề dịch vụ → reset handoff/need cũ */
function shouldResetSessionForNewTopic(
  userText: string,
  bot: ChatbotBot,
  state: ConversationState,
): boolean {
  if (isGreetingMessage(userText) || isPhoneOnlyMessage(userText)) return false;
  const svc = detectServiceTopic(userText);
  const need = extractNeedFromText(userText);
  if (!svc && !need) return false;
  if (need && isOffBrandTopic(need, bot)) return true;
  const prev = state.collectedFields.need || state.currentTopic || '';
  if (prev && need && prev !== need && !isPhoneOnlyMessage(userText)) return true;
  if (svc && state.currentTopic && state.currentTopic !== svc) return true;
  return Boolean(svc || (need && need.length >= 8));
}

function resetSessionForNewTopic(state: ConversationState): ConversationState {
  return {
    ...state,
    handoffRequested: false,
    handoffCompleted: false,
    phoneConfirmed: false,
    lastBotAskedFor: undefined,
    missingFields: [],
    collectedFields: {
      ...state.collectedFields,
      phone: undefined,
      need: undefined,
      service: undefined,
    },
    currentTopic: undefined,
    intent: 'SERVICE_INQUIRY',
  };
}

export function emptyConversationState(): ConversationState {
  return {
    intent: 'GENERAL',
    collectedFields: {},
    missingFields: [],
    handoffRequested: false,
    handoffCompleted: false,
    phoneConfirmed: false,
    updatedAt: new Date().toISOString(),
  };
}

/** Reset state tạm khi chào / bắt đầu hội thoại mới — không giữ handoff/phone cũ */
export function resetTransientConversationState(
  keep?: Partial<Pick<ConversationState, 'collectedFields'>>,
): ConversationState {
  const name = keep?.collectedFields?.name;
  return {
    ...emptyConversationState(),
    intent: 'GREETING',
    collectedFields: name ? { name } : {},
  };
}

/** SĐT trùng hotline doanh nghiệp — không phải SĐT khách */
export function isBusinessHotlinePhone(phone: string, bot: ChatbotBot): boolean {
  const hotline = bot.hotline?.trim();
  if (!hotline || !phone) return false;
  const a = normalizeMessagingPhone(phone);
  const b = normalizeMessagingPhone(hotline);
  return Boolean(a && b && a === b);
}

export function sanitizeCustomerPhone(
  phone: string | null | undefined,
  bot: ChatbotBot,
): string | null {
  if (!phone?.trim()) return null;
  const normalized = normalizeMessagingPhone(phone);
  if (!normalized || isBusinessHotlinePhone(normalized, bot)) return null;
  return normalized;
}

/** Hội thoại mới: chỉ chào, chưa có lượt user có nghĩa trước đó */
export function isFreshConversationStart(history: HistoryMessage[], currentText: string): boolean {
  if (!isGreetingMessage(currentText)) return false;
  const meaningful = filterHistoryForAi(history)
    .filter((m) => m.role === 'user')
    .filter(
      (m) =>
        m.message.trim() !== currentText.trim() &&
        !isGreetingMessage(m.message) &&
        !isPhoneOnlyMessage(m.message) &&
        isMeaningfulUserTurn(m.message),
    );
  return meaningful.length === 0;
}

export function parseConversationState(raw: unknown): ConversationState {
  if (!raw || typeof raw !== 'object') return emptyConversationState();
  const o = raw as Record<string, unknown>;
  const collected = (o.collectedFields as CollectedFields) ?? {};
  const handoffCompleted = Boolean(o.handoffCompleted);
  const phoneConfirmed =
    Boolean(o.phoneConfirmed) || (handoffCompleted && Boolean(collected.phone));
  return {
    intent: (o.intent as ConversationIntent) ?? 'GENERAL',
    collectedFields: collected,
    missingFields: Array.isArray(o.missingFields) ? (o.missingFields as SlotField[]) : [],
    handoffRequested: Boolean(o.handoffRequested),
    handoffCompleted,
    phoneConfirmed,
    currentTopic: typeof o.currentTopic === 'string' ? o.currentTopic : undefined,
    lastBotAskedFor: o.lastBotAskedFor as SlotField | undefined,
    updatedAt: typeof o.updatedAt === 'string' ? o.updatedAt : new Date().toISOString(),
  };
}

export function serializeConversationState(state: ConversationState): Record<string, unknown> {
  return { ...state, updatedAt: new Date().toISOString() };
}

/** Loại tin system / processing / chiến dịch khỏi context AI */
export function isGreetingMessage(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 60) return false;
  if (
    /^(xin\s*chào(\s+bạn|\s+anh|\s+chị|\s+em)?|chào(\s+bạn|\s+anh|\s+chị|\s+em)?|hello|hi|hey)[\s!.?]*$/i.test(
      t,
    )
  ) {
    return true;
  }
  if (t.length <= 35 && /^(xin\s*chào|chào)\b/i.test(t)) return true;
  return false;
}

/** Trả lời CSKH tập trung theo dịch vụ — không liệt kê lại toàn bộ mainServices */
export function buildFocusedServiceReply(params: {
  bot: ChatbotBot;
  service: string;
  userText: string;
  state?: ConversationState;
  kbExcerpt?: string;
}): string {
  const business = (params.bot.businessName || params.bot.botName || 'chúng tôi').trim();
  const { service, userText, state, kbExcerpt } = params;

  if (service === 'thiết kế website') {
    const hasDetails =
      state?.collectedFields.need &&
      state.collectedFields.need !== userText.trim() &&
      !detectServiceTopic(state.collectedFields.need);
    if (hasDetails) {
      if (kbExcerpt?.trim()) {
        const excerpt = extractReadableKbExcerpt(kbExcerpt, 220);
        if (excerpt) {
          return `Dạ em ghi nhận thông tin website của anh/chị. ${excerpt} Anh/chị muốn em báo giá sơ bộ hay cần thêm tư vấn phần nào ạ?`;
        }
      }
      return `Dạ em ghi nhận rồi ạ. Anh/chị cho em biết thêm ngân sách dự kiến hoặc thời gian muốn triển khai để em tư vấn gói website phù hợp nhé.`;
    }
    return `Dạ em nhận anh/chị cần thiết kế website ạ. Anh/chị cho em biết thêm: website giới thiệu doanh nghiệp hay bán hàng, ngành nghề, và các tính năng cần có (form liên hệ, giỏ hàng, blog...) để em tư vấn sát nhất ạ?`;
  }

  if (service === 'đào tạo SEO') {
    if (kbExcerpt?.trim()) {
      const excerpt = extractReadableKbExcerpt(kbExcerpt, 240);
      if (excerpt) {
        return `Dạ về khóa SEO, ${excerpt} Anh/chị cần em làm rõ thêm phần nào ạ?`;
      }
    }
    if (isKnowledgeQuestion(userText)) {
      return `Dạ em chưa có thông tin chính xác về câu hỏi này trong hệ thống. Anh/chị cho em biết thêm hình thức học (online/offline), hoặc gửi SĐT để chuyên viên ${business} tư vấn chi tiết nhé.`;
    }
    return `Dạ em nhận anh/chị muốn học SEO ạ. Anh/chị cho em biết thêm mục tiêu (tự triển khai hay quản lý team) và kinh nghiệm hiện tại để em gợi ý lộ trình phù hợp nhé.`;
  }

  if (service === 'SEO' && /học|khoá|khóa|đào tạo/i.test(userText)) {
    return `Dạ em nhận anh/chị muốn học SEO ạ. Anh/chị cho em biết thêm mục tiêu và kinh nghiệm hiện tại để em gợi ý khóa học phù hợp nhé.`;
  }

  if (kbExcerpt?.trim()) {
    const excerpt = extractReadableKbExcerpt(kbExcerpt, 200);
    if (excerpt) {
      return `Dạ về ${service}, bên ${business}: ${excerpt} Anh/chị cần em làm rõ thêm phần nào ạ?`;
    }
  }

  return `Dạ em nhận anh/chị quan tâm ${service} ạ. Anh/chị cho em biết thêm mục tiêu và quy mô để em tư vấn cụ thể hơn nhé.`;
}

/** Trả lời CSKH tự nhiên — thay thế fallback cũ "Em ghi nhận nhu cầu..." */
export function buildNaturalCskhReply(params: {
  bot: ChatbotBot;
  userText: string;
  state?: ConversationState;
  kbExcerpt?: string;
}): string {
  const business = (params.bot.businessName || params.bot.botName || 'chúng tôi').trim();
  const state = params.state;

  if (
    state?.handoffCompleted &&
    state.phoneConfirmed &&
    state.collectedFields.phone &&
    isGreetingMessage(params.userText)
  ) {
    return `Dạ chào anh/chị! Em đã chuyển yêu cầu cho chuyên viên ${business}, sẽ liên hệ qua số ${state.collectedFields.phone} sớm ạ.`;
  }

  const service =
    state?.collectedFields.service || state?.currentTopic || detectServiceTopic(params.userText);

  if (service) {
    return buildFocusedServiceReply({
      bot: params.bot,
      service,
      userText: params.userText,
      state,
      kbExcerpt: params.kbExcerpt,
    });
  }

  if (detectPricingIntent(params.userText)) {
    const topic = state?.currentTopic || state?.collectedFields.service;
    if (topic) {
      return `Dạ để báo giá ${topic} sát nhất, anh/chị cho em biết thêm quy mô dự án hoặc yêu cầu cụ thể nhé.`;
    }
    return `Dạ để báo giá sát nhất, anh/chị cho em biết thêm mảng dịch vụ và quy mô dự án nhé.`;
  }

  const services = params.bot.mainServices?.trim();
  if (services) {
    return `Dạ em hỗ trợ ${services} tại ${business}. Anh/chị cần tư vấn mảng nào ạ?`;
  }
  return `Dạ em là trợ lý ${business}. Anh/chị cần hỗ trợ gì ạ?`;
}

export function filterHistoryForAi(history: HistoryMessage[], bot?: ChatbotBot): HistoryMessage[] {
  return history.filter((m) => {
    const msg = m.message?.trim() ?? '';
    if (!msg || msg === '…') return false;
    if (m.role === 'system') return false;
    if (m.message.startsWith('[') && m.message.includes('Chiến dịch:')) return false;
    if (bot && isOffBrandTopic(msg, bot)) return false;
    return true;
  });
}

export function extractPhoneFromText(text: string, bot?: ChatbotBot): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  let candidate: string | null = null;

  if (/^[\d\s+\-.()]{8,18}$/.test(trimmed)) {
    candidate = normalizeMessagingPhone(trimmed);
  } else {
    const patterns = [/(?:\+?84|0)(?:3|5|7|8|9)[\d\s.\-()]{7,12}/g, /\b0\d{9,10}\b/g];
    for (const re of patterns) {
      const matches = trimmed.match(re);
      if (matches?.length) {
        candidate = normalizeMessagingPhone(matches[0]!);
        if (candidate) break;
      }
    }
  }

  if (!candidate) return null;
  if (bot && isBusinessHotlinePhone(candidate, bot)) return null;
  return candidate;
}

export function extractEmailFromText(text: string): string | null {
  const m = text.match(EMAIL_RE);
  return m?.[0]?.toLowerCase() ?? null;
}

export function isPhoneOnlyMessage(text: string, bot?: ChatbotBot): boolean {
  const phone = extractPhoneFromText(text, bot);
  if (!phone) return false;
  const stripped = text
    .replace(/[\d\s+\-.()]/g, '')
    .replace(/đây|nè|nhé|ạ|ok|oke|được|rồi/gi, '')
    .trim();
  return stripped.length <= 2;
}

export function detectHandoffRequest(text: string): boolean {
  const t = text.trim();
  if (!t || isPhoneOnlyMessage(t)) return false;
  return HANDOFF_PATTERNS.some((re) => re.test(t));
}

export function detectServiceTopic(text: string): string | undefined {
  const t = text.trim();
  if (/học|khoá học|khóa học|muốn học|đi học|tự học|khóa/i.test(t) && /\bseo\b/i.test(t)) {
    return 'đào tạo SEO';
  }
  if (
    /học|khoá học|khóa học|muốn học|đào tạo/i.test(t) &&
    /marketing/i.test(t) &&
    !/\bseo\b/i.test(t)
  ) {
    return 'đào tạo marketing';
  }
  for (const { key, re } of SERVICE_PATTERNS) {
    if (re.test(t)) return key;
  }
  return undefined;
}

/** Câu hỏi cần tra KB — gắn với currentTopic khi hỏi tiếp */
export function isKnowledgeQuestion(text: string, bot?: ChatbotBot): boolean {
  const t = text.trim();
  if (!t || isGreetingMessage(t) || isThanksMessage(t)) return false;
  if (detectAskProvidePhone(t, bot) || detectHandoffRequest(t)) return false;
  return (
    /bao nhiêu buổi|mấy buổi|học mấy|dạy mấy|thời lượng|lịch học|buổi học|syllabus|curriculum/i.test(
      t,
    ) ||
    /học online|online không|offline không|học trực tiếp|tại văn phòng|zoom|livestream/i.test(t) ||
    /giá bao nhiêu|bao nhiêu tiền|mấy triệu|chi phí|học phí/i.test(t) ||
    /sếp|sep\b|boss|giám đốc|giam doc|ceo|founder|người đại diện|ai là ai|là ai|chủ công ty/i.test(
      t,
    ) ||
    /giá|quy trình|bao lâu|là gì|như thế nào|gói nào|ưu điểm|tính năng|có không|được không/i.test(
      t,
    ) ||
    t.includes('?')
  );
}

export function isThanksMessage(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 80) return false;
  return /^(cảm ơn|cám ơn|cam on|thanks|thank you|ok em|oke em)\b/i.test(t);
}

export function detectPricingIntent(text: string): boolean {
  return /giá|báo giá|chi phí|phí|cost|price|bao nhiêu tiền/i.test(text);
}

const ASK_PROVIDE_PHONE_RE =
  /(?:có\s*(?:cần|phải)\s*)?(?:để lại|để|gửi|cho)\s*(?:lại\s*)?(?:sđt|sdt|số điện thoại|so dien thoai)|(?:có thể|cần|phải|muốn)\s*(?:để lại|gửi|cho)\s*(?:sđt|sdt|số|số điện thoại)|(?:tôi|em|mình)\s*(?:muốn|sẽ)\s*(?:để lại|gửi|cho)\s*(?:sđt|sdt|số)/i;

export function detectAskProvidePhone(text: string, bot?: ChatbotBot): boolean {
  const t = text.trim();
  if (!t || isGreetingMessage(t)) return false;
  if (extractPhoneFromText(t, bot)) return false;
  return ASK_PROVIDE_PHONE_RE.test(t);
}

export function botAskedForField(botMessage: string): SlotField | undefined {
  const low = botMessage.toLowerCase();
  if (/số điện thoại|\bsdt\b|\bsđt\b|xin số|cho em xin.*số/i.test(low)) return 'phone';
  if (/họ tên|tên anh|tên chị|xin tên/i.test(low)) return 'name';
  if (/email|e-mail/i.test(low)) return 'email';
  if (/ngân sách|budget/i.test(low)) return 'budget';
  if (/khu vực|địa chỉ|ở đâu|tỉnh|thành phố/i.test(low)) return 'location';
  if (/dịch vụ|mảng|lĩnh vực/i.test(low) && /cho em biết|quan tâm/i.test(low)) return 'service';
  return undefined;
}

function lastAssistantMessage(history: HistoryMessage[]): string | undefined {
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i]!;
    if (m.role === 'assistant' && m.message.trim() && m.message !== '…') {
      return m.message;
    }
  }
  return undefined;
}

function extractNeedFromText(text: string, bot?: ChatbotBot): string | undefined {
  const t = text.trim();
  if (!t || isPhoneOnlyMessage(t) || detectHandoffRequest(t)) return undefined;
  if (detectAskProvidePhone(t, bot)) return undefined;
  if (t.length < 8) return undefined;
  if (CAMPAIGN_PREFIX.test(t)) {
    const stripped = t.replace(/^\[Chiến dịch:[^\]]+\]\s*/, '').trim();
    return stripped.length >= 8 ? stripped.slice(0, 200) : undefined;
  }
  return t.length <= 200 ? t : `${t.slice(0, 197)}…`;
}

/** Loại field off-brand / hotline khỏi state lưu DB */
export function sanitizeConversationState(
  state: ConversationState,
  bot?: ChatbotBot,
): ConversationState {
  if (!bot) return state;
  const next = { ...state, collectedFields: { ...state.collectedFields } };

  if (next.currentTopic && isOffBrandTopic(next.currentTopic, bot)) {
    next.currentTopic = undefined;
  }
  if (next.collectedFields.service && isOffBrandTopic(next.collectedFields.service, bot)) {
    next.collectedFields.service = undefined;
  }
  if (next.collectedFields.need && isOffBrandTopic(next.collectedFields.need, bot)) {
    next.collectedFields.need = undefined;
  }
  if (next.collectedFields.phone) {
    const phone = sanitizeCustomerPhone(next.collectedFields.phone, bot);
    if (!phone || !next.phoneConfirmed) {
      next.collectedFields.phone = undefined;
      next.phoneConfirmed = false;
      next.handoffCompleted = false;
      next.handoffRequested = false;
    } else {
      next.collectedFields.phone = phone;
    }
  }
  return next;
}

/** Khôi phục state — chỉ giữ phone đã xác nhận; topic rebuild từ lịch sử gần */
export function buildConversationState(params: {
  history: HistoryMessage[];
  storedState?: unknown;
  visitorPhone?: string | null;
  visitorName?: string | null;
  bot?: ChatbotBot;
  currentUserText?: string;
}): ConversationState {
  const filtered = filterHistoryForAi(params.history, params.bot);
  const currentText = params.currentUserText?.trim() ?? '';

  if (currentText && isGreetingMessage(currentText)) {
    const base = resetTransientConversationState(
      params.visitorName ? { collectedFields: { name: params.visitorName } } : undefined,
    );
    base.intent = 'GREETING';
    return base;
  }

  const parsed = parseConversationState(params.storedState);
  const state: ConversationState = {
    ...parsed,
    collectedFields: {},
    handoffRequested: parsed.phoneConfirmed ? parsed.handoffRequested : false,
    handoffCompleted: parsed.phoneConfirmed ? parsed.handoffCompleted : false,
    lastBotAskedFor: parsed.phoneConfirmed ? parsed.lastBotAskedFor : undefined,
    missingFields: [],
  };

  if (parsed.phoneConfirmed && parsed.collectedFields.phone) {
    const phone = params.bot
      ? sanitizeCustomerPhone(parsed.collectedFields.phone, params.bot)
      : parsed.collectedFields.phone;
    if (phone) state.collectedFields.phone = phone;
    else {
      state.phoneConfirmed = false;
      state.handoffCompleted = false;
      state.handoffRequested = false;
    }
  }
  if (parsed.collectedFields.name) {
    state.collectedFields.name = parsed.collectedFields.name;
  }
  if (params.visitorName && !state.collectedFields.name) {
    state.collectedFields.name = params.visitorName;
  }

  if (params.bot && currentText && shouldResetSessionForNewTopic(currentText, params.bot, parsed)) {
    Object.assign(state, resetSessionForNewTopic(state));
  }

  for (const msg of filtered) {
    if (msg.role !== 'user') continue;
    if (isGreetingMessage(msg.message)) continue;
    if (params.bot && isOffBrandTopic(msg.message, params.bot)) continue;
    const service = detectServiceTopic(msg.message);
    if (service) {
      state.collectedFields.service = service;
      state.currentTopic = service;
      state.intent = 'SERVICE_INQUIRY';
    }
    const need = extractNeedFromText(msg.message, params.bot);
    if (need && !isPhoneOnlyMessage(msg.message)) {
      if (!params.bot || !isOffBrandTopic(need, params.bot)) {
        state.collectedFields.need = need;
      }
    }
    if (detectHandoffRequest(msg.message)) {
      state.handoffRequested = true;
      state.intent = 'HUMAN_HANDOFF';
    }
    if (detectPricingIntent(msg.message)) state.intent = 'PRICING';
  }

  if (params.bot && currentText) {
    const topic = resolveActiveTopic(params.bot, currentText, filtered, state);
    applyActiveTopic(state, topic);
    if (detectServiceTopic(currentText)) state.intent = 'SERVICE_INQUIRY';
  }

  const lastBot = lastAssistantMessage(filtered);
  if (lastBot) {
    const asked = botAskedForField(lastBot);
    if (
      asked === 'phone' &&
      currentText &&
      !isPhoneOnlyMessage(currentText) &&
      !extractPhoneFromText(currentText, params.bot)
    ) {
      state.lastBotAskedFor = undefined;
    } else {
      state.lastBotAskedFor = asked;
    }
  }

  state.missingFields = computeMissingFields(state);
  return params.bot ? sanitizeConversationState(state, params.bot) : state;
}

function computeMissingFields(state: ConversationState): SlotField[] {
  const missing: SlotField[] = [];
  if (state.handoffRequested && !state.collectedFields.phone) missing.push('phone');
  return missing;
}

/** Cập nhật state với tin nhắn user mới nhất */
export function updateStateWithUserMessage(
  state: ConversationState,
  userText: string,
  history: HistoryMessage[],
  bot?: ChatbotBot,
): ConversationState {
  const next: ConversationState = {
    ...state,
    collectedFields: { ...state.collectedFields },
    updatedAt: new Date().toISOString(),
  };

  const lastBot = lastAssistantMessage(filterHistoryForAi(history, bot));
  if (lastBot) next.lastBotAskedFor = botAskedForField(lastBot);

  const phone = extractPhoneFromText(userText, bot);
  const mayAcceptPhone =
    Boolean(phone) &&
    (isPhoneOnlyMessage(userText, bot) ||
      next.lastBotAskedFor === 'phone' ||
      (next.handoffRequested && !next.collectedFields.phone));
  if (mayAcceptPhone && phone) {
    next.collectedFields.phone = phone;
  }

  const email = extractEmailFromText(userText);
  if (email) next.collectedFields.email = email;

  const service = detectServiceTopic(userText);
  if (service) {
    next.collectedFields.service = service;
    next.currentTopic = service;
    if (next.intent === 'GENERAL') next.intent = 'SERVICE_INQUIRY';
  }

  const need = extractNeedFromText(userText, bot);
  if (need && !isPhoneOnlyMessage(userText) && !detectAskProvidePhone(userText, bot)) {
    if (!bot || !isOffBrandTopic(need, bot)) {
      next.collectedFields.need = need;
    }
  }

  if (detectHandoffRequest(userText)) {
    next.handoffRequested = true;
    next.intent = 'HUMAN_HANDOFF';
  } else if (detectPricingIntent(userText)) {
    next.intent = 'PRICING';
  }

  next.missingFields = computeMissingFields(next);
  return next;
}

/** Query RAG kết hợp ngữ cảnh đa lượt — chỉ topic hiện tại, không gộp need cũ */
export function buildContextualRagQuery(
  state: ConversationState,
  userText: string,
  history: HistoryMessage[],
  bot?: ChatbotBot,
): string {
  const parts: string[] = [];
  if (bot) {
    const active = resolveActiveTopic(bot, userText, history, state);
    if (active.service) parts.push(active.service);
    if (active.need && !isOffBrandTopic(active.need, bot)) parts.push(active.need);
  } else {
    if (state.currentTopic) parts.push(state.currentTopic);
    if (state.collectedFields.service) parts.push(state.collectedFields.service);
  }
  parts.push(userText.trim());

  const q = [...new Set(parts.filter(Boolean))].join(' ').slice(0, 500);
  const t = userText.trim();

  if (/sếp|sep\b|boss|giám đốc|ceo|founder|là ai|ai là ai|người đại diện/i.test(t)) {
    return `${q} Lưu Xuân Lượng CEO Founder giám đốc người đại diện`.slice(0, 500);
  }
  if (/bao nhiêu buổi|mấy buổi|học mấy buổi/i.test(t)) {
    return `${q} số buổi thời lượng lịch học hình thức`.slice(0, 500);
  }
  if (/giá|học phí|chi phí|bao nhiêu tiền/i.test(t)) {
    return `${q} học phí giá khóa bảng giá triệu đồng`.slice(0, 500);
  }
  return q;
}

export function buildContextPromptBlock(state: ConversationState, bot?: ChatbotBot): string {
  const lines: string[] = ['=== NGỮ CẢNH HỘI THOẠI (BẮT BUỘC TUÂN THỦ) ==='];
  lines.push(`Intent hiện tại: ${state.intent}`);
  if (state.currentTopic && (!bot || !isOffBrandTopic(state.currentTopic, bot))) {
    lines.push(`Chủ đề đang trao đổi: ${state.currentTopic}`);
  }

  const collected = Object.entries(state.collectedFields)
    .filter(([k, v]) => {
      if (!v) return false;
      if (k === 'phone' && !state.phoneConfirmed) return false;
      if (bot && typeof v === 'string' && isOffBrandTopic(v, bot)) return false;
      return true;
    })
    .map(([k, v]) => `${k}: ${v}`);
  if (collected.length) lines.push(`Đã thu thập: ${collected.join('; ')}`);

  if (state.missingFields.length) {
    lines.push(`Còn thiếu: ${state.missingFields.join(', ')}`);
  }
  if (state.handoffRequested) {
    lines.push('Khách đã yêu cầu gặp chuyên viên.');
  }
  if (state.handoffCompleted) {
    lines.push('Đã chuyển chuyên viên — không hỏi lại SĐT.');
  }

  lines.push(
    'QUY TẮC: Không hỏi lại thông tin đã có. TUYỆT ĐỐI KHÔNG cảm ơn/xác nhận SĐT trừ khi tin NHẮN HIỆN TẠI của khách chứa số điện thoại. Không nhắc dịch vụ spa/gội đầu nếu không có trong DỮ LIỆU.',
  );
  return lines.join('\n');
}

function businessLabel(bot: ChatbotBot): string {
  return (bot.businessName || bot.botName || 'chúng tôi').trim();
}

function handoffTopicLabel(
  state: ConversationState,
  bot: ChatbotBot,
  _userText: string,
  _history: HistoryMessage[],
): string {
  if (state.currentTopic && !isOffBrandTopic(state.currentTopic, bot)) {
    return state.currentTopic;
  }
  if (state.collectedFields.service && !isOffBrandTopic(state.collectedFields.service, bot)) {
    return state.collectedFields.service;
  }
  return 'tư vấn dịch vụ';
}

export function buildAskProvidePhoneReply(
  state: ConversationState,
  bot: ChatbotBot,
  userText: string,
  history: HistoryMessage[],
): string {
  const topic = handoffTopicLabel(state, bot, userText, history);
  return `Dạ được ạ, anh/chị gửi số điện thoại tại đây, em sẽ chuyển cho chuyên viên tư vấn ${topic}.`;
}

export function buildAskPhoneReply(bot: ChatbotBot): string {
  const biz = businessLabel(bot);
  return `Dạ được ạ. Anh/chị cho em xin số điện thoại để chuyên viên ${biz} liên hệ tư vấn nhé.`;
}

export function buildHandoffCompleteReply(
  state: ConversationState,
  bot: ChatbotBot,
  userText = '',
  history: HistoryMessage[] = [],
): string {
  const phone = state.collectedFields.phone!;
  const biz = businessLabel(bot);
  const topic = handoffTopicLabel(state, bot, userText, history);
  return `Dạ em đã ghi nhận số ${phone} và chuyển yêu cầu ${topic} cho chuyên viên ${biz}. Chuyên viên sẽ liên hệ anh/chị sớm ạ.`;
}

function expectingPhone(
  state: ConversationState,
  userText: string,
  phoneInCurrentMessage: boolean,
): boolean {
  if (state.handoffCompleted) return false;
  if (!phoneInCurrentMessage) return false;
  if (isPhoneOnlyMessage(userText)) return true;
  if (state.lastBotAskedFor === 'phone') return true;
  if (state.handoffRequested && state.missingFields.includes('phone')) return true;
  return false;
}

/**
 * Xử lý deterministic trước LLM/RAG — fix phone-as-need và handoff flow.
 * Trả null nếu cần tiếp tục LLM/RAG.
 */
export function resolveContextualReply(params: {
  state: ConversationState;
  bot: ChatbotBot;
  userText: string;
  history: HistoryMessage[];
}): ContextReplyResult | null {
  const { bot, userText, history } = params;
  const text = userText.trim();

  if (isGreetingMessage(text)) return null;

  const phone = extractPhoneFromText(text, bot);
  const expectsPhone = expectingPhone(params.state, text, Boolean(phone));

  let state = updateStateWithUserMessage(params.state, userText, history, bot);

  if (shouldResetSessionForNewTopic(text, bot, params.state)) {
    state = resetSessionForNewTopic(state);
    const topic = resolveActiveTopic(bot, text, history, state);
    applyActiveTopic(state, topic);
    if (detectServiceTopic(text)) state.intent = 'SERVICE_INQUIRY';
  }

  // Khách gửi SĐT hợp lệ trong tin hiện tại → hoàn tất handoff
  if (phone && expectsPhone) {
    state.collectedFields.phone = phone;
    state.phoneConfirmed = true;
    state.handoffRequested = true;
    state.handoffCompleted = true;
    state.intent = 'HUMAN_HANDOFF';
    state.missingFields = [];
    state.lastBotAskedFor = undefined;

    return {
      reply: buildHandoffCompleteReply(state, bot, text, history),
      state,
      usedAi: false,
      showLead: false,
      noData: false,
      leadCapture: {
        phone,
        name: state.collectedFields.name,
        need: handoffTopicLabel(state, bot, text, history),
      },
      humanHandoff: true,
    };
  }

  // Chủ đề/dịch vụ — chỉ cập nhật state, không trả template (RAG/AI xử lý)
  const serviceTopic = detectServiceTopic(text);
  if (serviceTopic && !phone && !detectHandoffRequest(text) && !detectAskProvidePhone(text, bot)) {
    state.intent = 'SERVICE_INQUIRY';
    state.currentTopic = serviceTopic;
    state.collectedFields.service = serviceTopic;
    const need = extractNeedFromText(text, bot);
    if (need && (!bot || !isOffBrandTopic(need, bot))) {
      state.collectedFields.need = need;
    }
  }

  // Khách hỏi có thể để lại SĐT — không gọi RAG, chưa handoff
  if (detectAskProvidePhone(text, bot)) {
    state.intent = 'HUMAN_HANDOFF';
    state.missingFields = ['phone'];
    state.lastBotAskedFor = 'phone';
    return {
      reply: buildAskProvidePhoneReply(state, bot, text, history),
      state,
      usedAi: false,
      showLead: true,
      noData: false,
    };
  }

  // Yêu cầu gặp chuyên viên — chỉ dùng SĐT đã xác nhận trong flow, không lấy CRM cũ
  if (detectHandoffRequest(text)) {
    state.handoffRequested = true;
    state.intent = 'HUMAN_HANDOFF';

    const phoneInMessage = extractPhoneFromText(text, bot);
    if (phoneInMessage && isPhoneOnlyMessage(text)) {
      state.collectedFields.phone = phoneInMessage;
      state.phoneConfirmed = true;
      state.handoffCompleted = true;
      state.missingFields = [];
      return {
        reply: buildHandoffCompleteReply(state, bot, text, history),
        state,
        usedAi: false,
        showLead: false,
        noData: false,
        leadCapture: {
          phone: phoneInMessage,
          name: state.collectedFields.name,
          need: handoffTopicLabel(state, bot, text, history),
        },
        humanHandoff: true,
      };
    }

    if (state.phoneConfirmed && state.collectedFields.phone) {
      state.handoffCompleted = true;
      state.missingFields = [];
      return {
        reply: buildHandoffCompleteReply(state, bot, text, history),
        state,
        usedAi: false,
        showLead: false,
        noData: false,
        leadCapture: {
          phone: state.collectedFields.phone,
          name: state.collectedFields.name,
          need: handoffTopicLabel(state, bot, text, history),
        },
        humanHandoff: true,
      };
    }

    state.missingFields = ['phone'];
    state.lastBotAskedFor = 'phone';
    return {
      reply: buildAskPhoneReply(bot),
      state,
      usedAi: false,
      showLead: true,
      noData: false,
    };
  }

  // Đã handoff xong — khách gửi lại SĐT
  if (state.handoffCompleted && state.phoneConfirmed && isPhoneOnlyMessage(text)) {
    return {
      reply: `Dạ em đã ghi nhận thông tin rồi ạ. Chuyên viên ${businessLabel(bot)} sẽ liên hệ anh/chị qua số ${state.collectedFields.phone} sớm nhé.`,
      state,
      usedAi: false,
      showLead: false,
      noData: false,
    };
  }

  return null;
}

/** Mô tả nhu cầu cho fallback — chủ đề hiện tại, không dùng need cũ off-brand */
export function describeCustomerNeed(
  userText: string,
  state?: ConversationState,
  bot?: ChatbotBot,
  history: HistoryMessage[] = [],
): string {
  if (bot) {
    const active = resolveActiveTopic(bot, userText, history, state);
    if (active.service) return active.service;
    if (active.need && !isOffBrandTopic(active.need, bot)) return active.need.slice(0, 80);
  }
  if (isPhoneOnlyMessage(userText)) {
    return state?.collectedFields.service || state?.currentTopic || 'tư vấn dịch vụ';
  }
  const t = userText.trim();
  return t.length > 80 ? `${t.slice(0, 77)}…` : t;
}
