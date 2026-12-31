'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCurrentUser } from '@/hooks/use-auth';
import {
  WORKSPACE_DOCK_CLEAR_EVENT,
  WORKSPACE_DOCK_STORAGE_PREFIX,
  buildDockScopeKey,
  clampPreviewText,
  readWorkspaceDockSessions,
  removeWorkspaceDockSession,
  resolveDefaultDockSubLabel,
  resolveWorkspaceDockTabKey,
  upsertWorkspaceDockSession,
  writeWorkspaceDockSessions,
  type DockDraftSession,
  type DockDraftSessionInput,
  type WorkspaceDockTabKey,
} from '@/lib/workspace-draft-dock';

interface WorkspaceDockContextValue {
  scopeKey: string | null;
  sessions: DockDraftSession[];
  activeTabKey: WorkspaceDockTabKey | null;
  reportSession: (input: DockDraftSessionInput) => void;
  dismissSession: (tabKey: WorkspaceDockTabKey) => void;
  dismissAllSessions: () => void;
  markCustomTrackerMounted: (tabKey: WorkspaceDockTabKey) => () => void;
  isCustomTrackerActive: (tabKey: WorkspaceDockTabKey) => boolean;
}

const WorkspaceDockContext = createContext<WorkspaceDockContextValue | null>(null);

export function WorkspaceDockProvider({ children }: { children: ReactNode }) {
  const { data: user } = useCurrentUser();
  const pathname = usePathname();
  const scopeKey = useMemo(
    () => buildDockScopeKey(user?.id, user?.organizationId),
    [user?.id, user?.organizationId],
  );
  const activeTabKey = useMemo(() => resolveWorkspaceDockTabKey(pathname), [pathname]);

  const [sessions, setSessions] = useState<DockDraftSession[]>([]);
  const hydratedScopeRef = useRef<string | null>(null);
  const customTrackersRef = useRef<Map<WorkspaceDockTabKey, number>>(new Map());

  useEffect(() => {
    if (!scopeKey) {
      hydratedScopeRef.current = null;
      setSessions([]);
      return;
    }
    hydratedScopeRef.current = scopeKey;
    setSessions(readWorkspaceDockSessions(scopeKey));

    const storageKey = `${WORKSPACE_DOCK_STORAGE_PREFIX}${scopeKey}`;
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === storageKey || ev.key === null) {
        setSessions(readWorkspaceDockSessions(scopeKey));
      }
    };
    const onClear = () => setSessions([]);
    window.addEventListener('storage', onStorage);
    window.addEventListener(WORKSPACE_DOCK_CLEAR_EVENT, onClear);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(WORKSPACE_DOCK_CLEAR_EVENT, onClear);
    };
  }, [scopeKey]);

  useEffect(() => {
    if (!scopeKey || hydratedScopeRef.current !== scopeKey) return;
    writeWorkspaceDockSessions(scopeKey, sessions);
  }, [scopeKey, sessions]);

  const reportSession = useCallback(
    (input: DockDraftSessionInput) => {
      if (!scopeKey) return;
      setSessions((prev) => upsertWorkspaceDockSession(prev, input));
    },
    [scopeKey],
  );

  const dismissSession = useCallback(
    (tabKey: WorkspaceDockTabKey) => {
      if (!scopeKey) return;
      setSessions((prev) => removeWorkspaceDockSession(prev, tabKey));
    },
    [scopeKey],
  );

  const dismissAllSessions = useCallback(() => {
    if (!scopeKey) return;
    setSessions([]);
  }, [scopeKey]);

  const markCustomTrackerMounted = useCallback((tabKey: WorkspaceDockTabKey) => {
    const cur = customTrackersRef.current.get(tabKey) || 0;
    customTrackersRef.current.set(tabKey, cur + 1);
    return () => {
      const latest = customTrackersRef.current.get(tabKey) || 0;
      if (latest <= 1) customTrackersRef.current.delete(tabKey);
      else customTrackersRef.current.set(tabKey, latest - 1);
    };
  }, []);

  const isCustomTrackerActive = useCallback(
    (tabKey: WorkspaceDockTabKey) => (customTrackersRef.current.get(tabKey) || 0) > 0,
    [],
  );

  const value = useMemo<WorkspaceDockContextValue>(
    () => ({
      scopeKey,
      sessions,
      activeTabKey,
      reportSession,
      dismissSession,
      dismissAllSessions,
      markCustomTrackerMounted,
      isCustomTrackerActive,
    }),
    [
      scopeKey,
      sessions,
      activeTabKey,
      reportSession,
      dismissSession,
      dismissAllSessions,
      markCustomTrackerMounted,
      isCustomTrackerActive,
    ],
  );

  return <WorkspaceDockContext.Provider value={value}>{children}</WorkspaceDockContext.Provider>;
}

export function useWorkspaceDock() {
  return useContext(WorkspaceDockContext);
}

/**
 * Registers a feature editor/workspace with the Header Editing Dock.
 * Updates on meaningful edits (debounced while typing) and flushes immediately on unmount.
 */
export function useWorkspaceDockTracker(
  config: (DockDraftSessionInput & { enabled?: boolean; suppressAutoClear?: boolean }) | null,
) {
  const dock = useWorkspaceDock();
  const tabKey = config?.tabKey;
  const enabled = Boolean(config && config.enabled !== false);
  const latestRef = useRef(config);
  latestRef.current = config;
  const wasDirtyRef = useRef(false);

  const markMounted = dock?.markCustomTrackerMounted;
  const reportSession = dock?.reportSession;

  useEffect(() => {
    if (!tabKey || !enabled || !markMounted) return;
    return markMounted(tabKey);
  }, [tabKey, enabled, markMounted]);

  const signature = config
    ? `${config.tabKey}|${config.dirty ? 1 : 0}|${config.subLabel || ''}|${config.resumeHref}|${config.previewTitle || ''}|${config.previewSummary || ''}|${config.progressLabel || ''}|${JSON.stringify(config.previewFields || [])}`
    : '';

  useEffect(() => {
    if (!reportSession || !enabled || !latestRef.current) return;
    const current = latestRef.current;
    if (!current.dirty) {
      if (wasDirtyRef.current && !current.suppressAutoClear) {
        wasDirtyRef.current = false;
        reportSession(current);
      }
      return;
    }
    wasDirtyRef.current = true;
    const timer = window.setTimeout(() => {
      if (latestRef.current?.dirty) {
        reportSession(latestRef.current);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [enabled, signature, reportSession]);

  useEffect(() => {
    return () => {
      const last = latestRef.current;
      if (!reportSession || !last || last.enabled === false) return;
      if (last.dirty) {
        reportSession(last);
      } else if (wasDirtyRef.current && !last.suppressAutoClear) {
        reportSession(last);
      }
    };
  }, [reportSession]);
}

const SENSITIVE_FIELD_RE = /password|passcode|secret|token|apikey|api_key|otp|private|credential/i;
const FILTER_INPUT_RE =
  /(?:^|[\s,(])tìm(?:\s|$| kiếm| theo| đơn| khách| lịch| việc)|tim kiem|search|\bfilter\b|để tìm|tra cứu|lọc theo/i;

function shouldIgnoreDomControl(el: HTMLElement): boolean {
  if (el.closest('[data-dock-ignore="1"]')) return true;
  if (el instanceof HTMLInputElement) {
    if (el.type === 'search' || el.type === 'hidden') return true;
    if (FILTER_INPUT_RE.test(el.placeholder || '') || FILTER_INPUT_RE.test(el.ariaLabel || '')) {
      return true;
    }
  }
  return false;
}

function isSensitiveDomControl(el: HTMLElement): boolean {
  if (el instanceof HTMLInputElement && el.type === 'password') return true;
  const descriptor = [
    el.getAttribute('name') || '',
    el.getAttribute('id') || '',
    el.getAttribute('aria-label') || '',
    el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.placeholder : '',
  ].join(' ');
  return SENSITIVE_FIELD_RE.test(descriptor);
}

function readControlFieldLabel(el: HTMLElement): string {
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria) return aria;
  const id = el.getAttribute('id');
  if (id && typeof document !== 'undefined') {
    const label = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`);
    if (label?.textContent?.trim()) return label.textContent.trim().replace(/\*$/, '').trim();
  }
  const parentField = el.closest('div, fieldset');
  const nearLabel = parentField?.querySelector('label')?.textContent?.trim();
  if (nearLabel) return nearLabel.replace(/\*$/, '').trim();
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return el.placeholder?.trim() || 'Trường nhập liệu';
  }
  return 'Trường nhập liệu';
}

function readControlValueText(el: HTMLElement): string {
  if (isSensitiveDomControl(el)) return 'Đang nhập thông tin bảo mật…';
  if (el instanceof HTMLInputElement) {
    if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? 'Đã chọn' : 'Bỏ chọn';
    return el.value || '';
  }
  if (el instanceof HTMLTextAreaElement) return el.value || '';
  if (el instanceof HTMLSelectElement) {
    return el.options[el.selectedIndex]?.text || el.value || '';
  }
  if (el.isContentEditable) return el.textContent || '';
  return '';
}

/**
 * Fallback observer inside AppShell <main>: catches edits inside module forms/dialogs
 * (e.g. CRM, Ads, Sales, HRM, Appointments, Chatbot, Zalo, Settings) that don't have a custom tracker.
 */
export function useFallbackFormDockTracker(containerRef: React.RefObject<HTMLElement | null>) {
  const dock = useWorkspaceDock();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchStr = searchParams.toString();
  const routeTabKey = resolveWorkspaceDockTabKey(pathname);
  const timerRef = useRef<number | null>(null);
  const dirtyFormsRef = useRef<WeakSet<HTMLFormElement>>(new WeakSet());

  useEffect(() => {
    const root = containerRef.current;
    if (!root || !dock || !routeTabKey) return;

    const currentHref = `${pathname}${searchStr ? `?${searchStr}` : ''}`;
    const subLabel = resolveDefaultDockSubLabel(pathname, searchParams);

    const scheduleReport = (target: HTMLElement) => {
      if (dock.isCustomTrackerActive(routeTabKey)) return;
      if (shouldIgnoreDomControl(target)) return;

      const fieldLabel = readControlFieldLabel(target);
      const val = clampPreviewText(readControlValueText(target), 180);
      const dialogTitle =
        target
          .closest('[role="dialog"]')
          ?.querySelector('h2, [data-slot="dialog-title"]')
          ?.textContent?.trim() || '';
      const form = target.closest('form');
      if (form) dirtyFormsRef.current.add(form);

      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        if (dock.isCustomTrackerActive(routeTabKey)) return;
        dock.reportSession({
          tabKey: routeTabKey,
          subLabel,
          resumeHref: currentHref,
          previewTitle: dialogTitle || subLabel,
          previewSummary: val || `Đang thao tác tại ${fieldLabel}`,
          previewFields: [{ label: fieldLabel, value: val || 'Đang nhập dở' }],
          progressLabel: 'Đang nhập liệu',
          dirty: true,
        });
      }, 350);
    };

    const isInMainOrDialog = (el: HTMLElement): boolean => {
      if (
        el.closest(
          '[data-app-shell-header="1"], aside, [data-slot="popover-content"], [data-dock-ignore="1"]',
        )
      ) {
        return false;
      }
      return root.contains(el) || Boolean(el.closest('[role="dialog"]'));
    };

    const onInput = (ev: Event) => {
      const target = ev.target instanceof HTMLElement ? ev.target : null;
      if (!target || !isInMainOrDialog(target)) return;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable
      ) {
        scheduleReport(target);
      }
    };

    const onSubmit = (ev: Event) => {
      const form = ev.target instanceof HTMLFormElement ? ev.target : null;
      if (!form || !isInMainOrDialog(form)) return;
      if (!dirtyFormsRef.current.has(form) || dock.isCustomTrackerActive(routeTabKey)) return;
      dirtyFormsRef.current.delete(form);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      window.setTimeout(() => {
        if (!dock.isCustomTrackerActive(routeTabKey)) {
          dock.dismissSession(routeTabKey);
        }
      }, 400);
    };

    document.addEventListener('input', onInput, true);
    document.addEventListener('change', onInput, true);
    document.addEventListener('submit', onSubmit, true);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('change', onInput, true);
      document.removeEventListener('submit', onSubmit, true);
    };
  }, [containerRef, dock, pathname, routeTabKey, searchParams, searchStr]);
}
