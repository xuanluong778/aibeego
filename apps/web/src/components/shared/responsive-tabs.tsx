'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export type ResponsiveTabItem = {
  value: string;
  label: string;
  badge?: ReactNode;
  disabled?: boolean;
  testId?: string;
};

type ResponsiveTabBarProps = {
  items: readonly ResponsiveTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  variant?: 'muted' | 'dark';
  moreLabel?: string;
  mobileLayout?: 'auto' | 'grid' | 'overflow';
  className?: string;
  triggerClassName?: string;
  dropdownContentClassName?: string;
  ariaLabel?: string;
};

/**
 * Responsive tab bar without horizontal scrollbars:
 * - For <= 5 tabs on mobile (< 640px), renders a balanced multi-column grid so all core tabs stay visible.
 * - For 6+ tabs (or tight desktop/tablet widths), collapses overflow items into a clear "Khác (+N) ▾" menu.
 */
export function ResponsiveTabBar({
  items,
  value,
  onValueChange,
  variant = 'muted',
  moreLabel = 'Khác',
  mobileLayout = 'auto',
  className,
  triggerClassName,
  dropdownContentClassName,
  ariaLabel = 'Điều hướng mục',
}: ResponsiveTabBarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureItemRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const measureMoreRef = useRef<HTMLSpanElement>(null);
  const [visibleCount, setVisibleCount] = useState<number>(items.length);

  const supportsMobileGrid =
    mobileLayout === 'grid' || (mobileLayout === 'auto' && items.length > 0 && items.length <= 5);

  const recompute = useCallback(() => {
    const container = containerRef.current;
    if (!container || items.length === 0) return;
    if (
      supportsMobileGrid &&
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 639px)').matches
    ) {
      setVisibleCount(items.length);
      return;
    }
    const containerWidth = container.clientWidth;
    if (containerWidth <= 0) return;

    const gap = 4;
    const paddingReserve = 16;
    const moreReserve = (measureMoreRef.current?.offsetWidth || 96) + gap;
    const widths = items.map((_, i) => measureItemRefs.current[i]?.offsetWidth || 96);

    const totalAll =
      widths.reduce((acc, w) => acc + w, 0) + Math.max(0, items.length - 1) * gap + paddingReserve;

    if (totalAll <= containerWidth) {
      setVisibleCount(items.length);
      return;
    }

    const activeOverflowItem = items.find((item) => item.value === value);
    // Reserve space for the dropdown button (including potential active label inside it).
    const activeExtra = activeOverflowItem
      ? Math.max(moreReserve, (widths[items.indexOf(activeOverflowItem)] || 96) + 28)
      : moreReserve;

    let used = paddingReserve;
    let count = 0;
    const budget = Math.max(80, containerWidth - activeExtra);
    for (let i = 0; i < widths.length; i++) {
      const nextCost = (count > 0 ? gap : 0) + widths[i]!;
      if (used + nextCost <= budget) {
        used += nextCost;
        count += 1;
      } else {
        break;
      }
    }
    setVisibleCount(Math.max(1, Math.min(items.length, count)));
  }, [items, supportsMobileGrid, value]);

  useLayoutEffect(() => {
    recompute();
  }, [recompute]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recompute) : null;
    ro?.observe(el);
    window.addEventListener('resize', recompute);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', recompute);
    };
  }, [recompute]);

  const visibleItems = items.slice(0, visibleCount);
  const overflowItems = items.slice(visibleCount);
  const activeInOverflow = overflowItems.find((item) => item.value === value);

  const isDark = variant === 'dark';

  const baseTabStyle = isDark
    ? 'inline-flex h-9 min-h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-all sm:px-3 sm:text-sm data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-black data-[state=inactive]:text-white/80 data-[state=inactive]:hover:bg-white/10 data-[state=inactive]:hover:text-white'
    : 'inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 sm:px-3 sm:text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm';

  const mobileGridContainerClass = supportsMobileGrid
    ? items.length <= 1
      ? 'grid grid-cols-1 gap-1 sm:flex sm:items-center'
      : items.length === 2
        ? 'grid grid-cols-2 gap-1 sm:flex sm:items-center'
        : items.length === 3
          ? 'grid grid-cols-3 gap-1 sm:flex sm:items-center'
          : items.length === 4
            ? 'grid grid-cols-2 gap-1.5 sm:flex sm:items-center sm:gap-1'
            : 'grid grid-cols-6 gap-1.5 sm:flex sm:items-center sm:gap-1'
    : 'flex items-center gap-1';

  const mobileGridButtonClass = (index: number) => {
    if (!supportsMobileGrid) return '';
    const spanClass = items.length === 5 ? (index < 3 ? 'col-span-2' : 'col-span-3') : '';
    const surfaceClass = isDark
      ? 'data-[state=inactive]:bg-white/[0.06] sm:data-[state=inactive]:bg-transparent'
      : 'data-[state=inactive]:bg-background/45 sm:data-[state=inactive]:bg-transparent';
    return cn(
      spanClass,
      surfaceClass,
      'w-full min-w-0 h-auto min-h-9 px-2 py-1.5 text-[11px] leading-tight whitespace-normal text-center sm:w-auto sm:shrink-0 sm:h-9 sm:py-0 sm:px-3 sm:text-sm sm:whitespace-nowrap',
    );
  };

  const overflowTriggerText = activeInOverflow
    ? activeInOverflow.label
    : `${moreLabel} (+${overflowItems.length})`;

  return (
    <div
      ref={containerRef}
      role="tablist"
      data-responsive-tabs-bar=""
      aria-label={ariaLabel}
      className={cn(
        'relative w-full min-w-0 overflow-hidden',
        mobileGridContainerClass,
        isDark
          ? 'bg-transparent p-2 text-white'
          : 'min-h-10 rounded-md bg-muted p-1 text-muted-foreground',
        className,
      )}
    >
      {/* Hidden offscreen measurer matching single-row desktop/overflow button geometry */}
      <div
        aria-hidden
        className="pointer-events-none invisible absolute left-0 top-0 -z-10 h-0 w-full overflow-hidden"
      >
        <div className="inline-flex items-center gap-1 whitespace-nowrap">
          {items.map((item, i) => (
            <span
              key={item.value}
              ref={(node) => {
                measureItemRefs.current[i] = node;
              }}
              className={cn(baseTabStyle, triggerClassName)}
            >
              <span>{item.label}</span>
              {item.badge}
            </span>
          ))}
          <span ref={measureMoreRef} className={cn(baseTabStyle, triggerClassName)}>
            <span>{`${moreLabel} (+${items.length})`}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      {visibleItems.map((item, idx) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            disabled={item.disabled}
            data-testid={item.testId}
            aria-selected={active}
            data-state={active ? 'active' : 'inactive'}
            onClick={() => onValueChange(item.value)}
            className={cn(baseTabStyle, mobileGridButtonClass(idx), triggerClassName)}
          >
            <span>{item.label}</span>
            {item.badge}
          </button>
        );
      })}

      {overflowItems.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              role="tab"
              aria-selected={Boolean(activeInOverflow)}
              data-state={activeInOverflow ? 'active' : 'inactive'}
              aria-label={overflowTriggerText}
              className={cn(
                baseTabStyle,
                supportsMobileGrid ? 'hidden sm:inline-flex' : '',
                'ml-auto border',
                isDark
                  ? activeInOverflow
                    ? 'border-white bg-white font-semibold text-black'
                    : 'border-white/20 bg-white/10 text-orange-200 hover:bg-white/20'
                  : activeInOverflow
                    ? 'border-border bg-background text-foreground shadow-sm'
                    : 'border-border/60 bg-background/50 text-foreground hover:bg-background',
                triggerClassName,
              )}
            >
              <span className="max-w-[11rem] truncate">{overflowTriggerText}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className={cn(
              'z-[80] min-w-[12rem] max-w-[min(calc(100vw-1.5rem),18rem)]',
              isDark && 'border-white/15 bg-[#0A3D30] text-white',
              dropdownContentClassName,
            )}
          >
            {overflowItems.map((item) => {
              const active = item.value === value;
              return (
                <DropdownMenuItem
                  key={item.value}
                  disabled={item.disabled}
                  data-testid={item.testId}
                  onSelect={() => onValueChange(item.value)}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center justify-between gap-2',
                    isDark &&
                      'text-white/90 focus:bg-white/15 focus:text-white data-[highlighted]:bg-white/15 data-[highlighted]:text-white',
                    active && (isDark ? 'bg-white/15 font-semibold text-white' : 'font-semibold'),
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span>{item.label}</span>
                    {item.badge}
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
