'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Maximize2, Minimize2 } from 'lucide-react';
import type { SeoScoreResult } from './types';

export function ContentEditor({
  value,
  onChange,
  stats,
  autosaveLabel,
  isWriting,
  writeProgress = 0,
  writeMessage,
  onStopWrite,
}: {
  value: string;
  onChange: (html: string) => void;
  stats: SeoScoreResult['stats'];
  autosaveLabel: string;
  isWriting: boolean;
  writeProgress?: number;
  writeMessage: string;
  onStopWrite: () => void;
}) {
  const [mode, setMode] = useState<'visual' | 'code'>('visual');
  const [fullscreen, setFullscreen] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const initializedNodeRef = useRef<HTMLDivElement | null>(null);
  const lastExternalValue = useRef<string>(value);

  useEffect(() => {
    const el = editorRef.current;
    if (!el || mode !== 'visual') return;
    const isFreshNode = initializedNodeRef.current !== el;
    const normalized = value || '';
    if (isFreshNode || (value !== lastExternalValue.current && el.innerHTML !== normalized)) {
      el.innerHTML = normalized;
    }
    initializedNodeRef.current = el;
    lastExternalValue.current = value;
  }, [value, mode, fullscreen]);

  useEffect(() => {
    if (!fullscreen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setFullscreen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen]);

  function execCmd(command: string, arg?: string) {
    if (mode !== 'visual') return;
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    if (editorRef.current) {
      const next = editorRef.current.innerHTML;
      lastExternalValue.current = next;
      onChange(next);
    }
  }

  function insertLink() {
    const url = window.prompt('Nhập URL liên kết:', 'https://');
    if (!url) return;
    execCmd('createLink', url);
  }

  function insertTable() {
    const html =
      '<table style="width:100%;border-collapse:collapse;margin:12px 0;"><thead><tr><th style="border:1px solid #cbd5e1;padding:8px;background:#f8fafc;">Tiêu chí</th><th style="border:1px solid #cbd5e1;padding:8px;background:#f8fafc;">Chi tiết</th></tr></thead><tbody><tr><td style="border:1px solid #cbd5e1;padding:8px;">Mục 1</td><td style="border:1px solid #cbd5e1;padding:8px;">Mô tả</td></tr></tbody></table><p></p>';
    execCmd('insertHTML', html);
  }

  const pagesCount = stats.words > 0 ? Math.max(1, Math.ceil(stats.words / 350)) : 0;

  const editorBody = (
    <div
      className={`rounded-xl border border-white/10 bg-[#0b1220] p-3 ${
        fullscreen ? 'flex flex-1 min-h-0 flex-col' : ''
      }`}
    >
      {/* Status top row */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div>
          Từ: <strong className="text-white">{stats.words}</strong> · Ký tự:{' '}
          <strong className="text-white">{stats.chars}</strong>
        </div>
        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          {autosaveLabel}
        </span>
      </div>

      {/* Stats Grid */}
      <div className={fullscreen ? 'mt-1.5 shrink-0' : 'mt-2.5'}>
        {!fullscreen && (
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-300">
            THỐNG KÊ NỘI DUNG{' '}
            <span className="font-normal normal-case text-slate-400">
              · cập nhật tự động khi bạn sửa editor
            </span>
          </p>
        )}
        <div className={`${fullscreen ? '' : 'mt-2 '}grid grid-cols-2 gap-2 sm:grid-cols-5`}>
          {[
            ['SỐ TỪ', stats.words],
            ['KÝ TỰ', stats.chars],
            ['SỐ CÂU', stats.sentences],
            ['ĐOẠN VĂN', stats.paragraphs],
            ['SỐ TRANG', pagesCount],
          ].map(([k, v]) => (
            <div
              key={k}
              className={`rounded-xl border border-white/10 bg-[#11192b] px-3 text-center ${
                fullscreen ? 'py-1.5' : 'py-2'
              }`}
            >
              <div className="text-[10px] font-bold uppercase text-slate-400">{k}</div>
              <div className="mt-0.5 text-base font-extrabold text-white">{v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* WordPress-like Toolbar */}
      <div
        className={`rounded-xl border border-white/10 bg-[#11192b] p-2 ${
          fullscreen ? 'mt-2 flex flex-1 min-h-0 flex-col' : 'mt-3'
        }`}
      >
        <div className="flex shrink-0 flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setMode('visual')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
              mode === 'visual'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            Visual
          </button>
          <button
            type="button"
            onClick={() => setMode('code')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
              mode === 'code'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            Code
          </button>

          <select
            aria-label="Định dạng đoạn"
            defaultValue="p"
            onChange={(e) => {
              execCmd('formatBlock', e.target.value.toUpperCase());
              e.target.value = 'p';
            }}
            className="h-7 rounded-md border border-white/10 bg-[#0b1220] px-2 text-xs text-white outline-none"
          >
            <option value="p">Paragraph</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
            <option value="h4">Heading 4</option>
            <option value="blockquote">Blockquote</option>
          </select>

          {[
            { label: 'B', title: 'In đậm', onClick: () => execCmd('bold'), bold: true },
            { label: 'I', title: 'In nghiêng', onClick: () => execCmd('italic'), italic: true },
            { label: 'U', title: 'Gạch chân', onClick: () => execCmd('underline') },
            {
              label: '❝ Quote',
              title: 'Trích dẫn',
              onClick: () => execCmd('formatBlock', 'BLOCKQUOTE'),
            },
            { label: 'H2', title: 'Heading 2', onClick: () => execCmd('formatBlock', 'H2') },
            { label: 'H3', title: 'Heading 3', onClick: () => execCmd('formatBlock', 'H3') },
            { label: '• List', title: 'Danh sách', onClick: () => execCmd('insertUnorderedList') },
            {
              label: '1. List',
              title: 'Danh sách số',
              onClick: () => execCmd('insertOrderedList'),
            },
            { label: '⇤', title: 'Căn trái', onClick: () => execCmd('justifyLeft') },
            { label: '≡', title: 'Căn giữa', onClick: () => execCmd('justifyCenter') },
            { label: '⇥', title: 'Căn phải', onClick: () => execCmd('justifyRight') },
            { label: '↶', title: 'Hoàn tác', onClick: () => execCmd('undo') },
            { label: '↷', title: 'Làm lại', onClick: () => execCmd('redo') },
            { label: '🔗 Link', title: 'Chèn link', onClick: insertLink },
            { label: '— HR', title: 'Đường kẻ', onClick: () => execCmd('insertHorizontalRule') },
            { label: 'Table', title: 'Chèn bảng', onClick: insertTable },
            { label: 'Tx', title: 'Xóa định dạng', onClick: () => execCmd('removeFormat') },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              title={btn.title}
              onClick={btn.onClick}
              className={`rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-xs text-slate-200 hover:bg-white/15 ${
                btn.bold ? 'font-bold' : ''
              } ${btn.italic ? 'italic' : ''}`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Xem Lớn bar */}
        <div className="mt-2 flex shrink-0 items-center justify-between gap-2">
          {isWriting ? (
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <span className="inline-block h-2 w-2 animate-ping rounded-full bg-[#00e676]" />
              <span>{writeMessage || 'Đang viết bài...'}</span>
              <button
                type="button"
                onClick={onStopWrite}
                className="rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-500/25"
              >
                Dừng viết
              </button>
            </div>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00e676] px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110"
          >
            {fullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            {fullscreen ? 'Thu nhỏ' : 'Xem Lớn'}
          </button>
        </div>

        {/* White Visual / HTML Code Canvas */}
        <div className={`relative mt-2 ${fullscreen ? 'flex flex-1 min-h-0 flex-col' : ''}`}>
          {isWriting && (
            <div
              role="status"
              aria-live="polite"
              data-ca-editor-loading="1"
              className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-lg bg-slate-950/75 px-6 text-center backdrop-blur-[2px]"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#00e676]/40 bg-emerald-950/85 shadow-lg shadow-emerald-500/20">
                <Loader2 className="h-9 w-9 animate-spin text-[#00e676]" aria-hidden />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  AI đang viết bài SEO ({writeProgress}%)...
                </p>
                <p className="max-w-md text-xs text-emerald-200/90">
                  {writeMessage || 'Đang tổng hợp nội dung chuẩn SEO...'}
                </p>
              </div>
              <button
                type="button"
                onClick={onStopWrite}
                className="mt-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
              >
                Dừng viết
              </button>
            </div>
          )}
          {mode === 'visual' ? (
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              aria-label="Content editor"
              onInput={(e) => {
                const html = e.currentTarget.innerHTML;
                lastExternalValue.current = html;
                onChange(html);
              }}
              className={`prose prose-sm max-w-none overflow-y-auto rounded-lg bg-white p-5 text-slate-900 outline-none focus:ring-2 focus:ring-[#00e676] [&_h2]:mt-5 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-emerald-700 [&_a]:underline [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-lg ${
                fullscreen ? 'flex-1 min-h-0' : 'min-h-[520px] max-h-[780px]'
              }`}
            />
          ) : (
            <textarea
              value={value}
              onChange={(e) => {
                lastExternalValue.current = e.target.value;
                onChange(e.target.value);
              }}
              spellCheck={false}
              className={`w-full overflow-y-auto rounded-lg border border-white/15 bg-[#070d19] p-4 font-mono text-xs text-emerald-200 outline-none focus:border-[#00e676] ${
                fullscreen ? 'flex-1 min-h-0 resize-none' : 'min-h-[520px]'
              }`}
            />
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-ca-fullscreen={fullscreen ? '1' : '0'}
      className={
        fullscreen
          ? 'fixed inset-0 z-[95] flex flex-col overflow-hidden bg-black/85 p-2.5 sm:p-4'
          : ''
      }
    >
      <div className={fullscreen ? 'mx-auto flex w-full max-w-7xl flex-1 min-h-0 flex-col' : ''}>
        {editorBody}
      </div>
    </div>
  );
}
