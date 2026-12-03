'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { workKey } from '@/lib/work-context';
import { useWorkRoster } from '@/hooks/use-work-management';
import { Button } from '@/components/ui/button';
import type { WorkTask } from '@/types/work-management';
type Profile = {
  employeeId: string;
  version: number;
  skills: string[];
  capacityMinutes: number;
  maxActiveTasks: number;
  available: boolean;
  weekdays: number[];
  startHour: number;
  endHour: number;
  timezone: string;
  awayUntil: string | null;
};
type Policy = {
  version: number;
  enabled: boolean;
  employeeIds: string[];
  requiredSkills: string[];
  defaultEstimateMinutes: number;
};
export function WorkAssignmentSettings() {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded-lg border p-3" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-medium">Kỹ năng, tải việc &amp; tự phân công</summary>
      {open && <AssignmentSettingsBody />}
    </details>
  );
}
function AssignmentSettingsBody() {
  const qc = useQueryClient(),
    roster = useWorkRoster(),
    q = useQuery({
      queryKey: [...workKey(), 'assignment-settings'],
      queryFn: () =>
        apiClient<{ policy: Policy | null; profiles: Profile[] }>(
          '/work-management/assignment/settings',
        ),
      retry: false,
    }),
    [employeeId, setEmployeeId] = useState(''),
    [profile, setProfile] = useState<Profile | null>(null),
    [policy, setPolicy] = useState<Policy | null>(null),
    [error, setError] = useState('');
  const p = profile ||
      q.data?.profiles.find((x) => x.employeeId === employeeId) || {
        employeeId,
        version: 0,
        skills: [],
        capacityMinutes: 2400,
        maxActiveTasks: 5,
        available: true,
        weekdays: [1, 2, 3, 4, 5],
        startHour: 9,
        endHour: 18,
        timezone: 'Asia/Ho_Chi_Minh',
        awayUntil: null,
      },
    a = policy ||
      q.data?.policy || {
        version: 0,
        enabled: false,
        employeeIds: [],
        requiredSkills: [],
        defaultEstimateMinutes: 60,
      };
  const save = useMutation({
    mutationFn: ({ path, body }: { path: string; body: object }) =>
      apiClient('/work-management/assignment/' + path, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      setProfile(null);
      setPolicy(null);
      setError('');
      void qc.invalidateQueries({ queryKey: [...workKey(), 'assignment-settings'] });
    },
    onError: (e) => {
      setError(e.message);
      void qc.invalidateQueries({ queryKey: [...workKey(), 'assignment-settings'] });
    },
  });
  if (q.error)
    return (
      <p className="mt-2 text-sm text-muted-foreground">
        Chủ không gian quản lý hồ sơ và nhóm tự giao việc.
      </p>
    );
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>
        Tự phân công mặc định tắt, chỉ dùng nhóm đã duyệt, có quyền chỉnh sửa sẵn và còn sức chứa.
        Không mời thêm người hoặc thay đổi quyền truy cập.
      </p>
      <select
        aria-label="Hồ sơ sẵn sàng của nhân viên"
        className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
        value={employeeId}
        onChange={(e) => {
          setEmployeeId(e.target.value);
          setProfile(null);
        }}
      >
        <option value="">Chọn người để cấu hình kỹ năng / sức chứa</option>
        {roster.data?.items
          .filter((r) => r.userId)
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
      </select>
      {employeeId && (
        <fieldset className="space-y-2 rounded border p-3">
          <label>
            Kỹ năng (cách nhau dấu phẩy)
            <input
              className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              value={p.skills.join(', ')}
              onChange={(e) =>
                setProfile({
                  ...p,
                  skills: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label>
            Sức chứa việc đang mở (phút)
            <input
              className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              type="number"
              min={0}
              value={p.capacityMinutes}
              onChange={(e) => setProfile({ ...p, capacityMinutes: Number(e.target.value) })}
            />
          </label>
          <label>
            Tối đa việc đang mở
            <input
              className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              type="number"
              min={1}
              max={100}
              value={p.maxActiveTasks}
              onChange={(e) => setProfile({ ...p, maxActiveTasks: Number(e.target.value) })}
            />
          </label>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={p.available}
              onChange={(e) => setProfile({ ...p, available: e.target.checked })}
            />
            Sẵn sàng nhận việc
          </label>
          <label className="block">
            Vắng đến hết ngày
            <input
              className="rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              type="date"
              value={p.awayUntil?.slice(0, 10) || ''}
              onChange={(e) => setProfile({ ...p, awayUntil: e.target.value || null })}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((s, n) => (
              <label key={n}>
                <input
                  type="checkbox"
                  checked={p.weekdays.includes(n)}
                  onChange={(e) =>
                    setProfile({
                      ...p,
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
          <div className="flex gap-2">
            <label>
              Từ giờ
              <input
                className="w-20 rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                type="number"
                min={0}
                max={23}
                value={p.startHour}
                onChange={(e) => setProfile({ ...p, startHour: Number(e.target.value) })}
              />
            </label>
            <label>
              Đến giờ
              <input
                className="w-20 rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
                type="number"
                min={1}
                max={24}
                value={p.endHour}
                onChange={(e) => setProfile({ ...p, endHour: Number(e.target.value) })}
              />
            </label>
          </div>
          <label>
            Múi giờ
            <input
              className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
              value={p.timezone}
              onChange={(e) => setProfile({ ...p, timezone: e.target.value })}
            />
          </label>
          <Button
            size="sm"
            disabled={save.isPending}
            onClick={() =>
              save.mutate({
                path: 'profile',
                body: {
                  employeeId,
                  expectedVersion: p.version,
                  skills: p.skills,
                  capacityMinutes: p.capacityMinutes,
                  maxActiveTasks: p.maxActiveTasks,
                  available: p.available,
                  weekdays: p.weekdays,
                  startHour: p.startHour,
                  endHour: p.endHour,
                  timezone: p.timezone,
                  awayUntil: p.awayUntil?.slice(0, 10) || null,
                },
              })
            }
          >
            Lưu hồ sơ sẵn sàng
          </Button>
        </fieldset>
      )}
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={a.enabled}
          onChange={(e) => setPolicy({ ...a, enabled: e.target.checked })}
        />
        Tự giao việc Mới do chủ không gian tạo, chưa có người phụ trách
      </label>
      <p>Nhóm đã duyệt cho tự phân công:</p>
      {roster.data?.items
        .filter((r) => r.userId && r.membershipStatus !== 'REVOKED')
        .map((r) => (
          <label key={r.id} className="flex gap-2">
            <input
              type="checkbox"
              checked={a.employeeIds.includes(r.id)}
              onChange={(e) =>
                setPolicy({
                  ...a,
                  employeeIds: e.target.checked
                    ? [...a.employeeIds, r.id]
                    : a.employeeIds.filter((x) => x !== r.id),
                })
              }
            />
            {r.name}
          </label>
        ))}
      <label>
        Kỹ năng bắt buộc (cách nhau dấu phẩy)
        <input
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          value={a.requiredSkills.join(', ')}
          onChange={(e) =>
            setPolicy({
              ...a,
              requiredSkills: e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />
      </label>
      <label>
        Ước lượng mặc định cho việc chưa có ước tính (phút)
        <input
          className="w-full rounded border bg-white text-slate-900 placeholder:text-slate-400 p-2"
          type="number"
          min={1}
          max={10080}
          value={a.defaultEstimateMinutes}
          onChange={(e) => setPolicy({ ...a, defaultEstimateMinutes: Number(e.target.value) })}
        />
      </label>
      <Button
        size="sm"
        disabled={save.isPending}
        onClick={() =>
          save.mutate({
            path: 'policy',
            body: {
              enabled: a.enabled,
              employeeIds: a.employeeIds,
              requiredSkills: a.requiredSkills,
              defaultEstimateMinutes: a.defaultEstimateMinutes,
              expectedVersion: a.version,
            },
          })
        }
      >
        Lưu nhóm &amp; chính sách tự phân công
      </Button>
      <p className="text-destructive" role="alert">
        {error}
      </p>
    </div>
  );
}
export function WorkAssignmentSuggestions({ task }: { task: WorkTask }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded border p-2" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-xs font-medium">Gợi ý người phụ trách</summary>
      {open && <Suggestions task={task} />}
    </details>
  );
}
function Suggestions({ task }: { task: WorkTask }) {
  const qc = useQueryClient(),
    q = useQuery({
      queryKey: [...workKey(), 'assignment', task.id, task.version],
      queryFn: () =>
        apiClient<{
          warning: string;
          candidates: Array<{
            employeeId: string;
            name: string;
            activeTasks: number;
            estimatedOpenMinutes: number;
            unknownEstimates: number;
            partialWorkload: boolean;
            configured: boolean;
            available: boolean;
            canFit: boolean;
            matchedSkills: string[];
          }>;
        }>(`/work-management/assignment/tasks/${task.id}`),
    }),
    [error, setError] = useState('');
  const apply = useMutation({
    mutationFn: (employeeId: string) =>
      apiClient(`/work-management/assignment/tasks/${task.id}`, {
        method: 'POST',
        body: JSON.stringify({ employeeId, expectedVersion: task.version }),
      }),
    onSuccess: () => {
      setError('');
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
    onError: (e) => {
      setError(e.message);
      void qc.invalidateQueries({ queryKey: ['work-management'] });
    },
  });
  return (
    <div className="mt-2 space-y-2 text-xs">
      <p>{q.data?.warning}</p>
      {q.data?.candidates.slice(0, 10).map((c) => (
        <div key={c.employeeId} className="rounded border p-2">
          <p className="font-medium">{c.name}</p>
          <p>
            {c.activeTasks} việc · {c.estimatedOpenMinutes} phút đã ước tính ·{' '}
            {c.matchedSkills.join(', ') || 'Chưa có kỹ năng bắt buộc'}
          </p>
          <p>
            {!c.configured
              ? 'Chưa có hồ sơ sẵn sàng'
              : !c.available
                ? 'Ngoài thời gian sẵn sàng'
                : c.canFit
                  ? 'Đủ sức chứa theo cấu hình'
                  : 'Cần kiểm tra tải việc / ước tính'}
            {c.partialWorkload ? ' · Tải việc chưa đầy đủ' : ''}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={apply.isPending || task.primaryAssigneeId === c.employeeId}
            onClick={() => apply.mutate(c.employeeId)}
          >
            Chọn làm người phụ trách
          </Button>
        </div>
      ))}
      {q.data && !q.data.candidates.length && (
        <p>Chưa có người đủ quyền chỉnh sửa sẵn trong việc này.</p>
      )}
      <p className="text-destructive" role="alert">
        {error || q.error?.message}
      </p>
    </div>
  );
}
