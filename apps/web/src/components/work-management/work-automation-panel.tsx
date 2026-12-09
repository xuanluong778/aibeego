'use client';
import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { Button } from '@/components/ui/button';
type Rule = {
  id: string;
  name: string;
  trigger: string;
  enabled: boolean;
  version: number;
  definition: Record<string, unknown>;
  runs: Array<{ id: string; status: string; createdAt: string }>;
};
export function WorkAutomationPanel({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-lg border p-3">
      <summary className="cursor-pointer font-medium">Quy tắc tự động</summary>
      {open && <Rules projectId={projectId} />}
    </details>
  );
}
function Rules({ projectId }: { projectId: string }) {
  const qc = useQueryClient(),
    q = useQuery({
      queryKey: [...workKey(), 'automation'],
      queryFn: () => apiClient<Rule[]>('/work-management/automation'),
      retry: false,
    }),
    [name, setName] = useState('Nhắc chủ việc khi bị vướng'),
    [trigger, setTrigger] = useState('BLOCK'),
    [action, setAction] = useState('NOTIFY_OWNER'),
    [message, setMessage] = useState('Công việc cần hỗ trợ'),
    [taskId, setTaskId] = useState(''),
    [error, setError] = useState(''),
    [preview, setPreview] = useState('');
  const definition = {
    projectId,
    cooldownMinutes: 60,
    actions: [
      action === 'NOTIFY_OWNER' ? { type: action, message } : { type: action, priority: 'HIGH' },
    ],
  };
  const save = useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      apiClient('/work-management/automation', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: () => {
      setError('');
      void qc.invalidateQueries({ queryKey: [...workKey(), 'automation'] });
    },
    onError: (e) => setError(e.message),
  });
  const dry = useMutation({
    mutationFn: () =>
      apiClient<{ matches: boolean }>('/work-management/automation/dry-run', {
        method: 'POST',
        body: JSON.stringify({ taskId, definition }),
      }),
    onSuccess: (r) =>
      setPreview(
        r.matches
          ? 'Điều kiện khớp; chưa thay đổi công việc.'
          : 'Điều kiện không khớp; chưa thay đổi công việc.',
      ),
    onError: (e) => setError(e.message),
  });
  if (q.error)
    return (
      <p className="mt-2 text-muted-foreground">Chủ không gian quản lý các quy tắc tự động.</p>
    );
  return (
    <div className="mt-3 space-y-3">
      <p className="text-muted-foreground">
        Quy tắc mới mặc định tắt. Chỉ xử lý việc người tạo quy tắc có quyền quản lý.
      </p>
      {q.data
        ?.filter((r) => r.definition.projectId === projectId)
        .map((r) => (
          <div key={r.id} className="rounded border p-2">
            <div className="flex items-center justify-between gap-2">
              <span>
                {r.name} · v{r.version}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={save.isPending}
                onClick={() =>
                  save.mutate({
                    id: r.id,
                    name: r.name,
                    trigger: r.trigger,
                    definition: r.definition,
                    expectedVersion: r.version,
                    enabled: !r.enabled,
                  })
                }
              >
                {r.enabled ? 'Tắt' : 'Bật'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {r.runs
                .slice(0, 3)
                .map((x) => x.status)
                .join(' · ') || 'Chưa chạy'}
            </p>
          </div>
        ))}
      <input
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        aria-label="Tên quy tắc"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <select
        className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        aria-label="Sự kiện"
        value={trigger}
        onChange={(e) => setTrigger(e.target.value)}
      >
        {[
          ['BLOCK', 'Báo vướng'],
          ['SUBMIT_REVIEW', 'Gửi duyệt'],
          ['OVERDUE', 'Quá hạn'],
          ['TASK_CREATED', 'Tạo việc'],
          ['TASK_MOVED', 'Chuyển cột'],
        ].map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <select
        className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        aria-label="Hành động tự động"
        value={action}
        onChange={(e) => setAction(e.target.value)}
      >
        <option value="NOTIFY_OWNER">Thông báo chủ việc</option>
        <option value="SET_PRIORITY">Đặt ưu tiên cao</option>
      </select>
      {action === 'NOTIFY_OWNER' && (
        <input
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          aria-label="Nội dung thông báo"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      )}
      <Button
        size="sm"
        disabled={save.isPending || !name.trim()}
        onClick={() => save.mutate({ name, trigger, enabled: false, definition })}
      >
        Lưu quy tắc ở trạng thái tắt
      </Button>
      <input
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        aria-label="Mã việc chạy thử"
        placeholder="Mã công việc để chạy thử"
        value={taskId}
        onChange={(e) => setTaskId(e.target.value)}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={dry.isPending || !taskId}
        onClick={() => dry.mutate()}
      >
        Chạy thử
      </Button>
      <p role="status">{preview}</p>
      <p role="alert" className="text-destructive">
        {error}
      </p>
    </div>
  );
}
