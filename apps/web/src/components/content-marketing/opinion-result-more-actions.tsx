'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** Opinion-only disclosure. Keep action components mounted so their drawers survive closing. */
export function OpinionResultMoreActions({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pendingDialog = useRef(false);
  const dialogObserver = useRef<MutationObserver | null>(null);
  const panelId = useId();
  const cancelClose = () => clearTimeout(timer.current);
  const close = (restoreFocus = false) => {
    cancelClose();
    setOpen(false);
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  };
  const items = () =>
    Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || []);

  useEffect(() => {
    if (!enabled) setOpen(false);
  }, [enabled]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      dialogObserver.current?.disconnect();
    },
    [],
  );
  useEffect(() => {
    if (!enabled || !open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [enabled, open]);

  if (!enabled) return <>{children}</>;

  return (
    <div
      ref={root}
      className="relative min-w-0"
      data-testid="opinion-more-actions"
      onPointerEnter={(event) => {
        cancelClose();
        if (event.pointerType === 'mouse') timer.current = setTimeout(() => setOpen(true), 80);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'mouse') return;
        cancelClose();
        timer.current = setTimeout(() => {
          if (!panel.current?.contains(document.activeElement)) setOpen(false);
        }, 180);
      }}
      onBlurCapture={(event) => {
        if (
          root.current?.contains(event.target) &&
          !root.current.contains(event.relatedTarget as Node)
        )
          close();
      }}
      onFocusCapture={(event) => {
        // Portalled drawers bubble through React, but sit outside this DOM disclosure.
        // Some shared drawers have no DialogTrigger to restore focus to on close.
        if (!pendingDialog.current || root.current?.contains(event.target)) return;
        const dialog = (event.target as HTMLElement).closest('[role="dialog"]');
        if (!dialog) return;
        pendingDialog.current = false;
        dialogObserver.current?.disconnect();
        dialogObserver.current = new MutationObserver(() => {
          if (dialog.isConnected && dialog.getAttribute('data-state') !== 'closed') return;
          dialogObserver.current?.disconnect();
          requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
        });
        dialogObserver.current.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['data-state'],
        });
      }}
      onKeyDown={(event) => {
        if (!open || !root.current?.contains(event.target as Node)) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close(true);
          return;
        }
        const buttons = items();
        if (!buttons.length) return;
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? buttons.length - 1
              : event.key === 'ArrowDown'
                ? (index + 1) % buttons.length
                : event.key === 'ArrowUp'
                  ? index < 0
                    ? buttons.length - 1
                    : (index - 1 + buttons.length) % buttons.length
                  : null;
        if (next != null) {
          event.preventDefault();
          buttons[next]?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label="Thao tác khác"
        title="Thao tác khác"
        aria-expanded={open}
        aria-controls={panelId}
        data-testid="opinion-more-trigger"
        className="inline-flex h-full min-h-10 w-full items-center justify-center rounded-md border border-[#0A3D30] bg-[#0A3D30] text-white transition hover:bg-[#0c4a3a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E073]"
        onClick={() => {
          cancelClose();
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (!open && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(true);
            requestAnimationFrame(() => {
              const buttons = items();
              buttons[event.key === 'ArrowUp' ? buttons.length - 1 : 0]?.focus();
            });
          }
        }}
      >
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        ref={panel}
        id={panelId}
        hidden={!open}
        role="group"
        aria-label="Thao tác khác cho kết quả chính kiến"
        data-testid="opinion-more-panel"
        className="absolute right-0 top-full z-50 w-56 max-w-[calc(100vw-1.5rem)] pt-2"
        onClickCapture={(event) => {
          // Focus the disclosure before a nested drawer mounts, giving it a visible return target.
          if (!panel.current?.contains(event.target as Node)) return;
          const button = (event.target as Element).closest('button');
          if (button && !button.disabled) {
            pendingDialog.current = true;
            close(true);
          }
        }}
      >
        <div className="flex flex-col gap-1 rounded-lg border border-[#285244] bg-[#0A3D30] p-2 shadow-xl [&>button]:w-full [&>button]:justify-start [&>div>button]:w-full [&>div>button]:justify-start [&>div]:w-full">
          {children}
        </div>
      </div>
    </div>
  );
}
