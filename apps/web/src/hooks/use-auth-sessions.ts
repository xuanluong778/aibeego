'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import type { AuthResponse } from '@/types/api';
export interface SessionDevice {
  id: string;
  device: string;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  isCurrent?: boolean;
}
export function useAuthSessions() {
  return useQuery({
    queryKey: ['auth', 'sessions'],
    queryFn: () =>
      apiClient<{ limit: number | null; used: number; items: SessionDevice[] }>('/auth/sessions'),
    enabled: authStorage.isAuthenticated(),
    refetchInterval: 15000,
  });
}
export function useCompleteSessionLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { challengeToken: string; revokeSessionIds: string[] }) =>
      apiClient<Omit<AuthResponse, 'refreshToken'>>('/auth/sessions/complete-login', {
        method: 'POST',
        body: JSON.stringify(body),
        auth: false,
      }),
    onSuccess: (data) => {
      qc.clear();
      authStorage.setAccessToken(data.accessToken);
      qc.setQueryData(['auth', 'me'], data.user);
    },
  });
}
export function useRevokeAuthSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient('/auth/sessions/' + encodeURIComponent(id), { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });
}
