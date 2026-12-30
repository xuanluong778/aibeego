'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  CHANNEL_OPTIONS,
  TEMPLATE_VARIABLES,
  type MessageTemplateDetail,
  type MessageChannel,
} from '@/types/automation-messaging';
import type { TemplateInput } from '@/hooks/use-automation';
import { useWorkspaceDock, useWorkspaceDockTracker } from '@/providers/workspace-dock-provider';
import { clampPreviewText, readScopedDraft, writeScopedDraft } from '@/lib/workspace-draft-dock';

const TEMPLATE_DIALOG_DRAFT_ID = 'automation-template-dialog';

interface TemplateFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: MessageTemplateDetail;
  onSubmit: (data: TemplateInput) => void;
  isPending?: boolean;
}

export function TemplateFormDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
  isPending,
}: TemplateFormDialogProps) {
  const dock = useWorkspaceDock();
  const scopeKey = dock?.scopeKey ?? null;
  const [edited, setEdited] = useState(false);
  const [form, setForm] = useState<TemplateInput>({
    name: '',
    channel: 'ZALO',
    body: '',
    isActive: true,
  });

  useEffect(() => {
    if (!open) {
      setEdited(false);
      return;
    }
    const saved = !initial
      ? readScopedDraft<{ form?: TemplateInput; edited?: boolean }>(
          scopeKey,
          TEMPLATE_DIALOG_DRAFT_ID,
        )
      : null;
    if (saved?.form) {
      setForm(saved.form);
      setEdited(Boolean(saved.edited));
      return;
    }
    setEdited(false);
    setForm({
      name: initial?.name ?? '',
      channel: (initial?.channel as MessageChannel) ?? 'ZALO',
      subject: initial?.subject ?? '',
      body: initial?.body ?? '',
      isActive: initial?.isActive ?? true,
    });
  }, [open, initial, scopeKey]);

  const patchForm = (updater: (prev: TemplateInput) => TemplateInput) => {
    setEdited(true);
    setForm((prev) => {
      const next = updater(prev);
      if (scopeKey && !initial) {
        writeScopedDraft(scopeKey, TEMPLATE_DIALOG_DRAFT_ID, { form: next, edited: true });
      }
      return next;
    });
  };

  function insertVariable(placeholder: string) {
    patchForm((f) => ({ ...f, body: `${f.body}${placeholder}` }));
  }

  useWorkspaceDockTracker({
    tabKey: 'messaging',
    subLabel: 'Mẫu tin nhắn',
    resumeHref: '/automation?tab=templates&compose=template',
    previewTitle: form.name.trim() || (initial ? 'Sửa mẫu tin' : 'Tạo mẫu tin'),
    previewSummary: clampPreviewText(form.body, 220),
    previewFields: [{ label: 'Kênh', value: form.channel || 'ZALO' }],
    progressLabel: 'Đang soạn mẫu tin',
    dirty: Boolean(open && edited && (form.name.trim() || form.body.trim())),
    suppressAutoClear: true,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? 'Sửa mẫu tin' : 'Tạo mẫu tin'}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label>Tên mẫu *</Label>
            <Input
              value={form.name}
              onChange={(e) => patchForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Kênh *</Label>
            <Select
              value={form.channel}
              onValueChange={(v) => patchForm((f) => ({ ...f, channel: v as MessageChannel }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHANNEL_OPTIONS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {form.channel === 'EMAIL' && (
            <div className="space-y-2">
              <Label>Tiêu đề</Label>
              <Input
                value={form.subject ?? ''}
                onChange={(e) => patchForm((f) => ({ ...f, subject: e.target.value }))}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label>Biến động</Label>
            <div className="flex flex-wrap gap-1">
              {TEMPLATE_VARIABLES.map((v) => (
                <Button
                  key={v.key}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => insertVariable(v.placeholder)}
                >
                  {v.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Nội dung *</Label>
            <Textarea
              rows={5}
              value={form.body}
              onChange={(e) => patchForm((f) => ({ ...f, body: e.target.value }))}
              required
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isActive ?? true}
              onChange={(e) => patchForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            Đang hoạt động
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Đang lưu...' : 'Lưu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
