'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, apiDownload } from '@/lib/api-client';
import { workKey, workTaskHref } from '@/lib/work-context';
import { useWorkRoster, useWorkContext } from '@/hooks/use-work-management';
import { Button } from '@/components/ui/button';
import type { WorkTask } from '@/types/work-management';
type Overview = {
  settings: { version: number; flags: Record<string, boolean> };
  jobs: Array<{ kind: string; status: string; _count: { _all: number } }>;
  ai: {
    month: string;
    usage: Array<{
      purpose: string;
      status: string;
      _sum: { reservedCredits: number | null; chargedCredits: number | null };
      _count: { _all: number };
    }>;
    staleRequests: Array<{
      id: string;
      purpose: string;
      reservedCredits: number;
      createdAt: string;
    }>;
  };
  capacity: { used: number; limit: number | null; remaining: number | null };
  onboarding: Record<string, number>;
};
const flagLabels: Record<string, string> = {
  ai: 'AI và kế hoạch AI',
  automation: 'Quy tắc tự động',
  recurring: 'Lịch lặp',
  integrations: 'Sự kiện CRM / Bán hàng',
  autoAssignment: 'Tự phân công',
  reports: 'Báo cáo theo lịch',
};
const statusLabels: Record<string, string> = {
  PENDING: 'Chờ xử lý',
  PROCESSING: 'Đang xử lý',
  DONE: 'Hoàn tất',
  FAILED: 'Lỗi',
  CANCELLED: 'Đã hủy',
};
const kindLabels: Record<string, string> = {
  INVITATION_EMAIL: 'Email lời mời',
  AUTOMATION_EVENT: 'Quy tắc',
  WORK_AUTO_ASSIGN: 'Tự phân công',
  WORK_PLAN: 'Kế hoạch AI',
  ASSISTANT_WORK_EXECUTE: 'Tạo việc từ Assistant',
  WORK_BUSINESS_EVENT: 'Sự kiện nghiệp vụ',
  WORK_REPORT: 'Báo cáo',
};
export function WorkOperationsPanel() {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="rounded-xl border bg-card p-4"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        Vận hành công việc &amp; công cụ cho chủ không gian
      </summary>
      {open && <OperationsBody />}
    </details>
  );
}
function OperationsBody() {
  const qc = useQueryClient(),
    q = useQuery({
      queryKey: [...workKey(), 'operations'],
      queryFn: () => apiClient<Overview>('/work-management/operations'),
      retry: false,
    }),
    [flags, setFlags] = useState<Record<string, boolean> | null>(null),
    [reason, setReason] = useState(''),
    [error, setError] = useState('');
  const save = useMutation({
    mutationFn: () =>
      apiClient('/work-management/operations/flags', {
        method: 'PATCH',
        body: JSON.stringify({
          expectedVersion: q.data?.settings.version,
          flags: flags || q.data?.settings.flags,
          reason,
        }),
      }),
    onSuccess: () => {
      setFlags(null);
      setReason('');
      setError('');
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
    onError: (e) => {
      setError(e.message);
      void qc.invalidateQueries({ queryKey: [...workKey(), 'operations'] });
    },
  });
  if (q.error)
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Công cụ vận hành chỉ dành cho chủ không gian.
      </p>
    );
  const p = q.data;
  if (!p) return <p className="mt-3 text-sm">Đang tải vận hành…</p>;
  const current = flags || p.settings.flags,
    charged = p.ai.usage.reduce((s, r) => s + (r._sum.chargedCredits || 0), 0),
    reserved = p.ai.usage
      .filter((r) => r.status === 'RUNNING')
      .reduce((s, r) => s + (r._sum.reservedCredits || 0), 0);
  async function exportCsv() {
    try {
      const file = await apiDownload('/work-management/operations/export'),
        url = URL.createObjectURL(file.blob),
        a = document.createElement('a');
      a.href = url;
      a.download = file.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không xuất được dữ liệu');
    }
  }
  return (
    <div className="mt-4 space-y-4 text-sm">
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded border p-3">
          Thành viên công việc: {p.capacity.used}/{p.capacity.limit ?? 'Theo hợp đồng'}
        </div>
        <div className="rounded border p-3">
          AI tháng {p.ai.month}: {charged} credit đã dùng
        </div>
        <div className="rounded border p-3">AI đang giữ ngân sách: {reserved} credit</div>
      </div>
      <p>
        Thiết lập: {p.onboarding.projects} dự án · {p.onboarding.visibleTasks} việc có thể xem ·{' '}
        {p.onboarding.withPrimary} việc có người phụ trách · {p.onboarding.withCriteria} việc có
        tiêu chí hoàn thành.
      </p>
      <details className="rounded border p-3">
        <summary className="cursor-pointer font-medium">Công tắc xử lý tự động</summary>
        <div className="mt-3 space-y-2">
          {Object.entries(current).map(([k, v]) => (
            <label key={k} className="flex gap-2">
              <input
                type="checkbox"
                checked={v}
                onChange={(e) => setFlags({ ...current, [k]: e.target.checked })}
              />
              {flagLabels[k] || k}
            </label>
          ))}
          <p className="text-xs text-muted-foreground">
            Tắt sẽ dừng các lần xử lý tiếp theo trong phần công việc. Các thao tác quản lý công việc
            thông thường vẫn dùng được.
          </p>
          <textarea
            className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
            aria-label="Lý do đổi công tắc vận hành"
            placeholder="Lý do thay đổi để lưu lịch sử"
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            size="sm"
            disabled={save.isPending || reason.trim().length < 10 || !flags}
            onClick={() => save.mutate()}
          >
            Lưu công tắc vận hành
          </Button>
        </div>
      </details>
      {p.ai.staleRequests.length > 0 && (
        <div className="rounded border p-3">
          <p className="font-medium">
            Yêu cầu AI cần kiểm tra ({p.ai.staleRequests.length} mục gần nhất)
          </p>
          <p className="text-muted-foreground">
            Không tự chạy lại hoặc hoàn credit khi chưa biết nhà cung cấp đã xử lý hay chưa. Kiểm
            tra ledger bằng mã yêu cầu.
          </p>
          {p.ai.staleRequests.map((r) => (
            <p key={r.id}>
              {r.purpose} · {r.reservedCredits} credit · {r.id}
            </p>
          ))}
        </div>
      )}
      <JobOperations />
      <TaskPages />
      <RecoveryOperations />
      <Button size="sm" variant="outline" onClick={() => void exportCsv()}>
        Xuất CSV toàn bộ công việc được phép xem
      </Button>
      <p className="text-destructive" role="alert">
        {error}
      </p>
    </div>
  );
}
type Job = {
  id: string;
  kind: string;
  status: string;
  attempts: number;
  lastErrorCode: string | null;
  createdAt: string;
};
function JobOperations() {
  const qc = useQueryClient(),
    [status, setStatus] = useState('FAILED'),
    [afterId, setAfterId] = useState(''),
    [stack, setStack] = useState<string[]>([]),
    [reason, setReason] = useState(''),
    [error, setError] = useState(''),
    q = useQuery({
      queryKey: [...workKey(), 'operation-jobs', status, afterId],
      queryFn: () =>
        apiClient<{ items: Job[]; nextCursor: string | null }>(
          '/work-management/operations/jobs?' +
            new URLSearchParams({ status, ...(afterId ? { afterId } : {}) }),
        ),
    }),
    retry = useMutation({
      mutationFn: (id: string) =>
        apiClient(`/work-management/operations/jobs/${id}/retry`, {
          method: 'POST',
          body: JSON.stringify({ reason }),
        }),
      onSuccess: () => {
        setReason('');
        setError('');
        void qc.invalidateQueries({ queryKey: ['work-management'] });
      },
      onError: (e) => setError(e.message),
    });
  return (
    <details className="rounded border p-3">
      <summary className="cursor-pointer font-medium">Hàng đợi và tác vụ cần xử lý</summary>
      <div className="mt-3 space-y-2">
        <select
          aria-label="Trạng thái hàng đợi"
          className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setAfterId('');
            setStack([]);
          }}
        >
          {Object.entries(statusLabels).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <input
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          aria-label="Lý do thử lại tác vụ"
          placeholder="Lý do thử lại sau khi đã kiểm tra lỗi"
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        {q.data?.items.map((j) => (
          <div key={j.id} className="rounded border p-2">
            <p>
              {kindLabels[j.kind] || j.kind} · {statusLabels[j.status]} · {j.attempts} lần xử lý
            </p>
            <p className="text-xs text-muted-foreground">
              {j.lastErrorCode || 'Không có mã lỗi'} ·{' '}
              {new Date(j.createdAt).toLocaleString('vi-VN')}
            </p>
            {['FAILED', 'CANCELLED'].includes(j.status) && (
              <Button
                size="sm"
                variant="outline"
                disabled={retry.isPending || reason.trim().length < 10}
                onClick={() => retry.mutate(j.id)}
              >
                Thử lại có ghi lịch sử
              </Button>
            )}
          </div>
        ))}
        {q.data && !q.data.items.length && <p>Không có tác vụ trong trạng thái này.</p>}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!stack.length || q.isFetching}
            onClick={() => {
              setAfterId(stack.at(-1) || '');
              setStack(stack.slice(0, -1));
            }}
          >
            Trang trước
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!q.data?.nextCursor || q.isFetching}
            onClick={() => {
              setStack([...stack, afterId]);
              setAfterId(q.data?.nextCursor || '');
            }}
          >
            Trang sau
          </Button>
        </div>
        <p className="text-destructive" role="alert">
          {error || q.error?.message}
        </p>
      </div>
    </details>
  );
}
function TaskPages() {
  const [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [page, setPage] = useState<{ afterId: string; snapshotAt: string }>({
      afterId: '',
      snapshotAt: '',
    }),
    [stack, setStack] = useState<(typeof page)[]>([]),
    q = useQuery({
      queryKey: [...workKey(), 'task-pages', query, page],
      queryFn: () =>
        apiClient<{
          items: WorkTask[];
          total: number;
          nextCursor: string | null;
          snapshotAt: string;
        }>(
          '/work-management/task-pages?' +
            new URLSearchParams({
              limit: '50',
              ...(query ? { q: query } : {}),
              ...(page.afterId ? { afterId: page.afterId, snapshotAt: page.snapshotAt } : {}),
            }),
        ),
    });
  return (
    <details className="rounded border p-3">
      <summary className="cursor-pointer font-medium">Danh sách công việc có phân trang</summary>
      <div className="mt-3 space-y-2">
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
            aria-label="Tìm công việc trong danh sách phân trang"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button
            size="sm"
            onClick={() => {
              setQuery(search);
              setPage({ afterId: '', snapshotAt: '' });
              setStack([]);
            }}
          >
            Tìm kiếm
          </Button>
        </div>
        <p>{q.data?.total ?? 0} công việc có quyền xem</p>
        {q.data?.items.map((t) => (
          <a key={t.id} className="block rounded border p-2 hover:bg-muted" href={workTaskHref(t)}>
            {t.title} · {t.columnName || t.columnKey}
          </a>
        ))}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!stack.length || q.isFetching}
            onClick={() => {
              setPage(stack.at(-1)!);
              setStack(stack.slice(0, -1));
            }}
          >
            Trang trước
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!q.data?.nextCursor || q.isFetching}
            onClick={() => {
              setStack([...stack, page]);
              setPage({ afterId: q.data!.nextCursor!, snapshotAt: q.data!.snapshotAt });
            }}
          >
            Trang sau
          </Button>
        </div>
        <p className="text-destructive">{q.error?.message}</p>
      </div>
    </details>
  );
}
type Orphan = { id: string; kind: string; label: string; version?: number; updatedAt?: string };
function RecoveryOperations() {
  const qc = useQueryClient(),
    roster = useWorkRoster(),
    context = useWorkContext(),
    [afterId, setAfterId] = useState(''),
    [chosen, setChosen] = useState<Orphan | null>(null),
    [newOwner, setNewOwner] = useState(''),
    [reason, setReason] = useState(''),
    [error, setError] = useState(''),
    q = useQuery({
      queryKey: [...workKey(), 'work-orphans', afterId],
      queryFn: () =>
        apiClient<{ items: Orphan[]; projects: Orphan[]; nextCursor: string | null }>(
          '/work-management/operations/orphans' +
            (afterId ? '?afterId=' + encodeURIComponent(afterId) : ''),
        ),
    }),
    save = useMutation({
      mutationFn: () =>
        apiClient(
          `/work-management/operations/${chosen?.kind === 'TASK' ? 'tasks' : 'projects'}/${chosen?.id}/recover-owner`,
          {
            method: 'POST',
            body: JSON.stringify({
              newOwnerUserId: newOwner,
              expectedVersion: chosen?.version,
              expectedUpdatedAt: chosen?.updatedAt,
              reason,
            }),
          },
        ),
      onSuccess: () => {
        setChosen(null);
        setReason('');
        setError('');
        void qc.invalidateQueries({ queryKey: ['work-management'] });
      },
      onError: (e) => setError(e.message),
    });
  const options = [...(q.data?.items || []), ...(q.data?.projects || [])],
    people = [
      ...(roster.data?.items.flatMap((r) => (r.userId ? [{ id: r.userId, name: r.name }] : [])) ||
        []),
      ...(context.data ? [{ id: context.data.id, name: context.data.name }] : []),
    ],
    unique = [...new Map(people.map((p) => [p.id, p])).values()];
  return (
    <details className="rounded border p-3">
      <summary className="cursor-pointer font-medium">
        Phục hồi khi chủ cũ không còn hoạt động
      </summary>
      <div className="mt-3 space-y-2">
        <p>
          Chủ đang hoạt động phải tự bàn giao. Công cụ này chỉ dùng cho nội dung mất chủ do tài
          khoản hoặc quyền cộng tác không còn hoạt động; mọi lần phục hồi có lý do và lịch sử.
        </p>
        <select
          aria-label="Nội dung cần phục hồi chủ"
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={chosen?.id || ''}
          onChange={(e) => setChosen(options.find((r) => r.id === e.target.value) || null)}
        >
          <option value="">Chọn nội dung cần phục hồi</option>
          {options.map((r) => (
            <option key={r.id} value={r.id}>
              {r.kind === 'TASK' ? 'Công việc' : 'Dự án'} · {r.label}
            </option>
          ))}
        </select>
        {q.data?.nextCursor && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setChosen(null);
              setAfterId(q.data?.nextCursor || '');
            }}
          >
            Tải danh sách tiếp theo
          </Button>
        )}
        <select
          aria-label="Chủ mới cho nội dung được phục hồi"
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={newOwner}
          onChange={(e) => setNewOwner(e.target.value)}
        >
          <option value="">Chọn chủ mới đang có quyền trong không gian</option>
          {unique.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <textarea
          aria-label="Lý do phục hồi quyền sở hữu"
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button
          size="sm"
          disabled={save.isPending || !chosen || !newOwner || reason.trim().length < 10}
          onClick={() => save.mutate()}
        >
          Phục hồi quyền sở hữu
        </Button>
        <p className="text-destructive" role="alert">
          {error || q.error?.message}
        </p>
      </div>
    </details>
  );
}
