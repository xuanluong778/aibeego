'use client';
import { useEffect, useState } from 'react';
import type { PublishingSiteItem } from './types';

const labels: Record<string, string> = {
  legacy: 'Plugin cũ · cần xác minh MAZ',
  not_detected: 'Chưa phát hiện MAZ SEO',
  unverifiable: 'Không xác minh được plugin',
  unchecked: 'Chưa xác minh plugin',
  stale: 'Cần kiểm tra lại plugin',
  paired: 'Đã ghép nối · chưa xác minh',
};

export function pluginStatusLabel(site: PublishingSiteItem, now = Date.now()) {
  const checked = Date.parse(site.pluginCheckedAt ?? '');
  const fresh = Number.isFinite(checked) && checked <= now && now - checked < 15 * 60 * 1000;
  const active = site.pluginInstalled === true && site.pluginState === 'active' && fresh;
  return {
    active,
    text: active
      ? `MAZ SEO OK · v${site.pluginVersion}${site.seoAdapter ? ` · ${site.seoAdapter}` : ''}`
      : site.pluginState === 'active'
        ? labels.stale
        : (labels[site.pluginState ?? 'unchecked'] ?? labels.unchecked),
  };
}

export function PluginStatusBadge({ site }: { site: PublishingSiteItem }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const { active, text } = pluginStatusLabel(site, Math.max(now, Date.now()));
  return (
    <span
      title={
        site.pluginCheckedAt
          ? `Kiểm tra: ${new Date(site.pluginCheckedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`
          : 'Bấm Kiểm tra Plugin để xác minh'
      }
      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
        active
          ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
          : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
      }`}
    >
      {text}
    </span>
  );
}
