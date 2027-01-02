/**
 * Landing page — page-level Floating Contact Widget (Contact Bar).
 * Keeps strict URL / phone sanitization, BusinessProfile autofill mapping,
 * 5 visual presets, and safe public serialization.
 */

export const LANDING_PAGE_CONTACT_PRESETS = [
  {
    id: 'floating-dock-circles',
    name: 'Nút tròn nổi dọc',
    badge: 'Phổ biến nhất',
    description: 'Hotline + Zalo + Messenger xếp dọc gọn gàng',
  },
  {
    id: 'soft-pill-bar',
    name: 'Thanh viên thuốc',
    badge: 'Hiện đại',
    description: 'Icon kèm nhãn chữ rõ cho mọi lứa tuổi',
  },
  {
    id: 'expandable-fab',
    name: '1 nút xổ quạt',
    badge: 'Tối giản',
    description: 'Chỉ 1 nút chính, bấm để mở rộng các kênh',
  },
  {
    id: 'bottom-sticky-bar',
    name: 'Thanh đáy Mobile',
    badge: 'Chuyển đổi cao',
    description: 'Bám full đáy trên điện thoại, thẻ gọn trên PC',
  },
  {
    id: 'mini-concierge-card',
    name: 'Thẻ thương hiệu',
    badge: 'Tin cậy cao',
    description: 'Hiện tên thương hiệu + SĐT + các nút chat 24/7',
  },
] as const;

export type LandingPageContactPresetId = (typeof LANDING_PAGE_CONTACT_PRESETS)[number]['id'];

export const LANDING_PAGE_CONTACT_POSITIONS = [
  'stack-above-chatbot',
  'auto-opposite',
  'bottom-bar',
] as const;

export type LandingPageContactPosition = (typeof LANDING_PAGE_CONTACT_POSITIONS)[number];

export const LANDING_PAGE_CONTACT_CHANNEL_TYPES = [
  'phone',
  'zalo',
  'messenger',
  'facebook',
  'map',
  'email',
  'booking_anchor',
] as const;

export type LandingPageContactChannelType = (typeof LANDING_PAGE_CONTACT_CHANNEL_TYPES)[number];

export type LandingPageContactChannel = {
  id: string;
  type: LandingPageContactChannelType;
  enabled: boolean;
  label: string;
  value: string;
  badgeText?: string;
};

export type LandingPageContactWidgetConfig = {
  /** Default false — widget stays hidden until explicitly enabled. */
  enabled: boolean;
  presetId: LandingPageContactPresetId;
  /** Default 'stack-above-chatbot': sits above AI Chatbot at bottom-right and avoids popup overlap. */
  position: LandingPageContactPosition;
  showOnDesktop: boolean;
  showOnMobile: boolean;
  primaryColor: string;
  labelText?: string;
  pulseEffect: boolean;
  channels: LandingPageContactChannel[];
};

export type LandingPageContactPublicChannel = {
  id: string;
  type: LandingPageContactChannelType;
  label: string;
  shortLabel: string;
  displayValue: string;
  href: string;
  color: string;
  badgeText?: string;
};

export type LandingPageContactPublicConfig = {
  enabled: boolean;
  presetId: LandingPageContactPresetId;
  position: LandingPageContactPosition;
  showOnDesktop: boolean;
  showOnMobile: boolean;
  primaryColor: string;
  labelText: string;
  pulseEffect: boolean;
  channels: LandingPageContactPublicChannel[];
};

export type LandingPageContactBusinessProfileInput = {
  brandName?: string | null;
  companyName?: string | null;
  hotline?: string | null;
  email?: string | null;
  address?: string | null;
  brandColor?: string | null;
  facebookUrl?: string | null;
  socialLinks?: Record<string, string> | null;
};

const PRESET_SET = new Set<string>(LANDING_PAGE_CONTACT_PRESETS.map((p) => p.id));
const POSITION_SET = new Set<string>(LANDING_PAGE_CONTACT_POSITIONS);
const CHANNEL_TYPE_SET = new Set<string>(LANDING_PAGE_CONTACT_CHANNEL_TYPES);

const DEFAULT_CHANNEL_META: Record<
  LandingPageContactChannelType,
  { label: string; shortLabel: string; color: string }
> = {
  phone: { label: 'Gọi Hotline', shortLabel: 'Gọi ngay', color: '#dc2626' },
  zalo: { label: 'Chat Zalo', shortLabel: 'Zalo', color: '#0068FF' },
  messenger: { label: 'Nhắn Messenger', shortLabel: 'Messenger', color: '#7c3aed' },
  facebook: { label: 'Fanpage Facebook', shortLabel: 'Facebook', color: '#1877F2' },
  map: { label: 'Chỉ đường', shortLabel: 'Bản đồ', color: '#0d9488' },
  email: { label: 'Gửi Email', shortLabel: 'Email', color: '#0284c7' },
  booking_anchor: { label: 'Đặt lịch tư vấn', shortLabel: 'Đặt lịch', color: '#059669' },
};

function clampColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const v = raw.trim().slice(0, 32);
  if (/^#[0-9a-f]{3,8}$/i.test(v)) return v;
  if (/^rgb(a)?\([^)]{0,120}\)$/i.test(v)) return v;
  return fallback;
}

function cleanText(raw: unknown, max: number, mode?: 'draft' | 'persist'): string {
  if (typeof raw !== 'string') return '';
  const stripped = raw.replace(/[<>]/g, '');
  const shaped = mode === 'draft' ? stripped : stripped.trim();
  return shaped.slice(0, max);
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.startsWith('169.254.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

function safeHttpUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    if (u.username || u.password) return null;
    if (isPrivateOrLocalHostname(u.hostname)) return null;
    return u.toString().slice(0, 500);
  } catch {
    return null;
  }
}

export function normalizeZaloContactLink(rawValue: string): string | null {
  const clean = rawValue.trim();
  if (!clean) return null;
  if (/^(javascript|vbscript|data):/i.test(clean)) return null;
  if (/^zalo\.me\//i.test(clean)) {
    return safeHttpUrl(`https://${clean}`);
  }
  if (/^https?:\/\//i.test(clean)) {
    const safe = safeHttpUrl(clean);
    if (!safe) return null;
    try {
      const u = new URL(safe);
      const host = u.hostname.toLowerCase();
      if (
        host === 'zalo.me' ||
        host.endsWith('.zalo.me') ||
        host === 'zaloapp.com' ||
        host.endsWith('.zaloapp.com')
      ) {
        return safe;
      }
      return null;
    } catch {
      return null;
    }
  }
  let digits = clean.replace(/[^\d+]/g, '');
  if (digits.startsWith('+84')) digits = '0' + digits.slice(3);
  digits = digits.replace(/\+/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return `https://zalo.me/${digits}`;
}

export function resolveLandingPageContactChannelHref(
  type: LandingPageContactChannelType,
  rawValue: string,
): string | null {
  const clean = typeof rawValue === 'string' ? rawValue.trim() : '';
  if (!clean) {
    return type === 'booking_anchor' ? '#lead-form' : null;
  }
  if (/^(javascript|vbscript|data):/i.test(clean)) return null;

  if (type === 'phone') {
    const stripped = clean.replace(/^tel:/i, '').trim();
    const digits = stripped.replace(/[^\d+]/g, '');
    const digitCount = digits.replace(/\+/g, '').length;
    if (digitCount < 6 || digitCount > 20) return null;
    return `tel:${digits}`.slice(0, 48);
  }

  if (type === 'zalo') {
    return normalizeZaloContactLink(clean);
  }

  if (type === 'messenger') {
    if (/^https?:\/\//i.test(clean)) {
      const safe = safeHttpUrl(clean);
      if (!safe) return null;
      const host = new URL(safe).hostname.toLowerCase();
      if (
        host === 'm.me' ||
        host.endsWith('.m.me') ||
        host === 'facebook.com' ||
        host.endsWith('.facebook.com') ||
        host === 'messenger.com' ||
        host.endsWith('.messenger.com') ||
        host === 'fb.com' ||
        host.endsWith('.fb.com')
      ) {
        return safe;
      }
      return null;
    }
    if (/^(m\.me|www\.facebook\.com|facebook\.com|fb\.com)\//i.test(clean)) {
      return safeHttpUrl(`https://${clean}`);
    }
    const slug = clean.replace(/^@+/, '').replace(/\/+$/, '');
    if (/^[a-zA-Z0-9._-]{3,80}$/.test(slug)) {
      return `https://m.me/${slug}`;
    }
    return null;
  }

  if (type === 'facebook') {
    if (/^https?:\/\//i.test(clean)) {
      const safe = safeHttpUrl(clean);
      if (!safe) return null;
      const host = new URL(safe).hostname.toLowerCase();
      if (
        host === 'facebook.com' ||
        host.endsWith('.facebook.com') ||
        host === 'fb.com' ||
        host.endsWith('.fb.com') ||
        host === 'm.me'
      ) {
        return safe;
      }
      return null;
    }
    if (/^(www\.)?(facebook|fb)\.com\//i.test(clean)) {
      return safeHttpUrl(`https://${clean}`);
    }
    const slug = clean.replace(/^@+/, '').replace(/\/+$/, '');
    if (/^[a-zA-Z0-9._-]{3,80}$/.test(slug)) {
      return `https://facebook.com/${slug}`;
    }
    return null;
  }

  if (type === 'map') {
    if (/^https?:\/\//i.test(clean)) {
      return safeHttpUrl(clean);
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean.slice(0, 200))}`;
  }

  if (type === 'email') {
    const addr = clean.replace(/^mailto:/i, '').trim();
    if (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(addr)) {
      return `mailto:${addr}`.slice(0, 256);
    }
    return null;
  }

  if (type === 'booking_anchor') {
    if (/^#[a-zA-Z0-9_-]{1,64}$/.test(clean)) return clean;
    return '#lead-form';
  }

  return null;
}

/**
 * Validate and normalize a Thank-You CTA link (HTTP(S), Zalo link/phone, m.me, or tel:).
 * Blocks dangerous schemes (javascript:, data:, vbscript:), userinfo credentials, and local/private IPs.
 */
export function normalizeThankYouCtaHref(rawValue: unknown): string | null {
  if (typeof rawValue !== 'string') return null;
  const clean = rawValue.trim();
  if (!clean || clean.length > 500) return null;
  for (let i = 0; i < clean.length; i += 1) {
    const code = clean.charCodeAt(i);
    if (code < 32 || code === 127) return null;
  }
  if (/^(javascript|vbscript|data|file|about|blob):/i.test(clean)) return null;

  if (/^https?:\/\//i.test(clean)) {
    return safeHttpUrl(clean);
  }
  if (/^zalo\.me\//i.test(clean) || /^zaloapp\.com\//i.test(clean)) {
    return normalizeZaloContactLink(clean);
  }
  if (/^(m\.me|www\.facebook\.com|facebook\.com|fb\.com)\//i.test(clean)) {
    return safeHttpUrl(`https://${clean}`);
  }
  if (/^tel:/i.test(clean)) {
    const stripped = clean.replace(/^tel:/i, '').trim();
    const digits = stripped.replace(/[^\d+]/g, '');
    const digitCount = digits.replace(/\+/g, '').length;
    if (digitCount < 6 || digitCount > 20) return null;
    return `tel:${digits}`.slice(0, 48);
  }
  const phoneDigits = clean.replace(/[\s().-]/g, '');
  if (/^(\+84|0)\d{7,14}$/.test(phoneDigits)) {
    return normalizeZaloContactLink(clean);
  }
  return null;
}

export function defaultLandingPageContactChannels(): LandingPageContactChannel[] {
  return [
    {
      id: 'ch_phone',
      type: 'phone',
      enabled: true,
      label: 'Gọi Hotline',
      value: '',
    },
    {
      id: 'ch_zalo',
      type: 'zalo',
      enabled: true,
      label: 'Chat Zalo',
      value: '',
    },
    {
      id: 'ch_messenger',
      type: 'messenger',
      enabled: true,
      label: 'Nhắn Messenger',
      value: '',
    },
  ];
}

export function defaultLandingPageContactConfig(): LandingPageContactWidgetConfig {
  return {
    enabled: false,
    presetId: 'floating-dock-circles',
    position: 'stack-above-chatbot',
    showOnDesktop: true,
    showOnMobile: true,
    primaryColor: '#10b981',
    labelText: 'Liên hệ tư vấn 24/7',
    pulseEffect: true,
    channels: defaultLandingPageContactChannels(),
  };
}

export function sanitizeLandingPageContactConfig(
  raw: unknown,
  options?: { mode?: 'draft' | 'persist' },
): LandingPageContactWidgetConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const mode = options?.mode;
  const base = defaultLandingPageContactConfig();

  const presetId: LandingPageContactPresetId =
    typeof o.presetId === 'string' && PRESET_SET.has(o.presetId)
      ? (o.presetId as LandingPageContactPresetId)
      : base.presetId;

  const position: LandingPageContactPosition =
    typeof o.position === 'string' && POSITION_SET.has(o.position)
      ? (o.position as LandingPageContactPosition)
      : base.position;

  const rawChannels = Array.isArray(o.channels) ? o.channels : base.channels;
  const seenIds = new Set<string>();
  const channels: LandingPageContactChannel[] = [];

  for (let i = 0; i < rawChannels.length && channels.length < 6; i += 1) {
    const item = rawChannels[i];
    if (!item || typeof item !== 'object') continue;
    const ch = item as Record<string, unknown>;
    const type: LandingPageContactChannelType =
      typeof ch.type === 'string' && CHANNEL_TYPE_SET.has(ch.type)
        ? (ch.type as LandingPageContactChannelType)
        : 'phone';
    const rawId =
      cleanText(ch.id, 40, 'persist').replace(/[^a-zA-Z0-9_-]/g, '') || `ch_${type}_${i}`;
    if (seenIds.has(rawId)) continue;
    seenIds.add(rawId);

    const fallbackMeta = DEFAULT_CHANNEL_META[type];
    const label = cleanText(ch.label, 40, mode) || fallbackMeta.label;
    let value = cleanText(ch.value, 500, mode);
    // Reject overt script URI payloads even in draft mode.
    if (/^(javascript|vbscript|data):/i.test(value.trim())) {
      value = '';
    }
    const badgeText = cleanText(ch.badgeText, 12, mode);

    channels.push({
      id: rawId,
      type,
      enabled: ch.enabled !== false,
      label,
      value,
      ...(badgeText ? { badgeText } : {}),
    });
  }

  const labelText = cleanText(o.labelText, 48, mode) || undefined;
  const enabled = o.enabled === true;
  const out: LandingPageContactWidgetConfig = {
    enabled,
    presetId,
    position,
    showOnDesktop: o.showOnDesktop !== false,
    showOnMobile: o.showOnMobile !== false,
    primaryColor: clampColor(o.primaryColor, base.primaryColor),
    ...(labelText ? { labelText } : {}),
    pulseEffect: o.pulseEffect !== false,
    channels,
  };

  const hasUserChannelValue = channels.some((c) => c.value.trim().length > 0);
  if (!enabled && !hasUserChannelValue && o.enabled !== false && o.presetId == null) {
    return undefined;
  }
  return out;
}

/** Drop tenant/personal contact details when cloning into a public/system template. */
export function stripLandingPageContactOrgBindings(
  config?: LandingPageContactWidgetConfig | null,
): LandingPageContactWidgetConfig | undefined {
  if (!config) return undefined;
  return {
    ...config,
    enabled: false,
    labelText: undefined,
    channels: config.channels.map((ch) => ({
      ...ch,
      value: ch.type === 'booking_anchor' ? '#lead-form' : '',
    })),
  };
}

export function buildLandingPageContactPublicConfig(input: {
  config?: LandingPageContactWidgetConfig | null;
  fallbackBrandName?: string;
  themePrimary?: string;
}): LandingPageContactPublicConfig | null {
  const cfg = input.config;
  if (!cfg?.enabled) return null;
  const base = defaultLandingPageContactConfig();
  const publicChannels: LandingPageContactPublicChannel[] = [];

  for (const ch of cfg.channels) {
    if (!ch.enabled) continue;
    const href = resolveLandingPageContactChannelHref(ch.type, ch.value);
    if (!href) continue;
    const meta = DEFAULT_CHANNEL_META[ch.type];
    const displayValue =
      ch.type === 'booking_anchor'
        ? '#lead-form'
        : ch.type === 'zalo'
          ? normalizeZaloContactLink(ch.value) || ch.value.trim()
          : ch.value.trim();

    publicChannels.push({
      id: ch.id,
      type: ch.type,
      label: ch.label.trim() || meta.label,
      shortLabel: meta.shortLabel,
      displayValue: displayValue.slice(0, 120),
      href,
      color: meta.color,
      ...(ch.badgeText ? { badgeText: ch.badgeText.slice(0, 12) } : {}),
    });
    if (publicChannels.length >= 5) break;
  }

  if (publicChannels.length === 0) return null;

  return {
    enabled: true,
    presetId: cfg.presetId || base.presetId,
    position: cfg.position || base.position,
    showOnDesktop: cfg.showOnDesktop !== false,
    showOnMobile: cfg.showOnMobile !== false,
    primaryColor: cfg.primaryColor || input.themePrimary || base.primaryColor,
    labelText: (
      cfg.labelText ||
      input.fallbackBrandName ||
      base.labelText ||
      'Liên hệ tư vấn'
    ).slice(0, 48),
    pulseEffect: cfg.pulseEffect !== false,
    channels: publicChannels,
  };
}

/** 1-click autofill from org BusinessProfileData into contact widget config. */
export function buildLandingPageContactFromBusinessProfile(
  current: LandingPageContactWidgetConfig,
  profile: LandingPageContactBusinessProfileInput,
): LandingPageContactWidgetConfig {
  const social = profile.socialLinks || {};
  const hotline = String(profile.hotline || '').trim();
  const zaloRaw = String(social.zalo || social.Zalo || hotline || '').trim();
  const messengerOrFb = String(
    social.messenger || social.Messenger || profile.facebookUrl || social.facebook || '',
  ).trim();
  const address = String(profile.address || '').trim();
  const email = String(profile.email || '').trim();
  const brand = String(profile.brandName || profile.companyName || '').trim();

  const existingByType = new Map<LandingPageContactChannelType, LandingPageContactChannel>();
  for (const ch of current.channels) {
    if (!existingByType.has(ch.type)) existingByType.set(ch.type, ch);
  }

  const nextChannels: LandingPageContactChannel[] = [];
  const upsert = (type: LandingPageContactChannelType, val: string, enableWhenPresent: boolean) => {
    const prev = existingByType.get(type);
    const meta = DEFAULT_CHANNEL_META[type];
    nextChannels.push({
      id: prev?.id || `ch_${type}`,
      type,
      enabled: prev ? (val ? true : prev.enabled) : enableWhenPresent && Boolean(val),
      label: prev?.label || meta.label,
      value: val || prev?.value || '',
      ...(prev?.badgeText ? { badgeText: prev.badgeText } : {}),
    });
  };

  upsert('phone', hotline, true);
  upsert('zalo', zaloRaw, true);
  upsert('messenger', messengerOrFb, true);
  if (address || existingByType.has('map')) {
    upsert('map', address, false);
  }
  if (email || existingByType.has('email')) {
    upsert('email', email, false);
  }
  if (existingByType.has('booking_anchor')) {
    upsert('booking_anchor', '#lead-form', false);
  }

  return sanitizeLandingPageContactConfig(
    {
      ...current,
      enabled: true,
      labelText: brand ? `Tư vấn ${brand}`.slice(0, 48) : current.labelText,
      primaryColor: clampColor(profile.brandColor, current.primaryColor),
      channels: nextChannels,
    },
    { mode: 'draft' },
  )!;
}
