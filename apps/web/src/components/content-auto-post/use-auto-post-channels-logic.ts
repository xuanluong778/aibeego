'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useAutoPostFacebookStatus,
  useAutoPostMutations,
  useAutoPostOauthPages,
  useAutoPostStatus,
  useSyncFanpageDetails,
} from '@/hooks/use-auto-post';
import { buildContentAutoPostHref } from '@/lib/content-auto-post-routes';
import { getFacebookReviewCopy } from '@/lib/facebook-review-copy';
import { useFacebookReviewLocale } from '@/lib/facebook-review-locale';
import { formatFacebookMutationError } from '@/lib/format-facebook-mutation-error';
import { redactClientSecrets } from '@/lib/redact-client-secrets';
import {
  humanizeFacebookChannelError,
  humanizeOAuthPagesStatus,
} from '@/lib/humanize-facebook-channel-error';
import { shouldShowFacebookSessionError } from '@/lib/facebook-session-ui';
import type { AutoPostFacebookPage } from '@/types/auto-post';

export function useAutoPostChannelsLogic() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useFacebookReviewLocale();
  const t = getFacebookReviewCopy(locale).fanpage;
  const { data: status, isLoading: isStatusLoading } = useAutoPostStatus();
  const { data: fbStatus, isLoading, refetch: refetchFbStatus } = useAutoPostFacebookStatus();
  const mutations = useAutoPostMutations();

  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedPageIds, setSelectedPageIds] = useState<Set<string>>(new Set());
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [detailsPage, setDetailsPage] = useState<AutoPostFacebookPage | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsAutoSync, setDetailsAutoSync] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const syncFanpage = useSyncFanpageDetails();

  const facebookParam = searchParams.get('facebook');

  useEffect(() => {
    if (facebookParam === 'oauth_connected' || facebookParam === 'connected') {
      if (searchParams.get('mode') === 'env') {
        setMsg(t.envOauthConnected);
      } else if (facebookParam === 'oauth_connected') {
        setSelectionMode(true);
        setMsg(t.oauthSuccessSelect);
      } else {
        setMsg(t.oauthConnected);
      }
    }
    if (facebookParam === 'error') {
      const raw = searchParams.get('message') ?? t.connectFailed;
      setErrorMsg(humanizeFacebookChannelError(redactClientSecrets(raw), t.connectFailed, locale));
      setSelectionMode(false);
      router.replace(buildContentAutoPostHref('channels'));
    }
  }, [
    facebookParam,
    searchParams,
    router,
    locale,
    t.envOauthConnected,
    t.oauthSuccessSelect,
    t.oauthConnected,
    t.connectFailed,
  ]);

  const oauthPagesQuery = useAutoPostOauthPages(selectionMode);
  const oauthPages = oauthPagesQuery.data;

  useEffect(() => {
    if (!selectionMode) return;
    if (!oauthPages) return;
    if (oauthPages.status === 'NO_PENDING_OAUTH' && facebookParam !== 'oauth_connected') {
      setSelectionMode(false);
    }
  }, [selectionMode, oauthPages, facebookParam]);

  const clearOauthQuery = useCallback(() => {
    if (!facebookParam) return;
    router.replace(buildContentAutoPostHref('channels'));
  }, [facebookParam, router]);

  const canConnect = Boolean(
    status?.facebookConnectAvailable ?? status?.metaConfigured ?? status?.metaPageEnvConfigured,
  );

  const handleConnectFacebook = useCallback(async () => {
    setMsg('');
    setErrorMsg('');
    try {
      await mutations.connectFacebook.mutateAsync();
    } catch (error) {
      setErrorMsg(formatFacebookMutationError(error, locale, t.connectFailed));
    }
  }, [mutations.connectFacebook, locale, t.connectFailed]);

  const handleReconnect = useCallback(async () => {
    setSelectionMode(false);
    setSelectedPageIds(new Set());
    setMsg('');
    setErrorMsg('');
    clearOauthQuery();
    await handleConnectFacebook();
  }, [clearOauthQuery, handleConnectFacebook]);

  const handleRefreshPages = useCallback(async () => {
    setMsg('');
    setErrorMsg('');
    try {
      await mutations.refreshPages.mutateAsync();
      setMsg(t.pageListRefreshed);
    } catch (error) {
      setErrorMsg(formatFacebookMutationError(error, locale, t.refreshFailed));
    }
  }, [mutations.refreshPages, locale, t.pageListRefreshed, t.refreshFailed]);

  const handleDisconnectAll = useCallback(async () => {
    setMsg('');
    setErrorMsg('');
    try {
      await mutations.disconnectFacebook.mutateAsync();
      setMsg(t.facebookDisconnected);
      setSelectionMode(false);
      setSelectedPageIds(new Set());
    } catch (error) {
      setErrorMsg(formatFacebookMutationError(error, locale, t.disconnectFacebookFailed));
    }
  }, [mutations.disconnectFacebook, locale, t.facebookDisconnected, t.disconnectFacebookFailed]);

  const handleDisconnectPage = useCallback(
    async (fanpageRowId: string) => {
      setMsg('');
      setErrorMsg('');
      setDisconnectingId(fanpageRowId);
      try {
        await mutations.disconnectPage.mutateAsync(fanpageRowId);
        setMsg(t.pageDisconnected);
        await refetchFbStatus();
      } catch (error) {
        setErrorMsg(formatFacebookMutationError(error, locale, t.disconnectPageFailed));
      } finally {
        setDisconnectingId(null);
      }
    },
    [mutations.disconnectPage, refetchFbStatus, locale, t.pageDisconnected, t.disconnectPageFailed],
  );

  const togglePage = useCallback((pageId: string) => {
    setSelectedPageIds((prev) => {
      const next = new Set(prev);
      if (next.has(pageId)) next.delete(pageId);
      else next.add(pageId);
      return next;
    });
  }, []);

  const handleSelectPages = useCallback(async () => {
    const pageIds = [...selectedPageIds];
    if (pageIds.length === 0) {
      setErrorMsg(t.selectAtLeastOne);
      return;
    }
    setMsg('');
    setErrorMsg('');
    try {
      const result = await mutations.selectOauthPages.mutateAsync(pageIds);
      const okCount = result.connectedPages?.length ?? pageIds.length;
      const failCount = result.failedPages?.length ?? 0;
      if (failCount > 0) {
        const reasons = result.failedPages
          .map((f) => `${f.pageId}: ${f.reason}`)
          .slice(0, 3)
          .join('; ');
        setErrorMsg(result.warning || t.savePagesPartial(okCount, failCount, reasons));
      } else {
        setMsg(t.savePagesSuccess(okCount));
      }
      setSelectionMode(false);
      setSelectedPageIds(new Set());
      clearOauthQuery();
      await refetchFbStatus();
    } catch (error) {
      setErrorMsg(formatFacebookMutationError(error, locale, t.savePagesFailed));
    }
  }, [
    selectedPageIds,
    mutations.selectOauthPages,
    clearOauthQuery,
    refetchFbStatus,
    locale,
    t.selectAtLeastOne,
    t.savePagesPartial,
    t.savePagesSuccess,
    t.savePagesFailed,
  ]);

  const openChangePage = useCallback(() => {
    setSelectionMode(true);
    setSelectedPageIds(new Set());
    setMsg(t.selectMoreHint);
  }, [t.selectMoreHint]);

  const closeSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelectedPageIds(new Set());
    clearOauthQuery();
  }, [clearOauthQuery]);

  const selectablePages = useMemo(() => oauthPages?.pages ?? [], [oauthPages?.pages]);

  const showPicker =
    selectionMode &&
    oauthPages &&
    (oauthPages.status === 'OK' ||
      oauthPages.status === 'NO_PAGES' ||
      oauthPages.status === 'MISSING_PERMISSION' ||
      oauthPages.status === 'TOKEN_EXPIRED' ||
      oauthPages.status === 'META_API_ERROR' ||
      oauthPages.status === 'NO_PENDING_OAUTH');

  const showSessionError = shouldShowFacebookSessionError(fbStatus, {
    selectionMode,
    facebookParam,
    hasSuccessMsg: Boolean(msg),
    hasErrorMsg: Boolean(errorMsg),
  });

  const connecting = mutations.connectFacebook.isPending;
  const selecting = mutations.selectOauthPages.isPending;

  return {
    locale,
    t,
    status,
    fbStatus,
    isLoading,
    isStatusLoading,
    mutations,
    msg,
    setMsg,
    errorMsg,
    setErrorMsg,
    selectionMode,
    selectedPageIds,
    disconnectingId,
    detailsPage,
    setDetailsPage,
    detailsOpen,
    setDetailsOpen,
    detailsAutoSync,
    setDetailsAutoSync,
    syncingId,
    setSyncingId,
    syncFanpage,
    oauthPagesQuery,
    oauthPages,
    facebookParam,
    canConnect,
    handleConnectFacebook,
    handleReconnect,
    handleRefreshPages,
    handleDisconnectAll,
    handleDisconnectPage,
    togglePage,
    handleSelectPages,
    openChangePage,
    closeSelectionMode,
    selectablePages,
    showPicker,
    showSessionError,
    connecting,
    selecting,
    refetchFbStatus,
    humanizeOAuthPagesStatus,
  };
}
