'use client';
import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { useWorkRoster } from '@/hooks/use-work-management';
import { Button } from '@/components/ui/button';
type Step = {
  id: string;
  title: string;
  description: string;
  deadline: string | null;
  priority: string;
  assigneeId: string | null;
  reviewerUserId: string | null;
  completionCriteria: string;
  requireAcceptance: boolean;
  requireChecklistCompletion: boolean;
  checklist: string[];
  dependsOn: string[];
};
type Plan = {
  id: string;
  version: number;
  status: string;
  draft: Step[];
  errorCode?: string | null;
  result?: { complete: boolean; tasks: Array<{ stepId: string; taskId: string }> } | null;
};
export function WorkPlanPanel({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded-lg border p-3" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-medium">AI lập kế hoạch dự án</summary>
      {open && <PlanBody projectId={projectId} />}
    </details>
  );
}
function PlanBody({ projectId }: { projectId: string }) {
  const qc = useQueryClient(),
    roster = useWorkRoster(),
    [goal, setGoal] = useState(''),
    [planId, setPlanId] = useState<string | null>(null),
    [steps, setSteps] = useState<Step[] | null>(null),
    [approved, setApproved] = useState(false),
    [error, setError] = useState('');
  const plan = useQuery({
    queryKey: [...workKey(), 'plan', planId],
    queryFn: () => apiClient<Plan>(`/work-management/plans/${planId}`),
    enabled: !!planId,
    refetchInterval: (q) =>
      ['APPROVED', 'APPLYING'].includes(q.state.data?.status || '') ? 3000 : false,
  });
  const history = useQuery({
    queryKey: [...workKey(), 'plans', projectId],
    queryFn: () =>
      apiClient<Array<{ id: string; status: string; createdAt: string }>>(
        `/work-management/plans?projectId=${projectId}`,
      ),
  });
  useEffect(() => {
    if (plan.data?.status === 'APPLIED')
      void qc.invalidateQueries({ queryKey: ['work-management'] });
  }, [plan.data?.status, planId, qc]);
  const mutate = useMutation({
    mutationFn: ({ url, method, body }: { url: string; method: string; body: object }) =>
      apiClient<Plan>(url, { method, body: JSON.stringify(body) }),
    onSuccess: (r) => {
      if (r.id) {
        setPlanId(r.id);
        qc.setQueryData([...workKey(), 'plan', r.id], r);
      }
      setSteps(null);
      setApproved(false);
      setError('');
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
    onError: (e) => {
      setError(e.message);
      void qc.invalidateQueries({ queryKey: [...workKey(), 'plan', planId] });
    },
  });
  const p = plan.data,
    current = steps || p?.draft || [],
    editable = p?.status === 'DRAFT';
  const update = (id: string, patch: Partial<Step>) =>
    setSteps(current.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>
        AI chỉ lập bản nháp. Hãy xem, sửa nội dung và quyền giao việc trước khi xác nhận. Quá trình
        tạo có lịch sử và có thể phục hồi khi gián đoạn.
      </p>
      <textarea
        aria-label="Mục tiêu kế hoạch"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        maxLength={2000}
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
      />
      {!!history.data?.length && (
        <select
          aria-label="Mở kế hoạch đã lưu"
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={planId || ''}
          onChange={(e) => {
            setPlanId(e.target.value || null);
            setSteps(null);
            setApproved(false);
          }}
        >
          <option value="">Chọn bản nháp / kế hoạch đã lưu</option>
          {history.data.map((p) => (
            <option key={p.id} value={p.id}>
              {new Date(p.createdAt).toLocaleString('vi-VN')} · {p.status}
            </option>
          ))}
        </select>
      )}
      <Button
        size="sm"
        disabled={mutate.isPending || !goal.trim()}
        onClick={() =>
          mutate.mutate({
            url: '/work-management/plans',
            method: 'POST',
            body: { projectId, requestId: crypto.randomUUID(), goal },
          })
        }
      >
        Tạo bản nháp AI
      </Button>
      {p && (
        <>
          <p>
            Trạng thái: {p.status} · Phiên bản {p.version}
          </p>
          {['DRAFT', 'APPROVED'].includes(p.status) && (
            <Button
              size="sm"
              variant="outline"
              disabled={mutate.isPending}
              onClick={() =>
                mutate.mutate({
                  url: `/work-management/plans/${p.id}/cancel`,
                  method: 'POST',
                  body: { expectedVersion: p.version },
                })
              }
            >
              Hủy kế hoạch chưa thực hiện
            </Button>
          )}
          {current.map((s, i) => (
            <fieldset
              key={s.id}
              disabled={!editable || mutate.isPending}
              className="space-y-2 rounded border p-3"
            >
              <legend>Công việc {i + 1}</legend>
              <input
                aria-label={`Tên việc ${i + 1}`}
                className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                value={s.title}
                maxLength={300}
                onChange={(e) => update(s.id, { title: e.target.value })}
              />
              <textarea
                aria-label={`Mô tả việc ${i + 1}`}
                className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                maxLength={3000}
                value={s.description}
                onChange={(e) => update(s.id, { description: e.target.value })}
              />
              <input
                aria-label={`Hạn việc ${i + 1}`}
                className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                type="date"
                value={s.deadline || ''}
                onChange={(e) => update(s.id, { deadline: e.target.value || null })}
              />
              <select
                aria-label={`Người phụ trách việc ${i + 1}`}
                className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                value={s.assigneeId || ''}
                onChange={(e) =>
                  update(s.id, {
                    assigneeId: e.target.value || null,
                    requireAcceptance: !!e.target.value && s.requireAcceptance,
                  })
                }
              >
                <option value="">Chưa giao người phụ trách</option>
                {roster.data?.items
                  .filter((r) => r.userId && r.membershipStatus !== 'REVOKED')
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
              </select>
              <textarea
                aria-label={`Tiêu chí hoàn thành ${i + 1}`}
                className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                maxLength={2000}
                value={s.completionCriteria}
                onChange={(e) => update(s.id, { completionCriteria: e.target.value })}
              />
              <textarea
                aria-label={`Các bước việc ${i + 1}`}
                className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                value={s.checklist.join('\n')}
                onChange={(e) =>
                  update(s.id, { checklist: e.target.value.split('\n').filter(Boolean) })
                }
              />
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={s.requireAcceptance}
                  disabled={!s.assigneeId}
                  onChange={(e) => update(s.id, { requireAcceptance: e.target.checked })}
                />
                Yêu cầu nhận việc
              </label>
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={s.requireChecklistCompletion}
                  onChange={(e) => update(s.id, { requireChecklistCompletion: e.target.checked })}
                />
                Hoàn thành checklist trước khi duyệt
              </label>
              {i > 0 && (
                <label className="flex gap-2">
                  <input
                    type="checkbox"
                    checked={s.dependsOn.includes(current[i - 1]!.id)}
                    onChange={(e) =>
                      update(s.id, { dependsOn: e.target.checked ? [current[i - 1]!.id] : [] })
                    }
                  />
                  Chờ hoàn thành việc trước
                </label>
              )}
            </fieldset>
          ))}
          {editable && (
            <>
              <Button
                size="sm"
                disabled={mutate.isPending || !steps}
                onClick={() =>
                  mutate.mutate({
                    url: `/work-management/plans/${p.id}`,
                    method: 'PATCH',
                    body: { expectedVersion: p.version, tasks: current },
                  })
                }
              >
                Lưu bản nháp đã sửa
              </Button>
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={approved}
                  disabled={!!steps}
                  onChange={(e) => setApproved(e.target.checked)}
                />
                Tôi đã kiểm tra nội dung và đồng ý tạo {current.length} công việc
              </label>
            </>
          )}
          {(editable || p.status === 'FAILED') && (
            <Button
              size="sm"
              disabled={mutate.isPending || !!steps || (!approved && p.status !== 'FAILED')}
              onClick={() =>
                mutate.mutate({
                  url: `/work-management/plans/${p.id}/confirm`,
                  method: 'POST',
                  body: { expectedVersion: p.version },
                })
              }
            >
              {p.status === 'FAILED' ? 'Tiếp tục kế hoạch đã duyệt' : 'Xác nhận tạo công việc'}
            </Button>
          )}
          {p.result && (
            <p>
              Đã tạo {p.result.tasks.length}/{current.length} việc.{' '}
              {p.result.complete
                ? 'Đã hoàn tất.'
                : 'Kế hoạch chưa hoàn tất; các việc đã tạo được giữ lại để tiếp tục.'}
            </p>
          )}
          {p.errorCode && (
            <p className="text-destructive">
              Cần kiểm tra quyền, người phụ trách và nội dung trước khi tiếp tục.
            </p>
          )}
        </>
      )}
      <p className="text-destructive" role="alert">
        {error}
      </p>
    </div>
  );
}
