'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useWorkContext } from '@/hooks/use-work-management';
import { apiClient } from '@/lib/api-client';
import type { WorkTask } from '@/types/work-management';
import { WorkAssignmentSuggestions } from './work-assignment-panel';

/** Functional options inside the existing member popover; the task layout stays unchanged. */
export function WorkTaskAccessControls({
  task,
  employees,
}: {
  task: WorkTask;
  employees: Array<{
    id: string;
    name: string;
    email?: string | null;
    userId?: string | null;
    membershipStatus?: string | null;
  }>;
}) {
  const qc = useQueryClient();
  const context = useWorkContext();
  const capacity = useQuery({
    queryKey: ['work-capacity', context.data?.organizationId],
    queryFn: () =>
      apiClient<{ used: number; limit: number | null; remaining: number | null }>(
        '/work-workspaces/capacity',
      ),
    enabled:
      !!task.capabilities?.manageAccess &&
      ['OWNER', 'SUPER_ADMIN'].includes(context.data?.role || ''),
  });
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [inviteLevel, setInviteLevel] = useState('EDIT');
  const [inviteMessage, setInviteMessage] = useState('');
  const invite = useMutation({
    mutationFn: () =>
      apiClient('/work-workspaces/invitations', {
        method: 'POST',
        body: JSON.stringify({ taskId: task.id, email, accessLevel: inviteLevel }),
      }),
    onSuccess: () => {
      setEmail('');
      setError('');
      setInviteMessage('Đã gửi lời mời cộng tác miễn phí.');
      void qc.invalidateQueries({ queryKey: ['work-inbox'] });
      void qc.invalidateQueries({ queryKey: ['work-capacity'] });
    },
    onError: (error) => setError(error.message),
  });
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
  const membership = useMutation({
    mutationFn: ({ userId, restore }: { userId: string; restore: boolean }) =>
      apiClient(
        '/work-workspaces/members/' + encodeURIComponent(userId) + (restore ? '/restore' : ''),
        { method: restore ? 'PATCH' : 'DELETE' },
      ),
    onSuccess: () => {
      setError('');
      void qc.invalidateQueries({ queryKey: ['work-management'] });
      void qc.invalidateQueries({ queryKey: ['work-capacity'] });
      void qc.invalidateQueries({ queryKey: ['work-inbox'] });
    },
    onError: (error) => setError(error.message),
  });
  const responsibility = useMutation({
    mutationFn: (change: Record<string, string | number | null>) =>
      apiClient(`/work-management/tasks/${task.id}/responsibility`, {
        method: 'PATCH',
        body: JSON.stringify({ expectedVersion: task.version, ...change }),
      }),
    onSuccess: () => {
      setError('');
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
    onError: (error) => setError(error.message),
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
      <WorkAssignmentSuggestions task={task} />
      <p className="text-xs font-semibold">Quyền truy cập công việc</p>
      <label className="block text-xs">
        Chịu trách nhiệm chính
        <select
          aria-label="Chịu trách nhiệm chính"
          className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
          value={task.primaryAssigneeId || ''}
          disabled={responsibility.isPending}
          onChange={(event) =>
            responsibility.mutate({ primaryAssigneeId: event.target.value || null })
          }
        >
          <option value="">Chưa chỉ định</option>
          {employees
            .filter((employee) => employee.membershipStatus !== 'REVOKED')
            .map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
        </select>
      </label>
      <label className="block text-xs">
        Người được giao quyền duyệt
        <select
          aria-label="Người được giao quyền duyệt"
          className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
          value={task.reviewerUserId || ''}
          disabled={responsibility.isPending}
          onChange={(event) =>
            responsibility.mutate({ reviewerUserId: event.target.value || null })
          }
        >
          <option value="">Chủ công việc</option>
          {employees
            .filter((employee) => employee.userId && employee.membershipStatus !== 'REVOKED')
            .map((employee) => (
              <option key={employee.id} value={employee.userId!}>
                {employee.name}
              </option>
            ))}
        </select>
      </label>
      <label className="block text-xs">
        Bàn giao chủ công việc
        <select
          aria-label="Bàn giao chủ công việc"
          className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
          value=""
          disabled={responsibility.isPending}
          onChange={(event) => {
            if (
              event.target.value &&
              window.confirm(
                'Bàn giao quyền quản lý công việc cho tài khoản này? Bạn sẽ mất quyền chủ công việc.',
              )
            )
              responsibility.mutate({ ownerUserId: event.target.value });
          }}
        >
          <option value="">Chọn người nhận bàn giao...</option>
          {employees
            .filter(
              (employee) =>
                employee.userId &&
                employee.userId !== task.ownerUserId &&
                employee.membershipStatus !== 'REVOKED',
            )
            .map((employee) => (
              <option key={employee.id} value={employee.userId!}>
                {employee.name}
              </option>
            ))}
        </select>
      </label>
      {capacity.data && (
        <p className="text-xs text-muted-foreground">
          Thành viên Công việc: {capacity.data.used}
          {capacity.data.limit === null ? '' : '/' + capacity.data.limit}. Người nhận không cần mua
          gói riêng.
        </p>
      )}
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          setInviteMessage('');
          invite.mutate();
        }}
      >
        <Input
          type="email"
          aria-label="Email mời cộng tác"
          placeholder="Email người nhận"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <select
          aria-label="Quyền lời mời"
          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
          value={inviteLevel}
          onChange={(event) => setInviteLevel(event.target.value)}
        >
          <option value="VIEW">Chỉ xem</option>
          <option value="EDIT">Chỉnh sửa</option>
        </select>
        <Button type="submit" size="sm" disabled={invite.isPending || !email.trim()}>
          Mời cộng tác miễn phí
        </Button>
        {inviteMessage && (
          <p role="status" className="text-xs text-muted-foreground">
            {inviteMessage}
          </p>
        )}
      </form>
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
            {employee.userId &&
              employee.userId !== context.data?.id &&
              ['OWNER', 'SUPER_ADMIN'].includes(context.data?.role || '') && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={membership.isPending}
                  onClick={() => {
                    const restore = employee.membershipStatus === 'REVOKED';
                    if (
                      window.confirm(
                        restore
                          ? 'Khôi phục thành viên trong không gian Công việc? Các quyền được cấp riêng cần được cấp lại.'
                          : 'Thu hồi toàn bộ quyền Công việc của thành viên trong công ty này?',
                      )
                    )
                      membership.mutate({ userId: employee.userId!, restore });
                  }}
                >
                  {employee.membershipStatus === 'REVOKED'
                    ? 'Khôi phục thành viên'
                    : 'Thu hồi toàn bộ quyền Công việc'}
                </Button>
              )}
            {employee.userId ? (
              <select
                aria-label={`Quyền của ${employee.name}`}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={current}
                disabled={save.isPending || employee.membershipStatus === 'REVOKED'}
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
