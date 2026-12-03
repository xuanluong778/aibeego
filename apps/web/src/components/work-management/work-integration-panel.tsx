'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { Button } from '@/components/ui/button';
import type { WorkProjectDetail, WorkTask } from '@/types/work-management';
type Rule = {
  id: string;
  name: string;
  trigger: string;
  templateId: string;
  statuses: string[];
  enabled: boolean;
  version: number;
  runs: Array<{ id: string; status: string }>;
};
export function WorkIntegrationSettings({ project }: { project: WorkProjectDetail }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded-lg border p-3" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-medium">CRM / Bán hàng → công việc</summary>
      {open && <IntegrationBody project={project} />}
    </details>
  );
}
function IntegrationBody({ project }: { project: WorkProjectDetail }) {
  const qc = useQueryClient(),
    q = useQuery({
      queryKey: [...workKey(), 'integrations'],
      queryFn: () => apiClient<Rule[]>('/work-management/integrations'),
      retry: false,
    }),
    [name, setName] = useState('Tạo việc theo sự kiện nghiệp vụ'),
    [trigger, setTrigger] = useState('LEAD_CREATED'),
    [templateId, setTemplateId] = useState(''),
    [statuses, setStatuses] = useState(''),
    [auditEventId, setAuditEventId] = useState(''),
    [error, setError] = useState(''),
    [preview, setPreview] = useState('');
  const events = useQuery({
    queryKey: [...workKey(), 'business-events', trigger],
    queryFn: () =>
      apiClient<Array<{ id: string; createdAt: string; status: string }>>(
        `/work-management/integrations/events?trigger=${trigger}`,
      ),
    enabled: q.isSuccess,
    retry: false,
  });
  const input = {
    name,
    trigger,
    templateId,
    statuses: statuses
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
  const save = useMutation({
      mutationFn: (body: object) =>
        apiClient('/work-management/integrations', { method: 'POST', body: JSON.stringify(body) }),
      onSuccess: () => {
        setError('');
        void qc.invalidateQueries({ queryKey: [...workKey(), 'integrations'] });
      },
      onError: (e) => setError(e.message),
    }),
    dry = useMutation({
      mutationFn: () =>
        apiClient<{ matches: boolean; privacy: string }>('/work-management/integrations/dry-run', {
          method: 'POST',
          body: JSON.stringify({ trigger, templateId, statuses: input.statuses, auditEventId }),
        }),
      onSuccess: (r) => {
        setPreview((r.matches ? 'Điều kiện khớp. ' : 'Điều kiện không khớp. ') + r.privacy);
        setError('');
      },
      onError: (e) => setError(e.message),
    });
  if (q.error)
    return (
      <p className="mt-2 text-muted-foreground">
        Chủ không gian có quyền CRM/Bán hàng quản lý kết nối này.
      </p>
    );
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>
        Kết nối mới mặc định tắt, chỉ xử lý sự kiện phát sinh sau khi bật. Tạo việc từ mẫu; dữ liệu
        riêng của khách hàng, thanh toán không tự sao chép sang tài khoản cộng tác.
      </p>
      {q.data
        ?.filter((r) => project.tasks.some((t) => t.id === r.templateId))
        .map((r) => (
          <div key={r.id} className="rounded border p-2">
            <div className="flex justify-between gap-2">
              <span>{r.name}</span>
              <Button
                size="sm"
                variant="outline"
                disabled={save.isPending}
                onClick={() =>
                  save.mutate({
                    id: r.id,
                    expectedVersion: r.version,
                    name: r.name,
                    trigger: r.trigger,
                    templateId: r.templateId,
                    statuses: r.statuses,
                    enabled: !r.enabled,
                  })
                }
              >
                {r.enabled ? 'Tắt' : 'Bật'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {r.runs.map((x) => x.status).join(' · ') || 'Chưa nhận sự kiện'}
            </p>
          </div>
        ))}
      <input
        aria-label="Tên kết nối nghiệp vụ"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <select
        aria-label="Sự kiện nghiệp vụ"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={trigger}
        onChange={(e) => {
          setTrigger(e.target.value);
          setAuditEventId('');
        }}
      >
        <option value="LEAD_CREATED">Có khách hàng tiềm năng mới</option>
        <option value="LEAD_STATUS_CHANGED">Đổi trạng thái khách hàng tiềm năng</option>
        <option value="SALES_PAYMENT_RECORDED">Ghi nhận thanh toán bán hàng</option>
      </select>
      <select
        aria-label="Công việc làm mẫu"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={templateId}
        onChange={(e) => setTemplateId(e.target.value)}
      >
        <option value="">Chọn công việc làm mẫu</option>
        {project.tasks
          .filter((t) => t.capabilities?.manageChecklist)
          .map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
      </select>
      <input
        aria-label="Trạng thái nguồn cần khớp"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={statuses}
        placeholder="Trạng thái cần khớp, cách nhau dấu phẩy; để trống = tất cả"
        onChange={(e) => setStatuses(e.target.value)}
      />
      <select
        aria-label="Sự kiện mẫu để chạy thử"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={auditEventId}
        onChange={(e) => setAuditEventId(e.target.value)}
      >
        <option value="">Chọn sự kiện mẫu để chạy thử</option>
        {events.data?.map((e) => (
          <option key={e.id} value={e.id}>
            {new Date(e.createdAt).toLocaleString('vi-VN')} · {e.status}
          </option>
        ))}
      </select>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={dry.isPending || !auditEventId || !templateId}
          onClick={() => dry.mutate()}
        >
          Chạy thử không tạo việc
        </Button>
        <Button
          size="sm"
          disabled={save.isPending || !templateId}
          onClick={() => save.mutate({ ...input, enabled: false })}
        >
          Lưu kết nối ở trạng thái tắt
        </Button>
      </div>
      <p role="status">{preview}</p>
      <p className="text-destructive" role="alert">
        {error || events.error?.message}
      </p>
    </div>
  );
}
export function WorkTaskBusinessSource({ task }: { task: WorkTask }) {
  const [open, setOpen] = useState(false),
    q = useQuery({
      queryKey: [...workKey(), 'business-source', task.id],
      queryFn: () =>
        apiClient<{ items: Array<{ label: string; href: string }>; restricted: boolean }>(
          `/work-management/integrations/tasks/${task.id}`,
        ),
      enabled: open,
    });
  return (
    <details
      className="sm:ml-9 rounded-xl border bg-muted/20 p-4"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm font-semibold">Tham chiếu nghiệp vụ</summary>
      {open && (
        <div className="mt-2 space-y-2 text-sm">
          {q.data?.items.map((s, i) => (
            <a key={i} className="block text-primary underline" href={s.href}>
              {s.label}
            </a>
          ))}
          {q.data?.restricted && (
            <p>Liên kết nguồn chỉ dành cho chủ không gian có quyền nghiệp vụ tương ứng.</p>
          )}
          {q.data && !q.data.items.length && !q.data.restricted && (
            <p>Công việc này chưa có sự kiện nghiệp vụ liên kết.</p>
          )}
          <p className="text-destructive">{q.error?.message}</p>
        </div>
      )}
    </details>
  );
}
