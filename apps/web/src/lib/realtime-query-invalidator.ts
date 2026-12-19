import type { QueryClient } from '@tanstack/react-query';

type RealtimeQueryKey = readonly string[];

/** Coalesce only the same JS turn; subsequent events still trigger a fresh refetch. */
export function createRealtimeQueryInvalidator(
  queryClient: Pick<QueryClient, 'invalidateQueries'>,
  isActive: () => boolean = () => true,
) {
  const pending = new Map<string, RealtimeQueryKey>();
  let scheduled = false;
  let disposed = false;
  const covers = (parent: RealtimeQueryKey, child: RealtimeQueryKey) =>
    parent.length <= child.length && parent.every((part, index) => part === child[index]);

  return {
    invalidate(queryKey: RealtimeQueryKey): void {
      if (disposed || !isActive()) return;
      for (const existing of pending.values()) if (covers(existing, queryKey)) return;
      for (const [key, existing] of pending) if (covers(queryKey, existing)) pending.delete(key);
      const snapshot = [...queryKey];
      pending.set(JSON.stringify(snapshot), snapshot);
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        const keys = [...pending.values()];
        pending.clear();
        if (disposed || !isActive()) return;
        for (const key of keys) {
          void queryClient.invalidateQueries({ queryKey: key }).catch(() => undefined);
        }
      });
    },
    dispose(): void {
      disposed = true;
      pending.clear();
    },
  };
}
