'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Copy, ExternalLink, Pencil, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { contentHistoryItemToPayload, sendToAutoPost } from '@/lib/auto-post-ai-marketing-bridge';
import type { ContentHistoryItem } from '@/types/content-marketing';
import { useT } from '@/i18n/i18n-provider';

function safeScore(n: number | undefined | null): number | null {
  if (n == null || !Number.isFinite(n) || Number.isNaN(n)) return null;
  return Math.round(n);
}

function formatCreatedAt(iso?: string): string {
  if (!iso?.trim()) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN');
}

export function ContentHistoryTable({
  items,
  onOpen,
  onEdit,
  onDelete,
  emptyMessage,
}: {
  items: ContentHistoryItem[];
  onOpen: (item: ContentHistoryItem) => void;
  onEdit: (item: ContentHistoryItem) => void;
  onDelete: (item: ContentHistoryItem) => void;
  emptyMessage?: string;
}) {
  const t = useT();
  const resolvedEmpty = emptyMessage ?? t('content.emptySavedPosts');
  const router = useRouter();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = useCallback(async (item: ContentHistoryItem) => {
    if (!item.content?.trim()) return;
    await navigator.clipboard.writeText(item.content);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-8 text-center text-sm text-emerald-800">
        {resolvedEmpty}
      </div>
    );
  }

  return (
    <>
      {/* Mobile (< md): Card list with "Thêm ▾" dropdown — zero horizontal scroll */}
      <div className="space-y-2.5 md:hidden">
        {items.map((item) => {
          const title = item.title?.trim() || 'Không có tiêu đề';
          const score = safeScore(item.contentScore);
          const createdAt = formatCreatedAt(item.createdAt);
          return (
            <div
              key={item.id}
              className="rounded-xl border border-emerald-200 bg-white p-3.5 text-slate-900 shadow-sm space-y-2.5"
            >
              <button
                type="button"
                className="block w-full text-left font-semibold leading-snug text-emerald-950 hover:underline"
                onClick={() => onOpen(item)}
              >
                {title}
              </button>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                {score != null ? <span>Điểm: {score}/100</span> : null}
                {createdAt ? <span>{createdAt}</span> : null}
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <Button
                  type="button"
                  size="sm"
                  className="h-9 flex-1 rounded-lg bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-700"
                  onClick={() => onOpen(item)}
                >
                  <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                  Mở bài viết
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-9 gap-1 rounded-lg border-emerald-300 px-3 text-xs text-emerald-900"
                    >
                      <span>Thao tác</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem onSelect={() => void handleCopy(item)}>
                      <Copy className="mr-2 h-3.5 w-3.5" />
                      {copiedId === item.id ? 'Đã copy' : 'Copy nội dung'}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => sendToAutoPost(router, contentHistoryItemToPayload(item))}
                    >
                      <Send className="mr-2 h-3.5 w-3.5" />
                      Auto Post
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onEdit(item)}>
                      <Pencil className="mr-2 h-3.5 w-3.5" />
                      Sửa bài
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => onDelete(item)}
                      className="text-red-600 focus:text-red-600"
                    >
                      <Trash2 className="mr-2 h-3.5 w-3.5" />
                      Xóa
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tablet & Desktop (md+): wrapping action column fits without horizontal scroll */}
      <div className="hidden rounded-xl border border-emerald-200 bg-white shadow-sm md:block overflow-hidden">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-emerald-700 text-left text-white">
              <th className="w-[52%] px-4 py-3 font-bold">Chủ đề bài viết</th>
              <th className="px-4 py-3 font-bold">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const title = item.title?.trim() || 'Không có tiêu đề';
              const score = safeScore(item.contentScore);
              const createdAt = formatCreatedAt(item.createdAt);
              const rowBg = index % 2 === 0 ? 'bg-white' : 'bg-emerald-50/80';

              return (
                <tr
                  key={item.id}
                  className={`${rowBg} border-t border-emerald-100 transition-colors hover:bg-emerald-100/60`}
                >
                  <td className="px-4 py-3 align-top">
                    <button
                      type="button"
                      className="text-left font-medium text-emerald-900 hover:text-emerald-700 hover:underline"
                      onClick={() => onOpen(item)}
                    >
                      {title}
                    </button>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      {score != null ? <span>Điểm: {score}/100</span> : null}
                      {createdAt ? <span>{createdAt}</span> : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 shrink-0 rounded-lg bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-700"
                        onClick={() => onOpen(item)}
                      >
                        <ExternalLink className="mr-1 h-3.5 w-3.5" />
                        Mở bài viết
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 shrink-0 rounded-lg bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-700"
                        onClick={() => handleCopy(item)}
                      >
                        <Copy className="mr-1 h-3.5 w-3.5" />
                        {copiedId === item.id ? 'Đã copy' : 'Copy'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 shrink-0 rounded-lg bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-700"
                        onClick={() => sendToAutoPost(router, contentHistoryItemToPayload(item))}
                      >
                        <Send className="mr-1 h-3.5 w-3.5" />
                        Auto Post
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 shrink-0 rounded-lg bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-700"
                        onClick={() => onEdit(item)}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 shrink-0 rounded-lg border-red-200 px-2 text-xs text-red-700 hover:bg-red-50 hover:text-red-800"
                        onClick={() => onDelete(item)}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
