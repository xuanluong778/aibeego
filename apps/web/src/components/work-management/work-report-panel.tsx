'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { useWorkRoster, useWorkContext } from '@/hooks/use-work-management';
import { Button } from '@/components/ui/button';
type Facts = {
  snapshotAt: string;
  definition: string;
  from: string;
  to: string;
  counts: Record<string, number>;
  examples: Array<{ id: string; title: string; href: string; status: string }>;
  examplesLimited: boolean;
};
type Report = {
  id: string;
  status: string;
  period: string;
  snapshotAt: string;
  credits: number;
  facts: Facts;
  narrative?: {
    summary: string;
    actions: Array<{ text: string; taskIds: string[] }>;
    risks: string[];
  } | null;
};
const labels: Record<string, string> = {
  total: 'Tổng việc',
  open: 'Đang mở',
  done: 'Đã hoàn thành',
  completedInPeriod: 'Hoàn thành trong kỳ',
  overdue: 'Quá hạn',
  blocked: 'Đang vướng',
  waitingAcceptance: 'Chờ nhận / từ chối',
  pendingReview: 'Chờ duyệt',
  unassigned: 'Chưa phân công',
};
export function WorkReportPanel() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('reportId')) setOpen(true);
  }, []);
  return (
    <details
      open={open}
      className="rounded-xl border bg-card p-4"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        Báo cáo AI ngày / tuần &amp; liên kết kiểm chứng
      </summary>
      {open && <ReportBody />}
    </details>
  );
}
function ReportBody() {
  const qc = useQueryClient(),
    [period, setPeriod] = useState('DAY'),
    [timezone, setTimezone] = useState('Asia/Ho_Chi_Minh'),
    [reportId, setReportId] = useState<string | null>(null),
    [error, setError] = useState('');
  useEffect(() => setReportId(new URLSearchParams(window.location.search).get('reportId')), []);
  const facts = useQuery({
      queryKey: [...workKey(), 'report-facts', period, timezone],
      queryFn: () =>
        apiClient<Facts>(
          `/work-management/reports/facts?period=${period}&timezone=${encodeURIComponent(timezone)}`,
        ),
      retry: false,
    }),
    history = useQuery({
      queryKey: [...workKey(), 'reports'],
      queryFn: () =>
        apiClient<Array<{ id: string; status: string; period: string; snapshotAt: string }>>(
          '/work-management/reports',
        ),
    }),
    current = useQuery({
      queryKey: [...workKey(), 'report', reportId],
      queryFn: () => apiClient<Report>(`/work-management/reports/${reportId}`),
      enabled: !!reportId,
      refetchInterval: 30000,
      retry: false,
    }),
    policy = useQuery({
      queryKey: [...workKey(), 'ai-policy'],
      queryFn: () =>
        apiClient<{ allowed: boolean; configured: boolean }>('/work-management/ai/policy'),
    });
  const generate = useMutation({
      mutationFn: () =>
        apiClient<Report>('/work-management/reports', {
          method: 'POST',
          body: JSON.stringify({ period, timezone, requestId: crypto.randomUUID() }),
        }),
      onSuccess: (r) => {
        setReportId(r.id);
        setError('');
        qc.setQueryData([...workKey(), 'report', r.id], r);
        void qc.invalidateQueries({ queryKey: [...workKey(), 'reports'] });
      },
      onError: (e) => setError(e.message),
    }),
    p = current.isError ? undefined : current.data,
    display = reportId ? p?.facts : facts.data;
  return (
    <div className="mt-4 space-y-3 text-sm">
      <p>
        Số liệu được đếm từ toàn bộ việc có quyền xem. Nhận xét AI là gợi ý; dữ liệu và liên kết bên
        dưới dùng để kiểm chứng.
      </p>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Kỳ báo cáo AI"
          className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            setReportId(null);
          }}
        >
          <option value="DAY">Ngày</option>
          <option value="WEEK">7 ngày gần nhất</option>
        </select>
        <input
          aria-label="Múi giờ báo cáo"
          className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
        />
        <Button
          size="sm"
          disabled={generate.isPending || !policy.data?.allowed || !policy.data.configured}
          onClick={() => generate.mutate()}
        >
          {generate.isPending ? 'Đang tổng hợp…' : 'Tạo nhận xét AI'}
        </Button>
      </div>
      {!policy.data?.allowed && (
        <p className="text-muted-foreground">
          AI cần được công ty cho phép và cấp ngân sách; số liệu cơ bản vẫn xem được.
        </p>
      )}
      <select
        aria-label="Báo cáo đã lưu"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={reportId || ''}
        onChange={(e) => setReportId(e.target.value || null)}
      >
        <option value="">Số liệu hiện tại</option>
        {history.data?.map((r) => (
          <option key={r.id} value={r.id}>
            {new Date(r.snapshotAt).toLocaleString('vi-VN')} · {r.period} · {r.status}
          </option>
        ))}
      </select>
      {display && (
        <>
          <p className="text-xs text-muted-foreground">
            {display.definition} · Chụp lúc {new Date(display.snapshotAt).toLocaleString('vi-VN')}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Object.entries(display.counts).map(([key, value]) => (
              <div key={key} className="rounded border p-3">
                <p className="text-xs text-muted-foreground">{labels[key] || key}</p>
                <p className="text-lg font-semibold">{value}</p>
              </div>
            ))}
          </div>
        </>
      )}
      {p?.narrative && (
        <div className="space-y-2 rounded border p-3">
          <p className="font-medium">Nhận xét AI · {p.credits} credit</p>
          <p className="whitespace-pre-wrap">{p.narrative.summary}</p>
          {p.narrative.actions.map((a, i) => (
            <div key={i}>
              <p>Gợi ý: {a.text}</p>
              {a.taskIds.map((id) => {
                const evidence = p.facts.examples.find((e) => e.id === id);
                return evidence ? (
                  <a key={id} className="mr-3 text-primary underline" href={evidence.href}>
                    {evidence.title}
                  </a>
                ) : null;
              })}
            </div>
          ))}
          {p.narrative.risks.map((s, i) => (
            <p key={i}>Cần xác minh: {s}</p>
          ))}
        </div>
      )}
      {display?.examples.length ? (
        <div className="space-y-1">
          <p className="font-medium">
            Việc để kiểm chứng {display.examplesLimited ? '(mẫu giới hạn)' : ''}
          </p>
          {display.examples.map((s) => (
            <a key={s.id} className="block text-primary underline" href={s.href}>
              {s.title} · {s.status}
            </a>
          ))}
        </div>
      ) : null}
      <p className="text-destructive" role="alert">
        {error || current.error?.message || facts.error?.message}
      </p>
      <ScheduleSettings />
    </div>
  );
}
type Schedule = {
  id?: string;
  version: number;
  enabled: boolean;
  period: string;
  timezone: string;
  sendHour: number;
  weekDay: number;
  weekdays: number[];
  quietStart: number;
  quietEnd: number;
  recipientUserIds: string[];
};
function ScheduleSettings() {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded border p-3" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-medium">Lịch báo cáo và giờ yên lặng</summary>
      {open && <ScheduleBody />}
    </details>
  );
}
function ScheduleBody() {
  const context = useWorkContext(),
    selfId = context.data?.id;
  const qc = useQueryClient(),
    roster = useWorkRoster(),
    q = useQuery({
      queryKey: [...workKey(), 'report-schedules'],
      queryFn: () => apiClient<Schedule[]>('/work-management/reports/schedules'),
      retry: false,
    }),
    [draft, setDraft] = useState<Schedule | null>(null),
    [error, setError] = useState(''),
    p = draft || {
      version: 0,
      enabled: false,
      period: 'DAY',
      timezone: 'Asia/Ho_Chi_Minh',
      sendHour: 17,
      weekDay: 5,
      weekdays: [1, 2, 3, 4, 5],
      quietStart: 21,
      quietEnd: 8,
      recipientUserIds: [],
    };
  const update = (patch: Partial<Schedule>) => setDraft({ ...p, ...patch }),
    save = useMutation({
      mutationFn: () =>
        apiClient('/work-management/reports/schedules', {
          method: 'POST',
          body: JSON.stringify({
            id: p.id,
            expectedVersion: p.id ? p.version : undefined,
            enabled: p.enabled,
            period: p.period,
            timezone: p.timezone,
            sendHour: p.sendHour,
            weekDay: p.weekDay,
            weekdays: p.weekdays,
            quietStart: p.quietStart,
            quietEnd: p.quietEnd,
            recipientUserIds: p.recipientUserIds,
          }),
        }),
      onSuccess: () => {
        setDraft(null);
        setError('');
        void qc.invalidateQueries({ queryKey: [...workKey(), 'report-schedules'] });
      },
      onError: (e) => setError(e.message),
    });
  if (q.error)
    return <p className="mt-2 text-muted-foreground">Chủ không gian cấu hình lịch tự động.</p>;
  return (
    <div className="mt-3 space-y-3">
      <p>
        Mỗi người nhận bản riêng theo quyền của họ; gửi thông báo trong phần mềm. Người nhận cần
        được duyệt ngân sách AI. Lịch mới mặc định tắt.
      </p>
      <select
        aria-label="Chọn lịch báo cáo"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={p.id || ''}
        onChange={(e) => setDraft(q.data?.find((s) => s.id === e.target.value) || null)}
      >
        <option value="">Tạo lịch mới</option>
        {q.data?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.period} · {s.sendHour}h · {s.enabled ? 'Đang bật' : 'Đang tắt'}
          </option>
        ))}
      </select>
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={p.enabled}
          onChange={(e) => update({ enabled: e.target.checked })}
        />
        Bật lịch báo cáo
      </label>
      <select
        aria-label="Chu kỳ lịch báo cáo"
        className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={p.period}
        onChange={(e) => update({ period: e.target.value })}
      >
        <option value="DAY">Hằng ngày</option>
        <option value="WEEK">Hằng tuần</option>
      </select>
      <label className="block">
        Giờ gửi
        <input
          className="ml-2 w-20 rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          type="number"
          min={0}
          max={23}
          value={p.sendHour}
          onChange={(e) => update({ sendHour: Number(e.target.value) })}
        />
      </label>
      {p.period === 'WEEK' ? (
        <select
          aria-label="Thứ gửi báo cáo tuần"
          className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={p.weekDay}
          onChange={(e) => update({ weekDay: Number(e.target.value) })}
        >
          {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((s, n) => (
            <option key={n} value={n}>
              {s}
            </option>
          ))}
        </select>
      ) : (
        <div className="flex flex-wrap gap-2">
          {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((s, n) => (
            <label key={n}>
              <input
                type="checkbox"
                checked={p.weekdays.includes(n)}
                onChange={(e) =>
                  update({
                    weekdays: e.target.checked
                      ? [...p.weekdays, n]
                      : p.weekdays.filter((x) => x !== n),
                  })
                }
              />
              {s}
            </label>
          ))}
        </div>
      )}
      <label className="block">
        Múi giờ
        <input
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={p.timezone}
          onChange={(e) => update({ timezone: e.target.value })}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <label>
          Yên lặng từ giờ
          <input
            className="ml-2 w-20 rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
            type="number"
            min={0}
            max={23}
            value={p.quietStart}
            onChange={(e) => update({ quietStart: Number(e.target.value) })}
          />
        </label>
        <label>
          Đến giờ
          <input
            className="ml-2 w-20 rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
            type="number"
            min={0}
            max={23}
            value={p.quietEnd}
            onChange={(e) => update({ quietEnd: Number(e.target.value) })}
          />
        </label>
      </div>
      <p>Người nhận:</p>
      {selfId && !roster.data?.items.some((r) => r.userId === selfId) && (
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={p.recipientUserIds.includes(selfId)}
            onChange={(e) =>
              update({
                recipientUserIds: e.target.checked
                  ? [...p.recipientUserIds, selfId]
                  : p.recipientUserIds.filter((id) => id !== selfId),
              })
            }
          />
          {context.data?.name || 'Tài khoản của tôi'}
        </label>
      )}
      {roster.data?.items
        .filter((r) => r.userId)
        .map((r) => (
          <label key={r.id} className="flex gap-2">
            <input
              type="checkbox"
              checked={p.recipientUserIds.includes(r.userId!)}
              onChange={(e) =>
                update({
                  recipientUserIds: e.target.checked
                    ? [...p.recipientUserIds, r.userId!]
                    : p.recipientUserIds.filter((id) => id !== r.userId),
                })
              }
            />
            {r.name}
          </label>
        ))}
      <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>
        Lưu lịch báo cáo
      </Button>
      <p className="text-destructive" role="alert">
        {error}
      </p>
    </div>
  );
}
