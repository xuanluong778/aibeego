'use client';
import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { Button } from '@/components/ui/button';
import type { WorkTask } from '@/types/work-management';
type Config = {
  enabled: boolean;
  rule: string;
  interval: number;
  anchor: string;
  until?: string;
  timezone: string;
  businessDays: boolean;
  weekdays: number[];
};
export function WorkTaskTemplatePanel({ task }: { task: WorkTask }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="sm:ml-9 rounded-xl border bg-muted/20 p-4"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm font-semibold">
        Mẫu công việc &amp; lịch lặp
      </summary>
      {open && <TemplateBody task={task} />}
    </details>
  );
}
function TemplateBody({ task }: { task: WorkTask }) {
  const qc = useQueryClient(),
    [config, setConfig] = useState<Config | null>(null),
    [error, setError] = useState('');
  const q = useQuery({
    queryKey: [...workKey(), 'template', task.id, task.version],
    queryFn: () =>
      apiClient<{ config: Config; dates: string[]; durationDays: number }>(
        `/work-management/tasks/${task.id}/template`,
      ),
  });
  const save = useMutation({
    mutationFn: () =>
      apiClient(`/work-management/tasks/${task.id}/template`, {
        method: 'PATCH',
        body: JSON.stringify({ expectedVersion: task.version, config: config || q.data?.config }),
      }),
    onSuccess: () => {
      setConfig(null);
      setError('');
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
    onError: (e) => {
      setError(e.message);
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
  });
  const c = config || q.data?.config;
  if (!c) return <p className="text-sm">{q.error?.message || 'Đang tải lịch…'}</p>;
  const update = (patch: Partial<Config>) => setConfig({ ...c, ...patch }),
    canManage = !!task.capabilities?.manageChecklist;
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>
        Ngày dự kiến: {q.data?.dates.join(', ') || 'Chưa bật lịch lặp'}. Khoảng hạn từ mẫu:{' '}
        {q.data?.durationDays || 0} ngày.
      </p>
      {canManage && (
        <>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={c.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
            />
            Bật tự tạo từ mẫu
          </label>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Chu kỳ lặp"
              className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              value={c.rule}
              onChange={(e) => update({ rule: e.target.value })}
            >
              <option value="DAILY">Ngày</option>
              <option value="WEEKLY">Tuần</option>
              <option value="MONTHLY">Tháng</option>
            </select>
            <input
              aria-label="Khoảng chu kỳ"
              className="w-20 rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              type="number"
              min={1}
              max={365}
              value={c.interval}
              onChange={(e) => update({ interval: Number(e.target.value) })}
            />
            <input
              aria-label="Ngày gốc"
              className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              type="date"
              value={c.anchor}
              onChange={(e) => update({ anchor: e.target.value })}
            />
            <input
              aria-label="Kết thúc lặp"
              className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              type="date"
              value={c.until || ''}
              onChange={(e) => update({ until: e.target.value || undefined })}
            />
          </div>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={c.businessDays}
              onChange={(e) => update({ businessDays: e.target.checked })}
            />
            Chuyển ngày cuối tuần sang thứ hai
          </label>
          <label className="block">
            Múi giờ{' '}
            <input
              className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              value={c.timezone}
              onChange={(e) => update({ timezone: e.target.value })}
            />
          </label>
          {c.rule === 'WEEKLY' && (
            <div className="flex flex-wrap gap-3">
              {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((s, n) => (
                <label key={n}>
                  <input
                    type="checkbox"
                    checked={c.weekdays.includes(n)}
                    onChange={(e) =>
                      update({
                        weekdays: e.target.checked
                          ? [...c.weekdays, n]
                          : c.weekdays.filter((x) => x !== n),
                      })
                    }
                  />
                  {s}
                </label>
              ))}
            </div>
          )}
          <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>
            Lưu lịch &amp; xem trước
          </Button>
        </>
      )}
      <p className="text-destructive" role="status">
        {error}
      </p>
    </div>
  );
}
