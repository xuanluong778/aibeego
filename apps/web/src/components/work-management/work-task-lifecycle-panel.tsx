'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { useWorkContext, useWorkProject } from '@/hooks/use-work-management';
import type { WorkTask } from '@/types/work-management';
type Snapshot = { dependencies: Array<{ id: string | null; title: string; done: boolean | null }> };

export function WorkTaskLifecyclePanel({ task }: { task: WorkTask }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="sm:ml-9 rounded-xl border bg-muted/20 p-4"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm font-semibold">
        Tiếp nhận, vướng mắc &amp; nghiệm thu
        {task.blockedReason
          ? ' · Đang vướng'
          : task.acceptanceStatus === 'PENDING'
            ? ' · Chờ nhận việc'
            : ''}
      </summary>
      {open && <LifecycleBody key={task.id} task={task} />}
    </details>
  );
}
function LifecycleBody({ task }: { task: WorkTask }) {
  const qc = useQueryClient(),
    context = useWorkContext(),
    project = useWorkProject(task.projectId);
  const query = useQuery({
    queryKey: [...workKey(), 'workflow', task.id, task.version],
    queryFn: () => apiClient<Snapshot>(`/work-management/tasks/${task.id}/workflow`),
  });
  const [reason, setReason] = useState(''),
    [criteria, setCriteria] = useState(task.completionCriteria || ''),
    [requireAcceptance, setRequireAcceptance] = useState(
      !!task.acceptanceStatus && task.acceptanceStatus !== 'NOT_REQUIRED',
    ),
    [checklistRequired, setChecklistRequired] = useState(!!task.requireChecklistCompletion),
    [dependencies, setDependencies] = useState<string[] | null>(null),
    [error, setError] = useState('');
  const [estimate, setEstimate] = useState(
    task.estimatedMinutes ? String(task.estimatedMinutes) : '',
  );
  const save = useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      apiClient(`/work-management/tasks/${task.id}/workflow`, {
        method: 'PATCH',
        body: JSON.stringify({ ...input, expectedVersion: task.version }),
      }),
    onSuccess: async () => {
      setError('');
      setReason('');
      await qc.invalidateQueries({ queryKey: ['work-management'] });
    },
    onError: async (error) => {
      setError(error.message);
      await qc.invalidateQueries({ queryKey: ['work-management'] });
    },
  });
  const canEdit = !!task.capabilities?.edit && !task.isArchived && task.columnKey !== 'DONE';
  const primary =
    task.primaryAssigneeId || (task.assignees.length === 1 ? task.assignees[0]?.id : null);
  const mine = !!context.data?.employeeId && context.data.employeeId === primary;
  const labels: Record<string, string> = {
    NOT_REQUIRED: 'Không bắt buộc xác nhận',
    PENDING: 'Chờ người phụ trách nhận việc',
    ACCEPTED: 'Đã nhận việc',
    DECLINED: 'Đã từ chối nhận việc',
  };
  const selected =
    dependencies ?? query.data?.dependencies.flatMap((x) => (x.id ? [x.id] : [])) ?? [];
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>
        {labels[task.acceptanceStatus || 'NOT_REQUIRED']}
        {task.acceptanceNote ? ' · ' + task.acceptanceNote : ''}
      </p>
      {task.blockedReason && (
        <p role="status" className="text-amber-700 dark:text-amber-300">
          Đang vướng: {task.blockedReason}
        </p>
      )}
      {task.completionCriteria && (
        <p className="whitespace-pre-wrap">Tiêu chí hoàn thành: {task.completionCriteria}</p>
      )}
      {query.data?.dependencies.map((dependency, index) => (
        <p key={dependency.id || index} className="text-xs text-muted-foreground">
          {dependency.done ? '✓' : '◷'} {dependency.title}
        </p>
      ))}
      {canEdit && (
        <>
          <Textarea
            className="mt-1 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
            aria-label="Lý do từ chối hoặc nội dung đang vướng"
            placeholder="Lý do từ chối hoặc nội dung đang cần hỗ trợ..."
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={2000}
          />
          <div className="flex flex-wrap gap-2">
            {mine && (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={save.isPending || task.acceptanceStatus === 'ACCEPTED'}
                  onClick={() => save.mutate({ action: 'ACCEPT' })}
                >
                  Nhận việc
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={save.isPending || !reason.trim()}
                  onClick={() => save.mutate({ action: 'DECLINE', reason })}
                >
                  Từ chối nhận việc
                </Button>
              </>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={save.isPending || (!task.blockedReason && !reason.trim())}
              onClick={() =>
                save.mutate({ action: task.blockedReason ? 'UNBLOCK' : 'BLOCK', reason })
              }
            >
              {task.blockedReason ? 'Đã xử lý vướng mắc' : 'Báo đang vướng'}
            </Button>
          </div>
        </>
      )}
      {task.capabilities?.manageChecklist && !task.isArchived && (
        <div className="space-y-2 border-t pt-3">
          <label className="block text-xs">
            Ước lượng thời gian (phút)
            <input
              className="mt-1 w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              type="number"
              min={1}
              max={525600}
              value={estimate}
              onChange={(e) => setEstimate(e.target.value)}
            />
          </label>
          <label className="block text-xs">
            Tiêu chí hoàn thành
            <Textarea
              className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
              aria-label="Tiêu chí hoàn thành"
              value={criteria}
              onChange={(event) => setCriteria(event.target.value)}
              maxLength={5000}
            />
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={requireAcceptance}
              onChange={(event) => setRequireAcceptance(event.target.checked)}
            />
            Yêu cầu người phụ trách xác nhận nhận việc
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={checklistRequired}
              onChange={(event) => setChecklistRequired(event.target.checked)}
            />
            Hoàn thành checklist trước khi gửi duyệt
          </label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={save.isPending}
            onClick={() =>
              save.mutate({
                action: 'CONFIGURE',
                completionCriteria: criteria,
                estimatedMinutes: estimate ? Number(estimate) : undefined,
                requireAcceptance,
                requireChecklistCompletion: checklistRequired,
              })
            }
          >
            Lưu quy trình
          </Button>
          <label className="block text-xs">
            Việc phải hoàn thành trước
            <select
              multiple
              aria-label="Việc phải hoàn thành trước"
              className="mt-1 min-h-24 w-full rounded-md border bg-white text-slate-900 placeholder:text-slate-400 p-2 text-sm"
              value={selected}
              onChange={(event) =>
                setDependencies([...event.target.selectedOptions].map((option) => option.value))
              }
            >
              {project.data?.tasks
                .filter((item) => item.id !== task.id)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
            </select>
          </label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={save.isPending || !query.data || task.columnKey === 'DONE'}
            onClick={() => save.mutate({ action: 'DEPENDENCIES', dependencyIds: selected })}
          >
            Lưu phụ thuộc
          </Button>
        </div>
      )}
      {(error || query.isError) && (
        <p role="alert" className="text-xs text-destructive">
          {error || query.error?.message}
        </p>
      )}
    </div>
  );
}
