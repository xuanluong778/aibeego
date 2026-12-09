import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useCurrentUser } from './use-auth';
import type {
  BusinessGoalCalculationResult,
  BusinessGoalInput,
  BusinessGoalScenario,
  BusinessGoalScenarioList,
  CreateBusinessGoalScenarioPayload,
} from '@/types/business-goals';

export function useBusinessGoalScenarios() {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: ['business-goals', user?.organizationId, user?.id],
    queryFn: () => apiClient<BusinessGoalScenarioList>('/business-goals'),
    retry: false,
    enabled: !!user?.organizationId,
  });
}

export function useBusinessGoalScenario(id: string | null) {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: ['business-goals', user?.organizationId, user?.id, id],
    queryFn: () => apiClient<BusinessGoalScenario>(`/business-goals/${id}`),
    enabled: !!id && !!user?.organizationId,
  });
}

export function useCalculateBusinessGoals() {
  return useMutation({
    mutationFn: (body: BusinessGoalInput) =>
      apiClient<BusinessGoalCalculationResult>('/business-goals/calculate', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  });
}

export function useCreateBusinessGoalScenario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateBusinessGoalScenarioPayload) =>
      apiClient<BusinessGoalScenario>('/business-goals', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['business-goals'] });
    },
  });
}

export function useDeleteBusinessGoalScenario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient<{ success: boolean }>(`/business-goals/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['business-goals'] });
    },
  });
}
