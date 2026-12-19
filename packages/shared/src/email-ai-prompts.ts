export const EMAIL_AI_TONES = [
  'professional',
  'friendly',
  'persuasive',
  'urgent',
  'luxury',
] as const;

export type EmailAiTone = (typeof EMAIL_AI_TONES)[number];

export interface EmailToneDefinition {
  value: EmailAiTone;
  label: string;
  toneInstruction: string;
}

export const EMAIL_TONE_CONFIG: Record<EmailAiTone, EmailToneDefinition> = {
  professional: {
    value: 'professional',
    label: 'Chuyên nghiệp',
    toneInstruction: 'Lịch sự, rõ ràng, súc tích, xưng hô "chúng tôi - bạn/anh chị", đáng tin cậy.',
  },
  friendly: {
    value: 'friendly',
    label: 'Thân thiện & gần gũi',
    toneInstruction: 'Tự nhiên như đang nhắn tin tư vấn 1-1, ấm áp, dễ đọc, câu ngắn.',
  },
  persuasive: {
    value: 'persuasive',
    label: 'Thuyết phục (Bán hàng)',
    toneInstruction: 'Nhấn mạnh lợi ích thực tế và giải quyết vấn đề, dẫn dắt rõ về nút CTA.',
  },
  urgent: {
    value: 'urgent',
    label: 'Khẩn cấp (Khuyến mãi)',
    toneInstruction:
      'Tạo cảm giác cần hành động sớm với mốc thời gian rõ, nhưng không giật tít spam.',
  },
  luxury: {
    value: 'luxury',
    label: 'Sang trọng / Cao cấp',
    toneInstruction: 'Tinh tế, điềm đạm, ít tính từ thừa, tránh dùng emoji.',
  },
};

export const EMAIL_TONE_OPTIONS: EmailToneDefinition[] = EMAIL_AI_TONES.map(
  (tone) => EMAIL_TONE_CONFIG[tone],
);

export function resolveEmailTone(tone?: string | null): EmailToneDefinition {
  if (tone && tone in EMAIL_TONE_CONFIG) {
    return EMAIL_TONE_CONFIG[tone as EmailAiTone];
  }
  return EMAIL_TONE_CONFIG.professional;
}

export const EMAIL_AI_MERGE_VARIABLES = ['firstName', 'email', 'company'] as const;

export const EMAIL_AI_SYSTEM_PROMPT = `Bạn là chuyên gia viết Email Marketing B2B/B2C chuyên nghiệp bằng tiếng Việt.

Quy tắc bắt buộc:
1. Viết tự nhiên, rõ ràng, súc tích, hướng tới hành động (CTR), không dùng sáo ngữ máy móc.
2. Tuyệt đối không dùng từ ngữ dễ bị đánh dấu Spam: "miễn phí 100%", "kiếm tiền nhanh", "khẩn cấp cực độ", "bấm ngay kẻo lỡ", viết HOA toàn bộ câu, hoặc lạm dụng dấu chấm than (!!!).
3. Giữ nguyên chính xác cú pháp biến cá nhân hóa nếu được yêu cầu: {{firstName}}, {{email}}, {{company}}. Không tự ý đổi tên biến hoặc thêm dấu cách bên trong ngoặc nhọn.
4. Định dạng phù hợp đọc trên điện thoại: mỗi đoạn ngắn 1–3 câu, dễ quét bằng mắt.
5. Chỉ trả về đúng JSON hợp lệ theo schema được yêu cầu, không giải thích thêm ngoài JSON.`;

export function extractAiJsonString(raw: string): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    throw new Error('Phản hồi AI rỗng');
  }
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) {
    const inner = fence[1].trim();
    const firstObj = inner.indexOf('{');
    const lastObj = inner.lastIndexOf('}');
    if (firstObj >= 0 && lastObj > firstObj) {
      return inner.slice(firstObj, lastObj + 1);
    }
    return inner;
  }
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  throw new Error('Phản hồi AI không chứa JSON hợp lệ');
}

export type ParseAiJsonResult<T> =
  | { ok: true; data: T; usedFallback: false }
  | { ok: false; data: T; error: string; usedFallback: true };

export function parseAiJsonSafe<T>(
  raw: string,
  options?: {
    validate?: (value: unknown) => T | null;
    fallback?: T;
  },
): ParseAiJsonResult<T> {
  const fallback = options?.fallback as T;
  try {
    const jsonText = extractAiJsonString(raw);
    const parsed: unknown = JSON.parse(jsonText);
    if (options?.validate) {
      const validated = options.validate(parsed);
      if (validated === null) {
        return {
          ok: false,
          data: fallback,
          error: 'Dữ liệu JSON từ AI không khớp schema yêu cầu',
          usedFallback: true,
        };
      }
      return { ok: true, data: validated, usedFallback: false };
    }
    return { ok: true, data: parsed as T, usedFallback: false };
  } catch (err) {
    return {
      ok: false,
      data: fallback,
      error: err instanceof Error ? err.message : 'Lỗi phân tích JSON từ AI',
      usedFallback: true,
    };
  }
}

export const EMAIL_TEXT_LENGTHS = ['short', 'medium', 'detailed'] as const;
export type EmailTextLength = (typeof EMAIL_TEXT_LENGTHS)[number];

export const EMAIL_TEXT_LENGTH_LABELS: Record<EmailTextLength, string> = {
  short: 'ngắn: 2–3 câu',
  medium: 'vừa: 4–5 câu',
  detailed: 'chi tiết: đoạn ngắn + 2–3 bullet',
};

export interface EmailTextSuggestInput {
  brandName: string;
  tone: EmailAiTone;
  description: string;
  length?: EmailTextLength;
  ctaGoal?: string;
  keepVariables?: boolean;
  subject?: string;
  preheader?: string;
}

export interface EmailTextVariant {
  id: number;
  angle: string;
  text: string;
  html: string;
  suggestedLinkText: string;
}

export interface EmailTextSuggestResult {
  variants: EmailTextVariant[];
  usedFallback?: boolean;
}

export function sanitizeEmailRichHtml(html: string): string {
  const input = String(html ?? '').trim();
  if (!input) return '';
  let clean = input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(
      /<(iframe|object|embed|form|input|button|textarea|meta|link)[\s\S]*?(?:<\/\1>|\/?>)/gi,
      '',
    )
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  clean = clean.replace(
    /<\/?([a-zA-Z0-9-]+)([^>]*)>/g,
    (full, tagRaw: string, attrsRaw: string) => {
      const tag = tagRaw.toLowerCase();
      const isClosing = full.startsWith('</');
      const allowed = new Set([
        'p',
        'br',
        'strong',
        'b',
        'em',
        'i',
        'u',
        'ul',
        'ol',
        'li',
        'a',
        'img',
      ]);
      if (!allowed.has(tag)) return '';
      if (isClosing) {
        if (tag === 'br' || tag === 'img') return '';
        return `</${tag}>`;
      }
      if (tag === 'br') return '<br />';
      if (tag === 'a') {
        const hrefMatch = attrsRaw.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const rawHref = (hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? '').trim();
        const safeHref =
          rawHref &&
          !/^(javascript|data|vbscript):/i.test(rawHref) &&
          (/^(https?:|mailto:|\/|#)/i.test(rawHref) || !rawHref.includes(':'))
            ? rawHref.startsWith('http') ||
              rawHref.startsWith('mailto:') ||
              rawHref.startsWith('/') ||
              rawHref.startsWith('#')
              ? rawHref
              : `https://${rawHref}`
            : '#';
        const escapedHref = safeHref.replace(/"/g, '&quot;');
        return `<a href="${escapedHref}" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:underline">`;
      }
      if (tag === 'img') {
        const srcMatch = attrsRaw.match(/src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const altMatch = attrsRaw.match(/alt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const rawSrc = (srcMatch?.[1] ?? srcMatch?.[2] ?? srcMatch?.[3] ?? '').trim();
        if (!rawSrc || /^(javascript|vbscript):/i.test(rawSrc)) return '';
        if (!/^(https?:|data:image\/(png|jpe?g|gif|webp|svg\+xml);|\/)/i.test(rawSrc)) return '';
        const escapedSrc = rawSrc.replace(/"/g, '&quot;');
        const escapedAlt = (altMatch?.[1] ?? altMatch?.[2] ?? 'Hình ảnh minh họa').replace(
          /"/g,
          '&quot;',
        );
        return `<img src="${escapedSrc}" alt="${escapedAlt}" style="display:block;max-width:100%;height:auto;border:0;border-radius:6px;margin:8px 0" />`;
      }
      return `<${tag}>`;
    },
  );
  return clean.trim();
}

export function stripEmailHtmlToText(html: string): string {
  return String(html ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const VALID_MERGE_TAG_RE = /\{\{(firstName|email|company)\}\}/;

function stripLeadingGreeting(text: string): string {
  return text.replace(/^(?:xin\s+)?chào\s+\{\{\s*firstName\s*\}\}\s*[,!.:]*\s*/i, '').trim();
}

function stripLeadingGreetingHtml(html: string): string {
  return html
    .replace(
      /^(?:<p[^>]*>\s*)?(?:xin\s+)?chào\s+\{\{\s*firstName\s*\}\}\s*[,!.:]*(?:\s*<\/p>)?\s*/i,
      '',
    )
    .trim();
}

export function ensureKeepVariablesInContent(
  text: string,
  html: string,
  keepVariables: boolean,
): { text: string; html: string } {
  const cleanText = stripLeadingGreeting(text);
  let cleanHtml = sanitizeEmailRichHtml(stripLeadingGreetingHtml(html));
  if (!cleanHtml && cleanText) {
    cleanHtml = `<p>${cleanText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br />')}</p>`;
  }
  if (!keepVariables) {
    return { text: cleanText, html: cleanHtml };
  }
  const hasVarInText = VALID_MERGE_TAG_RE.test(cleanText);
  const hasVarInHtml = VALID_MERGE_TAG_RE.test(cleanHtml);
  let nextText = cleanText;
  let nextHtml = cleanHtml;
  if (!hasVarInText) {
    nextText = nextText
      ? `${nextText.replace(/[.!?]+$/, '')} dành riêng cho đội ngũ tại {{company}}.`
      : 'Giải pháp tối ưu dành riêng cho {{company}}.';
  }
  if (!hasVarInHtml) {
    if (nextHtml.includes('</p>')) {
      nextHtml = nextHtml.replace(
        /<\/p>(?![\s\S]*<\/p>)/i,
        ' dành riêng cho đội ngũ tại {{company}}.</p>',
      );
    } else {
      nextHtml = `${nextHtml} <p>Giải pháp dành riêng cho {{company}}.</p>`.trim();
    }
  }
  return { text: nextText, html: nextHtml };
}

export function buildTextSuggestUserPrompt(input: EmailTextSuggestInput): string {
  const toneDef = resolveEmailTone(input.tone);
  const lengthKey: EmailTextLength =
    input.length && input.length in EMAIL_TEXT_LENGTH_LABELS ? input.length : 'short';
  const lengthDesc = EMAIL_TEXT_LENGTH_LABELS[lengthKey];
  const keepVars = input.keepVariables !== false;
  const brand = input.brandName.trim() || 'Ai Bee Go';
  const goal = input.ctaGoal?.trim() || 'Đặt lịch tư vấn / xem chi tiết giải pháp';

  return `Hãy viết 3 phương án nội dung cho MỘT khối văn bản (TEXT block) trong email marketing.

Thông tin đầu vào:
- Tên thương hiệu: ${brand}
- Văn phong: ${toneDef.value} (${toneDef.toneInstruction})
- Mô tả ngắn / ý chính: ${input.description.trim()}
- Độ dài mong muốn: ${lengthKey} (${lengthDesc})
- Mục tiêu CTA: ${goal}
- Giữ nguyên / lồng ghép biến động: ${keepVars ? 'true' : 'false'}
- Danh sách biến cho phép: {{firstName}}, {{company}}, {{email}}
- Ngữ cảnh email (tùy chọn): Subject "${(input.subject || '').trim()}", Preheader "${(input.preheader || '').trim()}"

Yêu cầu:
- Mỗi phương án phải khác nhau về góc tiếp cận (ví dụ: tập trung lợi ích, đánh vào vấn đề, kêu gọi hành động trực tiếp).
- Đánh dấu tối đa 1 cụm từ neo (anchor text) phù hợp để gắn hyperlink bằng cú pháp HTML <a> hoặc chỉ rõ trong trường suggestedLinkText.
- Nếu keepVariables = true, lồng ghép tự nhiên ít nhất 1 biến (ưu tiên {{company}} hoặc {{firstName}}).
- Không lặp lại câu chào "Xin chào {{firstName}}," vì đã có block HEADING ở trên.

Trả về JSON theo cấu trúc:
{
  "variants": [
    {
      "id": 1,
      "angle": "Tập trung lợi ích",
      "text": "Nội dung đoạn văn...",
      "html": "<p>Nội dung có thể dùng <strong>in đậm</strong> và <br/></p>",
      "suggestedLinkText": "xem chi tiết giải pháp"
    }
  ]
}`;
}

export function buildTextSuggestFallback(input: EmailTextSuggestInput): EmailTextSuggestResult {
  const brand = input.brandName.trim() || 'Ai Bee Go';
  const desc = input.description.trim();
  const keepVars = input.keepVariables !== false;
  const varHint = keepVars ? ' tại {{company}}' : '';

  const baseVariants: Array<{ angle: string; text: string; linkText: string }> = [
    {
      angle: 'Tập trung lợi ích',
      text: `${brand} mang đến giải pháp giúp đội ngũ${varHint} tối ưu quy trình theo nội dung: ${desc}. Bạn có thể xem chi tiết giải pháp để nắm rõ lộ trình triển khai phù hợp.`,
      linkText: 'xem chi tiết giải pháp',
    },
    {
      angle: 'Giải quyết vấn đề',
      text: `Nếu quy trình hiện tại${varHint} còn tốn nhiều thời gian xử lý thủ công, ${brand} sẽ giúp chuẩn hóa gọn nhẹ hơn (${desc}). Hãy khám phá phương án áp dụng ngay trong tuần này.`,
      linkText: 'khám phá phương án áp dụng',
    },
    {
      angle: 'Kêu gọi hành động trực tiếp',
      text: `Chỉ cần 15 phút trao đổi cùng chuyên gia ${brand}, đội ngũ${varHint} sẽ nhận bản đề xuất sát với mục tiêu: ${desc}. Bấm đặt lịch demo nhanh để giữ suất ưu tiên.`,
      linkText: 'đặt lịch demo nhanh',
    },
  ];

  const variants: EmailTextVariant[] = baseVariants.map((item, idx) => {
    const htmlWithAnchor = `<p>${item.text.replace(
      item.linkText,
      `<a href="https://aibeego.com">${item.linkText}</a>`,
    )}</p>`;
    const normalized = ensureKeepVariablesInContent(item.text, htmlWithAnchor, keepVars);
    return {
      id: idx + 1,
      angle: item.angle,
      text: normalized.text,
      html: normalized.html,
      suggestedLinkText: item.linkText,
    };
  });

  return { variants, usedFallback: true };
}

export function validateTextSuggestResponse(
  raw: unknown,
  input: EmailTextSuggestInput,
): EmailTextSuggestResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.variants) || obj.variants.length === 0) return null;

  const keepVars = input.keepVariables !== false;
  const fallback = buildTextSuggestFallback(input);
  const parsedVariants: EmailTextVariant[] = [];

  for (let i = 0; i < Math.min(3, obj.variants.length); i++) {
    const item = obj.variants[i];
    if (!item || typeof item !== 'object') continue;
    const v = item as Record<string, unknown>;
    const rawText = typeof v.text === 'string' ? v.text.trim() : '';
    const rawHtml = typeof v.html === 'string' ? v.html.trim() : '';
    if (!rawText && !rawHtml) continue;
    const angle =
      typeof v.angle === 'string' && v.angle.trim()
        ? v.angle.trim()
        : fallback.variants[parsedVariants.length]?.angle ||
          `Phương án ${parsedVariants.length + 1}`;
    const linkText =
      typeof v.suggestedLinkText === 'string' && v.suggestedLinkText.trim()
        ? v.suggestedLinkText.trim()
        : 'xem chi tiết giải pháp';

    const baseText = rawText || stripEmailHtmlToText(rawHtml);
    const normalized = ensureKeepVariablesInContent(baseText, rawHtml, keepVars);

    parsedVariants.push({
      id: parsedVariants.length + 1,
      angle,
      text: normalized.text,
      html: normalized.html,
      suggestedLinkText: linkText,
    });
  }

  if (parsedVariants.length === 0) return null;

  while (parsedVariants.length < 3) {
    const pad = fallback.variants[parsedVariants.length]!;
    parsedVariants.push({ ...pad, id: parsedVariants.length + 1 });
  }

  return { variants: parsedVariants, usedFallback: false };
}

// ============================================================
// STEP 3 (Prompt 3) — Quick 1-Tap Rewrite Actions on Existing Text
// ============================================================

export const EMAIL_QUICK_ACTIONS = [
  'rewrite_smooth',
  'shorten',
  'more_persuasive',
  'fix_grammar',
] as const;

export type EmailQuickAction = (typeof EMAIL_QUICK_ACTIONS)[number];

export interface EmailQuickActionMeta {
  value: EmailQuickAction;
  label: string;
  rule: string;
}

export const EMAIL_QUICK_ACTION_OPTIONS: EmailQuickActionMeta[] = [
  {
    value: 'rewrite_smooth',
    label: 'Viết lại mượt hơn',
    rule: 'Diễn đạt tự nhiên, mạch lạc và giữ nguyên thông điệp cốt lõi.',
  },
  {
    value: 'shorten',
    label: 'Rút gọn',
    rule: 'Giảm khoảng 30–40% số từ nhưng giữ đủ thông tin quan trọng.',
  },
  {
    value: 'more_persuasive',
    label: 'Tăng thuyết phục',
    rule: 'Làm rõ giá trị nhận được, câu văn mạnh mẽ hơn nhưng không phóng đại.',
  },
  {
    value: 'fix_grammar',
    label: 'Sửa chính tả',
    rule: 'Chỉ sửa lỗi chính tả, dấu câu, ngữ pháp; giữ nguyên cách hành văn.',
  },
];

export interface EmailTextRewriteInput {
  currentText: string;
  action: EmailQuickAction;
  tone?: EmailAiTone | string;
}

export interface EmailTextRewriteResult {
  originalText: string;
  updatedText: string;
  changeNote: string;
  usedFallback?: boolean;
}

export function extractAnchorTags(input: string): string[] {
  const matches = input.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi);
  return matches ? Array.from(new Set(matches)) : [];
}

export function extractMergeTokens(input: string): string[] {
  const matches = input.match(/\{\{[a-zA-Z0-9_]+\}\}/g);
  return matches ? Array.from(new Set(matches)) : [];
}

function getAnchorHref(anchorHtml: string): string | null {
  const m = anchorHtml.match(/href\s*=\s*["']([^"']+)["']/i);
  return m?.[1]?.trim() || null;
}

/**
 * Ensures every `{{var}}` token and `<a href="...">...</a>` from `originalText`
 * remains present in `candidateText` without breaking HTML structure.
 */
export function preserveTokensAndLinks(originalText: string, candidateText: string): string {
  let out = candidateText.trim();
  const hasHtml = /<(p|br|ul|ol|li|strong|em|u|a)\b/i.test(out);

  for (const anchor of extractAnchorTags(originalText)) {
    const href = getAnchorHref(anchor);
    const alreadyHasHref = href ? out.includes(href) && /<a\b/i.test(out) : out.includes(anchor);
    if (!alreadyHasHref) {
      if (hasHtml && out.endsWith('</p>')) {
        out = `${out.slice(0, -4)} ${anchor}</p>`;
      } else {
        out = `${out} ${anchor}`.trim();
      }
    }
  }

  for (const token of extractMergeTokens(originalText)) {
    if (!out.includes(token)) {
      if (hasHtml && out.endsWith('</p>')) {
        out = `${out.slice(0, -4)} (${token})</p>`;
      } else {
        out = `${out} (${token})`.trim();
      }
    }
  }

  return out;
}

function shortenPlainWordsPreservingStructure(original: string): string {
  const anchors = extractAnchorTags(original);
  const tokens = extractMergeTokens(original);

  // Replace anchors & tokens with compact placeholders so shortening never slices inside them.
  const placeholders: Array<{ key: string; value: string }> = [];
  let masked = original;
  for (const anchor of anchors) {
    const key = `__ANCHOR_${placeholders.length}__`;
    placeholders.push({ key, value: anchor });
    masked = masked.split(anchor).join(key);
  }
  for (const token of tokens) {
    const key = `__VAR_${placeholders.length}__`;
    placeholders.push({ key, value: token });
    masked = masked.split(token).join(key);
  }

  const plainMasked = stripEmailHtmlToText(masked);
  const words = plainMasked.split(/\s+/).filter(Boolean);
  if (words.length <= 6) {
    return original.trim();
  }

  // Target ~60% word count (~40% reduction) while keeping placeholder words intact.
  const targetCount = Math.max(4, Math.floor(words.length * 0.6));
  const kept: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const isPlaceholder = w.includes('__ANCHOR_') || w.includes('__VAR_');
    if (kept.length < targetCount || isPlaceholder) {
      kept.push(w);
    }
  }
  let compacted = kept
    .join(' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .trim();
  if (!/[.!?]$/.test(compacted)) {
    compacted += '.';
  }
  for (const ph of placeholders) {
    compacted = compacted.split(ph.key).join(ph.value);
  }
  if (/<p\b/i.test(original)) {
    return `<p>${compacted}</p>`;
  }
  return compacted;
}

export function buildRewriteTextUserPrompt(input: EmailTextRewriteInput): string {
  const tone = resolveEmailTone(input.tone);
  const currentText = input.currentText.trim();
  return [
    'Hãy chỉnh sửa đoạn văn email dưới đây theo đúng yêu cầu mà vẫn giữ nguyên ý nghĩa cốt lõi và mọi biến {{firstName}}, {{email}}, {{company}} (nếu có).',
    '',
    'Dữ liệu:',
    `- Nội dung hiện tại: """${currentText}"""`,
    `- Yêu cầu thao tác: ${input.action}`,
    '  (Giá trị có thể là: "rewrite_smooth" | "shorten" | "more_persuasive" | "fix_grammar")',
    `- Văn phong mục tiêu: ${tone.label} (${tone.toneInstruction})`,
    '',
    'Quy tắc:',
    '- Nếu là "shorten": giảm khoảng 30–40% số từ nhưng giữ đủ thông tin quan trọng.',
    '- Nếu là "more_persuasive": làm rõ giá trị nhận được, câu văn mạnh mẽ hơn nhưng không phóng đại.',
    '- Nếu là "fix_grammar": chỉ sửa lỗi chính tả, dấu câu, ngữ pháp; giữ nguyên cách hành văn.',
    '- Bảo toàn mọi thẻ <a> (link) và biến {{...}} có trong văn bản gốc.',
    '',
    'Trả về JSON:',
    '{',
    '  "originalText": "...",',
    '  "updatedText": "...",',
    '  "changeNote": "Tóm tắt 1 câu ngắn những gì đã chỉnh"',
    '}',
  ].join('\n');
}

export function buildRewriteTextFallback(input: EmailTextRewriteInput): EmailTextRewriteResult {
  const original = input.currentText.trim();
  const tone = resolveEmailTone(input.tone);

  if (input.action === 'shorten') {
    const updatedText = preserveTokensAndLinks(
      original,
      shortenPlainWordsPreservingStructure(original),
    );
    return {
      originalText: original,
      updatedText,
      changeNote: 'Đã rút gọn câu chữ ngắn gọn hơn nhưng vẫn giữ đủ thông tin, biến và link gốc.',
      usedFallback: true,
    };
  }

  if (input.action === 'fix_grammar') {
    const cleaned = original
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+([,.!?;:])/g, '$1')
      .replace(/([,.!?;:])([^\s<])/g, '$1 $2')
      .trim();
    const updatedText = preserveTokensAndLinks(original, cleaned);
    return {
      originalText: original,
      updatedText,
      changeNote: 'Đã rà soát dấu câu, khoảng trắng và chuẩn hóa chính tả mà giữ nguyên văn phong.',
      usedFallback: true,
    };
  }

  if (input.action === 'more_persuasive') {
    const hasHtml = /<p\b/i.test(original);
    const addition =
      tone.value === 'urgent'
        ? 'Hãy phản hồi ngay hôm nay để giữ suất ưu đãi dành riêng cho đội ngũ của bạn.'
        : 'Đặt lịch trao đổi 15 phút để tối ưu hiệu quả triển khai ngay trong tuần này.';
    const appended = hasHtml
      ? `${original.replace(/<\/p>\s*$/i, '')} ${addition}</p>`
      : `${original.replace(/[.\s]*$/, '.')} ${addition}`;
    return {
      originalText: original,
      updatedText: preserveTokensAndLinks(original, appended),
      changeNote: 'Đã nhấn mạnh giá trị nhận được và lời kêu gọi hành động thuyết phục hơn.',
      usedFallback: true,
    };
  }

  // rewrite_smooth
  const polished = original.replace(/\s{2,}/g, ' ').trim();
  return {
    originalText: original,
    updatedText: preserveTokensAndLinks(original, polished),
    changeNote: `Đã trau chuốt câu chữ mượt mà hơn theo văn phong ${tone.label.toLowerCase()}.`,
    usedFallback: true,
  };
}

export function validateRewriteTextResponse(
  raw: unknown,
  input: EmailTextRewriteInput,
): EmailTextRewriteResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawUpdated = typeof obj.updatedText === 'string' ? obj.updatedText.trim() : '';
  if (!rawUpdated) return null;

  const original = input.currentText.trim();
  const rawNote = typeof obj.changeNote === 'string' ? obj.changeNote.trim() : '';
  const sanitized = /<[a-z][\s\S]*>/i.test(rawUpdated)
    ? sanitizeEmailRichHtml(rawUpdated)
    : rawUpdated;

  let updatedText = preserveTokensAndLinks(original, sanitized);

  // Enforce shorten invariant cleanly when LLM doesn't actually shorten noticeably.
  if (input.action === 'shorten') {
    const origLen = stripEmailHtmlToText(original).length;
    const nextLen = stripEmailHtmlToText(updatedText).length;
    if (origLen >= 40 && nextLen >= origLen) {
      updatedText = preserveTokensAndLinks(
        original,
        shortenPlainWordsPreservingStructure(original),
      );
    }
  }

  const meta = EMAIL_QUICK_ACTION_OPTIONS.find((item) => item.value === input.action);
  return {
    originalText:
      typeof obj.originalText === 'string' && obj.originalText.trim() ? obj.originalText : original,
    updatedText,
    changeNote:
      rawNote || (meta ? `Đã áp dụng thao tác "${meta.label}".` : 'Đã chỉnh sửa nội dung.'),
    usedFallback: false,
  };
}

// ============================================================
// STEP 4 (Prompt 4) — Full Email Template Generation
// ============================================================

export interface EmailFullGenerateInput {
  brandName: string;
  tone?: EmailAiTone | string;
  description: string;
  targetUrl?: string;
}

export interface EmailGeneratedHeadingBlock {
  type: 'HEADING';
  content: string;
}

export interface EmailGeneratedImageBlock {
  type: 'IMAGE';
  imageIdea: string;
  altText: string;
  src?: string;
}

export interface EmailGeneratedTextBlock {
  type: 'TEXT';
  content: string;
  suggestedLinkText?: string;
}

export interface EmailGeneratedButtonBlock {
  type: 'BUTTON';
  label: string;
  url: string;
}

export type EmailGeneratedBlock =
  | EmailGeneratedHeadingBlock
  | EmailGeneratedImageBlock
  | EmailGeneratedTextBlock
  | EmailGeneratedButtonBlock;

export interface EmailFullGenerateResult {
  subject: string;
  preheader: string;
  blocks: EmailGeneratedBlock[];
  usedFallback?: boolean;
  // Legacy compatibility fields for existing consumers
  previewText: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
}

function clampTextLength(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function buildFullEmailGenerateUserPrompt(input: EmailFullGenerateInput): string {
  const tone = resolveEmailTone(input.tone);
  const brand = input.brandName.trim() || 'Ai Bee Go';
  const desc = input.description.trim();
  const targetUrl = input.targetUrl?.trim() || 'https://aibeego.com';

  return [
    'Hãy tạo trọn bộ một mẫu email marketing hoàn chỉnh khớp với cấu trúc builder gồm các block: HEADING, TEXT, IMAGE, BUTTON.',
    '',
    'Thông tin đầu vào:',
    `- Tên thương hiệu: ${brand}`,
    `- Văn phong: ${tone.label} (${tone.toneInstruction})`,
    `- Mô tả chiến dịch: ${desc}`,
    `- Link đích (nếu có): ${targetUrl}`,
    '',
    'Yêu cầu từng phần:',
    '- Subject: hấp dẫn, dưới 55 ký tự, tránh từ spam.',
    '- Preheader: bổ sung thông tin cho Subject (không lặp lại), 40–90 ký tự.',
    '- HEADING: lời chào có biến {{firstName}}, ngắn gọn.',
    '- TEXT: 1–2 đoạn ngắn có chèn tự nhiên {{company}} và 1 cụm từ phù hợp để gắn link.',
    '- IMAGE: gợi ý ý tưởng ảnh banner + viết sẵn altText mô tả rõ nội dung ảnh.',
    '- BUTTON: chữ trên nút ngắn 2–4 từ (ví dụ: "Đặt lịch ngay", "Xem chi tiết").',
    '',
    'Trả về JSON:',
    '{',
    '  "subject": "...",',
    '  "preheader": "...",',
    '  "blocks": [',
    '    { "type": "HEADING", "content": "Xin chào {{firstName}}," },',
    '    { "type": "IMAGE", "imageIdea": "...", "altText": "..." },',
    '    { "type": "TEXT", "content": "...", "suggestedLinkText": "..." },',
    '    { "type": "BUTTON", "label": "Đặt lịch ngay", "url": "{{targetUrl}}" }',
    '  ]',
    '}',
  ].join('\n');
}

function finalizeFullGenerateResult(params: {
  subject: string;
  preheader: string;
  heading: EmailGeneratedHeadingBlock;
  image: EmailGeneratedImageBlock;
  text: EmailGeneratedTextBlock;
  button: EmailGeneratedButtonBlock;
  usedFallback: boolean;
}): EmailFullGenerateResult {
  const blocks: EmailGeneratedBlock[] = [params.heading, params.image, params.text, params.button];
  return {
    subject: params.subject,
    preheader: params.preheader,
    blocks,
    usedFallback: params.usedFallback,
    previewText: params.preheader,
    heading: params.heading.content,
    body: params.text.content,
    ctaLabel: params.button.label,
    ctaUrl: params.button.url,
  };
}

export function buildFullEmailGenerateFallback(
  input: EmailFullGenerateInput,
): EmailFullGenerateResult {
  const brand = input.brandName.trim() || 'Ai Bee Go';
  const desc = input.description.trim() || `Giải pháp tăng trưởng từ ${brand}`;
  const targetUrl = input.targetUrl?.trim() || 'https://aibeego.com';

  const subject = clampTextLength(`${brand}: Giải pháp phù hợp cho {{company}}`, 55);
  const preheader = clampTextLength(
    `${desc.replace(/[.\s]+$/, '')} — đặt lịch tư vấn nhanh cùng đội ngũ ${brand}.`,
    85,
  );

  return finalizeFullGenerateResult({
    subject,
    preheader,
    heading: {
      type: 'HEADING',
      content: 'Xin chào {{firstName}},',
    },
    image: {
      type: 'IMAGE',
      imageIdea: `Banner minh họa quy trình làm việc hiện đại và dashboard ${brand} với tông xanh đậm & cam nổi bật.`,
      altText: `Minh họa giải pháp ${brand} dành cho doanh nghiệp`,
    },
    text: {
      type: 'TEXT',
      content: `Cảm ơn {{firstName}} đã quan tâm đến ${brand}. Đây là gợi ý triển khai nhanh cho đội ngũ tại {{company}}: ${desc}. Vui lòng xem chi tiết giải pháp để chọn khung thời gian phù hợp.`,
      suggestedLinkText: 'xem chi tiết giải pháp',
    },
    button: {
      type: 'BUTTON',
      label: 'Đặt lịch ngay',
      url: targetUrl,
    },
    usedFallback: true,
  });
}

export function validateFullEmailGenerateResponse(
  raw: unknown,
  input: EmailFullGenerateInput,
): EmailFullGenerateResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const fb = buildFullEmailGenerateFallback(input);
  const targetUrl = input.targetUrl?.trim() || 'https://aibeego.com';

  const rawSubject = typeof obj.subject === 'string' ? obj.subject.trim() : '';
  const rawPreheader =
    typeof obj.preheader === 'string'
      ? obj.preheader.trim()
      : typeof obj.previewText === 'string'
        ? obj.previewText.trim()
        : '';

  if (!rawSubject) return null;

  const subject = clampTextLength(rawSubject, 60);
  let preheader = rawPreheader ? clampTextLength(rawPreheader, 95) : fb.preheader;
  if (preheader.toLowerCase() === subject.toLowerCase()) {
    preheader = fb.preheader;
  }

  let headingBlock: EmailGeneratedHeadingBlock | null = null;
  let imageBlock: EmailGeneratedImageBlock | null = null;
  let textBlock: EmailGeneratedTextBlock | null = null;
  let buttonBlock: EmailGeneratedButtonBlock | null = null;

  if (Array.isArray(obj.blocks) && obj.blocks.length > 0) {
    for (const item of obj.blocks) {
      if (!item || typeof item !== 'object') continue;
      const b = item as Record<string, unknown>;
      const kind = typeof b.type === 'string' ? b.type.trim().toUpperCase() : '';
      if (kind === 'HEADING' && !headingBlock) {
        const rawHeading = typeof b.content === 'string' ? b.content.trim() : '';
        const content = rawHeading
          ? rawHeading.includes('{{firstName}}')
            ? rawHeading
            : `${rawHeading.replace(/[,!.:]+$/, '')} {{firstName}},`
          : fb.heading;
        headingBlock = { type: 'HEADING', content };
      } else if (kind === 'IMAGE' && !imageBlock) {
        const imageIdea =
          typeof b.imageIdea === 'string' && b.imageIdea.trim()
            ? b.imageIdea.trim()
            : (fb.blocks[1] as EmailGeneratedImageBlock).imageIdea;
        const altText =
          typeof b.altText === 'string' && b.altText.trim()
            ? b.altText.trim()
            : (fb.blocks[1] as EmailGeneratedImageBlock).altText;
        const src =
          typeof b.src === 'string' && /^https?:\/\//i.test(b.src.trim())
            ? b.src.trim()
            : undefined;
        imageBlock = { type: 'IMAGE', imageIdea, altText, ...(src ? { src } : {}) };
      } else if (kind === 'TEXT' && !textBlock) {
        const rawText = typeof b.content === 'string' && b.content.trim() ? b.content.trim() : '';
        if (rawText) {
          const clean = stripEmailHtmlToText(sanitizeEmailRichHtml(rawText)) || rawText;
          const withCompany = ensureKeepVariablesInContent(clean, '', true).text;
          const suggestedLinkText =
            typeof b.suggestedLinkText === 'string' && b.suggestedLinkText.trim()
              ? b.suggestedLinkText.trim()
              : 'xem chi tiết giải pháp';
          textBlock = {
            type: 'TEXT',
            content: withCompany,
            suggestedLinkText,
          };
        }
      } else if (kind === 'BUTTON' && !buttonBlock) {
        const label =
          typeof b.label === 'string' && b.label.trim() ? b.label.trim() : 'Đặt lịch ngay';
        const rawUrl = typeof b.url === 'string' ? b.url.trim() : '';
        const url =
          rawUrl && rawUrl !== '{{targetUrl}}' && /^https?:\/\//i.test(rawUrl) ? rawUrl : targetUrl;
        buttonBlock = { type: 'BUTTON', label, url };
      }
    }
  } else {
    // Support flat shape if LLM answered flat fields
    const headingText = typeof obj.heading === 'string' ? obj.heading.trim() : '';
    const bodyText = typeof obj.body === 'string' ? obj.body.trim() : '';
    const ctaLabel = typeof obj.ctaLabel === 'string' ? obj.ctaLabel.trim() : '';
    if (!bodyText && !headingText) return null;
    if (headingText) {
      headingBlock = {
        type: 'HEADING',
        content: headingText.includes('{{firstName}}')
          ? headingText
          : `${headingText.replace(/[,!.:]+$/, '')} {{firstName}},`,
      };
    }
    if (bodyText) {
      textBlock = {
        type: 'TEXT',
        content: ensureKeepVariablesInContent(bodyText, '', true).text,
        suggestedLinkText: 'xem chi tiết giải pháp',
      };
    }
    if (ctaLabel) {
      buttonBlock = { type: 'BUTTON', label: ctaLabel, url: targetUrl };
    }
  }

  return finalizeFullGenerateResult({
    subject,
    preheader,
    heading: headingBlock ?? (fb.blocks[0] as EmailGeneratedHeadingBlock),
    image: imageBlock ?? (fb.blocks[1] as EmailGeneratedImageBlock),
    text: textBlock ?? (fb.blocks[2] as EmailGeneratedTextBlock),
    button: buttonBlock ?? (fb.blocks[3] as EmailGeneratedButtonBlock),
    usedFallback: false,
  });
}

// ============================================================
// STEP 5 (Prompt 5) — A/B Subject & Preheader Suggestions
// ============================================================

export const EMAIL_SUBJECT_AB_ANGLES = [
  'Lợi ích trực tiếp',
  'Câu hỏi gợi tò mò',
  'Cá nhân hóa bằng {{company}}',
  'Ngắn gọn súc tích',
] as const;

export interface EmailSubjectSuggestInput {
  brandName?: string;
  tone?: EmailAiTone | string;
  summary: string;
}

export interface EmailSubjectAbOption {
  angle: string;
  subject: string;
  preheader: string;
}

export interface EmailSubjectSuggestResult {
  options: EmailSubjectAbOption[];
  usedFallback?: boolean;
}

function normalizeSubjectLine(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  // Avoid ALL-CAPS shouting (> 65% uppercase letters among alphabetic chars)
  const letters = clean.replace(/[^a-zA-ZÀ-ỹ]/g, '');
  const upperLetters = letters.replace(
    /[^A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸ]/g,
    '',
  );
  let normalized = clean;
  if (letters.length >= 6 && upperLetters.length / letters.length > 0.65) {
    normalized = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }
  return clampTextLength(normalized, 60);
}

export function buildSuggestSubjectsUserPrompt(input: EmailSubjectSuggestInput): string {
  const tone = resolveEmailTone(input.tone);
  const brand = input.brandName?.trim() || 'Ai Bee Go';
  const summary = input.summary.trim();

  return [
    'Dựa trên nội dung email sau, hãy viết 4 cặp Subject + Preheader tối ưu tỷ lệ mở trên điện thoại.',
    '',
    'Thông tin:',
    `- Tên thương hiệu: ${brand}`,
    `- Văn phong: ${tone.label} (${tone.toneInstruction})`,
    `- Nội dung chính: ${summary}`,
    '',
    'Yêu cầu:',
    '- Subject dài 30–55 ký tự, không viết hoa toàn bộ, tối đa 1 emoji (hoặc không dùng).',
    '- Preheader dài 40–90 ký tự, nối tiếp ý của Subject.',
    '- 4 cặp đại diện cho 4 góc: (1) Lợi ích trực tiếp, (2) Câu hỏi gợi tò mò, (3) Cá nhân hóa bằng {{company}}, (4) Ngắn gọn súc tích.',
    '',
    'Trả về JSON:',
    '{',
    '  "options": [',
    '    { "angle": "Lợi ích trực tiếp", "subject": "...", "preheader": "..." }',
    '  ]',
    '}',
  ].join('\n');
}

export function buildSuggestSubjectsFallback(
  input: EmailSubjectSuggestInput,
): EmailSubjectSuggestResult {
  const brand = input.brandName?.trim() || 'Ai Bee Go';
  const shortSummary = clampTextLength(
    input.summary.replace(/\s+/g, ' ').trim() || `Giải pháp marketing tự động từ ${brand}`,
    55,
  );
  return {
    options: [
      {
        angle: EMAIL_SUBJECT_AB_ANGLES[0],
        subject: clampTextLength(`Tiết kiệm thời gian vận hành cùng ${brand}`, 55),
        preheader: clampTextLength(
          `${shortSummary} — xem ngay quy trình triển khai nhanh cho đội ngũ của bạn.`,
          85,
        ),
      },
      {
        angle: EMAIL_SUBJECT_AB_ANGLES[1],
        subject: clampTextLength(`Đội ngũ bạn đã thử cách tối ưu mới từ ${brand}?`, 55),
        preheader: clampTextLength(
          `Khám phá bí quyết tự động hóa gọn nhẹ giúp tăng phản hồi khách hàng tuần này.`,
          85,
        ),
      },
      {
        angle: EMAIL_SUBJECT_AB_ANGLES[2],
        subject: clampTextLength(`Gợi ý riêng cho {{company}} từ ${brand}`, 55),
        preheader: clampTextLength(
          `Tài liệu và lịch trao đổi 15 phút dành riêng cho mục tiêu tăng trưởng của {{company}}.`,
          85,
        ),
      },
      {
        angle: EMAIL_SUBJECT_AB_ANGLES[3],
        subject: clampTextLength(`${brand}: Giải pháp Marketing tự động`, 55),
        preheader: clampTextLength(
          `Mở email để xem hướng dẫn chi tiết và đặt lịch demo nhanh trong tuần này.`,
          85,
        ),
      },
    ],
    usedFallback: true,
  };
}

export function validateSuggestSubjectsResponse(
  raw: unknown,
  input: EmailSubjectSuggestInput,
): EmailSubjectSuggestResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.options) || obj.options.length === 0) return null;

  const fallback = buildSuggestSubjectsFallback(input);
  const options: EmailSubjectAbOption[] = [];

  for (let i = 0; i < Math.min(4, obj.options.length); i++) {
    const item = obj.options[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const fbOpt = fallback.options[options.length]!;
    const angle =
      typeof rec.angle === 'string' && rec.angle.trim() ? rec.angle.trim() : fbOpt.angle;
    const rawSub = typeof rec.subject === 'string' ? normalizeSubjectLine(rec.subject) : '';
    if (!rawSub) continue;

    let subject = rawSub;
    if (options.length === 2 && !subject.includes('{{company}}') && subject.length <= 44) {
      subject = clampTextLength(`${subject} - {{company}}`, 58);
    }

    let preheader =
      typeof rec.preheader === 'string' && rec.preheader.trim()
        ? clampTextLength(rec.preheader.trim(), 95)
        : fbOpt.preheader;
    if (!preheader || preheader.toLowerCase() === subject.toLowerCase()) {
      preheader = fbOpt.preheader;
    }

    options.push({ angle, subject, preheader });
  }

  if (options.length === 0) return null;
  while (options.length < 4) {
    options.push(fallback.options[options.length]!);
  }

  return { options, usedFallback: false };
}

// ============================================================
// STEP 6 (Prompt 6) — Pre-send Deliverability Checklist
// ============================================================

export type EmailDeliverabilityStatus = 'good' | 'warning' | 'critical';

export type EmailDeliverabilityCheckKey =
  | 'valid_links'
  | 'alt_text'
  | 'unsubscribe_link'
  | 'spam_words'
  | 'subject_length'
  | 'variable_syntax';

export interface EmailDeliverabilityBlockInput {
  type: string;
  text?: string;
  html?: string;
  alt?: string;
  altText?: string;
  src?: string;
  url?: string;
  label?: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
}

export interface EmailDeliverabilityInput {
  subject: string;
  preheader?: string;
  blocks: EmailDeliverabilityBlockInput[];
  hasUnsubscribe?: boolean;
}

export interface EmailDeliverabilityCheckItem {
  key: EmailDeliverabilityCheckKey;
  label: string;
  passed: boolean;
  severity: 'ok' | 'warning' | 'error';
  message: string;
}

export interface EmailDeliverabilityResult {
  score: number;
  status: EmailDeliverabilityStatus;
  checks: EmailDeliverabilityCheckItem[];
  suggestions: string[];
  usedFallback?: boolean;
}

const SPAM_TRIGGER_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /miễn\s*phí\s*100%|100%\s*free|free\s*!!!/i, label: 'Miễn phí 100% / FREE!!!' },
  { re: /kiếm\s*tiền\s*nhanh|làm\s*giàu\s*nhanh/i, label: 'Kiếm tiền nhanh' },
  { re: /click\s*ngay|bấm\s*ngay\s*!!!/i, label: 'Click ngay' },
  { re: /trúng\s*thưởng|nhận\s*thưởng\s*lớn/i, label: 'Trúng thưởng' },
  { re: /!{3,}/, label: 'Dùng nhiều dấu chấm than (!!!)' },
  { re: /\b(?:BUY NOW|FREE MONEY|ACT NOW|URGENT)\b/, label: 'Từ spam tiếng Anh viết hoa' },
];

const KNOWN_MERGE_SET = new Set<string>(['firstName', 'email', 'company', 'name']);

function detectBrokenVariables(text: string): string[] {
  const issues: string[] = [];
  if (!text) return issues;

  // Mask valid {{tag}} first to catch stray {{ or }} or single {tag}
  let stripped = text;
  const validRe = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = validRe.exec(text)) !== null) {
    const varName = m[1]!;
    if (!KNOWN_MERGE_SET.has(varName)) {
      issues.push(`Biến không hợp lệ {{${varName}}}`);
    }
  }
  stripped = text.replace(validRe, ' ');

  if (stripped.includes('{{')) {
    issues.push('Thiếu dấu đóng ngoặc }} trong biến cá nhân hóa');
  }
  if (stripped.includes('}}')) {
    issues.push('Thừa/thiếu dấu mở ngoặc {{ trong biến cá nhân hóa');
  }
  const singleBrace = stripped.match(/\{([a-zA-Z0-9_]+)\}/g);
  if (singleBrace) {
    for (const s of singleBrace) {
      const inner = s.slice(1, -1);
      if (KNOWN_MERGE_SET.has(inner)) {
        issues.push(`Thiếu ngoặc kép cho biến ${s} (cần {{${inner}}})`);
      }
    }
  }
  return Array.from(new Set(issues));
}

function isValidHttpOrMergeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'https://' || trimmed === 'http://' || trimmed === '#') return false;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return false;
  if (/^\{\{\s*[a-zA-Z0-9_]+\s*\}\}$/.test(trimmed)) return true;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed);
}

/**
 * Deterministic deliverability & compliance checklist (also backs offline / fallback scoring).
 */
export function analyzeEmailDeliverability(
  input: EmailDeliverabilityInput,
): EmailDeliverabilityResult {
  const subject = (input.subject || '').trim();
  const preheader = (input.preheader || '').trim();
  const blocks = Array.isArray(input.blocks) ? input.blocks : [];

  // 1. Valid links check
  const invalidLinks: string[] = [];
  for (const b of blocks) {
    const kind = (b.type || '').toLowerCase();
    if (kind === 'button') {
      const url = (b.url || '').trim();
      if (!isValidHttpOrMergeUrl(url)) {
        invalidLinks.push(`Button "${b.label || 'CTA'}" có URL chưa hợp lệ (${url || 'trống'})`);
      }
    }
    if (kind === 'social') {
      for (const sUrl of [b.facebook, b.instagram, b.youtube, b.tiktok]) {
        if (sUrl && sUrl.trim() && !isValidHttpOrMergeUrl(sUrl)) {
          invalidLinks.push(`Link mạng xã hội chưa hợp lệ (${sUrl})`);
        }
      }
    }
    if (b.html) {
      const hrefRe = /<a\b[^>]*href\s*=\s*["']([^"']*)["']/gi;
      let hm: RegExpExecArray | null;
      while ((hm = hrefRe.exec(b.html)) !== null) {
        const href = hm[1] || '';
        if (!isValidHttpOrMergeUrl(href)) {
          invalidLinks.push(`Liên kết "${href || '#'}" chưa hợp lệ`);
        }
      }
    }
  }
  const linksPassed = invalidLinks.length === 0;

  // 2. Alt text check
  const missingAltImages: string[] = [];
  for (const b of blocks) {
    const kind = (b.type || '').toLowerCase();
    if (kind === 'image') {
      const alt = (b.alt ?? b.altText ?? '').trim();
      if (!alt) {
        missingAltImages.push('Khối Hình ảnh thiếu nội dung Alt text');
      }
    }
    if (b.html) {
      const imgRe = /<img\b([^>]*)>/gi;
      let im: RegExpExecArray | null;
      while ((im = imgRe.exec(b.html)) !== null) {
        const attrs = im[1] || '';
        const altMatch = attrs.match(/\balt\s*=\s*["']([^"']*)["']/i);
        if (!altMatch || !altMatch[1]?.trim()) {
          missingAltImages.push('Ảnh chèn trong đoạn Text thiếu thuộc tính alt');
        }
      }
    }
  }
  const altPassed = missingAltImages.length === 0;

  // 3. Unsubscribe check
  const hasUnsubDetected = blocks.some((b) => {
    const kind = (b.type || '').toLowerCase();
    const combined = `${b.text || ''} ${b.html || ''}`.toLowerCase();
    if (kind === 'footer') {
      return /hủy đăng ký|huy dang ky|unsubscribe|ngừng nhận/.test(combined);
    }
    return /hủy đăng ký|unsubscribe/.test(combined);
  });
  const unsubPassed =
    typeof input.hasUnsubscribe === 'boolean' ? input.hasUnsubscribe : hasUnsubDetected;

  // 4. Spam words check
  const allCopyParts = [
    subject,
    preheader,
    ...blocks.map((b) => `${b.text || ''} ${stripEmailHtmlToText(b.html || '')} ${b.label || ''}`),
  ].join('\n');

  const spamHits: string[] = [];
  for (const pat of SPAM_TRIGGER_PATTERNS) {
    if (pat.re.test(allCopyParts)) {
      spamHits.push(pat.label);
    }
  }
  // Check ALL CAPS shouting in subject
  const subjLetters = subject.replace(/[^a-zA-ZÀ-ỹ]/g, '');
  const subjUpper = subjLetters.replace(
    /[^A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸ]/g,
    '',
  );
  if (subjLetters.length >= 10 && subjUpper.length / subjLetters.length > 0.7) {
    spamHits.push('Tiêu đề viết HOA quá nhiều');
  }
  const spamPassed = spamHits.length === 0;

  // 5. Subject & Preheader mobile length
  let subjPassed = true;
  let subjMessage = 'Độ dài Subject phù hợp hiển thị mobile';
  if (!subject) {
    subjPassed = false;
    subjMessage = 'Chưa nhập Subject cho email';
  } else if (subject.length > 60) {
    subjPassed = false;
    subjMessage = `Subject dài ${subject.length} ký tự (khuyến nghị ≤ 60 để tránh bị cắt trên mobile)`;
  }

  // 6. Merge variable syntax check
  const varIssues: string[] = [];
  varIssues.push(...detectBrokenVariables(subject));
  varIssues.push(...detectBrokenVariables(preheader));
  for (const b of blocks) {
    varIssues.push(...detectBrokenVariables(b.text || ''));
    varIssues.push(...detectBrokenVariables(stripEmailHtmlToText(b.html || '')));
    varIssues.push(...detectBrokenVariables(b.label || ''));
  }
  const uniqueVarIssues = Array.from(new Set(varIssues));
  const varsPassed = uniqueVarIssues.length === 0;

  const checks: EmailDeliverabilityCheckItem[] = [
    {
      key: 'valid_links',
      label: 'Link hợp lệ',
      passed: linksPassed,
      severity: linksPassed ? 'ok' : 'error',
      message: linksPassed ? 'Tất cả nút CTA và liên kết đều hợp lệ' : invalidLinks[0]!,
    },
    {
      key: 'alt_text',
      label: 'Alt text',
      passed: altPassed,
      severity: altPassed ? 'ok' : 'warning',
      message: altPassed ? 'Hình ảnh đều có Alt text mô tả rõ' : missingAltImages[0]!,
    },
    {
      key: 'unsubscribe_link',
      label: 'Hủy đăng ký',
      passed: unsubPassed,
      severity: unsubPassed ? 'ok' : 'error',
      message: unsubPassed
        ? 'Footer đã có hướng dẫn Hủy đăng ký'
        : 'Thiếu liên kết / nội dung Hủy đăng ký ở Footer (bắt buộc để tránh bị đánh spam)',
    },
    {
      key: 'spam_words',
      label: 'Từ khóa Spam',
      passed: spamPassed,
      severity: spamPassed ? 'ok' : 'error',
      message: spamPassed
        ? 'Không phát hiện từ ngữ kích hoạt bộ lọc Spam'
        : `Phát hiện dấu hiệu spam: ${spamHits.join(', ')}`,
    },
    {
      key: 'subject_length',
      label: 'Tiêu đề mobile',
      passed: subjPassed,
      severity: subjPassed ? 'ok' : 'warning',
      message: subjMessage,
    },
    {
      key: 'variable_syntax',
      label: 'Cú pháp biến',
      passed: varsPassed,
      severity: varsPassed ? 'ok' : 'error',
      message: varsPassed
        ? 'Các biến {{firstName}}, {{company}}, {{email}} đúng cú pháp'
        : uniqueVarIssues[0]!,
    },
  ];

  const deductions: Record<EmailDeliverabilityCheckKey, number> = {
    spam_words: 30,
    unsubscribe_link: 25,
    valid_links: 20,
    variable_syntax: 20,
    alt_text: 12,
    subject_length: 12,
  };

  let score = 100;
  for (const c of checks) {
    if (!c.passed) {
      score -= deductions[c.key];
    }
  }
  score = Math.max(0, score);

  const failedCount = checks.filter((c) => !c.passed).length;
  const status: EmailDeliverabilityStatus =
    score >= 75 && spamPassed && varsPassed
      ? 'good'
      : score < 50 || failedCount >= 3
        ? 'critical'
        : 'warning';

  const suggestions: string[] = [];
  if (!spamPassed) {
    suggestions.push(
      'Loại bỏ cụm từ giật gân ("MIỄN PHÍ 100%", "CLICK NGAY!!!", viết HOA toàn bộ) khỏi tiêu đề và nội dung.',
    );
  }
  if (!unsubPassed) {
    suggestions.push(
      'Bổ sung block Footer chứa hướng dẫn Hủy đăng ký để tuân thủ chuẩn gửi email.',
    );
  }
  if (!altPassed) {
    suggestions.push('Điền Alt text mô tả ngắn gọn cho tất cả block Hình ảnh.');
  }
  if (!linksPassed) {
    suggestions.push(
      'Cập nhật đầy đủ URL bắt đầu bằng https:// cho các nút Button CTA và liên kết.',
    );
  }
  if (!varsPassed) {
    suggestions.push(`Kiểm tra lại cú pháp biến cá nhân hóa (${uniqueVarIssues.join('; ')}).`);
  }
  if (!subjPassed) {
    suggestions.push('Giữ Subject dưới 55–60 ký tự để hiển thị trọn vẹn trên màn hình điện thoại.');
  }

  return {
    score,
    status,
    checks,
    suggestions,
    usedFallback: true,
  };
}

export function buildDeliverabilityCheckUserPrompt(input: EmailDeliverabilityInput): string {
  const hasUnsubscribe =
    typeof input.hasUnsubscribe === 'boolean'
      ? input.hasUnsubscribe
      : (analyzeEmailDeliverability(input).checks.find((c) => c.key === 'unsubscribe_link')
          ?.passed ?? false);

  return [
    'Hãy kiểm tra nhanh mẫu email marketing sau trước khi gửi và trả về đánh giá ngắn gọn, thiết thực.',
    '',
    'Dữ liệu mẫu email:',
    `- Subject: ${input.subject || ''}`,
    `- Preheader: ${input.preheader || ''}`,
    `- Nội dung các block (JSON): ${JSON.stringify(input.blocks || [])}`,
    `- Có link Hủy đăng ký trong Footer: ${hasUnsubscribe}`,
    '',
    'Kiểm tra các mục:',
    '1. Từ ngữ có nguy cơ rơi vào mục Spam.',
    '2. Độ dài Subject và Preheader (có bị cắt trên mobile không).',
    '3. Lỗi cú pháp biến cá nhân hóa ({{...}} thiếu ngoặc hoặc sai tên).',
    '4. Chất lượng alt text của ảnh và lời kêu gọi hành động (CTA).',
    '',
    'Trả về JSON:',
    '{',
    '  "score": 85,',
    '  "status": "good",',
    '  "checks": [',
    '    { "key": "spam_words", "passed": true, "message": "Không phát hiện từ ngữ spam nặng" },',
    '    { "key": "subject_length", "passed": true, "message": "Độ dài phù hợp hiển thị mobile" }',
    '  ],',
    '  "suggestions": ["Gợi ý cải thiện cụ thể 1..."]',
    '}',
  ].join('\n');
}

export function validateDeliverabilityResponse(
  raw: unknown,
  input: EmailDeliverabilityInput,
): EmailDeliverabilityResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const baseline = analyzeEmailDeliverability(input);

  // Build map of deterministic checks, preserving deterministic failures (never allow hallucinated pass on broken syntax/spam/links/alt/unsub)
  const aiByKey = new Map<string, { passed?: boolean; message?: string }>();
  if (Array.isArray(obj.checks)) {
    for (const item of obj.checks) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const k = typeof rec.key === 'string' ? rec.key.trim() : '';
      if (!k) continue;
      aiByKey.set(k, {
        passed: typeof rec.passed === 'boolean' ? rec.passed : undefined,
        message:
          typeof rec.message === 'string' && rec.message.trim() ? rec.message.trim() : undefined,
      });
    }
  }

  const mergedChecks = baseline.checks.map((base) => {
    const ai = aiByKey.get(base.key);
    if (!ai) return base;
    // Never let AI override a deterministic failure; allow AI to flag an additional issue if base passed.
    const passed = base.passed ? (ai.passed ?? true) : false;
    const severity: EmailDeliverabilityCheckItem['severity'] = passed
      ? 'ok'
      : base.key === 'alt_text' || base.key === 'subject_length'
        ? 'warning'
        : 'error';
    return {
      ...base,
      passed,
      severity,
      message: !base.passed ? base.message : ai.message || base.message,
    };
  });

  const aiScore =
    typeof obj.score === 'number' && Number.isFinite(obj.score) ? obj.score : baseline.score;
  const cappedScore = Math.max(0, Math.min(100, Math.min(Math.round(aiScore), baseline.score)));
  const finalScore = mergedChecks.every((c) => c.passed) ? Math.max(75, cappedScore) : cappedScore;

  const hasErrorFail = mergedChecks.some((c) => !c.passed && c.severity === 'error');
  const status: EmailDeliverabilityStatus =
    finalScore >= 75 && !hasErrorFail
      ? 'good'
      : finalScore < 50 || mergedChecks.filter((c) => !c.passed).length >= 3
        ? 'critical'
        : 'warning';

  const aiSuggestions = Array.isArray(obj.suggestions)
    ? obj.suggestions
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim())
    : [];
  const mergedSuggestions = Array.from(new Set([...baseline.suggestions, ...aiSuggestions])).slice(
    0,
    6,
  );

  return {
    score: finalScore,
    status,
    checks: mergedChecks,
    suggestions: mergedSuggestions,
    usedFallback: false,
  };
}
