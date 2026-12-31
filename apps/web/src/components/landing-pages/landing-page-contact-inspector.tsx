'use client';

import { useId, useMemo, useState } from 'react';
import {
  buildLandingPageContactFromBusinessProfile,
  buildLandingPageContactPublicConfig,
  defaultLandingPageContactConfig,
  LANDING_PAGE_CONTACT_PRESETS,
  normalizeZaloContactLink,
  sanitizeLandingPageContactConfig,
  type BusinessProfileData,
  type LandingPageContactChannel,
  type LandingPageContactChannelType,
  type LandingPageContactPosition,
  type LandingPageContactWidgetConfig,
  type LandingPageSpec,
} from '@marketingspa/shared';
import { apiClient } from '@/lib/api-client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LandingPageContactWidget } from '@/components/landing-pages/landing-page-contact-widget';
import { Monitor, Smartphone, Sparkles, X } from 'lucide-react';

type Props = {
  spec: LandingPageSpec;
  pageName?: string;
  onChange: (next: LandingPageSpec) => void;
};

const CHANNEL_EDIT_META: Array<{
  type: LandingPageContactChannelType;
  title: string;
  defaultLabel: string;
  placeholder: string;
}> = [
  {
    type: 'phone',
    title: 'Hotline / Điện thoại',
    defaultLabel: 'Gọi Hotline',
    placeholder: 'VD: 0909 123 456',
  },
  {
    type: 'zalo',
    title: 'Zalo (chỉ cần nhập SĐT)',
    defaultLabel: 'Chat Zalo',
    placeholder: 'VD: 0909 123 456 hoặc https://zalo.me/...',
  },
  {
    type: 'messenger',
    title: 'Facebook / Messenger',
    defaultLabel: 'Nhắn Messenger',
    placeholder: 'https://m.me/... hoặc link Fanpage',
  },
  {
    type: 'map',
    title: 'Chỉ đường (Google Maps)',
    defaultLabel: 'Chỉ đường',
    placeholder: 'Link Google Maps hoặc địa chỉ cơ sở',
  },
  {
    type: 'email',
    title: 'Email liên hệ',
    defaultLabel: 'Gửi Email',
    placeholder: 'cskh@tenmiencuaban.vn',
  },
  {
    type: 'booking_anchor',
    title: 'Nút cuộn xuống Form (#lead-form)',
    defaultLabel: 'Đặt lịch ngay',
    placeholder: '#lead-form',
  },
];

export function LandingPageContactInspector({ spec, pageName, onChange }: Props) {
  const fieldId = useId();
  const [autofilling, setAutofilling] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewChatPopupOpen, setPreviewChatPopupOpen] = useState(true);
  const [previewLastClicked, setPreviewLastClicked] = useState<string | null>(null);

  const cfg = useMemo(
    () =>
      sanitizeLandingPageContactConfig(spec.contactWidget, { mode: 'draft' }) ??
      defaultLandingPageContactConfig(),
    [spec.contactWidget],
  );

  const patchConfig = (nextRaw: LandingPageContactWidgetConfig) => {
    const merged = sanitizeLandingPageContactConfig(nextRaw, { mode: 'draft' });
    if (!merged) {
      const { contactWidget: _drop, ...rest } = spec;
      void _drop;
      onChange(rest);
      return;
    }
    onChange({ ...spec, contactWidget: merged });
  };

  const patch = (partial: Partial<LandingPageContactWidgetConfig>) => {
    patchConfig({ ...cfg, ...partial });
  };

  const upsertChannel = (
    type: LandingPageContactChannelType,
    updater: (prev: LandingPageContactChannel) => LandingPageContactChannel,
  ) => {
    const editMeta = CHANNEL_EDIT_META.find((m) => m.type === type)!;
    const exists = cfg.channels.some((c) => c.type === type);
    const nextChannels = exists
      ? cfg.channels.map((c) => (c.type === type ? updater(c) : c))
      : [
          ...cfg.channels,
          updater({
            id: `ch_${type}`,
            type,
            enabled: false,
            label: editMeta.defaultLabel,
            value: type === 'booking_anchor' ? '#lead-form' : '',
          }),
        ].slice(0, 6);
    patch({ channels: nextChannels });
  };

  async function handleFillFromBusinessProfile() {
    if (autofilling) return;
    setAutofilling(true);
    setStatusMsg(null);
    try {
      const res = await apiClient<{ profile?: BusinessProfileData } | BusinessProfileData>(
        '/landing-pages/business-profile',
      );
      const profile =
        res && 'profile' in res && res.profile ? res.profile : (res as BusinessProfileData);
      const next = buildLandingPageContactFromBusinessProfile(cfg, profile || {});
      patchConfig(next);
      setStatusMsg('✓ Đã nạp Hotline, Zalo, Facebook & tên cơ sở từ Hồ sơ doanh nghiệp.');
    } catch {
      setStatusMsg('Chưa lấy được Hồ sơ doanh nghiệp — bạn có thể nhập trực tiếp bên dưới.');
    } finally {
      setAutofilling(false);
    }
  }

  const publicPreviewConfig = useMemo(
    () =>
      buildLandingPageContactPublicConfig({
        config: { ...cfg, enabled: true },
        fallbackBrandName: pageName || 'Thương hiệu của bạn',
        themePrimary: spec.themeTokens?.primary,
      }),
    [cfg, pageName, spec.themeTokens?.primary],
  );

  const previewChatbotActive = Boolean(spec.chatbot?.enabled);
  const previewMobileBar = previewViewport === 'mobile';
  const previewOpposite = !previewMobileBar && cfg.position === 'auto-opposite';

  return (
    <div className="space-y-3 text-xs" data-lp-inspector-contact="1">
      {/* Main Switch (Same UX as Chatbot) */}
      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-emerald-400/30 bg-[#0d4838] p-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <span>Hiển thị Widget Liên hệ</span>
            <span className="rounded bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              Mới
            </span>
          </div>
          <p className="text-[11px] text-emerald-100/75">
            Đặt phía trên nút Trợ lý AI hoặc thanh đáy Mobile
          </p>
        </div>
        <span className="relative inline-flex h-6 w-11 shrink-0">
          <input
            type="checkbox"
            role="switch"
            data-lp-contact-toggle="1"
            className="peer sr-only"
            checked={cfg.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-white/20 transition-colors peer-checked:bg-emerald-400 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-200"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
          />
        </span>
      </label>

      {/* 1-click Business Profile autofill */}
      <button
        type="button"
        data-lp-contact-autofill="1"
        disabled={autofilling}
        onClick={() => void handleFillFromBusinessProfile()}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-50 transition hover:bg-emerald-500/30 disabled:opacity-50"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span>{autofilling ? 'Đang nạp hồ sơ...' : 'Lấy nhanh từ Hồ sơ doanh nghiệp'}</span>
      </button>
      {statusMsg ? (
        <p className="rounded border border-emerald-400/35 bg-emerald-950/70 px-2.5 py-1.5 text-[11px] text-emerald-100">
          {statusMsg}
        </p>
      ) : null}

      {/* 1. 5 Visual Presets Picker */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-200/90">
          1. Chọn mẫu giao diện ({LANDING_PAGE_CONTACT_PRESETS.length} mẫu)
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {LANDING_PAGE_CONTACT_PRESETS.map((preset) => {
            const active = cfg.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                data-lp-contact-preset={preset.id}
                aria-pressed={active}
                onClick={() => patch({ presetId: preset.id })}
                className={
                  'flex items-center justify-between gap-2 rounded-lg border p-2 text-left transition ' +
                  (active
                    ? 'border-emerald-400 bg-emerald-500/25 text-white ring-1 ring-emerald-400/50'
                    : 'border-white/15 bg-black/20 text-white/85 hover:border-white/30 hover:bg-white/5')
                }
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                    <span>{preset.name}</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-normal text-emerald-100">
                      {preset.badge}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-white/65">{preset.description}</div>
                </div>
                <span className="shrink-0 text-[11px] font-bold text-emerald-300">
                  {active ? '✓ Chọn' : 'Dùng'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Channel Info */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-200/90">
          2. Thông tin kênh liên hệ
        </div>

        <div className="space-y-1 rounded-lg border border-white/10 bg-black/20 p-2">
          <Label htmlFor={`${fieldId}-brand`} className="text-[11px] text-white/85">
            Tên hiển thị (dùng cho Thẻ thương hiệu)
          </Label>
          <Input
            id={`${fieldId}-brand`}
            maxLength={48}
            className="h-8 border-white/15 bg-[#06241c] text-xs text-white"
            value={cfg.labelText || ''}
            placeholder="VD: Tư vấn Spa 24/7"
            onChange={(e) => patch({ labelText: e.target.value })}
          />
        </div>

        {CHANNEL_EDIT_META.map((meta) => {
          const ch = cfg.channels.find((c) => c.type === meta.type);
          const enabled = ch?.enabled ?? false;
          const val = ch?.value ?? (meta.type === 'booking_anchor' ? '#lead-form' : '');
          const normalizedZalo =
            meta.type === 'zalo' && val.trim() ? normalizeZaloContactLink(val) : null;
          return (
            <div
              key={meta.type}
              data-lp-contact-channel-row={meta.type}
              className="space-y-1.5 rounded-lg border border-white/10 bg-black/20 p-2"
            >
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-white">
                <span>{meta.title}</span>
                <input
                  type="checkbox"
                  checked={enabled}
                  className="h-4 w-4 accent-emerald-400"
                  onChange={(e) =>
                    upsertChannel(meta.type, (prev) => ({
                      ...prev,
                      enabled: e.target.checked,
                    }))
                  }
                />
              </label>
              {meta.type !== 'booking_anchor' ? (
                <Input
                  className="h-8 border-white/15 bg-[#06241c] text-xs text-white"
                  value={val}
                  placeholder={meta.placeholder}
                  onChange={(e) =>
                    upsertChannel(meta.type, (prev) => ({
                      ...prev,
                      value: e.target.value,
                      enabled: e.target.value.trim() ? true : prev.enabled,
                    }))
                  }
                />
              ) : null}
              {meta.type === 'zalo' && val.trim() ? (
                <div className="truncate font-mono text-[10px] text-emerald-300/90">
                  {normalizedZalo
                    ? `Link chuẩn: ${normalizedZalo}`
                    : 'Nhập SĐT 8-15 số hoặc https://zalo.me/...'}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* 3. Position & AI Form Chat Anti-Collision */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-200">
          3. Vị trí &amp; Tự né Popup Form Chat AI
        </div>
        <select
          data-lp-contact-position="1"
          className="w-full rounded-md border border-white/15 bg-[#06241c] px-2.5 py-1.5 text-xs text-white"
          value={cfg.position}
          onChange={(e) => patch({ position: e.target.value as LandingPageContactPosition })}
        >
          <option value="stack-above-chatbot">
            Nằm trên nút Trợ lý AI (Mặc định — Form chat tự né)
          </option>
          <option value="auto-opposite">Tách sang góc đối diện Chatbot</option>
          <option value="bottom-bar">Thanh đáy màn hình trên Mobile</option>
        </select>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor={`${fieldId}-color`} className="text-[11px] text-white/80">
              Màu chủ đạo nút
            </Label>
            <Input
              id={`${fieldId}-color`}
              type="color"
              className="mt-1 h-8 w-full p-0.5"
              value={cfg.primaryColor || spec.themeTokens?.primary || '#10b981'}
              onChange={(e) => patch({ primaryColor: e.target.value })}
            />
          </div>
          <div className="flex flex-col justify-end gap-1.5 text-[11px]">
            <label className="flex cursor-pointer items-center gap-1.5 text-white/90">
              <input
                type="checkbox"
                checked={cfg.showOnDesktop}
                onChange={(e) => patch({ showOnDesktop: e.target.checked })}
              />
              Hiện trên Desktop
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-white/90">
              <input
                type="checkbox"
                checked={cfg.showOnMobile}
                onChange={(e) => patch({ showOnMobile: e.target.checked })}
              />
              Hiện trên Mobile
            </label>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-white/90">
          <input
            type="checkbox"
            checked={cfg.pulseEffect}
            onChange={(e) => patch({ pulseEffect: e.target.checked })}
          />
          Hiệu ứng vòng sóng nhẹ ở nút Hotline
        </label>

        {!previewChatbotActive ? (
          <p className="rounded bg-white/5 px-2 py-1.5 text-[11px] text-emerald-200/80">
            Chatbot AI đang tắt — Widget Liên hệ sẽ hiển thị tại góc phải dưới.
          </p>
        ) : (
          <p className="rounded border border-sky-400/30 bg-sky-500/15 px-2 py-1.5 text-[11px] text-sky-100">
            Chatbot đang bật: Liên hệ xếp ngay <strong>phía trên nút Trợ lý AI</strong>. Khi mở Form
            chat, Form tự bung sang trái để không che nút Liên hệ.
          </p>
        )}
      </div>

      {/* Live Preview Box */}
      <div
        className="space-y-2 rounded-xl border border-white/15 bg-[#051a14] p-2.5"
        data-lp-contact-preview="1"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-200/90">
            Xem trước trực tiếp
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPreviewViewport('desktop')}
              className={
                'rounded px-1.5 py-1 text-[11px] font-medium ' +
                (previewViewport === 'desktop'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-white/75')
              }
              title="Xem kiểu Desktop"
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setPreviewViewport('mobile')}
              className={
                'rounded px-1.5 py-1 text-[11px] font-medium ' +
                (previewViewport === 'mobile'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-white/75')
              }
              title="Xem kiểu Mobile"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setPreviewChatPopupOpen((v) => !v)}
              className={
                'rounded px-2 py-1 text-[10px] font-semibold ' +
                (previewChatPopupOpen ? 'bg-sky-500 text-white' : 'bg-white/10 text-white/80')
              }
            >
              {previewChatPopupOpen ? 'Đóng Chat thử' : 'Mở Chat thử'}
            </button>
          </div>
        </div>

        <div className="relative flex min-h-[250px] flex-col justify-between overflow-hidden rounded-lg border border-white/10 bg-[#faf7f2] p-2.5 text-slate-800">
          <div className="space-y-1 opacity-45">
            <div className="h-2.5 w-2/3 rounded bg-slate-300" />
            <div className="h-2 w-1/2 rounded bg-slate-200" />
          </div>

          {!publicPreviewConfig ? (
            <div className="my-auto text-center text-[11px] text-slate-500">
              Nhập ít nhất 1 kênh (VD: SĐT Hotline hoặc Zalo) để xem trước.
            </div>
          ) : previewMobileBar ? (
            <>
              <div className="mb-14 flex flex-col items-end gap-1.5 self-end">
                {previewChatPopupOpen ? (
                  <div className="w-[190px] rounded-xl border border-slate-200 bg-white p-2 text-[10px] shadow-md">
                    <div className="mb-1 flex items-center justify-between font-bold text-[#0f3c2e]">
                      <span>Form Chat AI</span>
                      <X className="h-3 w-3" />
                    </div>
                    <div className="text-slate-500">Nâng trên thanh đáy Mobile</div>
                  </div>
                ) : null}
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white shadow">
                  AI
                </div>
              </div>
              <LandingPageContactWidget
                config={publicPreviewConfig}
                viewport="mobile"
                embedInPreviewBox
                previewNoNavigate
                onChannelClick={(ch) => setPreviewLastClicked(`${ch.label}: ${ch.href}`)}
              />
            </>
          ) : previewOpposite ? (
            <div className="flex items-end justify-between gap-2 pt-4">
              <LandingPageContactWidget
                config={publicPreviewConfig}
                viewport={previewViewport}
                embeddedInDock
                dockAlign="left"
                previewNoNavigate
                onChannelClick={(ch) => setPreviewLastClicked(`${ch.label}: ${ch.href}`)}
              />
              <div className="flex flex-col items-end gap-1.5">
                {previewChatPopupOpen ? (
                  <div className="w-[140px] rounded-xl border border-slate-200 bg-white p-2 text-[10px] shadow-md">
                    <div className="font-bold text-[#0f3c2e]">Form Chat AI</div>
                  </div>
                ) : null}
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white shadow">
                  AI
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-row-reverse items-end justify-start gap-2 pt-4">
              <div className="flex shrink-0 flex-col items-end gap-4">
                <LandingPageContactWidget
                  config={publicPreviewConfig}
                  viewport={previewViewport}
                  embeddedInDock
                  dockAlign="right"
                  previewNoNavigate
                  onChannelClick={(ch) => setPreviewLastClicked(`${ch.label}: ${ch.href}`)}
                />
                <button
                  type="button"
                  onClick={() => setPreviewChatPopupOpen((v) => !v)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white bg-emerald-600 text-xs font-bold text-white shadow-md"
                  title="Bấm đóng/mở Form Chat AI thử"
                >
                  {previewChatPopupOpen ? '✕' : 'AI'}
                </button>
              </div>
              {previewChatPopupOpen ? (
                <div className="min-w-0 flex-1 rounded-xl border border-emerald-500/35 bg-white shadow-lg">
                  <div className="rounded-t-xl bg-[#0f3c2e] px-2 py-1 text-[10px] font-bold text-white">
                    Form Chat AI · Mở bên trái
                  </div>
                  <div className="space-y-1 p-2 text-[10px] text-slate-600">
                    <div>Không che nút Liên hệ phía trên nút AI!</div>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {previewLastClicked ? (
          <div className="truncate font-mono text-[10px] text-emerald-300">
            Bấm thử: {previewLastClicked}
          </div>
        ) : null}
      </div>
    </div>
  );
}
