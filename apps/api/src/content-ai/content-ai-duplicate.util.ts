import { slugifyVi } from './content-ai-seo-scorer';

export type DuplicateMatchType = 'exact' | 'shared_intent' | 'related_intent';

export type DuplicateEvalResult = {
  matched: boolean;
  matchType: DuplicateMatchType;
  matchLabel: string;
  similarity: number;
  reason: string;
};

const FILLER_MODIFIERS = new Set([
  'dich',
  'vu',
  'tai',
  'nha',
  'tan',
  'noi',
  'uy',
  'tin',
  'gia',
  're',
  'tot',
  'nhat',
  'chuyen',
  'nghiep',
  'nhanh',
  'chong',
  'hang',
  'dau',
  'chat',
  'luong',
  'cao',
  'bao',
  'hanh',
  'bang',
  'bao_gia',
  'huong',
  'dan',
  'cach',
  'chi',
  'tiet',
  'top',
  'review',
  'danh',
  'trung',
  'tam',
  'tiem',
  'cua',
  'hang',
  'cong',
  'ty',
  'don',
  'vi',
  'cho',
  'va',
  'o',
  'khu',
  'vuc',
  'gan',
  'day',
  'moi',
  'nam',
  '2023',
  '2024',
  '2025',
  '2026',
  '2027',
  '24h',
  '247',
  'online',
  'tu',
  'xa',
]);

const COMPOUND_PHRASES: Array<[RegExp, string]> = [
  [/\bmay\s+vi\s+tinh\b/g, 'may_tinh'],
  [/\bvi\s+tinh\b/g, 'may_tinh'],
  [/\bmay\s+tinh\b/g, 'may_tinh'],
  [/\bpc\b/g, 'may_tinh'],
  [/\bmay\s+in\b/g, 'may_in'],
  [/\bmay\s+lanh\b/g, 'may_lanh'],
  [/\bdieu\s+hoa\b/g, 'may_lanh'],
  [/\bmay\s+giat\b/g, 'may_giat'],
  [/\btu\s+lanh\b/g, 'tu_lanh'],
  [/\bdien\s+thoai\b/g, 'dien_thoai'],
  [/\bmay\s+chieu\b/g, 'may_chieu'],
  [/\bmay\s+photocopy\b/g, 'may_photocopy'],
  [/\bcai\s+dat\s+win(?:dows)?\b/g, 'cai_win'],
  [/\bcai\s+win(?:dows)?\b/g, 'cai_win'],
  [/\bnap\s+muc\b/g, 'nap_muc'],
  [/\bbom\s+muc\b/g, 'nap_muc'],
  [/\bdo\s+muc\b/g, 'nap_muc'],
  [/\bthay\s+muc\b/g, 'nap_muc'],
  [/\bve\s+sinh\b/g, 've_sinh'],
  [/\bsua\s+chua\b/g, 'sua'],
  [/\bcai\s+dat\b/g, 'cai'],
  [/\bphan\s+mem\b/g, 'phan_mem'],
  [/\bman\s+hinh\b/g, 'man_hinh'],
  [/\bthay\s+pin\b/g, 'thay_pin'],
  [/\bthiet\s+ke\b/g, 'thiet_ke'],
  [/\bdao\s+tao\b/g, 'dao_tao'],
  [/\bkhoa\s+hoc\b/g, 'dao_tao'],
  [/\bquang\s+cao\b/g, 'quang_cao'],
  // Location compounds (Vietnamese districts / cities)
  [/\b(?:quan|q)\s*\.?\s*(\d{1,2})\b/g, 'quan_$1'],
  [/\b(?:phuong|p)\s*\.?\s*(\d{1,2})\b/g, 'phuong_$1'],
  [/\b(?:quan\s+)?tan\s+binh\b/g, 'loc_tan_binh'],
  [/\b(?:quan\s+)?tan\s+phu\b/g, 'loc_tan_phu'],
  [/\b(?:quan\s+)?phu\s+nhuan\b/g, 'loc_phu_nhuan'],
  [/\b(?:quan\s+)?binh\s+thanh\b/g, 'loc_binh_thanh'],
  [/\b(?:quan\s+)?binh\s+tan\b/g, 'loc_binh_tan'],
  [/\b(?:quan\s+)?go\s+vap\b/g, 'loc_go_vap'],
  [/\b(?:quan\s+|tp\s+)?thu\s+duc\b/g, 'loc_thu_duc'],
  [/\b(?:huyen\s+)?nha\s+be\b/g, 'loc_nha_be'],
  [/\b(?:huyen\s+)?hoc\s+mon\b/g, 'loc_hoc_mon'],
  [/\b(?:huyen\s+)?binh\s+chanh\b/g, 'loc_binh_chanh'],
  [/\b(?:huyen\s+)?cu\s+chi\b/g, 'loc_cu_chi'],
  [/\b(?:huyen\s+)?can\s+gio\b/g, 'loc_can_gio'],
  [/\bbien\s+hoa\b/g, 'loc_bien_hoa'],
  [/\bdong\s+xoai\b/g, 'loc_dong_xoai'],
  [/\bbinh\s+duong\b/g, 'loc_binh_duong'],
  [/\bdong\s+nai\b/g, 'loc_dong_nai'],
  [/\bda\s+nang\b/g, 'loc_da_nang'],
  [/\bha\s+noi\b/g, 'loc_ha_noi'],
  [/\b(?:tp\s*\.?\s*hcm|tphcm|ho\s+chi\s+minh|sai\s+gon|hcm)\b/g, 'loc_tphcm'],
  [/\bcan\s+tho\b/g, 'loc_can_tho'],
  [/\bhai\s+phong\b/g, 'loc_hai_phong'],
  [/\bdong\s+da\b/g, 'loc_dong_da'],
  [/\bcau\s+giay\b/g, 'loc_cau_giay'],
  [/\bthanh\s+xuan\b/g, 'loc_thanh_xuan'],
  [/\bhoang\s+mai\b/g, 'loc_hoang_mai'],
  [/\bha\s+dong\b/g, 'loc_ha_dong'],
  [/\blong\s+bien\b/g, 'loc_long_bien'],
];

const BROAD_CITY_LOCATIONS = new Set([
  'loc_tphcm',
  'loc_ha_noi',
  'loc_da_nang',
  'loc_binh_duong',
  'loc_dong_nai',
]);

const PRODUCT_ENTITIES = new Set([
  'may_tinh',
  'laptop',
  'macbook',
  'may_in',
  'may_lanh',
  'may_giat',
  'tu_lanh',
  'dien_thoai',
  'iphone',
  'may_chieu',
  'may_photocopy',
  'camera',
  'website',
  'fanpage',
]);

/**
 * Normalize Vietnamese text safely across both NFC and NFD (combining marks),
 * removing accents, emojis, and punctuation.
 */
export function normalizeViIntentText(raw?: string | null): string {
  return (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s./-]/g, ' ')
    .replace(/[-/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract canonical entity + intent tokens from a Vietnamese keyword/title.
 */
export function tokenizeIntentEntities(raw?: string | null): string[] {
  let norm = normalizeViIntentText(raw);
  if (!norm) return [];
  for (const [re, replacement] of COMPOUND_PHRASES) {
    norm = norm.replace(re, replacement);
  }
  norm = norm.replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
  const rawTokens = norm.split(' ').filter(Boolean);
  const out: string[] = [];
  for (const tok of rawTokens) {
    if (FILLER_MODIFIERS.has(tok)) continue;
    if (tok.length === 1 && !/^\d$/.test(tok)) continue;
    if (!out.includes(tok)) out.push(tok);
  }
  return out;
}

/**
 * Build a stripped core Vietnamese search string for live CMS search
 * (removes filler modifiers like "tại nhà", "tận nơi", "dịch vụ", "uy tín", "giá rẻ"
 * so WordPress AND-search does not miss existing posts with shorter titles).
 */
export function extractCoreSearchQuery(raw: string): string {
  const cleaned = (raw || '')
    .normalize('NFC')
    .replace(
      /(?<=^|[\s,.;:!?()/-])(dịch\s+vụ|tại\s+nhà|tận\s+nơi|uy\s+tín|giá\s+rẻ|chuyên\s+nghiệp|nhanh\s+chóng|tốt\s+nhất|hàng\s+đầu|chất\s+lượng|bảng\s+giá|báo\s+giá|hướng\s+dẫn|chi\s+tiết|trung\s+tâm|cửa\s+hàng|công\s+ty|tiệm|202[3-7])(?=$|[\s,.;:!?()/-])/giu,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length >= 3 ? cleaned : (raw || '').trim();
}

function isLocationToken(tok: string): boolean {
  return tok.startsWith('quan_') || tok.startsWith('phuong_') || tok.startsWith('loc_');
}

function extractUrlSlug(url?: string | null): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    return (parts[parts.length - 1] || '').toLowerCase();
  } catch {
    return '';
  }
}

export function evaluateDuplicateCandidate(
  queryKeyword: string,
  candidate: {
    title?: string | null;
    primaryKeyword?: string | null;
    secondaryKeywords?: string | null;
    slug?: string | null;
    url?: string | null;
  },
): DuplicateEvalResult {
  const noMatch: DuplicateEvalResult = {
    matched: false,
    matchType: 'related_intent',
    matchLabel: '',
    similarity: 0,
    reason: '',
  };

  const qNorm = normalizeViIntentText(queryKeyword);
  const qSlug = slugifyVi(queryKeyword);
  const qTokens = tokenizeIntentEntities(queryKeyword);
  if (!qNorm || qTokens.length === 0) return noMatch;

  const candTitle = (candidate.title || '').trim();
  const candKw = (candidate.primaryKeyword || '').trim();
  const candSlug = (candidate.slug || extractUrlSlug(candidate.url) || '').trim().toLowerCase();
  const candTitleNorm = normalizeViIntentText(candTitle);
  const candKwNorm = normalizeViIntentText(candKw);
  const candSlugNorm = normalizeViIntentText(candSlug);

  // 1. Exact keyword / title / slug match
  if (
    (candKwNorm && candKwNorm === qNorm) ||
    (candTitleNorm && candTitleNorm === qNorm) ||
    (qSlug && candSlug && candSlug === qSlug) ||
    (candSlugNorm && candSlugNorm === qNorm)
  ) {
    return {
      matched: true,
      matchType: 'exact',
      matchLabel: 'Trùng chính xác',
      similarity: 100,
      reason: 'Trùng hoàn toàn từ khóa / tiêu đề / URL slug.',
    };
  }

  // Evaluate against primary title/keyword/slug tokens
  const primaryText = [candKw, candTitle, candSlug.replace(/-/g, ' ')].filter(Boolean).join(' ');
  const cTokens = tokenizeIntentEntities(primaryText);
  if (cTokens.length === 0) return noMatch;

  const qSet = new Set(qTokens);
  const cSet = new Set(cTokens);

  // 2. Location conflict guard (e.g., "quận 1" MUST NOT match "quận 12" or "quận 10" or "biên hòa")
  const qLocs = qTokens.filter(isLocationToken);
  const cLocs = cTokens.filter(isLocationToken);
  const qSpecificLocs = qLocs.filter((l) => !BROAD_CITY_LOCATIONS.has(l));
  const cSpecificLocs = cLocs.filter((l) => !BROAD_CITY_LOCATIONS.has(l));

  if (qSpecificLocs.length > 0 && cSpecificLocs.length > 0) {
    const hasSameSpecificLoc = qSpecificLocs.some((l) => cSpecificLocs.includes(l));
    if (!hasSameSpecificLoc) {
      return noMatch;
    }
  }

  // 3. Product entity conflict guard (e.g., "sửa máy tính quận 1" MUST NOT match "sửa máy in quận 1")
  const qProducts = qTokens.filter((t) => PRODUCT_ENTITIES.has(t));
  const cProducts = cTokens.filter((t) => PRODUCT_ENTITIES.has(t));
  if (qProducts.length > 0 && cProducts.length > 0) {
    const sharesProduct = qProducts.some((p) => cProducts.includes(p));
    if (!sharesProduct) {
      return noMatch;
    }
  }

  // 4. Token containment & Jaccard similarity on core intent tokens
  const shared = qTokens.filter((t) => cSet.has(t));
  const qCoverage = shared.length / qSet.size;
  const cCoverage = shared.length / cSet.size;
  const unionSize = new Set([...qTokens, ...cTokens]).size;
  const jaccard = unionSize > 0 ? shared.length / unionSize : 0;

  // Exact core intent match (all core tokens match after stripping SEO fillers like "tại nhà", "dịch vụ", "uy tín")
  if (qCoverage === 1 && cCoverage === 1) {
    return {
      matched: true,
      matchType: 'shared_intent',
      matchLabel: 'Chung Search Intent',
      similarity: 96,
      reason: 'Cùng tập từ khóa lõi & ý định tìm kiếm (chỉ khác từ bổ nghĩa).',
    };
  }

  // All query core tokens are present in candidate (e.g., query "sửa máy tính quận 1", candidate "Dịch vụ sửa máy tính tại nhà quận 1 uy tín")
  if (qCoverage === 1 && shared.length >= 2) {
    const sim = Math.min(95, Math.round(78 + jaccard * 17));
    return {
      matched: true,
      matchType: 'shared_intent',
      matchLabel: 'Chung Search Intent',
      similarity: sim,
      reason: 'Bài đã có bao phủ toàn bộ ý định tìm kiếm của từ khóa này.',
    };
  }

  // Candidate core tokens fully contained inside query (e.g., query "sửa máy tính tại nhà quận 1 giá rẻ", candidate "Sửa Máy Tính Quận 1")
  if (cCoverage === 1 && shared.length >= 2 && qCoverage >= 0.65) {
    const sim = Math.min(94, Math.round(76 + jaccard * 18));
    return {
      matched: true,
      matchType: 'shared_intent',
      matchLabel: 'Chung Search Intent',
      similarity: sim,
      reason: 'Từ khóa mới là biến thể mở rộng của bài viết đã tồn tại.',
    };
  }

  // High overlap (shared intent)
  if (shared.length >= 2 && (jaccard >= 0.65 || (qCoverage >= 0.75 && cCoverage >= 0.6))) {
    const sim = Math.min(90, Math.round(65 + jaccard * 28));
    return {
      matched: true,
      matchType: 'shared_intent',
      matchLabel: 'Chung Search Intent',
      similarity: sim,
      reason: `Trùng ${shared.length}/${qSet.size} thực thể/từ khóa lõi (${Math.round(jaccard * 100)}% tương đồng).`,
    };
  }

  // Broader parent-city or non-localized service match (e.g. "sửa máy tính quận 1" vs "Sửa máy tính tại TP.HCM" or "Sửa máy tính tận nơi")
  const qNonLoc = qTokens.filter((t) => !isLocationToken(t));
  const cNonLoc = cTokens.filter((t) => !isLocationToken(t));
  if (qNonLoc.length >= 2 && cNonLoc.length >= 2) {
    const sharedNonLoc = qNonLoc.filter((t) => cSet.has(t));
    const nonLocCoverage = sharedNonLoc.length / qNonLoc.length;
    const candNonLocCoverage = sharedNonLoc.length / cNonLoc.length;
    const candIsBroadOrGlobal = cSpecificLocs.length === 0;
    if (nonLocCoverage === 1 && candNonLocCoverage >= 0.8 && candIsBroadOrGlobal) {
      return {
        matched: true,
        matchType: 'related_intent',
        matchLabel: 'Chung chủ đề (phạm vi rộng)',
        similarity: 72,
        reason:
          cLocs.length > 0
            ? 'Cùng dịch vụ/chủ đề ở cấp thành phố rộng hơn — cân nhắc gộp hoặc liên kết nội bộ.'
            : 'Cùng dịch vụ/chủ đề chung toàn site — kiểm tra tránh ăn thịt từ khóa (cannibalization).',
      };
    }
  }

  // Secondary keywords check (for Content SEO projects)
  if (candidate.secondaryKeywords) {
    const secList = candidate.secondaryKeywords
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sec of secList) {
      const secNorm = normalizeViIntentText(sec);
      if (secNorm === qNorm) {
        return {
          matched: true,
          matchType: 'shared_intent',
          matchLabel: 'Trùng từ khóa phụ',
          similarity: 88,
          reason: `Từ khóa đã nằm trong danh sách từ khóa phụ của bài "${candTitle || candKw}".`,
        };
      }
      const secTokens = tokenizeIntentEntities(sec);
      if (
        secTokens.length >= 2 &&
        secTokens.length === qTokens.length &&
        secTokens.every((t) => qSet.has(t))
      ) {
        return {
          matched: true,
          matchType: 'shared_intent',
          matchLabel: 'Chung intent (từ khóa phụ)',
          similarity: 84,
          reason: `Trùng intent với từ khóa phụ "${sec}".`,
        };
      }
    }
  }

  return noMatch;
}
