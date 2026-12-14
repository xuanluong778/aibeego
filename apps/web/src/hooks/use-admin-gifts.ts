import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type {
  AdminGiftPreview,
  AdminGiftResult,
  AdminGiftsBootstrap,
  GiftDraft,
} from '@/types/admin-gifts';

const path = (id: string) => `/admin/organizations/${encodeURIComponent(id)}/gifts`;
export function useAdminGifts(organizationId: string | null) {
  return useQuery({
    queryKey: ['platform-admin', 'gifts', organizationId],
    enabled: Boolean(organizationId),
    queryFn: () => apiClient<AdminGiftsBootstrap>(path(organizationId!)),
    staleTime: 0,
  });
}
export function useAdminGiftActions(organizationId: string | null) {
  const qc = useQueryClient();
  const invalidate = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['platform-admin'] }),
      qc.invalidateQueries({ queryKey: ['billing'] }),
      qc.invalidateQueries({ queryKey: ['credits'] }),
    ]);
  };
  const preview = useMutation({
    mutationFn: (draft: GiftDraft) =>
      apiClient<AdminGiftPreview>(path(organizationId!) + '/preview', {
        method: 'POST',
        body: JSON.stringify(draft),
      }),
  });
  const confirm = useMutation({
    mutationFn: (body: { previewId: string; idempotencyKey: string }) =>
      apiClient<AdminGiftResult>(path(organizationId!) + '/confirm', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: invalidate,
  });
  const revoke = useMutation({
    mutationFn: (body: { id: string; reason: string }) =>
      apiClient<AdminGiftResult>(
        path(organizationId!) + '/' + encodeURIComponent(body.id) + '/revoke',
        { method: 'POST', body: JSON.stringify({ reason: body.reason }) },
      ),
    onSuccess: invalidate,
  });
  return { preview, confirm, revoke };
}
