'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { workAccountKey } from '@/lib/work-context';

export type WorkInbox = {
  unreadCount: number;
  items: Array<{
    id: string;
    organizationId: string;
    taskId?: string | null;
    projectId?: string | null;
    title: string;
    isRead: boolean;
    createdAt: string;
  }>;
  invitations: Array<{
    id: string;
    organizationId: string;
    createdAt: string;
    organization: { name: string };
    invitedByUser: { name: string };
  }>;
};
export function useWorkInbox() {
  return useQuery({
    queryKey: ['work-inbox', workAccountKey()],
    queryFn: () => apiClient<WorkInbox>('/work-workspaces/inbox'),
    enabled: !!authStorage.getAccessToken(),
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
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
