export type WpSitePluginStatus = {
  pluginInstalled: boolean;
  pluginVersion?: string | null;
  seoAdapter?: string | null;
  checkedAt?: string;
  pluginIdentity?: string;
  pluginState?:
    'active' | 'legacy' | 'not_detected' | 'unverifiable' | 'unchecked' | 'stale' | 'paired';
  detectionSource?: string;
  verifiedSiteUrl?: string;
};

export const PLUGIN_STATUS_TTL_MS = 15 * 60 * 1000;

export function parsePluginIdentity(value: unknown, source: string): WpSitePluginStatus | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const info = value as Record<string, unknown>;
  if (
    info.ok !== true ||
    info.plugin !== 'maz-seo' ||
    typeof info.version !== 'string' ||
    !/^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9.-]+)?$/.test(info.version) ||
    !info.capabilities ||
    typeof info.capabilities !== 'object' ||
    Array.isArray(info.capabilities)
  )
    return null;
  const adapter = info.seo_adapter ?? info.seo_plugin;
  return {
    pluginInstalled: true,
    pluginState: 'active',
    pluginIdentity: 'maz-seo',
    pluginVersion: info.version,
    seoAdapter: typeof adapter === 'string' ? adapter.slice(0, 32) : null,
    detectionSource: source,
    checkedAt: new Date().toISOString(),
  };
}

export function publicPluginStatus(
  status?: WpSitePluginStatus,
  siteUrl?: string,
): WpSitePluginStatus {
  if (!status) return { pluginInstalled: false, pluginState: 'unchecked' };
  const checked = Date.parse(status.checkedAt ?? '');
  const fresh =
    Number.isFinite(checked) &&
    checked <= Date.now() &&
    Date.now() - checked < PLUGIN_STATUS_TTL_MS;
  const sameSite = !siteUrl || status.verifiedSiteUrl === siteUrl;
  const active =
    status.pluginInstalled &&
    status.pluginIdentity === 'maz-seo' &&
    status.pluginState === 'active' &&
    Boolean(status.detectionSource) &&
    fresh &&
    sameSite;
  const state = active
    ? 'active'
    : !sameSite
      ? 'unchecked'
      : status.pluginIdentity === 'maz-seo' && status.pluginState === 'active'
        ? 'stale'
        : (status.pluginState ?? (status.pluginInstalled ? 'legacy' : 'unchecked'));
  return { ...status, pluginInstalled: Boolean(active), pluginState: state };
}
