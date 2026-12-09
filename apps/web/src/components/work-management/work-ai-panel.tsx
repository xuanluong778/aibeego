'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { Button } from '@/components/ui/button';
import { useWorkRoster } from '@/hooks/use-work-management';
import type { WorkTask } from '@/types/work-management';
type Policy = {
  version: number;
  enabled: boolean;
  monthlyCredits: number;
  memberMonthlyCredits: number;
  approvedUserIds: string[];
};
type State = {
  enabled: boolean;
  allowed: boolean;
  configured: boolean;
  usedCredits: number;
  policy?: Policy;
};
const useAiPolicy = () =>
  useQuery({
    queryKey: [...workKey(), 'ai-policy'],
    queryFn: () => apiClient<State>('/work-management/ai/policy'),
  });
export function WorkAiSettings() {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded-lg border p-3" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-medium">Quyền sử dụng AI &amp; ngân sách</summary>
      {open && <AiSettingsBody />}
    </details>
  );
}
function AiSettingsBody() {
  const q = useAiPolicy(),
    qc = useQueryClient(),
    roster = useWorkRoster(),
    [draft, setDraft] = useState<Policy | null>(null),
    [error, setError] = useState('');
  const p = draft || q.data?.policy;
  const save = useMutation({
    mutationFn: () =>
      apiClient('/work-management/ai/policy', {
        method: 'PATCH',
        body: JSON.stringify({
          enabled: p?.enabled,
          monthlyCredits: p?.monthlyCredits,
          memberMonthlyCredits: p?.memberMonthlyCredits,
          approvedUserIds: p?.approvedUserIds,
          expectedVersion: p?.version,
        }),
      }),
    onSuccess: () => {
      setDraft(null);
      setError('');
      void qc.invalidateQueries({ queryKey: [...workKey(), 'ai-policy'] });
    },
    onError: (e) => setError(e.message),
  });
  if (!p)
    return (
      <p className="mt-2 text-muted-foreground">
        Chủ không gian quản lý quyền AI. {q.error?.message}
      </p>
    );
  const update = (patch: Partial<Policy>) => setDraft({ ...p, ...patch });
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>
        AI dùng credit của công ty, không mở quyền truy cập các mô-đun khác. Mỗi yêu cầu hiển thị
        kết quả để người dùng xem lại.
      </p>
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={p.enabled}
          onChange={(e) => update({ enabled: e.target.checked })}
        />
        Cho phép AI công việc
      </label>
      <label className="block">
        Ngân sách công ty / tháng (credit)
        <input
          aria-label="Ngân sách AI công ty"
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          type="number"
          min={0}
          value={p.monthlyCredits}
          onChange={(e) => update({ monthlyCredits: Number(e.target.value) })}
        />
      </label>
      <label className="block">
        Giới hạn mỗi người / tháng (credit)
        <input
          aria-label="Ngân sách AI mỗi người"
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          type="number"
          min={0}
          value={p.memberMonthlyCredits}
          onChange={(e) => update({ memberMonthlyCredits: Number(e.target.value) })}
        />
      </label>
      <p>Thành viên được phép dùng AI:</p>
      {roster.data?.items
        ?.filter((r) => r.userId && r.membershipStatus !== 'REVOKED')
        .map((r) => (
          <label key={r.id} className="flex gap-2">
            <input
              type="checkbox"
              checked={p.approvedUserIds.includes(r.userId!)}
              onChange={(e) =>
                update({
                  approvedUserIds: e.target.checked
                    ? [...p.approvedUserIds, r.userId!]
                    : p.approvedUserIds.filter((x) => x !== r.userId),
                })
              }
            />
            {r.name}
          </label>
        ))}
      <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>
        Lưu quyền &amp; ngân sách AI
      </Button>
      <p className="text-destructive" role="alert">
        {error}
      </p>
    </div>
  );
}
export function WorkTaskAiPanel({ task }: { task: WorkTask }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="sm:ml-9 rounded-xl border bg-muted/20 p-4"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm font-semibold">AI hỗ trợ công việc</summary>
      {open && <TaskAiBody task={task} />}
    </details>
  );
}
function TaskAiBody({ task }: { task: WorkTask }) {
  const q = useAiPolicy(),
    [prompt, setPrompt] = useState(
      'Tóm tắt công việc, gợi ý các bước thực hiện và nêu thông tin còn thiếu.',
    ),
    [error, setError] = useState('');
  const run = useMutation({
    mutationFn: () =>
      apiClient<{
        result: { summary: string; checklist: string[]; risks: string[] };
        credits: number;
      }>('/work-management/ai/assist', {
        method: 'POST',
        body: JSON.stringify({ taskId: task.id, requestId: crypto.randomUUID(), prompt }),
      }),
    onError: (e) => setError(e.message),
    onSuccess: () => setError(''),
  });
  if (!q.data?.allowed)
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Công ty chưa cho phép tài khoản này sử dụng AI công việc.
      </p>
    );
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>
        Kết quả là bản gợi ý; AI không tự thay đổi nội dung hay phân quyền. Credit đã dùng tháng
        này: {q.data.usedCredits}.
      </p>
      <textarea
        aria-label="Yêu cầu AI công việc"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        maxLength={2000}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <Button
        size="sm"
        disabled={run.isPending || !task.capabilities?.edit || !q.data.configured}
        onClick={() => run.mutate()}
      >
        {run.isPending ? 'Đang tạo gợi ý…' : 'Tạo gợi ý AI'}
      </Button>
      {!q.data.configured && <p>Chưa cấu hình nhà cung cấp AI.</p>}
      {run.data && (
        <div className="space-y-2 rounded border p-3">
          <p className="whitespace-pre-wrap">{run.data.result.summary}</p>
          <ul className="list-disc pl-5">
            {run.data.result.checklist.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
          {run.data.result.risks.map((s, i) => (
            <p key={i}>Cần làm rõ: {s}</p>
          ))}
          <p className="text-xs text-muted-foreground">Đã dùng {run.data.credits} credit.</p>
        </div>
      )}
      <p className="text-destructive" role="alert">
        {error}
      </p>
    </div>
  );
}
