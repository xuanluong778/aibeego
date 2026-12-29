'use client';

import { useCallback, useEffect, useState } from 'react';
import { Copy, Pencil, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { FacebookPostContent } from '@/components/content-marketing/facebook-post-content';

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

export function ContentPreviewDialog({
  open,
  onOpenChange,
  title,
  category,
  score,
  createdAt,
  content,
  onContentChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  category: string;
  score?: number | null;
  createdAt?: string;
  content: string;
  onContentChange?: (value: string) => void;
}) {
  const [copyMsg, setCopyMsg] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!open) setEditing(false);
  }, [open]);

  const handleCopy = useCallback(async () => {
    if (!content.trim()) return;
    await navigator.clipboard.writeText(content);
    setCopyMsg('Đã copy!');
    setTimeout(() => setCopyMsg(''), 2000);
  }, [content]);

  const scoreDisplay = safeScore(score);
  const createdLabel = formatCreatedAt(createdAt);
  const displayTitle = title?.trim() || 'Không có tiêu đề';
  const canEdit = Boolean(onContentChange);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="content-preview-dialog"
        className="flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] flex-col gap-0 overflow-hidden p-0 sm:w-[80vw] sm:max-w-[80vw] sm:p-0"
      >
        <DialogHeader
          data-testid="content-preview-header"
          className="max-h-[30%] shrink-0 overflow-y-auto border-b border-emerald-200 bg-emerald-700 px-4 py-3 pr-12 text-left sm:px-6 sm:pr-14"
        >
          <DialogTitle className="break-words text-lg font-bold text-white">
            {displayTitle}
          </DialogTitle>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-emerald-100">
            <span>{category}</span>
            {scoreDisplay != null ? <span>Điểm: {scoreDisplay}/100</span> : null}
            {createdLabel ? <span>Tạo lúc: {createdLabel}</span> : null}
          </div>
        </DialogHeader>

        <div
          data-testid="content-preview-scroll"
          className="flex min-h-0 flex-1 flex-col overflow-y-auto break-words bg-white px-4 py-3 [overflow-wrap:anywhere] sm:px-6"
        >
          {editing && onContentChange ? (
            <Textarea
              className="h-full min-h-0 flex-1 resize-none border-slate-200 text-base leading-relaxed focus-visible:ring-emerald-500"
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
            />
          ) : (
            <FacebookPostContent content={content} />
          )}
        </div>

        <div
          data-testid="content-preview-footer"
          className="flex shrink-0 flex-wrap items-center gap-2 border-t border-emerald-200 bg-emerald-50 px-4 py-3 sm:px-6"
        >
          <Button
            type="button"
            size="sm"
            className="rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={handleCopy}
            disabled={!content.trim()}
          >
            <Copy className="mr-1.5 h-4 w-4" />
            {copyMsg || 'Copy bài viết'}
          </Button>
          {canEdit ? (
            <Button
              type="button"
              size="sm"
              className="rounded-lg border-[#0A3D30] bg-[#0A3D30] text-white hover:bg-[#083028] hover:text-white [&_svg]:text-white"
              onClick={() => setEditing((v) => !v)}
            >
              <Pencil className="mr-1.5 h-4 w-4" />
              {editing ? 'Xem bài viết' : 'Sửa bài viết'}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="ml-auto rounded-lg text-slate-600 hover:bg-slate-100"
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
