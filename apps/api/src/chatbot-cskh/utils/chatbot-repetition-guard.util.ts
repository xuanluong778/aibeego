import type { HistoryMessage } from './chatbot-conversation-context.util';

export function lastAssistantReply(history: HistoryMessage[]): string | undefined {
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i]!;
    if (m.role === 'assistant' && m.message.trim() && m.message !== '…') {
      return m.message.trim();
    }
  }
  return undefined;
}

function normalizeReplyCore(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(lien quan cau hoi:[^)]+\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Chống lặp — không trả cùng câu/template 2 lượt liên tiếp */
export function isRepeatedReply(reply: string, history: HistoryMessage[]): boolean {
  const prev = lastAssistantReply(history);
  if (!prev || !reply?.trim()) return false;
  const a = normalizeReplyCore(reply);
  const b = normalizeReplyCore(prev);
  if (a === b) return true;
  if (a.length >= 40 && b.length >= 40 && a.slice(0, 80) === b.slice(0, 80)) return true;
  const aCore = a.replace(/^da (ve|em ghi nhan|em nhan)[^,]*,\s*/, '');
  const bCore = b.replace(/^da (ve|em ghi nhan|em nhan)[^,]*,\s*/, '');
  if (aCore.length >= 35 && bCore.length >= 35 && aCore.slice(0, 70) === bCore.slice(0, 70)) {
    return true;
  }
  return false;
}
