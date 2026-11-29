'use client';
import { useState } from 'react';
import { ApiError } from '@/lib/api-client';
import { useCompleteSessionLogin, type SessionDevice } from '@/hooks/use-auth-sessions';
import { Button } from '@/components/ui/button';
import type { AuthUser } from '@/types/api';
export function SessionLimitChoice({
  error,
  onSuccess,
}: {
  error: unknown;
  onSuccess: (user: AuthUser) => void;
}) {
  const complete = useCompleteSessionLogin();
  const [selected, setSelected] = useState<string[]>([]);
  if (!(error instanceof ApiError) || error.code !== 'SESSION_LIMIT_REACHED') return null;
  const details = error.details;
  if (
    typeof details?.challengeToken !== 'string' ||
    !Array.isArray(details.sessions) ||
    typeof details.limit !== 'number'
  )
    return null;
  const sessions = (details.sessions as SessionDevice[]).filter(
    (s) => typeof s.id === 'string' && typeof s.device === 'string',
  );
  const minimum = Math.max(1, sessions.length - details.limit + 1);
  return (
    <div
      className="space-y-3 rounded-md border p-3"
      role="region"
      aria-label="Chọn phiên đăng nhập"
    >
      <p className="text-sm font-medium">Chọn phiên cần đăng xuất</p>
      <p className="text-xs text-muted-foreground">
        Tối đa {details.limit} phiên cùng lúc. Chọn ít nhất {minimum} phiên cũ để tiếp tục.
      </p>
      <div className="max-h-64 space-y-2 overflow-y-auto">
        {sessions.map((session) => (
          <label key={session.id} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              aria-label={'Đăng xuất ' + session.device}
              checked={selected.includes(session.id)}
              onChange={(event) =>
                setSelected((ids) =>
                  event.target.checked
                    ? [...ids, session.id]
                    : ids.filter((id) => id !== session.id),
                )
              }
            />
            <span className="min-w-0 break-words">
              {session.device}
              <span className="block text-xs text-muted-foreground">
                {new Date(session.lastUsedAt || session.createdAt).toLocaleString('vi-VN')}
              </span>
            </span>
          </label>
        ))}
      </div>
      {complete.isError && (
        <p role="alert" className="text-sm text-destructive">
          {complete.error.message}
        </p>
      )}
      <Button
        type="button"
        size="sm"
        disabled={
          complete.isPending ||
          selected.filter((id) => sessions.some((s) => s.id === id)).length < minimum
        }
        onClick={() =>
          complete.mutate(
            { challengeToken: details.challengeToken as string, revokeSessionIds: selected },
            { onSuccess: (data) => onSuccess(data.user) },
          )
        }
      >
        {complete.isPending ? 'Đang xử lý…' : 'Đăng xuất phiên đã chọn và tiếp tục'}
      </Button>
    </div>
  );
}
