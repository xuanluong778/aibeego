'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarClock, Loader2, Save, Send, X } from 'lucide-react';
import { LoadingState } from '@/components/shared/page-state';
import { FacebookFanpagePreview } from '@/components/auto-post/facebook-fanpage-preview';
import {
  AutoPostActionButton,
  AutoPostActionIcon,
} from '@/components/content-auto-post/auto-post-action-button';
import {
  AutoPostScheduleDatetimeInput,
  type AutoPostScheduleDatetimeInputHandle,
} from '@/components/content-auto-post/auto-post-schedule-datetime-input';
import { MobileOverflowActions } from '@/components/shared/mobile-overflow-actions';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AutoPostMediaPicker } from '@/components/content-auto-post/auto-post-media-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAutoPostFacebookStatus, useAutoPostMutations } from '@/hooks/use-auto-post';
import {
  buildManualOrLibraryDraftPayload,
  canAutoPostPublish,
  datetimeLocalToIso,
  isScheduleDatetimeInFuture,
  suggestScheduleDatetimeLocal,
} from '@/lib/auto-post-manual-content';
import { contentAutoPostHref } from '@/lib/facebook-review-copy';
import { formatFacebookMutationError } from '@/lib/format-facebook-mutation-error';
import { formatMutationError } from '@/lib/format-mutation-error';
import { useFacebookCopy } from '@/lib/use-facebook-copy';
import {
  AutoPostPublishResultBanner,
  AutoPostSelectedPageChip,
} from '@/components/content-auto-post/auto-post-publish-result';
import { useAutoPostSuccessToast } from '@/components/content-auto-post/auto-post-success-toast';
import { useAutoPostPublishConfirm } from '@/components/content-auto-post/auto-post-publish-confirm-dialog';
import { normalizePublishResponse } from '@/lib/resolve-facebook-post-url';
import type { AutoPostItem } from '@/types/auto-post';
import { useWorkspaceDock, useWorkspaceDockTracker } from '@/providers/workspace-dock-provider';
import {
  clampPreviewText,
  clearScopedDraft,
  readScopedDraft,
  writeScopedDraft,
} from '@/lib/workspace-draft-dock';

const AUTOPOST_MANUAL_DRAFT_ID = 'auto-post-manual';

/** Manual post tab — compose content directly without a library item. */
export function AutoPostManualPanel({ onScheduled }: { onScheduled?: () => void }) {
  const { locale, autoPost: fb } = useFacebookCopy();
  const dock = useWorkspaceDock();
  const draftScope = dock?.scopeKey ?? null;
  const { data: fbStatus, isLoading: fbLoading } = useAutoPostFacebookStatus();
  const mutations = useAutoPostMutations();
  const scheduleInputRef = useRef<AutoPostScheduleDatetimeInputHandle>(null);

  const [caption, setCaption] = useState('');
  const [fanpageId, setFanpageId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [scheduledAt, setScheduledAt] = useState(() => suggestScheduleDatetimeLocal(60));
  const [draftId, setDraftId] = useState<string | undefined>();
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [sessionEdited, setSessionEdited] = useState(false);
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [publishResult, setPublishResult] = useState<AutoPostItem | null>(null);
  const { show: showPublishToast, Toast: PublishToast } = useAutoPostSuccessToast('publish');
  const { confirmPublish, PublishConfirmDialog } = useAutoPostPublishConfirm();

  useMemo(() => undefined, []);

  // Khôi phục bài soạn thủ công khi chuyển tab quay lại
  const hydratedRef = useRef(false);
  if (!hydratedRef.current && draftScope) {
    hydratedRef.current = true;
    const saved = readScopedDraft<{
      caption?: string;
      fanpageId?: string;
      imageUrl?: string;
      linkUrl?: string;
      edited?: boolean;
    }>(draftScope, AUTOPOST_MANUAL_DRAFT_ID);
    if (saved) {
      if (saved.caption && !caption) setCaption(saved.caption);
      if (saved.fanpageId && !fanpageId) setFanpageId(saved.fanpageId);
      if (saved.imageUrl && !imageUrl) setImageUrl(saved.imageUrl);
      if (saved.linkUrl && !linkUrl) setLinkUrl(saved.linkUrl);
      if (saved.edited) setSessionEdited(true);
    }
    if (!draftHydrated) setDraftHydrated(true);
  }

  const selectedPage = useMemo(
    () => fbStatus?.pages.find((p) => p.id === fanpageId),
    [fbStatus?.pages, fanpageId],
  );

  const isBusy =
    mutations.saveDraft.isPending || mutations.publishNow.isPending || mutations.schedule.isPending;

  const canSubmitContent = caption.trim().length > 0;
  const canPublishActions = canAutoPostPublish({
    caption,
    fanpageId,
    facebookConnected: Boolean(fbStatus?.connected),
  });

  const scheduleMin = useMemo(() => suggestScheduleDatetimeLocal(5), []);

  const focusScheduleInput = useCallback(() => {
    scheduleInputRef.current?.focusAndOpenPicker();
  }, []);

  const buildDraftPayload = () =>
    buildManualOrLibraryDraftPayload({
      draftId,
      caption,
      fanpageId,
      imageUrl,
      linkUrl,
      tabFilter: 'ad',
    });

  const handleSaveDraft = async () => {
    if (!caption.trim()) {
      setErrorMsg(fb.captionRequired);
      return;
    }
    setErrorMsg('');
    try {
      const saved = await mutations.saveDraft.mutateAsync(buildDraftPayload());
      setDraftId(saved.id);
      clearScopedDraft(draftScope, AUTOPOST_MANUAL_DRAFT_ID);
      setSessionEdited(false);
      dock?.dismissSession('content-marketing');
      setMsg(fb.draftSaved);
      setTimeout(() => setMsg(''), 3000);
    } catch (e) {
      setErrorMsg(formatMutationError(e));
    }
  };

  const handlePublishNow = async () => {
    if (!caption.trim()) {
      setErrorMsg(fb.captionRequired);
      return;
    }
    if (!fanpageId) {
      setErrorMsg(fb.selectPageRequired);
      return;
    }
    if (!(await confirmPublish())) return;

    setErrorMsg('');
    setPublishResult(null);
    try {
      const saved = await mutations.saveDraft.mutateAsync(buildDraftPayload());
      setDraftId(saved.id);
      const raw = await mutations.publishNow.mutateAsync(saved.id);
      clearScopedDraft(draftScope, AUTOPOST_MANUAL_DRAFT_ID);
      setSessionEdited(false);
      dock?.dismissSession('content-marketing');
      const item = normalizePublishResponse(raw);
      if (item?.facebookPostId) {
        setPublishResult(item);
        showPublishToast(fb.publishSuccessToast);
      } else {
        setMsg(fb.publishSuccess);
        setTimeout(() => setMsg(''), 3000);
      }
      onScheduled?.();
    } catch (e) {
      setErrorMsg(formatFacebookMutationError(e, locale, fb.checkFailed));
    }
  };

  const handleSchedule = async () => {
    if (!caption.trim()) {
      setErrorMsg(fb.captionRequired);
      return;
    }
    if (!fanpageId) {
      setErrorMsg(fb.selectPageRequired);
      return;
    }

    if (!scheduledAt.trim()) {
      setScheduledAt(suggestScheduleDatetimeLocal(60));
      setErrorMsg(fb.scheduleSuggestHint);
      setTimeout(focusScheduleInput, 50);
      return;
    }

    const iso = datetimeLocalToIso(scheduledAt);
    if (!iso) {
      setErrorMsg(fb.scheduleInvalid);
      setTimeout(focusScheduleInput, 50);
      return;
    }
    if (!isScheduleDatetimeInFuture(scheduledAt)) {
      setScheduledAt(suggestScheduleDatetimeLocal(60));
      setErrorMsg(fb.scheduleFutureRequired);
      setTimeout(focusScheduleInput, 50);
      return;
    }

    const whenLabel = new Date(iso).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN');
    if (!window.confirm(fb.scheduleConfirm(whenLabel))) {
      return;
    }

    setErrorMsg('');
    try {
      const saved = await mutations.saveDraft.mutateAsync(buildDraftPayload());
      setDraftId(saved.id);
      await mutations.schedule.mutateAsync({
        postId: saved.id,
        scheduledAt: iso,
      });
      clearScopedDraft(draftScope, AUTOPOST_MANUAL_DRAFT_ID);
      setSessionEdited(false);
      dock?.dismissSession('content-marketing');
      setMsg(fb.scheduleSuccess);
      onScheduled?.();
      setTimeout(() => setMsg(''), 4000);
    } catch (e) {
      setErrorMsg(formatMutationError(e));
    }
  };

  useWorkspaceDockTracker({
    tabKey: 'content-marketing',
    subLabel: 'Auto Post Fanpage',
    resumeHref: '/content?tab=auto-post&sub=manual',
    previewTitle: selectedPage?.pageName || 'Soạn bài Auto Post',
    previewSummary: clampPreviewText(caption || linkUrl || imageUrl, 220),
    previewFields: [{ label: 'Chế độ', value: 'Soạn thủ công' }],
    progressLabel: 'Chưa đăng / chưa lưu',
    dirty: sessionEdited && Boolean(caption.trim() || imageUrl.trim() || linkUrl.trim()),
    suppressAutoClear: true,
  });

  return (
    <div className="space-y-6 pb-20">
      {PublishToast}
      {PublishConfirmDialog}
      <div className="rounded-lg border border-violet-100 bg-violet-50/60 px-4 py-3 text-sm text-violet-900">
        {fb.manualWorkflowHint}
      </div>

      {!fbStatus?.connected && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {fb.notConnectedBanner}{' '}
          <Link href={contentAutoPostHref('channels', locale)} className="font-medium underline">
            {fb.connectChannels}
          </Link>{' '}
          {fb.connectBeforePublish}
        </div>
      )}

      {publishResult ? (
        <AutoPostPublishResultBanner
          item={publishResult}
          locale={locale}
          copy={fb}
          onDismiss={() => setPublishResult(null)}
        />
      ) : null}

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {msg}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-red-300/80 bg-red-50 px-4 py-2.5 text-sm text-red-900">
          <p className="min-w-0 flex-1 leading-relaxed">{errorMsg}</p>
          <button
            type="button"
            className="shrink-0 rounded p-1 text-red-700 hover:bg-red-100"
            onClick={() => setErrorMsg('')}
            aria-label={fb.closeAria}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
          <h2 className="font-semibold text-lg">{fb.composeTitle}</h2>
          <div className="space-y-1.5">
            <Label htmlFor="auto-post-manual-content">{fb.contentLabel}</Label>
            <Textarea
              id="auto-post-manual-content"
              value={caption}
              onChange={(e) => {
                const v = e.target.value;
                setCaption(v);
                setSessionEdited(true);
                writeScopedDraft(draftScope, AUTOPOST_MANUAL_DRAFT_ID, {
                  caption: v,
                  fanpageId,
                  imageUrl,
                  linkUrl,
                  edited: true,
                });
              }}
              rows={12}
              placeholder={fb.contentPlaceholder}
              autoComplete="off"
              spellCheck
            />
          </div>
          <AutoPostMediaPicker
            inputId="auto-post-manual-image"
            value={imageUrl}
            onChange={(v) => {
              setImageUrl(v);
              setSessionEdited(true);
              writeScopedDraft(draftScope, AUTOPOST_MANUAL_DRAFT_ID, {
                caption,
                fanpageId,
                imageUrl: v,
                linkUrl,
                edited: true,
              });
            }}
            disabled={isBusy}
            locale={locale}
          />
          <div className="space-y-1.5">
            <Label htmlFor="auto-post-manual-link">{fb.linkLandingLabel}</Label>
            <Input
              id="auto-post-manual-link"
              value={linkUrl}
              onChange={(e) => {
                const v = e.target.value;
                setLinkUrl(v);
                setSessionEdited(true);
                writeScopedDraft(draftScope, AUTOPOST_MANUAL_DRAFT_ID, {
                  caption,
                  fanpageId,
                  imageUrl,
                  linkUrl: v,
                  edited: true,
                });
              }}
              placeholder="https://..."
            />
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-semibold text-lg">{fb.previewFacebook}</h2>
          <FacebookFanpagePreview
            pageName={selectedPage?.pageName ?? fb.previewPageFallback}
            pagePictureUrl={selectedPage?.pagePictureUrl}
            caption={caption}
            imageUrl={imageUrl}
            linkUrl={linkUrl}
          />
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-4 shadow-sm">
        <h2 className="font-semibold text-lg">{fb.publishSetupTitle}</h2>
        {selectedPage ? (
          <AutoPostSelectedPageChip
            pageName={selectedPage.pageName}
            pagePictureUrl={selectedPage.pagePictureUrl}
            label={fb.publishingToPage}
          />
        ) : null}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{fb.pageLabel}</Label>
            {fbLoading ? (
              <LoadingState message={fb.loadingPages} />
            ) : (
              <Select
                value={fanpageId || undefined}
                onValueChange={setFanpageId}
                disabled={!fbStatus?.connected || fbStatus.pages.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={fb.selectPagePlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {fbStatus?.pages.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.pageName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </div>

      <div
        data-fixed-bottom-bar
        className="auto-post-action-bar fixed bottom-0 left-0 right-0 z-40 box-border min-h-[60px] border-t border-white/10 bg-[#0A3D31] px-3 py-2 shadow-[0_-4px_16px_rgba(0,0,0,0.25)] md:h-[60px] md:px-6 md:py-0 lg:left-64"
        style={{ color: '#ffffff', backgroundColor: '#0A3D31' }}
      >
        <div className="mx-auto flex h-full w-full max-w-full flex-nowrap items-center gap-2 pb-[env(safe-area-inset-bottom)]">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden lg:flex-none lg:overflow-visible">
            <Label
              htmlFor="auto-post-manual-schedule"
              className="hidden whitespace-nowrap text-xs font-medium md:inline"
              style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
            >
              {fb.scheduleAtLabel} *
            </Label>
            <AutoPostScheduleDatetimeInput
              ref={scheduleInputRef}
              id="auto-post-manual-schedule"
              min={scheduleMin}
              value={scheduledAt}
              onChange={(value) => {
                setScheduledAt(value);
                setErrorMsg('');
              }}
            />
          </div>
          <MobileOverflowActions
            breakpoint="sm"
            mobileVisibleCount={1}
            moreLabel="Thao tác"
            moreButtonClassName="border-white/25 bg-white/10 text-white hover:bg-white/15 hover:text-white"
            className="shrink-0"
            desktopClassName="shrink-0 flex-nowrap gap-1.5 md:gap-2"
          >
            <AutoPostActionButton
              key="publish"
              tone="primary"
              onClick={handlePublishNow}
              disabled={isBusy || !canPublishActions}
              icon={
                <AutoPostActionIcon>
                  {mutations.publishNow.isPending ? (
                    <Loader2 size={16} color="#FFFFFF" stroke="#FFFFFF" className="animate-spin" />
                  ) : (
                    <Send size={16} color="#FFFFFF" stroke="#FFFFFF" />
                  )}
                </AutoPostActionIcon>
              }
            >
              {fb.publishNow}
            </AutoPostActionButton>
            <AutoPostActionButton
              key="draft"
              tone="outline"
              onClick={handleSaveDraft}
              disabled={isBusy || !canSubmitContent}
              icon={
                <AutoPostActionIcon>
                  <Save size={16} color="#FFFFFF" stroke="#FFFFFF" />
                </AutoPostActionIcon>
              }
            >
              {fb.saveDraft}
            </AutoPostActionButton>
            <AutoPostActionButton
              key="schedule"
              tone="secondary"
              onClick={handleSchedule}
              disabled={isBusy || !canPublishActions}
              icon={
                <AutoPostActionIcon>
                  {mutations.schedule.isPending ? (
                    <Loader2 size={16} color="#FFFFFF" stroke="#FFFFFF" className="animate-spin" />
                  ) : (
                    <CalendarClock size={16} color="#FFFFFF" stroke="#FFFFFF" />
                  )}
                </AutoPostActionIcon>
              }
            >
              {fb.schedulePost}
            </AutoPostActionButton>
          </MobileOverflowActions>
        </div>
      </div>
    </div>
  );
}
