'use client';

import { CheckCircle2, Circle, Eye, Facebook, Loader2, RefreshCw, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingState } from '@/components/shared/page-state';
import { FanpageDetailsDrawer } from '@/components/content-auto-post/fanpage-details-drawer';
import { useFanpageSyncToast } from '@/components/content-auto-post/fanpage-sync-toast';
import { useAutoPostChannelsLogic } from '@/components/content-auto-post/use-auto-post-channels-logic';
import { formatFanpageSyncDisplay } from '@/lib/format-fanpage-sync';
import { formatFacebookMutationError } from '@/lib/format-facebook-mutation-error';
import { getFanpageConnectNormalCopy } from '@/lib/fanpage-connect-normal-copy';
import { sanitizeFacebookDisplayName } from '@/lib/sanitize-facebook-display-name';
import {
  humanizeFacebookChannelError,
  humanizeOAuthPagesStatus,
} from '@/lib/humanize-facebook-channel-error';
import type { AutoPostFacebookPage } from '@/types/auto-post';

function PageAvatar({ page }: { page: Pick<AutoPostFacebookPage, 'pageName' | 'pagePictureUrl'> }) {
  return (
    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#F97316]/20">
      {page.pagePictureUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={page.pagePictureUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center font-bold text-[#F97316]">
          {(page.pageName || '?').slice(0, 1)}
        </span>
      )}
    </div>
  );
}

function StepIndicator({ step, labels }: { step: 1 | 2 | 3; labels: [string, string, string] }) {
  const items = [
    { n: 1, label: labels[0] },
    { n: 2, label: labels[1] },
    { n: 3, label: labels[2] },
  ] as const;

  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-2">
      {items.map(({ n, label }, idx) => {
        const done = step > n;
        const active = step === n;
        return (
          <li key={n} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                done
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : active
                    ? 'bg-[#F97316] text-white'
                    : 'bg-white/10 text-white/50'
              }`}
            >
              {done ? <CheckCircle2 className="h-4 w-4" /> : n}
            </span>
            <span
              className={`text-sm font-medium ${
                active ? 'text-white' : done ? 'text-emerald-200/90' : 'text-white/50'
              }`}
            >
              {label}
            </span>
            {idx < items.length - 1 && (
              <Circle className="ml-auto hidden h-1.5 w-1.5 shrink-0 fill-white/20 text-transparent sm:block" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Simplified Fanpage Connect UI for regular users (no App Review scope cards). */
export function AutoPostChannelsPanelNormal() {
  const logic = useAutoPostChannelsLogic();
  const { show: showSyncToast, Toast: SyncToast } = useFanpageSyncToast();
  const nc = getFanpageConnectNormalCopy(logic.locale);

  const {
    fbStatus,
    isLoading,
    isStatusLoading,
    mutations,
    msg,
    errorMsg,
    setErrorMsg,
    selectionMode,
    selectedPageIds,
    togglePage,
    oauthPagesQuery,
    oauthPages,
    showPicker,
    selectablePages,
    canConnect,
    handleConnectFacebook,
    handleReconnect,
    handleRefreshPages,
    handleDisconnectAll,
    handleDisconnectPage,
    handleSelectPages,
    openChangePage,
    closeSelectionMode,
    showSessionError,
    connecting,
    selecting,
    syncingId,
    setSyncingId,
    syncFanpage,
    refetchFbStatus,
    disconnectingId,
    detailsPage,
    setDetailsPage,
    detailsOpen,
    setDetailsOpen,
    detailsAutoSync,
    setDetailsAutoSync,
    locale,
    t,
  } = logic;

  const handleSyncPage = async (pageRowId: string) => {
    setSyncingId(pageRowId);
    setErrorMsg('');
    try {
      await syncFanpage.mutateAsync(pageRowId);
      showSyncToast(t.syncSuccessToast);
      await refetchFbStatus();
    } catch (err) {
      setErrorMsg(formatFacebookMutationError(err, locale, t.syncFailedKeepOldAction));
    } finally {
      setSyncingId(null);
    }
  };

  if (isLoading || isStatusLoading) {
    return <LoadingState message={nc.loading} />;
  }

  const connected = Boolean(fbStatus?.connected && fbStatus.pages.length > 0);
  const step: 1 | 2 | 3 = selectionMode ? 2 : connected ? 3 : 1;

  return (
    <>
      {SyncToast}
      <div className="w-full space-y-5 sm:space-y-6">
        <div className="rounded-2xl border border-white/10 bg-[#0A3D30] p-6 shadow-lg sm:p-8">
          <h2 className="text-xl font-bold text-white sm:text-2xl">{nc.title}</h2>
          <p className="mt-2 text-sm text-white/75 sm:text-base">{nc.subtitle}</p>

          <div className="mt-6 rounded-xl border border-white/10 bg-[#083028]/80 p-4">
            <StepIndicator step={step} labels={[nc.stepConnect, nc.stepChoose, nc.stepDone]} />
          </div>

          {logic.status && logic.status.facebookConnectAvailable === false && (
            <div className="mt-4 rounded-lg border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              {nc.oauthUnavailable}
            </div>
          )}

          {msg && (
            <div className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
              {msg}
            </div>
          )}
          {errorMsg && (
            <div className="mt-4">
              <ErrorState message={errorMsg} onRetry={() => setErrorMsg('')} />
            </div>
          )}
          {showSessionError && fbStatus?.lastError && (
            <div className="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {humanizeFacebookChannelError(fbStatus.lastError, nc.connectFailed, locale)}
            </div>
          )}

          {/* Connected — primary actions (same order as reviewer UI) */}
          {fbStatus?.connected && !selectionMode && (
            <div className="mt-6 flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={handleReconnect}
                disabled={connecting}
                className="bg-[#F97316] px-5 text-base font-semibold text-white hover:bg-[#ea6a0c] disabled:opacity-60"
              >
                {connecting ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <Facebook className="mr-2 h-5 w-5" />
                )}
                {fbStatus.needsReconnect || fbStatus.connected
                  ? t.reconnectFacebook
                  : t.connectFacebook}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
                onClick={handleRefreshPages}
                disabled={mutations.refreshPages.isPending}
              >
                {mutations.refreshPages.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                {t.refreshPages}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
                onClick={openChangePage}
              >
                {t.selectMorePages}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDisconnectAll}
                disabled={mutations.disconnectFacebook.isPending}
              >
                {mutations.disconnectFacebook.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Unplug className="mr-2 h-4 w-4" />
                )}
                {t.disconnectAll}
              </Button>
            </div>
          )}

          {/* Step 1 — Connect Facebook */}
          {step === 1 && !fbStatus?.connected && (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-dashed border-white/20 bg-[#083028]/60 p-6 text-center">
                <Facebook className="mx-auto h-10 w-10 text-[#1877F2]" />
                <p className="mt-3 text-sm text-white/80">{nc.notConnected}</p>
                <Button
                  type="button"
                  onClick={handleConnectFacebook}
                  disabled={connecting || !canConnect}
                  className="mt-4 bg-[#1877F2] px-6 font-semibold text-white hover:bg-[#166fe0] disabled:opacity-60"
                >
                  {connecting ? (
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  ) : (
                    <Facebook className="mr-2 h-5 w-5" />
                  )}
                  {nc.connectButton}
                </Button>
              </div>
            </div>
          )}

          {/* Step 2 — Choose Page */}
          {step === 2 && (
            <div className="mt-6 space-y-4">
              {oauthPages?.facebookUserName && (
                <p className="text-sm text-white/70">
                  {nc.facebookAccount(sanitizeFacebookDisplayName(oauthPages.facebookUserName))}
                </p>
              )}
              <p className="text-sm text-white/85">{nc.selectPageHint}</p>

              {oauthPagesQuery.isLoading || oauthPagesQuery.isFetching ? (
                <LoadingState
                  message={nc.loadingPages}
                  className="py-6 text-white [&_svg]:text-white"
                />
              ) : oauthPagesQuery.isError ? (
                <div className="space-y-3">
                  <p className="text-sm text-red-200">
                    {formatFacebookMutationError(oauthPagesQuery.error, locale, nc.loadPagesFailed)}
                  </p>
                  <Button
                    type="button"
                    onClick={handleReconnect}
                    className="bg-[#F97316] text-white"
                  >
                    {nc.reconnectButton}
                  </Button>
                </div>
              ) : showPicker &&
                oauthPages &&
                oauthPages.status !== 'OK' &&
                oauthPages.status !== 'NO_PENDING_OAUTH' ? (
                <div className="space-y-3">
                  <p className="text-sm text-amber-100">
                    {humanizeOAuthPagesStatus(oauthPages.status, oauthPages.message, locale)}
                  </p>
                  <Button
                    type="button"
                    onClick={handleReconnect}
                    className="bg-[#F97316] text-white"
                  >
                    {nc.reconnectButton}
                  </Button>
                </div>
              ) : showPicker && oauthPages?.status === 'OK' ? (
                <>
                  {selectablePages.length === 0 ? (
                    <p className="text-sm text-white/70">{nc.noPages}</p>
                  ) : (
                    <ul className="space-y-2">
                      {selectablePages.map((page) => {
                        const checked = selectedPageIds.has(page.pageId);
                        return (
                          <li key={page.pageId}>
                            <label
                              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                                checked
                                  ? 'border-[#F97316]/70 bg-[#0A3D30]'
                                  : 'border-white/10 bg-[#083028] hover:border-white/25'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-[#F97316]"
                                checked={checked}
                                onChange={() => togglePage(page.pageId)}
                              />
                              <PageAvatar page={page} />
                              <span className="min-w-0 flex-1 font-medium text-white">
                                {page.pageName}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      type="button"
                      onClick={handleSelectPages}
                      disabled={selecting || selectedPageIds.size === 0}
                      className="bg-[#F97316] font-semibold text-white hover:bg-[#ea6a0c] disabled:opacity-60"
                    >
                      {selecting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      {nc.confirmSelection}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="border-white/25 text-white hover:bg-white/10"
                      onClick={closeSelectionMode}
                    >
                      {nc.cancel}
                    </Button>
                  </div>
                </>
              ) : (
                <Button type="button" onClick={handleReconnect} className="bg-[#F97316] text-white">
                  {nc.reconnectButton}
                </Button>
              )}
            </div>
          )}

          {/* Step 3 — Connected pages list (layout parity with reviewer UI) */}
          {fbStatus?.connected && !selectionMode && (
            <div className="mt-6 space-y-3 rounded-lg border border-white/10 bg-[#083028] p-4">
              <p className="text-sm font-medium text-white">
                {t.accountLabel(sanitizeFacebookDisplayName(fbStatus.facebookUserName ?? '', ''))}
              </p>
              <p className="text-sm font-medium text-white">
                {fbStatus.pages.length === 1
                  ? t.connectedPage
                  : t.connectedPages(fbStatus.pages.length)}
              </p>
              {fbStatus.pages.length === 0 ? (
                <p className="text-sm text-white/65">{t.noPagesSelected}</p>
              ) : (
                <ul className="space-y-2">
                  {fbStatus.pages.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center gap-3 rounded-md border border-white/10 bg-[#0A3D30] px-3 py-2.5 text-sm text-white"
                    >
                      <PageAvatar page={p} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{p.pageName}</p>
                        <p className="break-all text-xs text-white/55">{t.pageId(p.pageId)}</p>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {t.connectedBadge}
                        </span>
                        {formatFanpageSyncDisplay(p.lastSyncedAtDisplay, p.lastSyncedAt) ? (
                          <p className="mt-1.5 text-xs text-white/70">
                            {t.lastSynced(
                              formatFanpageSyncDisplay(p.lastSyncedAtDisplay, p.lastSyncedAt) ?? '',
                            )}
                          </p>
                        ) : (
                          <p className="mt-1.5 text-xs text-white/45">{t.notSyncedYet}</p>
                        )}
                        {formatFanpageSyncDisplay(
                          p.lastPostCreatedAtDisplay,
                          p.lastPostCreatedAt,
                        ) ? (
                          <p className="text-xs text-white/70">
                            {t.latestPost(
                              formatFanpageSyncDisplay(
                                p.lastPostCreatedAtDisplay,
                                p.lastPostCreatedAt,
                              ) ?? '',
                            )}
                          </p>
                        ) : null}
                        {p.lastSyncError ? (
                          <p className="mt-1 text-xs text-red-300">
                            {humanizeFacebookChannelError(p.lastSyncError, t.syncFailed, locale)}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-white/25 bg-transparent text-white hover:bg-white/10"
                          onClick={() => {
                            setDetailsPage(p);
                            setDetailsAutoSync(false);
                            setDetailsOpen(true);
                          }}
                        >
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          {t.viewDetails}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          className="bg-[#F97316] text-white hover:bg-[#ea6a0c]"
                          disabled={syncingId === p.id}
                          onClick={() => handleSyncPage(p.id)}
                        >
                          {syncingId === p.id ? (
                            <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="mr-1 h-3.5 w-3.5" />
                          )}
                          {t.syncPageInfo}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={disconnectingId === p.id}
                          onClick={() => handleDisconnectPage(p.id)}
                        >
                          {disconnectingId === p.id ? (
                            <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Unplug className="mr-1 h-3.5 w-3.5" />
                          )}
                          {t.disconnectPage}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <FanpageDetailsDrawer
        open={detailsOpen}
        onOpenChange={(open) => {
          setDetailsOpen(open);
          if (!open) {
            setDetailsPage(null);
            setDetailsAutoSync(false);
          }
        }}
        page={detailsPage}
        autoSync={detailsAutoSync}
      />
    </>
  );
}
