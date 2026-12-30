'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  useAcceptWorkInvitation,
  useDeclineWorkInvitation,
  useMarkWorkInboxAllRead,
  useMarkWorkInboxRead,
  useWorkInbox,
} from '@/hooks/use-work-inbox';
import { useT } from '@/i18n/i18n-provider';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { workTaskHref, workWorkspaceId } from '@/lib/work-context';
import type { WorkNotification } from '@/types/work-management';

/**
 * Chuông thông báo Công việc & Dự án trên header (hoặc toolbar sáng).
 * Dùng chung query `work-inbox` đa workspace, mở popover danh sách thông báo & lời mời.
 */
export function WorkNotificationsHeaderIcon({
  className,
  tone = 'dark',
  onOpenTask,
}: {
  className?: string;
  /** dark = topbar xanh; light = surface sáng */
  tone?: 'dark' | 'light';
  onOpenTask?: (taskId: string, projectId?: string | null) => void;
}) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const inbox = useWorkInbox();
  const markRead = useMarkWorkInboxRead();
  const markAll = useMarkWorkInboxAllRead();
  const acceptInvitation = useAcceptWorkInvitation();
  const declineInvitation = useDeclineWorkInvitation();

  const items = inbox.data?.items ?? [];
  const invitations = inbox.data?.invitations ?? [];
  const unreadNotifications = useMemo(
    () => Math.max(0, (inbox.data?.unreadCount || 0) - invitations.length),
    [inbox.data?.unreadCount, invitations.length],
  );
  const totalUnread = inbox.data?.unreadCount ?? 0;
  const badge = totalUnread > 9 ? '9+' : totalUnread > 0 ? String(totalUnread) : '';

  const triggerClass =
    tone === 'dark'
      ? 'border border-white/25 bg-white/10 text-white hover:bg-white/20 hover:!text-white'
      : 'border border-border bg-background text-foreground hover:bg-muted';
  const badgeRing = tone === 'dark' ? 'ring-[#0A3D30]' : 'ring-background';

  function navigateWorkspaceAware(href: string, targetOrg?: string) {
    const currentOrg = workWorkspaceId();
    const sameWorkspace = !targetOrg || !currentOrg || targetOrg === currentOrg;
    setOpen(false);
    if (!sameWorkspace) {
      window.location.assign(href);
      return;
    }
    router.push(href);
  }

  async function handleNotificationClick(n: WorkNotification & { organizationId?: string }) {
    if (n.reportId) {
      if (!n.isRead) {
        await markRead.mutateAsync(n.id).catch(() => undefined);
      }
      setOpen(false);
      window.location.href =
        '/work-management/dashboard?' +
        new URLSearchParams({
          reportId: n.reportId,
          ...(n.organizationId ? { workspaceId: n.organizationId } : {}),
        });
      return;
    }

    const targetOrg = n.organizationId || '';
    const currentOrg = workWorkspaceId();
    const sameWorkspace = !targetOrg || !currentOrg || targetOrg === currentOrg;

    if (n.taskId && onOpenTask && sameWorkspace) {
      if (!n.isRead) markRead.mutate(n.id);
      onOpenTask(n.taskId, n.projectId);
      setOpen(false);
      return;
    }

    const params = new URLSearchParams();
    if (n.organizationId) params.set('workspaceId', n.organizationId);
    if (n.projectId) params.set('projectId', n.projectId);
    const href = n.taskId
      ? workTaskHref({
          id: n.taskId,
          projectId: n.projectId,
          organizationId: n.organizationId,
        })
      : params.toString()
        ? `/work-management?${params}`
        : '/work-management';

    if (!sameWorkspace) {
      if (!n.isRead) {
        await markRead.mutateAsync(n.id).catch(() => undefined);
      }
      setOpen(false);
      window.location.assign(href);
      return;
    }

    if (!n.isRead) markRead.mutate(n.id);
    setOpen(false);
    router.push(href);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void inbox.refetch();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
            triggerClass,
            className,
          )}
          aria-label={t('layout.workNotifications')}
          title={t('layout.workNotifications')}
          data-testid="header-work-notifications-bell"
        >
          <Bell className="h-5 w-5 shrink-0" strokeWidth={2.25} aria-hidden />
          {badge ? (
            <span
              className={cn(
                'pointer-events-none absolute -right-1 -top-1 z-10 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground shadow-sm ring-2',
                badgeRing,
              )}
              aria-hidden
            >
              {badge}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        data-testid="header-work-notifications-popover"
        className="z-[11000] w-[min(100vw-1.5rem,24rem)] p-0"
      >
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-sm font-semibold">{t('layout.workNotificationsTitle')}</p>
            {totalUnread > 0 ? (
              <span className="shrink-0 rounded-full bg-primary/20 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                {totalUnread}
              </span>
            ) : null}
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 shrink-0 px-2 text-xs"
            disabled={!unreadNotifications || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            {t('layout.markAllRead')}
          </Button>
        </div>

        <div className="max-h-[min(60vh,24rem)] overflow-y-auto py-1">
          {invitations.length > 0 && (
            <ul className="divide-y divide-border/50 border-b border-border/60">
              {invitations.map((invitation) => (
                <li key={invitation.id} className="bg-muted/40 px-3 py-2.5 text-sm">
                  <p className="font-medium leading-snug">{t('layout.workInvitationTitle')}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {invitation.invitedByUser.name} · {invitation.organization.name}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 px-2.5 text-xs"
                      disabled={acceptInvitation.isPending || declineInvitation.isPending}
                      onClick={() => {
                        acceptInvitation.mutate(invitation.id, {
                          onSuccess: (accepted) => {
                            const href = accepted.taskId
                              ? workTaskHref({
                                  id: accepted.taskId,
                                  projectId: accepted.projectId,
                                  organizationId: accepted.organizationId,
                                })
                              : '/work-management?' +
                                new URLSearchParams({
                                  workspaceId: accepted.organizationId,
                                  ...(accepted.projectId ? { projectId: accepted.projectId } : {}),
                                });
                            navigateWorkspaceAware(href, accepted.organizationId);
                          },
                          onError: (error) => window.alert(error.message),
                        });
                      }}
                    >
                      {t('layout.acceptInvitation')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 px-2.5 text-xs"
                      disabled={acceptInvitation.isPending || declineInvitation.isPending}
                      onClick={() => {
                        declineInvitation.mutate(invitation.id, {
                          onError: (error) => window.alert(error.message),
                        });
                      }}
                    >
                      {t('layout.declineInvitation')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {inbox.isLoading && !items.length && !invitations.length ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {t('layout.loadingShort')}
            </p>
          ) : !items.length && !invitations.length ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {t('layout.noWorkNotifications')}
            </p>
          ) : (
            <ul className="divide-y divide-border/50">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => void handleNotificationClick(n)}
                    className={cn(
                      'w-full px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none',
                      n.isRead ? 'opacity-70' : 'bg-muted/40',
                    )}
                  >
                    <div className="flex items-start gap-2">
                      {!n.isRead && (
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
                          aria-hidden
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium leading-snug">{n.title}</p>
                        {n.body && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                            {n.body}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {formatDateTime(n.createdAt)}
                          {n.actor?.name ? ` · ${n.actor.name}` : ''}
                        </p>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {inbox.hasNextPage && (
            <div className="border-t p-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full"
                disabled={inbox.isFetchingNextPage}
                onClick={() => void inbox.fetchNextPage()}
              >
                {t('layout.loadMoreNotifications')}
              </Button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
