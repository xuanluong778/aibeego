'use client';
import { useState } from 'react';
import { useAuthSessions, useRevokeAuthSession } from '@/hooks/use-auth-sessions';
import { Button } from '@/components/ui/button';
import { authStorage } from '@/lib/auth-storage';
import { formatDateTime } from '@/lib/format';
export function AuthSessionDevices() {
  const sessions = useAuthSessions();
  const revoke = useRevokeAuthSession();
  const [error, setError] = useState('');
  if (sessions.isLoading)
    return <p className="text-xs text-muted-foreground">Đang tải phiên đăng nhập…</p>;
  if (sessions.isError)
    return (
      <p role="alert" className="text-xs text-destructive">
        Không tải được các phiên.{' '}
        <button type="button" onClick={() => void sessions.refetch()}>
          Thử lại
        </button>
      </p>
    );
  return (
    <div className="space-y-3" role="region" aria-label="Phiên đăng nhập">
      <p className="text-sm">
        Đang có {sessions.data?.used || 0}
        {sessions.data?.limit ? '/' + sessions.data.limit : ''} phiên còn hiệu lực.
      </p>
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {sessions.data?.items.map((session) => (
          <li
            key={session.id}
            className="flex items-start justify-between gap-3 rounded-md border p-3"
          >
            <div className="min-w-0">
              <p className="break-words text-sm font-medium">
                {session.device}
                {session.isCurrent ? ' · Phiên hiện tại' : ''}
              </p>
              <p className="text-xs text-muted-foreground">
                Hoạt động: {formatDateTime(session.lastUsedAt || session.createdAt)}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={revoke.isPending}
              onClick={() => {
                setError('');
                revoke.mutate(session.id, {
                  onSuccess: () => {
                    if (session.isCurrent) {
                      authStorage.clear();
                      window.location.replace('/login');
                    }
                  },
                  onError: (err) => setError(err.message),
                });
              }}
            >
              Đăng xuất
            </Button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
