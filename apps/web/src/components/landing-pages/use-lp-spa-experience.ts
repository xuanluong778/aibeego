'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export type LandingPageSpaExperienceState = {
  organizationId: string;
  spaExperienceEnabled: boolean;
  defaultCreateMode: 'template' | 'ai';
  defaultTemplateCategory: 'spa' | '';
  scope: 'landing-pages';
};

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/**
 * Org-scoped Landing Page Spa experience state with strict AbortController + tenant guards.
 * Stale responses from a previous organization are cancelled and ignored.
 */
export function useLpSpaExperience(organizationId: string | null | undefined) {
  const activeOrgRef = useRef<string | null>(organizationId ?? null);
  activeOrgRef.current = organizationId ?? null;

  const [resolvedOrgId, setResolvedOrgId] = useState<string | null>(null);
  const [state, setState] = useState<LandingPageSpaExperienceState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const orgAtStart = organizationId ?? null;
    activeOrgRef.current = orgAtStart;
    setResolvedOrgId(null);
    setState(null);
    setError(null);
    setSaving(false);

    if (!orgAtStart) return;
    const controller = new AbortController();

    void apiClient<LandingPageSpaExperienceState>('/landing-pages/spa-experience', {
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted || activeOrgRef.current !== orgAtStart) return;
        if (!res || res.organizationId !== orgAtStart || res.scope !== 'landing-pages') return;
        setState(res);
        setResolvedOrgId(orgAtStart);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err) || activeOrgRef.current !== orgAtStart) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Không tải được cấu hình trải nghiệm Spa.');
        setResolvedOrgId(orgAtStart);
      });

    return () => {
      controller.abort();
    };
  }, [organizationId]);

  const ready = Boolean(organizationId && resolvedOrgId === organizationId);
  const enabled = Boolean(
    ready && state?.organizationId === organizationId && state?.spaExperienceEnabled,
  );

  const setEnabled = useCallback(async (nextEnabled: boolean) => {
    const orgAtStart = activeOrgRef.current;
    if (!orgAtStart) return null;
    setSaving(true);
    setError(null);
    try {
      const res = await apiClient<LandingPageSpaExperienceState>('/landing-pages/spa-experience', {
        method: 'PATCH',
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      if (activeOrgRef.current !== orgAtStart) return null;
      if (res && res.organizationId === orgAtStart) {
        setState(res);
        setResolvedOrgId(orgAtStart);
      }
      return res;
    } catch (err) {
      if (activeOrgRef.current === orgAtStart) {
        setError(err instanceof Error ? err.message : 'Không cập nhật được cấu hình.');
      }
      throw err;
    } finally {
      if (activeOrgRef.current === orgAtStart) setSaving(false);
    }
  }, []);

  return {
    ready,
    loading: Boolean(organizationId) && !ready,
    enabled,
    state: ready ? state : null,
    defaultCreateMode: enabled ? ('template' as const) : ('ai' as const),
    defaultTemplateCategory: enabled ? ('spa' as const) : ('' as const),
    error,
    saving,
    setEnabled,
  };
}
