import {
  looksLikeRawKbLeak,
  looksLikeOffBrandSpaLeak,
  stripKbMetadata,
  looksLikeServiceListTemplate,
  looksLikeUrlList,
  sanitizeKbAnswerText,
} from './chatbot-kb-content.util';

const LEAK_PATTERNS: RegExp[] = [
  /^title:\s*.+$/im,
  /^slug:\s*.+$/im,
  /^language:\s*.+$/im,
  /^last_updated:\s*.+$/im,
  /^intended_use:\s*.+$/im,
  /^primary_website:\s*.+$/im,
  /```[\s\S]*?```/g,
  /internal:\/\/[^\s]+/g,
  /\bembeddingCount:\s*\d+/gi,
  /\bknowledgeBaseId:\s*[a-f0-9-]+/gi,
  /https?:\/\/[^\s)]+/gi,
];

export interface OutputGuardResult {
  reply: string;
  blocked: boolean;
  reason?: string;
}

/** Guard cuối — chặn raw KB / metadata / spa off-brand trước khi gửi Messenger */
export function guardChatbotOutput(reply: string): OutputGuardResult {
  const trimmed = reply?.trim() ?? '';
  if (!trimmed) {
    return { reply: trimmed, blocked: true, reason: 'empty' };
  }

  if (
    looksLikeRawKbLeak(trimmed) ||
    looksLikeOffBrandSpaLeak(trimmed) ||
    looksLikeServiceListTemplate(trimmed) ||
    looksLikeUrlList(trimmed)
  ) {
    return { reply: '', blocked: true, reason: 'raw_kb_or_spa_leak' };
  }

  let safe = trimmed;
  for (const re of LEAK_PATTERNS) {
    safe = safe.replace(re, '').trim();
  }
  safe = sanitizeKbAnswerText(stripKbMetadata(safe));

  if (!safe || safe.length < 8) {
    return { reply: '', blocked: true, reason: 'stripped_empty' };
  }

  if (looksLikeRawKbLeak(safe) || looksLikeOffBrandSpaLeak(safe)) {
    return { reply: '', blocked: true, reason: 'still_leaks' };
  }

  return { reply: safe, blocked: false };
}
