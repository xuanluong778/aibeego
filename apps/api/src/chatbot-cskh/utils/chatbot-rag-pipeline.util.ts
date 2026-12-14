import type { KnowledgeChunk } from '../../rag-kb/knowledge-chunk.types';
import { extractReadableKbExcerpt, looksLikeUrlList, countUrls } from './chatbot-kb-content.util';

export const RAG_MIN_SCORE = 1;
export const RAG_RELEVANCE_THRESHOLD = 0.4;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[\s,.;:!?()[\]/-]+/)
    .filter((t) => t.length >= 2);
}

/** Rerank + lọc theo ngưỡng relevance */
export function rerankKnowledgeChunks(
  chunks: KnowledgeChunk[],
  query: string,
  limit = 5,
): KnowledgeChunk[] {
  const qTokens = tokenize(query);
  if (!qTokens.length) return chunks.slice(0, limit);

  const maxRaw = Math.max(...chunks.map((c) => c.score), 1);

  const scored = chunks.map((chunk) => {
    const readable = extractReadableKbExcerpt(chunk.content, 2000, query);
    const hay = `${chunk.title} ${readable || chunk.content}`.toLowerCase();
    let overlap = 0;
    for (const t of qTokens) {
      if (hay.includes(t)) overlap += 1;
    }
    const normalizedRaw = chunk.score / maxRaw;
    const overlapScore = overlap / qTokens.length;
    let combined = normalizedRaw * 0.4 + overlapScore * 0.6;
    if (looksLikeUrlList(readable) || countUrls(readable) > 1) combined -= 0.35;
    if (!readable.trim() && countUrls(chunk.content) > 2) combined -= 0.15;
    return {
      chunk: {
        ...chunk,
        score: combined,
      },
      combined,
    };
  });

  const ranked = scored
    .filter((s) => s.chunk.content.trim().length >= 8)
    .sort((a, b) => b.combined - a.combined);

  const aboveThreshold = ranked.filter((s) => s.combined >= RAG_RELEVANCE_THRESHOLD);
  const picked = (aboveThreshold.length ? aboveThreshold : ranked).slice(0, limit);
  return picked.map((s) => s.chunk);
}

/** Context cho LLM — chỉ excerpt đã sanitize, không raw doc */
export function composeKnowledgeContext(chunks: KnowledgeChunk[], query?: string): string {
  if (!chunks.length) return '';
  return chunks
    .map((ch, i) => {
      const excerpt = extractReadableKbExcerpt(ch.content, 350, query);
      return excerpt ? `[Thông tin ${i + 1} — ${ch.title}]\n${excerpt}` : '';
    })
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 8000);
}
