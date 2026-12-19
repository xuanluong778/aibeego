'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Heading1,
  Image as ImageIcon,
  Mail,
  Minus,
  Monitor,
  MousePointerClick,
  Share2,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Type,
  XCircle,
} from 'lucide-react';
import {
  EMAIL_TONE_OPTIONS,
  analyzeEmailDeliverability,
  type EmailAiTone,
  type EmailDeliverabilityResult,
  type EmailSubjectAbOption,
} from '@marketingspa/shared';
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
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import {
  useCheckEmailDeliverability,
  useGenerateEmailContent,
  useSendTestEmail,
  useSuggestEmailSubjects,
} from '@/hooks/use-email-marketing';
import {
  MERGE_TAGS,
  SAMPLE_MERGE_VARS,
  type EmailBlock,
  type EmailBlockType,
  blocksFromGenerated,
  compileEmailHtml,
  createBlock,
  insertVariableIntoEmailHtml,
  plainTextToEmailHtml,
  previewEmailHtml,
  renderMerge,
  wrapEmailPreviewSrcDoc,
} from '@/lib/email-editor';
import { EmailTextBlock } from '@/components/email-marketing/email-text-block';
import { useT } from '@/i18n/i18n-provider';

const ADD_BLOCKS: { type: EmailBlockType; label: string; icon: typeof Type }[] = [
  { type: 'text', label: 'Text', icon: Type },
  { type: 'heading', label: 'Heading', icon: Heading1 },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'button', label: 'Button CTA', icon: MousePointerClick },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'spacer', label: 'Spacer', icon: Square },
  { type: 'social', label: 'Social', icon: Share2 },
  { type: 'footer', label: 'Footer', icon: Type },
];

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return fallback;
}

export function EmailEditor({
  subject,
  previewText,
  blocks,
  onSubjectChange,
  onPreviewTextChange,
  onBlocksChange,
  extraTop,
}: {
  subject: string;
  previewText: string;
  blocks: EmailBlock[];
  onSubjectChange: (value: string) => void;
  onPreviewTextChange: (value: string) => void;
  onBlocksChange: (blocks: EmailBlock[]) => void;
  extraTop?: ReactNode;
}) {
  const t = useT();
  const generate = useGenerateEmailContent();
  const suggestSubjectAb = useSuggestEmailSubjects();
  const checkDeliverability = useCheckEmailDeliverability();
  const sendTest = useSendTestEmail();
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBrandName, setAiBrandName] = useState('Ai Bee Go');
  const [aiTone, setAiTone] = useState<EmailAiTone>('professional');
  const [aiDescription, setAiDescription] = useState('');
  const [aiTargetUrl, setAiTargetUrl] = useState('https://aibeego.com');
  const [abOpen, setAbOpen] = useState(false);
  const [abTone, setAbTone] = useState<EmailAiTone>('professional');
  const [abOptions, setAbOptions] = useState<EmailSubjectAbOption[]>([]);
  const [abAppliedIdx, setAbAppliedIdx] = useState<number | null>(null);
  const [aiDeliverability, setAiDeliverability] = useState<{
    key: string;
    result: EmailDeliverabilityResult;
  } | null>(null);
  const [deliverabilityExpanded, setDeliverabilityExpanded] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [testTo, setTestTo] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionOk, setActionOk] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => blocks.find((b) => b.type === 'text')?.id ?? blocks[0]?.id ?? null,
  );
  const [suggestBlockId, setSuggestBlockId] = useState<string | null>(
    () => blocks.find((b) => b.type === 'text')?.id ?? null,
  );

  const previewSrc = useMemo(
    () => wrapEmailPreviewSrcDoc(previewEmailHtml(blocks, previewText)),
    [blocks, previewText],
  );
  const deliverabilityKey = useMemo(
    () => JSON.stringify({ subject, previewText, blocks }),
    [subject, previewText, blocks],
  );
  const liveDeliverability = useMemo(
    () => analyzeEmailDeliverability({ subject, preheader: previewText, blocks }),
    [subject, previewText, blocks],
  );
  const activeDeliverability =
    aiDeliverability && aiDeliverability.key === deliverabilityKey
      ? aiDeliverability.result
      : liveDeliverability;

  function updateBlock(id: string, patch: Partial<EmailBlock>) {
    onBlocksChange(blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as EmailBlock) : b)));
  }

  function moveBlock(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(index, 1);
    if (!item) return;
    copy.splice(next, 0, item);
    onBlocksChange(copy);
  }

  function insertTag(tag: string) {
    const token = `{{${tag}}}`;
    const target = blocks.find((b) => b.id === selectedId) || blocks.find((b) => 'text' in b);
    if (!target) return;
    if (target.type === 'text') {
      const next = insertVariableIntoEmailHtml(
        target.html?.trim() ? target.html : plainTextToEmailHtml(target.text),
        tag,
      );
      updateBlock(target.id, { text: next.text, html: next.html } as Partial<EmailBlock>);
      setSelectedId(target.id);
    } else if (target.type === 'heading' || target.type === 'footer') {
      updateBlock(target.id, { text: `${target.text}${target.text ? ' ' : ''}${token}` });
      setSelectedId(target.id);
    } else if (target.type === 'button') {
      updateBlock(target.id, { label: `${target.label} ${token}` });
      setSelectedId(target.id);
    }
  }

  async function applyAi() {
    setActionError(null);
    try {
      const targetUrl = aiTargetUrl.trim() || 'https://aibeego.com';
      const result = await generate.mutateAsync({
        brandName: aiBrandName.trim() || 'Ai Bee Go',
        tone: aiTone,
        description: aiDescription.trim(),
        targetUrl,
      });
      onSubjectChange(result.subject);
      onPreviewTextChange(result.preheader || result.previewText || '');
      const next = blocksFromGenerated(result, targetUrl);
      onBlocksChange(next);
      setSelectedId(next[0]?.id ?? null);
      setAiOpen(false);
      setActionOk('Đã điền trọn bộ Subject, Preheader, HEADING, IMAGE, TEXT và BUTTON.');
    } catch (err) {
      setActionError(errorMessage(err, t('emailMarketing.actionFailed')));
    }
  }

  function buildEmailSummary(): string {
    const snippetParts = blocks
      .map((b) => {
        if (b.type === 'heading' || b.type === 'text') return b.text;
        if (b.type === 'button') return b.label;
        return '';
      })
      .filter(Boolean);
    const joined = [subject, previewText, ...snippetParts].filter(Boolean).join(' — ');
    return joined.slice(0, 1200) || 'Giới thiệu giải pháp Marketing tự động Ai Bee Go';
  }

  async function handleSuggestSubjectAb() {
    setActionError(null);
    setAbAppliedIdx(null);
    try {
      const res = await suggestSubjectAb.mutateAsync({
        brandName: aiBrandName.trim() || 'Ai Bee Go',
        tone: abTone,
        summary: buildEmailSummary(),
      });
      setAbOptions(res.options);
    } catch (err) {
      setActionError(errorMessage(err, t('emailMarketing.actionFailed')));
    }
  }

  function applySubjectOption(option: EmailSubjectAbOption, idx: number) {
    onSubjectChange(option.subject);
    onPreviewTextChange(option.preheader);
    setAbAppliedIdx(idx);
    setActionOk(`Đã áp dụng tiêu đề A/B (${option.angle}).`);
  }

  async function handleAiDeliverabilityCheck() {
    setActionError(null);
    try {
      const res = await checkDeliverability.mutateAsync({
        subject,
        preheader: previewText,
        blocks: blocks.map((b) => ({ ...b })),
      });
      setAiDeliverability({ key: deliverabilityKey, result: res });
      setDeliverabilityExpanded(true);
    } catch (err) {
      setActionError(errorMessage(err, t('emailMarketing.actionFailed')));
    }
  }

  async function sendTestEmail() {
    setActionError(null);
    setActionOk(null);
    try {
      await sendTest.mutateAsync({
        to: testTo.trim(),
        subject: subject.trim() || 'Email thử',
        previewText: previewText.trim() || undefined,
        htmlBody: compileEmailHtml(blocks, previewText),
      });
      setTestOpen(false);
      setActionOk(`Đã gửi email thử tới ${testTo.trim()}.`);
    } catch (err) {
      setActionError(errorMessage(err, t('emailMarketing.actionFailed')));
    }
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-end gap-2.5">
        {extraTop && <div className="min-w-[260px] flex-1 sm:max-w-md">{extraTop}</div>}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            className="border border-border bg-secondary/70 hover:bg-secondary"
            onClick={() => {
              setActionError(null);
              setAiOpen(true);
            }}
          >
            <Sparkles className="h-4 w-4 text-primary" /> Tạo nội dung bằng AI
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setActionError(null);
              setTestOpen(true);
            }}
          >
            Gửi Email thử
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <Label>Subject</Label>
            <Button
              type="button"
              size="sm"
              variant={abOpen ? 'default' : 'outline'}
              data-email-ab-toggle
              className="h-6 gap-1 px-2 text-[11px]"
              onClick={() => setAbOpen((o) => !o)}
            >
              <Sparkles className="h-3 w-3 text-primary" />
              Gợi ý Subject A/B
            </Button>
          </div>
          <Input
            value={subject}
            onChange={(e) => onSubjectChange(e.target.value)}
            placeholder="Tiêu đề người nhận nhìn thấy"
          />
        </div>
        <div className="space-y-1">
          <Label>Preheader</Label>
          <Input
            value={previewText}
            onChange={(e) => onPreviewTextChange(e.target.value)}
            placeholder="Dòng xem trước trong hộp thư"
          />
        </div>
      </div>

      {abOpen && (
        <div
          data-email-ab-panel
          className="space-y-3 rounded-lg border border-border bg-secondary/30 p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>Gợi ý 4 cặp Subject + Preheader cho A/B Testing</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Văn phong A/B Subject"
                value={abTone}
                onChange={(e) => setAbTone(e.target.value as EmailAiTone)}
                className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {EMAIL_TONE_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                data-email-ab-generate
                disabled={suggestSubjectAb.isPending}
                onClick={() => void handleSuggestSubjectAb()}
                className="h-8 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {suggestSubjectAb.isPending ? 'Đang tạo…' : 'Tạo 4 gợi ý A/B'}
              </Button>
            </div>
          </div>

          {abOptions.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {abOptions.map((opt, idx) => (
                <button
                  key={`${opt.angle}-${idx}`}
                  type="button"
                  data-email-ab-option={idx}
                  onClick={() => applySubjectOption(opt, idx)}
                  className={cn(
                    'flex flex-col items-start gap-1 rounded-md border p-2.5 text-left transition-colors',
                    abAppliedIdx === idx
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-background/70 hover:border-primary/60',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded bg-primary/15 px-1.5 py-0.5 font-medium text-primary">
                      #{idx + 1} · {opt.angle}
                    </span>
                    <span className="text-muted-foreground">
                      {opt.subject.length}/60 ký tự
                      {abAppliedIdx === idx && (
                        <Check className="ml-1 inline h-3 w-3 text-primary" />
                      )}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-foreground">{opt.subject}</p>
                  <p className="text-[11px] text-muted-foreground">{opt.preheader}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Chèn biến:</span>
        {MERGE_TAGS.map((t) => (
          <Button
            key={t.key}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => insertTag(t.key)}
          >
            {`{{${t.key}}}`}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ADD_BLOCKS.map((b) => (
          <Button
            key={b.type}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              const next = createBlock(b.type);
              onBlocksChange([...blocks, next]);
              setSelectedId(next.id);
            }}
          >
            <b.icon className="h-3.5 w-3.5" /> {b.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-6">
          {blocks.map((block, index) => (
            <div
              key={block.id}
              className={cn(
                'rounded-xl border p-3 transition-colors',
                selectedId === block.id
                  ? 'border-primary/80 bg-secondary/15'
                  : 'border-border/80 bg-card/40 hover:bg-muted/20',
              )}
              onClick={() => setSelectedId(block.id)}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {block.type}
                </span>
                <div className="flex items-center gap-1">
                  {block.type === 'text' && (
                    <Button
                      type="button"
                      size="sm"
                      variant={suggestBlockId === block.id ? 'default' : 'outline'}
                      className={cn(
                        'h-7 gap-1 px-2 text-xs',
                        suggestBlockId !== block.id &&
                          'border-primary/40 text-primary hover:bg-primary/10',
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(block.id);
                        setSuggestBlockId((cur) => (cur === block.id ? null : block.id));
                      }}
                    >
                      <Sparkles className="h-3 w-3" /> Gợi ý AI
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => moveBlock(index, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => moveBlock(index, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => onBlocksChange(blocks.filter((b) => b.id !== block.id))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              {block.type === 'text' ? (
                <EmailTextBlock
                  block={block}
                  subject={subject}
                  previewText={previewText}
                  suggestOpen={suggestBlockId === block.id}
                  onChange={(patch) => updateBlock(block.id, patch as Partial<EmailBlock>)}
                  onAppliedVariant={(msg) => setActionOk(msg)}
                />
              ) : (
                <BlockFields block={block} onChange={(patch) => updateBlock(block.id, patch)} />
              )}
            </div>
          ))}
          {!blocks.length && (
            <p className="text-sm text-muted-foreground">Chọn một block ở trên để bắt đầu soạn.</p>
          )}
        </div>

        <div className="space-y-2 lg:col-span-6">
          <div className="flex items-center justify-between">
            <Label>Xem trước</Label>
            <div className="flex gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={device === 'desktop' ? 'default' : 'outline'}
                className={cn(
                  device === 'desktop' && 'bg-primary font-semibold text-primary-foreground',
                )}
                onClick={() => setDevice('desktop')}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </Button>
              <Button
                type="button"
                size="sm"
                variant={device === 'mobile' ? 'default' : 'outline'}
                className={cn(
                  device === 'mobile' && 'bg-primary font-semibold text-primary-foreground',
                )}
                onClick={() => setDevice('mobile')}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </Button>
            </div>
          </div>
          <div className="space-y-2.5 rounded-xl border border-border bg-secondary/20 p-3">
            <div
              data-email-inbox-preview
              className="flex items-start gap-2.5 rounded-lg border border-border bg-background/90 px-3 py-2 text-xs"
            >
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate font-semibold text-foreground">
                  Subject:{' '}
                  {subject.trim() ? renderMerge(subject, SAMPLE_MERGE_VARS) : '(Chưa có tiêu đề)'}
                </p>
                <p className="truncate text-muted-foreground">
                  Preheader:{' '}
                  {previewText.trim()
                    ? renderMerge(previewText, SAMPLE_MERGE_VARS)
                    : 'Dòng xem trước trong hộp thư đến'}
                </p>
              </div>
              {subject.trim().length > 60 && (
                <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                  {subject.trim().length} ký tự
                </span>
              )}
            </div>
            <div className="flex justify-center">
              <iframe
                title="Xem trước email"
                sandbox=""
                className="h-[440px] rounded-lg border border-border/40 bg-white shadow-sm"
                style={{ width: device === 'desktop' ? 600 : 375, maxWidth: '100%' }}
                srcDoc={previewSrc}
              />
            </div>

            <div
              data-email-deliverability-bar
              data-deliverability-status={activeDeliverability.status}
              className="flex flex-col items-center gap-2 pt-0.5 text-xs"
            >
              <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-emerald-500/35 bg-[#0A3D30] px-3 py-1.5 shadow-md">
                {activeDeliverability.checks
                  .filter(
                    (c) =>
                      c.key === 'valid_links' ||
                      c.key === 'alt_text' ||
                      c.key === 'unsubscribe_link' ||
                      !c.passed ||
                      deliverabilityExpanded,
                  )
                  .map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      data-email-check-key={item.key}
                      data-email-check-state={item.passed ? 'pass' : item.severity}
                      title={item.message}
                      onClick={() => setDeliverabilityExpanded((v) => !v)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors',
                        item.passed
                          ? 'text-emerald-200 hover:bg-emerald-500/15'
                          : item.severity === 'warning'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-destructive/30 text-red-200',
                      )}
                    >
                      {item.passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : item.severity === 'warning' ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  ))}

                <span
                  data-email-deliverability-score
                  className={cn(
                    'rounded-full border px-1.5 py-0.5 text-[10px] font-semibold',
                    activeDeliverability.status === 'good'
                      ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                      : activeDeliverability.status === 'warning'
                        ? 'border-amber-400/40 bg-amber-500/20 text-amber-200'
                        : 'border-red-400/40 bg-destructive/30 text-red-200',
                  )}
                >
                  {activeDeliverability.score}đ
                </span>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  data-email-deliverability-ai-btn
                  disabled={checkDeliverability.isPending}
                  onClick={() => void handleAiDeliverabilityCheck()}
                  className="h-6 gap-1 rounded-full px-2 text-[11px] text-primary hover:bg-primary/15"
                >
                  <Sparkles className="h-3 w-3" />
                  {checkDeliverability.isPending ? 'Đang kiểm…' : 'Kiểm tra AI'}
                </Button>
              </div>

              {(deliverabilityExpanded ||
                activeDeliverability.checks.some((c) => !c.passed) ||
                activeDeliverability.suggestions.length > 0) && (
                <div
                  data-email-deliverability-details
                  className="w-full space-y-1 rounded-lg border border-border bg-background/95 p-2.5 text-[11px]"
                >
                  {activeDeliverability.checks
                    .filter((c) => deliverabilityExpanded || !c.passed)
                    .map((c) => (
                      <p
                        key={c.key}
                        className={cn(
                          c.passed
                            ? 'text-emerald-300/90'
                            : c.severity === 'warning'
                              ? 'text-amber-300'
                              : 'text-red-300',
                        )}
                      >
                        • <strong>{c.label}:</strong> {c.message}
                      </p>
                    ))}
                  {activeDeliverability.suggestions.map((s, idx) => (
                    <p key={idx} className="text-muted-foreground">
                      → Gợi ý: {s}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {actionOk && <p className="text-sm text-muted-foreground">{actionOk}</p>}
      {actionError && <p className="text-sm text-destructive">{actionError}</p>}

      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Tạo nội dung bằng AI</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Nhập thông tin chiến dịch để AI tạo trọn bộ Subject, Preheader, Heading, gợi ý Image,
            Text và Button CTA.
          </p>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Tên thương hiệu</Label>
                <Input
                  value={aiBrandName}
                  onChange={(e) => setAiBrandName(e.target.value)}
                  placeholder="Ai Bee Go"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Văn phong</Label>
                <select
                  aria-label="Văn phong mẫu email"
                  value={aiTone}
                  onChange={(e) => setAiTone(e.target.value as EmailAiTone)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {EMAIL_TONE_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Mô tả chiến dịch</Label>
              <Textarea
                rows={4}
                value={aiDescription}
                onChange={(e) => setAiDescription(e.target.value)}
                placeholder="Ví dụ: Ưu đãi 20% phần mềm marketing tự động, mời khách hàng đặt lịch demo 1-1."
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Link đích CTA</Label>
              <Input
                value={aiTargetUrl}
                onChange={(e) => setAiTargetUrl(e.target.value)}
                placeholder="https://aibeego.com"
              />
            </div>
          </div>
          {actionError && aiOpen && <p className="text-sm text-destructive">{actionError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAiOpen(false)}>
              Hủy
            </Button>
            <Button
              type="button"
              data-email-full-ai-submit
              onClick={() => void applyAi()}
              disabled={generate.isPending || aiDescription.trim().length < 3}
            >
              {generate.isPending ? 'Đang tạo…' : 'Tạo nội dung'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={testOpen} onOpenChange={setTestOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gửi Email thử</DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            <Label>Gửi tới</Label>
            <Input
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          {actionError && testOpen && <p className="text-sm text-destructive">{actionError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTestOpen(false)}>
              Hủy
            </Button>
            <Button
              type="button"
              onClick={() => void sendTestEmail()}
              disabled={sendTest.isPending || !testTo.includes('@')}
            >
              {sendTest.isPending ? 'Đang gửi…' : 'Gửi thử'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BlockFields({
  block,
  onChange,
}: {
  block: EmailBlock;
  onChange: (patch: Partial<EmailBlock>) => void;
}) {
  switch (block.type) {
    case 'heading':
      return (
        <Input
          value={block.text}
          onChange={(e) => onChange({ text: e.target.value } as Partial<EmailBlock>)}
        />
      );
    case 'footer':
      return (
        <Textarea
          rows={3}
          value={block.text}
          onChange={(e) => onChange({ text: e.target.value } as Partial<EmailBlock>)}
        />
      );
    case 'text':
      return (
        <Textarea
          rows={4}
          value={block.text}
          onChange={(e) => onChange({ text: e.target.value } as Partial<EmailBlock>)}
        />
      );
    case 'image':
      return (
        <div className="space-y-2">
          {block.imageIdea && (
            <p
              data-email-image-idea={block.id}
              className="rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-xs text-primary"
            >
              Ý tưởng ảnh (AI): {block.imageIdea}
            </p>
          )}
          <Input
            placeholder="URL hình ảnh https://..."
            value={block.src}
            onChange={(e) => onChange({ src: e.target.value } as Partial<EmailBlock>)}
          />
          <Input
            placeholder="Mô tả hình (Alt text)"
            value={block.alt}
            onChange={(e) => onChange({ alt: e.target.value } as Partial<EmailBlock>)}
          />
        </div>
      );
    case 'button':
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            placeholder="Chữ trên nút"
            value={block.label}
            onChange={(e) => onChange({ label: e.target.value } as Partial<EmailBlock>)}
          />
          <Input
            placeholder="https://..."
            value={block.url}
            onChange={(e) => onChange({ url: e.target.value } as Partial<EmailBlock>)}
          />
        </div>
      );
    case 'spacer':
      return (
        <Input
          type="number"
          min={8}
          max={80}
          value={block.height}
          onChange={(e) =>
            onChange({ height: Number(e.target.value) || 24 } as Partial<EmailBlock>)
          }
        />
      );
    case 'social':
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            placeholder="Facebook URL"
            value={block.facebook}
            onChange={(e) => onChange({ facebook: e.target.value } as Partial<EmailBlock>)}
          />
          <Input
            placeholder="Instagram URL"
            value={block.instagram}
            onChange={(e) => onChange({ instagram: e.target.value } as Partial<EmailBlock>)}
          />
          <Input
            placeholder="YouTube URL"
            value={block.youtube}
            onChange={(e) => onChange({ youtube: e.target.value } as Partial<EmailBlock>)}
          />
          <Input
            placeholder="TikTok URL"
            value={block.tiktok}
            onChange={(e) => onChange({ tiktok: e.target.value } as Partial<EmailBlock>)}
          />
        </div>
      );
    default:
      return null;
  }
}
