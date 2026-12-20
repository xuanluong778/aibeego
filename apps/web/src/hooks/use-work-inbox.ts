'use client';
import { useMutation, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiClient } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { workAccountKey } from '@/lib/work-context';
import type { WorkNotification } from '@/types/work-management';

export type WorkInbox = {
  unreadCount: number;
  nextCursor?: string | null;
  items: Array<WorkNotification & { organizationId: string }>;
  invitations: Array<{
    id: string;
    organizationId: string;
    createdAt: string;
    organization: { name: string };
    invitedByUser: { name: string };
  }>;
};
export function useWorkInbox(organizationId?: string) {
  const q = useInfiniteQuery({
    queryKey: ['work-inbox', workAccountKey(), organizationId || 'all'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      apiClient<WorkInbox>(
        '/work-workspaces/inbox?' +
          new URLSearchParams({
            ...(pageParam ? { cursor: pageParam } : {}),
            ...(organizationId ? { organizationId } : {}),
          }),
      ),
    getNextPageParam: (page) => page.nextCursor || undefined,
    enabled: !!authStorage.getAccessToken(),
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
  const rows = q.data?.pages.flatMap((page) => page.items) || [],
    unique = [...new Map(rows.map((n) => [n.id, n])).values()];
  return {
    ...q,
    data: q.data
      ? { ...q.data.pages[0], items: unique, nextCursor: q.data.pages.at(-1)?.nextCursor }
      : undefined,
  };
}
export function useAcceptWorkInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient<{ organizationId: string; taskId?: string | null; projectId?: string | null }>(
        `/work-workspaces/invitations/${id}/accept`,
        { method: 'POST' },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['work-inbox'] });
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
  });
}

export function useDeclineWorkInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient('/work-workspaces/invitations/' + encodeURIComponent(id) + '/decline', {
        method: 'POST',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['work-inbox'] });
      void qc.invalidateQueries({ queryKey: ['work-capacity'] });
    },
  });
}

export function useMarkWorkInboxRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient(`/work-workspaces/inbox/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['work-inbox'] }),
        qc.invalidateQueries({ queryKey: ['work-management'] }),
      ]);
    },
  });
}

export function useMarkWorkInboxAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      try {
        return await apiClient('/work-workspaces/inbox/read-all', { method: 'PATCH' });
      } catch (err) {
        if (err instanceof ApiError && err.statusCode === 404) {
          return apiClient('/work-management/notifications/read-all', { method: 'POST' });
        }
        throw err;
      }
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['work-inbox'] }),
        qc.invalidateQueries({ queryKey: ['work-management'] }),
      ]);
    },
  });
}
