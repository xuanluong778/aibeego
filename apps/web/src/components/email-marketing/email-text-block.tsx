'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Check,
  ImagePlus,
  Italic,
  Link2,
  List,
  Sparkles,
  Underline,
  Wand2,
} from 'lucide-react';
import {
  EMAIL_QUICK_ACTION_OPTIONS,
  EMAIL_TONE_OPTIONS,
  type EmailAiTone,
  type EmailQuickAction,
  type EmailTextLength,
  type EmailTextVariant,
} from '@marketingspa/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useRewriteEmailText, useSuggestEmailText } from '@/hooks/use-email-marketing';
import {
  MERGE_TAGS,
  applyTextBlockHtml,
  formatSuggestedVariantForBlock,
  insertImageIntoEmailHtml,
  insertLinkIntoEmailHtml,
  insertVariableIntoEmailHtml,
  plainTextToEmailHtml,
  type EmailBlock,
} from '@/lib/email-editor';

type TextBlock = Extract<EmailBlock, { type: 'text' }>;

export function EmailTextBlock({
  block,
  subject,
  previewText,
  suggestOpen,
  onChange,
  onAppliedVariant,
}: {
  block: TextBlock;
  subject: string;
  previewText: string;
  suggestOpen: boolean;
  onChange: (patch: { text: string; html?: string }) => void;
  onAppliedVariant?: (msg: string) => void;
}) {
  const suggest = useSuggestEmailText();
  const rewrite = useRewriteEmailText();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const lastHtmlRef = useRef<string>('');

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('https://');

  const [imgOpen, setImgOpen] = useState(false);
  const [imgUrl, setImgUrl] = useState('https://');
  const [imgAlt, setImgAlt] = useState('');

  const [varMenuOpen, setVarMenuOpen] = useState(false);

  const [brandName, setBrandName] = useState('Ai Bee Go');
  const [tone, setTone] = useState<EmailAiTone>('professional');
  const [description, setDescription] = useState('');
  const [length, setLength] = useState<EmailTextLength>('short');
  const [ctaGoal, setCtaGoal] = useState('');
  const [keepVariables, setKeepVariables] = useState(true);
  const [variants, setVariants] = useState<EmailTextVariant[]>([]);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [appliedId, setAppliedId] = useState<number | null>(null);
  const [activeAction, setActiveAction] = useState<EmailQuickAction | null>(null);
  const [rewriteNote, setRewriteNote] = useState<string | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  const currentHtml = block.html?.trim() ? block.html : plainTextToEmailHtml(block.text);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (lastHtmlRef.current !== currentHtml && el.innerHTML !== currentHtml) {
      el.innerHTML = currentHtml;
      lastHtmlRef.current = currentHtml;
    }
  }, [currentHtml]);

  function saveSelection() {
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }

  function restoreSelection() {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (
      sel &&
      savedRangeRef.current &&
      el.contains(savedRangeRef.current.commonAncestorContainer)
    ) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  }

  function syncFromDom() {
    const el = editorRef.current;
    if (!el) return;
    const next = applyTextBlockHtml(el.innerHTML);
    lastHtmlRef.current = next.html;
    onChange(next);
  }

  function execFormat(command: 'bold' | 'italic' | 'underline' | 'insertUnorderedList') {
    restoreSelection();
    if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      document.execCommand(command, false);
    }
    syncFromDom();
  }

  function handleInsertVariable(tagKey: string) {
    const token = `{{${tagKey}}}`;
    const el = editorRef.current;
    if (el && savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
      restoreSelection();
      if (typeof document.execCommand === 'function') {
        document.execCommand('insertText', false, token);
      }
      syncFromDom();
    } else {
      const next = insertVariableIntoEmailHtml(currentHtml, tagKey);
      lastHtmlRef.current = next.html;
      if (el) el.innerHTML = next.html;
      onChange(next);
    }
    setVarMenuOpen(false);
  }

  function handleInsertLink() {
    if (!linkUrl.trim() || linkUrl.trim() === 'https://') return;
    const next = insertLinkIntoEmailHtml(currentHtml, linkLabel.trim() || 'xem chi tiết', linkUrl);
    lastHtmlRef.current = next.html;
    if (editorRef.current) editorRef.current.innerHTML = next.html;
    onChange(next);
    setLinkLabel('');
    setLinkUrl('https://');
    setLinkOpen(false);
  }

  function handleInsertImage() {
    if (!imgUrl.trim() || imgUrl.trim() === 'https://') return;
    const next = insertImageIntoEmailHtml(currentHtml, imgUrl, imgAlt);
    lastHtmlRef.current = next.html;
    if (editorRef.current) editorRef.current.innerHTML = next.html;
    onChange(next);
    setImgUrl('https://');
    setImgAlt('');
    setImgOpen(false);
  }

  async function handleGenerateSuggest() {
    setAiError(null);
    setAppliedId(null);
    try {
      const res = await suggest.mutateAsync({
        brandName: brandName.trim() || 'Ai Bee Go',
        tone,
        description: description.trim(),
        length,
        ctaGoal: ctaGoal.trim() || undefined,
        keepVariables,
        subject: subject.trim() || undefined,
        preheader: previewText.trim() || undefined,
      });
      setVariants(res.variants);
    } catch (err) {
      if (err instanceof ApiError || err instanceof Error) {
        setAiError(err.message);
      } else {
        setAiError('Không thể tạo gợi ý AI lúc này.');
      }
    }
  }

  function handleApplyVariant(variant: EmailTextVariant) {
    const formatted = formatSuggestedVariantForBlock(variant);
    lastHtmlRef.current = formatted.html;
    if (editorRef.current) {
      editorRef.current.innerHTML = formatted.html;
    }
    onChange(formatted);
    setAppliedId(variant.id);
    setRewriteNote(null);
    onAppliedVariant?.(`Đã áp dụng phương án "${variant.angle}" vào khối TEXT.`);
  }

  async function handleQuickRewrite(action: EmailQuickAction) {
    if (!block.text.trim() && !currentHtml.trim()) return;
    setRewriteError(null);
    setRewriteNote(null);
    setActiveAction(action);
    try {
      const res = await rewrite.mutateAsync({
        currentText: currentHtml,
        action,
        tone,
      });
      const next = applyTextBlockHtml(res.updatedText);
      lastHtmlRef.current = next.html;
      if (editorRef.current) {
        editorRef.current.innerHTML = next.html;
      }
      onChange(next);
      setRewriteNote(res.changeNote);
      onAppliedVariant?.(res.changeNote);
    } catch (err) {
      if (err instanceof ApiError || err instanceof Error) {
        setRewriteError(err.message);
      } else {
        setRewriteError('Không thể chỉnh sửa nhanh nội dung lúc này.');
      }
    } finally {
      setActiveAction(null);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="overflow-hidden rounded-md border border-border bg-background/50">
        <div className="flex flex-wrap items-center gap-1 border-b border-border bg-secondary/40 px-2 py-1.5">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-foreground hover:bg-accent"
            title="In đậm"
            aria-label="In đậm"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('bold')}
          >
            <Bold className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-foreground hover:bg-accent"
            title="In nghiêng"
            aria-label="In nghiêng"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('italic')}
          >
            <Italic className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-foreground hover:bg-accent"
            title="Gạch chân"
            aria-label="Gạch chân"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('underline')}
          >
            <Underline className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-foreground hover:bg-accent"
            title="Danh sách"
            aria-label="Danh sách"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('insertUnorderedList')}
          >
            <List className="h-3.5 w-3.5" />
          </Button>

          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

          <Button
            type="button"
            size="sm"
            variant={linkOpen ? 'secondary' : 'ghost'}
            className="h-7 gap-1 px-2 text-xs text-foreground"
            onClick={() => {
              setImgOpen(false);
              setVarMenuOpen(false);
              setLinkOpen((o) => !o);
            }}
          >
            <Link2 className="h-3.5 w-3.5" /> Chèn link
          </Button>
          <Button
            type="button"
            size="sm"
            variant={imgOpen ? 'secondary' : 'ghost'}
            className="h-7 gap-1 px-2 text-xs text-foreground"
            onClick={() => {
              setLinkOpen(false);
              setVarMenuOpen(false);
              setImgOpen((o) => !o);
            }}
          >
            <ImagePlus className="h-3.5 w-3.5" /> Chèn ảnh
          </Button>

          <div className="relative">
            <Button
              type="button"
              size="sm"
              variant={varMenuOpen ? 'secondary' : 'ghost'}
              className="h-7 px-2 font-mono text-xs text-foreground"
              aria-label="Chèn biến cá nhân hóa"
              onClick={() => {
                setLinkOpen(false);
                setImgOpen(false);
                setVarMenuOpen((o) => !o);
              }}
            >
              {'{x}'}
            </Button>
            {varMenuOpen && (
              <div className="absolute left-0 top-full z-20 mt-1 w-44 rounded-md border border-border bg-popover p-1 shadow-lg">
                {MERGE_TAGS.map((tag) => (
                  <button
                    key={tag.key}
                    type="button"
                    className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-popover-foreground hover:bg-accent"
                    onClick={() => handleInsertVariable(tag.key)}
                  >
                    <span>{tag.label}</span>
                    <code className="text-primary">{`{{${tag.key}}}`}</code>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {linkOpen && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-secondary/20 p-2">
            <Input
              className="h-8 flex-1 min-w-[130px] text-xs"
              placeholder="Chữ hiển thị (vd: xem chi tiết)"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
            />
            <Input
              className="h-8 flex-1 min-w-[160px] text-xs"
              placeholder="https://..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
            />
            <Button type="button" size="sm" className="h-8 text-xs" onClick={handleInsertLink}>
              Chèn
            </Button>
          </div>
        )}

        {imgOpen && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-secondary/20 p-2">
            <Input
              className="h-8 flex-1 min-w-[160px] text-xs"
              placeholder="URL ảnh https://..."
              value={imgUrl}
              onChange={(e) => setImgUrl(e.target.value)}
            />
            <Input
              className="h-8 flex-1 min-w-[130px] text-xs"
              placeholder="Mô tả ảnh (Alt text)"
              value={imgAlt}
              onChange={(e) => setImgAlt(e.target.value)}
            />
            <Button type="button" size="sm" className="h-8 text-xs" onClick={handleInsertImage}>
              Chèn
            </Button>
          </div>
        )}

        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Nội dung khối văn bản"
          data-email-text-editor={block.id}
          onInput={syncFromDom}
          onBlur={() => {
            saveSelection();
            syncFromDom();
          }}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          className={cn(
            'min-h-[108px] w-full bg-input/60 px-3 py-2 text-sm leading-relaxed text-foreground focus:outline-none',
            '[&_a]:text-sky-400 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5',
          )}
        />

        <div className="flex flex-wrap items-center gap-1 border-t border-border/70 bg-secondary/20 px-2.5 py-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <Wand2 className="h-3 w-3 text-primary" />
            Chỉnh nhanh:
          </span>
          {EMAIL_QUICK_ACTION_OPTIONS.map((item) => {
            const busy = rewrite.isPending && activeAction === item.value;
            return (
              <Button
                key={item.value}
                type="button"
                size="sm"
                variant="outline"
                data-email-quick-action={item.value}
                disabled={rewrite.isPending || !block.text.trim()}
                onClick={() => void handleQuickRewrite(item.value)}
                className="h-6 rounded-full border-border/70 bg-background/50 px-2 text-[11px] text-foreground hover:border-primary/60 hover:bg-primary/10 hover:text-primary"
              >
                {busy ? 'Đang xử lý…' : item.label}
              </Button>
            );
          })}
        </div>
        {(rewriteNote || rewriteError) && (
          <div className="border-t border-border/60 bg-background/50 px-2.5 py-1.5">
            {rewriteNote && (
              <p data-email-rewrite-note className="text-[11px] text-emerald-300">
                {rewriteNote}
              </p>
            )}
            {rewriteError && <p className="text-[11px] text-destructive">{rewriteError}</p>}
          </div>
        )}
      </div>

      {suggestOpen && (
        <div
          data-email-ai-panel={block.id}
          className="space-y-2.5 rounded-lg border border-border/90 bg-secondary/25 p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Gợi ý AI</span>
            </div>
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              className="text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              {advancedOpen ? 'Ẩn tùy chọn thêm' : 'Tùy chỉnh độ dài & CTA'}
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-12">
            <div className="space-y-1 sm:col-span-3">
              <Label className="text-xs text-muted-foreground">Tên thương hiệu</Label>
              <Input
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Ai Bee Go"
                className="h-9 bg-background/70 text-sm"
              />
            </div>
            <div className="space-y-1 sm:col-span-3">
              <Label className="text-xs text-muted-foreground">Văn phong</Label>
              <select
                aria-label="Văn phong"
                value={tone}
                onChange={(e) => setTone(e.target.value as EmailAiTone)}
                className="h-9 w-full rounded-md border border-input bg-background/70 px-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {EMAIL_TONE_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 sm:col-span-6">
              <Label className="text-xs text-muted-foreground">Mô tả ngắn</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Giới thiệu phần mềm marketing tự động, mời đặt lịch demo"
                className="min-h-[54px] bg-background/70 text-sm"
              />
            </div>
          </div>

          {advancedOpen && (
            <div className="grid gap-2.5 sm:grid-cols-12">
              <div className="space-y-1 sm:col-span-4">
                <Label className="text-xs text-muted-foreground">Độ dài</Label>
                <select
                  aria-label="Độ dài"
                  value={length}
                  onChange={(e) => setLength(e.target.value as EmailTextLength)}
                  className="h-9 w-full rounded-md border border-input bg-background/70 px-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="short">Ngắn (2–3 câu)</option>
                  <option value="medium">Vừa (4–5 câu)</option>
                  <option value="detailed">Chi tiết (+ bullet)</option>
                </select>
              </div>
              <div className="space-y-1 sm:col-span-8">
                <Label className="text-xs text-muted-foreground">Mục tiêu CTA (tùy chọn)</Label>
                <Input
                  value={ctaGoal}
                  onChange={(e) => setCtaGoal(e.target.value)}
                  placeholder="Ví dụ: Đặt lịch demo, tải bảng giá, đăng ký ưu đãi"
                  className="h-9 bg-background/70 text-sm"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={keepVariables}
                onChange={(e) => setKeepVariables(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span>Giữ nguyên biến</span>
            </label>
            <Button
              type="button"
              size="sm"
              disabled={suggest.isPending || description.trim().length < 3}
              onClick={() => void handleGenerateSuggest()}
              className="bg-primary font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {suggest.isPending ? 'Đang tạo…' : 'Tạo nội dung'}
            </Button>
          </div>

          {aiError && <p className="text-xs text-destructive">{aiError}</p>}

          {variants.length > 0 && (
            <div className="space-y-2 border-t border-border pt-2.5">
              <p className="text-xs font-medium text-muted-foreground">
                3 phương án gợi ý — chọn phương án để áp dụng vào khối TEXT:
              </p>
              <div className="space-y-2">
                {variants.map((v) => (
                  <div
                    key={v.id}
                    data-email-ai-variant={v.id}
                    className="rounded-md border border-border bg-card/60 p-2.5 text-xs"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded bg-primary/15 px-2 py-0.5 font-medium text-primary">
                        #{v.id} · {v.angle}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant={appliedId === v.id ? 'default' : 'outline'}
                        className="h-7 gap-1 px-2.5 text-xs"
                        onClick={() => handleApplyVariant(v)}
                      >
                        {appliedId === v.id && <Check className="h-3 w-3" />}
                        Áp dụng
                      </Button>
                    </div>
                    <p className="whitespace-pre-line text-foreground/90">{v.text}</p>
                    {v.suggestedLinkText && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Từ neo link gợi ý:{' '}
                        <span className="text-sky-400 underline">{v.suggestedLinkText}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
