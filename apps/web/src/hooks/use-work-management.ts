import { workContextHeaders, workKey } from '@/lib/work-context';
import type { AuthUser } from '@/types/api';
import type { HrmEmployee } from '@/types/hrm';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, apiUpload } from '@/lib/api-client';
import type {
  WorkProject,
  WorkProjectDetail,
  WorkTask,
  CreateWorkProjectInput,
  UpdateWorkProjectInput,
  CreateWorkTaskInput,
  UpdateWorkTaskInput,
  MoveWorkTaskInput,
  WorkComment,
  WorkAttachment,
  WorkNotification,
  WorkStatusHistory,
  WorkReviewEvent,
} from '@/types/work-management';

const KEY = ['work-management'] as const;

export function useWorkTask(taskId: string | null | undefined) {
  return useQuery({
    queryKey: [...workKey(), 'task', taskId],
    queryFn: () => apiClient<WorkTask>(`/work-management/tasks/${taskId}`),
    enabled: !!taskId,
  });
}

export function useWorkProjects(includeArchived = false) {
  const qs = includeArchived ? '?includeArchived=1' : '';
  return useQuery({
    queryKey: [...workKey(), 'projects', includeArchived],
    queryFn: () => apiClient<WorkProject[]>(`/work-workspaces/projects${qs}`),
  });
}

export function useWorkProject(id: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'project', id],
    queryFn: () => apiClient<WorkProjectDetail>(`/work-management/projects/${id}`),
    enabled: !!id,
  });
}

export function useCreateWorkProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateWorkProjectInput) =>
      apiClient<WorkProject>('/work-management/projects', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateWorkProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: UpdateWorkProjectInput & { id: string }) =>
      apiClient<WorkProject>(`/work-management/projects/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCreateWorkTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateWorkTaskInput) =>
      apiClient<WorkTask>('/work-management/tasks', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateWorkTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: UpdateWorkTaskInput & { id: string }) =>
      apiClient<WorkTask>(`/work-management/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      if (data?.id) {
        qc.setQueryData([...workKey(data.organizationId), 'task', data.id], data);
      }
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useMoveWorkTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: MoveWorkTaskInput & { id: string }) =>
      apiClient<WorkTask>(`/work-management/tasks/${id}/move`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCopyWorkTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient<WorkTask>(`/work-management/tasks/${id}/copy`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useArchiveWorkTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient(`/work-management/tasks/${id}/archive`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUnarchiveWorkTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient(`/work-management/tasks/${id}/unarchive`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSoftDeleteWorkTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient(`/work-management/tasks/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useWorkComments(taskId: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'comments', taskId],
    queryFn: () => apiClient<WorkComment[]>(`/work-management/tasks/${taskId}/comments`),
    enabled: !!taskId,
  });
}

export type CreateWorkCommentInput = {
  taskId: string;
  body: string;
  parentId?: string;
  mentionIds?: string[];
};

export function useCreateWorkComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, body, parentId, mentionIds }: CreateWorkCommentInput) =>
      apiClient<WorkComment>(`/work-management/tasks/${taskId}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          body,
          ...(parentId ? { parentId } : {}),
          ...(mentionIds?.length ? { mentionIds } : {}),
        }),
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: [...workKey(), 'comments', vars.taskId] });
      qc.invalidateQueries({ queryKey: [...workKey(), 'project'] });
      qc.invalidateQueries({ queryKey: [...workKey(), 'task', vars.taskId] });
      qc.invalidateQueries({ queryKey: [...workKey(), 'notifications'] });
    },
  });
}

export function useUpdateWorkComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body, mentionIds }: { id: string; body: string; mentionIds?: string[] }) =>
      apiClient<WorkComment>(`/work-management/comments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ body, mentionIds }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteWorkComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient(`/work-management/comments/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: [...workKey(), 'project'] });
    },
  });
}

export function useTaskFiles(taskId: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'files', taskId],
    queryFn: () => apiClient<WorkAttachment[]>(`/work-management/tasks/${taskId}/files`),
    enabled: !!taskId,
  });
}

export function useProjectDocuments(projectId: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'documents', projectId],
    queryFn: () => apiClient<WorkAttachment[]>(`/work-management/projects/${projectId}/documents`),
    enabled: !!projectId,
  });
}

export function useUploadTaskFile(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return apiUpload<WorkAttachment>(`/work-management/tasks/${taskId}/files`, fd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...workKey(), 'files', taskId] });
      qc.invalidateQueries({ queryKey: [...workKey(), 'documents'] });
      qc.invalidateQueries({ queryKey: [...workKey(), 'notifications'] });
    },
  });
}

export function useUploadProjectDocument(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return apiUpload<WorkAttachment>(`/work-management/projects/${projectId}/documents`, fd);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [...workKey(), 'documents', projectId] }),
  });
}

export function useDeleteWorkFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient(`/work-management/files/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSubmitReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      apiClient(`/work-management/tasks/${id}/submit-review`, {
        method: 'POST',
        body: JSON.stringify({
          note,
          expectedVersion: qc.getQueryData<WorkTask>([...workKey(), 'task', id])?.version,
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useApproveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      apiClient(`/work-management/tasks/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({
          note,
          expectedVersion: qc.getQueryData<WorkTask>([...workKey(), 'task', id])?.version,
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRequestFix() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      apiClient(`/work-management/tasks/${id}/request-fix`, {
        method: 'POST',
        body: JSON.stringify({
          note,
          expectedVersion: qc.getQueryData<WorkTask>([...workKey(), 'task', id])?.version,
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useTaskStatusHistory(taskId: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'history', taskId],
    queryFn: () =>
      apiClient<WorkStatusHistory[]>(`/work-management/tasks/${taskId}/status-history`),
    enabled: !!taskId,
  });
}

export function useTaskReviewEvents(taskId: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'reviews', taskId],
    queryFn: () => apiClient<WorkReviewEvent[]>(`/work-management/tasks/${taskId}/review-events`),
    enabled: !!taskId,
  });
}

export function useWorkNotifications() {
  return useQuery({
    queryKey: [...workKey(), 'notifications'],
    queryFn: () => apiClient<WorkNotification[]>(`/work-management/notifications`),
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient(`/work-management/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: [...workKey(), 'notifications'] }),
        qc.invalidateQueries({ queryKey: ['work-inbox'] }),
      ]);
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient(`/work-management/notifications/read-all`, { method: 'POST' }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: [...workKey(), 'notifications'] }),
        qc.invalidateQueries({ queryKey: ['work-inbox'] }),
      ]);
    },
  });
}

export type WorkTimeLog = {
  id: string;
  taskId: string;
  employeeId: string;
  status: string;
  startedAt?: string | null;
  endedAt?: string | null;
  durationSeconds: number;
  note?: string | null;
  employee?: { id: string; name: string };
  createdAt: string;
};

export function useTaskTimeLogs(taskId: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'time-logs', taskId],
    queryFn: () => apiClient<WorkTimeLog[]>(`/work-management/tasks/${taskId}/time-logs`),
    enabled: !!taskId,
  });
}

export function useStartTaskTimer(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient(`/work-management/tasks/${taskId}/time/start`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...workKey(), 'time-logs', taskId] }),
  });
}

export function usePauseTaskTimer(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient(`/work-management/tasks/${taskId}/time/pause`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...workKey(), 'time-logs', taskId] }),
  });
}

export function useStopTaskTimer(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient(`/work-management/tasks/${taskId}/time/stop`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...workKey(), 'time-logs', taskId] }),
  });
}

export function useManualTaskTime(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { durationMinutes: number; note?: string }) =>
      apiClient(`/work-management/tasks/${taskId}/time/manual`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...workKey(), 'time-logs', taskId] }),
  });
}

// ── Insights hooks ───────────────────────────────────────────────────────

export type MyWorkBucketTask = {
  id: string;
  title: string;
  columnName: string;
  columnKey: string;
  priority: string;
  deadline?: string | null;
  risk?: string;
  project?: { id: string; name: string };
};

export type MyWorkData = {
  today: string;
  timezone: string;
  counts: Record<string, number>;
  buckets: Record<string, MyWorkBucketTask[]>;
  warning?: string | null;
};

export function useWorkMyWork() {
  return useQuery({
    queryKey: [...workKey(), 'my-work'],
    queryFn: () => apiClient<MyWorkData>('/work-management/my-work'),
    retry: (count, err) => {
      if (
        err &&
        typeof err === 'object' &&
        'statusCode' in err &&
        (err as { statusCode: number }).statusCode === 401
      )
        return false;
      return count < 1;
    },
  });
}

export type CalendarEvent = MyWorkBucketTask & { date: string | null };

export function useWorkCalendar(from: string, to: string) {
  return useQuery({
    queryKey: [...workKey(), 'calendar', from, to],
    queryFn: () =>
      apiClient<{ events: CalendarEvent[]; timezone: string }>(
        `/work-management/calendar?from=${from}&to=${to}`,
      ),
    enabled: !!from && !!to,
  });
}

export type DashboardGroup = {
  id: string;
  name: string;
  counts: {
    inProgress: number;
    pendingReview: number;
    overdue: number;
    done: number;
    atRisk: number;
    onTimeRate?: string;
  };
  workload?: { score: number; onTimeRate: string };
};

export type DashboardData = {
  today: string;
  timezone: string;
  groupBy: string;
  groups: DashboardGroup[];
  totals?: Record<string, number>;
};

export function useWorkDashboard(groupBy: 'employee' | 'project' = 'employee') {
  return useQuery({
    queryKey: [...workKey(), 'dashboard', groupBy],
    queryFn: () => apiClient<DashboardData>(`/work-management/dashboard?groupBy=${groupBy}`),
  });
}

export function useEmployeeWorkStats(employeeId: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'employee-stats', employeeId],
    queryFn: () => apiClient(`/work-management/employees/${employeeId}/stats`),
    enabled: !!employeeId,
  });
}

// ── Column rename hook ───────────────────────────────────────────────────

export type WorkBoardColumn = {
  id: string;
  key: string;
  name: string;
  sortOrder: number;
};

export function useUpdateWorkColumn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      apiClient<WorkBoardColumn>(`/work-management/columns/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

// ── Export report hook ───────────────────────────────────────────────────

export function useExportWorkReport() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx' = 'csv') => {
      const url = `/work-management/export-report?format=${format}`;
      // Use raw fetch to handle binary response
      const { getApiBaseUrl } = await import('@/lib/api-client');
      const { authStorage } = await import('@/lib/auth-storage');
      const baseUrl = getApiBaseUrl();
      const token = authStorage.getAccessToken();
      const res = await fetch(`${baseUrl}${url}`, {
        headers: { ...workContextHeaders(url), Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const ext = format === 'xlsx' ? '.xlsx' : '.csv';
      const disp = res.headers.get('content-disposition') ?? '';
      const match = disp.match(/filename="?([^"]+)"?/);
      const filename = match?.[1] ?? `work-report${ext}`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
    },
  });
}

export function useWorkRoster(taskId?: string | null) {
  return useQuery({
    queryKey: [...workKey(), 'roster', taskId || 'board'],
    queryFn: () =>
      apiClient<{
        items: Array<HrmEmployee & { userId?: string | null; membershipStatus?: string | null }>;
      }>(`/work-workspaces/roster${taskId ? '?taskId=' + taskId : ''}`),
  });
}
export function useWorkContext() {
  return useQuery({
    queryKey: [...workKey(), 'context'],
    queryFn: () => apiClient<AuthUser>('/work-workspaces/context'),
  });
}
export function useToggleWorkChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskId,
      itemId,
      ...body
    }: {
      taskId: string;
      itemId: string;
      isDone: boolean;
      expectedVersion: number;
    }) =>
      apiClient<WorkTask>(`/work-management/tasks/${taskId}/checklist/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      qc.setQueryData([...workKey(data.organizationId), 'task', data.id], data);
      void qc.invalidateQueries({ queryKey: KEY });
    },
    onError: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
