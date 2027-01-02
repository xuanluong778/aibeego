'use client';

/** Lightweight public tracking helpers (no builder). */

export type LpUtm = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  fbclid?: string;
};

export function readUtmFromLocation(): LpUtm {
  if (typeof window === 'undefined') return {};
  const p = new URLSearchParams(window.location.search);
  const rawFbclid = p.get('fbclid')?.trim();
  return {
    utmSource: p.get('utm_source') || undefined,
    utmMedium: p.get('utm_medium') || undefined,
    utmCampaign: p.get('utm_campaign') || undefined,
    utmContent: p.get('utm_content') || undefined,
    utmTerm: p.get('utm_term') || undefined,
    fbclid: rawFbclid ? rawFbclid.slice(0, 255) : undefined,
  };
}

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function getOrCreateVisitorId(): string {
  const key = 'lp_vid';
  let id = storageGet(key);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    storageSet(key, id);
  }
  return id;
}

export function getOrCreateSessionId(): string {
  const key = 'lp_sid';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      sessionStorage.setItem(key, id);
    } catch {
      /* ignore */
    }
  }
  return id;
}

export function detectDevice(): string {
  if (typeof window === 'undefined') return 'unknown';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

const SAFE_TRACKING_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,39}$/;
const SAFE_GADS_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,39}(?:\/[A-Za-z0-9_-]{1,32})?$/;

function cleanTrackingId(raw: unknown, max: number, re: RegExp): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, max);
  return re.test(trimmed) ? trimmed : '';
}

export function injectTrackingPixels(config: Record<string, unknown> | null | undefined) {
  if (typeof document === 'undefined' || !config) return;
  const ga4 = cleanTrackingId(config.ga4MeasurementId, 32, SAFE_TRACKING_ID_RE);
  const meta = cleanTrackingId(config.metaPixelId, 40, SAFE_TRACKING_ID_RE);
  const gads = cleanTrackingId(config.googleAdsId, 40, SAFE_GADS_ID_RE);

  if (ga4 && !document.getElementById('lp-ga4')) {
    const s = document.createElement('script');
    s.id = 'lp-ga4';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`;
    document.head.appendChild(s);
    const inline = document.createElement('script');
    inline.id = 'lp-ga4-inline';
    inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(ga4)});`;
    document.head.appendChild(inline);
  }

  if (meta && !document.getElementById('lp-meta-pixel')) {
    const inline = document.createElement('script');
    inline.id = 'lp-meta-pixel';
    inline.text = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(meta)});fbq('track','PageView');`;
    document.head.appendChild(inline);
  }

  if (gads && !document.getElementById('lp-gads')) {
    const inline = document.createElement('script');
    inline.id = 'lp-gads';
    inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('config',${JSON.stringify(gads)});`;
    document.head.appendChild(inline);
  }
}

type TrackingWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  gtag?: (...args: unknown[]) => void;
};

const CONV_FIRED_PREFIX = 'lp_conv_fired:';

export function hasFiredLeadConversion(submissionId?: string | null): boolean {
  if (typeof window === 'undefined' || !submissionId) return false;
  try {
    return window.sessionStorage.getItem(`${CONV_FIRED_PREFIX}${submissionId}`) === '1';
  } catch {
    return false;
  }
}

/**
 * Fire browser-side Lead conversion once per submissionId (no PII).
 * Returns true if at least one browser pixel/gtag event was dispatched.
 */
export function trackPublicLeadConversion(
  config: Record<string, unknown> | null | undefined,
  params: { submissionId?: string | null; contentName?: string | null },
): boolean {
  if (typeof window === 'undefined' || !config) return false;
  const submissionId = params.submissionId?.trim();
  if (!submissionId) return false;
  if (hasFiredLeadConversion(submissionId)) return false;

  const meta = cleanTrackingId(config.metaPixelId, 40, SAFE_TRACKING_ID_RE);
  const ga4 = cleanTrackingId(config.ga4MeasurementId, 32, SAFE_TRACKING_ID_RE);
  const gads = cleanTrackingId(config.googleAdsId, 40, SAFE_GADS_ID_RE);
  if (!meta && !ga4 && !gads) return false;

  const w = window as TrackingWindow;
  const contentName =
    typeof params.contentName === 'string' && params.contentName.trim()
      ? params.contentName.trim().slice(0, 120)
      : undefined;

  let fired = false;
  if (meta && typeof w.fbq === 'function') {
    w.fbq('track', 'Lead', contentName ? { content_name: contentName } : {}, {
      eventID: submissionId,
    });
    fired = true;
  }

  if ((ga4 || gads) && typeof w.gtag === 'function') {
    w.gtag('event', 'generate_lead', {
      event_id: submissionId,
      ...(contentName ? { form_name: contentName } : {}),
    });
    if (gads && gads.includes('/')) {
      w.gtag('event', 'conversion', {
        send_to: gads,
        transaction_id: submissionId,
      });
    }
    fired = true;
  }

  if (fired) {
    try {
      window.sessionStorage.setItem(`${CONV_FIRED_PREFIX}${submissionId}`, '1');
    } catch {
      /* ignore */
    }
  }
  return fired;
}
