'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowRight,
  Check,
  Clock,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  Monitor,
  RefreshCw,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  TEMPLATE_SMART_MEDIA_CATALOG,
  applyTemplateContent,
  buildTemplateContentManifest,
  collectTemplateContentSlots,
  normalizeTemplateContentBrief,
  parseTemplateVnd,
  resolveTemplateCatalogImage,
  reviewTemplateContent,
  selectTemplateContentProposals,
  summarizeTemplateBoxCoverage,
  summarizeTemplateContentApplication,
  templatePriceOffer,
  templateContentControlIssues,
  switchTemplateServiceBrief,
  applyTemplateServiceFacts,
  formatTemplateVnd,
  validateApprovedOutline,
  validateOutlineDirection,
  type LandingPageBriefSuggestResponse,
  type LandingPageSpec,
  type TemplateContentBrief,
  type TemplateContentImage,
  type TemplateContentOutlineResult,
  type TemplateContentProposal,
  type TemplateContentResult,
  type TemplateContentSectionPlan,
  type TemplateUrlReadResult,
  type TemplateUrlSource,
} from '@marketingspa/shared';
import { apiClient, apiUpload } from '@/lib/api-client';
import { useCurrentUser } from '@/hooks/use-auth';
import { LandingPageRenderer } from './landing-page-renderer';
import { LandingPagePreviewViewport } from './landing-page-preview-viewport';
import { LandingPageTemplateScheduleInput } from './landing-page-template-schedule-input';
import { LandingPageTemplateValueInput } from './landing-page-template-value-input';
import { LandingPageTemplateSlotGroup } from './landing-page-template-slot-group';
import { LandingPageTemplateFieldAi } from './landing-page-template-field-ai';
import {
  groupTemplateSlots,
  isTemplateSlotHidden,
  templateSlotLabel,
} from './landing-page-template-sidebar';
import './landing-page-template-content.css';

const BLOCK_LABELS: Record<string, string> = {
  Header: 'Điều hướng',
  Footer: 'Chân trang',
  SEO: 'SEO / tìm kiếm',
  Countdown: 'Lịch / đếm ngược',
  LeadForm: 'Biểu mẫu',
  Hero: 'Phần đầu trang',
  Benefits: 'Thông tin dịch vụ',
  Features: 'Đặc điểm nổi bật',
  Product: 'Sản phẩm / dịch vụ',
  Gallery: 'Hình ảnh tham khảo',
  CTA: 'Lời mời tư vấn',
  Guarantee: 'Chính sách',
  Pricing: 'Chi phí / gói dịch vụ',
  Testimonials: 'Cảm nhận khách hàng',
  FAQ: 'Giải đáp thắc mắc',
  Process: 'Cách gửi nhu cầu',
};

type TemplateServiceItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  durationMinutes: number;
};

type BusinessProfileBrief = {
  brandName?: string | null;
  companyName?: string | null;
  industry?: string | null;
  description?: string | null;
  productService?: string | null;
  targetCustomer?: string | null;
  usp?: string | null;
};

const INITIAL: TemplateContentBrief = {
  productName: '',
  brandName: '',
  description: '',
  targetCustomer: '',
  goal: 'consult',
  offer: '',
  outlineDirection: '',
  balanceCards: true,
  keepCountdown: true,
  useSmartMedia: true,
  imageIds: [],
};

const CUSTOM_SERVICE_VALUE = '__custom__';

type Props = {
  pageId: string;
  currentSpec: LandingPageSpec;
  onClose: () => void;
  onApply: (
    snapshot: LandingPageSpec,
    proposals: TemplateContentProposal[],
    selected: string[],
    images: TemplateContentImage[],
    confirmed: Record<string, string>,
    urlSource?: TemplateContentResult['urlSource'],
  ) => { applied: string[]; conflicts: string[]; spec?: LandingPageSpec };
};

export function LandingPageTemplateContentDialog({ pageId, currentSpec, onClose, onApply }: Props) {
  const currentUser = useCurrentUser();
  const orgId = currentUser.data?.organizationId || '';
  const storageKey = orgId ? `lp_tpl_ai_brief_v2:${orgId}:${pageId}` : '';

  const [snapshot, setSnapshot] = useState(() => structuredClone(currentSpec));
  const [brief, setBrief] = useState<TemplateContentBrief>(INITIAL);
  const [profileBrandFilled, setProfileBrandFilled] = useState(false);
  const [autoDescriptionHint, setAutoDescriptionHint] = useState(false);
  const [services, setServices] = useState<TemplateServiceItem[]>([]);
  const [serviceChoice, setServiceChoice] = useState<string>(CUSTOM_SERVICE_VALUE);
  const [businessType, setBusinessType] = useState('spa');

  const [result, setResult] = useState<TemplateContentResult | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState<Record<string, string>>({});
  const [contentScope, setContentScope] = useState<'preserve' | 'whole-page'>('preserve');
  const [wholePageApproved, setWholePageApproved] = useState(false);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [step, setStep] = useState<'info' | 'loading' | 'review' | 'applied'>('info');
  const [loadingStage, setLoadingStage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [library, setLibrary] = useState<TemplateContentImage[]>([]);
  const [activeBlock, setActiveBlock] = useState('');
  const [mobilePane, setMobilePane] = useState<'panel' | 'preview'>('panel');
  const [focusedSlotId, setFocusedSlotId] = useState('');
  const [previewFocusNote, setPreviewFocusNote] = useState('');
  const [showSlotOptions, setShowSlotOptions] = useState(false);
  const lastFocusedSlot = useRef('');
  const [generatedBrief, setGeneratedBrief] = useState('');
  const [balanceCards, setBalanceCards] = useState(true);
  const [appliedSummary, setAppliedSummary] = useState<{
    sectionCount: number;
    boxCount: number;
    slotCount: number;
    reviewIssueCount: number;
  } | null>(null);

  // URL source (inside Thông tin bổ sung)
  const [urlInput, setUrlInput] = useState(currentSpec.meta?.contentSource?.sourceUrl || '');
  const [urlSource, setUrlSource] = useState<TemplateUrlSource | null>(null);
  const [readingUrl, setReadingUrl] = useState(false);
  const [importedUrls, setImportedUrls] = useState<string[]>([]);
  const [importingUrl, setImportingUrl] = useState('');

  // Inline AI Brief Suggestions (description & targetCustomer)
  const [suggestField, setSuggestField] = useState<'description' | 'targetCustomer' | null>(null);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestOptions, setSuggestOptions] = useState<string[]>([]);
  const [suggestError, setSuggestError] = useState('');
  const [suggestWarning, setSuggestWarning] = useState('');
  const suggestAbortRef = useRef<AbortController | null>(null);
  const suggestTicketRef = useRef(0);
  const serviceDraftsRef = useRef(
    new Map<string, { brief: TemplateContentBrief; touched: Set<keyof TemplateContentBrief> }>(),
  );

  // Dedicated Outline builder state
  const [outlineData, setOutlineData] = useState<TemplateContentSectionPlan[] | null>(null);
  const [outlineExpanded, setOutlineExpanded] = useState<Record<string, boolean>>({});
  const [outlineContextKey, setOutlineContextKey] = useState('');
  const [outlineApproved, setOutlineApproved] = useState(false);
  const [outlineBusy, setOutlineBusy] = useState(false);
  const [outlineError, setOutlineError] = useState('');
  const outlineAbortRef = useRef<AbortController | null>(null);
  const outlineTicketRef = useRef(0);

  // Content generation abort & idempotency
  const generateAbortRef = useRef<AbortController | null>(null);
  const pendingGeneration = useRef<{ fingerprint: string; key: string } | null>(null);

  // Refs for focus & scrolling
  const [previewScale, setPreviewScale] = useState(1);
  const previewRef = useRef<HTMLDivElement>(null);
  const [previewElement, setPreviewElement] = useState<HTMLDivElement | null>(null);
  const attachPreview = useCallback((element: HTMLDivElement | null) => {
    previewRef.current = element;
    setPreviewElement(element);
  }, []);
  const panelRef = useRef<HTMLDivElement>(null);
  const brandInputRef = useRef<HTMLInputElement>(null);
  const serviceInputRef = useRef<HTMLInputElement>(null);
  const descInputRef = useRef<HTMLTextAreaElement>(null);
  const audienceInputRef = useRef<HTMLTextAreaElement>(null);
  const outlineDirRef = useRef<HTMLTextAreaElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const alive = useRef(true);
  const touchedBrief = useRef(new Set<keyof TemplateContentBrief>());
  const hydratedStorageRef = useRef(false);

  const liveManifest = useMemo(
    () => buildTemplateContentManifest(currentSpec, !!brief.originalPrice),
    [currentSpec, brief.originalPrice],
  );
  const primarySectionManifest = useMemo(
    () => liveManifest.sections.find((s) => s.blockId === liveManifest.primaryBoxSectionId) || null,
    [liveManifest],
  );
  const primaryBoxCount = liveManifest.primaryBoxCount || liveManifest.writableBoxes;

  const outlineInputFingerprint = useMemo(
    () =>
      JSON.stringify([
        brief.brandName.trim(),
        brief.productName.trim(),
        brief.description.trim(),
        brief.targetCustomer.trim(),
        brief.goal,
        brief.outlineDirection || '',
        liveManifest.structureFingerprint,
      ]),
    [
      brief.brandName,
      brief.productName,
      brief.description,
      brief.targetCustomer,
      brief.goal,
      brief.outlineDirection,
      liveManifest.structureFingerprint,
    ],
  );
  const outlineCurrent = Boolean(outlineData && outlineContextKey === outlineInputFingerprint);

  const pricingTargets = useMemo(
    () =>
      collectTemplateContentSlots(currentSpec, true).filter(
        (slot) => slot.blockType === 'Pricing' && slot.field === 'price',
      ),
    [currentSpec],
  );

  const pricePreview = useMemo(() => {
    try {
      return { offer: templatePriceOffer(brief), error: '' };
    } catch (err) {
      return {
        offer: undefined,
        error: err instanceof Error ? err.message : 'Giá không hợp lệ.',
      };
    }
  }, [brief]);

  const contextFingerprint = JSON.stringify({
    brief: { ...brief, approvedOutline: outlineCurrent ? outlineData : undefined },
    sourceId: urlSource?.sourceId,
    structureFingerprint: liveManifest.structureFingerprint,
  });

  const structureChanged = Boolean(
    result?.structureFingerprint &&
    result.structureFingerprint !== liveManifest.structureFingerprint,
  );
  const briefDirty = Boolean(result && (generatedBrief !== contextFingerprint || structureChanged));

  // Persist brief cleanly per org + page
  useEffect(() => {
    if (!storageKey || hydratedStorageRef.current) return;
    hydratedStorageRef.current = true;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<TemplateContentBrief>;
      if (!parsed || typeof parsed !== 'object') return;
      setBrief((prev) => ({
        ...prev,
        brandName: typeof parsed.brandName === 'string' ? parsed.brandName : prev.brandName,
        productName: typeof parsed.productName === 'string' ? parsed.productName : prev.productName,
        serviceId: typeof parsed.serviceId === 'string' ? parsed.serviceId : prev.serviceId,
        description: typeof parsed.description === 'string' ? parsed.description : prev.description,
        targetCustomer:
          typeof parsed.targetCustomer === 'string' ? parsed.targetCustomer : prev.targetCustomer,
        goal:
          parsed.goal === 'consult' || parsed.goal === 'booking' || parsed.goal === 'sales'
            ? parsed.goal
            : prev.goal,
        offer: typeof parsed.offer === 'string' ? parsed.offer : prev.offer,
        countdownPurpose:
          typeof parsed.countdownPurpose === 'string' ? parsed.countdownPurpose : '',
        countdownConfirmed: parsed.countdownConfirmed === true,
        schedule: typeof parsed.schedule === 'string' ? parsed.schedule : prev.schedule,
        keepCountdown:
          typeof parsed.keepCountdown === 'boolean' ? parsed.keepCountdown : prev.keepCountdown,
        useSmartMedia:
          typeof parsed.useSmartMedia === 'boolean' ? parsed.useSmartMedia : prev.useSmartMedia,
        outlineDirection:
          typeof parsed.outlineDirection === 'string'
            ? parsed.outlineDirection
            : prev.outlineDirection,
      }));
    } catch {
      /* ignore corrupt storage */
    }
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey || !hydratedStorageRef.current) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          brandName: brief.brandName,
          productName: brief.productName,
          serviceId: brief.serviceId,
          description: brief.description,
          targetCustomer: brief.targetCustomer,
          goal: brief.goal,
          offer: brief.offer,
          countdownPurpose: brief.countdownPurpose,
          countdownConfirmed: brief.countdownConfirmed,
          schedule: brief.schedule,
          keepCountdown: brief.keepCountdown,
          useSmartMedia: brief.useSmartMedia,
          outlineDirection: brief.outlineDirection,
        }),
      );
    } catch {
      /* ignore quota errors */
    }
  }, [
    storageKey,
    brief.brandName,
    brief.productName,
    brief.serviceId,
    brief.description,
    brief.targetCustomer,
    brief.goal,
    brief.offer,
    brief.countdownPurpose,
    brief.countdownConfirmed,
    brief.schedule,
    brief.keepCountdown,
    brief.useSmartMedia,
    brief.outlineDirection,
  ]);

  // Fetch org media, business profile, and active Spa services catalog
  useEffect(() => {
    alive.current = true;
    void apiClient<{ items: TemplateContentImage[] }>(`/landing-pages/${pageId}/media?scope=org`)
      .then((data) => {
        if (alive.current) setLibrary(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (alive.current)
          setError('Không tải được thư viện ảnh. Bạn có thể mở lại bảng để thử lại.');
      });

    void apiClient<BusinessProfileBrief>('/landing-pages/business-profile')
      .then((profile) => {
        if (!alive.current || !profile) return;
        const resolvedBrand = (profile.brandName || profile.companyName || '').trim();
        if (profile.industry) setBusinessType(profile.industry);
        setBrief((prev) => {
          const next = { ...prev };
          if (!next.brandName.trim() && resolvedBrand && !touchedBrief.current.has('brandName')) {
            next.brandName = resolvedBrand;
            setProfileBrandFilled(true);
          }
          if (
            !next.productName.trim() &&
            profile.productService?.trim() &&
            !touchedBrief.current.has('productName')
          ) {
            next.productName = profile.productService.trim();
          }
          if (
            !next.description.trim() &&
            profile.description?.trim() &&
            !touchedBrief.current.has('description')
          ) {
            next.description = profile.description.trim();
            setAutoDescriptionHint(true);
          }
          if (
            !next.targetCustomer.trim() &&
            profile.targetCustomer?.trim() &&
            !touchedBrief.current.has('targetCustomer')
          ) {
            next.targetCustomer = profile.targetCustomer.trim();
          }
          return next;
        });
      })
      .catch(() => {});

    void apiClient<{ items: TemplateServiceItem[] }>('/landing-pages/template-services')
      .then((data) => {
        if (!alive.current || !Array.isArray(data.items) || !data.items.length) return;
        setServices(data.items);
        setBrief((prev) => {
          const matched = prev.serviceId
            ? data.items.find((s) => s.id === prev.serviceId)
            : prev.productName.trim()
              ? data.items.find(
                  (s) =>
                    s.name.toLocaleLowerCase('vi') ===
                    prev.productName.trim().toLocaleLowerCase('vi'),
                )
              : data.items[0];
          if (!matched) {
            setServiceChoice(CUSTOM_SERVICE_VALUE);
            return prev;
          }
          setServiceChoice(matched.id);
          const next = { ...prev, serviceId: matched.id };
          if (!next.productName.trim() && !touchedBrief.current.has('productName')) {
            next.productName = matched.name;
          }
          if (
            !next.description.trim() &&
            matched.description.trim() &&
            !touchedBrief.current.has('description')
          ) {
            next.description = matched.description.trim();
            setAutoDescriptionHint(true);
          }
          return next;
        });
      })
      .catch(() => {});

    return () => {
      alive.current = false;
      suggestAbortRef.current?.abort();
      outlineAbortRef.current?.abort();
      generateAbortRef.current?.abort();
    };
  }, [pageId]);

  // Radix mounts Portal content after the first effect. Observe the attached
  // element, including its scrollbar/padding, rather than missing that mount.
  useEffect(() => {
    const element = previewElement;
    if (!element) return;
    const sync = () => {
      if (!element.clientWidth) return;
      const style = getComputedStyle(element);
      const available = Math.max(
        0,
        element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 1,
      );
      setPreviewScale(Math.min(1, available / (viewport === 'mobile' ? 390 : 1080)));
    };
    const observer = new ResizeObserver(sync);
    observer.observe(element);
    sync();
    return () => observer.disconnect();
  }, [previewElement, viewport, mobilePane]);

  // Focus alert on error
  useEffect(() => {
    if (!error) return;
    const frame = requestAnimationFrame(() => {
      errorRef.current?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [error, step]);

  const liveSlots = useMemo(
    () => new Map(collectTemplateContentSlots(currentSpec, true).map((slot) => [slot.id, slot])),
    [currentSpec],
  );

  const groups = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        blockType: string;
        label: string;
        description: string;
        slots: TemplateContentResult['slots'];
      }
    >();
    const activeSlots = result?.slots || collectTemplateContentSlots(snapshot);
    for (const slot of activeSlots) {
      const existing = map.get(slot.blockId);
      if (existing) {
        existing.slots.push(slot);
      } else {
        const outlineItem = (result?.outline || outlineData)?.find(
          (s) => s.blockId === slot.blockId,
        );
        map.set(slot.blockId, {
          id: slot.blockId,
          blockType: slot.blockType,
          label: BLOCK_LABELS[slot.blockType] || slot.blockType,
          description: outlineItem?.question || '',
          slots: [slot],
        });
      }
    }
    const order = new Map(currentSpec.blocks.map((block, index) => [block.id, index]));
    return [...map.values()].sort(
      (a, b) =>
        (a.id === '@page'
          ? Number.MAX_SAFE_INTEGER
          : (order.get(a.id) ?? Number.MAX_SAFE_INTEGER - 1)) -
        (b.id === '@page'
          ? Number.MAX_SAFE_INTEGER
          : (order.get(b.id) ?? Number.MAX_SAFE_INTEGER - 1)),
    );
  }, [result, snapshot, outlineData, currentSpec.blocks]);

  const availableImages = useMemo(() => {
    const merged = [...library];
    for (const img of result?.images || []) {
      if (!merged.some((item) => item.id === img.id)) merged.push(img);
    }
    for (const img of TEMPLATE_SMART_MEDIA_CATALOG) {
      if (!merged.some((item) => item.id === img.id)) merged.push(img);
    }
    return merged;
  }, [library, result?.images]);

  const hasActiveCountdown = useMemo(
    () =>
      currentSpec.blocks.some((b) => b.type === 'Countdown' && b.enabled !== false && !b.hidden),
    [currentSpec.blocks],
  );
  const hasImageSlots = useMemo(
    () => [...liveSlots.values()].some((s) => s.kind === 'image' && s.blockId !== '@page'),
    [liveSlots],
  );
  const quickOfferChips = useMemo(() => {
    const hay = `${businessType} ${brief.brandName} ${brief.productName}`.toLocaleLowerCase('vi');
    if (/chân mày|điêu khắc|phun mày|dáng mày|phun xăm/.test(hay)) {
      return [
        'Tư vấn & phác thảo dáng mày 1:1 theo khuôn mặt',
        'Giữ khung giờ tư vấn riêng chu đáo trong tuần',
        'Nhận báo giá minh bạch qua Zalo trước khi làm',
      ];
    }
    if (/spa|chăm sóc da|clinic|thẩm mỹ|gội đầu|massage|làm đẹp/.test(hay)) {
      return [
        'Tư vấn 1:1 liệu trình phù hợp tình trạng thực tế',
        'Giữ khung giờ hẹn riêng không phải chờ đợi',
        'Nhận báo giá minh bạch qua Zalo trước khi đến',
      ];
    }
    return [
      'Tư vấn 1:1 phương án sát nhu cầu thực tế',
      'Nhận báo giá chi tiết, minh bạch trước khi chọn',
      'Hỗ trợ giải đáp nhanh qua SĐT / Zalo',
    ];
  }, [businessType, brief.brandName, brief.productName]);

  const previewOutcome = useMemo(
    () =>
      result
        ? applyTemplateContent(
            currentSpec,
            snapshot,
            result.proposals,
            selected,
            availableImages,
            confirmed,
          )
        : null,
    [currentSpec, snapshot, result, selected, availableImages, confirmed],
  );

  const preview = previewOutcome?.spec || currentSpec;
  const conflictIds = previewOutcome?.conflicts || [];

  const reviewIssues = useMemo(
    () =>
      result
        ? reviewTemplateContent(preview, result.slots, result.proposals, {
            brief,
            snapshot,
            images: availableImages,
          })
        : [],
    [preview, result, brief, snapshot, availableImages],
  );

  const reviewGroups = useMemo(() => {
    const map = new Map<
      string,
      { blockId: string; slotIds: string[]; count: number; message: string }
    >();
    for (const issue of reviewIssues) {
      const group = map.get(issue.blockId);
      if (group) {
        group.slotIds = [...new Set([...group.slotIds, ...issue.slotIds])];
        group.count++;
      } else {
        map.set(issue.blockId, {
          blockId: issue.blockId,
          slotIds: issue.slotIds,
          count: 1,
          message: issue.message,
        });
      }
    }
    return [...map.values()];
  }, [reviewIssues]);

  const applicationStats = useMemo(
    () =>
      result && previewOutcome
        ? summarizeTemplateContentApplication(
            preview,
            result.slots,
            result.proposals,
            previewOutcome.applied,
          )
        : null,
    [result, previewOutcome, preview],
  );

  const liveCoverage = useMemo(() => {
    if (!result) return null;
    return (
      result.boxCoverage ||
      summarizeTemplateBoxCoverage(
        result.slots,
        result.proposals,
        buildTemplateContentManifest(snapshot, !!brief.originalPrice),
        result.outline,
      )
    );
  }, [result, snapshot, brief.originalPrice]);

  const retainedProtectedCount = result
    ? result.protectedSlotIds.filter(
        (id) => liveSlots.has(id) && !liveSlots.get(id)!.locked && !selected.includes(id),
      ).length
    : 0;
  const retainedLockedCount = result
    ? result.slots.filter(
        (slot) =>
          slot.locked && slot.kind !== 'visibility' && !isTemplateSlotHidden(slot, currentSpec),
      ).length
    : 0;
  const retainedHiddenCount = result
    ? result.slots.filter(
        (slot) => slot.kind !== 'visibility' && isTemplateSlotHidden(slot, currentSpec),
      ).length
    : 0;
  const wholePageApprovalRequired = contentScope === 'whole-page' && !wholePageApproved;
  const controlIssues = useMemo(
    () => (result ? templateContentControlIssues(result.slots, result.proposals, selected) : []),
    [result, selected],
  );
  const applyBlockedReason = busy
    ? 'Đang xử lý nội dung. Vui lòng chờ.'
    : briefDirty
      ? 'Thông tin hoặc bố cục đã đổi. Tạo lại đề xuất trước khi áp dụng.'
      : wholePageApprovalRequired
        ? 'Bạn chưa duyệt phạm vi thay thế toàn trang. Các vị trí khóa luôn được giữ nguyên.'
        : !selected.length
          ? 'Chưa chọn nội dung để áp dụng. Mở một phần và chọn nội dung cần dùng.'
          : controlIssues.length
            ? controlIssues[0]!.message
            : conflictIds.length
              ? 'Có nội dung vừa thay đổi hoặc nhóm giá chưa được chọn đủ. Kiểm tra lại trước khi áp dụng.'
              : '';

  function invalidateAsyncSuggestions() {
    suggestAbortRef.current?.abort();
    suggestTicketRef.current += 1;
    setSuggestLoading(false);
    setSuggestField(null);
    setSuggestOptions([]);
    setSuggestError('');
    setSuggestWarning('');
  }

  function cancelOutlineRequest() {
    outlineAbortRef.current?.abort();
    outlineTicketRef.current += 1;
    setOutlineBusy(false);
  }

  function changeBrief<K extends keyof TemplateContentBrief>(
    key: K,
    value: TemplateContentBrief[K],
  ) {
    touchedBrief.current.add(key);
    if (key === 'brandName') setProfileBrandFilled(false);
    if (key === 'description') setAutoDescriptionHint(false);
    if (key === 'brandName' || key === 'productName') {
      invalidateAsyncSuggestions();
    }
    if (outlineBusy) cancelOutlineRequest();
    setOutlineError('');
    setError('');
    setFeedback('');
    setBrief((prev) => ({ ...prev, [key]: value }));
  }

  function handleSelectService(nextId: string) {
    serviceDraftsRef.current.set(brief.serviceId || CUSTOM_SERVICE_VALUE, {
      brief: structuredClone(brief),
      touched: new Set(touchedBrief.current),
    });
    setServiceChoice(nextId);
    invalidateAsyncSuggestions();
    if (outlineBusy) cancelOutlineRequest();
    setOutlineError('');
    setError('');
    setFeedback('');
    if (nextId === CUSTOM_SERVICE_VALUE) {
      const saved = serviceDraftsRef.current.get(CUSTOM_SERVICE_VALUE);
      touchedBrief.current = saved ? new Set(saved.touched) : new Set(['brandName']);
      setBrief((prev) =>
        switchTemplateServiceBrief(prev, { id: '', name: '', description: '' }, saved?.brief),
      );
      requestAnimationFrame(() => serviceInputRef.current?.focus());
      return;
    }
    const found = services.find((item) => item.id === nextId);
    if (!found) return;
    const saved = serviceDraftsRef.current.get(found.id);
    touchedBrief.current = saved ? new Set(saved.touched) : new Set(['brandName', 'productName']);
    setAutoDescriptionHint(!saved?.touched.has('description'));
    setBrief((prev) => switchTemplateServiceBrief(prev, found, saved?.brief));
  }

  async function requestFieldSuggestion(field: 'description' | 'targetCustomer') {
    if (busy || uploading) return;
    if (!brief.productName.trim() && !businessType.trim()) {
      setError('Nhập tên dịch vụ trước khi dùng Gợi ý AI.');
      serviceInputRef.current?.focus();
      return;
    }
    suggestAbortRef.current?.abort();
    const controller = new AbortController();
    suggestAbortRef.current = controller;
    const ticket = ++suggestTicketRef.current;
    setSuggestField(field);
    setSuggestLoading(true);
    setSuggestError('');
    setSuggestWarning('');
    setSuggestOptions([]);
    try {
      const data = await apiClient<LandingPageBriefSuggestResponse>(
        '/landing-pages/ai-suggest-brief',
        {
          method: 'POST',
          signal: controller.signal,
          body: JSON.stringify({
            field,
            businessType: businessType || 'spa',
            brandName: brief.brandName.trim(),
            productService: brief.productName.trim(),
            description: brief.description.trim(),
            targetCustomer: brief.targetCustomer.trim(),
            pageGoal: brief.goal,
            idempotencyKey: `lp-tpl-suggest-${crypto.randomUUID()}`,
          }),
        },
      );
      if (controller.signal.aborted || ticket !== suggestTicketRef.current || !alive.current)
        return;
      if (!Array.isArray(data.options) || data.options.length !== 3) {
        throw new Error('Chưa nhận được gợi ý phù hợp. Vui lòng thử lại.');
      }
      setSuggestOptions(data.options);
      setSuggestWarning(data.warning || '');
    } catch (err) {
      if (controller.signal.aborted || ticket !== suggestTicketRef.current || !alive.current)
        return;
      setSuggestError(
        err instanceof Error ? err.message : 'Chưa lấy được gợi ý. Vui lòng thử lại.',
      );
    } finally {
      if (ticket === suggestTicketRef.current && alive.current) {
        setSuggestLoading(false);
      }
    }
  }

  function applySuggestion(field: 'description' | 'targetCustomer', text: string) {
    touchedBrief.current.add(field);
    if (field === 'description') setAutoDescriptionHint(false);
    setBrief((prev) => ({ ...prev, [field]: text }));
    invalidateAsyncSuggestions();
    setFeedback('Đã dùng gợi ý. Bạn vẫn có thể chỉnh sửa lại nội dung.');
  }

  async function generateOutlineOnly() {
    if (outlineBusy || busy || uploading) return;
    setOutlineError('');
    setError('');
    setFeedback('');
    if (!brief.brandName.trim()) {
      setOutlineError('Nhập thương hiệu trước để dàn ý đúng Spa của bạn.');
      brandInputRef.current?.focus();
      return;
    }
    if (!brief.productName.trim()) {
      setOutlineError('Nhập tên dịch vụ trước khi tạo dàn ý.');
      serviceInputRef.current?.focus();
      return;
    }
    const dirCheck = validateOutlineDirection(brief.outlineDirection, primaryBoxCount);
    if (!dirCheck.ok) {
      setOutlineError(dirCheck.error);
      outlineDirRef.current?.focus();
      return;
    }
    outlineAbortRef.current?.abort();
    const controller = new AbortController();
    outlineAbortRef.current = controller;
    const ticket = ++outlineTicketRef.current;
    const requestKey = outlineInputFingerprint;
    setOutlineBusy(true);
    try {
      const data = await apiClient<TemplateContentOutlineResult>(
        `/landing-pages/${pageId}/ai-template-content/outline`,
        {
          method: 'POST',
          signal: controller.signal,
          body: JSON.stringify({
            brief: {
              ...brief,
              imageIds: brief.imageIds,
            },
            snapshot: structuredClone(currentSpec),
            sourceId: urlSource?.sourceId,
            idempotencyKey: `lp-outline-${crypto.randomUUID()}`,
          }),
        },
      );
      if (controller.signal.aborted || ticket !== outlineTicketRef.current || !alive.current)
        return;
      setOutlineData(data.outline);
      setOutlineExpanded({});
      setOutlineContextKey(requestKey);
      setOutlineApproved(false);
      setFeedback(
        data.warning ||
          'Đã tạo dàn ý theo dịch vụ và số hộp của mẫu, chưa viết nội dung vào bản nháp.',
      );
    } catch (err) {
      if (controller.signal.aborted || ticket !== outlineTicketRef.current || !alive.current)
        return;
      setOutlineError(
        err instanceof Error ? err.message : 'Chưa tạo được dàn ý. Vui lòng thử lại.',
      );
    } finally {
      if (ticket === outlineTicketRef.current && alive.current) {
        setOutlineBusy(false);
      }
    }
  }

  function updateOutlineHeading(blockId: string, nextHeading: string) {
    if (!outlineData) return;
    setOutlineApproved(false);
    setOutlineError('');
    setOutlineData(
      outlineData.map((section) =>
        section.blockId === blockId ? { ...section, question: nextHeading } : section,
      ),
    );
  }

  function updateOutlineBoxIdea(blockId: string, boxId: string, nextIdea: string) {
    if (!outlineData) return;
    setOutlineApproved(false);
    setOutlineError('');
    setOutlineData(
      outlineData.map((section) =>
        section.blockId === blockId && section.boxes
          ? {
              ...section,
              boxes: section.boxes.map((box) =>
                box.boxId === boxId ? { ...box, idea: nextIdea } : box,
              ),
            }
          : section,
      ),
    );
  }

  function approveCurrentOutline() {
    if (!outlineCurrent || !outlineData) {
      setOutlineError('Dàn ý chưa khớp thông tin mới. Hãy tạo lại Outline.');
      return;
    }
    const check = validateApprovedOutline(outlineData, liveManifest);
    if (!check.ok) {
      setOutlineError(check.error);
      return;
    }
    setOutlineError('');
    setOutlineApproved(true);
    setFeedback('Đã chọn dàn ý. Nội dung sẽ được viết theo đúng tiêu đề và từng ý của bạn.');
  }

  function proposal(id: string) {
    return result?.proposals.find((value) => value.slotId === id);
  }

  function protect(id: string) {
    return Boolean(result?.protectedSlotIds.includes(id)) && confirmed[id] === undefined;
  }

  function toggle(id: string, checked: boolean) {
    const priceGroupId = proposal(id)?.priceGroupId;
    const ids = priceGroupId
      ? result!.proposals.filter((p) => p.priceGroupId === priceGroupId).map((p) => p.slotId)
      : [id];
    if (priceGroupId && checked && ids.some((key) => protect(key) || liveSlots.get(key)?.locked)) {
      setError('Cần xác nhận thay thế hoặc mở khóa cả giá gốc và giá bán trước khi chọn.');
      return;
    }
    setSelected((values) =>
      checked ? [...new Set([...values, ...ids])] : values.filter((value) => !ids.includes(value)),
    );
  }

  function patchProposal(id: string, patch: Partial<TemplateContentProposal>) {
    setResult((value) =>
      value
        ? {
            ...value,
            proposals: value.proposals.map((p) =>
              p.slotId === id
                ? {
                    ...p,
                    ...patch,
                    source: patch.source || 'user',
                    validationIssue: undefined,
                    action: undefined,
                    status: (patch.text ?? patch.imageId ?? p.text ?? p.imageId)?.trim()
                      ? 'ready'
                      : 'missing',
                  }
                : p,
            ),
          }
        : value,
    );
  }

  function openAdvancedSectionTarget(elementId: string) {
    requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector<HTMLElement>(`#${elementId}`);
      for (
        let parent = target?.parentElement;
        parent && parent !== panelRef.current;
        parent = parent.parentElement
      ) {
        if (parent instanceof HTMLDetailsElement) parent.open = true;
      }
      target?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      (target?.matches('input,button,label')
        ? target
        : target?.querySelector<HTMLElement>('button,input')
      )?.focus();
    });
  }

  function editPriceFacts(field: string) {
    setStep('info');
    requestAnimationFrame(() => {
      const id =
        field === 'endsAt' || field === 'clockMode'
          ? 'ab-schedule'
          : field === 'originalPrice'
            ? 'ab-original-price'
            : 'ab-sale-price';
      const target = panelRef.current?.querySelector<HTMLElement>(`#${id}`);
      for (
        let parent = target?.parentElement;
        parent && parent !== panelRef.current;
        parent = parent.parentElement
      )
        if (parent instanceof HTMLDetailsElement) parent.open = true;
      target?.scrollIntoView({ block: 'nearest' });
      (target?.matches('input,button')
        ? target
        : target?.querySelector<HTMLElement>('button')
      )?.focus();
    });
  }

  function scrollPreviewTo(target: HTMLElement) {
    const pane = previewRef.current;
    if (!pane) return;
    const top =
      target.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 36;
    pane.scrollTo({
      top: Math.max(0, top),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }

  function highlightSlot(id: string, scroll: boolean) {
    const pane = previewRef.current,
      slot = result?.slots.find((s) => s.id === id);
    if (!pane || !slot || slot.blockId === '@page') return;
    pane
      .querySelectorAll('[data-template-ai-highlight]')
      .forEach((node) => node.removeAttribute('data-template-ai-highlight'));
    const block = pane.querySelector<HTMLElement>(
      `[data-lp-block-id="${CSS.escape(slot.blockId)}"]`,
    );
    const fieldKey = slot.elementId?.slice(slot.blockId.length + 2);
    const fieldTarget = fieldKey
      ? block?.querySelector<HTMLElement>(
          `[data-lp-field-anchor="${CSS.escape(fieldKey)}"], [data-lp-inline-field="${CSS.escape(fieldKey)}"]`,
        )
      : null;
    const target =
      fieldTarget ||
      (slot.elementId
        ? pane.querySelector<HTMLElement>(`[data-lp-element-id="${CSS.escape(slot.elementId)}"]`)
        : null);
    const hiddenKeys = [
      slot.id,
      slot.elementId,
      slot.itemId ? `${slot.blockId}::item:${slot.itemId}` : '',
    ];
    const hidden =
      slot.blockHidden || hiddenKeys.some((key) => key && currentSpec.meta?.elementHidden?.[key]);
    const visible = (element: HTMLElement | null) =>
      !!element &&
      element.getClientRects().length > 0 &&
      element.getBoundingClientRect().height > 0 &&
      getComputedStyle(element).visibility !== 'hidden';
    if (
      !hidden &&
      pane.closest('.lp-template-ai-preview-zone')?.getBoundingClientRect().height === 0
    ) {
      if (scroll)
        setPreviewFocusNote(
          'Vị trí đã sẵn sàng. Bấm “Xem vị trí” để xem, nội dung đang nhập được giữ nguyên.',
        );
      return;
    }
    if (hidden || !visible(block)) {
      if (scroll)
        setPreviewFocusNote(
          'Vị trí đang ẩn hoặc chưa có trên bản xem trước. Nội dung gốc được giữ nguyên.',
        );
      return;
    }
    const exact = visible(target),
      anchor = exact ? target! : block!;
    anchor.setAttribute('data-template-ai-highlight', 'true');
    if (scroll) {
      scrollPreviewTo(anchor);
      setPreviewFocusNote(
        exact
          ? `Đang xem vị trí: ${slot.label}`
          : 'Ô này dùng chung vùng hiển thị. Đang xem Section chứa nội dung.',
      );
    }
  }

  function focusSlot(id: string, force = false) {
    const slot = result?.slots.find((s) => s.id === id);
    if (!slot) return;
    setActiveBlock(slot.blockId);
    setFocusedSlotId(id);
    if (slot.blockId === '@page') {
      setPreviewFocusNote(
        'Thông tin hiển thị khi tìm kiếm hoặc chia sẻ, không phải chữ trên trang.',
      );
      return;
    }
    if (lastFocusedSlot.current === id && !force) return;
    lastFocusedSlot.current = id;
    requestAnimationFrame(() => highlightSlot(id, true));
  }

  useEffect(() => {
    if (!focusedSlotId) return;
    const frame = requestAnimationFrame(() => highlightSlot(focusedSlotId, false));
    return () => cancelAnimationFrame(frame);
    // Re-mark replaced renderer nodes without scrolling on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview, focusedSlotId]);

  function focusBlock(id: string) {
    setActiveBlock(id);
    setFocusedSlotId('');
    lastFocusedSlot.current = '';
    previewRef.current
      ?.querySelectorAll('[data-template-ai-highlight]')
      .forEach((node) => node.removeAttribute('data-template-ai-highlight'));
    if (id === '@page') {
      setPreviewFocusNote(
        'Thông tin hiển thị khi tìm kiếm hoặc chia sẻ, không phải chữ trên trang.',
      );
      return;
    }
    requestAnimationFrame(() => {
      const block = previewRef.current?.querySelector<HTMLElement>(
        `[data-lp-block-id="${CSS.escape(id)}"]`,
      );
      if (block) {
        scrollPreviewTo(block);
        setPreviewFocusNote('Bạn đang xem Section được chọn.');
      }
    });
  }

  function focusReviewIssue(blockId: string, slotId?: string) {
    focusBlock(blockId);
    requestAnimationFrame(() => {
      const detail = panelRef.current?.querySelector<HTMLDetailsElement>(
        `[data-template-content-block="${CSS.escape(blockId)}"]`,
      );
      if (!detail) return;
      detail.open = true;
      const row = slotId
        ? detail.querySelector<HTMLElement>(`[data-slot-row="${CSS.escape(slotId)}"]`)
        : null;
      for (
        let parent = row?.parentElement;
        parent && parent !== detail;
        parent = parent.parentElement
      )
        if (parent instanceof HTMLDetailsElement) parent.open = true;
      (row || detail).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      if (slotId) focusSlot(slotId, true);
    });
  }

  function viewBlockPosition(blockId: string) {
    const slot = result?.slots.find((s) => s.id === focusedSlotId && s.blockId === blockId);
    if (window.matchMedia('(max-width: 960px)').matches) setMobilePane('preview');
    requestAnimationFrame(() => (slot ? focusSlot(slot.id, true) : focusBlock(blockId)));
  }

  async function generate(blockId?: string) {
    if (busy || uploading || outlineBusy) return;
    setError('');
    setOutlineError('');
    setFeedback('');

    if (!brief.brandName.trim() && !urlSource) {
      setError('Nhập tên thương hiệu để nội dung được viết đúng Spa / doanh nghiệp của bạn.');
      brandInputRef.current?.focus();
      return;
    }
    if (!brief.productName.trim() && !urlSource) {
      setError('Nhập tên dịch vụ hoặc sản phẩm trước khi tạo đề xuất.');
      serviceInputRef.current?.focus();
      return;
    }
    if (!brief.description.trim() && !urlSource) {
      setError('Nhập mô tả dịch vụ hoặc bấm «Gợi ý AI» để điền nhanh.');
      descInputRef.current?.focus();
      return;
    }
    if (!brief.targetCustomer.trim() && !urlSource) {
      setError('Nhập khách hàng mục tiêu hoặc bấm «Gợi ý AI» để điền nhanh.');
      audienceInputRef.current?.focus();
      return;
    }

    // Validate Outline if user generated/edited one or entered outlineDirection
    let approvedOutlinePayload: TemplateContentSectionPlan[] | undefined;
    if (outlineCurrent && outlineData) {
      const check = validateApprovedOutline(outlineData, liveManifest);
      if (!check.ok) {
        setOutlineError(check.error);
        return;
      }
      approvedOutlinePayload = outlineData;
    } else if (brief.outlineDirection?.trim()) {
      const dirCheck = validateOutlineDirection(brief.outlineDirection, primaryBoxCount);
      if (!dirCheck.ok) {
        setOutlineError(dirCheck.error);
        outlineDirRef.current?.focus();
        return;
      }
    }

    const base = blockId ? snapshot : structuredClone(currentSpec);
    const controller = new AbortController();
    generateAbortRef.current?.abort();
    generateAbortRef.current = controller;

    setBusy(true);
    if (!blockId) {
      setStep('loading');
      setLoadingStage(0);
    }
    setWholePageApproved(false);

    const stageTimer1 = !blockId ? window.setTimeout(() => setLoadingStage(1), 500) : undefined;
    const stageTimer2 = !blockId ? window.setTimeout(() => setLoadingStage(2), 1400) : undefined;

    try {
      const payloadBrief: TemplateContentBrief = {
        ...brief,
        balanceCards,
        ...(approvedOutlinePayload ? { approvedOutline: approvedOutlinePayload } : {}),
      };
      const clean = normalizeTemplateContentBrief(payloadBrief, !!urlSource);
      const generationContext = JSON.stringify({
        brief: { ...brief, approvedOutline: approvedOutlinePayload },
        sourceId: urlSource?.sourceId,
        structureFingerprint: liveManifest.structureFingerprint,
      });
      const fingerprint = JSON.stringify({
        brief: clean,
        sourceId: urlSource?.sourceId,
        snapshot: base,
        blockId,
      });
      if (pendingGeneration.current?.fingerprint !== fingerprint) {
        pendingGeneration.current = { fingerprint, key: crypto.randomUUID() };
      }

      const data = await apiClient<TemplateContentResult>(
        `/landing-pages/${pageId}/ai-template-content`,
        {
          method: 'POST',
          signal: controller.signal,
          body: JSON.stringify({
            brief: clean,
            snapshot: base,
            blockId,
            sourceId: urlSource?.sourceId,
            idempotencyKey: pendingGeneration.current.key,
          }),
        },
      );
      if (controller.signal.aborted || !alive.current) return;
      setLoadingStage(3);
      pendingGeneration.current = null;

      const nextOutlineState = !blockId && data.outline ? data.outline : approvedOutlinePayload;
      if (blockId && result) {
        const updatedIds = new Set(data.slots.map((s) => s.id));
        const nextProposals = result.proposals.map(
          (p) => data.proposals.find((next) => next.slotId === p.slotId) || p,
        );
        const nextCoverage = summarizeTemplateBoxCoverage(
          result.slots,
          nextProposals,
          buildTemplateContentManifest(snapshot, !!brief.originalPrice),
          data.outline || result.outline,
        );
        setResult({
          ...result,
          source: data.source,
          warning: data.warning,
          outline: data.outline || result.outline,
          boxCoverage: nextCoverage,
          validationSummary: data.validationSummary,
          proposals: nextProposals,
        });
        setSelected((values) =>
          values
            .filter((id) => !updatedIds.has(id))
            .concat(
              data.proposals
                .filter(
                  (p) =>
                    (p.status === 'ready' || (p.status === 'missing' && p.action === 'hide')) &&
                    !data.protectedSlotIds.includes(p.slotId),
                )
                .map((p) => p.slotId),
            ),
        );
        setFeedback('Đã viết lại riêng phần đã chọn. Các phần khác được giữ nguyên.');
      } else {
        setSnapshot(base);
        setResult(data);
        setConfirmed({});
        if (data.outline) {
          setOutlineData(data.outline);
          setOutlineContextKey(outlineInputFingerprint);
        }
        setSelected(
          selectTemplateContentProposals(base, data.proposals, data.protectedSlotIds).selectedIds,
        );
        const first =
          data.slots.find((slot) => slot.blockType === 'Hero')?.blockId ||
          data.slots[0]?.blockId ||
          '';
        setActiveBlock(first);
      }
      const syncedGenerationContext = JSON.stringify({
        brief: { ...brief, approvedOutline: nextOutlineState },
        sourceId: urlSource?.sourceId,
        structureFingerprint: liveManifest.structureFingerprint,
      });
      setGeneratedBrief(syncedGenerationContext || generationContext);
      setStep('review');
    } catch (err) {
      if (controller.signal.aborted || !alive.current) return;
      if (err && typeof err === 'object' && 'code' in err && err.code === 'URL_SOURCE_EXPIRED') {
        setUrlSource(null);
      }
      setError(err instanceof Error ? err.message : 'Không thể tạo nội dung. Vui lòng thử lại.');
      if (!blockId) setStep('info');
    } finally {
      if (stageTimer1) clearTimeout(stageTimer1);
      if (stageTimer2) clearTimeout(stageTimer2);
      if (alive.current) {
        setBusy(false);
        setReadingUrl(false);
      }
    }
  }

  function stopGenerate() {
    generateAbortRef.current?.abort();
    setBusy(false);
    setStep('info');
    setFeedback('Đã dừng tạo nội dung. Thông tin bạn đã nhập được giữ nguyên.');
  }

  async function readUrl() {
    setError('');
    const raw = urlInput.trim();
    if (!raw) {
      setError('Nhập URL trang công khai trước khi đọc.');
      return;
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error();
    } catch {
      setError('URL không hợp lệ. Ví dụ: https://example.com/dich-vu.');
      return;
    }
    setUrlInput(parsedUrl.href);
    setBusy(true);
    setReadingUrl(true);
    try {
      const data = await apiClient<TemplateUrlReadResult>(
        `/landing-pages/${pageId}/ai-template-content/read-url`,
        { method: 'POST', body: JSON.stringify({ url: parsedUrl.href }) },
      );
      if (!alive.current) return;
      setUrlSource(data.source);
      setImportedUrls([]);
      setBrief((prev) => ({
        ...prev,
        productName: prev.productName.trim() ? prev.productName : data.brief.productName || '',
        brandName: prev.brandName.trim() ? prev.brandName : data.brief.brandName || '',
        description: prev.description.trim() ? prev.description : data.brief.description || '',
        targetCustomer: prev.targetCustomer.trim()
          ? prev.targetCustomer
          : data.brief.targetCustomer || '',
      }));
      setFeedback('Đã đọc nguồn URL công khai. Các thông tin bạn đang nhập vẫn được giữ.');
    } catch (err) {
      if (alive.current) {
        setUrlSource(null);
        setError(err instanceof Error ? err.message : 'Không đọc được nội dung từ URL này.');
      }
    } finally {
      if (alive.current) {
        setBusy(false);
        setReadingUrl(false);
      }
    }
  }

  async function importUrlImage(imageUrl: string) {
    if (!urlSource) return;
    setBusy(true);
    setImportingUrl(imageUrl);
    setError('');
    try {
      const data = await apiClient<{ image?: TemplateContentImage }>(
        `/landing-pages/${pageId}/ai-template-content/import-url-image`,
        { method: 'POST', body: JSON.stringify({ sourceId: urlSource.sourceId, imageUrl }) },
      );
      if (!alive.current || !data.image) return;
      const image = data.image;
      setLibrary((prev) => [...prev.filter((item) => item.id !== image.id), image]);
      setImportedUrls((prev) => [...prev, imageUrl]);
    } catch (err) {
      if (alive.current) {
        setError(err instanceof Error ? err.message : 'Không nhập được ảnh vào thư viện.');
      }
    } finally {
      if (alive.current) {
        setBusy(false);
        setImportingUrl('');
      }
    }
  }

  async function uploadImage(file?: File) {
    if (!file) return;
    setError('');
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError('Chọn ảnh JPG, PNG, WebP hoặc GIF tối đa 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const uploaded = await apiUpload<{ url: string }>(
        `/landing-pages/${pageId}/upload-image`,
        form,
      );
      const data = await apiClient<{ items: TemplateContentImage[] }>(
        `/landing-pages/${pageId}/media?scope=org`,
      );
      if (!alive.current) return;
      setLibrary(data.items);
      const item = data.items.find((image) => image.url === uploaded.url);
      if (!item) throw new Error('Ảnh chưa xuất hiện trong thư viện.');
      setBrief((prev) => ({
        ...prev,
        imageIds: [...new Set([...prev.imageIds, item.id])].slice(0, 30),
        primaryImageId: prev.primaryImageId || item.id,
      }));
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : 'Không tải được ảnh.');
    } finally {
      if (alive.current) setUploading(false);
    }
  }

  function approveCompleteReview() {
    if (!result) return;
    const choice = selectTemplateContentProposals(
      currentSpec,
      result.proposals,
      result.protectedSlotIds,
      true,
    );
    const hiddenCount = result.proposals.filter(
      (p) => choice.selectedIds.includes(p.slotId) && p.action === 'hide',
    ).length;
    if (
      !window.confirm(
        `Duyệt toàn trang: áp dụng ${choice.selectedIds.length - hiddenCount} vị trí (gồm ${choice.protectedCount} vị trí đã chỉnh cần thay thế), ẩn ${hiddenCount} khối/ảnh thiếu dữ kiện; giữ nguyên ${choice.lockedCount} vị trí khóa. Chỉ cập nhật bản nháp, có thể hoàn tác. Bạn có đồng ý?`,
      )
    ) {
      return;
    }
    setConfirmed((prev) => ({
      ...prev,
      ...choice.confirmedValues,
    }));
    setSelected(choice.selectedIds);
    setWholePageApproved(true);
  }

  async function apply() {
    if (!result || !selected.length || briefDirty) return;
    if (controlIssues.length) {
      setError(controlIssues[0]!.message);
      focusReviewIssue(
        result.slots.find((slot) => slot.id === controlIssues[0]!.slotId)?.blockId || '',
        controlIssues[0]!.slotId,
      );
      return;
    }
    if (wholePageApprovalRequired) {
      setError(
        'Duyệt thay thế toàn trang trước khi áp dụng. Các vị trí khóa luôn được giữ nguyên.',
      );
      return;
    }
    if (
      reviewIssues.length &&
      !window.confirm(
        `Bản xem trước còn ${reviewIssues.length} mục cần rà soát. Áp dụng các vị trí đã chọn vào bản nháp và chỉnh tiếp sau? Trang đang public chưa thay đổi.`,
      )
    ) {
      return;
    }
    setError('');
    setBusy(true);
    try {
      const ids = [
        ...new Set(
          result.proposals
            .filter((p) => selected.includes(p.slotId) && p.imageId)
            .map((p) => p.imageId!),
        ),
      ];
      const catalogImages = ids
        .map((id) => resolveTemplateCatalogImage(id))
        .filter((img): img is TemplateContentImage => Boolean(img));
      const userImageIds = ids.filter((id) => !resolveTemplateCatalogImage(id));
      const verified = await apiClient<{ images: TemplateContentImage[] }>(
        `/landing-pages/${pageId}/ai-template-content/validate-images`,
        { method: 'POST', body: JSON.stringify({ imageIds: userImageIds }) },
      );
      if (!alive.current) return;
      const verifiedAllImages = [
        ...verified.images,
        ...catalogImages.filter((c) => !verified.images.some((v) => v.id === c.id)),
      ];
      const outcome = onApply(
        snapshot,
        result.proposals,
        selected,
        verifiedAllImages,
        confirmed,
        result.urlSource,
      );
      if (outcome.conflicts.length) {
        setError(
          'Có vị trí vừa thay đổi hoặc nhóm giá chưa được chọn đủ. Hãy tạo lại đề xuất hoặc kiểm tra lại nhóm giá.',
        );
        return;
      }
      if (!outcome.applied.length) {
        setError('Không có đề xuất hợp lệ để áp dụng. Kiểm tra vị trí đã chọn.');
        return;
      }
      const appliedSpec =
        outcome.spec ||
        applyTemplateContent(
          currentSpec,
          snapshot,
          result.proposals,
          selected,
          verifiedAllImages,
          confirmed,
        ).spec;
      const stats = summarizeTemplateContentApplication(
        appliedSpec,
        result.slots,
        result.proposals,
        outcome.applied,
      );
      setAppliedSummary({
        sectionCount: stats.sectionCount,
        boxCount: stats.boxCount,
        slotCount: stats.slotCount,
        reviewIssueCount: reviewTemplateContent(appliedSpec, result.slots, result.proposals, {
          brief,
          snapshot,
          images: verifiedAllImages,
        }).length,
      });
      setStep('applied');
    } catch (err) {
      if (alive.current) {
        setError(err instanceof Error ? err.message : 'Không thể áp dụng nội dung.');
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  const outlineStatusState: 'empty' | 'loading' | 'stale' | 'approved' | 'ready' = outlineBusy
    ? 'loading'
    : !outlineData
      ? 'empty'
      : !outlineCurrent
        ? 'stale'
        : outlineApproved
          ? 'approved'
          : 'ready';

  const outlineStatusText =
    outlineStatusState === 'loading'
      ? 'Đang tạo dàn ý theo dịch vụ và số hộp của mẫu…'
      : outlineStatusState === 'empty'
        ? 'Chưa tạo Outline · Có thể tạo riêng hoặc tạo cùng đề xuất mẫu.'
        : outlineStatusState === 'stale'
          ? 'Dàn ý cũ chưa khớp thông tin mới. Tạo lại trước khi sử dụng.'
          : outlineStatusState === 'approved'
            ? `Đã chọn Outline · 1 tiêu đề chính + ${primaryBoxCount} ý. Sẵn sàng tạo nội dung.`
            : `Đã tạo Outline · 1 tiêu đề chính + ${primaryBoxCount} ý. Bạn có thể sửa rồi duyệt.`;

  const primaryCtaLabel = outlineCurrent ? 'Tạo nội dung theo Outline' : 'Tạo đề xuất mẫu';

  const readyCaption = useMemo(() => {
    const parts: string[] = [`${groups.length} phần`];
    if (liveCoverage && liveCoverage.writableBoxes > 0) {
      parts.push(`${liveCoverage.filledBoxes}/${liveCoverage.writableBoxes} hộp đề xuất`);
      parts.push(
        `${applicationStats?.boxCount ?? 0}/${applicationStats?.writableBoxes ?? liveCoverage.writableBoxes} hộp đang chọn đủ`,
      );
    }
    if (liveCoverage && liveCoverage.lockedBoxes > 0) {
      parts.push(`${liveCoverage.lockedBoxes} hộp khóa giữ nguyên`);
    }
    parts.push(
      reviewIssues.length > 0 ? `${reviewIssues.length} mục cần rà soát` : 'Chờ bạn xem và duyệt',
    );
    return parts.join(' · ');
  }, [groups.length, liveCoverage, applicationStats, reviewIssues.length]);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy && !uploading && !outlineBusy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="lp-template-ai-overlay" />
        <Dialog.Content
          className="lp-template-ai"
          data-lp-template-ai-studio="1"
          data-mobile-pane={mobilePane}
          data-slot-options={showSlotOptions ? '1' : '0'}
          aria-describedby="lp-template-ai-description"
          onInteractOutside={(event) => event.preventDefault()}
        >
          <header className="lp-template-ai-top">
            <Dialog.Title className="lp-template-ai-logo">
              <Sparkles size={19} className="lp-template-ai-logo-mark" />
              AiBeeGo
            </Dialog.Title>
            <span className="lp-template-ai-sep" aria-hidden="true" />
            <span className="lp-template-ai-crumb">
              Landing Page / {brief.brandName.trim() || 'Mẫu của bạn'}
            </span>
            <div className="lp-template-ai-top-actions">
              <span className="lp-template-ai-pill">
                {step === 'applied'
                  ? 'Đã vào bản nháp'
                  : `${liveManifest.writableBoxes || groups.length} ${liveManifest.writableBoxes ? 'hộp nội dung' : 'phần'}`}
              </span>
              <button
                type="button"
                className="lp-template-ai-close"
                aria-label="Đóng tạo nội dung cho mẫu"
                disabled={busy || uploading || outlineBusy}
                onClick={onClose}
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <Dialog.Description id="lp-template-ai-description" className="lp-template-ai-sr-desc">
            Tạo và duyệt đề xuất nội dung theo dịch vụ và dàn ý cho mẫu Landing Page. Chỉ áp dụng
            vào bản nháp khi bạn xác nhận.
          </Dialog.Description>

          <nav className="lp-template-ai-mobile-tabs" aria-label="Không gian tạo nội dung">
            <button
              type="button"
              aria-pressed={mobilePane === 'panel'}
              onClick={() => setMobilePane('panel')}
            >
              Điền nội dung
            </button>
            <button
              type="button"
              aria-pressed={mobilePane === 'preview'}
              onClick={() => {
                setMobilePane('preview');
                requestAnimationFrame(() =>
                  focusedSlotId
                    ? focusSlot(focusedSlotId, true)
                    : activeBlock && focusBlock(activeBlock),
                );
              }}
            >
              Xem vị trí ↗
            </button>
          </nav>
          <div className="lp-template-ai-workspace">
            {/* Compact vertical icon rail matching mockup */}
            <aside className="lp-template-ai-rail" aria-label="Điều hướng nhanh">
              <button
                type="button"
                className="lp-template-ai-rail-btn"
                title="Bố cục trang"
                onClick={() => {
                  const first = groups[0]?.id;
                  if (first) focusBlock(first);
                }}
              >
                <LayoutGrid size={18} />
              </button>
              <button
                type="button"
                className="lp-template-ai-rail-btn"
                data-active="true"
                title="Nội dung AI cho mẫu"
                onClick={() => panelRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                <Sparkles size={18} />
              </button>
              <button
                type="button"
                className="lp-template-ai-rail-btn"
                title="Dàn ý nội dung (Outline)"
                onClick={() => {
                  if (step !== 'info' && !busy) setStep('info');
                  requestAnimationFrame(() => outlineDirRef.current?.focus());
                }}
              >
                <FileText size={18} />
              </button>
              <button
                type="button"
                className="lp-template-ai-rail-btn"
                title="Xem đề xuất"
                disabled={!result || busy}
                onClick={() => {
                  if (result && !busy) setStep('review');
                }}
              >
                <Layers size={18} />
              </button>
            </aside>

            {/* Left Live Preview Zone */}
            <section
              className="lp-template-ai-preview-zone"
              aria-label="Bản xem trước Landing Page"
            >
              <div className="lp-template-ai-canvas-bar">
                <span className="lp-template-ai-canvas-label">BẢN XEM TRƯỚC</span>
                <div
                  className="lp-template-ai-segment"
                  role="group"
                  aria-label="Thiết bị xem trước"
                >
                  <button
                    type="button"
                    data-device="desktop"
                    aria-pressed={viewport === 'desktop'}
                    onClick={() => setViewport('desktop')}
                  >
                    <Monitor size={14} /> Desktop
                  </button>
                  <button
                    type="button"
                    data-device="mobile"
                    aria-pressed={viewport === 'mobile'}
                    onClick={() => setViewport('mobile')}
                  >
                    <Smartphone size={14} /> Mobile
                  </button>
                </div>
              </div>

              <div className="lp-template-ai-layout-bar">
                <span>Bố cục mẫu hiện tại</span>
                {groups.length > 0 ? (
                  <select
                    aria-label="Đi tới phần trong mẫu"
                    value={activeBlock || groups[0]?.id || ''}
                    onChange={(e) => focusReviewIssue(e.target.value)}
                  >
                    {groups.map((group) => {
                      const cov = liveCoverage?.perBlock.find((b) => b.blockId === group.id);
                      const suffix = cov ? ` (${cov.writableBoxes} hộp)` : '';
                      return (
                        <option key={group.id} value={group.id}>
                          {group.label}
                          {suffix}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <span className="lp-template-ai-box-pill">{primaryBoxCount} hộp nội dung</span>
                )}
              </div>

              <div
                ref={attachPreview}
                className="lp-template-ai-preview-scroll"
                data-template-content-preview={viewport}
                data-lp-balance-cards={balanceCards ? '1' : '0'}
                onClickCapture={(event) => {
                  if ((event.target as Element).closest('a,button,input,select,textarea')) {
                    event.preventDefault();
                    event.stopPropagation();
                  }
                }}
                onSubmitCapture={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
              >
                {activeBlock === '@page' && (
                  <section
                    className="lp-template-ai-search-preview"
                    data-search-preview
                    aria-label="Xem trước tìm kiếm và chia sẻ"
                  >
                    <small>Đề xuất tìm kiếm / chia sẻ · Chỉ lưu khi chọn và áp dụng</small>
                    <strong>{proposal('@page::seo.title')?.text || preview.seo.title}</strong>
                    <p>
                      {proposal('@page::seo.metaDescription')?.text || preview.seo.metaDescription}
                    </p>
                    {availableImages.find(
                      (image) => image.id === proposal('@page::seo.ogImage')?.imageId,
                    )?.url && (
                      <img
                        alt="Ảnh chia sẻ được chọn"
                        src={
                          availableImages.find(
                            (image) => image.id === proposal('@page::seo.ogImage')?.imageId,
                          )!.url
                        }
                      />
                    )}
                  </section>
                )}
                <div
                  className="lp-template-ai-preview-page"
                  hidden={activeBlock === '@page'}
                  style={{
                    width: viewport === 'mobile' ? 390 : 1080,
                    zoom: previewScale,
                  }}
                >
                  <LandingPagePreviewViewport>
                    <LandingPageRenderer spec={preview} viewport={viewport} mode="preview" />
                  </LandingPagePreviewViewport>
                </div>
              </div>

              <p className="lp-template-ai-preview-note">
                <Lock size={13} />
                <span data-draft-state>
                  {step === 'applied'
                    ? 'Đã áp dụng vào bản nháp · Trang đang public chưa thay đổi'
                    : briefDirty
                      ? 'Thông tin hoặc mẫu vừa đổi · Tạo lại đề xuất trước khi áp dụng'
                      : result
                        ? `Đang xem đề xuất (${selected.length} vị trí đã chọn) · Chưa áp dụng vào bản nháp`
                        : 'Đang xem mẫu · Chưa áp dụng nội dung'}
                </span>
              </p>
              {previewFocusNote && (
                <p className="lp-template-ai-focus-note" data-preview-focus-note role="status">
                  {previewFocusNote}
                </p>
              )}
            </section>

            {/* Right Panel — exact mockup structure */}
            <aside
              className="lp-template-ai-panel"
              aria-label="Bảng tạo nội dung AI"
              data-view={step === 'review' ? 'review' : undefined}
            >
              <div className="lp-template-ai-panel-header">
                <div className="lp-template-ai-kicker">NỘI DUNG CHO MẪU</div>
                <div className="lp-template-ai-title-row">
                  <Sparkles size={21} />
                  <h1>Để AI viết, bạn chỉ cần duyệt.</h1>
                </div>
                <p className="lp-template-ai-intro">
                  Đúng dịch vụ, đủ từng hộp nội dung.
                  <br />
                  Giữ nguyên mẫu bạn đã chọn.
                </p>

                <nav className="lp-template-ai-stepper" aria-label="Các bước tạo nội dung">
                  <button
                    type="button"
                    data-action="step-info-tab"
                    aria-current={step === 'info' ? 'step' : undefined}
                    disabled={busy}
                    onClick={() => setStep('info')}
                  >
                    <span>1</span>Thông tin
                  </button>
                  <span className="lp-template-ai-step-line" aria-hidden="true" />
                  <button
                    type="button"
                    data-action="step-review"
                    aria-current={step === 'review' || step === 'applied' ? 'step' : undefined}
                    disabled={!result || busy}
                    onClick={() => {
                      if (result) setStep('review');
                    }}
                  >
                    <span>2</span>Xem đề xuất
                  </button>
                  {step === 'review' && (
                    <span
                      className="lp-template-ai-stepper-meta"
                      title={`${brief.brandName.trim() || 'Thương hiệu'} · ${brief.productName.trim() || 'Dịch vụ'}`}
                    >
                      <strong>{brief.brandName.trim() || 'Thương hiệu'}</strong>
                      <span aria-hidden="true">·</span>
                      <span>{brief.productName.trim() || 'Dịch vụ'}</span>
                    </span>
                  )}
                </nav>
              </div>
              <div ref={panelRef} className="lp-template-ai-panel-scroll" data-panel-scroll>
                {/* STEP 1: THÔNG TIN */}
                {step === 'info' && (
                  <form
                    noValidate
                    data-view="info"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void generate();
                    }}
                  >
                    {/* 1. Thương hiệu */}
                    <div className="lp-template-ai-field">
                      <div className="lp-template-ai-field-head">
                        <label htmlFor="ab-brand">Thương hiệu</label>
                        {profileBrandFilled && (
                          <span className="lp-template-ai-auto-label">
                            <Check size={12} /> Từ hồ sơ Spa
                          </span>
                        )}
                      </div>
                      <input
                        ref={brandInputRef}
                        id="ab-brand"
                        maxLength={120}
                        placeholder="Ví dụ: Sương Spa"
                        value={brief.brandName}
                        disabled={busy}
                        onChange={(e) => changeBrief('brandName', e.target.value)}
                      />
                    </div>

                    {/* 2. Dịch vụ bạn muốn giới thiệu */}
                    <div className="lp-template-ai-field">
                      <div className="lp-template-ai-field-head">
                        <label htmlFor={services.length ? 'ab-service-select' : 'ab-service'}>
                          Dịch vụ bạn muốn giới thiệu
                        </label>
                        {services.length > 0 && serviceChoice !== CUSTOM_SERVICE_VALUE && (
                          <span className="lp-template-ai-auto-label">
                            <Check size={12} /> Từ danh mục dịch vụ
                          </span>
                        )}
                      </div>
                      {services.length > 0 ? (
                        <>
                          <select
                            id="ab-service-select"
                            value={serviceChoice}
                            disabled={busy}
                            onChange={(e) => handleSelectService(e.target.value)}
                          >
                            {services.map((srv) => (
                              <option key={srv.id} value={srv.id}>
                                {srv.name}
                              </option>
                            ))}
                            <option value={CUSTOM_SERVICE_VALUE}>
                              Nhập dịch vụ / sản phẩm khác…
                            </option>
                          </select>
                          {serviceChoice === CUSTOM_SERVICE_VALUE && (
                            <input
                              ref={serviceInputRef}
                              id="ab-service"
                              style={{ marginTop: 8 }}
                              maxLength={200}
                              placeholder="Ví dụ: Điêu khắc chân mày, Chăm sóc da chuyên sâu"
                              value={brief.productName}
                              disabled={busy}
                              onChange={(e) => changeBrief('productName', e.target.value)}
                            />
                          )}
                        </>
                      ) : (
                        <input
                          ref={serviceInputRef}
                          id="ab-service"
                          maxLength={200}
                          placeholder="Ví dụ: Điêu khắc chân mày"
                          value={brief.productName}
                          disabled={busy}
                          onChange={(e) => changeBrief('productName', e.target.value)}
                        />
                      )}
                    </div>

                    {/* 3. Mục tiêu trang */}
                    {services.some(
                      (service) =>
                        service.id === brief.serviceId &&
                        (service.price > 0 || service.durationMinutes > 0),
                    ) && (
                      <div className="lp-template-ai-feedback" data-catalog-service-facts="1">
                        {services
                          .filter((service) => service.id === brief.serviceId)
                          .map((service) => (
                            <div key={service.id}>
                              <small>
                                Từ danh mục:{' '}
                                {service.price > 0
                                  ? formatTemplateVnd(service.price)
                                  : 'Chưa có giá'}
                                {service.durationMinutes > 0
                                  ? ` · ${service.durationMinutes} phút`
                                  : ''}
                                . Kiểm tra thông tin còn áp dụng.
                              </small>
                              <button
                                type="button"
                                className="lp-template-ai-inline-link"
                                data-use-service-facts="1"
                                disabled={busy}
                                onClick={() => {
                                  try {
                                    const next = applyTemplateServiceFacts(brief, service);
                                    if (Number.isFinite(service.price) && service.price > 0)
                                      next.originalPrice = service.price.toLocaleString('vi-VN');
                                    touchedBrief.current.add('description');
                                    touchedBrief.current.add('originalPrice');
                                    setAutoDescriptionHint(false);
                                    invalidateAsyncSuggestions();
                                    if (outlineBusy) cancelOutlineRequest();
                                    setError('');
                                    setBrief(next);
                                  } catch (error) {
                                    setError(
                                      error instanceof Error
                                        ? error.message
                                        : 'Không dùng được dữ kiện từ danh mục.',
                                    );
                                  }
                                }}
                              >
                                Dùng giá và thời lượng này
                              </button>
                            </div>
                          ))}
                      </div>
                    )}
                    <div className="lp-template-ai-field-head">
                      <label htmlFor="ab-goal-consult">Mục tiêu trang</label>
                    </div>
                    <div
                      className="lp-template-ai-choice-row"
                      role="radiogroup"
                      aria-label="Mục tiêu trang"
                    >
                      <label
                        className="lp-template-ai-choice"
                        data-checked={brief.goal === 'consult' ? 'true' : 'false'}
                      >
                        <input
                          id="ab-goal-consult"
                          type="radio"
                          name="ab-goal"
                          value="consult"
                          checked={brief.goal === 'consult'}
                          disabled={busy}
                          onChange={() => changeBrief('goal', 'consult')}
                        />
                        Nhận tư vấn
                      </label>
                      <label
                        className="lp-template-ai-choice"
                        data-checked={brief.goal === 'booking' ? 'true' : 'false'}
                      >
                        <input
                          type="radio"
                          name="ab-goal"
                          value="booking"
                          checked={brief.goal === 'booking'}
                          disabled={busy}
                          onChange={() => changeBrief('goal', 'booking')}
                        />
                        Nhu cầu đặt lịch
                      </label>
                    </div>

                    {/* 4. Mô tả dịch vụ + Gợi ý AI */}
                    <div className="lp-template-ai-field">
                      <div className="lp-template-ai-field-head">
                        <label htmlFor="ab-description">Mô tả dịch vụ</label>
                        <button
                          type="button"
                          className="lp-template-ai-suggest-btn"
                          data-action="suggest-description"
                          disabled={busy || (suggestLoading && suggestField === 'description')}
                          onClick={() => void requestFieldSuggestion('description')}
                        >
                          <Sparkles size={13} />
                          {suggestLoading && suggestField === 'description'
                            ? 'Đang gợi ý…'
                            : 'Gợi ý AI'}
                        </button>
                      </div>
                      <textarea
                        ref={descInputRef}
                        id="ab-description"
                        rows={3}
                        maxLength={2400}
                        placeholder="Mô tả ngắn gọn dịch vụ và những điểm thực tế khách cần biết…"
                        value={brief.description}
                        disabled={busy}
                        onChange={(e) => changeBrief('description', e.target.value)}
                      />
                      {autoDescriptionHint && (
                        <small>Đã điền sẵn từ hồ sơ/dịch vụ. Bạn có thể chỉnh lại.</small>
                      )}
                    </div>

                    {suggestField === 'description' && (
                      <div
                        className="lp-template-ai-suggestions"
                        data-suggestions="description"
                        role="region"
                        aria-label="Gợi ý AI cho mô tả dịch vụ"
                      >
                        <div className="lp-template-ai-suggestion-head">
                          <span>
                            {suggestLoading
                              ? 'Đang chuẩn bị 3 cách diễn đạt…'
                              : 'Chọn cách diễn đạt bạn thích'}
                          </span>
                          <button
                            type="button"
                            className="lp-template-ai-icon-btn"
                            aria-label="Đóng gợi ý mô tả"
                            onClick={invalidateAsyncSuggestions}
                          >
                            <X size={14} />
                          </button>
                        </div>
                        {suggestError && <p className="lp-template-ai-error">{suggestError}</p>}
                        {suggestWarning && !suggestError && (
                          <small style={{ color: '#f3c895' }}>{suggestWarning}</small>
                        )}
                        {suggestOptions.map((option, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="lp-template-ai-suggestion-option"
                            aria-label={`Dùng gợi ý mô tả ${idx + 1}`}
                            onClick={() => applySuggestion('description', option)}
                          >
                            {option}
                            <small>
                              Dùng gợi ý này <ArrowRight size={11} />
                            </small>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 5. Khách hàng mục tiêu + Gợi ý AI */}
                    <div className="lp-template-ai-field">
                      <div className="lp-template-ai-field-head">
                        <label htmlFor="ab-audience">Khách hàng mục tiêu</label>
                        <button
                          type="button"
                          className="lp-template-ai-suggest-btn"
                          data-action="suggest-audience"
                          disabled={busy || (suggestLoading && suggestField === 'targetCustomer')}
                          onClick={() => void requestFieldSuggestion('targetCustomer')}
                        >
                          <Sparkles size={13} />
                          {suggestLoading && suggestField === 'targetCustomer'
                            ? 'Đang gợi ý…'
                            : 'Gợi ý AI'}
                        </button>
                      </div>
                      <textarea
                        ref={audienceInputRef}
                        id="ab-audience"
                        rows={2}
                        maxLength={400}
                        placeholder="Ví dụ: Người đang tìm hiểu dáng chân mày và muốn được tư vấn trước khi chọn."
                        value={brief.targetCustomer}
                        disabled={busy}
                        onChange={(e) => changeBrief('targetCustomer', e.target.value)}
                      />
                    </div>

                    {suggestField === 'targetCustomer' && (
                      <div
                        className="lp-template-ai-suggestions"
                        data-suggestions="targetCustomer"
                        role="region"
                        aria-label="Gợi ý AI cho khách hàng mục tiêu"
                      >
                        <div className="lp-template-ai-suggestion-head">
                          <span>
                            {suggestLoading
                              ? 'Đang chuẩn bị 3 nhóm khách hàng…'
                              : 'Chọn nhóm khách hàng phù hợp'}
                          </span>
                          <button
                            type="button"
                            className="lp-template-ai-icon-btn"
                            aria-label="Đóng gợi ý khách hàng"
                            onClick={invalidateAsyncSuggestions}
                          >
                            <X size={14} />
                          </button>
                        </div>
                        {suggestError && <p className="lp-template-ai-error">{suggestError}</p>}
                        {suggestWarning && !suggestError && (
                          <small style={{ color: '#f3c895' }}>{suggestWarning}</small>
                        )}
                        {suggestOptions.map((option, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="lp-template-ai-suggestion-option"
                            aria-label={`Dùng gợi ý khách hàng ${idx + 1}`}
                            onClick={() => applySuggestion('targetCustomer', option)}
                          >
                            {option}
                            <small>
                              Dùng gợi ý này <ArrowRight size={11} />
                            </small>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 5b. Điểm nhấn kích thích để lại SĐT & Bảo toàn Ảnh / Đồng hồ */}
                    <section
                      className="lp-template-ai-conversion-card"
                      aria-label="Tối ưu chuyển đổi và bảo toàn giao diện mẫu"
                    >
                      <div className="lp-template-ai-field" style={{ marginBottom: 10 }}>
                        <div className="lp-template-ai-field-head">
                          <label htmlFor="ab-offer">Quyền lợi kích thích khách để lại SĐT</label>
                          <span className="lp-template-ai-auto-label">Tăng tỷ lệ điền Form</span>
                        </div>
                        <input
                          id="ab-offer"
                          maxLength={200}
                          placeholder="Ví dụ: Nhập quyền lợi Spa thực sự cung cấp"
                          value={brief.offer || ''}
                          disabled={busy}
                          onChange={(e) => changeBrief('offer', e.target.value)}
                        />
                        <div
                          className="lp-template-ai-offer-chips"
                          role="group"
                          aria-label="Gợi ý quyền lợi nhanh"
                        >
                          <p className="lp-template-ai-hint">
                            Chỉ chọn quyền lợi Spa thực sự cung cấp. Lựa chọn của bạn là thông tin
                            xác nhận.
                          </p>
                          {quickOfferChips.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              className="lp-template-ai-offer-chip"
                              data-active={brief.offer === chip ? 'true' : undefined}
                              disabled={busy}
                              onClick={() => changeBrief('offer', brief.offer === chip ? '' : chip)}
                            >
                              + {chip}
                            </button>
                          ))}
                        </div>
                      </div>

                      {(hasActiveCountdown || hasImageSlots) && (
                        <div className="lp-template-ai-guard-toggles">
                          {hasActiveCountdown && (
                            <div className="lp-template-ai-guard-row">
                              <label>
                                <input
                                  type="checkbox"
                                  data-keep-countdown="1"
                                  checked={brief.keepCountdown !== false}
                                  disabled={busy}
                                  onChange={(e) => changeBrief('keepCountdown', e.target.checked)}
                                />
                                <Clock size={13} />
                                <span>Giữ nguyên lịch của mẫu (không tự gia hạn)</span>
                              </label>
                              <button
                                type="button"
                                className="lp-template-ai-inline-link"
                                disabled={busy}
                                onClick={() => openAdvancedSectionTarget('ab-schedule')}
                              >
                                Đặt lịch riêng ↗
                              </button>
                            </div>
                          )}
                          {hasImageSlots && (
                            <div className="lp-template-ai-guard-row">
                              <label>
                                <input
                                  type="checkbox"
                                  data-smart-media="1"
                                  checked={brief.useSmartMedia !== false}
                                  disabled={busy}
                                  onChange={(e) => changeBrief('useSmartMedia', e.target.checked)}
                                />
                                <ImageIcon size={13} />
                                <span>
                                  {brief.imageIds.length > 0
                                    ? `Đang dùng ${brief.imageIds.length} ảnh đã chọn từ thư viện`
                                    : 'Giữ bố cục ảnh & tự đổi minh họa đúng ngành'}
                                </span>
                              </label>
                              <button
                                type="button"
                                className="lp-template-ai-inline-link"
                                disabled={busy}
                                onClick={() => openAdvancedSectionTarget('ab-media-box')}
                              >
                                Chọn ảnh thật{library.length ? ` (${library.length})` : ''} ↗
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </section>

                    {/* 6. Thông tin bổ sung · Không bắt buộc (collapsible) */}
                    <details className="lp-template-ai-details" data-details="advanced">
                      <summary>
                        Thông tin bổ sung <small>· Không bắt buộc</small>
                      </summary>
                      <div className="lp-template-ai-details-body">
                        <fieldset className="lp-template-ai-subbox" disabled={busy}>
                          <legend>Giá dịch vụ &amp; ưu đãi đã xác nhận (VNĐ)</legend>
                          <label className="lp-template-ai-field">
                            <span>Giá gốc</span>
                            <input
                              id="ab-original-price"
                              inputMode="numeric"
                              maxLength={40}
                              placeholder="Để trống nếu muốn tư vấn trước"
                              value={brief.originalPrice || ''}
                              onChange={(e) => changeBrief('originalPrice', e.target.value)}
                              onBlur={() => {
                                try {
                                  const parsed = parseTemplateVnd(brief.originalPrice);
                                  if (parsed) {
                                    changeBrief('originalPrice', parsed.toLocaleString('vi-VN'));
                                  }
                                } catch {
                                  /* ignore */
                                }
                              }}
                            />
                          </label>
                          <label className="lp-template-ai-field">
                            <span>Giá khuyến mãi</span>
                            <input
                              id="ab-sale-price"
                              inputMode="numeric"
                              maxLength={40}
                              placeholder="Ví dụ: 1.500.000"
                              value={brief.salePrice || ''}
                              onChange={(e) => changeBrief('salePrice', e.target.value)}
                              onBlur={() => {
                                try {
                                  const parsed = parseTemplateVnd(brief.salePrice);
                                  if (parsed) {
                                    changeBrief('salePrice', parsed.toLocaleString('vi-VN'));
                                  }
                                } catch {
                                  /* ignore */
                                }
                              }}
                            />
                          </label>
                          {pricePreview.error && (
                            <p role="alert" className="lp-template-ai-warning">
                              {pricePreview.error}
                            </p>
                          )}
                          {pricePreview.offer && (
                            <p role="status" className="lp-template-ai-feedback">
                              {pricePreview.offer.sale !== undefined && (
                                <>
                                  <del>{pricePreview.offer.originalLabel}</del>
                                  {' → '}
                                </>
                              )}
                              <strong>{pricePreview.offer.priceLabel}</strong>
                              {pricePreview.offer.percentLabel && (
                                <strong> · Giảm {pricePreview.offer.percentLabel}</strong>
                              )}
                            </p>
                          )}
                          {pricingTargets.length > 0 && (
                            <label className="lp-template-ai-field">
                              <span>Box báo giá nhận giá này</span>
                              <select
                                value={brief.pricingTargetId || pricingTargets[0]!.id}
                                onChange={(e) => changeBrief('pricingTargetId', e.target.value)}
                              >
                                {pricingTargets.map((slot, index) => (
                                  <option key={slot.id} value={slot.id}>
                                    Gói {index + 1} · {slot.label}
                                  </option>
                                ))}
                              </select>
                            </label>
                          )}
                          <div
                            id="ab-schedule"
                            className="lp-template-ai-field"
                            style={{ marginBottom: 0 }}
                          >
                            <span>Thời gian kết thúc ưu đãi (tùy chọn)</span>
                            <LandingPageTemplateScheduleInput
                              value={brief.schedule || ''}
                              onChange={(value) => {
                                changeBrief('countdownConfirmed', false);
                                changeBrief('schedule', value);
                              }}
                              disabled={busy || uploading}
                            />
                            {hasActiveCountdown && (
                              <>
                                <label htmlFor="ab-countdown-purpose">
                                  Đồng hồ đếm tới sự kiện/ưu đãi nào?
                                </label>
                                <input
                                  id="ab-countdown-purpose"
                                  value={brief.countdownPurpose || ''}
                                  maxLength={200}
                                  placeholder="Ví dụ: Hạn đăng ký đợt tư vấn của Spa"
                                  onChange={(e) => {
                                    changeBrief('countdownConfirmed', false);
                                    changeBrief('countdownPurpose', e.target.value);
                                  }}
                                />
                                <label>
                                  <input
                                    type="checkbox"
                                    data-countdown-confirmed="1"
                                    checked={brief.countdownConfirmed === true}
                                    disabled={!brief.countdownPurpose?.trim() || !brief.schedule}
                                    onChange={(e) =>
                                      changeBrief('countdownConfirmed', e.target.checked)
                                    }
                                  />
                                  Tôi xác nhận sự kiện và thời gian này là thông tin thật.
                                </label>
                              </>
                            )}
                          </div>
                        </fieldset>

                        <fieldset
                          id="ab-media-box"
                          className="lp-template-ai-subbox"
                          disabled={busy || uploading}
                        >
                          <legend>Hình ảnh từ thư viện Spa</legend>
                          <label className="lp-template-ai-upload">
                            <Upload size={15} />
                            {uploading ? 'Đang tải ảnh…' : 'Tải ảnh thật lên thư viện'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              onChange={(e) => {
                                void uploadImage(e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {library.length > 0 && (
                            <div className="lp-template-ai-images">
                              {library.map((image) => (
                                <div key={image.id}>
                                  <label>
                                    <input
                                      type="checkbox"
                                      aria-label={`Chọn ảnh ${image.name}`}
                                      checked={brief.imageIds.includes(image.id)}
                                      disabled={
                                        !brief.imageIds.includes(image.id) &&
                                        brief.imageIds.length >= 30
                                      }
                                      onChange={(e) => {
                                        const imageIds = e.target.checked
                                          ? [...brief.imageIds, image.id]
                                          : brief.imageIds.filter((id) => id !== image.id);
                                        setBrief((prev) => ({
                                          ...prev,
                                          imageIds,
                                          primaryImageId: imageIds.includes(
                                            prev.primaryImageId || '',
                                          )
                                            ? prev.primaryImageId
                                            : imageIds[0],
                                        }));
                                      }}
                                    />
                                    <img
                                      src={image.thumbnailUrl || image.url}
                                      alt={image.name}
                                      loading="lazy"
                                      decoding="async"
                                    />
                                  </label>
                                  <label className="lp-template-ai-primary-radio">
                                    <input
                                      type="radio"
                                      name="primaryImage"
                                      checked={brief.primaryImageId === image.id}
                                      disabled={!brief.imageIds.includes(image.id)}
                                      onChange={() => changeBrief('primaryImageId', image.id)}
                                    />
                                    Ảnh chính
                                  </label>
                                </div>
                              ))}
                            </div>
                          )}
                        </fieldset>

                        <fieldset className="lp-template-ai-subbox" disabled={busy}>
                          <legend>Thông tin thực tế khác &amp; nguồn URL</legend>
                          <label className="lp-template-ai-field">
                            <span>Mục tiêu nâng cao (nếu trang bán sản phẩm)</span>
                            <select
                              value={brief.goal}
                              onChange={(e) =>
                                changeBrief('goal', e.target.value as TemplateContentBrief['goal'])
                              }
                            >
                              <option value="consult">Nhận tư vấn</option>
                              <option value="booking">Nhu cầu đặt lịch</option>
                              <option value="sales">Bán hàng / đặt mua</option>
                            </select>
                          </label>
                          <label className="lp-template-ai-field">
                            <span>Chính sách / thông tin Spa đã xác nhận</span>
                            <textarea
                              rows={2}
                              maxLength={1200}
                              placeholder="Ví dụ: địa chỉ, chính sách dặm lại hoặc lưu ý đã xác nhận…"
                              value={brief.policy || ''}
                              onChange={(e) => changeBrief('policy', e.target.value)}
                            />
                          </label>
                          <label className="lp-template-ai-field">
                            <span>Đánh giá khách hàng thật (mỗi dòng: tên | nội dung)</span>
                            <textarea
                              rows={2}
                              maxLength={2400}
                              value={brief.reviews || ''}
                              onChange={(e) => changeBrief('reviews', e.target.value)}
                            />
                          </label>
                          <label className="lp-template-ai-field">
                            <span>Đọc thêm thông tin từ URL công khai</span>
                            <input
                              type="url"
                              maxLength={2000}
                              placeholder="https://example.com/dich-vu"
                              value={urlInput}
                              onChange={(e) => {
                                setUrlInput(e.target.value);
                                setUrlSource(null);
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            className="lp-template-ai-secondary"
                            disabled={!urlInput.trim() || readingUrl}
                            onClick={() => void readUrl()}
                          >
                            {readingUrl
                              ? 'Đang đọc URL…'
                              : urlSource
                                ? 'Đọc lại URL'
                                : 'Đọc URL nguồn'}
                          </button>
                          {urlSource && urlSource.images.length > 0 && (
                            <div style={{ marginTop: 8 }}>
                              {urlSource.images.slice(0, 6).map((img) => (
                                <div
                                  key={img.url}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    gap: 8,
                                    alignItems: 'center',
                                    fontSize: 11,
                                    marginTop: 6,
                                  }}
                                >
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {img.alt || img.url}
                                  </span>
                                  <button
                                    type="button"
                                    className="lp-template-ai-secondary"
                                    style={{ minHeight: 28, padding: '3px 8px' }}
                                    disabled={
                                      importedUrls.includes(img.url) || importingUrl === img.url
                                    }
                                    onClick={() => void importUrlImage(img.url)}
                                  >
                                    {importedUrls.includes(img.url)
                                      ? 'Đã nhập'
                                      : importingUrl === img.url
                                        ? 'Đang nhập…'
                                        : 'Nhập ảnh'}
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </fieldset>
                      </div>
                    </details>

                    <fieldset className="lp-template-ai-content-scope">
                      <legend>Phạm vi thay nội dung</legend>
                      <label>
                        <input
                          type="radio"
                          name="lp-template-content-scope"
                          data-content-scope="preserve"
                          checked={contentScope === 'preserve'}
                          disabled={busy || outlineBusy}
                          onChange={() => {
                            setContentScope('preserve');
                            setWholePageApproved(false);
                          }}
                        />
                        Cập nhật phần chưa chỉnh
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="lp-template-content-scope"
                          data-content-scope="whole-page"
                          checked={contentScope === 'whole-page'}
                          disabled={busy || outlineBusy}
                          onChange={() => {
                            setContentScope('whole-page');
                            setWholePageApproved(false);
                          }}
                        />
                        Viết lại nội dung toàn trang
                      </label>
                      <small>
                        Xem đề xuất rồi duyệt thay thế. Phần khóa được giữ nguyên; không tự xuất
                        bản.
                      </small>
                    </fieldset>

                    {/* 7. Dàn ý nội dung (Outline) — visible by default matching mockup */}
                    <section
                      className="lp-template-ai-outline-builder"
                      aria-label="Tạo Outline nội dung"
                    >
                      <div className="lp-template-ai-outline-heading">
                        <FileText size={16} />
                        <h2>
                          Dàn ý nội dung <span>(Outline)</span>
                        </h2>
                        <small data-outline-count>
                          {primaryBoxCount > 0
                            ? `${primaryBoxCount} hộp nội dung`
                            : `${groups.length} phần`}
                        </small>
                      </div>
                      <p className="lp-template-ai-outline-help">
                        Outline cho toàn trang: mỗi phần có tiêu đề riêng và một ý cho mỗi hộp. Bạn
                        có thể sửa trước khi AI viết nội dung.
                      </p>
                      <label className="lp-template-ai-field" style={{ marginBottom: 12 }}>
                        <span>
                          Ý muốn đưa vào Outline{' '}
                          <small style={{ display: 'inline' }}>· Không bắt buộc</small>
                        </span>
                        <textarea
                          ref={outlineDirRef}
                          id="ab-outline-direction"
                          rows={2}
                          maxLength={1000}
                          placeholder="Mỗi ý một dòng, hoặc để trống để AI gợi ý."
                          value={brief.outlineDirection || ''}
                          disabled={busy || outlineBusy}
                          onChange={(e) => changeBrief('outlineDirection', e.target.value)}
                        />
                      </label>
                      <button
                        type="button"
                        className="lp-template-ai-outline-create"
                        data-action="generate-outline"
                        aria-label="Tạo Outline bằng AI"
                        disabled={outlineBusy || busy}
                        onClick={() => void generateOutlineOnly()}
                      >
                        <Sparkles size={15} />
                        <span>
                          {outlineBusy
                            ? 'Đang tạo Outline…'
                            : outlineData
                              ? 'Tạo lại Outline bằng AI'
                              : 'Tạo Outline bằng AI'}
                        </span>
                      </button>
                      {outlineBusy && (
                        <button
                          type="button"
                          className="lp-template-ai-outline-cancel"
                          data-action="cancel-outline"
                          onClick={() => {
                            cancelOutlineRequest();
                            setFeedback('Đã hủy tạo dàn ý. Thông tin bạn nhập được giữ nguyên.');
                          }}
                        >
                          Hủy tạo dàn ý
                        </button>
                      )}
                      <p
                        className="lp-template-ai-outline-state"
                        data-outline-status
                        data-status={outlineStatusState}
                        role="status"
                        aria-live="polite"
                      >
                        {outlineStatusText}
                      </p>
                      {outlineError && (
                        <p
                          className="lp-template-ai-error"
                          data-outline-error
                          role="alert"
                          style={{ marginTop: 10, marginBottom: 0 }}
                        >
                          {outlineError}
                        </p>
                      )}

                      {outlineData && (
                        <div className="lp-template-ai-outline-result" data-outline-result>
                          <p className="lp-template-ai-outline-meta">
                            {brief.brandName.trim() || 'Thương hiệu'} ·{' '}
                            {brief.productName.trim() || 'Dịch vụ'}
                            {' · '}
                            {outlineData.length} phần. Mở từng phần để sửa tiêu đề và ý theo hộp.
                          </p>
                          {outlineData.map((section, sectionIndex) => {
                            const primary = section.blockId === primarySectionManifest?.blockId;
                            const manifest = liveManifest.sections.find(
                              (s) => s.blockId === section.blockId,
                            );
                            const fixed =
                              !manifest ||
                              manifest.locked ||
                              manifest.hidden ||
                              ['SEO', 'Header', 'Footer'].includes(section.blockType);
                            const disabled = fixed || !outlineCurrent || outlineBusy || busy;
                            return (
                              <details
                                key={section.blockId}
                                className="lp-template-ai-outline-section"
                                data-outline-block={section.blockId}
                                open={outlineExpanded[section.blockId] ?? primary}
                                onToggle={(e) => {
                                  const open = e.currentTarget.open;
                                  setOutlineExpanded((prev) =>
                                    prev[section.blockId] === open
                                      ? prev
                                      : { ...prev, [section.blockId]: open },
                                  );
                                }}
                              >
                                <summary>
                                  <strong>
                                    {String(sectionIndex + 1).padStart(2, '0')} ·{' '}
                                    {section.blockType}
                                  </strong>
                                  <span>{section.question}</span>
                                  <small>
                                    {fixed
                                      ? 'Giữ nguyên'
                                      : `${section.boxes?.filter((b) => !b.locked && !b.hidden).length || 0} ý theo hộp`}
                                  </small>
                                </summary>
                                <div className="lp-template-ai-outline-section-body">
                                  <label className="lp-template-ai-field">
                                    <span>Tiêu đề của phần</span>
                                    <input
                                      aria-label={
                                        primary
                                          ? 'Tiêu đề phần trong dàn ý'
                                          : `Tiêu đề phần ${sectionIndex + 1} trong dàn ý`
                                      }
                                      data-outline-field={primary ? 'heading' : undefined}
                                      data-outline-heading={section.blockId}
                                      maxLength={140}
                                      disabled={disabled}
                                      value={section.question}
                                      onFocus={() => focusBlock(section.blockId)}
                                      onChange={(e) =>
                                        updateOutlineHeading(section.blockId, e.target.value)
                                      }
                                    />
                                  </label>
                                  {!!section.boxes?.length && (
                                    <ol className="lp-template-ai-outline-list">
                                      {section.boxes.map((box, index) => (
                                        <li key={box.boxId}>
                                          <label>
                                            <span>
                                              Ý chính hộp {index + 1}
                                              {box.hidden
                                                ? ' · Đang ẩn'
                                                : box.locked
                                                  ? ' · Đang khóa'
                                                  : ''}
                                            </span>
                                            <input
                                              aria-label={
                                                primary
                                                  ? `Ý chính hộp ${index + 1}`
                                                  : `Ý chính phần ${sectionIndex + 1} hộp ${index + 1}`
                                              }
                                              data-outline-field={
                                                primary ? String(index) : undefined
                                              }
                                              data-outline-box={box.boxId}
                                              maxLength={Math.min(90, box.maxTitleLength || 90)}
                                              disabled={disabled || box.locked || box.hidden}
                                              value={box.idea}
                                              placeholder="Ví dụ: Phong cách bạn yêu thích"
                                              onFocus={() =>
                                                box.titleSlotId
                                                  ? focusSlot(box.titleSlotId, true)
                                                  : focusBlock(section.blockId)
                                              }
                                              onChange={(e) =>
                                                updateOutlineBoxIdea(
                                                  section.blockId,
                                                  box.boxId,
                                                  e.target.value,
                                                )
                                              }
                                            />
                                          </label>
                                        </li>
                                      ))}
                                    </ol>
                                  )}
                                </div>
                              </details>
                            );
                          })}
                          <button
                            type="button"
                            className="lp-template-ai-outline-accept"
                            data-action="approve-outline"
                            disabled={!outlineCurrent || outlineBusy || busy}
                            onClick={approveCurrentOutline}
                          >
                            <Check size={15} />
                            {outlineCurrent && outlineApproved
                              ? 'Đã chọn Outline này'
                              : 'Dùng Outline này'}
                          </button>
                        </div>
                      )}
                    </section>

                    <label className="lp-template-ai-balance">
                      <input
                        id="ab-balance"
                        type="checkbox"
                        checked={balanceCards}
                        onChange={(e) => setBalanceCards(e.target.checked)}
                      />
                      Cân đối các hộp nội dung cùng hàng
                    </label>

                    <div className="lp-template-ai-cta-area">
                      {error && (
                        <p ref={errorRef} className="lp-template-ai-error" role="alert" data-error>
                          {error}
                        </p>
                      )}
                      <button
                        type="submit"
                        className="lp-template-ai-primary"
                        data-action="generate"
                        disabled={busy || uploading || outlineBusy}
                      >
                        <Sparkles size={16} />
                        {primaryCtaLabel}
                        <ArrowRight size={16} />
                      </button>
                      <p className="lp-template-ai-footnote">
                        <Lock size={12} /> Chỉ tạo đề xuất. Chưa thay đổi trang đang public.
                      </p>
                    </div>
                  </form>
                )}

                {/* LOADING VIEW */}
                {step === 'loading' && (
                  <div className="lp-template-ai-loading" data-view="loading">
                    <div className="lp-template-ai-orbit">
                      <Sparkles size={26} />
                    </div>
                    <h2>Đang chuẩn bị nội dung cho bạn</h2>
                    <p>
                      {loadingStage === 0
                        ? 'Đang đọc mẫu và đếm các hộp nội dung…'
                        : loadingStage === 1
                          ? `Đang bám dàn ý cho ${brief.productName.trim() || 'dịch vụ của bạn'}…`
                          : loadingStage === 2
                            ? `Đang viết đủ ${primaryBoxCount || 'các'} hộp nội dung…`
                            : 'Đang kiểm tra căn cứ và cân đối hiển thị…'}
                    </p>
                    <div
                      className="lp-template-ai-progress"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={4}
                      aria-valuenow={loadingStage + 1}
                    >
                      <div style={{ width: `${(loadingStage + 1) * 25}%` }} />
                    </div>
                    <div className="lp-template-ai-tasks">
                      {[
                        'Đọc mẫu và đếm các hộp nội dung',
                        'Lập dàn ý đúng dịch vụ, thương hiệu',
                        'Viết đủ từng hộp theo dàn ý',
                        'Kiểm tra nội dung và cân đối hiển thị',
                      ].map((taskLabel, index) => (
                        <div
                          key={taskLabel}
                          className="lp-template-ai-task"
                          data-state={
                            index < loadingStage
                              ? 'done'
                              : index === loadingStage
                                ? 'active'
                                : 'pending'
                          }
                        >
                          <Check size={15} />
                          {taskLabel}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="lp-template-ai-secondary"
                      style={{ width: '100%' }}
                      data-action="cancel"
                      onClick={stopGenerate}
                    >
                      Dừng tạo nội dung
                    </button>
                  </div>
                )}

                {/* STEP 2: XEM ĐỀ XUẤT */}
                {step === 'review' && result && (
                  <div className="lp-template-ai-review-body">
                    <details
                      className="lp-template-ai-ready lp-template-ai-proposal-details"
                      data-tone={reviewIssues.length > 0 || briefDirty ? 'warn' : 'ok'}
                    >
                      <summary>
                        <Check size={15} />
                        <strong data-ready-title>
                          {briefDirty
                            ? 'Có thay đổi cần tạo lại đề xuất'
                            : reviewIssues.length > 0
                              ? 'Đã tạo đề xuất — có mục cần bạn rà soát'
                              : 'Đã tạo đề xuất — chờ bạn xem và duyệt'}
                        </strong>
                        <span className="lp-template-ai-ready-toggle">Chi tiết</span>
                      </summary>
                      <div className="lp-template-ai-ready-details-body">
                        <p data-ready-caption>{readyCaption}</p>
                        {applicationStats && (
                          <small data-application-boxes={applicationStats.boxCount}>
                            {applicationStats.sectionCount} phần đang chọn cập nhật ·{' '}
                            {applicationStats.slotCount} vị trí hợp lệ
                          </small>
                        )}
                      </div>
                    </details>

                    {briefDirty && (
                      <div className="lp-template-ai-warning" data-stale role="status">
                        {structureChanged
                          ? 'Cấu trúc số hộp trên mẫu vừa thay đổi. Hãy tạo lại đề xuất trước khi áp dụng.'
                          : 'Thông tin đầu vào vừa thay đổi. Tạo lại đề xuất trước khi áp dụng.'}
                      </div>
                    )}

                    {error && (
                      <p ref={errorRef} className="lp-template-ai-error" role="alert">
                        {error}
                      </p>
                    )}

                    {result.warning && <p className="lp-template-ai-warning">{result.warning}</p>}

                    {reviewGroups.length > 0 && (
                      <section
                        className="lp-template-ai-review-issues"
                        aria-label="Nội dung cần rà soát"
                      >
                        <div className="lp-template-ai-review-guide">
                          <strong>Còn {reviewGroups.length} phần cần kiểm tra</strong>
                          <button
                            type="button"
                            data-action="next-review-issue"
                            onClick={() => {
                              const next =
                                reviewGroups.find((issue) => issue.blockId !== activeBlock) ||
                                reviewGroups[0];
                              if (next) focusReviewIssue(next.blockId, next.slotIds[0]);
                            }}
                          >
                            Điền tiếp →
                          </button>
                        </div>
                        <details data-review-issues-details>
                          <summary>Xem các phần cần kiểm tra</summary>
                          {reviewGroups.map((issue) => (
                            <button
                              key={issue.blockId}
                              type="button"
                              data-review-issue={issue.blockId}
                              data-issue-slots={issue.slotIds.join(' ')}
                              onClick={() => focusReviewIssue(issue.blockId, issue.slotIds[0])}
                            >
                              <b>
                                {groups.find((g) => g.id === issue.blockId)?.label || issue.blockId}{' '}
                                · {issue.count} mục
                              </b>
                              <span>{issue.message}</span>
                            </button>
                          ))}
                        </details>
                      </section>
                    )}

                    <details className="lp-template-ai-retained-details" data-retained-content>
                      <summary>
                        Nội dung giữ nguyên · {retainedProtectedCount} đã chỉnh ·{' '}
                        {retainedLockedCount} khóa
                      </summary>
                      <div role="status">
                        Giữ nguyên {retainedProtectedCount} vị trí đã chỉnh chưa chọn thay và{' '}
                        {retainedLockedCount} vị trí khóa; {retainedHiddenCount} vị trí đang ẩn.
                        {wholePageApprovalRequired && (
                          <p>
                            Đang chọn viết lại toàn trang. Bấm “Duyệt thay thế toàn trang” trước khi
                            áp dụng.
                          </p>
                        )}
                      </div>
                    </details>

                    <div className="lp-template-ai-quick-select">
                      <label>
                        <input
                          type="checkbox"
                          data-action="toggle-slot-options"
                          checked={showSlotOptions}
                          onChange={(event) => setShowSlotOptions(event.target.checked)}
                        />{' '}
                        Chọn riêng từng ô
                      </label>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setSelected(
                            result.proposals
                              .filter(
                                (p) =>
                                  p.status === 'ready' &&
                                  !protect(p.slotId) &&
                                  !liveSlots.get(p.slotId)?.locked,
                              )
                              .map((p) => p.slotId),
                          )
                        }
                      >
                        Chọn đủ dữ liệu
                      </button>
                      <button type="button" disabled={busy} onClick={() => setSelected([])}>
                        Bỏ chọn tất cả
                      </button>
                    </div>

                    {groups.map((group, groupIdx) => {
                      const ready = group.slots.filter(
                        (s) => proposal(s.id)?.status === 'ready' && !protect(s.id) && !s.locked,
                      );
                      const hasMissing = group.slots.some(
                        (s) => proposal(s.id)?.status === 'missing',
                      );
                      const cov = liveCoverage?.perBlock.find((b) => b.blockId === group.id);
                      const appliedCov = applicationStats?.perBlock.find(
                        (b) => b.blockId === group.id,
                      );
                      const badgeLabel = group.slots.every(
                        (slot) =>
                          slot.kind === 'visibility' || isTemplateSlotHidden(slot, currentSpec),
                      )
                        ? 'Đang ẩn'
                        : cov && cov.totalBoxes > 0 && cov.writableBoxes === 0
                          ? 'Chỉ có hộp khóa / ẩn'
                          : cov && cov.writableBoxes > 0
                            ? cov.lockedBoxes > 0
                              ? `${appliedCov?.boxCount ?? 0}/${cov.writableBoxes} hộp đang chọn · ${cov.lockedBoxes} khóa`
                              : `${appliedCov?.boxCount ?? 0}/${cov.writableBoxes} hộp đang chọn`
                            : group.blockType === 'Pricing' &&
                                !group.slots.some(
                                  (slot) =>
                                    slot.collection === 'plans' &&
                                    slot.itemId &&
                                    !isTemplateSlotHidden(slot, currentSpec),
                                )
                              ? 'Chưa có gói hiển thị'
                              : hasMissing
                                ? selected.includes(`${group.id}::hidden`)
                                  ? 'Đã duyệt ẩn'
                                  : 'Cần bổ sung'
                                : 'Đã có nội dung';

                      return (
                        <details
                          key={group.id}
                          className="lp-template-ai-review-section"
                          data-template-content-block={group.id}
                          open={activeBlock === group.id}
                          onToggle={(event) => {
                            if (
                              event.target === event.currentTarget &&
                              event.currentTarget.open &&
                              activeBlock !== group.id
                            )
                              setActiveBlock(group.id);
                          }}
                        >
                          <summary
                            onClick={(event) => {
                              event.preventDefault();
                              if (activeBlock === group.id) setActiveBlock('');
                              else focusBlock(group.id);
                            }}
                          >
                            <span>
                              {String(groupIdx + 1).padStart(2, '0')} · {group.label}
                            </span>
                            <small data-warn={hasMissing ? 'true' : undefined}>{badgeLabel}</small>
                          </summary>
                          <div className="lp-template-ai-review-content">
                            {group.description && (
                              <p className="lp-template-ai-section-description">
                                {group.description}
                              </p>
                            )}
                            <div className="lp-template-ai-section-head">
                              <button
                                type="button"
                                className="lp-template-ai-view-position"
                                data-action="view-position"
                                onClick={() => viewBlockPosition(group.id)}
                              >
                                Xem vị trí ↗
                              </button>
                              <label
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  fontSize: 11,
                                  color: '#b5cfc2',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  aria-label={`Chọn khối ${group.label}`}
                                  disabled={busy || !ready.length}
                                  checked={
                                    ready.length > 0 && ready.every((s) => selected.includes(s.id))
                                  }
                                  onChange={(e) =>
                                    setSelected((values) =>
                                      e.target.checked
                                        ? [...new Set([...values, ...ready.map((s) => s.id)])]
                                        : values.filter(
                                            (id) => !group.slots.some((s) => s.id === id),
                                          ),
                                    )
                                  }
                                />
                                Chọn phần này
                              </label>
                              <button
                                type="button"
                                className="lp-template-ai-rewrite"
                                disabled={busy}
                                onClick={() => void generate(group.id)}
                              >
                                <RefreshCw size={12} /> Viết lại phần này
                              </button>
                            </div>

                            {groupTemplateSlots(group.slots).map((cluster, clusterIndex) => (
                              <LandingPageTemplateSlotGroup
                                key={cluster.id}
                                id={cluster.id}
                                title={cluster.title}
                                defaultOpen={
                                  clusterIndex <= 1 && !cluster.slots.some((slot) => slot.locked)
                                }
                                status={
                                  cluster.slots.some((slot) =>
                                    isTemplateSlotHidden(slot, currentSpec),
                                  )
                                    ? 'Đang ẩn'
                                    : cluster.slots.some((slot) => slot.locked)
                                      ? 'Đang khóa'
                                      : 'Mở để sửa'
                                }
                              >
                                {cluster.slots.map((slot) => {
                                  const p = proposal(slot.id);
                                  if (!p) return null;
                                  if (
                                    slot.kind === 'visibility' &&
                                    slot.itemId &&
                                    p.status !== 'missing'
                                  ) {
                                    return null;
                                  }
                                  if (slot.kind === 'visibility') {
                                    return (
                                      <div key={slot.id} className="lp-template-ai-slot">
                                        <label className="lp-template-ai-slot-label">
                                          <input
                                            type="checkbox"
                                            checked={selected.includes(slot.id)}
                                            disabled={busy || slot.locked || protect(slot.id)}
                                            onChange={(e) => toggle(slot.id, e.target.checked)}
                                          />
                                          {p.action === 'show'
                                            ? 'Hiển thị khối báo giá / ưu đãi'
                                            : slot.itemId
                                              ? 'Duyệt ẩn hộp thiếu dữ kiện'
                                              : 'Duyệt ẩn phần thiếu dữ kiện'}
                                        </label>
                                        {p.reason && <small>{p.reason}</small>}
                                        {protect(slot.id) && !slot.locked && (
                                          <button
                                            type="button"
                                            className="lp-template-ai-secondary"
                                            style={{
                                              marginTop: 6,
                                              minHeight: 30,
                                              padding: '4px 10px',
                                            }}
                                            onClick={() => {
                                              setConfirmed((prev) => ({
                                                ...prev,
                                                [slot.id]: liveSlots.get(slot.id)?.current || '',
                                              }));
                                              toggle(slot.id, true);
                                            }}
                                          >
                                            Xác nhận ẩn khối đã chỉnh
                                          </button>
                                        )}
                                      </div>
                                    );
                                  }

                                  const live = liveSlots.get(slot.id);
                                  const staleSlot =
                                    Boolean(live) &&
                                    live!.current !== slot.current &&
                                    confirmed[slot.id] !== live!.current;
                                  const protectedField = protect(slot.id) || staleSlot;

                                  return (
                                    <div
                                      key={slot.id}
                                      className="lp-template-ai-slot"
                                      data-slot-row={slot.id}
                                      onFocusCapture={() => focusSlot(slot.id)}
                                    >
                                      <div className="lp-template-ai-slot-label">
                                        <input
                                          type="checkbox"
                                          aria-label={`Áp dụng ${slot.label} ${slot.id}`}
                                          data-slot-select={slot.id}
                                          checked={selected.includes(slot.id)}
                                          disabled={
                                            busy ||
                                            slot.locked ||
                                            (protectedField && !selected.includes(slot.id)) ||
                                            p.status !== 'ready'
                                          }
                                          onChange={(e) => toggle(slot.id, e.target.checked)}
                                        />
                                        <label htmlFor={`lp-tpl-${slot.id}`}>
                                          {templateSlotLabel(slot)}
                                        </label>
                                      </div>

                                      <LandingPageTemplateFieldAi
                                        pageId={pageId}
                                        slot={slot}
                                        proposal={p}
                                        brief={brief}
                                        contextKey={contextFingerprint}
                                        blockContext={JSON.stringify({
                                          brandName: brief.brandName,
                                          service: brief.productName,
                                          description: brief.description.slice(0, 700),
                                          audience: brief.targetCustomer.slice(0, 250),
                                          goal: brief.goal,
                                          role: slot.role,
                                          maxLength: slot.maxLength,
                                          actionType: slot.actionType,
                                          actionTarget: slot.actionTarget,
                                          sectionHeadline: proposal(
                                            group.slots.find((s) => s.field === 'headline')?.id ||
                                              '',
                                          )?.text,
                                          boxTitle: proposal(
                                            group.slots.find(
                                              (s) =>
                                                s.itemId === slot.itemId &&
                                                ['title', 'question', 'name'].includes(s.field),
                                            )?.id || '',
                                          )?.text,
                                        }).slice(0, 2000)}
                                        disabled={busy || briefDirty || slot.locked}
                                        sourceReceipt={!!urlSource}
                                        onChoose={(choice) => patchProposal(slot.id, choice)}
                                      />

                                      {slot.locked && (
                                        <small style={{ color: '#f3c895' }}>
                                          {isTemplateSlotHidden(slot, currentSpec)
                                            ? 'Vị trí đang ẩn — giữ nguyên nội dung gốc.'
                                            : 'Vị trí đang khóa — giữ nguyên nội dung gốc.'}
                                        </small>
                                      )}

                                      {(protectedField || conflictIds.includes(slot.id)) &&
                                        !slot.locked && (
                                          <div
                                            className="lp-template-ai-warning"
                                            style={{ marginTop: 6 }}
                                          >
                                            {staleSlot
                                              ? 'Vị trí vừa thay đổi trên bản nháp.'
                                              : 'Nội dung này đã được bạn chỉnh tay.'}{' '}
                                            <button
                                              type="button"
                                              disabled={busy || !live}
                                              onClick={() => {
                                                setConfirmed((prev) => ({
                                                  ...prev,
                                                  [slot.id]: live?.current || '',
                                                }));
                                                if (p.status === 'ready') toggle(slot.id, true);
                                              }}
                                            >
                                              Xác nhận thay thế
                                            </button>
                                          </div>
                                        )}

                                      {slot.kind === 'image' ? (
                                        <>
                                          <select
                                            id={`lp-tpl-${slot.id}`}
                                            aria-label={`Đổi ảnh ${slot.id}`}
                                            disabled={busy || slot.locked}
                                            value={p.imageId || ''}
                                            onChange={(e) =>
                                              patchProposal(slot.id, { imageId: e.target.value })
                                            }
                                          >
                                            <option value="">
                                              Chọn ảnh từ thư viện / minh họa
                                            </option>
                                            {availableImages.map((img) => (
                                              <option key={img.id} value={img.id}>
                                                {img.name}
                                              </option>
                                            ))}
                                          </select>
                                          {p.status === 'missing' && (
                                            <label
                                              className="lp-template-ai-slot-label"
                                              style={{ marginTop: 6 }}
                                            >
                                              <input
                                                type="checkbox"
                                                disabled={busy || slot.locked || protectedField}
                                                checked={
                                                  selected.includes(slot.id) && p.action === 'hide'
                                                }
                                                onChange={(e) => toggle(slot.id, e.target.checked)}
                                              />
                                              Duyệt ẩn ảnh minh họa chưa xác nhận
                                            </label>
                                          )}
                                          {availableImages.find((i) => i.id === p.imageId) && (
                                            <img
                                              className="lp-template-ai-proposed-image"
                                              style={{ marginTop: 6 }}
                                              src={
                                                availableImages.find((i) => i.id === p.imageId)!
                                                  .thumbnailUrl ||
                                                availableImages.find((i) => i.id === p.imageId)!.url
                                              }
                                              loading="lazy"
                                              decoding="async"
                                              alt="Ảnh đề xuất"
                                            />
                                          )}
                                        </>
                                      ) : p.action === 'clear' ? (
                                        <small>
                                          Xóa nội dung mẫu không phù hợp tại vị trí này.
                                        </small>
                                      ) : (
                                        <LandingPageTemplateValueInput
                                          slot={slot}
                                          proposal={p}
                                          disabled={busy || slot.locked}
                                          timezone={
                                            (
                                              currentSpec.blocks.find(
                                                (block) => block.id === slot.blockId,
                                              ) as { timezone?: string } | undefined
                                            )?.timezone
                                          }
                                          onChange={(text) => patchProposal(slot.id, { text })}
                                          onEditFacts={() => editPriceFacts(slot.field)}
                                        />
                                      )}

                                      {p.status === 'missing' && (
                                        <small style={{ color: '#ffcd9d' }}>
                                          Cần bổ sung ·{' '}
                                          {p.reason || 'Nhập thông tin thật hoặc duyệt ẩn.'}
                                        </small>
                                      )}
                                    </div>
                                  );
                                })}
                              </LandingPageTemplateSlotGroup>
                            ))}
                          </div>
                        </details>
                      );
                    })}

                    <label className="lp-template-ai-balance">
                      <input
                        id="ab-balance-review"
                        type="checkbox"
                        checked={balanceCards}
                        onChange={(e) => setBalanceCards(e.target.checked)}
                      />
                      Cân đối các hộp nội dung cùng hàng
                    </label>
                  </div>
                )}

                {/* STEP 3: APPLIED CONFIRMATION */}
                {step === 'applied' && (
                  <div className="lp-template-ai-applied" data-view="applied">
                    <div className="lp-template-ai-success-mark">
                      <Check size={30} />
                    </div>
                    <h2>
                      Nội dung đã vào
                      <br />
                      bản nháp của bạn.
                    </h2>
                    <p>
                      Bạn có thể xem lại và tinh chỉnh trực tiếp trên trình tạo trước khi xuất bản.
                    </p>
                    <div className="lp-template-ai-applied-summary">
                      <span>
                        <Check size={15} />
                        {appliedSummary
                          ? `${appliedSummary.sectionCount} phần và ${appliedSummary.slotCount} vị trí đã cập nhật; ${appliedSummary.boxCount} hộp đã áp dụng đủ`
                          : 'Đã áp dụng nội dung vào bản nháp'}
                      </span>
                      <span>
                        <Check size={15} /> Giữ nguyên bố cục, ảnh đã chọn và cấu hình Form CRM
                      </span>
                      <span>
                        <Lock size={15} /> Trang đang public chưa thay đổi
                      </span>
                    </div>
                    {Boolean(appliedSummary?.reviewIssueCount) && (
                      <p className="lp-template-ai-warning" data-applied-review-remaining>
                        Còn {appliedSummary!.reviewIssueCount} mục cần rà soát, gồm nội dung giữ
                        nguyên hoặc đang khóa. Bản nháp chưa được xác nhận hoàn tất nội dung.
                      </p>
                    )}
                    <button
                      type="button"
                      className="lp-template-ai-primary"
                      data-action="close-applied"
                      onClick={onClose}
                    >
                      Đóng và xem bản nháp <ArrowRight size={16} />
                    </button>
                  </div>
                )}

                {feedback && (
                  <p
                    className="lp-template-ai-feedback"
                    role="status"
                    aria-live="polite"
                    data-feedback
                  >
                    {feedback}
                  </p>
                )}
              </div>
              {step === 'review' && result && (
                <footer className="lp-template-ai-panel-footer" data-apply-footer>
                  {applyBlockedReason && (
                    <p
                      id="lp-ai-apply-reason"
                      className="lp-template-ai-apply-reason"
                      data-apply-reason
                      role="status"
                    >
                      {applyBlockedReason}
                    </p>
                  )}
                  {wholePageApprovalRequired && (
                    <button
                      type="button"
                      className="lp-template-ai-approve"
                      data-action="approve-whole-page"
                      disabled={busy || briefDirty}
                      onClick={approveCompleteReview}
                    >
                      Duyệt thay thế toàn trang &amp; ẩn demo thiếu dữ kiện
                    </button>
                  )}
                  <button
                    type="button"
                    className="lp-template-ai-primary"
                    data-action="apply"
                    aria-describedby={applyBlockedReason ? 'lp-ai-apply-reason' : undefined}
                    disabled={Boolean(applyBlockedReason)}
                    onClick={() => void apply()}
                  >
                    <Check size={15} />
                    {busy ? 'Đang áp dụng…' : `Dùng nội dung này (${selected.length})`}
                  </button>
                  <div className="lp-template-ai-actions-row">
                    <button
                      type="button"
                      className="lp-template-ai-secondary"
                      data-action="step-info"
                      disabled={busy}
                      onClick={() => setStep('info')}
                    >
                      Sửa thông tin
                    </button>
                    <button
                      type="button"
                      className="lp-template-ai-secondary"
                      data-action="generate"
                      disabled={busy}
                      onClick={() => void generate()}
                    >
                      <RefreshCw size={13} />
                      Tạo lại đề xuất
                    </button>
                  </div>
                  <div className="lp-template-ai-footer-meta">
                    {!wholePageApprovalRequired && (
                      <details className="lp-template-ai-scope-options">
                        <summary>
                          Phạm vi:{' '}
                          {contentScope === 'preserve'
                            ? 'Giữ phần đã chỉnh'
                            : 'Toàn trang đã duyệt'}
                        </summary>
                        <button
                          type="button"
                          data-action="approve-whole-page"
                          disabled={busy || briefDirty}
                          onClick={approveCompleteReview}
                        >
                          Duyệt thay thế toàn trang &amp; ẩn demo thiếu dữ kiện
                        </button>
                      </details>
                    )}
                    <p className="lp-template-ai-footnote">
                      <Lock size={11} />
                      Áp dụng vào bản nháp. Không tự xuất bản.
                    </p>
                  </div>
                </footer>
              )}
            </aside>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
