'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { WorkTask } from '@/types/work-management';

/** Functional options inside the existing member popover; the task layout stays unchanged. */
export function WorkTaskAccessControls({
  task,
  employees,
}: {
  task: WorkTask;
  employees: Array<{ id: string; name: string; email?: string | null; userId?: string | null }>;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const save = useMutation({
    mutationFn: ({ userId, choice }: { userId: string; choice: string }) =>
      apiClient(`/work-management/tasks/${task.id}/access`, {
        method: 'PATCH',
        body: JSON.stringify({
          userId,
          level: choice === 'FULL' ? 'EDIT' : choice,
          canDeleteFiles: choice === 'FULL',
        }),
      }),
    onSuccess: () => {
      setError('');
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
    onError: (err) => setError(err.message),
  });
  if (!task.capabilities?.manageAccess) return null;
  const ids = new Set([
    ...task.assignees.map((a) => a.id),
    ...task.watchers.map((a) => a.id),
    ...task.checklist.flatMap((c) => (c.assigneeId ? [c.assigneeId] : [])),
  ]);
  const members = employees.filter(
    (e) => ids.has(e.id) || task.memberAccess?.some((a) => a.userId === e.userId),
  );
  return (
    <div className="space-y-2 border-t pt-3">
      <p className="text-xs font-semibold">Quyền truy cập công việc</p>
      {members.map((employee) => {
        const manual = task.memberAccess?.find(
          (a) => a.userId === employee.userId && a.source === 'MANUAL',
        );
        const current = manual
          ? manual.canDeleteFiles
            ? 'FULL'
            : manual.level
          : ids.has(employee.id)
            ? 'EDIT'
            : 'VIEW';
        return (
          <div key={employee.id} className="space-y-1">
            <p className="truncate text-xs">{employee.name}</p>
            {employee.userId ? (
              <select
                aria-label={`Quyền của ${employee.name}`}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={current}
                disabled={save.isPending}
                onChange={(event) =>
                  save.mutate({ userId: employee.userId!, choice: event.target.value })
                }
              >
                <option value="VIEW">Chỉ xem</option>
                <option value="EDIT">Chỉnh sửa</option>
                <option value="FULL">Đầy đủ (gồm xóa file)</option>
                <option value="NONE">Thu hồi truy cập</option>
              </select>
            ) : (
              <p className="text-xs text-muted-foreground">
                Chờ người nhận chấp nhận lời mời hoặc liên kết tài khoản.
              </p>
            )}
          </div>
        );
      })}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
