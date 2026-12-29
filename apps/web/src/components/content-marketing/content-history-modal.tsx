'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Pencil, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { contentHistoryItemToPayload, sendToAutoPost } from '@/lib/auto-post-ai-marketing-bridge';
import type { ContentHistoryItem } from '@/types/content-marketing';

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

function tabLabel(tab: ContentHistoryItem['tab']): string {
  if (tab === 'personal') return 'Xây Dựng Thương Hiệu';
  if (tab === 'advanced') return 'Viết bài nâng cao';
  return 'Quảng Cáo Bán Hàng';
}

export function ContentHistoryModal({
  item,
  open,
  onOpenChange,
  onEdit,
}: {
  item: ContentHistoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (item: ContentHistoryItem) => void;
}) {
  const router = useRouter();
  const [copyMsg, setCopyMsg] = useState('');

  const handleCopy = useCallback(async () => {
    if (!item?.content?.trim()) return;
    await navigator.clipboard.writeText(item.content);
    setCopyMsg('Đã copy!');
    setTimeout(() => setCopyMsg(''), 2000);
  }, [item]);

  if (!item) return null;

  const score = safeScore(item.contentScore);
  const createdAt = formatCreatedAt(item.createdAt);
  const title = item.title?.trim() || 'Không có tiêu đề';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="content-history-dialog"
        className="flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] flex-col gap-0 overflow-hidden p-0 sm:w-[80vw] sm:max-w-[80vw] sm:p-0"
      >
        <DialogHeader
          data-testid="content-history-header"
          className="max-h-[30%] shrink-0 overflow-y-auto border-b border-emerald-200 bg-emerald-700 px-4 py-3 pr-12 text-left sm:px-6 sm:pr-14"
        >
          <DialogTitle className="break-words text-lg font-bold text-white">{title}</DialogTitle>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-emerald-100">
            <span>{tabLabel(item.tab)}</span>
            {score != null ? <span>Điểm: {score}/100</span> : null}
            {createdAt ? <span>Tạo lúc: {createdAt}</span> : null}
          </div>
        </DialogHeader>

        <div
          data-testid="content-history-scroll"
          className="min-h-0 flex-1 overflow-y-auto break-words bg-white px-4 py-3 [overflow-wrap:anywhere] sm:px-6"
        >
          <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-800">
            {item.content?.trim() || '—'}
          </p>
        </div>

        <div
          data-testid="content-history-footer"
          className="grid shrink-0 grid-cols-2 items-center gap-2 border-t border-emerald-200 bg-emerald-50 px-4 py-3 sm:flex sm:flex-wrap sm:px-6"
        >
          <Button
            type="button"
            size="sm"
            className="min-w-0 whitespace-normal rounded-lg bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-700 hover:text-[#F97316] sm:px-3 sm:text-sm [&_svg]:text-white hover:[&_svg]:text-[#F97316]"
            onClick={handleCopy}
          >
            <Copy className="mr-1.5 h-4 w-4" />
            {copyMsg || 'Copy bài viết'}
          </Button>
          <Button
            type="button"
            size="sm"
            className="min-w-0 whitespace-normal rounded-lg border-[#0A3D30] bg-[#0A3D30] px-2 text-xs text-white hover:border-[#0A3D30] hover:bg-[#0A3D30] hover:text-[#F97316] sm:px-3 sm:text-sm [&_svg]:text-white hover:[&_svg]:text-[#F97316]"
            onClick={() => {
              sendToAutoPost(router, contentHistoryItemToPayload(item));
              onOpenChange(false);
            }}
          >
            <Send className="mr-1.5 h-4 w-4" />
            Gửi Auto Post
          </Button>
          <Button
            type="button"
            size="sm"
            className="min-w-0 whitespace-normal rounded-lg border-[#0A3D30] bg-[#0A3D30] px-2 text-xs text-white hover:border-[#0A3D30] hover:bg-[#0A3D30] hover:text-[#F97316] sm:px-3 sm:text-sm [&_svg]:text-white hover:[&_svg]:text-[#F97316]"
            onClick={() => {
              onEdit(item);
              onOpenChange(false);
            }}
          >
            <Pencil className="mr-1.5 h-4 w-4" />
            Sửa bài viết
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-w-0 whitespace-normal rounded-lg px-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-[#F97316] sm:ml-auto sm:px-3 sm:text-sm hover:[&_svg]:text-[#F97316]"
            onClick={() => onOpenChange(false)}
          >
            <X className="mr-1.5 h-4 w-4" />
            Đóng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
