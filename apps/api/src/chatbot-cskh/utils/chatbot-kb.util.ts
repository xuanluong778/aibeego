import type { ChatbotBot } from '@marketingspa/database';
import type { RagKbService } from '../../rag-kb/rag-kb.service';
import type { KnowledgeChunk } from '../../rag-kb/knowledge-chunk.types';
import {
  isOffBrandTopic,
  type ConversationState,
  type HistoryMessage,
} from './chatbot-conversation-context.util';
import { rewriteRagQuery } from './chatbot-dialogue-intent.util';
import { rerankKnowledgeChunks } from './chatbot-rag-pipeline.util';

/** Chỉ dùng KB được gán trên bot — không fallback sang KB khác hoặc nguồn cũ. */
export function resolveBotKnowledgeBaseId(bot: Pick<ChatbotBot, 'knowledgeBaseId'>): string | null {
  const id = bot.knowledgeBaseId?.trim();
  return id || null;
}

export async function fetchBotKnowledgeChunks(
  ragKb: RagKbService,
  organizationId: string,
  bot: ChatbotBot,
  query: string,
  limit = 5,
): Promise<KnowledgeChunk[]> {
  const kbId = resolveBotKnowledgeBaseId(bot);
  if (!kbId) return [];
  try {
    const chunks = await ragKb.searchAsKnowledgeChunks(organizationId, {
      query,
      knowledgeBaseId: kbId,
      limit,
    });
    return chunks.filter(
      (ch) =>
        !isOffBrandTopic(`${ch.title} ${ch.content}`, bot) &&
        !/\[Migrated\]|funnel script|spa \/ thẩm mỹ|dịch vụ spa/i.test(ch.title),
    );
  } catch {
    return [];
  }
}

/** Query rewrite → semantic search → rerank + relevance threshold */
export async function retrieveDialogueKnowledge(
  ragKb: RagKbService,
  organizationId: string,
  bot: ChatbotBot,
  query: string,
  limit = 5,
): Promise<KnowledgeChunk[]> {
  const raw = await fetchBotKnowledgeChunks(ragKb, organizationId, bot, query, limit * 2);
  return rerankKnowledgeChunks(raw, query, limit);
}

export async function fetchContextualBotChunks(
  ragKb: RagKbService,
  organizationId: string,
  bot: ChatbotBot,
  params: {
    userText: string;
    conversationState?: ConversationState;
    history: HistoryMessage[];
    limit?: number;
  },
): Promise<KnowledgeChunk[]> {
  const ragQuery = params.conversationState
    ? rewriteRagQuery(params.conversationState, params.userText, bot, params.history)
    : params.userText.trim();
  return retrieveDialogueKnowledge(ragKb, organizationId, bot, ragQuery, params.limit ?? 5);
}
