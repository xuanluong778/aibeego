'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { LoadingState, EmptyState, ErrorState } from '@/components/shared/page-state';
import { cn } from '@/lib/utils';

interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  getRowKey: (row: T) => string;
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  isError,
  onRetry,
  emptyTitle,
  emptyDescription,
  getRowKey,
}: DataTableProps<T>) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState onRetry={onRetry} />;
  if (!data?.length) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  const toggleRow = (key: string) =>
    setExpanded((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));

  return (
    <>
      {/* Mobile (< md): Stacked cards + "Chi tiết ▾" accordion — 0 horizontal scrollbars */}
      <div className="space-y-2.5 md:hidden">
        {data.map((row) => {
          const key = getRowKey(row);
          const first = columns[0];
          const second = columns[1];
          const third = columns[2];
          const extra = columns.slice(3);
          const isOpen = Boolean(expanded[key]);
          return (
            <div
              key={key}
              className="rounded-xl border border-white/10 bg-card/70 p-3.5 text-sm shadow-sm space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                {first ? <div className="min-w-0 flex-1 font-medium">{first.cell(row)}</div> : null}
                {second ? <div className="shrink-0 text-right">{second.cell(row)}</div> : null}
              </div>
              {third ? (
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="shrink-0">{third.header}:</span>
                  <div className="min-w-0 text-right text-foreground">{third.cell(row)}</div>
                </div>
              ) : null}
              {extra.length > 0 ? (
                <>
                  {isOpen && (
                    <div className="space-y-1.5 border-t border-white/10 pt-2">
                      {extra.map((col) => (
                        <div
                          key={col.key}
                          className="flex items-start justify-between gap-3 text-xs"
                        >
                          <span className="shrink-0 text-muted-foreground">{col.header}:</span>
                          <div className="min-w-0 text-right">{col.cell(row)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleRow(key)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-amber-200 hover:bg-white/10"
                  >
                    <span>{isOpen ? 'Thu gọn' : 'Chi tiết'}</span>
                    <ChevronDown
                      className={cn('h-3.5 w-3.5 transition-transform', isOpen && 'rotate-180')}
                    />
                  </button>
                </>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Tablet & Desktop (md+) */}
      <div className="hidden rounded-md border overflow-x-auto md:block">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.key} className={col.className}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={getRowKey(row)}>
                {columns.map((col) => (
                  <TableCell key={col.key} className={col.className}>
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className="font-normal">
      {status}
    </Badge>
  );
}
