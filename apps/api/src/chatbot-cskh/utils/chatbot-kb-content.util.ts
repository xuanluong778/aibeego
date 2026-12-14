/** Làm sạch nội dung KB — loại YAML frontmatter, metadata, raw structure */

const METADATA_LINE =
  /^(title|slug|language|last_updated|intended_use|primary_website|description|version|author|tags?|metadata):\s*.+$/gim;

const YAML_FRONTMATTER = /^---\s*\n[\s\S]*?\n---\s*\n?/;

export function stripKbMetadata(raw: string): string {
  let text = raw.trim();
  text = text.replace(YAML_FRONTMATTER, '');
  text = text.replace(METADATA_LINE, '');
  text = text.replace(/^#+\s*Kho kiến thức[^\n]*\n?/gim, '');
  text = text.replace(/internal:\/\/[^\s]+/g, '');
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

function tokenizeForMatch(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[\s,.;:!?()[\]/-]+/)
    .filter((t) => t.length >= 2);
}

const GENERIC_KB_HEADERS =
  /thông tin nhận diện|giới thiệu doanh nghiệp|về công ty|liên hệ hotline|địa chỉ văn phòng/i;

const URL_LINE = /https?:\/\/[^\s)]+/gi;

export function isPersonnelQuestion(text: string): boolean {
  return /sếp|sep\b|boss|giám đốc|giam doc|ceo|founder|người đại diện|ai là ai|là ai|ai đứng đầu|chủ công ty/i.test(
    text,
  );
}

export function isBuoiCountQuestion(text: string): boolean {
  return /bao nhiêu buổi|mấy buổi|dạy mấy|học mấy buổi|thời lượng|lịch học|buổi học/i.test(text);
}

export function isPriceQuestion(text: string): boolean {
  return /giá|học phí|chi phí|bao nhiêu tiền|mấy triệu|báo giá/i.test(text);
}

export function countUrls(text: string): number {
  return (text.match(URL_LINE) ?? []).length;
}

export function looksLikeUrlList(text: string): boolean {
  if (!text?.trim()) return false;
  const urls = countUrls(text);
  if (urls >= 2) return true;
  if (urls >= 1 && text.trim().startsWith('- http')) return true;
  return /^-\s*https?:\/\//m.test(text) && urls >= 1;
}

/** Loại URL và metadata — chỉ giữ câu trả lời tự nhiên */
export function sanitizeKbAnswerText(text: string): string {
  let out = stripKbMetadata(text);
  out = out.replace(URL_LINE, '').replace(/Nguồn:\s*/gi, '');
  out = out
    .replace(/^-\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  out = out.replace(/\s{2,}/g, ' ').trim();
  return out;
}

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function sectionMatchesTopic(section: string, topic?: string): boolean {
  if (!topic?.trim()) return true;
  const hay = normalizeVi(section);
  const t = normalizeVi(topic);
  if (/seo/.test(t) && /dao tao seo|đào tạo seo|seo chuyen/i.test(hay)) return true;
  if (
    /digital marketing|marketing online/.test(t) &&
    /digital marketing|marketing online|khoa-hoc-digital/i.test(hay)
  )
    return true;
  if (/facebook|quảng cáo/.test(t) && /facebook|quang cao|ads/i.test(hay)) return true;
  if (/website|web/.test(t) && /website|web/i.test(hay)) return true;
  return hay.includes(t.replace(/\s+/g, ' ').slice(0, 12));
}

/** Trích số buổi — không suy diễn từ "bài" */
export function extractBuoiAnswer(raw: string, query: string, topic?: string): string {
  const cleaned = stripKbMetadata(raw);
  const section =
    findBestMarkdownSection(cleaned, [topic, query].filter(Boolean).join(' ')) ?? cleaned;
  if (topic && !sectionMatchesTopic(section, topic)) return '';
  const m = section.match(/\*\*(\d+)\s*buổi\*\*|(?:^|\s)(\d+)\s*buổi(?:\s|$|[,.])/im);
  if (!m) return '';
  const n = (m[1] ?? m[2] ?? '').trim();
  if (!n) return '';
  const label = topic?.trim() || 'khóa học';
  return `khóa ${label} bên em có ${n} buổi, học kèm 1:1 và thực hành trên dự án thực tế`;
}

function isTrainingPriceQuery(query: string, topic?: string): boolean {
  const q = `${topic ?? ''} ${query}`;
  return /khóa học|khoa hoc|đào tạo|dao tao|học phí|hoc phi|học seo|khoá học|khoa seo/i.test(q);
}

function isServicePricingSection(section: string): boolean {
  const hay = normalizeVi(section);
  return (
    /dich vu seo|goi seo|seo basic|seo premium|starter|gold|premium|bang gia dich vu/.test(hay) &&
    !/dao tao seo|khoa hoc|giao trinh/.test(hay)
  );
}

function isTrainingSection(section: string): boolean {
  return /đào tạo seo|dao tao seo|khóa học|khoa hoc|giáo trình/i.test(normalizeVi(section));
}

function extractPriceFromSection(section: string, topic?: string, trainingOnly = false): string {
  const priceBlock = section.match(/##\s*Giá[\s\S]{0,600}/i)?.[0] ?? section;
  const priceMatch =
    priceBlock.match(/\*\*([\d.,]+\s*(?:triệu|đ|đồng|VND)[^*]*)\*\*/i) ??
    priceBlock.match(/(\d[\d.,]*\s*(?:triệu|đồng|VND|đ\/khóa))/i);
  if (priceMatch?.[1]) {
    const price = priceMatch[1].replace(/\*/g, '').trim();
    return topic ? `Dạ học phí ${topic} là ${price} ạ.` : `Dạ mức học phí là ${price} ạ.`;
  }

  if (
    trainingOnly ||
    /không thấy bảng giá|chưa có bảng giá|liên hệ.*học phí|nhận học phí/i.test(priceBlock)
  ) {
    return topic
      ? `Dạ về học phí ${topic}, em chưa có bảng giá công khai trong hệ thống. Anh/chị vui lòng liên hệ Thế Giới DIGI để nhận học phí và chương trình ưu đãi hiện tại ạ.`
      : `Dạ em chưa có bảng giá công khai trong hệ thống. Anh/chị vui lòng liên hệ Thế Giới DIGI để nhận học phí và ưu đãi hiện tại ạ.`;
  }
  return '';
}

/** Trích giá hoặc hướng dẫn liên hệ từ KB — không trả URL */
export function extractPriceAnswer(raw: string, query: string, topic?: string): string {
  const cleaned = stripKbMetadata(raw);
  const trainingQuery = isTrainingPriceQuery(query, topic);
  const ragQuery = [topic, query].filter(Boolean).join(' ');
  let section = findBestMarkdownSection(cleaned, ragQuery) ?? cleaned;

  if (trainingQuery) {
    if (isServicePricingSection(section)) {
      section = findBestMarkdownSection(cleaned, `${topic ?? ''} đào tạo SEO khóa học`) ?? section;
    }
    if (!isTrainingSection(section)) return '';
    return extractPriceFromSection(section, topic, true);
  }

  if (topic && !sectionMatchesTopic(section, topic)) return '';
  return extractPriceFromSection(section, topic, false);
}

/** Trích thông tin lãnh đạo từ KB */
export function extractLeadershipAnswer(raw: string): string {
  const cleaned = stripKbMetadata(raw);
  if (!/lưu xuân lượng|luu xuan luong/i.test(cleaned)) return '';
  if (/ceo|founder|giám đốc|giam doc/i.test(cleaned)) {
    return 'Dạ sếp/giám đốc của công ty là anh Lưu Xuân Lượng — CEO & Founder Thế Giới DIGI ạ.';
  }
  if (/người đại diện|dai dien/i.test(cleaned)) {
    return 'Dạ người đại diện pháp lý của Thế Giới DIGI là anh Lưu Xuân Lượng ạ.';
  }
  return '';
}

/** Kiểm tra excerpt có trả lời được câu hỏi hiện tại không */
export function kbExcerptAnswersQuery(excerpt: string, userText: string): boolean {
  if (!excerpt?.trim() || looksLikeUrlList(excerpt)) return false;
  const sanitized = sanitizeKbAnswerText(excerpt);
  if (!sanitized || looksLikeUrlList(sanitized)) return false;

  const q = normalizeVi(userText);
  const hay = normalizeVi(sanitized);

  if (isPersonnelQuestion(userText)) {
    return /luu xuan luong|lưu xuân lượng|ceo|founder|giam doc|nguoi dai dien/.test(hay);
  }

  if (isBuoiCountQuestion(userText)) {
    return /\d+\s*buoi\b/.test(hay);
  }

  if (isPriceQuestion(userText)) {
    return (
      /\d[\d.,]*\s*(trieu|dong|vnd|d\/khoa)/.test(hay) ||
      /lien he.*(hoc phi|bao gia|uu dai)|khong thay bang gia|chua co bang gia/.test(hay)
    );
  }

  const shortFactual = /\d+\s*buoi\b|\d[\d.,]*\s*(trieu|dong|vnd)/.test(hay);
  if (!shortFactual && sanitized.length < 25) return false;
  if (GENERIC_KB_HEADERS.test(sanitized) && sanitized.length < 120) return false;
  if (/^\d+\.\s*thông tin nhận diện/i.test(sanitized.trim())) return false;

  const specificChecks: Array<{ re: RegExp; terms: string[] }> = [
    {
      re: /online|offline|trực tiếp|zoom/,
      terms: ['online', 'offline', 'zoom', 'truc tiep', 'tai lop', 'remote'],
    },
    {
      re: /quy trình|bao lâu|triển khai/,
      terms: ['quy trinh', 'buoc', 'ngay', 'tuan', 'trien khai', 'timeline'],
    },
  ];

  for (const { re, terms } of specificChecks) {
    if (re.test(q)) {
      return terms.some((t) => hay.includes(t)) || scoreParagraphForQuery(sanitized, userText) >= 2;
    }
  }

  return scoreParagraphForQuery(sanitized, userText) >= 1 || !GENERIC_KB_HEADERS.test(sanitized);
}

function findBestMarkdownSection(cleaned: string, query: string): string | undefined {
  const parts = cleaned.split(/\n(?=#+\s)/).filter((p) => p.trim().length > 40);
  if (parts.length <= 1) return undefined;

  const qNorm = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  let best: string | undefined;
  let bestScore = -Infinity;
  for (const part of parts) {
    const header = (part.split('\n')[0] ?? '').toLowerCase();
    let score = scoreParagraphForQuery(part.slice(0, 800), query);
    if (
      /đào tạo seo|seo chuyên|khoa.*seo|khoá.*seo/i.test(header) &&
      /seo|học|buổi|buoi|khoa|khóa|giá|gia/.test(qNorm)
    ) {
      score += 8;
    }
    if (
      /dịch vụ seo/i.test(header) &&
      /học|buổi|buoi|khoa|khóa|đào tạo|giá|gia|khóa học|học phí/.test(qNorm)
    )
      score -= 8;
    if (
      /ceo|founder|lưu xuân|luu xuan|người đại diện/i.test(header) &&
      /sep|boss|giam doc|ceo|founder|là ai|ai là/.test(qNorm)
    ) {
      score += 10;
    }
    if (/quảng cáo|facebook ads/i.test(header) && /quảng cáo|facebook|ads/.test(qNorm)) score += 5;
    if (/thiết kế website|website/i.test(header) && /website|web/.test(qNorm)) score += 5;
    if (/digital marketing/i.test(header) && /digital|marketing online/.test(qNorm)) score += 5;
    if (countUrls(part) > 2) score -= countUrls(part) * 2;
    if (score > bestScore) {
      bestScore = score;
      best = part;
    }
  }
  return bestScore >= 2 ? best : undefined;
}

function pickParagraphsFromText(text: string, _query?: string): string[] {
  return text
    .split(/\n\s*\n+/)
    .map((p) => sanitizeKbAnswerText(p.replace(/^#+\s*/gm, '').trim()))
    .filter(
      (p) =>
        p.length >= 30 &&
        !looksLikeUrlList(p) &&
        !/^[{[\]"']/.test(p) &&
        !/^(title|slug|language|last_updated):/i.test(p) &&
        !/^---/.test(p) &&
        !/^>\s/.test(p) &&
        !/^Tài liệu này tổng hợp/i.test(p) &&
        !/^THẾ GIỚI DIGI — DỮ LIỆU WEBSITE/i.test(p) &&
        !/^Mục tiêu:/i.test(p) &&
        !GENERIC_KB_HEADERS.test(p),
    );
}

function scoreParagraphForQuery(paragraph: string, query?: string): number {
  if (!query?.trim()) return 0;
  if (looksLikeUrlList(paragraph)) return -10;
  const qTokens = tokenizeForMatch(query);
  if (!qTokens.length) return 0;
  const hay = normalizeVi(paragraph);
  let score = 0;
  for (const t of qTokens) {
    if (hay.includes(t)) score += 1;
  }
  if (/^\d+\.\s/.test(paragraph.trim()) && paragraph.length < 80) score -= 2;
  if (/^thông tin nhận diện|^mục tiêu:|^tài liệu này/i.test(paragraph)) score -= 1;
  if (isBuoiCountQuestion(query) && /\d+\s*buoi\b/.test(hay)) score += 6;
  if (
    isBuoiCountQuestion(query) &&
    /giao trinh.*bai|bai hoc/.test(hay) &&
    !/\d+\s*buoi\b/.test(hay)
  )
    score -= 5;
  if (isPriceQuestion(query) && /\d[\d.,]*\s*(trieu|dong|vnd)/.test(hay)) score += 5;
  if (countUrls(paragraph) > 0) score -= countUrls(paragraph) * 2;
  return score;
}

/** Template liệt kê dịch vụ — LLM hay sinh khi KB yếu */
export function looksLikeServiceListTemplate(text: string): boolean {
  if (!text?.trim()) return false;
  return (
    /bên em có.{0,30}(thiết kế website|website).{0,80}(seo|quảng cáo|đào tạo)/i.test(text) ||
    /tư vấn sơ bộ hoặc chuyển chuyên viên/i.test(text) ||
    /Anh\/chị chọn cách nào/i.test(text) ||
    /Anh\/chị quan tâm SEO.{0,40}tư vấn sơ bộ/i.test(text)
  );
}

/** Trích đoạn văn bản tự nhiên — không trả metadata/slug/URL; ưu tiên section/đoạn khớp query */
export function extractReadableKbExcerpt(raw: string, maxLen = 280, query?: string): string {
  const cleaned = stripKbMetadata(raw);
  if (!cleaned) return '';

  const section = query?.trim() ? findBestMarkdownSection(cleaned, query) : undefined;
  const source = section ?? cleaned;
  let paragraphs = pickParagraphsFromText(source, query);

  if (query?.trim() && isBuoiCountQuestion(query)) {
    const buoiLine = source
      .split('\n')
      .map((l) => sanitizeKbAnswerText(l.replace(/^#+\s*/, '').trim()))
      .find((l) => l.length >= 8 && /\d+\s*buổi/i.test(l) && !looksLikeUrlList(l));
    if (buoiLine) paragraphs = [buoiLine, ...paragraphs];
  }

  if (query?.trim() && isPersonnelQuestion(query)) {
    const personLine = source
      .split('\n')
      .map((l) => sanitizeKbAnswerText(l.replace(/^#+\s*\d+\.\s*/, '').trim()))
      .find(
        (l) =>
          l.length >= 10 &&
          /lưu xuân lượng|người đại diện|ceo|founder|giám đốc/i.test(l) &&
          !looksLikeUrlList(l),
      );
    if (personLine) paragraphs = [personLine, ...paragraphs];
  }

  let best = paragraphs[0];
  if (query?.trim() && paragraphs.length > 0) {
    let bestScore = -Infinity;
    for (const p of paragraphs) {
      const s = scoreParagraphForQuery(p, query);
      if (s > bestScore) {
        bestScore = s;
        best = p;
      }
    }
    if (bestScore <= 0) {
      const lineHits = source
        .split('\n')
        .map((l) => sanitizeKbAnswerText(l.trim()))
        .filter(
          (l) => l.length >= 15 && !looksLikeUrlList(l) && scoreParagraphForQuery(l, query) > 0,
        );
      if (lineHits.length) best = lineHits.join('. ');
    }
  }

  const flat = sanitizeKbAnswerText(
    (best ?? cleaned.replace(/\n+/g, ' ').trim()).replace(/\s+/g, ' ').trim(),
  );
  if (!flat || looksLikeUrlList(flat)) return '';
  if (flat.length <= maxLen) return flat;
  const cut = flat.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function looksLikeOffBrandSpaLeak(text: string): boolean {
  if (!text?.trim()) return false;
  return /gội đầu|dưỡng sinh|liệu trình gội|\bspa massage|massage body|trị mụn dưỡng sinh/i.test(
    text,
  );
}

export function looksLikeRawKbLeak(text: string): boolean {
  if (!text?.trim()) return false;
  const t = text.trim();
  if (looksLikeUrlList(t)) return true;
  if (YAML_FRONTMATTER.test(t)) return true;
  if (/^(title|slug|language|last_updated|intended_use|primary_website):/im.test(t)) return true;
  if (/\btitle:\s*["']/.test(t) && /\bslug:\s*/.test(t)) return true;
  if (/rag_knowledge|embeddingCount|vector_data|frontmatter/i.test(t)) return true;
  if (/^---\s*\n/.test(t) && /slug:/.test(t)) return true;
  if (t.includes('Kho kiến thức Chatbot') && t.includes('slug:')) return true;
  return false;
}
