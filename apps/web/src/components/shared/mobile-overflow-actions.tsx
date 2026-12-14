'use client';

import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

/**
 * Mobile: show the first N actions in one row; rest open from "Thêm" popup.
 * Desktop (lg+): render all actions unchanged — no overflow menu.
 */
export function MobileOverflowActions({
  children,
  mobileVisibleCount = 2,
  moreLabel = 'Thêm',
  className,
  desktopClassName,
  moreButtonClassName,
}: {
  children: ReactNode;
  /** How many actions stay visible on mobile before "Thêm". */
  mobileVisibleCount?: number;
  moreLabel?: string;
  className?: string;
  desktopClassName?: string;
  moreButtonClassName?: string;
}) {
  const items = Children.toArray(children).filter((child) => {
    if (child == null) return false;
    if (typeof child === 'boolean') return false;
    if (typeof child === 'string' && !child.trim()) return false;
    return true;
  });

  if (items.length === 0) return null;

  const needsOverflow = items.length > mobileVisibleCount;
  const visible = needsOverflow ? items.slice(0, mobileVisibleCount) : items;
  const overflow = needsOverflow ? items.slice(mobileVisibleCount) : [];

  return (
    <>
      <div
        className={cn(
          'hidden min-w-0 lg:flex lg:flex-wrap lg:items-center lg:gap-1',
          desktopClassName,
        )}
      >
        {items}
      </div>
      <div
        className={cn(
          'flex min-w-0 max-w-full flex-nowrap items-center gap-1 overflow-visible lg:hidden',
          className,
        )}
      >
        {visible.map((child, i) => (
          <div key={actionKey(child, i)} className="min-w-0 shrink">
            {child}
          </div>
        ))}
        {overflow.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={moreLabel}
                className={cn(
                  'h-10 min-h-10 shrink-0 gap-1 border-white/20 bg-white/10 px-2.5 text-white hover:bg-white/15 hover:text-white',
                  moreButtonClassName,
                )}
              >
                <MoreHorizontal className="h-4 w-4" />
                <span className="text-xs font-medium">{moreLabel}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              side="top"
              className="z-[60] max-h-[min(70vh,28rem)] w-[min(calc(100vw-1.5rem),18rem)] overflow-y-auto border-white/15 bg-[#0A3D30] p-2 text-white"
            >
              <div className="flex flex-col gap-1.5 [&_button]:h-10 [&_button]:w-full [&_button]:justify-start">
                {overflow.map((child, i) => (
                  <div key={actionKey(child, i + mobileVisibleCount)}>{child}</div>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </>
  );
}

function actionKey(child: ReactNode, index: number): string {
  if (isValidElement(child) && (child as ReactElement).key != null) {
    return String((child as ReactElement).key);
  }
  return `action-${index}`;
}
