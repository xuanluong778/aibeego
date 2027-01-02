'use client';

/**
 * Public / draft-preview interactive shell.
 * Receives server-fetched payload — keeps builder out of this route's RSC tree.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  resolveEffectiveAfterSubmitMode,
  resolveEffectiveThankYouConfig,
  type LandingPageSpec,
} from '@marketingspa/shared';
import { LandingPageThankYouView } from './landing-page-thank-you-view';
import { isAgencyPortfolioStandard } from './agency-portfolio-client';
import { getApiBaseUrl } from '@/lib/api-client';
import { interpretPublicLeadResponse } from '@/components/landing-pages/landing-page-public-lead';
import { LandingPageMobileConsultCta } from './landing-page-mobile-consult-cta';

const LandingPageRenderer = dynamic(
  () =>
    import('@/components/landing-pages/landing-page-renderer').then((m) => m.LandingPageRenderer),
  { loading: () => <div className="min-h-[40vh] bg-white" data-lp-public-loading="1" /> },
);
import {
  detectDevice,
  getOrCreateSessionId,
  getOrCreateVisitorId,
  injectTrackingPixels,
  readUtmFromLocation,
  trackPublicLeadConversion,
} from '@/components/landing-pages/lp-tracking';
import type {
  LandingPageChatbotPublicConfig,
  LandingPageContactPublicConfig,
  LandingPageCacheScope,
} from '@marketingspa/shared';
import {
  LandingPageContactWidget,
  isWideContactPreset,
} from '@/components/landing-pages/landing-page-contact-widget';

const LandingPageChatbotWidget = dynamic(
  () =>
    import('@/components/landing-pages/landing-page-chatbot-widget').then(
      (m) => m.LandingPageChatbotWidget,
    ),
  { ssr: false },
);

type PublicViewport = 'desktop' | 'tablet' | 'mobile';

function readPublicViewport(): PublicViewport {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth || 1280;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export type PublicLandingPayload = {
  id?: string;
  slug: string;
  name: string;
  spec: LandingPageSpec;
  seo: {
    title: string;
    description: string;
    canonical?: string | null;
    ogImage?: string | null;
    robotsIndex: boolean;
  };
  trackingConfig?: Record<string, unknown> | null;
  chatbotConfig?: LandingPageChatbotPublicConfig | null;
  contactConfig?: LandingPageContactPublicConfig | null;
  cacheScope?: LandingPageCacheScope;
  /** Per-Form receipt for the publication this visitor actually opened. */
  formVersions?: Record<string, string>;
  /** Draft preview — no analytics write / noindex. */
  isPreview?: boolean;
};

export function PublicLandingPageClient({
  initial,
  eventsSlug,
  previewToken,
}: {
  initial: PublicLandingPayload;
  /** Slug used for public event/lead endpoints (preview uses special path). */
  eventsSlug?: string;
  previewToken?: string;
}) {
  const api = useMemo(() => (typeof window === 'undefined' ? getApiBaseUrl() : '/api/v1'), []);
  const router = useRouter();
  const [data] = useState(initial);
  const [success, setSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [thankYouViewState, setThankYouViewState] = useState<{
    submissionId: string;
    blockId?: string;
    previewOnly?: boolean;
  } | null>(null);
  const leadInflight = useRef<Promise<void> | null>(null);
  const submitAttemptRef = useRef<{ signature: string; key: string } | null>(null);
  const [viewport, setViewport] = useState<PublicViewport>('desktop');
  const [chatPopupOpen, setChatPopupOpen] = useState(false);
  const trackedView = useRef(false);
  const utm = useMemo(() => readUtmFromLocation(), []);
  const slug = eventsSlug || data.slug;
  const isPreview = Boolean(data.isPreview);
  const organizationQuery = data.cacheScope
    ? `?organizationId=${encodeURIComponent(data.cacheScope.organizationId)}`
    : '';

  const contactCfg = data.contactConfig;
  const contactVisible = Boolean(
    contactCfg?.enabled &&
    contactCfg.channels.length > 0 &&
    ((viewport === 'mobile' && contactCfg.showOnMobile) ||
      (viewport !== 'mobile' && contactCfg.showOnDesktop)),
  );
  const isMobileStickyContactBar = Boolean(contactVisible && viewport === 'mobile');
  const chatbotActive = Boolean(data.chatbotConfig && data.id);

  function saveSubmissionReceipt(submissionId: string, blockId?: string) {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        `lp_receipt:${data.slug}:${submissionId}`,
        JSON.stringify({ blockId, submissionId, createdAt: Date.now() }),
      );
    } catch {
      /* ignore */
    }
  }

  function handleAfterSubmitSuccess(
    blockId: string | undefined,
    submissionId: string,
    fallbackMessage: string,
    previewOnly = false,
  ) {
    const mode = resolveEffectiveAfterSubmitMode(data.spec, blockId);
    if (mode === 'inline') {
      setSuccess(
        previewOnly
          ? fallbackMessage
          : isAgencyPortfolioStandard(data.spec)
            ? null
            : fallbackMessage,
      );
      return;
    }
    if (previewOnly || mode === 'inline_thank_you') {
      setThankYouViewState({ submissionId, blockId, previewOnly });
      return;
    }
    saveSubmissionReceipt(submissionId, blockId);
    const currentPath =
      typeof window !== 'undefined' ? window.location.pathname : `/p/${data.slug}`;
    const onSubdomainRoot = !currentPath.startsWith('/p/');
    const targetHref = onSubdomainRoot
      ? `/cam-on?r=${encodeURIComponent(submissionId)}`
      : `/p/${encodeURIComponent(data.slug)}/cam-on?r=${encodeURIComponent(submissionId)}`;
    router.push(targetHref);
  }

  useEffect(() => {
    const sync = () => setViewport(readPublicViewport());
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  useEffect(() => {
    injectTrackingPixels(isPreview ? null : data.trackingConfig);
  }, [data.trackingConfig, isPreview]);

  useEffect(() => {
    if (isPreview || trackedView.current) return;
    trackedView.current = true;
    void fetch(
      `${api}/landing-pages/public/${encodeURIComponent(slug)}/events${organizationQuery}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'PAGE_VIEW',
          visitorId: getOrCreateVisitorId(),
          sessionId: getOrCreateSessionId(),
          device: detectDevice(),
          referrer: document.referrer || undefined,
          ...utm,
        }),
        keepalive: true,
      },
    ).catch(() => undefined);
  }, [api, isPreview, slug, organizationQuery, utm]);

  async function track(eventType: string, meta?: Record<string, unknown>) {
    if (isPreview) return;
    await fetch(
      `${api}/landing-pages/public/${encodeURIComponent(slug)}/events${organizationQuery}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          visitorId: getOrCreateVisitorId(),
          sessionId: getOrCreateSessionId(),
          device: detectDevice(),
          referrer: document.referrer || undefined,
          meta,
          ...utm,
        }),
        keepalive: true,
      },
    ).catch(() => undefined);
  }

  if (thankYouViewState) {
    const thankYouModel = resolveEffectiveThankYouConfig({
      spec: data.spec,
      blockId: thankYouViewState.blockId,
      contactConfig: data.contactConfig,
      pageName: data.name,
    });
    return (
      <main data-lp-thank-you-page="1" data-lp-inline-thank-you="1">
        <LandingPageThankYouView
          model={thankYouModel}
          isPreview={Boolean(thankYouViewState.previewOnly)}
          onBack={() => setThankYouViewState(null)}
          onCtaClick={(href) => {
            if (thankYouViewState.previewOnly) return;
            void track('CTA_CLICK', {
              channel: 'thank_you_cta',
              href: href.slice(0, 500),
              blockId: thankYouViewState.blockId,
              submissionId: thankYouViewState.submissionId,
            });
          }}
        />
      </main>
    );
  }

  return (
    <main
      data-lp-public-root="1"
      data-lp-preview={isPreview ? '1' : undefined}
      className={
        isMobileStickyContactBar ? 'pb-24 md:pb-0' : chatbotActive ? 'pb-20 md:pb-0' : undefined
      }
      onClick={(e) => {
        const t = e.target as HTMLElement | null;
        const a = t?.closest?.('a') as HTMLAnchorElement | null;
        if (!a?.href) return;
        const blockEl = t?.closest?.('[data-lp-block-id]') as HTMLElement | null;
        const contactChannel = a.getAttribute('data-lp-contact-channel') || undefined;
        void track('CTA_CLICK', {
          href: a.href.slice(0, 500),
          blockId:
            blockEl?.getAttribute('data-lp-block-id') ||
            (contactChannel ? `contact-widget:${contactChannel}` : undefined),
          ...(contactChannel ? { contactChannel } : {}),
        });
      }}
    >
      {isPreview ? (
        <div
          className="sticky top-0 z-[100] bg-amber-500 px-4 py-2 text-center text-xs font-semibold text-zinc-900"
          data-lp-preview-banner
        >
          Bản xem trước nháp — không index SEO · không ghi analytics
        </div>
      ) : null}
      {success ? (
        <div className="bg-emerald-600 px-4 py-2 text-center text-sm text-white">{success}</div>
      ) : null}
      {formError && !isAgencyPortfolioStandard(data.spec) ? (
        <div className="bg-red-700 px-4 py-2 text-center text-sm text-white" data-lp-form-error>
          {formError}
        </div>
      ) : null}
      <LandingPageRenderer
        spec={data.spec}
        mode={isPreview && isAgencyPortfolioStandard(data.spec) ? 'preview' : 'public'}
        viewport={viewport}
        onLeadSubmit={
          isPreview
            ? async (_fields, blockId) => {
                handleAfterSubmitSuccess(
                  blockId,
                  'preview_sim',
                  'Đang xem thử — Preview: form không gửi lead thật (0 lead, 0 lịch hẹn được tạo).',
                  true,
                );
              }
            : async (fields, blockId) => {
                if (leadInflight.current) return leadInflight.current;
                setFormError(null);
                setSuccess(null);
                const attemptSignature = `${blockId || 'form'}::${JSON.stringify(fields)}`;
                if (submitAttemptRef.current?.signature !== attemptSignature) {
                  const key =
                    typeof crypto !== 'undefined' && crypto.randomUUID
                      ? crypto.randomUUID()
                      : `lp_k_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
                  submitAttemptRef.current = { signature: attemptSignature, key };
                }
                const idempotencyKey = submitAttemptRef.current.key;
                const task = (async () => {
                  try {
                    const res = await fetch(
                      `${api}/landing-pages/public/${encodeURIComponent(slug)}/lead${organizationQuery}`,
                      {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          fields,
                          blockId,
                          idempotencyKey,
                          formVersion: blockId ? data.formVersions?.[blockId] : undefined,
                          website: '',
                          attribution: utm,
                          referrer: document.referrer || undefined,
                          landingPageUrl: window.location.href,
                          visitorId: getOrCreateVisitorId(),
                          sessionId: getOrCreateSessionId(),
                          device: detectDevice(),
                        }),
                      },
                    );
                    let body: {
                      ok?: boolean;
                      message?: string;
                      skipped?: boolean;
                      submissionId?: string | null;
                      duplicateSubmission?: boolean;
                    } | null = null;
                    try {
                      body = (await res.json()) as {
                        ok?: boolean;
                        message?: string;
                        skipped?: boolean;
                        submissionId?: string | null;
                        duplicateSubmission?: boolean;
                      };
                    } catch {
                      body = null;
                    }
                    const result =
                      isAgencyPortfolioStandard(data.spec) && body?.ok !== true
                        ? {
                            ok: false,
                            skipped: false,
                            submissionId: null,
                            duplicateSubmission: false,
                            message:
                              body?.message ||
                              'Chưa nhận được xác nhận gửi thành công. Vui lòng thử lại.',
                          }
                        : interpretPublicLeadResponse(res.status, body);
                    if (!result.ok) {
                      setSuccess(null);
                      setFormError(result.message);
                      throw new Error(result.message);
                    }
                    submitAttemptRef.current = null;
                    setFormError(null);
                    if (!result.skipped) {
                      const submissionId = result.submissionId || idempotencyKey;
                      trackPublicLeadConversion(data.trackingConfig, {
                        submissionId,
                        contentName: data.name || data.seo?.title,
                      });
                      handleAfterSubmitSuccess(blockId, submissionId, result.message, false);
                    } else {
                      setSuccess(isAgencyPortfolioStandard(data.spec) ? null : result.message);
                    }
                  } finally {
                    leadInflight.current = null;
                  }
                })();
                leadInflight.current = task;
                return task;
              }
        }
        onFormStart={() => {
          void track('FORM_START');
        }}
      />
      {(() => {
        const form = data.spec.blocks.find(
          (b) => b.type === 'LeadForm' && b.enabled !== false && !b.hidden,
        );
        const showCourseMobileCta =
          !isMobileStickyContactBar &&
          form?.type === 'LeadForm' &&
          /tư vấn/i.test(form.submitLabel || '') &&
          !!data.spec.meta?.contentSource &&
          /khóa học|khoá học|đào tạo/i.test(JSON.stringify(data.spec.seo));

        const dockStackedWithChatbot =
          contactVisible &&
          chatbotActive &&
          !isMobileStickyContactBar &&
          contactCfg!.position !== 'auto-opposite';

        const chatbotAlign = data.chatbotConfig?.position === 'bottom-left' ? 'left' : 'right';
        const oppositeCorner = chatbotAlign === 'left' ? 'bottom-right' : 'bottom-left';

        return (
          <>
            {showCourseMobileCta ? <LandingPageMobileConsultCta formBlockId={form.id} /> : null}

            {contactVisible && !dockStackedWithChatbot ? (
              <LandingPageContactWidget
                config={contactCfg}
                viewport={viewport}
                corner={
                  chatbotActive
                    ? oppositeCorner
                    : contactCfg!.position === 'auto-opposite'
                      ? 'bottom-left'
                      : 'bottom-right'
                }
                bottomOffsetPx={
                  chatbotActive &&
                  !isMobileStickyContactBar &&
                  viewport === 'mobile' &&
                  chatPopupOpen
                    ? 460
                    : 16
                }
              />
            ) : null}

            {chatbotActive && data.chatbotConfig && data.id ? (
              <LandingPageChatbotWidget
                slug={data.slug}
                organizationId={data.cacheScope?.organizationId}
                pageId={data.id}
                staticConfig={data.chatbotConfig}
                previewMode={isPreview}
                previewToken={previewToken}
                bottomOffsetPx={isMobileStickyContactBar ? 84 : 16}
                onOpenChange={setChatPopupOpen}
                attachedContact={
                  dockStackedWithChatbot
                    ? {
                        node: (
                          <LandingPageContactWidget
                            config={contactCfg}
                            viewport={viewport}
                            embeddedInDock
                            dockAlign={chatbotAlign}
                          />
                        ),
                        isWide: isWideContactPreset(contactCfg!.presetId),
                        isMobile: viewport === 'mobile',
                      }
                    : null
                }
              />
            ) : null}
          </>
        );
      })()}
    </main>
  );
}
