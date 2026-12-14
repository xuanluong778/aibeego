/** Chunk format dùng chung cho Chatbot / Assistant / AI features */
export interface KnowledgeChunk {
  sourceId: string;
  title: string;
  sourceType: string;
  content: string;
  score: number;
  knowledgeBaseId?: string;
  knowledgeBaseName?: string;
}

export function ragHitToKnowledgeChunk(hit: {
  knowledgeBaseId: string;
  knowledgeBaseName: string;
  documentId: string;
  title: string;
  score: number;
  excerpt: string;
  fullContent?: string;
}): KnowledgeChunk {
  return {
    sourceId: hit.documentId,
    title: hit.title,
    sourceType: 'RAG',
    content: (hit.fullContent ?? hit.excerpt).slice(0, 64000),
    score: hit.score,
    knowledgeBaseId: hit.knowledgeBaseId,
    knowledgeBaseName: hit.knowledgeBaseName,
  };
}
