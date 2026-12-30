import {
  CalendarRange,
  Layers,
  Megaphone,
  MessageCircle,
  PanelsTopLeft,
  Settings,
  ShoppingCart,
  Sparkles,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { CONTENT_AUTO_POST_BASE } from '@/lib/content-auto-post-routes';

export const MAX_WORKSPACE_DOCK_ITEMS = 10;
export const WORKSPACE_DOCK_STORAGE_PREFIX = 'aibeego.workspace.dock.v1:';
export const WORKSPACE_SCOPED_DRAFT_PREFIX = 'aibeego.workspace.draft.v1:';
export const WORKSPACE_DOCK_CLEAR_EVENT = 'aibeego:workspace-dock-clear';

export type WorkspaceDockTabKey =
  | 'landing-pages'
  | 'content-marketing'
  | 'messaging'
  | 'crm'
  | 'marketing-autopilot'
  | 'advertising'
  | 'sales'
  | 'hrm'
  | 'appointments'
  | 'settings';

export interface DockPreviewField {
  label: string;
  value: string;
}

export interface DockDraftSession {
  tabKey: WorkspaceDockTabKey;
  tabLabel: string;
  subLabel: string;
  resumeHref: string;
  previewTitle: string;
  previewSummary: string;
  previewFields: DockPreviewField[];
  progressLabel?: string;
  dirty: boolean;
  openedAt: number;
  updatedAt: number;
}

export interface DockDraftSessionInput {
  tabKey: WorkspaceDockTabKey;
  subLabel?: string;
  resumeHref: string;
  previewTitle?: string;
  previewSummary?: string;
  previewFields?: DockPreviewField[];
  progressLabel?: string;
  dirty: boolean;
}

export interface WorkspaceDockTabMeta {
  tabKey: WorkspaceDockTabKey;
  label: string;
  icon: LucideIcon;
  accentHex: string;
  badgeClass: string;
}

export const WORKSPACE_DOCK_TAB_META: Record<WorkspaceDockTabKey, WorkspaceDockTabMeta> = {
  'landing-pages': {
    tabKey: 'landing-pages',
    label: 'Landing Page',
    icon: PanelsTopLeft,
    accentHex: '#0284C7',
    badgeClass: 'bg-sky-500/20 text-sky-200 ring-sky-400/40',
  },
  'content-marketing': {
    tabKey: 'content-marketing',
    label: 'Content Marketing',
    icon: Layers,
    accentHex: '#F97316',
    badgeClass: 'bg-orange-500/20 text-orange-200 ring-orange-400/40',
  },
  messaging: {
    tabKey: 'messaging',
    label: 'Tin nhắn & Chatbot',
    icon: MessageCircle,
    accentHex: '#10B981',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/40',
  },
  crm: {
    tabKey: 'crm',
    label: 'CRM & Phễu',
    icon: Users,
    accentHex: '#8B5CF6',
    badgeClass: 'bg-violet-500/20 text-violet-200 ring-violet-400/40',
  },
  'marketing-autopilot': {
    tabKey: 'marketing-autopilot',
    label: 'Marketing Autopilot',
    icon: Sparkles,
    accentHex: '#EC4899',
    badgeClass: 'bg-pink-500/20 text-pink-200 ring-pink-400/40',
  },
  advertising: {
    tabKey: 'advertising',
    label: 'Quảng cáo',
    icon: Megaphone,
    accentHex: '#F59E0B',
    badgeClass: 'bg-amber-500/20 text-amber-200 ring-amber-400/40',
  },
  sales: {
    tabKey: 'sales',
    label: 'Bán hàng & Kho',
    icon: ShoppingCart,
    accentHex: '#06B6D4',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/40',
  },
  hrm: {
    tabKey: 'hrm',
    label: 'Nhân sự & Công việc',
    icon: UserCog,
    accentHex: '#6366F1',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 ring-indigo-400/40',
  },
  appointments: {
    tabKey: 'appointments',
    label: 'Lịch hẹn & Dịch vụ',
    icon: CalendarRange,
    accentHex: '#14B8A6',
    badgeClass: 'bg-teal-500/20 text-teal-200 ring-teal-400/40',
  },
  settings: {
    tabKey: 'settings',
    label: 'Cài đặt hệ thống',
    icon: Settings,
    accentHex: '#94A3B8',
    badgeClass: 'bg-slate-400/20 text-slate-200 ring-slate-300/40',
  },
};

export function clampPreviewText(raw: string | null | undefined, maxLen = 220): string {
  const cleaned = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export function buildDockScopeKey(
  userId?: string | null,
  organizationId?: string | null,
): string | null {
  if (!userId) return null;
  const org = organizationId || 'personal';
  return `${userId}:${org}`;
}

/** Map a route pathname to one of the 10 top-level Sidebar editing groups (1 icon per large tab). */
export function resolveWorkspaceDockTabKey(
  pathname: string | null | undefined,
): WorkspaceDockTabKey | null {
  if (!pathname) return null;
  if (pathname === '/landing-pages' || pathname.startsWith('/landing-pages/')) {
    return 'landing-pages';
  }
  if (
    pathname === CONTENT_AUTO_POST_BASE ||
    pathname.startsWith(`${CONTENT_AUTO_POST_BASE}/`) ||
    pathname === '/content-marketing' ||
    pathname.startsWith('/content-marketing/') ||
    pathname === '/content-seo' ||
    pathname.startsWith('/content-seo/') ||
    pathname === '/teleprompter' ||
    pathname.startsWith('/teleprompter/') ||
    pathname === '/ai' ||
    pathname.startsWith('/ai/') ||
    pathname === '/auto-post' ||
    pathname.startsWith('/auto-post/')
  ) {
    return 'content-marketing';
  }
  if (
    pathname === '/messaging' ||
    pathname.startsWith('/messaging/') ||
    pathname === '/automation' ||
    pathname.startsWith('/automation/') ||
    pathname === '/chatbot-cskh' ||
    pathname.startsWith('/chatbot-cskh/') ||
    pathname === '/email-marketing' ||
    pathname.startsWith('/email-marketing/') ||
    pathname === '/zalo-marketing' ||
    pathname.startsWith('/zalo-marketing/') ||
    pathname === '/messages' ||
    pathname.startsWith('/messages/')
  ) {
    return 'messaging';
  }
  if (
    pathname === '/crm' ||
    pathname.startsWith('/crm/') ||
    pathname === '/customers' ||
    pathname.startsWith('/customers/') ||
    pathname === '/leads' ||
    pathname.startsWith('/leads/') ||
    pathname === '/funnel' ||
    pathname.startsWith('/funnel/')
  ) {
    return 'crm';
  }
  if (pathname === '/marketing-autopilot' || pathname.startsWith('/marketing-autopilot/')) {
    return 'marketing-autopilot';
  }
  if (
    pathname === '/advertising' ||
    pathname.startsWith('/advertising/') ||
    pathname === '/ads' ||
    pathname.startsWith('/ads/') ||
    pathname === '/attribution' ||
    pathname.startsWith('/attribution/')
  ) {
    return 'advertising';
  }
  if (pathname === '/sales' || pathname.startsWith('/sales/')) {
    return 'sales';
  }
  if (
    pathname === '/hrm' ||
    pathname.startsWith('/hrm/') ||
    pathname === '/work-management' ||
    pathname.startsWith('/work-management/') ||
    pathname === '/employees' ||
    pathname.startsWith('/employees/')
  ) {
    return 'hrm';
  }
  if (pathname === '/appointments' || pathname.startsWith('/appointments/')) {
    return 'appointments';
  }
  if (
    pathname === '/settings' ||
    pathname.startsWith('/settings/') ||
    pathname === '/knowledge-base' ||
    pathname.startsWith('/knowledge-base/')
  ) {
    return 'settings';
  }
  return null;
}

/** Human-readable Vietnamese subtitle for the exact sub-feature currently being edited. */
export function resolveDefaultDockSubLabel(
  pathname: string,
  searchParams?: URLSearchParams | null,
): string {
  if (pathname.startsWith('/landing-pages/builder/')) return 'Trình dựng Landing Page';
  if (pathname.startsWith('/landing-pages/manage-templates')) return 'Quản lý mẫu Landing Page';
  if (pathname.startsWith('/landing-pages/create')) return 'Tạo Landing Page mới';
  if (pathname.startsWith('/landing-pages/domain')) return 'Cấu hình tên miền';
  if (pathname.startsWith('/landing-pages')) return 'Quản lý Landing Page';

  if (pathname.startsWith('/content-seo')) return 'Content SEO AI';
  if (pathname.startsWith('/teleprompter')) return 'Teleprompter Studio';
  if (
    pathname === CONTENT_AUTO_POST_BASE ||
    pathname.startsWith(`${CONTENT_AUTO_POST_BASE}/`) ||
    pathname === '/ai' ||
    pathname === '/auto-post'
  ) {
    const tab = searchParams?.get('tab') || 'create';
    const section = searchParams?.get('section') || 'ad';
    if (tab === 'auto-post') return 'Auto Post Fanpage';
    if (tab === 'schedule') return 'Lịch đăng tự động';
    if (tab === 'library') return 'Thư viện bài viết';
    if (tab === 'channels') return 'Kết nối kênh';
    if (section === 'personal') return 'Xây dựng thương hiệu';
    if (section === 'advanced') return 'Bài viết chuyên sâu';
    if (section === 'facebook-check' || section === 'ads-check') return 'Kiểm tra Content Ads';
    if (section === 'video-transcript') return 'Chuyển Video thành Text';
    return 'Tạo Content QC';
  }

  if (pathname.startsWith('/email-marketing')) {
    const tab = searchParams?.get('tab') || 'overview';
    if (tab === 'campaigns') return 'Chiến dịch Email';
    if (tab === 'templates') return 'Mẫu Email';
    if (tab === 'audience') return 'Danh sách người nhận';
    if (tab === 'automations') return 'Email tự động';
    if (tab === 'domains') return 'Tên miền gửi Email';
    return 'Email Marketing';
  }
  if (pathname.startsWith('/automation')) {
    const tab = searchParams?.get('tab') || 'campaigns';
    if (tab === 'flows') return 'Kịch bản tự động';
    if (tab === 'templates') return 'Mẫu tin nhắn';
    if (tab === 'audience') return 'Tệp khách hàng';
    if (tab === 'channels') return 'Kết nối kênh nhắn tin';
    return 'Gửi tin hàng loạt';
  }
  if (pathname.startsWith('/chatbot-cskh')) return 'Chatbot & CSKH';
  if (pathname.startsWith('/zalo-marketing')) return 'Zalo Marketing';

  if (pathname.startsWith('/funnel')) return 'Phễu Marketing';
  if (pathname.startsWith('/customers')) return 'Khách hàng (CRM)';
  if (pathname.startsWith('/leads')) return 'Quản lý Lead';

  if (pathname.startsWith('/marketing-autopilot')) return 'Marketing Autopilot';
  if (pathname.startsWith('/ads') || pathname.startsWith('/advertising'))
    return 'Chiến dịch Quảng cáo';
  if (pathname.startsWith('/sales/orders')) return 'Đơn hàng bán';
  if (pathname.startsWith('/sales/products')) return 'Sản phẩm';
  if (pathname.startsWith('/sales')) return 'Bán hàng & Kho';
  if (pathname.startsWith('/work-management')) return 'Quản lý Công việc';
  if (pathname.startsWith('/hrm')) return 'Nhân sự & Chấm công';
  if (pathname.startsWith('/appointments')) return 'Lịch hẹn & Dịch vụ';
  if (pathname.startsWith('/knowledge-base')) return 'Kho tri thức AI';
  if (pathname.startsWith('/settings')) {
    const tab = searchParams?.get('tab') || 'account';
    if (tab === 'knowledge') return 'Kho tri thức AI';
    if (tab === 'websites') return 'Website & SEO';
    if (tab === 'connections') return 'Kết nối kênh';
    if (tab === 'api') return 'Tích hợp API';
    return 'Cài đặt';
  }
  return 'Đang chỉnh sửa';
}

function isSafeResumeHref(href: string): boolean {
  const trimmed = String(href || '').trim();
  return trimmed.startsWith('/') && !trimmed.startsWith('//');
}

function sanitizeFields(fields: DockPreviewField[] | undefined): DockPreviewField[] {
  if (!Array.isArray(fields)) return [];
  return fields
    .filter((f) => f && typeof f.label === 'string' && typeof f.value === 'string')
    .map((f) => ({
      label: clampPreviewText(f.label, 36),
      value: clampPreviewText(f.value, 96),
    }))
    .filter((f) => f.label && f.value)
    .slice(0, 4);
}

/**
 * Pure update: enforces 1 icon per large tab (`tabKey`), caps at 10 icons (LRU eviction),
 * and automatically removes the icon when `dirty === false`.
 */
export function upsertWorkspaceDockSession(
  current: DockDraftSession[],
  input: DockDraftSessionInput,
  now = Date.now(),
): DockDraftSession[] {
  const meta = WORKSPACE_DOCK_TAB_META[input.tabKey];
  if (!meta) return current;
  if (!input.dirty) {
    return removeWorkspaceDockSession(current, input.tabKey);
  }
  if (!isSafeResumeHref(input.resumeHref)) return current;

  const existingIndex = current.findIndex((item) => item.tabKey === input.tabKey);
  const prev = existingIndex >= 0 ? current[existingIndex] : undefined;
  const nextItem: DockDraftSession = {
    tabKey: input.tabKey,
    tabLabel: meta.label,
    subLabel: clampPreviewText(input.subLabel || prev?.subLabel || meta.label, 64),
    resumeHref: input.resumeHref.trim(),
    previewTitle: clampPreviewText(input.previewTitle || prev?.previewTitle || meta.label, 96),
    previewSummary: clampPreviewText(input.previewSummary ?? prev?.previewSummary ?? '', 240),
    previewFields: sanitizeFields(input.previewFields ?? prev?.previewFields),
    progressLabel: clampPreviewText(input.progressLabel || 'Đang sửa dở', 32),
    dirty: true,
    openedAt: prev?.openedAt ?? now,
    updatedAt: now,
  };

  if (existingIndex >= 0) {
    const next = [...current];
    next[existingIndex] = nextItem;
    return next;
  }

  let next = [...current, nextItem];
  while (next.length > MAX_WORKSPACE_DOCK_ITEMS) {
    let oldestIdx = 0;
    for (let i = 1; i < next.length - 1; i++) {
      if (next[i]!.updatedAt < next[oldestIdx]!.updatedAt) {
        oldestIdx = i;
      }
    }
    next = next.filter((_, i) => i !== oldestIdx);
  }
  return next;
}

export function removeWorkspaceDockSession(
  current: DockDraftSession[],
  tabKey: WorkspaceDockTabKey,
): DockDraftSession[] {
  if (!current.some((item) => item.tabKey === tabKey)) return current;
  return current.filter((item) => item.tabKey !== tabKey);
}

function isValidDockSession(raw: unknown): raw is DockDraftSession {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const item = raw as DockDraftSession;
  return (
    typeof item.tabKey === 'string' &&
    item.tabKey in WORKSPACE_DOCK_TAB_META &&
    typeof item.resumeHref === 'string' &&
    isSafeResumeHref(item.resumeHref) &&
    typeof item.previewTitle === 'string' &&
    item.dirty === true &&
    Number.isFinite(item.updatedAt)
  );
}

export function readWorkspaceDockSessions(scopeKey: string | null): DockDraftSession[] {
  if (!scopeKey || typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${WORKSPACE_DOCK_STORAGE_PREFIX}${scopeKey}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<WorkspaceDockTabKey>();
    const out: DockDraftSession[] = [];
    for (const item of parsed) {
      if (!isValidDockSession(item) || seen.has(item.tabKey)) continue;
      seen.add(item.tabKey);
      out.push({
        ...item,
        tabLabel: WORKSPACE_DOCK_TAB_META[item.tabKey].label,
        previewFields: sanitizeFields(item.previewFields),
      });
      if (out.length >= MAX_WORKSPACE_DOCK_ITEMS) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function writeWorkspaceDockSessions(
  scopeKey: string | null,
  sessions: DockDraftSession[],
): void {
  if (!scopeKey || typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = `${WORKSPACE_DOCK_STORAGE_PREFIX}${scopeKey}`;
    if (!sessions.length) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(sessions.slice(0, MAX_WORKSPACE_DOCK_ITEMS)));
    }
  } catch {
    /* quota or restricted mode */
  }
}

export function clearAllWorkspaceDockData(): void {
  if (typeof window === 'undefined') return;
  try {
    const removePrefixed = (storage: Storage | undefined) => {
      if (!storage) return;
      const toRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (
          k &&
          (k.startsWith(WORKSPACE_DOCK_STORAGE_PREFIX) ||
            k.startsWith(WORKSPACE_SCOPED_DRAFT_PREFIX))
        ) {
          toRemove.push(k);
        }
      }
      for (const k of toRemove) storage.removeItem(k);
    };
    removePrefixed(window.localStorage);
    removePrefixed(window.sessionStorage);
    window.dispatchEvent(new CustomEvent(WORKSPACE_DOCK_CLEAR_EVENT));
  } catch {
    /* ignore */
  }
}

export function readScopedDraft<T>(scopeKey: string | null, draftId: string): T | null {
  if (!scopeKey || typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(
      `${WORKSPACE_SCOPED_DRAFT_PREFIX}${scopeKey}:${draftId}`,
    );
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeScopedDraft<T>(scopeKey: string | null, draftId: string, data: T): void {
  if (!scopeKey || typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(
      `${WORKSPACE_SCOPED_DRAFT_PREFIX}${scopeKey}:${draftId}`,
      JSON.stringify(data),
    );
  } catch {
    /* ignore */
  }
}

export function clearScopedDraft(scopeKey: string | null, draftId: string): void {
  if (!scopeKey || typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.removeItem(`${WORKSPACE_SCOPED_DRAFT_PREFIX}${scopeKey}:${draftId}`);
  } catch {
    /* ignore */
  }
}

export function formatDockRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} ngày trước`;
}
