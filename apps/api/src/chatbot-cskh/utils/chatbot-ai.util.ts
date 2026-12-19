import type { ChatbotBot } from '@marketingspa/database';
import type { KnowledgeChunk } from '../../rag-kb/knowledge-chunk.types';
import type { RagKbService } from '../../rag-kb/rag-kb.service';
export type { KnowledgeChunk } from '../../rag-kb/knowledge-chunk.types';
import {
  buildContextPromptBlock,
  buildConversationState,
  detectServiceTopic,
  extractPhoneFromText,
  filterHistoryForAi,
  isGreetingMessage,
  isKnowledgeQuestion,
  resetTransientConversationState,
  resolveContextualReply,
  serializeConversationState,
  type ConversationState,
  type HistoryMessage,
} from './chatbot-conversation-context.util';
import {
  looksLikeOffBrandSpaLeak,
  extractReadableKbExcerpt,
  kbExcerptAnswersQuery,
  looksLikeServiceListTemplate,
  isPersonnelQuestion,
  isBuoiCountQuestion,
  isPriceQuestion,
  extractBuoiAnswer,
  extractPriceAnswer,
  extractLeadershipAnswer,
  sanitizeKbAnswerText,
  looksLikeUrlList,
} from './chatbot-kb-content.util';
import { isRepeatedReply } from './chatbot-repetition-guard.util';
import {
  classifyDialogueIntent,
  needsRagRetrieval,
  rewriteRagQuery,
} from './chatbot-dialogue-intent.util';
import { retrieveDialogueKnowledge } from './chatbot-kb.util';
import { guardChatbotOutput } from './chatbot-output-guard.util';
import { composeKnowledgeContext } from './chatbot-rag-pipeline.util';
import { defaultGreeting } from './chatbot-constants';

export type AiEvidenceItem = {
  documentId?: string;
  sourceTitle?: string;
  title?: string;
  excerpt?: string;
  score?: number;
  url?: string;
  updatedAt?: string;
};

export interface AiReplyResult {
  reply: string;
  usedAi: boolean;
  showLead: boolean;
  noData: boolean;
  blockedCode?: string;
  evidence?: AiEvidenceItem[];
  conversationState?: ConversationState;
  leadCapture?: {
    phone: string;
    name?: string;
    need?: string;
  };
  humanHandoff?: boolean;
}

export function detectPromptInjection(text: string): boolean {
  const t = text.toLowerCase();
  return /(?:ignore|bypass|forget)\s+(?:all\s+)?(?:previous|above)\s+instructions|jailbreak|system\s+prompt|bạn\s+là\s+giờ\s+hãy/i.test(
    t,
  );
}

export interface OrgSettings {
  model: string;
  temperature: number;
  systemPrompt?: string | null;
  fallbackReply?: string | null;
}

const QUERY_STOPWORDS = new Set([
  'toi',
  'muon',
  'tu',
  'van',
  'lieu',
  'trinh',
  'cho',
  'em',
  'anh',
  'chi',
  'la',
  'co',
  'khong',
  'duoc',
  'gi',
  'minh',
  'ban',
  'mot',
  'cai',
  've',
  'thi',
  'se',
  'da',
  'dang',
  'rat',
  'nhieu',
  'it',
  'hay',
  'hoac',
  'neu',
  'ma',
  'thoi',
  'nhe',
  'xin',
  'chao',
  'hello',
  'cam',
  'on',
  'xinloi',
  'vui',
  'long',
  'nhu',
  'the',
  'nay',
  'do',
  'va',
  'cua',
  'cac',
  'nhung',
  'khi',
  'noi',
  'voi',
  'muon',
  'can',
  'giup',
  'ho',
  'tro',
]);

function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !QUERY_STOPWORDS.has(t));
}

function tokenMatches(hay: string, token: string): boolean {
  if (token.length < 3) return false;
  const words = hay.split(/[\s,.;:!?()[\]/"'\\-]+/).filter(Boolean);
  for (const w of words) {
    if (w === token) return true;
    if (token.length >= 5 && w.includes(token)) return true;
    if (token.length >= 4 && w.startsWith(token) && w.length <= token.length + 2) return true;
  }
  return false;
}

/** @deprecated Legacy keyword search — runtime dùng RagKbService.searchAsKnowledgeChunks */
export function searchKnowledge(
  sources: Array<{
    id: string;
    title: string;
    sourceType: string;
    content?: string | null;
    url?: string | null;
    status: string;
  }>,
  query: string,
  limit = 5,
): KnowledgeChunk[] {
  const tokens = tokenize(query);
  if (!tokens.length) return [];

  const scored: Array<{ score: number; row: (typeof sources)[number] }> = [];
  for (const row of sources) {
    if (!['ready', 'active'].includes(row.status)) continue;
    const hay = `${row.title} ${row.content ?? ''} ${row.url ?? ''}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    let score = 0;
    for (const t of tokens) {
      if (tokenMatches(hay, t)) score += 2;
      else if (t.length >= 5 && hay.includes(t.slice(0, 4))) score += 1;
    }
    if (score > 0) scored.push({ score, row });
  }

  scored.sort(
    (a, b) => b.score - a.score || (b.row.content?.length ?? 0) - (a.row.content?.length ?? 0),
  );

  return scored.slice(0, limit).map(({ score, row }) => ({
    sourceId: row.id,
    title: row.title,
    sourceType: row.sourceType,
    content: (row.content ?? '').slice(0, 4000),
    score,
  }));
}

/** Gợi ý nội dung gần nhất khi không khớp chính xác — chỉ từ KB thật của bot. */
/** @deprecated — dùng RAG chunks từ RagKbService */
export function findNearestKnowledge(
  sources: Array<{
    id: string;
    title: string;
    sourceType: string;
    content?: string | null;
    status: string;
  }>,
  query: string,
  limit = 2,
): KnowledgeChunk[] {
  const hits = searchKnowledge(sources, query, limit);
  if (hits.length) return hits;

  const active = sources.filter((s) => ['ready', 'active'].includes(s.status));
  return active.slice(0, limit).map((row) => ({
    sourceId: row.id,
    title: row.title,
    sourceType: row.sourceType,
    content: (row.content ?? '').slice(0, 800),
    score: 0,
  }));
}

function botProfileContext(bot: ChatbotBot): string {
  const parts: string[] = [];
  if (bot.businessName) parts.push(`Tên doanh nghiệp: ${bot.businessName}`);
  if (bot.industry) parts.push(`Ngành nghề: ${bot.industry}`);
  if (bot.hotline) parts.push(`Hotline: ${bot.hotline}`);
  if (bot.mainServices) parts.push(`Dịch vụ chính: ${bot.mainServices}`);
  if (bot.websiteUrl) parts.push(`Website: ${bot.websiteUrl}`);
  return parts.join('\n');
}

function isGreetingOnly(text: string): boolean {
  return isGreetingMessage(text);
}

/** Chỉ dùng profile khi hỏi liên hệ hoặc hỏi dịch vụ — cho phép LLM khi KB trống. */
function profileMatchesQuery(profileText: string, query: string): boolean {
  if (!profileText.trim()) return false;
  if (detectServiceTopic(query)) return true;
  const qlow = query.toLowerCase();
  const contactHints = ['liên hệ', 'hotline', 'gọi', 'sđt', 'sdt', 'zalo', 'website', 'địa chỉ'];
  if (contactHints.some((h) => qlow.includes(h))) return true;

  const tokens = tokenize(query);
  const low = profileText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const matches = tokens.filter((t) => tokenMatches(low, t));
  return matches.length >= 2;
}

function shouldShowLead(userText: string, reply: string): boolean {
  const low = `${userText} ${reply}`.toLowerCase();
  return (
    low.includes('chuyên viên') ||
    low.includes('số điện thoại') ||
    low.includes('để lại sđt') ||
    low.includes('để lại sdt') ||
    low.includes('hotline')
  );
}

function knowledgeContext(chunks: KnowledgeChunk[], query?: string): string {
  return composeKnowledgeContext(chunks, query);
}

function finalizeReply(
  reply: string,
  fallbackParams: {
    bot: ChatbotBot;
    userText: string;
    chunks?: KnowledgeChunk[];
    conversationState?: ConversationState;
    history?: HistoryMessage[];
  },
): string {
  if (looksLikeOffBrandSpaLeak(reply)) reply = '';
  if (looksLikeServiceListTemplate(reply)) reply = '';

  let out = reply?.trim() ?? '';
  if (out && fallbackParams.history && isRepeatedReply(out, fallbackParams.history)) {
    const altChunks = (fallbackParams.chunks ?? []).slice(1);
    const synthesized =
      altChunks.length > 0
        ? synthesizeReplyFromKb(
            altChunks,
            fallbackParams.userText,
            fallbackParams.conversationState,
          )
        : synthesizeReplyFromKb(
            fallbackParams.chunks ?? [],
            fallbackParams.userText,
            fallbackParams.conversationState,
          );
    if (synthesized && !isRepeatedReply(synthesized, fallbackParams.history)) out = synthesized;
    else if (synthesized) out = `${synthesized} Anh/chị cần em làm rõ thêm chi tiết nào ạ?`;
  }

  const guarded = guardChatbotOutput(out);
  if (!guarded.blocked && guarded.reply && !looksLikeOffBrandSpaLeak(guarded.reply)) {
    if (!fallbackParams.history || !isRepeatedReply(guarded.reply, fallbackParams.history)) {
      return guarded.reply;
    }
  }

  const topic =
    fallbackParams.conversationState?.currentTopic ||
    fallbackParams.conversationState?.collectedFields?.service;
  const biz = (fallbackParams.bot.businessName || fallbackParams.bot.botName || 'chúng tôi').trim();
  if (topic && extractPhoneFromText(fallbackParams.userText, fallbackParams.bot)) {
    return `Dạ em đã ghi nhận thông tin và chuyển yêu cầu ${topic} cho chuyên viên ${biz}. Chuyên viên sẽ liên hệ anh/chị sớm ạ.`;
  }

  const fromKb = synthesizeReplyFromKb(
    fallbackParams.chunks ?? [],
    fallbackParams.userText,
    fallbackParams.conversationState,
  );
  if (fromKb && (!fallbackParams.history || !isRepeatedReply(fromKb, fallbackParams.history))) {
    const safeKb = guardChatbotOutput(fromKb);
    if (safeKb.reply) return safeKb.reply;
  }

  const fallback = buildContextualNoDataReply(fallbackParams);
  const safeFallback = guardChatbotOutput(fallback);
  if (safeFallback.reply && !looksLikeOffBrandSpaLeak(safeFallback.reply)) {
    if (!fallbackParams.history || !isRepeatedReply(safeFallback.reply, fallbackParams.history)) {
      return safeFallback.reply;
    }
  }
  return `Dạ em chưa có thông tin chi tiết cho câu hỏi này. Anh/chị gửi thêm chi tiết hoặc SĐT để chuyên viên ${biz} hỗ trợ nhé.`;
}

function pickBestKbExcerpt(chunks: KnowledgeChunk[], userText: string, topic?: string): string {
  const query = [topic, userText].filter(Boolean).join(' ');
  if (isBuoiCountQuestion(userText)) {
    for (const ch of chunks) {
      const buoi = extractBuoiAnswer(ch.content, userText, topic);
      if (buoi) return buoi;
    }
    return '';
  }
  if (isPersonnelQuestion(userText)) {
    for (const ch of chunks) {
      const lead = extractLeadershipAnswer(ch.content);
      if (lead) return lead.replace(/^Dạ\s*/, '').replace(/\s*ạ\.?$/, '');
    }
  }
  if (isPriceQuestion(userText)) {
    for (const ch of chunks) {
      const price = extractPriceAnswer(ch.content, userText, topic);
      if (price) return price.replace(/^Dạ\s*/, '').replace(/\s*ạ\.?$/, '');
    }
    return '';
  }
  let best = '';
  let bestScore = -Infinity;
  for (const ch of chunks) {
    const excerpt = extractReadableKbExcerpt(ch.content, 320, query);
    if (!excerpt || looksLikeUrlList(excerpt)) continue;
    const hay = excerpt
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    let score = ch.score ?? 0;
    for (const t of tokenize(userText)) {
      if (hay.includes(t)) score += 2;
    }
    if (topic) {
      for (const t of tokenize(topic)) {
        if (hay.includes(t)) score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = excerpt;
    }
  }
  return sanitizeKbAnswerText(best);
}

function synthesizeReplyFromKb(
  chunks: KnowledgeChunk[],
  userText: string,
  state?: ConversationState,
): string {
  if (!chunks.length) return '';
  const topic =
    state?.currentTopic || state?.collectedFields?.service || detectServiceTopic(userText);
  const q = userText.trim().replace(/\?+$/, '');

  if (isPersonnelQuestion(q)) {
    for (const ch of chunks) {
      const lead = extractLeadershipAnswer(ch.content);
      if (lead) return lead;
    }
    return '';
  }

  if (isBuoiCountQuestion(q)) {
    for (const ch of chunks) {
      const buoi = extractBuoiAnswer(ch.content, q, topic);
      if (buoi) return `Dạ ${buoi} ạ.`;
    }
    return '';
  }

  if (isPriceQuestion(q)) {
    for (const ch of chunks) {
      const price = extractPriceAnswer(ch.content, q, topic);
      if (price) return price;
    }
    return '';
  }

  const excerpt = pickBestKbExcerpt(chunks, userText, topic);
  if (!excerpt || !kbExcerptAnswersQuery(excerpt, userText)) return '';

  if (/online|offline|trực tiếp|zoom/i.test(q)) {
    return topic
      ? `Dạ về hình thức học ${topic}, ${excerpt} ạ.`
      : `Dạ về hình thức học, ${excerpt} ạ.`;
  }
  if (/quy trình|bao lâu|triển khai/i.test(q)) {
    return topic ? `Dạ về ${topic}, ${excerpt} ạ.` : `Dạ ${excerpt} ạ.`;
  }
  if (topic) {
    return `Dạ về ${topic}, ${excerpt} Anh/chị muốn hỏi thêm phần nào ạ?`;
  }
  return `Dạ ${excerpt} Anh/chị cần em giải thích thêm phần nào ạ?`;
}

/** Fallback theo câu hỏi hiện tại — không liệt kê toàn bộ dịch vụ */
export function buildContextualNoDataReply(params: {
  bot: ChatbotBot;
  userText: string;
  chunks?: KnowledgeChunk[];
  conversationState?: ConversationState;
}): string {
  const biz = (params.bot.businessName || params.bot.botName || 'chúng tôi').trim();
  const topic =
    params.conversationState?.currentTopic ||
    params.conversationState?.collectedFields?.service ||
    detectServiceTopic(params.userText);
  const q = params.userText.trim();

  const fromKb = synthesizeReplyFromKb(params.chunks ?? [], q, params.conversationState);
  if (fromKb) return fromKb;

  if (isPersonnelQuestion(q)) {
    return `Dạ em chưa có thông tin chi tiết về ban lãnh đạo trong hệ thống. Anh/chị gửi SĐT để chuyên viên ${biz} hỗ trợ trực tiếp nhé.`;
  }

  if (topic && isKnowledgeQuestion(q, params.bot)) {
    const detail = isBuoiCountQuestion(q)
      ? 'số buổi'
      : isPriceQuestion(q)
        ? 'học phí'
        : /online|offline/i.test(q)
          ? 'hình thức học'
          : q.slice(0, 50);
    return `Dạ về ${topic}, em chưa có thông tin chi tiết về ${detail} trong hệ thống. Anh/chị gửi SĐT hoặc mô tả thêm để chuyên viên ${biz} tư vấn trực tiếp nhé.`;
  }
  if (topic) {
    return `Dạ em ghi nhận anh/chị quan tâm ${topic}. Anh/chị muốn hỏi thêm về giá, quy trình hay hình thức triển khai ạ?`;
  }
  return `Dạ em hỗ trợ ${biz}. Anh/chị đang quan tâm website, SEO, quảng cáo hay đào tạo ạ?`;
}

/** @deprecated — dùng buildContextualNoDataReply */
export function buildSmartFallback(params: {
  bot: ChatbotBot;
  userText: string;
  chunks?: KnowledgeChunk[];
  conversationState?: ConversationState;
}): string {
  return buildContextualNoDataReply(params);
}

function buildSystemPrompt(
  bot: ChatbotBot,
  knowledgeText: string,
  profileText: string,
  customPrompt: string,
  contextBlock?: string,
): string {
  const business = (bot.businessName || bot.botName || 'doanh nghiệp').trim();
  const industry = bot.industry?.trim();
  const dataBlock =
    [
      profileText && `=== THÔNG TIN DOANH NGHIỆP ===\n${profileText}`,
      knowledgeText && `=== NGUỒN DỮ LIỆU (CHỈ ĐƯỢC DÙNG PHẦN NÀY) ===\n${knowledgeText}`,
    ]
      .filter(Boolean)
      .join('\n\n') || '(Chưa có dữ liệu tri thức — không được mô tả dịch vụ cụ thể)';

  let base = `Bạn là nhân viên CSKH của ${business}.
QUY TẮC BẮT BUỘC:
- CHỈ trả lời dựa trên DỮ LIỆU bên dưới. TUYỆT ĐỐI không bịa dịch vụ, giá, ưu đãi, chính sách.
- KHÔNG đề cập dịch vụ/sản phẩm không có trong DỮ LIỆU hoặc profile doanh nghiệp.
- CHỈ tư vấn đúng ngành nghề, sản phẩm và dịch vụ của ${business}${industry ? ` (${industry})` : ''} theo DỮ LIỆU bên dưới — tuyệt đối không tự suy diễn sang ngành khác.
- Trả lời ngắn gọn 2-4 câu, tiếng Việt tự nhiên như nhân viên CSKH thật.
- CHỈ tư vấn về chủ đề khách đang hỏi (currentTopic) — KHÔNG liệt kê lại toàn bộ dịch vụ.
- Trả lời TRỰC TIẾP câu hỏi hiện tại của khách — không trả lại cùng một câu/template ở hai lượt liên tiếp.
- Tổng hợp câu trả lời tự nhiên từ DỮ LIỆU — không copy nguyên văn tài liệu, không trả metadata.
- Nếu thiếu thông tin chính xác: hỏi thêm 1 câu làm rõ, gợi ý chủ đề gần nhất CÓ trong DỮ LIỆU — KHÔNG nói "chưa có đủ thông tin" cụt.
${industry ? `- Ngành/lĩnh vực: ${industry}.` : ''}

${contextBlock ? `${contextBlock}\n\n` : ''}DỮ LIỆU:
${dataBlock}`;

  if (customPrompt?.trim()) {
    base += `\n\nHƯỚNG DẪN BỔ SUNG (không được mâu thuẫn quy tắc trên):\n${customPrompt.slice(0, 1500)}`;
  }
  return base;
}

function fallbackReplyFromKnowledge(
  chunks: KnowledgeChunk[],
  bot: ChatbotBot,
  userText: string,
  conversationState?: ConversationState,
): string {
  return buildContextualNoDataReply({ bot, userText, chunks, conversationState });
}

function looksLikeFalsePhoneConfirmation(reply: string, userText: string): boolean {
  if (extractPhoneFromText(userText)) return false;
  return /cảm ơn.*(số điện thoại|sdt|sđt)|đã cung cấp số|đã nhận số|thank.*phone/i.test(reply);
}

export async function generateAiReply(params: {
  bot: ChatbotBot;
  userText: string;
  chunks?: KnowledgeChunk[];
  history: Array<{ role: string; message: string }>;
  settings: OrgSettings;
  usageAllowed: boolean;
  conversationState?: unknown;
  visitorPhone?: string | null;
  visitorName?: string | null;
  organizationId?: string;
  ragKb?: RagKbService;
  openAiChat?: (input: {
    model: string;
    systemPrompt: string;
    history: Array<{ role: string; content: string }>;
    userText: string;
    temperature: number;
  }) => Promise<string>;
  maxRetries?: number;
}): Promise<AiReplyResult> {
  const { bot, userText, history, settings, usageAllowed, openAiChat, ragKb, organizationId } =
    params;
  const maxRetries = Math.min(2, Math.max(0, params.maxRetries ?? 0));
  const text = userText.trim();

  const filteredHistory = filterHistoryForAi(history as HistoryMessage[], bot);
  let conversationState = buildConversationState({
    history: filteredHistory,
    storedState: params.conversationState,
    visitorPhone: params.visitorPhone,
    visitorName: params.visitorName,
    bot,
    currentUserText: text,
  });

  const guardBase = {
    bot,
    userText: text,
    conversationState,
    history: filteredHistory,
  };

  if (isGreetingOnly(text)) {
    const greet =
      bot.greeting?.trim() ||
      defaultGreeting(bot.botName, bot.businessName ?? '', bot.consultationTone);
    return {
      reply: finalizeReply(greet, guardBase),
      usedAi: false,
      showLead: false,
      noData: false,
      conversationState: resetTransientConversationState(
        params.visitorName ? { collectedFields: { name: params.visitorName } } : undefined,
      ),
    };
  }

  const contextual = resolveContextualReply({
    state: conversationState,
    bot,
    userText: text,
    history: filteredHistory,
  });
  if (contextual) {
    return {
      reply: finalizeReply(contextual.reply, { ...guardBase, conversationState: contextual.state }),
      usedAi: contextual.usedAi,
      showLead: contextual.showLead,
      noData: contextual.noData,
      conversationState: contextual.state,
      leadCapture: contextual.leadCapture,
      humanHandoff: contextual.humanHandoff,
    };
  }

  conversationState = buildConversationState({
    history: filteredHistory,
    storedState: serializeConversationState(conversationState),
    visitorPhone: params.visitorPhone,
    visitorName: params.visitorName,
    bot,
    currentUserText: text,
  });

  const intent = classifyDialogueIntent(text, conversationState, bot);
  conversationState.intent =
    intent === 'ASK_PROVIDE_PHONE' || intent === 'PROVIDE_PHONE'
      ? 'HUMAN_HANDOFF'
      : (intent as ConversationState['intent']);

  let chunks = params.chunks ?? [];
  const shouldRag = needsRagRetrieval(text, intent, conversationState);
  if (shouldRag && ragKb && organizationId) {
    const ragQuery = rewriteRagQuery(conversationState, text, bot, filteredHistory);
    chunks = await retrieveDialogueKnowledge(ragKb, organizationId, bot, ragQuery);
  } else if (!shouldRag) {
    chunks = [];
  }

  const profileText = botProfileContext(bot);
  const hasKnowledge = chunks.length > 0;
  const ragQuery = rewriteRagQuery(conversationState, text, bot, filteredHistory);
  const profileOnly = !hasKnowledge && profileMatchesQuery(profileText, ragQuery);

  const hasTopic = Boolean(conversationState.currentTopic || detectServiceTopic(text));
  const canUseLlm = usageAllowed && Boolean(openAiChat);

  // Câu hỏi KB cụ thể — ưu tiên trả lời từ RAG trước LLM (tránh template LLM)
  if (isKnowledgeQuestion(text, bot) && hasKnowledge) {
    const kbFirst = synthesizeReplyFromKb(chunks, text, conversationState);
    if (kbFirst) {
      return {
        reply: finalizeReply(kbFirst, { ...guardBase, conversationState, chunks }),
        usedAi: false,
        showLead: shouldShowLead(text, kbFirst),
        noData: false,
        conversationState,
      };
    }
    if (isPersonnelQuestion(text) || isBuoiCountQuestion(text) || isPriceQuestion(text)) {
      const noDataReply = buildContextualNoDataReply({
        bot,
        userText: text,
        chunks,
        conversationState,
      });
      return {
        reply: finalizeReply(noDataReply, { ...guardBase, conversationState, chunks }),
        usedAi: false,
        showLead: shouldShowLead(text, noDataReply),
        noData: true,
        conversationState,
      };
    }
  }

  // Câu hỏi thực tế — không cho LLM suy diễn khi KB không có câu trả lời khớp
  if (
    isKnowledgeQuestion(text, bot) &&
    (isPersonnelQuestion(text) || isBuoiCountQuestion(text) || isPriceQuestion(text))
  ) {
    const kbTry = synthesizeReplyFromKb(chunks, text, conversationState);
    if (kbTry) {
      return {
        reply: finalizeReply(kbTry, { ...guardBase, conversationState, chunks }),
        usedAi: false,
        showLead: shouldShowLead(text, kbTry),
        noData: false,
        conversationState,
      };
    }
    const noDataReply = buildContextualNoDataReply({
      bot,
      userText: text,
      chunks,
      conversationState,
    });
    return {
      reply: finalizeReply(noDataReply, { ...guardBase, conversationState, chunks }),
      usedAi: false,
      showLead: shouldShowLead(text, noDataReply),
      noData: true,
      conversationState,
    };
  }

  if (!canUseLlm && !hasKnowledge && !profileOnly && !hasTopic) {
    const reply = buildContextualNoDataReply({
      bot,
      userText: text,
      chunks,
      conversationState,
    });
    return {
      reply: finalizeReply(reply, { ...guardBase, conversationState, chunks }),
      usedAi: false,
      showLead: true,
      noData: true,
      conversationState,
    };
  }

  if (!usageAllowed) {
    const reply = hasKnowledge
      ? synthesizeReplyFromKb(chunks, text, conversationState)
      : buildContextualNoDataReply({ bot, userText: text, chunks, conversationState });
    return {
      reply: finalizeReply(reply, { ...guardBase, conversationState, chunks }),
      usedAi: false,
      showLead: true,
      noData: !hasKnowledge,
      blockedCode: 'limit_exceeded',
      conversationState,
    };
  }

  if (!canUseLlm) {
    const reply = hasKnowledge
      ? synthesizeReplyFromKb(chunks, text, conversationState)
      : buildContextualNoDataReply({ bot, userText: text, chunks, conversationState });
    return {
      reply: finalizeReply(reply, { ...guardBase, conversationState, chunks }),
      usedAi: false,
      showLead: shouldShowLead(text, reply),
      noData: !hasKnowledge,
      blockedCode: 'llm_unavailable',
      conversationState,
    };
  }

  const knowledgeText = knowledgeContext(chunks, ragQuery);
  const contextBlock = buildContextPromptBlock(conversationState, bot);
  const systemPrompt = buildSystemPrompt(
    bot,
    knowledgeText,
    profileText,
    settings.systemPrompt ?? '',
    contextBlock,
  );

  if (openAiChat) {
    const hist = filteredHistory.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.message,
    }));
    let lastErr: Error | null = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const reply = await openAiChat({
          model: settings.model || 'gpt-4o-mini',
          systemPrompt,
          history: hist,
          userText: text,
          temperature: Math.min(0.35, settings.temperature ?? 0.25),
        });
        if (reply?.trim()) {
          const trimmed = reply.trim();
          const looksLikeOldNoData =
            /chưa có đủ thông tin chính xác/i.test(trimmed) && trimmed.length < 200;
          const falsePhone = looksLikeFalsePhoneConfirmation(trimmed, text);
          const serviceTemplate = looksLikeServiceListTemplate(trimmed);
          if (looksLikeOldNoData || falsePhone || serviceTemplate) {
            const fromKb = synthesizeReplyFromKb(chunks, text, conversationState);
            if (fromKb) {
              return {
                reply: finalizeReply(fromKb, { ...guardBase, conversationState, chunks }),
                usedAi: false,
                showLead: shouldShowLead(text, fromKb),
                noData: false,
                conversationState,
              };
            }
            const smart = buildContextualNoDataReply({
              bot,
              userText: text,
              chunks,
              conversationState,
            });
            return {
              reply: finalizeReply(smart, { ...guardBase, conversationState, chunks }),
              usedAi: false,
              showLead: true,
              noData: true,
              conversationState,
            };
          }
          return {
            reply: finalizeReply(trimmed, { ...guardBase, conversationState, chunks }),
            usedAi: true,
            showLead: shouldShowLead(text, trimmed),
            noData: false,
            conversationState,
          };
        }
      } catch (err) {
        lastErr = err as Error;
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
      }
    }
    const reply = fallbackReplyFromKnowledge(chunks, bot, text, conversationState);
    return {
      reply: finalizeReply(reply, { ...guardBase, conversationState, chunks }),
      usedAi: false,
      showLead: true,
      noData: !hasKnowledge,
      blockedCode: lastErr ? 'ai_error' : 'llm_empty',
      conversationState,
    };
  }

  const reply = fallbackReplyFromKnowledge(chunks, bot, text, conversationState);
  return {
    reply: finalizeReply(reply, { ...guardBase, conversationState, chunks }),
    usedAi: false,
    showLead: shouldShowLead(text, reply),
    noData: !hasKnowledge,
    blockedCode: 'llm_unavailable',
    conversationState,
  };
}
