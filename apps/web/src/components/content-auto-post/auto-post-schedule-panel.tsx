'use client';

import { useMemo, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LoadingState } from '@/components/shared/page-state';
import { AutoPostHistoryTable } from '@/components/auto-post/auto-post-history-table';
import { useAutoPostList, useAutoPostMutations } from '@/hooks/use-auto-post';
import type { AutoPostStatus } from '@/types/auto-post';
import { useFacebookCopy } from '@/lib/use-facebook-copy';
import { formatMutationError } from '@/lib/format-mutation-error';

export function AutoPostSchedulePanel() {
  const [statusFilter, setStatusFilter] = useState<'all' | AutoPostStatus>('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const { autoPost: fb } = useFacebookCopy();
  const { data, isLoading } = useAutoPostList(
    statusFilter === 'all' ? undefined : statusFilter,
    undefined,
    {
      refetchOnWindowFocus: true,
      refetchIntervalMs: 60_000,
    },
  );
  const mutations = useAutoPostMutations();

  const items = useMemo(() => data?.items ?? [], [data?.items]);

  const statusFilterOptions = useMemo(
    () =>
      [
        { value: 'all' as const, label: fb.statusFilterAll },
        { value: 'DRAFT' as const, label: fb.statusDraft },
        { value: 'PENDING' as const, label: fb.statusPending },
        { value: 'SCHEDULED' as const, label: fb.statusScheduled },
        { value: 'PUBLISHING' as const, label: fb.statusPublishing },
        { value: 'PUBLISHED' as const, label: fb.statusPublished },
        { value: 'FAILED' as const, label: fb.statusFailed },
        { value: 'CANCELLED' as const, label: fb.statusCancelled },
      ] satisfies { value: 'all' | AutoPostStatus; label: string }[],
    [fb],
  );

  const isBusy =
    mutations.retry.isPending ||
    mutations.cancelSchedule.isPending ||
    mutations.deletePost.isPending;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-blue-900">
        {fb.schedulePanelIntro}
      </div>

      {actionError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {actionError}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">
          {fb.scheduleTitle}
          {items.length > 0 ? (
            <span className="ml-2 text-sm font-normal text-muted-foreground">({items.length})</span>
          ) : null}
        </h2>
        <div className="w-full sm:w-56">
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as 'all' | AutoPostStatus)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusFilterOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <LoadingState message={fb.loadingSchedule} />
      ) : (
        <AutoPostHistoryTable
          items={items}
          busy={isBusy}
          onRetry={(id) => mutations.retry.mutate(id)}
          onCancel={(id) => mutations.cancelSchedule.mutate(id)}
          onDelete={(id) => {
            if (window.confirm(fb.scheduleDeleteConfirm)) {
              mutations.deletePost.mutate(id, {
                onSuccess: () => setActionError(null),
                onError: (e) => setActionError(formatMutationError(e)),
              });
            }
          }}
        />
      )}
    </div>
  );
}
