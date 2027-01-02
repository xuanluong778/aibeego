'use client';

import { useState, type ReactNode } from 'react';
import { CalendarCheck, Mail, MapPin, MessageCircle, Phone, Share2, X } from 'lucide-react';
import type {
  LandingPageContactChannelType,
  LandingPageContactPresetId,
  LandingPageContactPublicChannel,
  LandingPageContactPublicConfig,
} from '@marketingspa/shared';

export function isWideContactPreset(presetId?: LandingPageContactPresetId): boolean {
  return (
    presetId === 'soft-pill-bar' ||
    presetId === 'expandable-fab' ||
    presetId === 'mini-concierge-card'
  );
}

const MOBILE_BAR_GRID: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
};

const CONTACT_TOOLTIP_CSS = `
.lp-contact-tip{top:50%;opacity:0;visibility:hidden;transform:translateY(-50%) translateX(6px);transition:opacity .16s ease,transform .16s ease,visibility .16s ease}
.lp-contact-tip--left{transform:translateY(-50%) translateX(-6px)}
@media (hover:hover) and (pointer:fine){
  .lp-contact-btn:hover .lp-contact-tip,.lp-contact-btn:focus-visible .lp-contact-tip{opacity:1;visibility:visible;transform:translateY(-50%) translateX(0)}
  .lp-contact-btn:hover{transform:scale(1.08)}
  .lp-contact-hover-fade:hover{opacity:.92}
}
`;

function formatContactTooltip(ch: LandingPageContactPublicChannel): string {
  const label = ch.label.trim();
  if (ch.type === 'phone' || ch.type === 'email') {
    const val = ch.displayValue.trim();
    if (val && !/^https?:\/\//i.test(val) && label.length + val.length <= 32) {
      return `${label} · ${val}`;
    }
  }
  return label;
}

function ChannelGlyph({
  type,
  className = 'h-4 w-4',
}: {
  type: LandingPageContactChannelType;
  className?: string;
}) {
  switch (type) {
    case 'phone':
      return <Phone className={className} aria-hidden />;
    case 'zalo':
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          <path d="M9.5 9.25h5l-5 5.5h5" />
        </svg>
      );
    case 'messenger':
    case 'facebook':
      return <MessageCircle className={className} aria-hidden />;
    case 'map':
      return <MapPin className={className} aria-hidden />;
    case 'email':
      return <Mail className={className} aria-hidden />;
    case 'booking_anchor':
      return <CalendarCheck className={className} aria-hidden />;
    default:
      return <Share2 className={className} aria-hidden />;
  }
}

type ChannelLinkProps = {
  channel: LandingPageContactPublicChannel;
  className?: string;
  style?: React.CSSProperties;
  previewNoNavigate?: boolean;
  onChannelClick?: (ch: LandingPageContactPublicChannel) => void;
  children: ReactNode;
  showNativeTitle?: boolean;
  title?: string;
};

function ContactChannelLink({
  channel,
  className,
  style,
  previewNoNavigate,
  onChannelClick,
  children,
  showNativeTitle = false,
  title,
}: ChannelLinkProps) {
  const isExternal = /^https?:\/\//i.test(channel.href);
  return (
    <a
      href={channel.href}
      data-lp-contact-channel={channel.type}
      target={isExternal && !previewNoNavigate ? '_blank' : undefined}
      rel={isExternal && !previewNoNavigate ? 'noopener noreferrer' : undefined}
      title={showNativeTitle ? title || formatContactTooltip(channel) : undefined}
      aria-label={`${channel.label}: ${channel.displayValue}`}
      className={className}
      style={style}
      onClick={(e) => {
        if (previewNoNavigate) {
          e.preventDefault();
          onChannelClick?.(channel);
          return;
        }
        onChannelClick?.(channel);
        if (channel.href.startsWith('#')) {
          const targetId = channel.href.slice(1);
          const target =
            document.getElementById(targetId) ||
            document.querySelector('[data-lp-block-type="LeadForm"]');
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }}
    >
      {children}
    </a>
  );
}

export type LandingPageContactWidgetProps = {
  config?: LandingPageContactPublicConfig | null;
  viewport?: 'desktop' | 'tablet' | 'mobile';
  /** True when mounted inside Chatbot's unified dock stack (stack-above-chatbot). */
  embeddedInDock?: boolean;
  /** True inside inspector small preview box (uses absolute positioning cleanly). */
  embedInPreviewBox?: boolean;
  /** Horizontal side alignment when stacked. */
  dockAlign?: 'left' | 'right';
  /** Corner for standalone / opposite-side rendering when not inside dock. */
  corner?: 'bottom-right' | 'bottom-left';
  /** Extra vertical offset when avoiding opposite-corner overlap on small screens. */
  bottomOffsetPx?: number;
  /** In builder preview, prevent opening new browser tabs on click and report click. */
  previewNoNavigate?: boolean;
  onChannelClick?: (channel: LandingPageContactPublicChannel) => void;
};

export function LandingPageContactWidget({
  config,
  viewport = 'desktop',
  embeddedInDock = false,
  embedInPreviewBox = false,
  dockAlign = 'right',
  corner = 'bottom-right',
  bottomOffsetPx = 16,
  previewNoNavigate = false,
  onChannelClick,
}: LandingPageContactWidgetProps) {
  const [fabOpen, setFabOpen] = useState(false);

  if (!config?.enabled || !config.channels.length) return null;
  const isMobile = viewport === 'mobile';
  if (isMobile && !config.showOnMobile) return null;
  if (!isMobile && !config.showOnDesktop) return null;

  // On mobile, all contact presets become a compact horizontal bar above the bottom edge.
  const isBottomBar = isMobile;

  const channels = config.channels;
  const alignRight = embeddedInDock ? dockAlign === 'right' : corner === 'bottom-right';
  const primaryColor = config.primaryColor || '#10b981';

  const renderPresetBody = () => {
    if (isBottomBar) {
      const mobileList = channels.slice(0, 5);
      const gridCls = MOBILE_BAR_GRID[mobileList.length] || 'grid-cols-3';
      const compactStacked = mobileList.length >= 4;
      return (
        <nav
          aria-label="Thanh liên hệ nhanh"
          data-lp-contact-mobile-bar="1"
          className={
            (embedInPreviewBox
              ? 'w-full border-t border-slate-200 bg-white/95 px-1.5 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] backdrop-blur '
              : 'w-full border-t border-slate-200 bg-white/95 px-2 pt-2 pb-[calc(8px+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.12)] backdrop-blur ') +
            `grid gap-1.5 ${gridCls}`
          }
        >
          {mobileList.map((ch) => (
            <ContactChannelLink
              key={ch.id}
              channel={ch}
              previewNoNavigate={previewNoNavigate}
              onChannelClick={onChannelClick}
              showNativeTitle={false}
              className={
                'flex items-center justify-center rounded-xl text-white no-underline shadow-sm transition-opacity active:opacity-90 ' +
                (compactStacked
                  ? 'min-h-[46px] flex-col gap-0.5 px-1 py-1 text-[10px] font-bold leading-tight'
                  : 'min-h-[42px] gap-1.5 px-2 py-2 text-xs font-bold')
              }
              style={{ background: ch.color }}
            >
              <ChannelGlyph type={ch.type} className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{ch.shortLabel}</span>
            </ContactChannelLink>
          ))}
        </nav>
      );
    }

    if (config.presetId === 'soft-pill-bar') {
      return (
        <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-full border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur">
          {channels.map((ch) => (
            <ContactChannelLink
              key={ch.id}
              channel={ch}
              previewNoNavigate={previewNoNavigate}
              onChannelClick={onChannelClick}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white no-underline shadow-sm transition hover:opacity-90"
              style={{ background: ch.color }}
            >
              <ChannelGlyph type={ch.type} className="h-3.5 w-3.5 shrink-0" />
              <span>{ch.shortLabel}</span>
            </ContactChannelLink>
          ))}
        </div>
      );
    }

    if (config.presetId === 'expandable-fab') {
      return (
        <div className={`flex flex-col ${alignRight ? 'items-end' : 'items-start'} gap-2`}>
          {fabOpen ? (
            <div className="flex min-w-[175px] flex-col gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              {channels.map((ch) => (
                <ContactChannelLink
                  key={ch.id}
                  channel={ch}
                  previewNoNavigate={previewNoNavigate}
                  onChannelClick={onChannelClick}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 no-underline transition hover:bg-slate-100"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ background: ch.color }}
                  >
                    <ChannelGlyph type={ch.type} className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{ch.label}</span>
                </ContactChannelLink>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            aria-expanded={fabOpen}
            onClick={() => setFabOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border-2 border-white px-4 py-2 text-xs font-bold text-white shadow-xl transition hover:scale-105"
            style={{ background: primaryColor }}
          >
            {fabOpen ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden />
                <span>Đóng kênh</span>
              </>
            ) : (
              <>
                <Phone className="h-3.5 w-3.5" aria-hidden />
                <span>Liên hệ nhanh</span>
              </>
            )}
          </button>
        </div>
      );
    }

    if (config.presetId === 'bottom-sticky-bar') {
      // Desktop / tablet compact bar version when presetId === 'bottom-sticky-bar'
      return (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur">
          {channels.map((ch) => (
            <ContactChannelLink
              key={ch.id}
              channel={ch}
              previewNoNavigate={previewNoNavigate}
              onChannelClick={onChannelClick}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white no-underline transition hover:opacity-90"
              style={{ background: ch.color }}
            >
              <ChannelGlyph type={ch.type} className="h-3.5 w-3.5 shrink-0" />
              <span>{ch.shortLabel}</span>
            </ContactChannelLink>
          ))}
        </div>
      );
    }

    if (config.presetId === 'mini-concierge-card') {
      return (
        <div className="w-[228px] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
          <div
            className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-white"
            style={{ background: primaryColor }}
          >
            <span className="truncate">{config.labelText || 'Liên hệ tư vấn'}</span>
            <span className="shrink-0 rounded bg-white/20 px-1.5 py-0.5 text-[11px]">24/7</span>
          </div>
          <div className="space-y-1.5 p-2">
            {channels.map((ch) => (
              <ContactChannelLink
                key={ch.id}
                channel={ch}
                previewNoNavigate={previewNoNavigate}
                onChannelClick={onChannelClick}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 no-underline transition hover:bg-slate-100"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ background: ch.color }}
                  >
                    <ChannelGlyph type={ch.type} className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{ch.label}</span>
                </span>
                <span className="shrink-0 text-slate-400">→</span>
              </ContactChannelLink>
            ))}
          </div>
        </div>
      );
    }

    // Default: 'floating-dock-circles'
    return (
      <div className="flex flex-col items-center gap-2.5">
        {channels.map((ch) => (
          <ContactChannelLink
            key={ch.id}
            channel={ch}
            previewNoNavigate={previewNoNavigate}
            onChannelClick={onChannelClick}
            showNativeTitle={false}
            className="lp-contact-btn group relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-white text-white no-underline shadow-lg transition-transform duration-150"
            style={{ background: ch.color }}
          >
            {ch.type === 'phone' && config.pulseEffect ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 animate-ping rounded-full opacity-45"
                style={{ background: ch.color, animationDuration: '2s' }}
              />
            ) : null}
            <span className="relative flex items-center justify-center">
              <ChannelGlyph type={ch.type} className="h-4 w-4" />
            </span>
            {!isMobile ? (
              <span
                data-lp-contact-tooltip="1"
                className={`lp-contact-tip pointer-events-none absolute whitespace-nowrap rounded-lg bg-slate-900/95 px-3 py-1.5 text-xs font-medium text-white shadow-xl ring-1 ring-white/15 backdrop-blur-sm ${
                  alignRight ? 'right-[54px]' : 'lp-contact-tip--left left-[54px]'
                }`}
              >
                {formatContactTooltip(ch)}
                <span
                  aria-hidden
                  className={`absolute top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-slate-900/95 ${
                    alignRight
                      ? '-right-1 border-r border-t border-white/15'
                      : '-left-1 border-b border-l border-white/15'
                  }`}
                />
              </span>
            ) : null}
          </ContactChannelLink>
        ))}
      </div>
    );
  };

  if (embeddedInDock) {
    return (
      <>
        <style>{CONTACT_TOOLTIP_CSS}</style>
        <div
          data-lp-contact-widget="1"
          data-lp-contact-preset={config.presetId}
          className="pointer-events-auto"
        >
          {renderPresetBody()}
        </div>
      </>
    );
  }

  if (isBottomBar) {
    return (
      <>
        {!embedInPreviewBox ? (
          <style>{`
            ${CONTACT_TOOLTIP_CSS}
            @media(max-width:767px){
              main[data-lp-public-root]:has([data-lp-contact-mobile-bar]){padding-bottom:84px}
            }
          `}</style>
        ) : (
          <style>{CONTACT_TOOLTIP_CSS}</style>
        )}
        <div
          data-lp-contact-widget="1"
          data-lp-contact-preset={config.presetId}
          className={
            embedInPreviewBox
              ? 'pointer-events-auto absolute inset-x-0 bottom-0 z-30'
              : 'pointer-events-auto fixed inset-x-0 bottom-0 z-[1205]'
          }
        >
          {renderPresetBody()}
        </div>
      </>
    );
  }

  const fixedStyle: React.CSSProperties = embedInPreviewBox
    ? {
        position: 'absolute',
        bottom: bottomOffsetPx,
        [alignRight ? 'right' : 'left']: 12,
        zIndex: 30,
      }
    : {
        position: 'fixed',
        bottom: bottomOffsetPx,
        [alignRight ? 'right' : 'left']: 16,
        zIndex: 1200,
      };

  return (
    <>
      <style>{CONTACT_TOOLTIP_CSS}</style>
      <div
        data-lp-contact-widget="1"
        data-lp-contact-preset={config.presetId}
        className="pointer-events-auto"
        style={fixedStyle}
      >
        {renderPresetBody()}
      </div>
    </>
  );
}
