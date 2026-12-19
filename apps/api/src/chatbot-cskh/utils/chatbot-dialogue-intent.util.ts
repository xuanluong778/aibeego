import type { ChatbotBot } from '@marketingspa/database';
import { analyzeVietnameseCustomerMessage } from '@marketingspa/shared';
import type { ConversationState, HistoryMessage } from './chatbot-conversation-context.util';
import {
  buildContextualRagQuery,
  detectAskProvidePhone,
  detectHandoffRequest,
  detectPricingIntent,
  detectServiceTopic,
  extractPhoneFromText,
  isGreetingMessage,
  isKnowledgeQuestion,
  isPhoneOnlyMessage,
  isThanksMessage,
} from './chatbot-conversation-context.util';

export type DialogueIntent =
  | 'GREETING'
  | 'SERVICE_INQUIRY'
  | 'PRICING'
  | 'ASK_PROVIDE_PHONE'
  | 'PROVIDE_PHONE'
  | 'HUMAN_HANDOFF'
  | 'FAQ'
  | 'GENERAL';

const FAQ_RE =
  /là gì|là sao|như thế nào|quy trình|bao lâu|ưu điểm|tính năng|gói nào|khác gì|so với|hỗ trợ gì|làm sao|thế nào|bao nhiêu buổi|mấy buổi|online không|học online/i;

export { detectAskProvidePhone } from './chatbot-conversation-context.util';

export function classifyDialogueIntent(
  userText: string,
  state: ConversationState,
  bot?: ChatbotBot,
): DialogueIntent {
  const t = userText.trim();
  if (isGreetingMessage(t) || isThanksMessage(t)) return 'GREETING';
  if (extractPhoneFromText(t, bot) && isPhoneOnlyMessage(t, bot)) return 'PROVIDE_PHONE';
  if (detectAskProvidePhone(t, bot)) return 'ASK_PROVIDE_PHONE';
  if (detectHandoffRequest(t)) return 'HUMAN_HANDOFF';
  const vnSignals = analyzeVietnameseCustomerMessage(t, 'inbound');
  if (vnSignals.isDeclined) return 'GENERAL';
  if (
    vnSignals.isPriceInquiry ||
    (!vnSignals.isUncertain && detectPricingIntent(t) && !/không|khỏi|thôi/i.test(t))
  ) {
    return 'PRICING';
  }
  if (state.currentTopic && isKnowledgeQuestion(t, bot)) return 'FAQ';
  if (FAQ_RE.test(t) || isKnowledgeQuestion(t, bot)) return 'FAQ';
  if (detectServiceTopic(t)) return 'SERVICE_INQUIRY';
  if (state.intent && state.intent !== 'GENERAL') return state.intent as DialogueIntent;
  return 'GENERAL';
}

/** RAG khi cần tra KB — ưu tiên câu hỏi cụ thể và chủ đề đang trao đổi */
export function needsRagRetrieval(
  userText: string,
  intent: DialogueIntent,
  state?: ConversationState,
): boolean {
  if (['GREETING', 'ASK_PROVIDE_PHONE', 'PROVIDE_PHONE', 'HUMAN_HANDOFF'].includes(intent)) {
    return false;
  }
  if (isThanksMessage(userText) || detectAskProvidePhone(userText)) return false;
  if (detectHandoffRequest(userText)) return false;
  if (/^(xin chào|chào|hello|hi|cảm ơn|cam on|thanks)\b/i.test(userText.trim())) return false;

  if (isKnowledgeQuestion(userText) || detectPricingIntent(userText)) return true;
  if (intent === 'PRICING' || intent === 'FAQ') return true;

  if (state?.currentTopic || detectServiceTopic(userText)) return true;

  if (FAQ_RE.test(userText) || userText.includes('?')) return true;

  return intent === 'SERVICE_INQUIRY';
}

export function rewriteRagQuery(
  state: ConversationState,
  userText: string,
  bot: ChatbotBot,
  history: HistoryMessage[] = [],
): string {
  return buildContextualRagQuery(state, userText, history, bot);
}
