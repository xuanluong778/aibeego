import {
  normalizeThankYouCtaHref,
  type LandingPageContactPublicConfig,
} from './landing-page-contact';
import type {
  LandingPageAfterSubmitMode,
  LandingPageLeadFormAfterSubmitConfig,
  LandingPageSpec,
  LandingPageThankYouConfig,
  LandingPageThankYouTheme,
} from './landing-page-types';

export type ThankYouThemeToken = {
  id: LandingPageThankYouTheme;
  name: string;
  badgeBg: string;
  badgeFg: string;
  cardBg: string;
  cardBorder: string;
  subjectColor: string;
  accentColor: string;
  ctaBg: string;
  ctaFg: string;
};

export const LANDING_PAGE_THANK_YOU_THEMES: Record<LandingPageThankYouTheme, ThankYouThemeToken> = {
  crimson: {
    id: 'crimson',
    name: 'Đỏ Ads · Nút Zalo',
    badgeBg: '#EF4444',
    badgeFg: '#FFFFFF',
    cardBg: '#FEF6EA',
    cardBorder: '#F5DEC4',
    subjectColor: '#E11D48',
    accentColor: '#E11D48',
    ctaBg: '#0EA5E9',
    ctaFg: '#FFFFFF',
  },
  emerald: {
    id: 'emerald',
    name: 'Ngọc Spa',
    badgeBg: '#10B981',
    badgeFg: '#FFFFFF',
    cardBg: '#ECFDF5',
    cardBorder: '#A7F3D0',
    subjectColor: '#047857',
    accentColor: '#059669',
    ctaBg: '#059669',
    ctaFg: '#FFFFFF',
  },
  zalo: {
    id: 'zalo',
    name: 'Xanh Zalo',
    badgeBg: '#0068FF',
    badgeFg: '#FFFFFF',
    cardBg: '#EFF6FF',
    cardBorder: '#BFDBFE',
    subjectColor: '#1D4ED8',
    accentColor: '#0068FF',
    ctaBg: '#0068FF',
    ctaFg: '#FFFFFF',
  },
  gold: {
    id: 'gold',
    name: 'Vàng Sang trọng',
    badgeBg: '#D97706',
    badgeFg: '#FFFFFF',
    cardBg: '#FFFBEB',
    cardBorder: '#FDE68A',
    subjectColor: '#B45309',
    accentColor: '#D97706',
    ctaBg: '#1E293B',
    ctaFg: '#FDE68A',
  },
};

export type ThankYouPresetItem = {
  id: string;
  label: string;
  description: string;
  config: LandingPageThankYouConfig;
};

export const LANDING_PAGE_THANK_YOU_PRESETS: readonly ThankYouPresetItem[] = [
  {
    id: 'spa_zalo_1_1',
    label: 'Spa · Tư vấn 1:1',
    description: 'Màu ngọc dịu, nút mở Zalo tư vấn',
    config: {
      brand: 'Thẩm mỹ & Chăm sóc Da',
      heading: 'ĐÃ NHẬN YÊU CẦU TƯ VẤN!',
      kicker: 'Dịch vụ bạn đăng ký:',
      subject: 'TƯ VẤN LIỆU TRÌNH 1:1',
      showMeta: false,
      time: '',
      place: 'Tư vấn riêng 1:1 qua Zalo',
      stepTitle: 'CÒN 1 BƯỚC NỮA...',
      stepDesc:
        'Bấm vào nút bên dưới để mở Zalo, nhận phác đồ cá nhân hóa & bảng giá ưu đãi ngay hôm nay.',
      ctaLabel: 'NHẮN ZALO TƯ VẤN NGAY',
      ctaUrl: '',
      hint: '(Ấn lại hoặc sao chép link nếu trình duyệt chưa tự chuyển sang Zalo nhé)',
      showAux: true,
      theme: 'emerald',
    },
  },
  {
    id: 'event_zoom',
    label: 'Giữ chỗ Sự kiện',
    description: 'Phong cách Ads nổi bật + lịch giờ & link nhóm',
    config: {
      brand: 'Chương trình trực tuyến',
      heading: 'BẠN ĐÃ GIỮ CHỖ THÀNH CÔNG!',
      kicker: 'Chương trình:',
      subject: 'SỰ KIỆN / LỚP HỌC CHUYÊN ĐỀ',
      showMeta: true,
      time: 'Chủ nhật · 19h30',
      place: 'Online qua Zoom',
      stepTitle: 'CÒN 1 BƯỚC NỮA...',
      stepDesc: 'Vào nhóm Zalo để nhận link Zoom, lời nhắc trước giờ và tài liệu nhé!',
      ctaLabel: 'BẤM ĐỂ VÀO NHÓM ZALO NGAY',
      ctaUrl: '',
      hint: '(Ấn lại vài lần nếu bạn chưa vào được nhóm nhé)',
      showAux: true,
      theme: 'crimson',
    },
  },
  {
    id: 'gift_voucher',
    label: 'Nhận Quà / Voucher',
    description: 'Xác nhận nhận ưu đãi + link mở quà/đặt lịch',
    config: {
      brand: 'Ưu đãi đặc quyền',
      heading: 'ĐÃ GHI NHẬN ĐĂNG KÝ QUÀ TẶNG!',
      kicker: 'Ưu đãi của bạn:',
      subject: 'VOUCHER TRẢI NGHIỆM DỊCH VỤ',
      showMeta: false,
      time: '',
      place: '',
      stepTitle: 'NHẬN MÃ NGAY BÊN DƯỚI...',
      stepDesc: 'Bấm nút bên dưới để nhận mã ưu đãi và giữ lịch khung giờ bạn mong muốn.',
      ctaLabel: 'NHẬN ƯU ĐÃI QUA ZALO NGAY',
      ctaUrl: '',
      hint: '(Hãy sao chép link nếu bạn đang xem trong trình duyệt Facebook)',
      showAux: true,
      theme: 'gold',
    },
  },
];

const MODE_SET = new Set<string>(['inline', 'inline_thank_you', 'thank_you_page']);
const THEME_SET = new Set<string>(['emerald', 'crimson', 'zalo', 'gold']);

function cleanStr(raw: unknown, max: number, mode: 'draft' | 'persist'): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/[<>]/g, '');
  const out = mode === 'draft' ? cleaned.slice(0, max) : cleaned.trim().slice(0, max);
  return out || undefined;
}

export function sanitizeLeadFormAfterSubmit(
  raw: unknown,
  mode: 'draft' | 'persist' = 'persist',
): LandingPageLeadFormAfterSubmitConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const afterMode =
    typeof obj.mode === 'string' && MODE_SET.has(obj.mode)
      ? (obj.mode as LandingPageAfterSubmitMode)
      : undefined;

  const tyRaw =
    obj.thankYou && typeof obj.thankYou === 'object' && !Array.isArray(obj.thankYou)
      ? (obj.thankYou as Record<string, unknown>)
      : null;

  let thankYou: LandingPageThankYouConfig | undefined;
  if (tyRaw) {
    const rawCtaUrl = typeof tyRaw.ctaUrl === 'string' ? tyRaw.ctaUrl.trim() : '';
    const safeHref = rawCtaUrl ? normalizeThankYouCtaHref(rawCtaUrl) : null;
    const theme =
      typeof tyRaw.theme === 'string' && THEME_SET.has(tyRaw.theme)
        ? (tyRaw.theme as LandingPageThankYouTheme)
        : undefined;

    const candidate: LandingPageThankYouConfig = {
      ...(cleanStr(tyRaw.brand, 120, mode) ? { brand: cleanStr(tyRaw.brand, 120, mode) } : {}),
      ...(cleanStr(tyRaw.heading, 160, mode)
        ? { heading: cleanStr(tyRaw.heading, 160, mode) }
        : {}),
      ...(cleanStr(tyRaw.kicker, 120, mode) ? { kicker: cleanStr(tyRaw.kicker, 120, mode) } : {}),
      ...(cleanStr(tyRaw.subject, 160, mode)
        ? { subject: cleanStr(tyRaw.subject, 160, mode) }
        : {}),
      ...(typeof tyRaw.showMeta === 'boolean' ? { showMeta: tyRaw.showMeta } : {}),
      ...(cleanStr(tyRaw.time, 120, mode) ? { time: cleanStr(tyRaw.time, 120, mode) } : {}),
      ...(cleanStr(tyRaw.place, 120, mode) ? { place: cleanStr(tyRaw.place, 120, mode) } : {}),
      ...(cleanStr(tyRaw.stepTitle, 120, mode)
        ? { stepTitle: cleanStr(tyRaw.stepTitle, 120, mode) }
        : {}),
      ...(cleanStr(tyRaw.stepDesc, 360, mode)
        ? { stepDesc: cleanStr(tyRaw.stepDesc, 360, mode) }
        : {}),
      ...(cleanStr(tyRaw.ctaLabel, 80, mode)
        ? { ctaLabel: cleanStr(tyRaw.ctaLabel, 80, mode) }
        : {}),
      // Unsafe links (javascript:, localhost, private IP, etc.) are always rejected in both draft & persist.
      ...(safeHref ? { ctaUrl: safeHref } : {}),
      ...(cleanStr(tyRaw.hint, 200, mode) ? { hint: cleanStr(tyRaw.hint, 200, mode) } : {}),
      ...(typeof tyRaw.showAux === 'boolean' ? { showAux: tyRaw.showAux } : {}),
      ...(theme ? { theme } : {}),
    };
    if (Object.keys(candidate).length > 0) {
      thankYou = candidate;
    }
  }

  if (!afterMode && !thankYou) return undefined;
  return {
    ...(afterMode ? { mode: afterMode } : {}),
    ...(thankYou ? { thankYou } : {}),
  };
}

function findPrimaryAfterSubmitSource(
  spec: LandingPageSpec,
  blockId?: string,
): {
  afterSubmit?: LandingPageLeadFormAfterSubmitConfig;
  formHeadline?: string;
} {
  const firstForm = spec.blocks.find(
    (b) => b.type === 'LeadForm' && b.enabled !== false && !b.hidden,
  );
  const firstCd = spec.blocks.find(
    (b) => b.type === 'Countdown' && b.enabled !== false && !b.hidden,
  );

  if (blockId) {
    const exact = spec.blocks.find((b) => b.id === blockId);
    if (exact && (exact.type === 'LeadForm' || exact.type === 'Countdown')) {
      if (exact.afterSubmit) {
        return { afterSubmit: exact.afterSubmit, formHeadline: exact.headline };
      }
      if (spec.thankYouPage) {
        return {
          afterSubmit: spec.thankYouPage,
          formHeadline:
            exact.headline || (firstForm?.type === 'LeadForm' ? firstForm.headline : undefined),
        };
      }
      return {
        afterSubmit: firstForm?.type === 'LeadForm' ? firstForm.afterSubmit : undefined,
        formHeadline:
          exact.headline || (firstForm?.type === 'LeadForm' ? firstForm.headline : undefined),
      };
    }
  }

  if (spec.thankYouPage) {
    return {
      afterSubmit: spec.thankYouPage,
      formHeadline:
        (firstForm?.type === 'LeadForm' ? firstForm.headline : undefined) ||
        (firstCd?.type === 'Countdown' ? firstCd.headline : undefined),
    };
  }

  if (firstForm?.type === 'LeadForm' && firstForm.afterSubmit) {
    return { afterSubmit: firstForm.afterSubmit, formHeadline: firstForm.headline };
  }
  return {
    afterSubmit: firstCd?.type === 'Countdown' ? firstCd.afterSubmit : undefined,
    formHeadline:
      (firstForm?.type === 'LeadForm' ? firstForm.headline : undefined) ||
      (firstCd?.type === 'Countdown' ? firstCd.headline : undefined),
  };
}

/**
 * Apply a page-level Thank-You configuration uniformly across ALL forms on the page,
 * clearing legacy per-block afterSubmit settings so every form stays in sync.
 */
export function applyPageLevelThankYouConfig(
  spec: LandingPageSpec,
  next: LandingPageLeadFormAfterSubmitConfig,
): LandingPageSpec {
  const sanitized = sanitizeLeadFormAfterSubmit(next, 'draft');
  const nextBlocks = spec.blocks.map((block) => {
    if (block.type !== 'LeadForm' && block.type !== 'Countdown') return block;
    if (!block.afterSubmit) return block;
    const { afterSubmit: _cleared, ...rest } = block;
    void _cleared;
    return rest as LandingPageSpec['blocks'][number];
  });
  if (!sanitized) {
    const { thankYouPage: _removed, ...restSpec } = spec;
    void _removed;
    return { ...restSpec, blocks: nextBlocks };
  }
  return {
    ...spec,
    thankYouPage: sanitized,
    blocks: nextBlocks,
  };
}

/**
 * Merges a 1-click preset config onto the active Thank-You config while keeping
 * page-mode enabled and preserving any existing CTA destination URL.
 */
export function buildPresetThankYouConfig(
  current: LandingPageLeadFormAfterSubmitConfig | undefined,
  presetConfig: LandingPageThankYouConfig,
  keptUrl?: string | null,
): LandingPageLeadFormAfterSubmitConfig {
  const activeMode = current?.mode ?? 'thank_you_page';
  const existingUrl = (keptUrl ?? current?.thankYou?.ctaUrl ?? '').trim();
  const safeUrl = existingUrl ? normalizeThankYouCtaHref(existingUrl) : null;
  return {
    mode: activeMode === 'inline' ? 'thank_you_page' : activeMode,
    thankYou: {
      ...presetConfig,
      ...(safeUrl ? { ctaUrl: safeUrl } : {}),
    },
  };
}

/**
 * Thank-You flow attaches to ALL Landing Pages by default once a form submits,
 * unless a block explicitly sets mode: 'inline'.
 */
export function resolveEffectiveAfterSubmitMode(
  spec: LandingPageSpec,
  blockId?: string,
): LandingPageAfterSubmitMode {
  const { afterSubmit } = findPrimaryAfterSubmitSource(spec, blockId);
  if (afterSubmit?.mode && MODE_SET.has(afterSubmit.mode)) {
    return afterSubmit.mode;
  }
  return 'thank_you_page';
}

export type ResolvedThankYouViewModel = {
  brand: string;
  heading: string;
  kicker: string;
  subject: string;
  showMeta: boolean;
  time: string;
  place: string;
  stepTitle: string;
  stepDesc: string;
  ctaLabel: string;
  ctaUrl: string | null;
  hint: string;
  showAux: boolean;
  theme: LandingPageThankYouTheme;
  tokens: ThankYouThemeToken;
};

export function resolveEffectiveThankYouConfig(params: {
  spec: LandingPageSpec;
  blockId?: string;
  contactConfig?: LandingPageContactPublicConfig | null;
  pageName?: string;
}): ResolvedThankYouViewModel {
  const { spec, blockId, contactConfig, pageName } = params;
  const { afterSubmit, formHeadline } = findPrimaryAfterSubmitSource(spec, blockId);
  const cfg = afterSubmit?.thankYou ?? {};

  const theme: LandingPageThankYouTheme =
    cfg.theme && THEME_SET.has(cfg.theme) ? cfg.theme : 'crimson';
  const tokens = LANDING_PAGE_THANK_YOU_THEMES[theme];

  const headerBlock = spec.blocks.find(
    (b) => b.type === 'Header' && b.enabled !== false && !b.hidden,
  );
  const heroBlock = spec.blocks.find((b) => b.type === 'Hero' && b.enabled !== false && !b.hidden);
  const fallbackBrand =
    (headerBlock?.type === 'Header' ? headerBlock.headline : '') ||
    pageName ||
    spec.seo?.title ||
    '';
  const fallbackSubject =
    (heroBlock?.type === 'Hero' ? heroBlock.headline : '') ||
    formHeadline ||
    pageName ||
    spec.seo?.title ||
    'THÔNG TIN ĐĂNG KÝ CỦA BẠN';

  const customCtaUrl = normalizeThankYouCtaHref(cfg.ctaUrl || '');
  const fallbackChannel = contactConfig?.channels?.find((ch) =>
    ['zalo', 'messenger', 'facebook', 'phone'].includes(ch.type),
  );
  const fallbackCtaUrl = fallbackChannel ? normalizeThankYouCtaHref(fallbackChannel.href) : null;
  const ctaUrl = customCtaUrl || fallbackCtaUrl;

  const defaultCtaLabel = customCtaUrl
    ? 'BẤM ĐỂ KẾT NỐI NGAY'
    : fallbackChannel?.type === 'zalo'
      ? 'NHẮN ZALO TƯ VẤN NGAY'
      : fallbackChannel?.type === 'phone'
        ? `GỌI NGAY ${fallbackChannel.displayValue || ''}`.trim()
        : 'BẤM ĐỂ TIẾP TỤC NGAY';

  return {
    brand: cfg.brand?.trim() || fallbackBrand || 'Xác nhận đăng ký',
    heading: cfg.heading?.trim() || 'ĐÃ GHI NHẬN ĐĂNG KÝ THÀNH CÔNG!',
    kicker: cfg.kicker?.trim() || 'Nội dung bạn đăng ký:',
    subject: cfg.subject?.trim() || fallbackSubject,
    showMeta: cfg.showMeta === true && Boolean(cfg.time?.trim() || cfg.place?.trim()),
    time: cfg.time?.trim() || '',
    place: cfg.place?.trim() || '',
    stepTitle: cfg.stepTitle?.trim() || 'CÒN 1 BƯỚC NỮA...',
    stepDesc:
      cfg.stepDesc?.trim() ||
      (ctaUrl
        ? 'Bấm vào nút bên dưới để kết nối trực tiếp, nhận tư vấn nhanh & hướng dẫn chi tiết!'
        : 'Đội ngũ tư vấn đã nhận được thông tin và sẽ liên hệ lại với bạn trong thời gian sớm nhất.'),
    ctaLabel: cfg.ctaLabel?.trim() || defaultCtaLabel,
    ctaUrl,
    hint:
      cfg.hint?.trim() ??
      (ctaUrl ? '(Ấn lại hoặc sao chép link nếu trình duyệt chưa tự chuyển app nhé)' : ''),
    showAux: cfg.showAux !== false,
    theme,
    tokens,
  };
}
