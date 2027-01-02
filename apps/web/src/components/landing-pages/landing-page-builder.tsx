'use client';
import { LandingPageMotionPanel } from './landing-page-motion-panel';
import {
  lpMotionLocalKey,
  patchLandingPageMotion,
  readLandingPageMotion,
  remapLandingPageMotion,
  type LandingPageMotion,
} from '@marketingspa/shared';
import {
  projectLandingFlow,
  visibleStoredLayout,
  prepareFlowEdit,
  protectFreeRect,
} from './landing-page-no-overlap';
import {
  LP_MAX_BLOCKS,
  stampCanonicalTemplateLpRows,
  activateChangedLpPlacements,
  getLpRowPreset,
  insertLpElementAdjacent,
  insertLpRowAdjacent,
  locateLpElement,
  markNativeSlotsRemoved,
  type LpElementDirection,
  type LpElementInsertTarget,
  appendRowToSectionBlocks,
  applyRowPresetToSectionBlocks,
  cloneLandingPageSpecWithNewIds,
  remapLandingPageLocalLinks,
  remapLandingPageCanvasReferences,
  removeLandingPageBlockMetadata,
  validateLandingPageLayoutIntegrity,
  isLandingPageBlockPathLocked,
  getLpColumnSubtreeRows,
  getLpRowSubtree,
  isLpRowPathLocked,
  isRowLayoutEditingDisabled,
  previewReduceRowPreset,
  readSectionLpRows,
  remapLpRowsForClone,
  removeSectionElements,
  resizeRowColumnPair,
  resolveChildColumnIndex,
  sectionElementDeletionIds,
  setRowColumnSpan,
  moveIntoSectionRow,
  validateLandingPageBlocksLimit,
  writeSectionLpRows,
  type LandingPageSectionRowOp,
  type LpRowColumnConfig,
  type LpRowConfig,
  type LpRowLayoutDefinition,
  type LpRowPresetId,
} from '@marketingspa/shared';
import {
  LandingPageElementLibraryModal,
  type ElementLibraryPicker,
} from './landing-page-element-library-modal';
import { LandingPageSidebarDropIndicator } from './landing-page-sidebar-drop-indicator';
import { attachNewSectionElement } from './landing-page-section-elements';
import {
  sectionHost,
  sectionAnchor,
  sectionPlacementFromInsertPos,
} from './landing-page-section-insert-target';

import { agencyPortfolioInlineStyle } from '@marketingspa/shared';
import {
  DEFAULT_OPTIONAL_GIFT_EMAIL_LABEL,
  DEFAULT_OPTIONAL_GIFT_EMAIL_PLACEHOLDER,
} from '@marketingspa/shared';

import {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  createEmptyLandingPageSpec,
  duplicateBlock,
  markLandingPageFieldSources,
  markLandingPageUserEdits,
  reorderBlocks,
  resolveFreeLayoutForViewport,
  resolveContentSafeArea,
  clampBoxToContentSafeArea,
  ensureSectionFreeLayoutHeight,
  reflowFreeSectionsAfterChange,
  expandBlocksToFitElementLayouts,
  packFreeSectionsVertical,
  isFloatingTextLayerBlock,
  SECTION_CONTENT_FIT_PADDING,
  ELEMENT_FREE_MAX_X_PX,
  ELEMENT_FREE_MAX_Y_PX,
  sanitizeLandingPageChatbotConfig,
  sanitizeLandingPageContactConfig,
  buildLandingPageContactPublicConfig,
  applyPageLevelThankYouConfig,
  buildPresetThankYouConfig,
  LANDING_PAGE_THANK_YOU_PRESETS,
  LANDING_PAGE_THANK_YOU_THEMES,
  resolveEffectiveThankYouConfig,
  sanitizeLandingPageDraftSpec,
  sanitizeLandingPagePersistSpec,
  countdownPresetById,
  countdownLaunchInsertPatch,
  LP_COUNTDOWN_PRESETS,
  isCountdownLaunchStyle,
  type LandingPageAfterSubmitMode,
  type LandingPageLeadFormAfterSubmitConfig,
  type LandingPageThankYouConfig,
  type LandingPageThankYouTheme,
  type LandingPageCountdownLaunchStyle,
  specWithEditableHtmlSections,
  duplicateLandingPageNestedItem,
  type LandingPageBlock,
  type LandingPageBlockType,
  type LandingPageCanvasStyle,
  type LandingPageCountdownBlock,
  type LandingPageFreeLayout,
  type LandingPageListBlock,
  type LandingPageSpec,
  type LandingPageTextBlock,
} from '@marketingspa/shared';
import { apiClient, ApiError } from '@/lib/api-client';
import {
  LP_AI_RETRY_MAX_ATTEMPTS,
  lpAiRetryDelayMs,
  shouldRetryLpAiHttpStatus,
} from '@marketingspa/shared';
import { LandingPageRenderer } from './landing-page-renderer';
import { replaceHtmlBody } from './landing-page-html-isolate';
import { LandingPageDeviceFrame } from './landing-page-device-frame';
import { LandingPagePreviewViewport } from './landing-page-preview-viewport';
import {
  LandingPageCanvasZoomLayer,
  handleCanvasZoomWheel,
  remeasureCanvasZoomNatural,
  syncCanvasZoomToInspectorDock,
} from './landing-page-canvas-zoom';
import { LandingPageInlineAiField } from './landing-page-inline-ai-field';
import { LeadFormCrmInspector } from './lead-form-crm-inspector';
import { LandingPageThankYouInspector } from './landing-page-thank-you-inspector';
import { LandingPageThankYouView } from './landing-page-thank-you-view';
import {
  inspectorTextFieldKey,
  CustomCssPanel,
  LandingPageInspectorDesignTab,
} from './landing-page-inspector-design-tab';
import { resolveInspectorContext } from './landing-page-inspector-context';
import { LandingPageInspectorTextContent } from './landing-page-inspector-text-content';
import { LandingPageItemBoxPanel } from './landing-page-item-box-panel';
import { normalizeItemBoxChrome, readBlockItemBox, withLpItemBox } from './landing-page-item-box';
import { LandingPageTextQuickPanel } from './landing-page-text-quick-panel';
import { LandingPageHtmlInspector } from './landing-page-html-inspector';
import {
  clearLocalLandingDraft,
  decideDraftRecovery,
  readLocalLandingDraft,
  writeLocalLandingDraft,
  type LocalLandingDraft,
} from './landing-page-draft-recovery';
import { revalidatePublicLandingPage } from './revalidate-public-landing-page';
import { createLandingPageAutosaveRequestId } from './landing-page-autosave-request';
import { htmlNodeLabel, type HtmlNodeSnapshot, type HtmlPatchFn } from './landing-page-html-nodes';
import { InspectorAccordion, InspectorEmptyHint } from './landing-page-inspector-ui';
import { ArrowLeft, Check } from 'lucide-react';
import {
  LandingPageInspectorRail,
  inspectorDockReservePx,
  INSPECTOR_PANEL_WIDTH,
  INSPECTOR_ROOT_NAV_ENTRY,
  canInspectorNavGoBack,
  inspectorNavKey,
  pushInspectorNavHistory,
  resolveInspectorBackTarget,
  type InspectorAddRootMode,
  type InspectorAddSubView,
  type InspectorNavEntry,
  type InspectorRailId,
} from './landing-page-inspector-rail';
import { LandingPageInspectorGlobalDesign } from './landing-page-inspector-global-design';
import {
  LandingPageAddComponentsPanel,
  type LpInsertTargetHint,
} from './landing-page-add-components-panel';
import { LandingPageRowColInspector } from './landing-page-row-inspector';
import { LandingPageHeaderMenuInspector } from './landing-page-header-menu-inspector';
import { LandingPageChatbotInspector } from './landing-page-chatbot-inspector';
import { LandingPageContactInspector } from './landing-page-contact-inspector';
import { LandingPageButtonInspector } from './landing-page-button-inspector';
import { LandingPageIconInspector } from './landing-page-icon-inspector';
import { LandingPageLeadFormFieldsInspector } from './landing-page-lead-form-fields-inspector';
import {
  LandingPageInspectorResponsiveVisibility,
  isViewportHidden,
  patchResponsiveViewportDisplay,
} from './landing-page-inspector-responsive';
import { LandingPageElementVerticalToolbar } from './landing-page-element-vertical-toolbar';
import {
  LandingPageElementAddOverlay,
  type LpDirectionalElementKind,
} from './landing-page-element-add-overlay';
import { LandingPageSectionLibraryModal } from './landing-page-section-library-modal';
import { LandingPageButtonLibraryModal } from './landing-page-button-library-modal';
import { LandingPageFormLibraryModal } from './landing-page-form-library-modal';
import type { LpFormLibraryTemplate } from './landing-page-form-library-catalog';
import {
  getSectionLibraryTemplate,
  materializeSectionLibraryTemplate,
} from './landing-page-section-library-catalog';
import {
  buttonLibraryTemplateToPreset,
  getButtonLibraryTemplate,
} from './landing-page-button-library-catalog';
import {
  LandingPageCanvasContextMenu,
  LpCanvasAiQuickPopover,
  resolveFieldForContext,
  readContextFieldValue,
  type LpCanvasAiPopoverState,
  type LpCanvasClipboardStyle,
} from './landing-page-canvas-context-menu';
import { LandingPageGroupSelection, CanvasMultiInspector } from './landing-page-group-selection';
import {
  targetKey,
  canvasMoveLimits,
  readCanvasElementLayer,
  targetIsLocked,
  targetField,
  findCanvasTargetNode,
  selectionBox,
  boxIdentity,
  collectBoxTargets,
  readCanvasGroups,
  writeCanvasGroups,
  groupForSelection,
  canGroupTargets,
  applyCanvasMoves,
  selectionRect,
  type CanvasMove,
} from './landing-page-canvas-groups';
import { LandingPageImageField } from './landing-page-image-field';
import {
  LandingPagePublishDialog,
  type LandingPagePublishSelection,
} from './landing-page-publish-dialog';
import { LandingPageBuilderToolbar } from './landing-page-builder-toolbar';
import { LandingPageTemplateContentDialog } from './landing-page-template-content-dialog';
import { applyTemplateContent } from '@marketingspa/shared';
import { useCurrentUser, hasPermission } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { LandingPageMediaModal, type LpMediaItem } from './landing-page-media-modal';
import {
  LP_DEFAULT_SAMPLE_TEXT,
  ensureLandingPageTitleFonts,
  type LandingPageListPreset,
  type LandingPageParagraphPreset,
  type LandingPageTitlePreset,
} from './landing-page-title-presets';
import {
  navIconForVariant,
  type LandingPageButtonGroupPreset,
  type LandingPageButtonPreset,
} from './landing-page-button-presets';
import type { LandingPageBoxPreset } from './landing-page-box-presets';
import { isLandingPageBoxStyle } from './landing-page-box-presets';
import type { LandingPageFormPreset } from './landing-page-form-presets';
import type { SectionBackgroundToolbarAction } from './landing-page-section-background-toolbar';
import { LandingPageSectionSettingsPanel } from './landing-page-section-settings-panel';
import { useWorkspaceDock, useWorkspaceDockTracker } from '@/providers/workspace-dock-provider';
import { clampPreviewText } from '@/lib/workspace-draft-dock';
import { applySectionSettingsChange } from './landing-page-section-settings';
import {
  encodeSectionBgFlip,
  parseSectionBgFlip,
  sectionHasAnyBackground,
  sectionHasBackgroundImage,
} from './landing-page-section-surface';
import {
  LandingPageDraftPreviewPanel,
  LandingPageVersionHistoryPanel,
} from './landing-page-version-history';
import {
  readElementCustomClass,
  readElementCustomCssStyle,
} from './landing-page-block-design-style';
import type { LpSidebarInsertPos, LpSidebarPresetPayload } from './landing-page-sidebar-dnd';
import {
  elementKeyForField,
  parseElementKey,
  type LandingPageCanvasElementKey,
  type LandingPageCanvasHandlers,
  type LandingPageCanvasSelection,
  type LandingPageInlineTextStyle,
} from './landing-page-canvas-ux';
import {
  applyMarqueeSelection,
  applySelectionClick,
  isItemImageField,
  isSectionLevelElement,
  isTextToolbarTarget,
  lpSelectionKeyMatches,
  normalizeLpSelectionTarget,
  parseLpSelectionKey,
  type LpSelectOptions,
  type LpSelectionTarget,
} from './landing-page-canvas-selection';
import {
  cancelAllFreeDrags,
  clampAbsoluteFreeLayout,
  markHistoryRestored,
  measureSectionContentHeightCss,
  measureVisibleContentRect,
  patchAbsoluteFreeLayoutField,
  readCanvasPointerScale,
  clientPointToCanvasLocal,
} from './landing-page-free-drag';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type InspectorTab = 'content' | 'design' | 'advanced' | 'add';
type PageSettingsSubTab = 'thank-you' | 'contact' | 'chatbot' | 'seo' | 'tracking' | 'versions';

/**
 * Selection → which inspector tab to force open.
 * Text must stay on Content: selectCanvas/onSelect already open Content for text, and an
 * older "prefer Design" rule fought that — 1st click landed on Design, 2nd click (same
 * selection key) kept Content. That looked like the right sidebar randomly missing
 * "khung nội dung". Images / grid cells still open Design first.
 */
function preferInspectorDesignTab(target: LpSelectionTarget): boolean {
  if (isTextToolbarTarget(target)) return false;
  // Card/gallery image → Content (Đổi ảnh), not Design box settings.
  if (isItemImageField(target.field)) return false;
  const el = target.element;
  if (el === 'image') return true;
  if (el === 'form') return true; // Form colors live on Design
  if (typeof el === 'string' && el.startsWith('grid:')) return true;
  return false;
}

type Viewport = 'desktop' | 'tablet' | 'mobile';

/** ~5px scrollbar — canvas + inspector (landingpage.vn style). */
const LP_THIN_SCROLL =
  '[scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.35)_transparent] ' +
  '[&::-webkit-scrollbar]:w-[5px] [&::-webkit-scrollbar]:h-[5px] ' +
  '[&::-webkit-scrollbar-track]:bg-transparent ' +
  '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/35 ' +
  'hover:[&::-webkit-scrollbar-thumb]:bg-white/50';

type PagePayload = {
  id: string;
  templateId?: string | null;
  name: string;
  slug: string;
  status: string;
  draftSpec: LandingPageSpec;
  publicPath?: string;
  publicUrl?: string | null;
  publicCacheRefresh?: { ok?: boolean } | null;
  platformSubdomain?: string | null;
  trackingConfig?: {
    ga4MeasurementId?: string | null;
    googleAdsId?: string | null;
    metaPixelId?: string | null;
    metaCapiReady?: boolean;
    tiktokPixelReady?: boolean;
  } | null;
};

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/** True when keyboard events must go to typing UI — never steal Space / shortcuts. */
function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const el = target;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (tag === 'INPUT') {
      const type = (el as HTMLInputElement).type?.toLowerCase();
      if (
        type === 'button' ||
        type === 'submit' ||
        type === 'checkbox' ||
        type === 'radio' ||
        type === 'file'
      ) {
        return false;
      }
    }
    return true;
  }
  if (el.isContentEditable) return true;
  return Boolean(
    el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'),
  );
}

function cloneSpec(spec: LandingPageSpec): LandingPageSpec {
  return JSON.parse(JSON.stringify(spec)) as LandingPageSpec;
}

/** Title / paragraph-only Benefits used as free text layers on the canvas. */
function isLpTextLayerBlock(block: LandingPageBlock): boolean {
  return !block.sectionPlacement && isFloatingTextLayerBlock(block);
}

function readCanvasContentSafeArea(viewport?: Viewport) {
  const root =
    typeof document !== 'undefined'
      ? (document.querySelector('[data-lp-canvas-root]') as HTMLElement | null)
      : null;
  const fallbackW = viewport === 'mobile' ? 390 : viewport === 'tablet' ? 768 : 1440;
  const w = root && root.offsetWidth > 0 ? root.offsetWidth : fallbackW;
  return resolveContentSafeArea(w, viewport);
}

/**
 * Place a text-layer section at the drop pointer (canvas-local absolute free).
 * Cascade when no pointer so sequential inserts never share the same x/y.
 * Coordinates are clamped inside the landing page content safe-area frame.
 */
function resolveTextLayerFreeLayout(
  blocks: LandingPageBlock[],
  pos?: LpSidebarInsertPos,
  viewport?: Viewport,
  size?: { width?: number; height?: number },
): LandingPageFreeLayout {
  const freeText = blocks.filter(
    (b) => isLpTextLayerBlock(b) && b.positionMode === 'free' && b.freeLayout,
  );
  const safe = readCanvasContentSafeArea(viewport);
  const rawW = size?.width ?? 420;
  const rawH = size?.height ?? 72;
  if (
    pos &&
    typeof (pos as { clientX?: number }).clientX === 'number' &&
    typeof (pos as { clientY?: number }).clientY === 'number' &&
    Number.isFinite((pos as { clientX: number }).clientX) &&
    Number.isFinite((pos as { clientY: number }).clientY)
  ) {
    const local = clientPointToCanvasLocal(
      (pos as { clientX: number }).clientX,
      (pos as { clientY: number }).clientY,
    );
    return clampBoxToContentSafeArea(
      Math.max(0, local.x - 8),
      Math.max(0, local.y - 16),
      rawW,
      rawH,
      safe,
    );
  }
  // Click-insert cascade — unique canvas-local defaults strictly inside the safe-area frame.
  const existing = freeText.length;
  return clampBoxToContentSafeArea(
    safe.left + (existing % 6) * 36,
    96 + existing * 80,
    rawW,
    rawH,
    safe,
  );
}

/**
 * Fold stale text-layer elementFreeLayouts into section.freeLayout and clear
 * the element keys so save/reload never re-applies a second translate.
 */
function healTextLayerCoordinates(spec: LandingPageSpec): LandingPageSpec {
  const prevEfl =
    (spec.meta && typeof spec.meta === 'object'
      ? (spec.meta as { elementFreeLayouts?: Record<string, LandingPageFreeLayout> })
          .elementFreeLayouts
      : null) || {};
  const nextEfl: Record<string, LandingPageFreeLayout> = { ...prevEfl };
  let changed = false;
  const blocks = spec.blocks.map((b) => {
    if (!isLpTextLayerBlock(b)) return b;
    const hKey = `${b.id}::headline`;
    const sKey = `${b.id}::subheadline`;
    const el = nextEfl[hKey] || nextEfl[sKey];
    if (el) {
      delete nextEfl[hKey];
      delete nextEfl[sKey];
      changed = true;
      const base = b.freeLayout || { x: 0, y: 0 };
      const freeLayout = clampAbsoluteFreeLayout({
        x: Math.round((base.x || 0) + (el.x || 0)),
        y: Math.max(0, Math.round((base.y || 0) + (el.y || 0))),
        width: el.width || base.width || 420,
        height: base.height || 72,
        ...(base.rotate != null ? { rotate: base.rotate } : {}),
        ...(el.rotate != null ? { rotate: el.rotate } : {}),
      });
      return {
        ...b,
        positionMode: 'free' as const,
        freeLayout,
        spacing: 'none' as const,
      };
    }
    if (b.positionMode === 'free' && b.freeLayout) return b;
    // Promote flow text layers that only had natural stacking — keep flow unless
    // they already look free. No-op for clean flow titles.
    return b;
  });
  if (!changed) return spec;
  return {
    ...spec,
    blocks,
    meta: {
      ...(spec.meta || {}),
      elementFreeLayouts: Object.keys(nextEfl).length ? nextEfl : undefined,
    },
  };
}

/** Stored autosave concurrency stamp — must seed on load or client sends 0 and hangs on STALE. */
function readClientRevision(s: LandingPageSpec | null | undefined): number {
  const rev = s?.meta?.clientRevision;
  return typeof rev === 'number' && Number.isFinite(rev) ? Math.max(0, Math.floor(rev)) : 0;
}

function defaultBlock(type: LandingPageBlockType): LandingPageBlock {
  const base = { id: uid(type.toLowerCase()), type, enabled: true, spacing: 'md' as const };
  switch (type) {
    case 'Hero':
    case 'CTA':
    case 'Guarantee':
    case 'Footer':
    case 'Header':
      return {
        ...base,
        type,
        headline:
          type === 'Header'
            ? 'Brand'
            : type === 'Guarantee'
              ? 'Cam kết của chúng tôi'
              : `${type} headline`,
        subheadline: '',
        body:
          type === 'Header'
            ? 'Trang chủ|Liên hệ'
            : type === 'Guarantee'
              ? 'Đảm bảo chất lượng dịch vụ. Liên hệ nếu bạn chưa hài lòng — chúng tôi hỗ trợ đổi/hoàn theo chính sách.'
              : undefined,
        ctaLabel: 'Tìm hiểu thêm',
        ctaUrl: '#lead-form',
      };
    case 'Benefits':
    case 'Features':
    case 'Process':
    case 'Gallery':
    case 'Product':
      return {
        ...base,
        type,
        headline: type,
        items: [{ id: uid('item'), title: 'Mục 1', description: 'Mô tả ngắn' }],
      };
    case 'Speaker':
      return {
        ...base,
        type: 'Speaker',
        headline: 'Diễn giả',
        items: [
          {
            id: uid('item'),
            title: 'Tên diễn giả',
            role: 'Chức danh',
            description: 'Bio ngắn',
          },
        ],
      };
    case 'Pricing':
      return {
        ...base,
        type: 'Pricing',
        headline: 'Bảng giá',
        plans: [
          {
            id: uid('plan'),
            name: 'Basic',
            price: '999.000đ',
            period: 'tháng',
            features: ['Tính năng 1'],
            ctaLabel: 'Chọn gói',
          },
        ],
      };
    case 'Testimonials':
      return {
        ...base,
        type: 'Testimonials',
        headline: 'Khách hàng nói gì',
        items: [{ id: uid('t'), quote: 'Rất hài lòng', author: 'Khách A', role: 'CEO' }],
      };
    case 'FAQ':
      return {
        ...base,
        type: 'FAQ',
        headline: 'FAQ',
        items: [{ id: uid('f'), question: 'Câu hỏi?', answer: 'Trả lời.' }],
      };
    case 'Video':
      return {
        ...base,
        type: 'Video',
        headline: 'Video',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      };
    case 'LeadForm':
      return {
        ...base,
        type: 'LeadForm',
        headline: 'Đăng ký nhận tư vấn',
        submitLabel: 'Gửi',
        fields: [
          { id: uid('fld'), name: 'name', label: 'Họ tên', fieldType: 'text', required: true },
          {
            id: uid('fld'),
            name: 'phone',
            label: 'Số điện thoại',
            fieldType: 'tel',
            required: true,
          },
          {
            id: uid('fld'),
            name: 'email',
            label: DEFAULT_OPTIONAL_GIFT_EMAIL_LABEL,
            fieldType: 'email',
            required: false,
            placeholder: DEFAULT_OPTIONAL_GIFT_EMAIL_PLACEHOLDER,
          },
        ],
      };
    case 'Countdown':
      return {
        ...base,
        type: 'Countdown',
        headline: 'Ưu đãi kết thúc sau',
        subheadline: 'Đặt lịch trước khi hết giờ',
        endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000).toISOString(),
        timezone: 'Asia/Ho_Chi_Minh',
        showDays: true,
        showHours: true,
        showMinutes: true,
        showSeconds: true,
        expireBehavior: 'message',
        expireMessage: 'Đã hết thời gian ưu đãi',
        expireCtaLabel: 'Liên hệ ngay',
        expireCtaUrl: '#lead-form',
        styleVariant: 'boxes',
      };
    default:
      return { ...base, type: 'Hero', headline: 'Hero' };
  }
}

export function LandingPageBuilder({ pageId }: { pageId: string }) {
  const templateContentUser = useCurrentUser();
  const [saveFailed, setSaveFailed] = useState(false);
  const [savedBlocks, setSavedBlocks] = useState<
    Array<{ id: string; label: string; spec: LandingPageSpec }>
  >([]);
  const [savedBlocksError, setSavedBlocksError] = useState('');
  const [templateContentOpen, setTemplateContentOpen] = useState(false);
  const [page, setPage] = useState<PagePayload | null>(null);
  const [spec, setSpec] = useState<LandingPageSpec>(createEmptyLandingPageSpec());
  const [canvasSelection, setCanvasSelection] = useState<{
    ids: string[];
    primaryId: string | null;
  }>({ ids: [], primaryId: null });
  const selectedElementIds = canvasSelection.ids;
  const primarySelectedId = canvasSelection.primaryId;
  const primaryTarget = useMemo(() => {
    if (!primarySelectedId) return null;
    const parsed = parseLpSelectionKey(primarySelectedId);
    return parsed ? normalizeLpSelectionTarget(parsed) : null;
  }, [primarySelectedId]);
  const selectionTargets = canvasSelection.ids
    .map(parseLpSelectionKey)
    .filter((t): t is LpSelectionTarget => Boolean(t))
    .map(normalizeLpSelectionTarget);
  const multiSelection = selectionTargets.length > 1;
  const activeCanvasGroup = groupForSelection(spec, selectionTargets.map(targetKey));
  const canGroupSelection = multiSelection && canGroupTargets(spec, selectionTargets);
  const selectionHasLocked = selectionTargets.some((t) => targetIsLocked(spec, t));
  const selectionAllLocked =
    selectionTargets.length > 0 && selectionTargets.every((t) => targetIsLocked(spec, t));
  const selectionAllText =
    multiSelection &&
    selectionTargets.every(
      (t) => Boolean(t.field) && t.element !== 'cta' && !isItemImageField(t.field),
    );
  const selectionCanSerialize = selectionTargets.every(
    (t) => Boolean(t.field) || t.element === 'image' || String(t.element).startsWith('grid:'),
  );

  const [contextBoxTargets, setContextBoxTargets] = useState<LpSelectionTarget[]>([]);
  const inspectorAutoTabKeyRef = useRef<string | null>(null);
  const openInspectorOnSelectRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!primarySelectedId) {
      inspectorAutoTabKeyRef.current = null;
      return;
    }
    const parsed = parseLpSelectionKey(primarySelectedId);
    if (!parsed) return;
    const target = normalizeLpSelectionTarget(parsed);
    if (inspectorAutoTabKeyRef.current === primarySelectedId) return;
    inspectorAutoTabKeyRef.current = primarySelectedId;
    // Text / inline fields → Content (nội dung). Image/grid → Design.
    if (isTextToolbarTarget(target)) {
      setInspectorTab('content');
      return;
    }
    if (preferInspectorDesignTab(target)) {
      setInspectorTab('design');
    }
  }, [primarySelectedId]);
  const selectedId = primaryTarget?.blockId ?? null;
  /** Active explicit Row/Column selection (`LPB1` Grid Inspector + Tree Sync). */
  const [rowSelection, setRowSelection] = useState<{
    sectionId: string;
    rowId: string;
    colId?: string;
  } | null>(null);
  /** Contextual insert destination (`+ Thêm phần tử` from Column / Row / Section). */
  const [insertTarget, setInsertTarget] = useState<LpInsertTargetHint | null>(null);
  /** Offer "+ Tạo Row mới" when column #13 limit blocks an action (`LPB1-S02-TC006`). */
  const [limitNewRowOffer, setLimitNewRowOffer] = useState<{
    sectionId: string;
    rowId: string;
    message: string;
  } | null>(null);
  const rowDragBaseSpecRef = useRef<LandingPageSpec | null>(null);

  /** Alias — selection by stable block id (not index). */
  const selectedBlockId = selectedId;
  const selectedElement = (primaryTarget?.element ?? 'section') as LandingPageCanvasElementKey;

  /** Layers list click: select + scroll, do not steal the add-components panel. */
  const keepAddPanelOnSelectRef = useRef(false);
  /** Sections newly created during this builder session (display centered hover "+" button). */
  const [newlyCreatedSectionIds, setNewlyCreatedSectionIds] = useState<string[]>([]);
  const newlyCreatedSectionIdsRef = useRef<Set<string>>(new Set());
  function markNewlyCreatedSection(blockId: string) {
    if (!blockId) return;
    newlyCreatedSectionIdsRef.current.add(blockId);
    setNewlyCreatedSectionIds((prev) => (prev.includes(blockId) ? prev : [...prev, blockId]));
  }
  const [pendingSectionScroll, setPendingSectionScroll] = useState<{
    blockId: string;
    align: 'center' | 'end';
    nonce: number;
  } | null>(null);
  const sectionScrollNonceRef = useRef(0);
  function scheduleScrollToSection(blockId: string, align: 'center' | 'end' = 'end') {
    sectionScrollNonceRef.current += 1;
    setPendingSectionScroll({ blockId, align, nonce: sectionScrollNonceRef.current });
  }

  function isScrollableY(el: HTMLElement | null): boolean {
    if (!el) return false;
    const oy = getComputedStyle(el).overflowY;
    return (
      (oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
      el.scrollHeight > el.clientHeight + 2
    );
  }

  function findEffectiveScroller(el: HTMLElement): HTMLElement | Window {
    const primary = canvasScrollRef.current;
    if (primary && isScrollableY(primary)) return primary;
    let cur: HTMLElement | null = el.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (isScrollableY(cur)) return cur;
      cur = cur.parentElement;
    }
    return window;
  }

  function scrollCanvasToSection(
    blockId: string,
    opts?: { behavior?: ScrollBehavior; align?: 'center' | 'end' },
  ): boolean {
    const scroll = canvasScrollRef.current;
    const selector = `[data-lp-canvas-root] [data-lp-block-id="${CSS.escape(blockId)}"]:is([data-lp-section-chrome="1"],[data-lp-section-element="1"])`;
    const el = (scroll?.querySelector(selector) ??
      document.querySelector(selector)) as HTMLElement | null;
    if (!el) return false;
    const behavior = opts?.behavior ?? 'smooth';
    remeasureCanvasZoomNatural();
    const scroller = findEffectiveScroller(el);
    const elRect = el.getBoundingClientRect();
    if (scroller instanceof HTMLElement) {
      const scrollRect = scroller.getBoundingClientRect();
      const elTopInScroll = scroller.scrollTop + (elRect.top - scrollRect.top);
      const elBottomInScroll = elTopInScroll + elRect.height;
      const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const targetTop =
        opts?.align === 'end'
          ? elRect.height >= scrollRect.height - 24
            ? Math.max(0, Math.min(maxTop, elTopInScroll - 12))
            : Math.max(0, Math.min(maxTop, elBottomInScroll - scrollRect.height + 24))
          : elRect.height >= scrollRect.height - 32
            ? Math.max(0, Math.min(maxTop, elTopInScroll - 16))
            : Math.max(
                0,
                Math.min(
                  maxTop,
                  elTopInScroll - Math.max(16, (scrollRect.height - elRect.height) / 2),
                ),
              );
      scroller.scrollTo({ top: targetTop, behavior });
      return true;
    }
    const winH = window.innerHeight || document.documentElement.clientHeight;
    const docScroll = document.scrollingElement || document.documentElement;
    const elTopInDoc = window.scrollY + elRect.top;
    const elBottomInDoc = elTopInDoc + elRect.height;
    const maxTop = Math.max(0, docScroll.scrollHeight - winH);
    const targetTop =
      opts?.align === 'end'
        ? elRect.height >= winH - 24
          ? Math.max(0, Math.min(maxTop, elTopInDoc - 12))
          : Math.max(0, Math.min(maxTop, elBottomInDoc - winH + 24))
        : elRect.height >= winH - 32
          ? Math.max(0, Math.min(maxTop, elTopInDoc - 16))
          : Math.max(0, Math.min(maxTop, elTopInDoc - Math.max(16, (winH - elRect.height) / 2)));
    window.scrollTo({ top: targetTop, behavior });
    return true;
  }

  useEffect(() => {
    if (!pendingSectionScroll) return;
    const { blockId, align } = pendingSectionScroll;
    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let settleTimer = 0;
    const scrollEl = canvasScrollRef.current;
    const onUserScroll = () => {
      cancelled = true;
      if (settleTimer) window.clearTimeout(settleTimer);
    };
    window.addEventListener('wheel', onUserScroll, { passive: true, once: true });
    window.addEventListener('touchstart', onUserScroll, { passive: true, once: true });
    if (scrollEl) {
      scrollEl.addEventListener('wheel', onUserScroll, { passive: true, once: true });
      scrollEl.addEventListener('touchstart', onUserScroll, { passive: true, once: true });
    }
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        scrollCanvasToSection(blockId, { behavior: 'smooth', align });
        settleTimer = window.setTimeout(() => {
          if (cancelled) return;
          const scroll = canvasScrollRef.current;
          const selector = `[data-lp-canvas-root] [data-lp-block-id="${CSS.escape(blockId)}"]:is([data-lp-section-chrome="1"],[data-lp-section-element="1"])`;
          const el = (scroll?.querySelector(selector) ??
            document.querySelector(selector)) as HTMLElement | null;
          if (!el) return;
          remeasureCanvasZoomNatural();
          const scroller = findEffectiveScroller(el);
          const sr =
            scroller instanceof HTMLElement
              ? scroller.getBoundingClientRect()
              : {
                  top: 0,
                  bottom: window.innerHeight || document.documentElement.clientHeight,
                  height: window.innerHeight || document.documentElement.clientHeight,
                };
          const er = el.getBoundingClientRect();
          const visibleH = Math.min(er.bottom, sr.bottom) - Math.max(er.top, sr.top);
          const fullyInView = er.top >= sr.top - 4 && er.bottom <= sr.bottom + 4;
          const topComfortablyVisible =
            er.height >= sr.height - 24 && er.top >= sr.top - 24 && er.top <= sr.top + 80;
          if (
            !fullyInView &&
            !topComfortablyVisible &&
            visibleH < Math.min(er.height * 0.85, sr.height * 0.6)
          ) {
            scrollCanvasToSection(blockId, { behavior: 'smooth', align });
          }
        }, 360);
      });
    });
    return () => {
      cancelled = true;
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (settleTimer) window.clearTimeout(settleTimer);
      window.removeEventListener('wheel', onUserScroll);
      window.removeEventListener('touchstart', onUserScroll);
      if (scrollEl) {
        scrollEl.removeEventListener('wheel', onUserScroll);
        scrollEl.removeEventListener('touchstart', onUserScroll);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSectionScroll]);

  function selectCanvas(
    next: LandingPageCanvasSelection,
    opts?: LpSelectOptions & { keepAddPanel?: boolean; skipScroll?: boolean },
  ) {
    const keepAddPanel = opts?.keepAddPanel === true;
    keepAddPanelOnSelectRef.current = keepAddPanel;
    setInsertTarget(null);
    if (next.rowId) {
      setRowSelection({
        sectionId: next.blockId,
        rowId: next.rowId,
        ...(next.colId ? { colId: next.colId } : {}),
      });
    } else {
      setRowSelection(null);
    }
    const element = (parseElementKey(next.element) ||
      next.element ||
      'section') as LandingPageCanvasElementKey;
    const target = normalizeLpSelectionTarget({
      blockId: next.blockId,
      element,
      field: next.field,
    });
    const group =
      !opts?.shiftKey &&
      readCanvasGroups(specRef.current).find((group) => group.members.includes(targetKey(target)));
    setCanvasSelection((prev) =>
      group
        ? { ids: group.members, primaryId: targetKey(target) }
        : applySelectionClick(prev.ids, prev.primaryId, target, opts),
    );
    if (
      keepAddPanel ||
      inspectorRailSurfaceRef.current === 'page-theme' ||
      inspectorRailSurfaceRef.current === 'page-settings'
    ) {
      if (keepAddPanel && !opts?.skipScroll) {
        requestAnimationFrame(() => scrollCanvasToSection(target.blockId));
      }
      return;
    }
    openInspectorOnSelectRef.current?.();
    const textField = inspectorTextFieldKey(target.element, target.field);
    const textBlock = specRef.current.blocks.find((block) => block.id === target.blockId);
    if (
      textBlock &&
      textField &&
      (resolveInspectorContext(textBlock, target.element, textField).kind === 'text' ||
        resolveInspectorContext(textBlock, target.element, textField).kind === 'button')
    ) {
      if (inspectorDesktop) setInspectorPanelOpen(true);
      setInspectorRailSurface('element');
      setInspectorTab('content');
    }
    if (
      typeof target.element === 'string' &&
      target.element.startsWith('item:') &&
      !target.field &&
      !target.element.startsWith('item:trust-icon-')
    ) {
      if (inspectorDesktop) setInspectorPanelOpen(true);
      setInspectorRailSurface('element');
      setInspectorTab('design');
    }
    if (isItemImageField(target.field) || target.element === 'image') {
      if (inspectorDesktop) setInspectorPanelOpen(true);
      setInspectorRailSurface('element');
      setInspectorTab('content');
    }
    // LeadForm → Design (màu form). Fields/CRM stay on Content.
    if (target.element === 'form') {
      if (inspectorDesktop) setInspectorPanelOpen(true);
      setInspectorRailSurface('element');
      setInspectorTab('design');
    }
    if (element === 'section' || element === 'section-background') {
      if (inspectorDesktop) setInspectorPanelOpen(true);
      setInspectorRailSurface('element');
      setInspectorTab('content');
    }
  }
  const selectCanvasRef = useRef(selectCanvas);
  selectCanvasRef.current = selectCanvas;

  function setSelectedBlockId(id: string | null) {
    if (!id) deselectCanvas();
    else selectCanvas({ blockId: id, element: 'section' });
  }
  const inspectorPanelRef = useRef<HTMLElement | null>(null);
  const beginGroupMoveRef = useRef<((e: ReactPointerEvent<HTMLElement>) => void) | null>(null);
  /** First live keystroke / slider tick already pushed a history snapshot for this gesture. */
  const inlineHistStarted = useRef(false);
  /** Continuous inspector controls (color/slider) coalesce into one undo step. */
  const gestureHistStarted = useRef(false);
  const dock = useWorkspaceDock();
  const [sessionEdited, setSessionEdited] = useState(false);
  const [sessionPublished, setSessionPublished] = useState(false);
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [historyNav, setHistoryNav] = useState({ undo: false, redo: false });
  const [saveMsg, setSaveMsg] = useState('');
  const [publishPublicPath, setPublishPublicPath] = useState<string | null>(null);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [openAfterPublish, setOpenAfterPublish] = useState(false);
  /** Another writer (tab/session) saved a newer revision — autosave paused until user resolves. */
  const [saveConflict, setSaveConflict] = useState(false);
  const [pendingLocalDraft, setPendingLocalDraft] = useState<LocalLandingDraft | null>(null);
  const [resolvingConflict, setResolvingConflict] = useState(false);
  const [textAiPopover, setTextAiPopover] = useState<LpCanvasAiPopoverState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doctorOpen, setDoctorOpen] = useState(false);
  const [doctorBusy, setDoctorBusy] = useState(false);
  const [doctorReport, setDoctorReport] = useState<{
    overallScore: number;
    findings: Array<{
      dim: string;
      status: string;
      score: number;
      message: string;
      suggestion?: string;
    }>;
    patches: Array<{
      id: string;
      label: string;
      path: string;
      before?: string;
      after: string;
    }>;
    warnings?: string[];
  } | null>(null);
  const [selectedPatches, setSelectedPatches] = useState<Record<string, boolean>>({});
  const [doctorError, setDoctorError] = useState<string | null>(null);
  const [doctorUndoVersion, setDoctorUndoVersion] = useState<number | null>(null);
  const [actionBarMounted, setActionBarMounted] = useState(false);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);
  const [editingSurface, setEditingSurface] = useState<'main' | 'thank-you'>('main');
  const router = useRouter();
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('add');
  /** Right inspector stays open until the user clicks X. Width is fixed per element. */
  const [inspectorPanelOpen, setInspectorPanelOpen] = useState(false);
  const [htmlNode, setHtmlNode] = useState<HtmlNodeSnapshot | null>(null);
  const htmlPatchRef = useRef<HtmlPatchFn | null>(null);
  const [inspectorRailSurface, setInspectorRailSurface] = useState<
    'element' | 'page-theme' | 'page-settings' | 'add-components'
  >('add-components');
  const inspectorRailSurfaceRef = useRef(inspectorRailSurface);
  inspectorRailSurfaceRef.current = inspectorRailSurface;
  const [pageSettingsSubTab, setPageSettingsSubTab] = useState<PageSettingsSubTab>('contact');
  const [trackingSavedMsg, setTrackingSavedMsg] = useState('');
  /** Desktop inspector layout: docked (right column) | floating (detach + drag). */
  const [inspectorMode, setInspectorMode] = useState<'docked' | 'floating'>('docked');
  const [floatingPosition, setFloatingPosition] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [inspectorDesktop, setInspectorDesktop] = useState(false);
  const useInspectorRail = inspectorDesktop && inspectorMode === 'docked';
  useEffect(() => {
    if (!useInspectorRail) return;
    if (!primarySelectedId) return;
    // Preserve page-level tabs (Giao diện / Trang) when clicking elements on canvas.
    if (
      inspectorRailSurfaceRef.current === 'page-theme' ||
      inspectorRailSurfaceRef.current === 'page-settings'
    ) {
      return;
    }
    // Layers list: highlight + scroll only — keep THÊM THÀNH PHẦN / Section panel.
    if (keepAddPanelOnSelectRef.current) {
      keepAddPanelOnSelectRef.current = false;
      return;
    }
    setInspectorRailSurface('element');
  }, [primarySelectedId, useInspectorRail]);
  useEffect(() => {
    if (!useInspectorRail) return;
    // After dock width CSS var commits, refit preview via transform only (no spec).
    const id = requestAnimationFrame(() => syncCanvasZoomToInspectorDock());
    return () => cancelAnimationFrame(id);
  }, [inspectorPanelOpen, useInspectorRail, inspectorRailSurface]);
  const [dockedInspectorHost, setDockedInspectorHost] = useState<HTMLDivElement | null>(null);
  /** Desktop: collapse left tool rail so canvas takes full width. */
  const inspectorDragRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const inspectorDragHandleRef = useRef<HTMLDivElement | null>(null);
  const floatingPosRef = useRef(floatingPosition);
  const detachInspectorDragRef = useRef<(() => void) | null>(null);
  const [sidebarOpenRequest] = useState<{
    panel: 'add';
    tab: 'elements' | 'presets' | 'layers';
    nonce: number;
  } | null>(null);
  const [addPanelNonce, setAddPanelNonce] = useState(0);
  const [addPanelInitial, setAddPanelInitial] = useState<{
    rootMode?: InspectorAddRootMode;
    addTab?: 'elements' | 'presets';
    subView?: InspectorAddSubView;
  }>({ rootMode: 'layers', subView: 'root' });
  const [addViewState, setAddViewState] = useState<{
    rootMode: InspectorAddRootMode;
    subView: InspectorAddSubView;
  }>({ rootMode: 'layers', subView: 'root' });
  const [addNavCommand, setAddNavCommand] = useState<{
    nonce: number;
    rootMode: InspectorAddRootMode;
    subView: InspectorAddSubView;
  } | null>(null);
  const [inspectorNavHistory, setInspectorNavHistory] = useState<InspectorNavEntry[]>([]);
  const directionalRowRef = useRef<{
    target: LpElementInsertTarget;
    direction: LpElementDirection;
  } | null>(null);
  const sectionEdgeRowRef = useRef<{
    sectionId: string;
    edge: 'top' | 'bottom';
  } | null>(null);
  const handleAddPanelViewChange = useCallback(
    (next: { rootMode: InspectorAddRootMode; subView: InspectorAddSubView }) => {
      if (next.subView !== 'row-presets') {
        directionalRowRef.current = null;
        sectionEdgeRowRef.current = null;
      }
      setAddViewState((prev) =>
        prev.rootMode === next.rootMode && prev.subView === next.subView ? prev : next,
      );
    },
    [],
  );
  const [mediaOpen, setMediaOpen] = useState(false);
  const textBoxMediaRef = useRef<((url: string) => void) | null>(null);
  const sectionMediaRef = useRef<((url: string) => void) | null>(null);
  const [sectionLibraryOpen, setSectionLibraryOpen] = useState(false);
  /** Insert position from sidebar→canvas drop while user picks a preset in the rail. */
  const pickerInsertPosRef = useRef<LpSidebarInsertPos | null>(null);
  const sectionInsertCommitRef = useRef<LpSidebarInsertPos | null>(null);
  const [elementLibraryPicker, setElementLibraryPicker] = useState<ElementLibraryPicker | null>(
    null,
  );
  const [elementLibraryError, setElementLibraryError] = useState('');

  const openRightAddComponents = useCallback(
    (opts?: {
      rootMode?: InspectorAddRootMode;
      addTab?: 'elements' | 'presets';
      subView?: InspectorAddSubView;
    }) => {
      const nextRootMode: InspectorAddRootMode = opts?.rootMode || 'add';
      const nextSubView: InspectorAddSubView = opts?.subView || 'root';
      setAddPanelInitial({
        rootMode: nextRootMode,
        addTab: opts?.addTab || 'elements',
        subView: nextSubView,
      });
      setAddViewState({ rootMode: nextRootMode, subView: nextSubView });
      setAddNavCommand(null);
      setAddPanelNonce((n) => n + 1);
      if (inspectorDesktop && inspectorMode === 'docked') {
        setInspectorRailSurface('add-components');
        setInspectorPanelOpen(true);
      } else {
        setInspectorRailSurface('add-components');
        setInspectorTab('add');
        setInspectorPanelOpen(true);
      }
    },
    [inspectorDesktop, inspectorMode],
  );

  function insertPosFromTarget(
    target: LpInsertTargetHint | null | undefined,
    blocks: LandingPageBlock[],
  ): LpSidebarInsertPos | undefined {
    if (!target) return undefined;
    const host = blocks.find((b) => b.id === target.sectionId && !b.sectionPlacement);
    if (!host) return undefined;
    if (target.rowId) {
      const row = readSectionLpRows(host).find((r) => r.id === target.rowId);
      if (!row) return undefined;
      const colIdx = target.colId
        ? row.columns.findIndex((c) => c.id === target.colId)
        : (target.colIndex ?? 0);
      if (colIdx < 0 || !row.columns[colIdx]) return undefined;
      return {
        mode: 'section-element',
        blockId: host.id,
        anchor: row.anchor || { kind: 'end' },
        edge: row.edge || 'after',
        rowRef: {
          id: row.id,
          c: colIdx,
          colId: row.columns[colIdx]!.id,
        },
      };
    }
    return {
      mode: 'section-element',
      blockId: host.id,
      anchor: { kind: 'end' },
      edge: 'after',
    };
  }

  function consumeDropChoice(
    pos: LpSidebarInsertPos | null | undefined,
    action: () => boolean | void,
  ): boolean {
    try {
      if (
        pos &&
        ['section-element', 'before', 'after', 'inside', 'image-target'].includes(pos.mode)
      ) {
        const id = 'blockId' in pos ? pos.blockId : '';
        const host = specRef.current.blocks.find(
          (b) => b.id === id && (pos.mode === 'image-target' || !b.sectionPlacement),
        );
        const requiresUnlockedHost =
          pos.mode === 'section-element' || pos.mode === 'inside' || pos.mode === 'image-target';
        if (!host || (requiresUnlockedHost && host.locked))
          throw Error(
            requiresUnlockedHost
              ? 'Section đích không còn tồn tại hoặc đang khóa. Chưa chèn element.'
              : 'Section đích không còn tồn tại. Chưa chèn section.',
          );
        if (pos.mode === 'section-element' && pos.rowRef) {
          const targetRow = readSectionLpRows(host).find((r) => r.id === pos.rowRef!.id);
          if (!targetRow) {
            throw Error('Hàng (Row) đích không còn tồn tại. Hãy chọn vị trí khác.');
          }
          const targetCol = pos.rowRef.colId
            ? targetRow.columns.find((c) => c.id === pos.rowRef!.colId)
            : targetRow.columns[pos.rowRef.c];
          if (!targetCol) {
            throw Error('Cột (Column) đích không còn tồn tại. Hãy chọn vị trí khác.');
          }
          if (isLpRowPathLocked(host, targetRow.id, targetCol.id)) {
            throw Error('Row hoặc Cột đích đang bị khóa. Chưa chèn element.');
          }
        }
        const placement = sectionPlacementFromInsertPos(pos);
        if (placement) {
          const root = canvasScrollRef.current?.querySelector<HTMLElement>('[data-lp-canvas-root]');
          const node = root ? sectionHost(root, id) : null;
          const splitting =
            pos.mode === 'section-element' &&
            typeof pos.splitColumns === 'number' &&
            pos.splitColumns >= 2;
          if (!node || (!splitting && !sectionAnchor(node, placement)))
            throw Error('Vị trí chèn đã thay đổi. Hãy đóng thư viện và kéo lại.');
        }
      }
      sectionInsertCommitRef.current = pos?.mode === 'section-element' ? pos : null;
      if (action() === false) return false;
      setElementLibraryError('');
      setLimitNewRowOffer(null);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Chưa chèn được element.';
      setElementLibraryError(message);
      setSaveMsg(message);
      if (message.includes('12 cột') && pos?.mode === 'section-element') {
        const refBlock = pos.rowOp
          ? specRef.current.blocks.find((b) => b.id === pos.rowOp!.refId)
          : undefined;
        const rId = pos.rowRef?.id || refBlock?.sectionPlacement?.row?.id;
        if (rId) setLimitNewRowOffer({ sectionId: pos.blockId, rowId: rId, message });
      }
      return false;
    } finally {
      sectionInsertCommitRef.current = null;
    }
  }
  function closeElementLibrary() {
    setElementLibraryPicker(null);
    setElementLibraryError('');
    pickerInsertPosRef.current = null;
    setInsertTarget(null);
  }
  function chooseElementPreset(action: (pos: LpSidebarInsertPos) => void) {
    const pos = pickerInsertPosRef.current;
    if (!pos) {
      setElementLibraryError('Vị trí thả không còn hiệu lực. Hãy kéo lại element.');
      return;
    }
    if (consumeDropChoice(pos, () => action(pos))) closeElementLibrary();
  }
  function openLibraryAfterDrop(open: () => void) {
    // HTML5 drop is followed by a synthetic click/pointerup that would instantly
    // dismiss a freshly opened Radix dialog. Open after that ghost click.
    window.setTimeout(open, 80);
  }
  function openAddPickerFromDrop(
    picker: 'text' | 'button' | 'forms' | 'graphics' | 'icon' | 'social' | 'media',
    pos?: LpSidebarInsertPos | null,
    initialTab?: 'title' | 'paragraph' | 'list',
  ) {
    pickerInsertPosRef.current = pos ?? null;
    setElementLibraryError('');
    if (picker === 'media') {
      openLibraryAfterDrop(() => setMediaOpen(true));
      return;
    }
    if (picker === 'forms') {
      openLibraryAfterDrop(() => openFormLibrary(pos));
      return;
    }
    if (picker === 'button') {
      openLibraryAfterDrop(() => openButtonLibrary(pos));
      return;
    }
    openLibraryAfterDrop(() =>
      setElementLibraryPicker({
        kind: picker,
        ...(picker === 'text' && initialTab ? { initialTab } : {}),
      }),
    );
  }

  useEffect(() => {
    if (!sidebarOpenRequest) return;
    openRightAddComponents({
      rootMode: sidebarOpenRequest.tab === 'layers' ? 'layers' : 'add',
      addTab: sidebarOpenRequest.tab === 'presets' ? 'presets' : 'elements',
    });
  }, [sidebarOpenRequest, openRightAddComponents]);
  const sectionLibraryPosRef = useRef<LpSidebarInsertPos | null>(null);
  const [sectionLibraryPosState, setSectionLibraryPosState] = useState<LpSidebarInsertPos | null>(
    null,
  );
  const [buttonLibraryOpen, setButtonLibraryOpen] = useState(false);
  const buttonLibraryPosRef = useRef<LpSidebarInsertPos | null>(null);
  const [formLibraryOpen, setFormLibraryOpen] = useState(false);
  const formLibraryPosRef = useRef<LpSidebarInsertPos | null>(null);
  useEffect(() => {
    // Release the drawer's focus trap before opening a library above it.
    if (
      !inspectorDesktop &&
      (mediaOpen ||
        sectionLibraryOpen ||
        buttonLibraryOpen ||
        formLibraryOpen ||
        elementLibraryPicker)
    ) {
      setInspectorPanelOpen(false);
    }
  }, [
    inspectorDesktop,
    mediaOpen,
    sectionLibraryOpen,
    buttonLibraryOpen,
    formLibraryOpen,
    elementLibraryPicker,
  ]);
  /** In-memory clipboards for canvas context menu (reuse dup/update — no new persist model). */
  const blockClipboardRef = useRef<LandingPageBlock | null>(null);
  const selectionClipboardRef = useRef<{
    spec: LandingPageSpec;
    targets: LpSelectionTarget[];
    positions: Array<{
      left: number;
      top: number;
      width: number;
      height: number;
      imageUrl: string;
      zIndex: number;
      textStyle?: LandingPageInlineTextStyle;
      buttonStyle?: LandingPageBlock['style'];
    }>;
    grouped: boolean;
  } | null>(null);
  const pendingCanvasCloneRef = useRef<Array<{
    target: LpSelectionTarget;
    left: number;
    top: number;
  }> | null>(null);
  const styleClipboardRef = useRef<LpCanvasClipboardStyle | null>(null);
  const [, setClipboardTick] = useState(0);
  const doctorIdemRef = useRef<string | null>(null);
  const historyRef = useRef<LandingPageSpec[]>([]);
  const futureRef = useRef<LandingPageSpec[]>([]);
  const dirtyRef = useRef(false);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Bumps on every local edit — autosave must not clear dirty if user typed during flight. */
  const revisionRef = useRef(0);
  /** Last revision the server acknowledged for this tab. Autosave sends it as baseRevision. */
  const ackedRevisionRef = useRef(0);
  /** Serial autosave: only one in-flight; stale responses ignored. */
  const autosaveInflightRef = useRef(false);
  const autosaveQueuedRef = useRef(false);
  const pendingAutosaveRef = useRef<{
    requestId: string;
    clientRevision: number;
    baseRevision: number;
    body: string;
    localSpecJson: string;
  } | null>(null);
  /** Resolvers waiting for in-flight autosave to finish (publish / manual flush). */
  const persistWaitersRef = useRef<Array<() => void>>([]);
  const lastPersistOutcomeRef = useRef<{ ok: boolean; error?: string; conflict?: boolean }>({
    ok: true,
  });
  /** Set when server rejects our revision as stale — someone else saved a newer version.
   * Autosave stays paused (never force-overwrites) until resolveSaveConflict() runs. */
  const saveConflictRef = useRef(false);
  const specRef = useRef(spec);
  const flowView = useMemo(() => projectLandingFlow(spec), [spec]);
  const flowViewRef = useRef(flowView);
  flowViewRef.current = flowView;
  // A pending text transition can leave React state behind the live draft.
  // Unrelated renders (device switch, selection) must not overwrite that draft.
  useLayoutEffect(() => {
    specRef.current = spec;
  }, [spec]);
  const canvasSelectionRef = useRef(canvasSelection);
  canvasSelectionRef.current = canvasSelection;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const selected = useMemo(
    () => spec.blocks.find((b) => b.id === selectedId) ?? null,
    [spec.blocks, selectedId],
  );

  const inspectorActiveRail: InspectorRailId =
    inspectorRailSurface === 'page-theme'
      ? 'page-theme'
      : inspectorRailSurface === 'page-settings'
        ? 'page-settings'
        : inspectorRailSurface === 'add-components'
          ? 'add-components'
          : inspectorTab === 'add'
            ? 'add-components'
            : inspectorTab;

  const htmlInspectorActive = Boolean(spec.meta?.htmlSource && htmlNode);
  const inspectorPanelWidthPx = INSPECTOR_PANEL_WIDTH;

  const inspectorPanelTitle = useMemo(() => {
    if (inspectorRailSurface === 'page-theme') return 'Thiết kế tổng thể';
    if (inspectorRailSurface === 'page-settings') {
      return pageSettingsSubTab === 'thank-you' ? 'TRANG CẢM ƠN' : 'CÀI ĐẶT TOÀN TRANG';
    }
    if (inspectorRailSurface === 'add-components') return 'THÊM THÀNH PHẦN';
    if (htmlNode && spec.meta?.htmlSource) return htmlNodeLabel(htmlNode.kind);
    if (multiSelection) return activeCanvasGroup ? 'Nhóm' : 'Vùng chọn';
    const ctx = resolveInspectorContext(selected, selectedElement, primaryTarget?.field);
    if (ctx.kind === 'button') return 'NÚT';
    return ctx.label;
  }, [
    inspectorRailSurface,
    pageSettingsSubTab,
    selected,
    selectedElement,
    primaryTarget?.field,
    htmlNode,
    spec.meta?.htmlSource,
    multiSelection,
    activeCanvasGroup,
  ]);

  const isButtonInspector =
    resolveInspectorContext(selected, selectedElement, primaryTarget?.field).kind === 'button';
  const isIconInspector =
    resolveInspectorContext(selected, selectedElement, primaryTarget?.field).kind === 'icon';

  const handleInspectorRailSelect = useCallback(
    (id: InspectorRailId) => {
      setInspectorPanelOpen(true);
      if (id === 'add-components') {
        setEditingSurface('main');
        openRightAddComponents();
        return;
      }
      if (id === 'page-theme') {
        setEditingSurface('main');
        setInspectorRailSurface('page-theme');
        return;
      }
      if (id === 'page-settings') {
        setInspectorRailSurface('page-settings');
        setEditingSurface(pageSettingsSubTab === 'thank-you' ? 'thank-you' : 'main');
        return;
      }
      setEditingSurface('main');
      setInspectorRailSurface('element');
      setInspectorTab(id);
    },
    [openRightAddComponents, pageSettingsSubTab],
  );

  const openContactSettings = useCallback(() => {
    setEditingSurface('main');
    setPageSettingsSubTab('contact');
    setInspectorRailSurface('page-settings');
    setInspectorPanelOpen(true);
  }, []);

  const isAddSurface =
    inspectorRailSurface === 'page-theme' || inspectorRailSurface === 'page-settings'
      ? false
      : useInspectorRail
        ? inspectorRailSurface === 'add-components'
        : inspectorTab === 'add';

  const currentInspectorNav: InspectorNavEntry = useMemo(() => {
    if (!multiSelection && isAddSurface) {
      return {
        kind: 'add-components',
        rootMode: addViewState.rootMode,
        subView: addViewState.subView,
      };
    }
    if (!multiSelection && inspectorRailSurface === 'page-theme') {
      return { kind: 'page-theme' };
    }
    if (!multiSelection && inspectorRailSurface === 'page-settings') {
      return { kind: 'page-settings' };
    }
    return {
      kind: 'element',
      tab: inspectorTab === 'add' ? 'content' : inspectorTab,
      rowSelection: rowSelection
        ? {
            sectionId: rowSelection.sectionId,
            rowId: rowSelection.rowId,
            ...(rowSelection.colId ? { colId: rowSelection.colId } : {}),
          }
        : null,
    };
  }, [
    multiSelection,
    isAddSurface,
    addViewState.rootMode,
    addViewState.subView,
    inspectorRailSurface,
    inspectorTab,
    rowSelection,
  ]);

  const prevInspectorNavRef = useRef<InspectorNavEntry>(currentInspectorNav);
  const skipNextInspectorHistoryKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const prev = prevInspectorNavRef.current;
    const nextKey = inspectorNavKey(currentInspectorNav);
    prevInspectorNavRef.current = currentInspectorNav;
    if (skipNextInspectorHistoryKeyRef.current === nextKey) {
      skipNextInspectorHistoryKeyRef.current = null;
      return;
    }
    skipNextInspectorHistoryKeyRef.current = null;
    if (inspectorNavKey(prev) === nextKey) return;
    setInspectorNavHistory((hist) => pushInspectorNavHistory(hist, prev, currentInspectorNav));
  }, [currentInspectorNav]);

  const canInspectorGoBack = useMemo(
    () => canInspectorNavGoBack(inspectorNavHistory, currentInspectorNav),
    [inspectorNavHistory, currentInspectorNav],
  );

  const isInspectorNavEntryValid = useCallback(
    (entry: InspectorNavEntry): boolean => {
      if (entry.kind !== 'element') return true;
      if (entry.rowSelection) {
        const host = specRef.current.blocks.find(
          (b) => b.id === entry.rowSelection!.sectionId && !b.sectionPlacement,
        );
        if (!host) return false;
        const row = readSectionLpRows(host).find((r) => r.id === entry.rowSelection!.rowId);
        if (!row) return false;
        if (
          entry.rowSelection.colId &&
          !row.columns.some((c) => c.id === entry.rowSelection!.colId)
        ) {
          return false;
        }
        return true;
      }
      return Boolean(selectedIdRef.current || (specRef.current.meta?.htmlSource && htmlNode));
    },
    [htmlNode],
  );

  const handleInspectorBack = useCallback(() => {
    let workingHistory = inspectorNavHistory;
    let resolved = resolveInspectorBackTarget(workingHistory, currentInspectorNav);
    while (resolved && !isInspectorNavEntryValid(resolved.target)) {
      if (workingHistory.length === 0) {
        resolved =
          inspectorNavKey(currentInspectorNav) === inspectorNavKey(INSPECTOR_ROOT_NAV_ENTRY)
            ? null
            : { target: INSPECTOR_ROOT_NAV_ENTRY, nextHistory: [] };
        break;
      }
      workingHistory = resolved.nextHistory;
      resolved = resolveInspectorBackTarget(workingHistory, currentInspectorNav);
    }
    if (!resolved) return;

    const { target, nextHistory } = resolved;
    skipNextInspectorHistoryKeyRef.current = inspectorNavKey(target);
    setInspectorNavHistory(nextHistory);

    if (target.kind === 'add-components') {
      setEditingSurface('main');
      if (multiSelection) {
        setCanvasSelection((prev) => ({
          ids: prev.primaryId ? [prev.primaryId] : [],
          primaryId: prev.primaryId,
        }));
      }
      if (target.rootMode === 'layers') {
        setInsertTarget(null);
      }
      setAddViewState({ rootMode: target.rootMode, subView: target.subView });
      setAddPanelInitial({
        rootMode: target.rootMode,
        addTab: 'elements',
        subView: target.subView,
      });
      if (isAddSurface && !multiSelection) {
        setAddNavCommand((prev) => ({
          nonce: (prev?.nonce ?? 0) + 1,
          rootMode: target.rootMode,
          subView: target.subView,
        }));
      } else {
        setAddNavCommand(null);
        setInspectorRailSurface('add-components');
        if (!useInspectorRail) setInspectorTab('add');
      }
      return;
    }

    if (target.kind === 'page-theme' || target.kind === 'page-settings') {
      if (target.kind === 'page-theme') {
        setEditingSurface('main');
      } else {
        setEditingSurface(pageSettingsSubTab === 'thank-you' ? 'thank-you' : 'main');
      }
      if (multiSelection) {
        setCanvasSelection((prev) => ({
          ids: prev.primaryId ? [prev.primaryId] : [],
          primaryId: prev.primaryId,
        }));
      }
      setInsertTarget(null);
      setInspectorRailSurface(target.kind);
      return;
    }

    setInsertTarget(null);
    setEditingSurface('main');
    setInspectorRailSurface('element');
    setInspectorTab(target.tab);
    setRowSelection(target.rowSelection ? { ...target.rowSelection } : null);
  }, [
    inspectorNavHistory,
    currentInspectorNav,
    isInspectorNavEntryValid,
    multiSelection,
    isAddSurface,
    useInspectorRail,
    pageSettingsSubTab,
  ]);

  openInspectorOnSelectRef.current = () => {
    if (!useInspectorRail) return;
    setInspectorPanelOpen(true);
    if (
      inspectorRailSurfaceRef.current === 'page-theme' ||
      inspectorRailSurfaceRef.current === 'page-settings'
    ) {
      return;
    }
    setInspectorRailSurface('element');
  };

  const pushHistory = useCallback((next: LandingPageSpec) => {
    // Always snapshot latest live draft from ref — never stale React closure.
    // Sync specRef immediately so rapid back-to-back edits (slider/color) do not
    // push duplicate pre-edit snapshots before React re-renders.
    const prev = specRef.current;
    if (sectionInsertCommitRef.current)
      next = attachNewSectionElement(prev, next, sectionInsertCommitRef.current);
    // Existing explicit legacy Rows keep their historical command semantics.
    // Hydration happens at load; a commit must not recreate a Row just deleted,
    // or add a native wrapper during an unrelated subtree duplication.
    const canonical = stampCanonicalTemplateLpRows(next);
    next = activateChangedLpPlacements(prev, {
      ...canonical,
      blocks: canonical.blocks.map((block) => {
        const old = prev.blocks.find((b) => b.id === block.id);
        return old && !old.sectionPlacement && !readSectionLpRows(old).some((r) => r.nativeFlow)
          ? next.blocks.find((b) => b.id === block.id) || block
          : block;
      }),
    });
    // Atomic block limit: reject before pushing history or dirtying draft.
    if (next.blocks.length > LP_MAX_BLOCKS && next.blocks.length > prev.blocks.length) {
      sectionInsertCommitRef.current = null;
      inlineHistStarted.current = false;
      gestureHistStarted.current = false;
      const limitErr = `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block (dự kiến ${next.blocks.length}). Hãy xóa bớt phần tử trước khi thêm.`;
      setSaveMsg(limitErr);
      setElementLibraryError(limitErr);
      return;
    }
    // Skip no-op pushes (e.g. color onChange + onBlur committing the same value).
    // Duplicate snapshots make Undo look broken — first pop restores an identical draft.
    try {
      if (JSON.stringify(prev) === JSON.stringify(next)) {
        inlineHistStarted.current = false;
        gestureHistStarted.current = false;
        return;
      }
    } catch {
      /* fall through and push */
    }
    historyRef.current.push(cloneSpec(prev));
    if (historyRef.current.length > 50) historyRef.current.shift();
    futureRef.current = [];
    inlineHistStarted.current = false;
    gestureHistStarted.current = false;
    revisionRef.current += 1;
    specRef.current = next;
    setSpec(next);
    dirtyRef.current = true;
    setSessionEdited(true);
    setSessionPublished(false);
    setHistoryNav({ undo: true, redo: false });
  }, []);

  const applyHtmlSource = useCallback(
    (nextHtml: string) => {
      const current = specRef.current;
      if (!nextHtml || (current.meta?.htmlSource || '') === nextHtml) return;
      pushHistory({
        ...current,
        meta: { ...(current.meta || {}), htmlSource: nextHtml },
      });
    },
    [pushHistory],
  );

  const applyHtmlSection = useCallback(
    (blockId: string, sectionHtml: string) => {
      const current = specRef.current;
      if (current.blocks.find((block) => block.id === blockId)?.locked) {
        setSaveMsg('Section đang khóa — mở khóa trước khi chỉnh sửa');
        return;
      }
      const sections = current.meta?.htmlSections || [];
      const nextSections = sections.map((row) =>
        row.blockId === blockId ? { ...row, html: sectionHtml } : row,
      );
      if (nextSections.every((row, index) => row.html === sections[index]?.html)) return;
      const htmlSource = current.meta?.htmlSource
        ? replaceHtmlBody(current.meta.htmlSource, nextSections.map((row) => row.html).join('\n'))
        : '';
      pushHistory({
        ...current,
        meta: {
          ...(current.meta || {}),
          htmlSections: nextSections,
          ...(htmlSource ? { htmlSource } : {}),
        },
      });
    },
    [pushHistory],
  );

  const selectHtmlNode = useCallback((node: HtmlNodeSnapshot) => {
    setHtmlNode(node);
    setInspectorPanelOpen(true);
    setInspectorRailSurface('element');
    setInspectorTab((tab) => (tab === 'add' ? 'content' : tab));
  }, []);

  const load = useCallback(
    async (opts?: { discardLocal?: boolean }) => {
      setError(null);
      const data = await apiClient<PagePayload>(`/landing-pages/${pageId}`, { cache: 'no-store' });
      setPage(data);
      // Loaded from DB — persist-normalized (no edge whitespace junk).
      const persisted = healTextLayerCoordinates(sanitizeLandingPagePersistSpec(data.draftSpec));
      const upgraded = specWithEditableHtmlSections(persisted);
      const loaded = stampCanonicalTemplateLpRows(
        upgraded ? healTextLayerCoordinates(sanitizeLandingPagePersistSpec(upgraded)) : persisted,
      );
      specRef.current = loaded;
      setSpec(loaded);
      setHtmlNode(null);
      // Start with the Section tree. Selecting the first block here opens its
      // inspector and replaces the default tree before the user can see it.
      setCanvasSelection({ ids: [], primaryId: null });
      historyRef.current = [];
      futureRef.current = [];
      inlineHistStarted.current = false;
      gestureHistStarted.current = false;
      setHistoryNav({ undo: false, redo: false });
      dirtyRef.current = Boolean(upgraded);
      // Seed from stored meta — resetting to 0 makes every save STALE vs DB and hangs "Đang lưu…".
      const serverRevision = readClientRevision(loaded);
      revisionRef.current = serverRevision + (upgraded ? 1 : 0);
      ackedRevisionRef.current = serverRevision;
      // Discard only after the user chooses the server and it loads successfully.
      if (opts?.discardLocal) clearLocalLandingDraft(pageId);
      const localDraft = opts?.discardLocal ? null : readLocalLandingDraft(pageId);
      const recovery = decideDraftRecovery({
        serverRevision,
        serverSpec: persisted,
        local: localDraft,
      });
      setPendingLocalDraft(null);
      if (recovery === 'restore-local' && localDraft) {
        try {
          const restoredBase = healTextLayerCoordinates(
            sanitizeLandingPagePersistSpec(localDraft.spec),
          );
          const restoredUpgrade = specWithEditableHtmlSections(restoredBase);
          const restored = stampCanonicalTemplateLpRows(
            restoredUpgrade
              ? healTextLayerCoordinates(sanitizeLandingPagePersistSpec(restoredUpgrade))
              : restoredBase,
          );
          specRef.current = restored;
          setSpec(restored);
          revisionRef.current = localDraft.clientRevision;
          ackedRevisionRef.current = localDraft.baseRevision;
          dirtyRef.current = true;
          setSaveMsg('Đã khôi phục bản nháp chưa kịp lưu (mất mạng hoặc đóng tab)');
        } catch {
          clearLocalLandingDraft(pageId);
        }
      } else if (recovery === 'conflict' && localDraft) {
        // Keep the server visible, but pause writes while the local copy awaits a
        // decision. In particular, an HTML upgrade must not replace it in storage.
        dirtyRef.current = false;
        setPendingLocalDraft(localDraft);
        setSaveMsg(
          'Có bản nháp chưa được xác nhận lưu trên máy này và server đã thay đổi. Bản server đang mở.',
        );
      } else if (localDraft) {
        clearLocalLandingDraft(pageId);
      }
      autosaveInflightRef.current = false;
      autosaveQueuedRef.current = false;
      pendingAutosaveRef.current = null;
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      saveConflictRef.current = recovery === 'conflict';
      setSaveConflict(recovery === 'conflict');
      // After first paint: hug free-section chrome to painted content (fixes legacy
      // frames that floated over / cut through neighbouring sections).
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          try {
            healFreeSectionFramesToContent();
          } catch {
            /* ignore heal errors */
          }
        });
      });
    },
    [pageId],
  );

  useEffect(() => {
    void load().catch((e) => setError(e instanceof Error ? e.message : 'Load failed'));
  }, [load]);

  /** Safe conflict resolution: never auto-overwrites — always re-fetches the
   * server's current draft and adopts it. Any local unsaved edits made before
   * the conflict was detected are discarded (they were already rejected by the
   * server and never persisted), never the other writer's saved content. */
  const resolveSaveConflict = useCallback(async () => {
    setResolvingConflict(true);
    try {
      await load({ discardLocal: true });
      setSaveMsg(
        'Đã tải bản mới nhất từ server — chỉnh sửa chưa lưu trước đó (nếu có) đã bị bỏ qua',
      );
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : 'Tải bản mới nhất thất bại — thử lại');
    } finally {
      setResolvingConflict(false);
    }
  }, [load]);

  const recoverPendingLocalDraft = useCallback(async () => {
    const local = pendingLocalDraft;
    if (!local) return;
    setResolvingConflict(true);
    try {
      const updated = await apiClient<PagePayload & { clientRevision?: number }>(
        `/landing-pages/${pageId}/recover-draft`,
        {
          method: 'POST',
          body: JSON.stringify({
            draftSpec: local.spec,
            name: page?.name,
            baseRevision: local.baseRevision,
            clientRevision: local.clientRevision,
            requestId: `recover-${pageId.slice(0, 8)}-${Date.now()}`,
          }),
        },
      );
      const restored = healTextLayerCoordinates(sanitizeLandingPagePersistSpec(updated.draftSpec));
      specRef.current = restored;
      setSpec(restored);
      const rev =
        typeof updated.clientRevision === 'number'
          ? updated.clientRevision
          : readClientRevision(restored);
      revisionRef.current = rev;
      ackedRevisionRef.current = rev;
      pendingAutosaveRef.current = null;
      dirtyRef.current = false;
      saveConflictRef.current = false;
      setSaveConflict(false);
      setPendingLocalDraft(null);
      clearLocalLandingDraft(pageId);
      setPage({ ...page!, ...updated, draftSpec: restored });
      setSaveMsg('Đã khôi phục bản máy vào nháp. Bản server trước đó nằm trong lịch sử phiên bản.');
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : 'Khôi phục bản máy thất bại');
    } finally {
      setResolvingConflict(false);
    }
  }, [page, pageId, pendingLocalDraft]);

  // Portal action bar to document.body so position:fixed is relative to viewport
  // (AppShell <main overflow-y-auto> would otherwise scroll a non-ported bar away).
  useEffect(() => {
    setActionBarMounted(true);
  }, []);

  // Status toast was wired via setSaveMsg everywhere, but only conflict UI rendered it —
  // publish/save success looked like a no-op. Auto-dismiss non-conflict messages.
  useEffect(() => {
    if (!saveMsg || saveConflict || pendingLocalDraft) return;
    const t = window.setTimeout(
      () => {
        setSaveMsg('');
        setPublishPublicPath(null);
      },
      publishPublicPath ? 12000 : 5000,
    );
    return () => window.clearTimeout(t);
  }, [saveMsg, saveConflict, pendingLocalDraft, publishPublicPath]);

  // Preview mode: signal AppShell to hide app chrome; restore on exit/unmount.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (fullscreenPreview) {
      document.body.setAttribute('data-lp-preview-mode', '1');
    } else {
      document.body.removeAttribute('data-lp-preview-mode');
    }
    return () => {
      document.body.removeAttribute('data-lp-preview-mode');
    };
  }, [fullscreenPreview]);

  const flushCanvasEdit = useCallback(() => {
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active.closest('[data-lp-inline-editing="1"], [data-lp-inspector]')
    )
      active.blur();
    setSpec(specRef.current);
  }, []);

  const changeViewport = useCallback(
    (next: Viewport) => {
      flushCanvasEdit();
      setViewport(next);
    },
    [flushCanvasEdit],
  );

  const onPreviewChange = useCallback(
    (on: boolean) => {
      flushCanvasEdit();
      setFullscreenPreview(on);
    },
    [flushCanvasEdit],
  );

  const changeEditingSurface = useCallback(
    (next: 'main' | 'thank-you') => {
      flushCanvasEdit();
      setEditingSurface(next);
      if (next === 'thank-you') {
        setPageSettingsSubTab('thank-you');
        setInspectorRailSurface('page-settings');
        if (inspectorDesktop) setInspectorPanelOpen(true);
        return;
      }
      if (
        inspectorRailSurfaceRef.current === 'page-settings' &&
        pageSettingsSubTab === 'thank-you'
      ) {
        setInspectorRailSurface('add-components');
      }
    },
    [flushCanvasEdit, inspectorDesktop, pageSettingsSubTab],
  );

  const readCurrentPageAfterSubmit = useCallback(
    (sourceSpec: LandingPageSpec): LandingPageLeadFormAfterSubmitConfig | undefined => {
      if (sourceSpec.thankYouPage) return sourceSpec.thankYouPage;
      const firstForm = sourceSpec.blocks.find(
        (b) => b.type === 'LeadForm' && b.enabled !== false && !b.hidden,
      );
      if (firstForm?.type === 'LeadForm' && firstForm.afterSubmit) return firstForm.afterSubmit;
      const firstCd = sourceSpec.blocks.find(
        (b) => b.type === 'Countdown' && b.enabled !== false && !b.hidden,
      );
      if (firstCd?.type === 'Countdown' && firstCd.afterSubmit) return firstCd.afterSubmit;
      return undefined;
    },
    [],
  );

  const effectivePageAfterSubmit = useMemo<LandingPageLeadFormAfterSubmitConfig | undefined>(
    () => readCurrentPageAfterSubmit(spec),
    [readCurrentPageAfterSubmit, spec],
  );

  const pageThankYouModel = useMemo(
    () =>
      resolveEffectiveThankYouConfig({
        spec,
        contactConfig: buildLandingPageContactPublicConfig({
          config: sanitizeLandingPageContactConfig(spec.contactWidget),
          fallbackBrandName: page?.name,
          themePrimary: spec.themeTokens?.primary,
        }),
        pageName: page?.name,
      }),
    [page?.name, spec],
  );

  const updatePageThankYou = useCallback(
    (next: LandingPageLeadFormAfterSubmitConfig) => {
      pushHistory(
        markLandingPageUserEdits(applyPageLevelThankYouConfig(specRef.current, next), [
          'thankYouPage',
        ]),
      );
    },
    [pushHistory],
  );

  const patchPageThankYouFields = useCallback(
    (partial: Partial<LandingPageThankYouConfig>) => {
      const current = readCurrentPageAfterSubmit(specRef.current);
      const activeMode: LandingPageAfterSubmitMode = current?.mode ?? 'thank_you_page';
      updatePageThankYou({
        ...(current || {}),
        mode: activeMode,
        thankYou: {
          ...(current?.thankYou ?? {}),
          ...partial,
        },
      });
    },
    [readCurrentPageAfterSubmit, updatePageThankYou],
  );

  const setPageThankYouMode = useCallback(
    (mode: LandingPageAfterSubmitMode) => {
      const current = readCurrentPageAfterSubmit(specRef.current);
      updatePageThankYou({
        ...(current || {}),
        mode,
      });
    },
    [readCurrentPageAfterSubmit, updatePageThankYou],
  );

  const firstFormInlineMessage = useMemo(() => {
    const firstForm = spec.blocks.find(
      (b) => b.type === 'LeadForm' && b.enabled !== false && !b.hidden,
    );
    return firstForm?.type === 'LeadForm' ? firstForm.successMessage : undefined;
  }, [spec.blocks]);

  const canvasScrollRef = useRef<HTMLDivElement>(null);

  floatingPosRef.current = floatingPosition;

  useLayoutEffect(() => {
    const mq = window.matchMedia('(min-width: 1280px)');
    const sync = () => {
      const desktop = mq.matches;
      setInspectorDesktop(desktop);
      setInspectorPanelOpen(desktop);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    // Initial editor view only; rotation and subsequent device switches keep the user's choice.
    setViewport(
      window.innerWidth < 768 ? 'mobile' : window.innerWidth < 1280 ? 'tablet' : 'desktop',
    );
  }, []);

  const [builderChromeTop, setBuilderChromeTop] = useState(112);
  useEffect(() => {
    const canvas = canvasScrollRef.current;
    if (!canvas) return;
    const sync = () => {
      const top = Math.max(48, Math.round(canvas.getBoundingClientRect().top));
      setBuilderChromeTop((prev) => (prev === top ? prev : top));
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(canvas);
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, { passive: true, capture: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [page, fullscreenPreview]);

  // Mobile: force docked (no floating/drag).
  useEffect(() => {
    if (!inspectorDesktop && inspectorMode === 'floating') {
      setInspectorMode('docked');
    }
  }, [inspectorDesktop, inspectorMode]);

  const clampFloatingPosition = useCallback((x: number, y: number, panelW = 320, panelH = 480) => {
    const pad = 8;
    const maxX = Math.max(pad, window.innerWidth - Math.min(panelW, window.innerWidth - pad) - pad);
    const maxY = Math.max(
      pad,
      window.innerHeight - Math.min(panelH, window.innerHeight - pad) - pad,
    );
    return {
      x: Math.min(Math.max(pad, x), maxX),
      y: Math.min(Math.max(pad, y), maxY),
    };
  }, []);

  const endInspectorDrag = useCallback((pointerId?: number) => {
    const drag = inspectorDragRef.current;
    if (!drag) {
      detachInspectorDragRef.current?.();
      detachInspectorDragRef.current = null;
      return;
    }
    if (pointerId != null && drag.pointerId !== pointerId) return;
    inspectorDragRef.current = null;
    detachInspectorDragRef.current?.();
    detachInspectorDragRef.current = null;
    const handle = inspectorDragHandleRef.current;
    if (handle && pointerId != null) {
      try {
        if (handle.hasPointerCapture?.(pointerId)) {
          handle.releasePointerCapture(pointerId);
        }
      } catch {
        /* already released */
      }
    }
    // Commit final left/top from ref (DOM may already be updated).
    setFloatingPosition({ ...floatingPosRef.current });
  }, []);

  // Cleanup drag listeners on unmount / mode change.
  useEffect(() => {
    return () => {
      detachInspectorDragRef.current?.();
      detachInspectorDragRef.current = null;
      inspectorDragRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (inspectorMode !== 'floating') {
      endInspectorDrag();
    }
  }, [inspectorMode, endInspectorDrag]);

  // Keep floating panel inside viewport on resize.
  useEffect(() => {
    if (inspectorMode !== 'floating' || !inspectorDesktop) return;
    const onResize = () => {
      const el = inspectorPanelRef.current;
      const w = el?.offsetWidth || 320;
      const h = el?.offsetHeight || 480;
      setFloatingPosition((prev) => {
        const next = clampFloatingPosition(prev.x, prev.y, w, h);
        floatingPosRef.current = next;
        return next;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [inspectorMode, inspectorDesktop, clampFloatingPosition]);

  const toggleInspectorMode = useCallback(() => {
    if (!inspectorDesktop) return;
    endInspectorDrag();
    setInspectorMode((prev) => {
      if (prev === 'docked') {
        const el = inspectorPanelRef.current;
        const rect = el?.getBoundingClientRect();
        const next = clampFloatingPosition(
          rect ? rect.left : Math.max(8, window.innerWidth - 360),
          rect ? Math.min(rect.top, Math.max(8, window.innerHeight - 280)) : 108,
          rect?.width || 320,
          // Clamp against viewport, not unbounded content height.
          Math.min(rect?.height || 480, Math.max(240, window.innerHeight - 24)),
        );
        floatingPosRef.current = next;
        setFloatingPosition(next);
        return 'floating';
      }
      return 'docked';
    });
  }, [inspectorDesktop, clampFloatingPosition, endInspectorDrag]);

  /**
   * Robust floating drag:
   * pointerdown → setPointerCapture → window pointermove/up/cancel/lostpointercapture.
   * Position from getBoundingClientRect + clientX/Y offset (no left/top+transform mix).
   */
  const onInspectorDragPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (inspectorMode !== 'floating' || !inspectorDesktop) return;
      if (e.button !== 0) return;
      const t = e.target as HTMLElement | null;
      if (
        t?.closest?.(
          'button, a, input, textarea, select, label, [data-lp-inspector-tabs], [data-lp-inspector-tab-btn], [role="tab"], [data-lp-inspector-expand], [data-lp-no-drag]',
        )
      ) {
        return;
      }
      const panel = inspectorPanelRef.current;
      const handle = e.currentTarget;
      if (!panel) return;

      e.preventDefault();
      e.stopPropagation();

      // Always re-sync from live rect so first move never jumps.
      const rect = panel.getBoundingClientRect();
      const start = clampFloatingPosition(rect.left, rect.top, rect.width, rect.height);
      floatingPosRef.current = start;
      setFloatingPosition(start);
      panel.style.left = `${start.x}px`;
      panel.style.top = `${start.y}px`;

      inspectorDragRef.current = {
        pointerId: e.pointerId,
        offsetX: e.clientX - start.x,
        offsetY: e.clientY - start.y,
      };
      inspectorDragHandleRef.current = handle;

      try {
        handle.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }

      const onMove = (ev: PointerEvent) => {
        const drag = inspectorDragRef.current;
        if (!drag || ev.pointerId !== drag.pointerId) return;
        // Mouse released outside without pointerup (rare) — stop immediately.
        if (ev.pointerType === 'mouse' && ev.buttons === 0) {
          endInspectorDrag(ev.pointerId);
          return;
        }
        const el = inspectorPanelRef.current;
        const next = clampFloatingPosition(
          ev.clientX - drag.offsetX,
          ev.clientY - drag.offsetY,
          el?.offsetWidth || 320,
          el?.offsetHeight || 480,
        );
        floatingPosRef.current = next;
        if (el) {
          el.style.left = `${next.x}px`;
          el.style.top = `${next.y}px`;
        }
      };

      const onUp = (ev: PointerEvent) => {
        if (inspectorDragRef.current?.pointerId !== ev.pointerId) return;
        endInspectorDrag(ev.pointerId);
      };

      const onLostCapture = (ev: Event) => {
        const pe = ev as PointerEvent;
        if (inspectorDragRef.current?.pointerId !== pe.pointerId) return;
        endInspectorDrag(pe.pointerId);
      };

      // Detach any previous listeners before attaching (no duplicates).
      detachInspectorDragRef.current?.();
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onUp, true);
      handle.addEventListener('lostpointercapture', onLostCapture);
      detachInspectorDragRef.current = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onUp, true);
        handle.removeEventListener('lostpointercapture', onLostCapture);
      };
    },
    [inspectorMode, inspectorDesktop, clampFloatingPosition, endInspectorDrag],
  );

  // Sync right inspector to selected block id (stable — survives viewport change).
  useEffect(() => {
    if (!selectedBlockId || !inspectorPanelRef.current) return;
    // Button / Icon inspectors own their fields — never steal focus.
    if (isButtonInspector || isIconInspector) return;
    if (document.activeElement?.closest?.('[data-lp-button-inspector="1"]')) return;
    if (document.activeElement?.closest?.('[data-lp-icon-inspector="1"]')) return;
    const safeId = selectedBlockId.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const root = inspectorPanelRef.current.querySelector(`[data-inspector-block-id="${safeId}"]`);
    if (!(root instanceof HTMLElement)) return;
    if (isItemImageField(primaryTarget?.field) || selectedElement === 'image') {
      const imgField = root.querySelector('[data-lp-image-field]') as HTMLElement | null;
      if (imgField) {
        imgField.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
    }
    const field =
      selectedElement === 'headline' ||
      selectedElement === 'subheadline' ||
      selectedElement === 'body' ||
      selectedElement === 'cta' ||
      selectedElement === 'image'
        ? selectedElement === 'cta'
          ? 'ctaLabel'
          : selectedElement
        : null;
    if (field) {
      const fieldEl = root.querySelector(`[data-inspector-field="${field}"]`);
      if (fieldEl instanceof HTMLElement) {
        fieldEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        const focusable = fieldEl.querySelector('input, textarea') as HTMLElement | null;
        focusable?.focus({ preventScroll: true });
        return;
      }
    }
    root.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selectedBlockId, selectedElement, primaryTarget?.field, isButtonInspector, isIconInspector]);

  const persist = useCallback(
    async (
      nextSpec?: LandingPageSpec,
      name?: string,
      opts?: { manual?: boolean; wait?: boolean; _flushDepth?: number },
    ): Promise<{ ok: boolean; error?: string; conflict?: boolean }> => {
      const manual = opts?.manual === true;
      const wait = opts?.wait === true || manual;
      const flushDepth = opts?._flushDepth ?? 0;
      if (wait && flushDepth > 12) {
        const msg = 'Không lưu kịp trước thao tác — thử Lưu lại';
        setSaveFailed(true);
        setSaveMsg(msg);
        const failOutcome = { ok: false, error: msg };
        lastPersistOutcomeRef.current = failOutcome;
        persistWaitersRef.current.splice(0).forEach((w) => w());
        return failOutcome;
      }
      // Unresolved version conflict — never auto-retry a write while paused, that is
      // exactly the "out-bid the server revision" behavior that used to silently
      // overwrite a newer save. User must call resolveSaveConflict() first.
      if (saveConflictRef.current) {
        dirtyRef.current = true;
        const msg = 'Có bản mới hơn ở nơi khác — bấm "Tải bản mới nhất" để tiếp tục';
        setSaveMsg(msg);
        const conflictOutcome = { ok: false, conflict: true, error: msg };
        lastPersistOutcomeRef.current = conflictOutcome;
        persistWaitersRef.current.splice(0).forEach((w) => w());
        return conflictOutcome;
      }
      // Serial mutex — concurrent callers wait for in-flight save, and only request a
      // follow-up flush when local edits advanced past the in-flight clientRevision.
      if (autosaveInflightRef.current) {
        if (!wait) {
          autosaveQueuedRef.current = true;
          dirtyRef.current = true;
          return { ok: true };
        }
        const startedRev = pendingAutosaveRef.current?.clientRevision ?? revisionRef.current;
        if (dirtyRef.current && revisionRef.current > startedRev) {
          autosaveQueuedRef.current = true;
        }
        if (manual) setSaveMsg('Đang chờ lưu…');
        await new Promise<void>((resolve) => {
          persistWaitersRef.current.push(resolve);
        });
        if (
          !dirtyRef.current &&
          !autosaveInflightRef.current &&
          !saveConflictRef.current &&
          !pendingAutosaveRef.current
        ) {
          return lastPersistOutcomeRef.current;
        }
        return persist(specRef.current, name ?? page?.name, {
          ...opts,
          wait: true,
          _flushDepth: flushDepth + 1,
        });
      }
      autosaveInflightRef.current = true;
      const hadQueue = autosaveQueuedRef.current;
      autosaveQueuedRef.current = false;

      // Only manual "Lưu" toggles button saving state — background autosave must not
      // lock the UI on "Đang lưu…" during typing (reflush storms looked like a hang).
      if (manual) setSaving(true);
      setSaveFailed(false);
      const ac = new AbortController();
      const timeoutId = window.setTimeout(() => ac.abort(), 20_000);
      const queueFollowUp = (delayMs: number) => {
        if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
        autosaveTimer.current = setTimeout(() => {
          if (dirtyRef.current) void persist(specRef.current, page?.name);
        }, delayMs);
      };
      let needsImmediateFlush = false;
      let requestFailed = false;
      let willSelfFlush = false;
      let outcome: { ok: boolean; error?: string; conflict?: boolean } = { ok: true };
      try {
        // Keep uncertain writes byte-identical across retries/callers. New edits
        // wait for this receipt before they can use the acknowledged base.
        if (!pendingAutosaveRef.current) {
          const payloadSpec = nextSpec ?? specRef.current;
          const clientRevision = revisionRef.current;
          const baseRevision = ackedRevisionRef.current;
          const requestId = createLandingPageAutosaveRequestId();
          const sanitized = sanitizeLandingPagePersistSpec({
            ...payloadSpec,
            meta: { ...(payloadSpec.meta || {}), clientRevision },
          });
          pendingAutosaveRef.current = {
            requestId,
            clientRevision,
            baseRevision,
            localSpecJson: JSON.stringify(payloadSpec),
            body: JSON.stringify({
              draftSpec: sanitized,
              name: name ?? page?.name,
              clientRevision,
              baseRevision,
              requestId,
            }),
          };
        }
        const request = pendingAutosaveRef.current;
        const { requestId, clientRevision: startedAtRevision, body: autosaveBody } = request;
        let res: {
          updatedAt: string;
          rejected?: boolean;
          reason?: string;
          clientRevision?: number;
          requestId?: string | null;
        } | null = null;
        let lastErr: unknown;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            res = await apiClient(`/landing-pages/${pageId}/autosave`, {
              method: 'POST',
              signal: ac.signal,
              body: autosaveBody,
            });
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err;
            const aborted =
              (err instanceof DOMException && err.name === 'AbortError') ||
              (err instanceof Error && err.name === 'AbortError');
            if (aborted) break;
          }
        }
        if (!res) throw lastErr instanceof Error ? lastErr : new Error('Lưu thất bại');

        const staleLocal = revisionRef.current > startedAtRevision;
        const rejected =
          res.rejected ||
          res.reason === 'STALE_REVISION' ||
          res.requestId !== requestId ||
          res.clientRevision !== startedAtRevision;
        pendingAutosaveRef.current = null;
        if (!rejected) {
          ackedRevisionRef.current = startedAtRevision;
        }
        if (rejected) {
          // Someone else (another tab/session) saved a newer revision than the one we
          // based this write on. Do NOT bump our local revision past theirs and retry —
          // that would force our (older) draft over their saved content and silently
          // destroy it. Pause autosave; the user must explicitly resolve the conflict
          // (resolveSaveConflict) which re-fetches the current server draft.
          saveConflictRef.current = true;
          setSaveConflict(true);
          dirtyRef.current = true;
          const conflictMsg =
            'Có người khác vừa lưu bản mới hơn — bấm "Tải bản mới nhất" để tiếp tục';
          setSaveMsg(conflictMsg);
          outcome = { ok: false, conflict: true, error: conflictMsg };
        } else if (staleLocal || hadQueue || autosaveQueuedRef.current) {
          dirtyRef.current = true;
          autosaveQueuedRef.current = false;
          setSaveMsg(`Đã lưu ${new Date(res.updatedAt).toLocaleTimeString()} — đồng bộ tiếp…`);
          // Debounced follow-up — never tight 0/50ms loop that keeps UI on "Đang lưu…".
          // Waiters (publish) flush immediately instead of 500ms debounce.
          if (wait || persistWaitersRef.current.length) needsImmediateFlush = true;
          else queueFollowUp(500);
        } else {
          dirtyRef.current = false;
          setSaveMsg(`Đã lưu ${new Date(res.updatedAt).toLocaleTimeString()}`);
        }
        if (rejected) {
          writeLocalLandingDraft({
            pageId,
            spec: specRef.current,
            baseRevision: ackedRevisionRef.current,
            clientRevision: revisionRef.current,
            savedAt: new Date().toISOString(),
          });
        } else if (dirtyRef.current) {
          writeLocalLandingDraft({
            pageId,
            spec: specRef.current,
            baseRevision: ackedRevisionRef.current,
            clientRevision: revisionRef.current,
            savedAt: new Date().toISOString(),
          });
        } else {
          // Another tab can have written a different local draft under this key.
          // This ACK only covers the exact local snapshot sent by this operation.
          const local = readLocalLandingDraft(pageId);
          if (
            local &&
            local.baseRevision === request.baseRevision &&
            local.clientRevision === startedAtRevision &&
            JSON.stringify(local.spec) === request.localSpecJson
          ) {
            clearLocalLandingDraft(pageId);
          }
        }
      } catch (e) {
        requestFailed = true;
        setSaveFailed(true);
        const aborted =
          (e instanceof DOMException && e.name === 'AbortError') ||
          (e instanceof Error && e.name === 'AbortError');
        const msg = aborted
          ? 'Lưu quá lâu — bấm Lưu để thử lại'
          : e instanceof Error
            ? e.message
            : 'Lưu thất bại';
        setSaveMsg(msg);
        outcome = { ok: false, error: msg };
        dirtyRef.current = true;
        writeLocalLandingDraft({
          pageId,
          spec: specRef.current,
          baseRevision: ackedRevisionRef.current,
          clientRevision: revisionRef.current,
          savedAt: new Date().toISOString(),
        });
      } finally {
        window.clearTimeout(timeoutId);
        autosaveInflightRef.current = false;
        if (manual) setSaving(false);
        if (autosaveQueuedRef.current) {
          autosaveQueuedRef.current = false;
          dirtyRef.current = true;
          if (!requestFailed && !saveConflictRef.current && wait) {
            needsImmediateFlush = true;
          } else if (!requestFailed && !saveConflictRef.current) {
            queueFollowUp(500);
          }
        }
        willSelfFlush =
          !requestFailed &&
          !saveConflictRef.current &&
          wait &&
          (needsImmediateFlush || dirtyRef.current);
        lastPersistOutcomeRef.current = outcome;
        if (!willSelfFlush) {
          const waiters = persistWaitersRef.current.splice(0);
          waiters.forEach((w) => w());
        }
      }
      // Publish/manual flush: keep saving until canvas is clean. Stop on failure/conflict so caller retries intentionally.
      if (willSelfFlush) {
        return await persist(specRef.current, name ?? page?.name, {
          ...opts,
          wait: true,
          manual,
          _flushDepth: flushDepth + 1,
        });
      }
      return outcome;
    },
    [pageId, page?.name],
  );

  useEffect(() => {
    if (!dirtyRef.current) return;
    // Paused on an unresolved save conflict — scheduling here would just repeat the
    // rejected write. Wait for resolveSaveConflict() (Tải bản mới nhất) instead.
    if (saveConflictRef.current) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      void persist(specRef.current, page?.name);
    }, 1200);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [spec, page?.name, persist]);

  useEffect(() => {
    if (!dirtyRef.current || pendingLocalDraft) return;
    const timer = window.setTimeout(() => {
      if (!dirtyRef.current) return;
      writeLocalLandingDraft({
        pageId,
        spec: specRef.current,
        baseRevision: ackedRevisionRef.current,
        clientRevision: revisionRef.current,
        savedAt: new Date().toISOString(),
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [spec, pageId, pendingLocalDraft]);

  useEffect(() => {
    const flush = (ev?: Event) => {
      if (!dirtyRef.current && !autosaveInflightRef.current && !saveConflictRef.current) return;
      if (dirtyRef.current && !pendingLocalDraft) {
        writeLocalLandingDraft({
          pageId,
          spec: specRef.current,
          baseRevision: ackedRevisionRef.current,
          clientRevision: revisionRef.current,
          savedAt: new Date().toISOString(),
        });
      }
      if (ev && ev.type === 'beforeunload') {
        ev.preventDefault();
        (ev as BeforeUnloadEvent).returnValue = '';
      }
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [pageId, pendingLocalDraft]);

  // Move session from the element toolbar (row/column layout): one drop = one history entry.
  useEffect(() => {
    const onRowMove = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; op: LandingPageSectionRowOp }>).detail;
      const current = specRef.current;
      const lockedHost = (b?: LandingPageBlock) => {
        if (!b?.sectionPlacement) return false;
        const host = current.blocks.find((h) => h.id === b.sectionPlacement!.sectionId);
        if (!host) return false;
        if (host.locked) return true;
        if (b.sectionPlacement.row) {
          const row = readSectionLpRows(host).find((r) => r.id === b.sectionPlacement!.row!.id);
          if (row) {
            const col = row.columns.find((c, idx) =>
              b.sectionPlacement!.row!.colId
                ? c.id === b.sectionPlacement!.row!.colId
                : idx === b.sectionPlacement!.row!.c,
            );
            if (isLpRowPathLocked(host, row.id, col?.id)) return true;
          }
        }
        return false;
      };
      const el = current.blocks.find((b) => b.id === d?.id);
      const ref = current.blocks.find((b) => b.id === d?.op?.refId);
      if (!el || !ref || el.locked || lockedHost(el) || lockedHost(ref)) {
        setSaveMsg('Phần tử hoặc cột đích đang bị khóa.');
        return;
      }
      try {
        const blocks = moveIntoSectionRow(current.blocks, d.id, d.op);
        if (blocks !== current.blocks)
          pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Chưa di chuyển được element.';
        setSaveMsg(msg);
        if (
          msg.includes('12 cột') &&
          ref.sectionPlacement?.sectionId &&
          ref.sectionPlacement?.row?.id
        ) {
          setLimitNewRowOffer({
            sectionId: ref.sectionPlacement.sectionId,
            rowId: ref.sectionPlacement.row.id,
            message: msg,
          });
        }
      }
    };
    window.addEventListener('lp-section-row-move', onRowMove);
    return () => window.removeEventListener('lp-section-row-move', onRowMove);
  }, [pushHistory]);

  useLayoutEffect(() => {
    if (!pendingCanvasCloneRef.current) return;
    let attempts = 0,
      raf = 0;
    const settle = () => {
      const pending = pendingCanvasCloneRef.current;
      if (!pending) return;
      if (pending.some((item) => !findCanvasTargetNode(item.target))) {
        if (++attempts < 15) raf = requestAnimationFrame(settle);
        return;
      }
      pendingCanvasCloneRef.current = null;
      const moves = pending.map((item) => {
        const node = findCanvasTargetNode(item.target)!,
          rect = node.getBoundingClientRect(),
          scale = readCanvasPointerScale(node);
        return {
          target: item.target,
          dx: (item.left - rect.left) / scale,
          dy: (item.top - rect.top) / scale,
        };
      });
      const next = applyCanvasMoves(specRef.current, moves, true);
      specRef.current = next;
      setSpec(next);
      revisionRef.current += 1;
      dirtyRef.current = true;
    };
    raf = requestAnimationFrame(settle);
    return () => cancelAnimationFrame(raf);
  }, [spec]);

  // Canvas reserve after spec mutations (delete/duplicate/undo/redo/reload) is owned
  // solely by computeCanvasFreeReserveHeight via LandingPageRenderer's own render +
  // effect (see BUG-15) — spec/blocks changes already flow down as its props, so no
  // separate imperative re-sync is needed here.

  /** Cancel live drag/resize and blur active canvas/toolbar/inspector editors so drafts flush before undo/redo. */
  function flushActiveEditorsForHistory() {
    cancelAllFreeDrags();
    if (typeof document === 'undefined') return;
    const ae = document.activeElement as HTMLElement | null;
    if (!ae?.closest) return;
    if (
      ae.closest(
        '[data-lp-inline-editing="1"], [data-lp-html-document][data-lp-inline-editing="1"], [data-lp-text-toolbar], [data-lp-text-color-panel], [data-lp-inspector], [data-lp-section-settings]',
      )
    ) {
      ae.blur();
    }
  }

  const undo = useCallback(() => {
    pendingCanvasCloneRef.current = null;
    // Flush live inline/toolbar/inspector edits BEFORE reading history/specRef so blur
    // commits against the pre-undo state and never runs after setSpec to re-apply stale text.
    flushActiveEditorsForHistory();
    // Skip identical snapshots left by duplicate commits so one Undo always
    // restores a visibly different draft when history has a real prior state.
    let prev: LandingPageSpec | undefined;
    const currentSnap = (() => {
      try {
        return JSON.stringify(specRef.current);
      } catch {
        return null;
      }
    })();
    while (historyRef.current.length) {
      prev = historyRef.current.pop();
      if (!prev) break;
      if (!currentSnap) break;
      try {
        if (JSON.stringify(prev) !== currentSnap) break;
      } catch {
        break;
      }
      prev = undefined;
    }
    if (!prev) {
      setHistoryNav({ undo: historyRef.current.length > 0, redo: futureRef.current.length > 0 });
      return;
    }
    markHistoryRestored();
    futureRef.current.push(cloneSpec(specRef.current));
    inlineHistStarted.current = false;
    gestureHistStarted.current = false;
    revisionRef.current += 1;
    specRef.current = prev;
    setSpec(prev);
    setHtmlNode(null);
    dirtyRef.current = true;
    setSessionEdited(true);
    setSessionPublished(false);
    setHistoryNav({ undo: historyRef.current.length > 0, redo: true });
  }, []);

  const redo = useCallback(() => {
    flushActiveEditorsForHistory();
    const next = futureRef.current.pop();
    if (!next) return;
    markHistoryRestored();
    historyRef.current.push(cloneSpec(specRef.current));
    inlineHistStarted.current = false;
    gestureHistStarted.current = false;
    revisionRef.current += 1;
    specRef.current = next;
    setSpec(next);
    setHtmlNode(null);
    dirtyRef.current = true;
    setSessionEdited(true);
    setSessionPublished(false);
    setHistoryNav({ undo: true, redo: futureRef.current.length > 0 });
  }, []);

  // Keep latest undo/redo in refs so the capture-phase listener never goes stale.
  const undoRef = useRef(undo);
  const redoRef = useRef(redo);
  undoRef.current = undo;
  redoRef.current = redo;

  // Builder shortcuts (Undo/Redo/Deselect/Delete).
  // Capture phase + Ctrl/Cmd+Z/Y always drive builder history — even when focus is
  // in inspector inputs. Native field undo desyncs from draftSpec and looks broken.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      const key = (e.key || '').toLowerCase();
      const code = e.code || '';
      const isZ = key === 'z' || code === 'KeyZ';
      const isY = key === 'y' || code === 'KeyY';
      if (meta && (isZ || isY)) {
        e.preventDefault();
        e.stopPropagation();
        // Ctrl+Z → undo; Ctrl+Shift+Z / Ctrl+Y → redo
        if (isY || (isZ && e.shiftKey)) redoRef.current();
        else undoRef.current();
        return;
      }
      if (e.key === 'Escape' && document.querySelector('[data-lp-inspector-drawer]')) {
        setInspectorPanelOpen(false);
        return;
      }
      // Let modal/menu dismissal run before the canvas handles deselection.
      if (
        e.key === 'Escape' &&
        document.querySelector(
          '[data-lp-element-library-modal], [data-lp-form-library-modal], [data-lp-media-modal], [data-lp-section-library-modal], [data-lp-button-library-modal], [data-lp-publish-dialog], [role="dialog"][data-state="open"], [role="menu"][data-state="open"]',
        )
      )
        return;
      if (isEditableKeyboardTarget(e.target)) return;
      if ((e.target as HTMLElement | null)?.closest?.('[data-lp-inline-editing="1"]')) return;
      if (document.querySelector('[data-lp-html-document][data-lp-inline-editing="1"]')) return;
      if (e.key === 'Escape') {
        if (document.documentElement.hasAttribute('data-lp-group-dragging')) return;
        e.preventDefault();
        if (fullscreenPreview) {
          setFullscreenPreview(false);
          return;
        }
        deselectCanvas();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        // Nested element (icon/text/box) → hide that element only.
        // Section selection → delete the section block.
        // Prefer live selection ref — never escalate nested → parent block delete.
        const keys = canvasSelectionRef.current.ids.length
          ? canvasSelectionRef.current.ids
          : selectedIdRef.current
            ? [`${selectedIdRef.current}::section`]
            : [];
        if (!keys.length) return;
        if (keys.length > 1) {
          e.preventDefault();
          canvasActionRef.current.deleteCanvasSelection();
          return;
        }
        const sectionIds: string[] = [];
        const nested: LpSelectionTarget[] = [];
        for (const selKey of keys) {
          const parsed = parseLpSelectionKey(selKey);
          if (!parsed) continue;
          const norm = normalizeLpSelectionTarget(parsed);
          // field:kicker still reports element 'section'. That is the word, not the block.
          if (norm.field || !isSectionLevelElement(norm.element)) nested.push(norm);
          else sectionIds.push(norm.blockId);
        }
        e.preventDefault();
        if (nested.length) {
          for (const t of nested) canvasActionRef.current.deleteToolbarTarget(t);
          return;
        }
        if (sectionIds.length) canvasActionRef.current.removeBlocks(sectionIds);
        return;
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [fullscreenPreview]);

  function isSectionLocked(blockId: string): boolean {
    return isLandingPageBlockPathLocked(specRef.current, blockId);
  }

  /** Section lock — structural + content edits no-op with toast (unlock via toggleBlockLock). */
  function guardSectionUnlocked(
    blockId: string,
    msg = 'Section đang khóa — mở khóa trước khi chỉnh sửa',
  ): boolean {
    if (!isSectionLocked(blockId)) return true;
    setSaveMsg(msg);
    return false;
  }

  function updateBlock(
    id: string,
    patch: Partial<LandingPageBlock>,
    opts?: { coalesce?: boolean },
  ) {
    const keys = Object.keys(patch);
    // Allow unlock/lock itself; every other patch is blocked while locked.
    const onlyLockToggle = keys.length === 1 && keys[0] === 'locked';
    if (!onlyLockToggle && !guardSectionUnlocked(id)) return;
    // Live typing: apply raw patch — do NOT sanitize (trim would eat Space / partial URLs).
    const current = specRef.current;
    const next = {
      ...current,
      blocks: current.blocks.map((b) =>
        b.id === id ? ({ ...b, ...patch } as LandingPageBlock) : b,
      ),
    };
    const marked = markLandingPageUserEdits(
      next,
      keys.map((f) => `${id}.${f}`),
    );
    // Slider/color drag: one history snapshot for the whole gesture (pointerup ends it).
    if (opts?.coalesce) {
      if (!gestureHistStarted.current) {
        historyRef.current.push(cloneSpec(current));
        if (historyRef.current.length > 50) historyRef.current.shift();
        futureRef.current = [];
        gestureHistStarted.current = true;
        setHistoryNav({ undo: true, redo: false });
      }
      revisionRef.current += 1;
      specRef.current = marked;
      setSpec(marked);
      dirtyRef.current = true;
      setSessionEdited(true);
      setSessionPublished(false);
      return;
    }
    pushHistory(marked);
  }

  function updateMotion(target: LpSelectionTarget, value?: LandingPageMotion) {
    const block = specRef.current.blocks.find((block) => block.id === target.blockId);
    if (!block || targetIsLocked(specRef.current, target)) return;
    const key = lpMotionLocalKey(target);
    if (JSON.stringify(readLandingPageMotion(block.style, key)) === JSON.stringify(value)) return;
    updateBlock(block.id, {
      style: patchLandingPageMotion(block.style, key, value),
    } as Partial<LandingPageBlock>);
  }

  function motionPanel() {
    if (!selected || specRef.current.meta?.htmlSource || specRef.current.meta?.htmlSections?.length)
      return null;
    const target =
      primaryTarget?.blockId === selected.id
        ? primaryTarget
        : { blockId: selected.id, element: selectedElement || 'section' };
    return (
      <LandingPageMotionPanel
        key={`${target.blockId}::${lpMotionLocalKey(target)}`}
        block={selected}
        target={target}
        disabled={targetIsLocked(specRef.current, target)}
        onChange={updateMotion}
      />
    );
  }

  /** End a coalesce gesture so the next edit starts a fresh undo step. */
  function endUpdateBlockGesture() {
    gestureHistStarted.current = false;
  }

  /** Inspector free-layout edits must target the active viewport (tablet/mobile overrides). */
  function patchBlockFreeLayoutForViewport(blockId: string, nextLayout: LandingPageFreeLayout) {
    if (!guardSectionUnlocked(blockId)) return;
    const current = specRef.current;
    const block = current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const clamped = ensureSectionFreeLayoutHeight(clampAbsoluteFreeLayout(nextLayout));
    const style = { ...((block.style || {}) as LandingPageCanvasStyle) };
    const stripStyleMirror =
      style.lpRotate != null ||
      style.lpTranslateX != null ||
      style.lpTranslateY != null ||
      typeof style.transform === 'string';
    let patch: Partial<LandingPageBlock> =
      viewport === 'desktop'
        ? { positionMode: 'free', freeLayout: clamped }
        : {
            positionMode: 'free',
            freeLayout: block.freeLayout || clamped,
            responsiveFreeLayout: {
              ...(block.responsiveFreeLayout || {}),
              [viewport]: clamped,
            },
          };
    if (stripStyleMirror) {
      patch = {
        ...patch,
        style: {
          ...style,
          lpRotate: undefined,
          lpTranslateX: undefined,
          lpTranslateY: undefined,
          transform: undefined,
        },
      };
    }
    updateBlock(blockId, patch);
  }

  const resolvedSelectedFreeLayout = useMemo(() => {
    if (!selected || selected.positionMode !== 'free') return null;
    return resolveFreeLayoutForViewport(
      selected.positionMode,
      selected.freeLayout,
      selected.responsiveFreeLayout,
      viewport,
    );
  }, [selected, viewport]);

  function applyAiToBlockField(id: string, field: string, value: string) {
    if (!guardSectionUnlocked(id)) return;
    const current = specRef.current;
    const next = applyNestedBlockField(current, id, field, value);
    pushHistory(markLandingPageFieldSources(next, [`${id}.${field}`], 'ai'));
  }

  function applyAiToSeo(field: 'title' | 'metaDescription', value: string) {
    const current = specRef.current;
    const next = {
      ...current,
      seo: { ...current.seo, [field]: value },
    };
    pushHistory(markLandingPageFieldSources(next, [`seo.${field}`], 'ai'));
  }

  function addBlocks(
    types: LandingPageBlockType[],
    opts?: { pos?: LpSidebarInsertPos; select?: 'first' | 'last' },
  ) {
    if (!types.length) return;
    // Use live canvas — never stale React closure (edit → immediate preset insert).
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, types.length);
    if (!limit.ok) {
      setSaveMsg(limit.error || 'Đã đạt giới hạn 80 block.');
      setElementLibraryError(limit.error || 'Đã đạt giới hạn 80 block.');
      return;
    }
    const blocks = [...current.blocks];
    let insertAt = resolveInsertIndex(blocks, opts?.pos);
    const created: LandingPageBlock[] = [];
    for (const type of types) {
      const block = defaultBlock(type);
      created.push(block);
      blocks.splice(insertAt, 0, block);
      insertAt += 1;
    }
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
    const select = opts?.select ?? 'last';
    const focus = select === 'first' ? created[0] : created[created.length - 1];
    if (focus) {
      if (!focus.sectionPlacement) {
        markNewlyCreatedSection(focus.id);
        scheduleScrollToSection(focus.id, opts?.pos?.mode === 'end' ? 'end' : 'center');
      }
      selectCanvas({ blockId: focus.id, element: 'section' });
    }
  }

  function addBlock(type: LandingPageBlockType) {
    const pos =
      pickerInsertPosRef.current ?? insertPosFromTarget(insertTarget, specRef.current.blocks);
    pickerInsertPosRef.current = null;
    if (pos) {
      if (consumeDropChoice(pos, () => insertBlockTypeAt(type, pos))) {
        setInsertTarget(null);
      }
      return;
    }
    addBlocks([type]);
  }

  function resolveInsertIndex(blocks: LandingPageBlock[], pos?: LpSidebarInsertPos): number {
    if (pos?.mode === 'section-element') {
      const matching = blocks
        .map((b, i) => ({ b, i }))
        .filter(
          ({ b }) =>
            b.sectionPlacement?.sectionId === pos.blockId &&
            b.sectionPlacement.edge === pos.edge &&
            JSON.stringify(b.sectionPlacement.anchor) === JSON.stringify(pos.anchor),
        );
      if (matching.length)
        return pos.edge === 'after' ? matching[0]!.i : matching[matching.length - 1]!.i + 1;
      const host = blocks.findIndex((b) => b.id === pos.blockId);
      return host >= 0 ? host + 1 : blocks.length;
    }
    if (pos?.mode === 'end') return blocks.length;
    if (pos?.mode === 'start') return 0;
    if (pos?.mode === 'before') {
      const target = blocks.find((b) => b.id === pos.blockId);
      const hostId = target?.sectionPlacement?.sectionId || pos.blockId;
      const idx = blocks.findIndex((b) => b.id === hostId);
      return idx >= 0 ? idx : blocks.length;
    }
    if (pos?.mode === 'after' || pos?.mode === 'inside') {
      // inside: keep near host section in the list; freeLayout owns visual place.
      const target = blocks.find((b) => b.id === pos.blockId);
      const hostId = target?.sectionPlacement?.sectionId || pos.blockId;
      const idx = blocks.findIndex((b) => b.id === hostId);
      if (idx < 0) return blocks.length;
      if (pos.mode === 'after') {
        let insertAt = idx + 1;
        while (
          insertAt < blocks.length &&
          blocks[insertAt]?.sectionPlacement?.sectionId === hostId
        ) {
          insertAt += 1;
        }
        return insertAt;
      }
      return idx + 1;
    }
    if (selectedId) {
      const sel = blocks.find((b) => b.id === selectedId);
      const hostId = sel?.sectionPlacement?.sectionId || selectedId;
      const idx = blocks.findIndex((b) => b.id === hostId);
      if (idx >= 0) {
        let insertAt = idx + 1;
        while (
          insertAt < blocks.length &&
          blocks[insertAt]?.sectionPlacement?.sectionId === hostId
        ) {
          insertAt += 1;
        }
        return insertAt;
      }
    }
    return blocks.length;
  }

  /** True when drop should place a free layer at the pointer (not a flow section row). */
  function shouldInsertAsFreeLayer(pos?: LpSidebarInsertPos): boolean {
    if (!pos) return false;
    // Mid-section drop → float at cursor. Edge before/after → new row (intentional).
    if (pos.mode === 'inside') return true;
    // Empty canvas / root drop with pointer coords.
    if (
      pos.mode === 'end' &&
      typeof pos.clientX === 'number' &&
      typeof pos.clientY === 'number' &&
      Number.isFinite(pos.clientX) &&
      Number.isFinite(pos.clientY)
    ) {
      return true;
    }
    return false;
  }

  function resolveFreeLayerLayout(
    blocks: LandingPageBlock[],
    pos?: LpSidebarInsertPos,
    size?: { width?: number; height?: number },
  ): LandingPageFreeLayout {
    return resolveTextLayerFreeLayout(blocks, pos, viewport, size);
  }

  /** Insert a title text layer — free section at drop pointer (canvas-local). */
  function insertTitlePreset(preset: LandingPageTitlePreset, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    ensureLandingPageTitleFonts();
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const freeLayout = resolveTextLayerFreeLayout(blocks, pos, viewport);
    const block = {
      ...defaultBlock('Benefits'),
      type: 'Benefits' as const,
      headline: preset.label,
      subheadline: '',
      items: [] as Array<{ id: string; title: string; description: string }>,
      spacing: 'none' as const,
      positionMode: 'free' as const,
      freeLayout,
    };
    blocks.splice(insertAt, 0, block);
    const styleKey = `${block.id}::headline`;
    const prevMap =
      (current.meta && typeof current.meta === 'object'
        ? (current.meta as { inlineTextStyles?: Record<string, LandingPageInlineTextStyle> })
            .inlineTextStyles
        : null) || {};
    // Strip any stale element free-layout for this key — section freeLayout owns position.
    const prevEfl =
      (current.meta && typeof current.meta === 'object'
        ? (current.meta as { elementFreeLayouts?: Record<string, LandingPageFreeLayout> })
            .elementFreeLayouts
        : null) || {};
    const nextEfl = { ...prevEfl };
    delete nextEfl[styleKey];
    pushHistory(
      markLandingPageUserEdits(
        sanitizeLandingPageDraftSpec({
          ...current,
          blocks,
          meta: {
            ...(current.meta || {}),
            inlineTextStyles: {
              ...prevMap,
              [styleKey]: { ...preset.style },
            },
            elementFreeLayouts: nextEfl,
          },
        }),
        [`${block.id}.headline`, `${styleKey}.style`, `${block.id}.freeLayout`],
      ),
    );
    selectCanvas({ blockId: block.id, element: 'headline', field: 'headline' });
    setSaveMsg(`Đã chèn tiêu đề «${preset.label}»`);
  }

  /** Insert paragraph text layer — flow box inside targeted Column/Section, or free box on canvas. */
  function insertParagraphPreset(preset: LandingPageParagraphPreset, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    ensureLandingPageTitleFonts();
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const isFlowTarget = Boolean(
      pos && (pos.mode === 'section-element' || pos.mode === 'before' || pos.mode === 'after'),
    );
    const paraWidth = viewport === 'mobile' ? 320 : viewport === 'tablet' ? 460 : 520;
    const freeLayout = !isFlowTarget
      ? resolveTextLayerFreeLayout(blocks, pos, viewport, {
          width: paraWidth,
          height: 196,
        })
      : undefined;
    const block = {
      ...defaultBlock('Benefits'),
      type: 'Benefits' as const,
      headline: '',
      subheadline: preset.text || LP_DEFAULT_SAMPLE_TEXT,
      items: [] as Array<{ id: string; title: string; description: string }>,
      spacing: 'none' as const,
      style: { lpNewTextBox: '1' as const },
      ...(!isFlowTarget && freeLayout ? { positionMode: 'free' as const, freeLayout } : {}),
    };
    blocks.splice(insertAt, 0, block);
    const styleKey = `${block.id}::subheadline`;
    const prevMap =
      (current.meta && typeof current.meta === 'object'
        ? (current.meta as { inlineTextStyles?: Record<string, LandingPageInlineTextStyle> })
            .inlineTextStyles
        : null) || {};
    const prevEfl =
      (current.meta && typeof current.meta === 'object'
        ? (current.meta as { elementFreeLayouts?: Record<string, LandingPageFreeLayout> })
            .elementFreeLayouts
        : null) || {};
    const nextEfl = { ...prevEfl };
    delete nextEfl[styleKey];
    pushHistory(
      markLandingPageUserEdits(
        sanitizeLandingPageDraftSpec({
          ...current,
          blocks,
          meta: {
            ...(current.meta || {}),
            inlineTextStyles: {
              ...prevMap,
              [styleKey]: { ...preset.style },
            },
            elementFreeLayouts: nextEfl,
          },
        }),
        [`${block.id}.subheadline`, `${styleKey}.style`, `${block.id}.freeLayout`],
      ),
    );
    selectCanvas({ blockId: block.id, element: 'subheadline', field: 'subheadline' });
    setSaveMsg('Đã chèn khung văn bản mẫu');
  }

  /** Insert plain bullet/checklist Benefits (items + icon markers). */
  function insertListPreset(preset: LandingPageListPreset, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    ensureLandingPageTitleFonts();
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const asFree = shouldInsertAsFreeLayer(pos);
    const freeLayout = asFree
      ? resolveFreeLayerLayout(blocks, pos, { width: 360, height: 160 })
      : undefined;
    const block = {
      ...defaultBlock('Benefits'),
      type: 'Benefits' as const,
      headline: '',
      subheadline: '',
      spacing: (asFree ? 'none' : 'sm') as 'none' | 'sm',
      items: preset.lines.map((title) => ({
        id: uid('item'),
        title,
        description: '',
        icon: preset.bullet,
      })),
      ...(asFree && freeLayout ? { positionMode: 'free' as const, freeLayout } : null),
    };
    blocks.splice(insertAt, 0, block);
    const stylePatches: Record<string, LandingPageInlineTextStyle> = {};
    for (const item of block.items) {
      stylePatches[`${block.id}::itemTitle:${item.id}`] = { ...preset.style };
    }
    const prevMap =
      (current.meta && typeof current.meta === 'object'
        ? (current.meta as { inlineTextStyles?: Record<string, LandingPageInlineTextStyle> })
            .inlineTextStyles
        : null) || {};
    pushHistory(
      markLandingPageUserEdits(
        sanitizeLandingPageDraftSpec({
          ...current,
          blocks,
          meta: {
            ...(current.meta || {}),
            inlineTextStyles: {
              ...prevMap,
              ...stylePatches,
            },
          },
        }),
        [`${block.id}.items`, ...Object.keys(stylePatches).map((k) => `${k}.style`)],
      ),
    );
    selectCanvas({
      blockId: block.id,
      element: block.items[0] ? (`item:${block.items[0].id}` as const) : 'section',
    });
    setSaveMsg('Đã chèn danh sách');
  }

  /** Insert styled single button as CTA (button-only render). */
  function insertButtonPreset(preset: LandingPageButtonPreset, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const asFree = shouldInsertAsFreeLayer(pos);
    const freeLayout = asFree
      ? resolveFreeLayerLayout(blocks, pos, { width: 220, height: 52 })
      : undefined;
    const baseCta = defaultBlock('CTA') as LandingPageTextBlock;
    const presetStyle: LandingPageCanvasStyle = {
      ...(preset.style as LandingPageCanvasStyle),
      ...(preset.style.lineHeight != null ? { lineHeight: String(preset.style.lineHeight) } : {}),
    };
    const block: LandingPageTextBlock = {
      ...baseCta,
      type: 'CTA',
      headline: '',
      subheadline: '',
      body: '',
      ctaLabel: preset.label,
      ctaUrl: '#lead-form',
      spacing: 'none',
      style: presetStyle,
      ...(asFree && freeLayout ? { positionMode: 'free' as const, freeLayout } : null),
    };
    blocks.splice(insertAt, 0, block);
    // Typography extras (fontFamily / italic / underline / transform) live in
    // inlineTextStyles so Inspector + mergeTextStyle apply them without renderer changes.
    const styleKey = `${block.id}::ctaLabel`;
    const prevMap =
      (current.meta && typeof current.meta === 'object'
        ? (current.meta as { inlineTextStyles?: Record<string, LandingPageInlineTextStyle> })
            .inlineTextStyles
        : null) || {};
    const textExtras: LandingPageInlineTextStyle = {};
    const s = preset.style;
    if (s.fontFamily) textExtras.fontFamily = s.fontFamily;
    if (s.fontStyle) textExtras.fontStyle = s.fontStyle;
    if (s.textTransform) textExtras.textTransform = s.textTransform;
    if (s.textDecoration) textExtras.textDecoration = s.textDecoration;
    const hasTextExtras = Object.keys(textExtras).length > 0;
    pushHistory(
      markLandingPageUserEdits(
        sanitizeLandingPageDraftSpec({
          ...current,
          blocks,
          ...(hasTextExtras
            ? {
                meta: {
                  ...(current.meta || {}),
                  inlineTextStyles: {
                    ...prevMap,
                    [styleKey]: textExtras,
                  },
                },
              }
            : null),
        }),
        [`${block.id}.ctaLabel`],
      ),
    );
    selectCanvas({ blockId: block.id, element: 'cta' });
    setSaveMsg(`Đã chèn nút «${preset.label}»`);
  }

  /** Insert shape-only CTA («Đồ họa») — empty text + style.lpBox. */
  function insertBoxPreset(preset: LandingPageBoxPreset, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const asFree = shouldInsertAsFreeLayer(pos);
    const freeLayout = asFree
      ? resolveFreeLayerLayout(blocks, pos, { width: 160, height: 160 })
      : undefined;
    const style = {
      ...preset.style,
      ...(preset.id.startsWith('frame-') || preset.style.lpFrame ? { lpFrame: true } : {}),
    };
    const block = {
      ...defaultBlock('CTA'),
      type: 'CTA' as const,
      headline: '',
      subheadline: '',
      body: '',
      ctaLabel: '',
      ctaUrl: '',
      imageUrl: null as string | null,
      spacing: 'none' as const,
      style,
      ...(asFree && freeLayout ? { positionMode: 'free' as const, freeLayout } : null),
    };
    blocks.splice(insertAt, 0, block);
    pushHistory(
      markLandingPageUserEdits(sanitizeLandingPageDraftSpec({ ...current, blocks }), [
        `${block.id}.style`,
      ]),
    );
    selectCanvas({ blockId: block.id, element: 'section' });
    setSaveMsg(`Đã chèn đồ họa «${preset.label}»`);
  }

  /** Insert themed LeadForm card from «Biểu mẫu» presets. */
  function insertFormPreset(preset: LandingPageFormPreset, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const asFree = shouldInsertAsFreeLayer(pos);
    const freeLayout = asFree
      ? resolveFreeLayerLayout(blocks, pos, { width: 420, height: 480 })
      : undefined;
    const block = {
      ...defaultBlock('LeadForm'),
      type: 'LeadForm' as const,
      headline: preset.headline,
      subheadline: preset.subheadline || '',
      submitLabel: preset.submitLabel,
      footerText: preset.footerText || '',
      successMessage: 'Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.',
      formTheme: { ...preset.formTheme },
      ...(asFree && freeLayout
        ? { positionMode: 'free' as const, freeLayout, spacing: 'none' as const }
        : null),
      fields: preset.fields.map((row) => ({
        ...row,
        id: uid('fld'),
      })),
    };
    blocks.splice(insertAt, 0, block);
    pushHistory(
      markLandingPageUserEdits(sanitizeLandingPageDraftSpec({ ...current, blocks }), [
        `${block.id}.headline`,
        `${block.id}.fields`,
        `${block.id}.submitLabel`,
      ]),
    );
    selectCanvas({ blockId: block.id, element: 'section' });
    setSaveMsg(`Đã chèn biểu mẫu «${preset.label}»`);
  }

  /** Insert button group as Benefits nav:* items. */
  function insertButtonGroupPreset(preset: LandingPageButtonGroupPreset, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const asFree = shouldInsertAsFreeLayer(pos);
    const freeLayout = asFree
      ? resolveFreeLayerLayout(blocks, pos, { width: 320, height: 56 })
      : undefined;
    const icon = navIconForVariant(preset.variant);
    const block = {
      ...defaultBlock('Benefits'),
      type: 'Benefits' as const,
      headline: '',
      subheadline: '',
      spacing: (asFree ? 'none' : 'sm') as 'none' | 'sm',
      items: preset.labels.map((title) => ({
        id: uid('item'),
        title,
        description: '',
        icon,
      })),
      ...(asFree && freeLayout ? { positionMode: 'free' as const, freeLayout } : null),
    };
    blocks.splice(insertAt, 0, block);
    pushHistory(
      markLandingPageUserEdits(sanitizeLandingPageDraftSpec({ ...current, blocks }), [
        `${block.id}.items`,
      ]),
    );
    selectCanvas({
      blockId: block.id,
      element: block.items[0] ? (`item:${block.items[0].id}` as const) : 'section',
    });
    setSaveMsg('Đã chèn nhóm nút');
  }

  function insertCountdownPreset(
    presetId: LandingPageCountdownLaunchStyle,
    pos?: LpSidebarInsertPos,
  ) {
    const preset = countdownPresetById(presetId);
    if (!preset) return;
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const base = defaultBlock('Countdown') as LandingPageCountdownBlock;
    const patch = countdownLaunchInsertPatch(preset, (base.style || {}) as Record<string, unknown>);
    // Full-width row, same proportions as the popup artwork.
    // A free 920×420 box squashes the banner and stretches the type.
    const block: LandingPageCountdownBlock = {
      ...base,
      ...(patch as Partial<LandingPageCountdownBlock>),
      positionMode: 'flow',
      spacing: 'lg',
      freeLayout: undefined,
    };
    blocks.splice(insertAt, 0, block);
    pushHistory(
      markLandingPageUserEdits(sanitizeLandingPageDraftSpec({ ...current, blocks }), [
        `${block.id}.headline`,
        `${block.id}.styleVariant`,
      ]),
    );
    selectCanvas({ blockId: block.id, element: 'section' });
    setSaveMsg(`Đã chèn bộ hẹn giờ «${preset.label}»`);
  }

  function insertCountdownFromLibrary(presetId: LandingPageCountdownLaunchStyle) {
    const pos = pickerInsertPosRef.current;
    if (pos) {
      if (consumeDropChoice(pos, () => insertCountdownPreset(presetId, pos))) closeElementLibrary();
      return;
    }
    insertCountdownPreset(presetId);
    closeElementLibrary();
  }

  function openCountdownLibrary(pos?: LpSidebarInsertPos | null) {
    pickerInsertPosRef.current = pos ?? null;
    setElementLibraryError('');
    setElementLibraryPicker({ kind: 'block', type: 'Countdown' });
  }

  function insertBlockTypeAt(type: LandingPageBlockType, pos?: LpSidebarInsertPos) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    const block = defaultBlock(type);
    blocks.splice(insertAt, 0, block);
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
    selectCanvas({ blockId: block.id, element: 'section' });
    setSaveMsg(`Đã thêm ${type}`);
  }

  function insertMediaGalleryAt(item: { url: string; name: string }, pos?: LpSidebarInsertPos) {
    const url = item.url;
    const alt = item.name.replace(/\.[^.]+$/, '').slice(0, 80);
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const isColumnImageInsert = pos?.mode === 'section-element';
    const gallery = defaultBlock('Gallery') as LandingPageBlock & {
      headline?: string;
      subheadline?: string;
      items: Array<Record<string, unknown>>;
      positionMode?: 'free' | 'flow';
      freeLayout?: LandingPageFreeLayout;
      spacing?: string;
    };
    let insertedItemId: string | null = null;
    if (isColumnImageInsert) {
      gallery.headline = '';
      gallery.subheadline = '';
    }
    if (Array.isArray(gallery.items) && gallery.items[0]) {
      insertedItemId = String(gallery.items[0].id || '');
      gallery.items = [
        {
          ...gallery.items[0],
          imageUrl: url,
          imageStyle: isColumnImageInsert ? { alt, fit: 'contain' } : { alt },
          title: isColumnImageInsert ? '' : alt || 'Hình ảnh',
          description: isColumnImageInsert ? '' : gallery.items[0].description,
        },
      ];
    }
    const asFree = shouldInsertAsFreeLayer(pos);
    if (asFree) {
      const freeLayout = resolveFreeLayerLayout(current.blocks, pos, {
        width: 420,
        height: 280,
      });
      gallery.positionMode = 'free';
      gallery.freeLayout = freeLayout;
      gallery.spacing = 'none';
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, pos);
    blocks.splice(insertAt, 0, gallery);
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
    if (isColumnImageInsert && insertedItemId) {
      selectCanvas({
        blockId: gallery.id,
        element: `item:${insertedItemId}`,
        field: `itemImage:${insertedItemId}`,
      });
    } else {
      selectCanvas({ blockId: gallery.id, element: 'section' });
    }
    setMediaOpen(false);
    setSaveMsg(
      isColumnImageInsert ? 'Đã chèn ảnh tự cân đối theo cột' : 'Đã thêm Gallery với ảnh đã chọn',
    );
  }

  function openFormLibrary(pos?: LpSidebarInsertPos | null) {
    formLibraryPosRef.current = pos ?? null;
    setFormLibraryOpen(true);
  }

  function insertLibraryFormTemplate(template: LpFormLibraryTemplate) {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, formLibraryPosRef.current ?? undefined);
    const block = {
      ...defaultBlock('LeadForm'),
      type: 'LeadForm' as const,
      headline: template.headline || '',
      subheadline: template.subheadline || '',
      submitLabel: template.submitLabel,
      footerText: template.footerText || '',
      successMessage: 'Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.',
      formTheme: { ...template.formTheme },
      style: {
        ...(defaultBlock('LeadForm').style || {}),
        ...(template.sectionStyle || {}),
      },
      fields: template.fields.map((row) => ({
        ...row,
        id: uid('fld'),
      })),
    };
    blocks.splice(insertAt, 0, block);
    pushHistory(
      markLandingPageUserEdits(sanitizeLandingPageDraftSpec({ ...current, blocks }), [
        `${block.id}.headline`,
        `${block.id}.fields`,
        `${block.id}.submitLabel`,
      ]),
    );
    selectCanvas({ blockId: block.id, element: 'section' });
    formLibraryPosRef.current = null;
    setSaveMsg(`Đã chèn biểu mẫu «${template.label}»`);
  }

  function resolveActiveSectionInsertPos(): LpSidebarInsertPos {
    const blocks = specRef.current.blocks;
    if (
      insertTarget?.sectionId &&
      blocks.some((b) => b.id === insertTarget.sectionId && !b.sectionPlacement)
    ) {
      return { mode: 'after', blockId: insertTarget.sectionId };
    }
    if (
      rowSelection?.sectionId &&
      blocks.some((b) => b.id === rowSelection.sectionId && !b.sectionPlacement)
    ) {
      return { mode: 'after', blockId: rowSelection.sectionId };
    }
    if (selectedId) {
      const sel = blocks.find((b) => b.id === selectedId);
      if (sel) {
        const hostId = sel.sectionPlacement?.sectionId || sel.id;
        if (blocks.some((b) => b.id === hostId && !b.sectionPlacement)) {
          return { mode: 'after', blockId: hostId };
        }
      }
    }
    return { mode: 'end' };
  }

  function formatSectionInsertPositionLabel(pos: LpSidebarInsertPos | null): string | null {
    if (!pos || pos.mode === 'end') return 'Cuối trang';
    if (pos.mode === 'start') return 'Đầu trang';
    if (pos.mode === 'before' || pos.mode === 'after') {
      const host = spec.blocks.find((b) => b.id === pos.blockId && !b.sectionPlacement);
      if (!host) return null;
      const name =
        host.layerName?.trim() ||
        (host as { headline?: string }).headline?.trim()?.slice(0, 32) ||
        host.type;
      return pos.mode === 'before' ? `Phía trên «${name}»` : `Kế dưới «${name}»`;
    }
    return null;
  }

  function openSectionLibrary(pos?: LpSidebarInsertPos | null) {
    const resolvedPos = pos ?? null;
    sectionLibraryPosRef.current = resolvedPos;
    setSectionLibraryPosState(resolvedPos);
    try {
      if (!LP_SAVED_BLOCKS_LS) throw new Error('Đang tải tài khoản, vui lòng thử lại.');
      const raw = localStorage.getItem(LP_SAVED_BLOCKS_LS);
      const entries: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(entries)) throw new Error('Dữ liệu Khối đã lưu không hợp lệ.');
      setSavedBlocks(entries.filter((entry) => entry?.id && entry?.spec?.blocks?.length));
      setSavedBlocksError('');
    } catch (error) {
      setSavedBlocks([]);
      setSavedBlocksError(error instanceof Error ? error.message : 'Không đọc được Khối đã lưu.');
    }
    setSectionLibraryOpen(true);
  }

  function insertSavedSection(id: string) {
    try {
      // Re-read the scoped record, rather than trusting a stale modal entry.
      if (!LP_SAVED_BLOCKS_LS) throw new Error('Đang tải tài khoản, vui lòng thử lại.');
      const entries: unknown = JSON.parse(localStorage.getItem(LP_SAVED_BLOCKS_LS) || '[]');
      if (!Array.isArray(entries)) throw new Error('Dữ liệu Khối đã lưu không hợp lệ.');
      const entry = entries.find((value) => value?.id === id);
      if (!entry?.spec || !validateLandingPageLayoutIntegrity(entry.spec).ok)
        throw new Error('Khối đã lưu không hợp lệ, chưa chèn vào trang.');
      if (entry.spec.meta?.htmlSource || entry.spec.meta?.htmlSections?.length)
        throw new Error('Khối HTML chưa hỗ trợ dùng lại trong thư viện cục bộ.');
      const current = specRef.current;
      const effectivePos: LpSidebarInsertPos = sectionLibraryPosRef.current ?? { mode: 'end' };
      if (
        (effectivePos.mode === 'before' || effectivePos.mode === 'after') &&
        !current.blocks.some((b) => b.id === effectivePos.blockId && !b.sectionPlacement)
      ) {
        throw new Error('Section đích không còn tồn tại. Chưa chèn section.');
      }
      const isEndInsert = effectivePos.mode === 'end';
      const cloned = cloneLandingPageSpecWithNewIds(entry.spec);
      const limit = validateLandingPageBlocksLimit(current.blocks, cloned.blocks.length);
      if (!limit.ok) throw new Error(limit.error || 'Trang đã đạt giới hạn 80 block.');
      const meta = { ...current.meta };
      for (const name of [
        'inlineTextStyles',
        'elementFreeLayouts',
        'elementHidden',
        'elementLocked',
        'responsiveInlineTextStyles',
        'fieldSources',
      ] as const) {
        Object.assign(meta, { [name]: { ...meta[name], ...cloned.meta?.[name] } });
      }
      const blocks = [...current.blocks];
      blocks.splice(resolveInsertIndex(blocks, effectivePos), 0, ...cloned.blocks);
      pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks, meta }));
      const root = cloned.blocks[0]!;
      markNewlyCreatedSection(root.id);
      setInsertTarget(null);
      selectCanvas(
        { blockId: root.id, element: 'section' },
        { keepAddPanel: true, skipScroll: true },
      );
      scheduleScrollToSection(root.id, isEndInsert ? 'end' : 'center');
      sectionLibraryPosRef.current = null;
      setSectionLibraryPosState(null);
      setSectionLibraryOpen(false);
      setSavedBlocksError('');
      setSaveMsg('Đã chèn Khối đã lưu');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Chèn khối thất bại.';
      setSavedBlocksError(message);
      setSaveMsg(message);
      return false;
    }
  }

  function openButtonLibrary(pos?: LpSidebarInsertPos | null) {
    buttonLibraryPosRef.current = pos ?? null;
    setButtonLibraryOpen(true);
  }

  function insertLibraryButtonTemplate(templateId: string) {
    const tpl = getButtonLibraryTemplate(templateId);
    if (!tpl) return;
    ensureLandingPageTitleFonts();
    const pos = buttonLibraryPosRef.current ?? undefined;
    buttonLibraryPosRef.current = null;
    insertButtonPreset(buttonLibraryTemplateToPreset(tpl), pos);
  }

  function insertLibrarySectionTemplate(templateId: string) {
    const tpl = getSectionLibraryTemplate(templateId);
    if (!tpl) return;
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const requestedPos = sectionLibraryPosRef.current;
    const effectivePos: LpSidebarInsertPos = requestedPos ?? { mode: 'end' };
    const isEndInsert = effectivePos.mode === 'end';
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, effectivePos);
    const block = materializeSectionLibraryTemplate(tpl, uid);
    blocks.splice(insertAt, 0, block);
    pushHistory(sanitizeLandingPageDraftSpec(stampCanonicalTemplateLpRows({ ...current, blocks })));
    markNewlyCreatedSection(block.id);
    setInsertTarget(null);
    selectCanvas(
      { blockId: block.id, element: 'section' },
      { keepAddPanel: true, skipScroll: true },
    );
    scheduleScrollToSection(block.id, isEndInsert ? 'end' : 'center');
    sectionLibraryPosRef.current = null;
    setSectionLibraryPosState(null);
    setSaveMsg(`Đã thêm section «${tpl.label}»`);
  }

  function insertBlankSection() {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const requestedPos = sectionLibraryPosRef.current;
    const effectivePos: LpSidebarInsertPos = requestedPos ?? { mode: 'end' };
    const isEndInsert = effectivePos.mode === 'end';
    const blocks = [...current.blocks];
    const insertAt = resolveInsertIndex(blocks, effectivePos);
    const base = defaultBlock('Benefits') as LandingPageListBlock;
    const block: LandingPageListBlock = {
      ...base,
      layerName: 'Section mới',
      headline: '',
      subheadline: '',
      items: [],
      spacing: 'md',
      variant: 'minimal-list',
      style: {
        ...(base.style || {}),
        lpBlankSection: '1',
      },
    };
    blocks.splice(insertAt, 0, block);
    pushHistory(sanitizeLandingPageDraftSpec(stampCanonicalTemplateLpRows({ ...current, blocks })));
    markNewlyCreatedSection(block.id);
    setInsertTarget(null);
    selectCanvas(
      { blockId: block.id, element: 'section' },
      { keepAddPanel: true, skipScroll: true },
    );
    scheduleScrollToSection(block.id, isEndInsert ? 'end' : 'center');
    sectionLibraryPosRef.current = null;
    setSectionLibraryPosState(null);
    setSaveMsg('Đã thêm phần trống');
  }

  function insertSidebarPreset(payload: LpSidebarPresetPayload, pos: LpSidebarInsertPos) {
    switch (payload.kind) {
      case 'title':
        consumeDropChoice(pos, () => insertTitlePreset(payload.preset, pos));
        return;
      case 'paragraph':
        consumeDropChoice(pos, () => insertParagraphPreset(payload.preset, pos));
        return;
      case 'list':
        consumeDropChoice(pos, () => insertListPreset(payload.preset, pos));
        return;
      case 'button':
        consumeDropChoice(pos, () => insertButtonPreset(payload.preset, pos));
        return;
      case 'button-group':
        consumeDropChoice(pos, () => insertButtonGroupPreset(payload.preset, pos));
        return;
      case 'box':
        consumeDropChoice(pos, () => insertBoxPreset(payload.preset, pos));
        return;
      case 'form':
        consumeDropChoice(pos, () => insertFormPreset(payload.preset, pos));
        return;
      case 'block-type':
        if (payload.type === 'LeadForm') {
          openLibraryAfterDrop(() => openFormLibrary(pos));
          return;
        }
        pickerInsertPosRef.current = pos;
        setElementLibraryError('');
        openLibraryAfterDrop(() => setElementLibraryPicker({ kind: 'block', type: payload.type }));
        return;
      case 'media':
        pickerInsertPosRef.current = null;
        consumeDropChoice(pos, () => {
          if (pos.mode === 'image-target')
            applyBlockImage(
              pos.blockId,
              payload.url,
              pos.gridIndex === undefined ? undefined : { gridIndex: pos.gridIndex },
            );
          else insertMediaGalleryAt(payload, pos);
        });
        return;
      case 'section-preset':
        addBlocks(payload.types, { pos, select: 'first' });
        setSaveMsg(`Đã chèn section mẫu (${payload.types.length} block)`);
        return;
      case 'section-library-open':
        openLibraryAfterDrop(() => openSectionLibrary(pos));
        return;
      case 'button-library-open':
        openLibraryAfterDrop(() => openButtonLibrary(pos));
        return;
      case 'form-library-open':
        openLibraryAfterDrop(() => openFormLibrary(pos));
        return;
      case 'add-picker-open':
        openAddPickerFromDrop(payload.picker, pos, payload.initialTab);
        return;
      default:
        return;
    }
  }

  /** Fill Đồ họa frame / grid cell with an image URL (reuse history + sanitize). */
  function applyBlockImage(
    blockId: string,
    url: string,
    opts?: { gridIndex?: number; alt?: string },
  ) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block || block.type !== 'CTA') return;
    if (!isLandingPageBoxStyle(block.style as Record<string, unknown> | undefined)) return;
    const style = { ...(block.style || {}) } as Record<string, unknown>;
    const alt = opts?.alt || 'Ảnh';
    const gridIdx = opts?.gridIndex;
    if (style.lpGrid && typeof gridIdx === 'number' && Number.isFinite(gridIdx) && gridIdx >= 0) {
      let images: string[] = [];
      try {
        images = JSON.parse(String(style.lpGridImages || '[]'));
        if (!Array.isArray(images)) images = [];
      } catch {
        images = [];
      }
      images[gridIdx] = url;
      style.lpGridImages = JSON.stringify(images);
      updateBlock(blockId, { style: style as LandingPageBlock['style'] });
      selectCanvas({ blockId: blockId, element: `grid:${gridIdx}` });
      setSaveMsg('Đã chèn ảnh vào ô lưới');
      return;
    }
    updateBlock(blockId, {
      imageUrl: url,
      imageStyle: {
        ...((block as { imageStyle?: Record<string, unknown> }).imageStyle || {}),
        alt,
      },
      style: { ...style, lpFrame: true } as LandingPageBlock['style'],
    });
    selectCanvas({ blockId: blockId, element: 'image' });
    setSaveMsg('Đã chèn ảnh vào khung');
  }

  /** Apply media URL to selected block/item, or insert a Gallery with that image. */
  function applyMediaToSelection(item: LpMediaItem) {
    const url = item.url;
    const pendingDrop = pickerInsertPosRef.current;
    if (pendingDrop) {
      if (
        consumeDropChoice(pendingDrop, () => {
          if (pendingDrop.mode === 'image-target')
            applyBlockImage(
              pendingDrop.blockId,
              url,
              pendingDrop.gridIndex === undefined
                ? undefined
                : { gridIndex: pendingDrop.gridIndex },
            );
          else insertMediaGalleryAt({ url, name: item.name }, pendingDrop);
        })
      ) {
        pickerInsertPosRef.current = null;
        setMediaOpen(false);
      }
      return;
    }
    const textBoxMedia = textBoxMediaRef.current;
    if (textBoxMedia) {
      textBoxMediaRef.current = null;
      textBoxMedia(url);
      setMediaOpen(false);
      return;
    }
    const sectionMedia = sectionMediaRef.current;
    if (sectionMedia) {
      sectionMediaRef.current = null;
      sectionMedia(url);
      setMediaOpen(false);
      return;
    }
    const alt = item.name.replace(/\.[^.]+$/, '').slice(0, 80);
    const current = specRef.current;
    const blockId = selectedId;
    const block = blockId ? current.blocks.find((b) => b.id === blockId) : null;

    // Section background replace (CSS background-image) — does not touch content images.
    if (block && selectedElement === 'section-background') {
      const prevStyle = (block.style || {}) as Record<string, unknown>;
      updateBlock(block.id, {
        style: {
          ...prevStyle,
          backgroundImage: `url(${url})`,
          backgroundSize: (prevStyle.backgroundSize as string) || 'cover',
          backgroundPosition: (prevStyle.backgroundPosition as string) || 'center',
          backgroundRepeat: 'no-repeat',
        },
      } as Partial<LandingPageBlock>);
      setMediaOpen(false);
      setSaveMsg('Đã thay ảnh nền section');
      return;
    }

    const itemMatch =
      selectedElement && selectedElement.startsWith('item:') ? selectedElement.slice(5) : null;

    if (block && 'imageUrl' in block && !itemMatch) {
      // Prefer frame/grid path when shape-only CTA is selected
      if (
        block.type === 'CTA' &&
        isLandingPageBoxStyle(block.style as Record<string, unknown> | undefined)
      ) {
        applyBlockImage(block.id, url, {
          gridIndex:
            selectedElement && selectedElement.startsWith('grid:')
              ? Number(selectedElement.slice(5))
              : undefined,
          alt,
        });
        setMediaOpen(false);
        return;
      }
      updateBlock(block.id, {
        imageUrl: url,
        imageStyle: { ...(block.imageStyle || {}), alt },
      });
      selectCanvas({ blockId: block.id, element: 'image' });
      setMediaOpen(false);
      setSaveMsg('Đã chèn ảnh vào block');
      return;
    }

    // Shape / frame CTA (imageUrl may be omitted on older inserts)
    if (
      block &&
      block.type === 'CTA' &&
      isLandingPageBoxStyle(block.style as Record<string, unknown> | undefined) &&
      !itemMatch
    ) {
      applyBlockImage(block.id, url, {
        gridIndex:
          selectedElement && selectedElement.startsWith('grid:')
            ? Number(selectedElement.slice(5))
            : undefined,
        alt,
      });
      setMediaOpen(false);
      return;
    }

    if (
      block &&
      'items' in block &&
      Array.isArray(block.items) &&
      block.items.length &&
      (block.type === 'Gallery' ||
        block.type === 'Product' ||
        block.type === 'Benefits' ||
        block.type === 'Features' ||
        block.type === 'Process' ||
        block.type === 'Speaker')
    ) {
      const targetId =
        itemMatch && block.items.some((it) => it.id === itemMatch) ? itemMatch : block.items[0]?.id;
      if (targetId) {
        const items = (block.items as Array<Record<string, unknown> & { id: string }>).map((it) => {
          if (it.id !== targetId) return it;
          const prevStyle =
            it.imageStyle && typeof it.imageStyle === 'object'
              ? (it.imageStyle as Record<string, unknown>)
              : {};
          return {
            ...it,
            imageUrl: url,
            imageStyle: { ...prevStyle, alt },
          };
        });
        updateBlock(block.id, { items } as Partial<LandingPageBlock>);
        selectCanvas({ blockId: block.id, element: `item:${targetId}` });
        setMediaOpen(false);
        setSaveMsg('Đã chèn ảnh vào mục đang chọn');
        return;
      }
    }

    // No suitable selection — add Gallery with this image (honor drop insert pos).
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      const message = limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`;
      setSaveMsg(message);
      setElementLibraryError(message);
      return false;
    }
    const dropPos = pickerInsertPosRef.current;
    pickerInsertPosRef.current = null;
    if (dropPos) {
      insertMediaGalleryAt({ url, name: item.name }, dropPos);
      setMediaOpen(false);
      return;
    }
    const gallery = defaultBlock('Gallery') as LandingPageBlock & {
      items: Array<Record<string, unknown>>;
    };
    if (Array.isArray(gallery.items) && gallery.items[0]) {
      gallery.items = [
        {
          ...gallery.items[0],
          imageUrl: url,
          imageStyle: { alt },
          title: alt || 'Hình ảnh',
        },
      ];
    }
    const blocks = [...current.blocks];
    let insertAt = blocks.length;
    if (selectedId) {
      const idx = blocks.findIndex((b) => b.id === selectedId);
      if (idx >= 0) insertAt = idx + 1;
    }
    blocks.splice(insertAt, 0, gallery);
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
    selectCanvas({ blockId: gallery.id, element: 'section' });
    setMediaOpen(false);
    setSaveMsg('Đã thêm Gallery với ảnh đã chọn');
  }

  function removeBlock(id: string) {
    removeBlocks([id]);
  }

  /**
   * Grow OR shrink section shell so painted content (incl. transform/absolute
   * children) matches the selection chrome — never leave an empty tall frame
   * covering the next section, and never leave content overflowing outside.
   */
  function fitSectionToContent(
    blockId: string,
    viewport: Viewport,
    opts?: { live?: boolean; padding?: number; mergeLastHistory?: boolean },
  ) {
    const shell = document.querySelector(
      `[data-lp-block-id="${CSS.escape(blockId)}"][data-lp-section-chrome="1"]`,
    ) as HTMLElement | null;
    if (!shell) return;
    const pad = opts?.padding ?? SECTION_CONTENT_FIT_PADDING;
    const scale = readCanvasPointerScale(shell);
    const needed = Math.min(2400, Math.max(72, measureSectionContentHeightCss(shell, scale) + pad));
    const current = specRef.current;
    const block = current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const free = resolveFreeLayoutForViewport(
      block.positionMode,
      block.freeLayout,
      block.responsiveFreeLayout,
      viewport,
    );

    if (opts?.live) {
      if (free) {
        shell.style.height = `${needed}px`;
        shell.style.minHeight = `${needed}px`;
      } else {
        shell.style.minHeight = `${needed}px`;
      }
      return;
    }

    const commitFit = (nextSpec: LandingPageSpec) => {
      if (opts?.mergeLastHistory) {
        revisionRef.current += 1;
        specRef.current = nextSpec;
        setSpec(nextSpec);
        dirtyRef.current = true;
        return;
      }
      pushHistory(nextSpec);
    };

    if (free) {
      const cur = Math.round(free.height ?? free.reserveHeight ?? 0);
      // Height unchanged: still pack siblings — expand-in-place can leave overlap
      // that a later no-op fit would otherwise skip forever.
      if (Math.abs(needed - cur) <= 2) {
        const packed = packFreeSectionsVertical(current.blocks, viewport);
        if (packed !== current.blocks) {
          commitFit(
            markLandingPageUserEdits({ ...current, blocks: packed }, [
              `${blockId}.freeLayout.pack`,
            ]),
          );
        }
        return;
      }
      const nextLayout = clampAbsoluteFreeLayout({
        ...free,
        height: needed,
        reserveHeight: needed,
      });
      const nextBlocks = reflowFreeSectionsAfterChange(
        current.blocks,
        blockId,
        free,
        nextLayout,
        viewport,
      );
      commitFit(
        markLandingPageUserEdits({ ...current, blocks: nextBlocks }, [
          `${blockId}.freeLayout.height`,
        ]),
      );
      return;
    }

    const style = { ...((block.style || {}) as Record<string, unknown>) };
    const curMin = Number.parseFloat(String(style.minHeight || '0')) || 0;
    if (needed <= curMin + 1 && needed >= curMin - 1) return;
    // Grow to fit content. Never shrink author N/S grow unless minHeight is
    // grossly inflated (legacy free-surface snap mega-section heal).
    if (needed < curMin - 1 && curMin <= 2400) return;
    const nextMin = needed < curMin - 1 ? Math.min(needed, 2400) : needed;
    // Live DOM heal so overlapping drop targets clear before the next paint.
    shell.style.minHeight = `${nextMin}px`;
    if (Math.abs(nextMin - curMin) <= 1) return;
    commitFit(
      markLandingPageUserEdits(
        {
          ...current,
          blocks: current.blocks.map((b) =>
            b.id === blockId
              ? ({ ...b, style: { ...style, minHeight: `${nextMin}px` } } as LandingPageBlock)
              : b,
          ),
        },
        [`${blockId}.style.minHeight`],
      ),
    );
  }

  /**
   * Seed freeLayout from the section's CURRENT painted box in canvas-root space.
   * freeLayoutStyle uses position:absolute against [data-lp-canvas-root] — measuring
   * against resolveFreeSurface(section)≈section itself produced ~0,0 (or stale prev
   * x/y) and jumped the chrome onto other sections. Always remeasure; ignore prev x/y.
   */
  function measureFreeToggleLayout(
    blockId: string,
    prev: LandingPageFreeLayout | undefined,
  ): { x: number; y: number; width: number | undefined; height: number } {
    const shell = document.querySelector(
      `[data-lp-block-id="${CSS.escape(blockId)}"][data-lp-section-chrome="1"]`,
    ) as HTMLElement | null;
    const root =
      (shell?.closest('[data-lp-canvas-root]') as HTMLElement | null) ||
      (typeof document !== 'undefined'
        ? (document.querySelector('[data-lp-canvas-root]') as HTMLElement | null)
        : null);

    let x = 24;
    let y = 24;
    let width = prev?.width;
    let height = Math.max(120, prev?.height || prev?.reserveHeight || 280);

    if (shell && root) {
      const scale = readCanvasPointerScale(shell);
      const s = scale > 0.05 && Number.isFinite(scale) ? scale : 1;
      const content = measureVisibleContentRect(shell);
      const origin = root.getBoundingClientRect();
      // Canvas-local (same space as freeLayoutStyle left/top).
      x = Math.max(0, Math.round((content.left - origin.left) / s));
      y = Math.max(0, Math.round((content.top - origin.top) / s));
      if (width == null && content.width > 0) {
        width = Math.round(content.width);
      }
      const cssH = measureSectionContentHeightCss(shell, s) + SECTION_CONTENT_FIT_PADDING;
      const visualH = Math.round(content.height) + SECTION_CONTENT_FIT_PADDING;
      // Hug content — do not keep a stale inflated prev height.
      height = Math.min(2400, Math.max(72, visualH, Math.min(cssH, 2400)));
    }

    return { x, y, width, height };
  }

  /**
   * After paint: reseat free section chrome so left/top/height match painted content.
   * Fixes legacy saves where frame floated over the next section (wrong origin / tall height).
   */
  function healFreeSectionFramesToContent() {
    if (saveConflictRef.current) return;
    const current = specRef.current;
    const root = document.querySelector('[data-lp-canvas-root]') as HTMLElement | null;
    if (!root) return;
    const scale = readCanvasPointerScale(root);
    const s = scale > 0.05 && Number.isFinite(scale) ? scale : 1;
    const origin = root.getBoundingClientRect();
    let changed = false;
    const nextBlocks = current.blocks.map((b) => {
      if (b.positionMode !== 'free' || !b.freeLayout) return b;
      const shell = document.querySelector(
        `[data-lp-block-id="${CSS.escape(b.id)}"][data-lp-section-chrome="1"]`,
      ) as HTMLElement | null;
      if (!shell) return b;
      const content = measureVisibleContentRect(shell);
      const nextX = Math.max(0, Math.round((content.left - origin.left) / s));
      const nextY = Math.max(0, Math.round((content.top - origin.top) / s));
      // Height from real painted nodes only (measureVisibleContentRect) — never
      // trust the stretched free-layout wrapper height.
      const nextH = Math.min(
        2400,
        Math.max(48, Math.round(content.height) + SECTION_CONTENT_FIT_PADDING),
      );
      const prev = b.freeLayout;
      const dx = Math.abs((prev.x || 0) - nextX);
      const dy = Math.abs((prev.y || 0) - nextY);
      const dh = Math.abs((prev.height || prev.reserveHeight || 0) - nextH);
      // Reseat when chrome drifts from content, or height is inflated empty space.
      if (dx < 12 && dy < 12 && dh < 24) return b;
      changed = true;
      return {
        ...b,
        freeLayout: clampAbsoluteFreeLayout({
          ...prev,
          x: nextX,
          y: nextY,
          height: nextH,
          reserveHeight: nextH,
          ...(prev.width != null
            ? { width: prev.width }
            : content.width > 0
              ? { width: Math.round(content.width) }
              : {}),
        }),
      } as LandingPageBlock;
    });
    if (!changed) return;
    // A silent layout repair still changes persisted content and needs a new revision.
    const next = { ...current, blocks: nextBlocks };
    revisionRef.current += 1;
    specRef.current = next;
    setSpec(next);
    dirtyRef.current = true;
  }

  /** Toolbar «Tự do» — toggle free position (drag uses body when on). */
  function toggleBlockFreePosition(blockId: string) {
    if (!guardSectionUnlocked(blockId, 'Section đang khóa — mở khóa trước khi đổi vị trí')) return;
    const current = specRef.current;
    const block = current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    if (block.positionMode === 'free') {
      updateBlock(blockId, { positionMode: 'flow' } as Partial<LandingPageBlock>);
      return;
    }
    const prev = block.freeLayout;
    const { x, y, width, height } = measureFreeToggleLayout(blockId, prev);
    const freeLayout = clampAbsoluteFreeLayout({
      x,
      y,
      ...(width ? { width } : {}),
      height,
      reserveHeight: height,
      ...(prev?.rotate != null ? { rotate: prev.rotate } : {}),
    });
    // Keep the measured seat — do NOT run vertical pack (that rewrote y and
    // dropped free chrome onto neighbouring flow sections).
    const nextBlocks = current.blocks.map((b) =>
      b.id === blockId
        ? ({ ...b, positionMode: 'free' as const, freeLayout } as LandingPageBlock)
        : b,
    );
    pushHistory(
      markLandingPageUserEdits({ ...current, blocks: nextBlocks }, [
        `${blockId}.positionMode`,
        `${blockId}.freeLayout`,
      ]),
    );
    const toggleRev = revisionRef.current;
    requestAnimationFrame(() => {
      if (revisionRef.current === toggleRev) {
        fitSectionToContent(blockId, viewport, { mergeLastHistory: true });
      }
    });
  }

  /** Delete one or more sections in a single history entry (keyboard / multi-select). */
  function removeBlocks(ids: string[]) {
    const unique = [...new Set(ids.filter(Boolean))];
    if (!unique.length) return;
    const current = specRef.current;
    const lockedIds = new Set(
      current.blocks.filter((b) => isLandingPageBlockPathLocked(current, b.id)).map((b) => b.id),
    );
    const toRemove = unique.filter((id) => !lockedIds.has(id));
    if (!toRemove.length) {
      setSaveMsg('Section đang khóa — mở khóa trước khi xóa');
      return;
    }
    const removeSet = sectionElementDeletionIds(current.blocks, toRemove);
    pushHistory(
      sanitizeLandingPageDraftSpec(
        removeLandingPageBlockMetadata(
          { ...current, blocks: removeSectionElements(current.blocks, toRemove) },
          removeSet,
        ),
      ),
    );
    if (rowSelection && removeSet.has(rowSelection.sectionId)) {
      setRowSelection(null);
    }
    if (insertTarget && removeSet.has(insertTarget.sectionId)) {
      setInsertTarget(null);
    }
    if (
      (selectedIdRef.current && removeSet.has(selectedIdRef.current)) ||
      canvasSelectionRef.current.ids.some((key) => {
        const parsed = parseLpSelectionKey(key);
        return parsed?.blockId ? removeSet.has(parsed.blockId) : false;
      })
    ) {
      deselectCanvas();
    }
    if (toRemove.length < unique.length) {
      setSaveMsg('Đã xóa (bỏ qua section đang khóa)');
    }
  }

  function dupBlock(id: string, preferElement?: LandingPageCanvasElementKey) {
    if (isLandingPageBlockPathLocked(specRef.current, id)) {
      setSaveMsg('Phần tử hoặc Row/Column tổ tiên đang khóa — mở khóa trước khi nhân bản.');
      return;
    }
    const block = specRef.current.blocks.find((b) => b.id === id);
    if (!block) return;
    const children = specRef.current.blocks.filter((b) => b.sectionPlacement?.sectionId === id);
    const limit = validateLandingPageBlocksLimit(specRef.current.blocks, 1 + children.length);
    if (!limit.ok) {
      setSaveMsg(limit.error || 'Vượt giới hạn 80 block — không thể nhân bản.');
      return;
    }
    const copy = duplicateBlock(block);
    const idx = specRef.current.blocks.findIndex((b) => b.id === id);
    const blocks = [...specRef.current.blocks];
    const childrenCopies = children.map((b) => duplicateBlock(b));
    const origRows = readSectionLpRows(block);
    const copyRows = readSectionLpRows(copy);
    const copies = new Map([
      [id, copy.id],
      ...children.map((b, i) => [b.id, childrenCopies[i]!.id] as [string, string]),
    ]);
    // Native item/plan/field IDs also need remapping when there are no inserted children.
    {
      const originals = [block, ...children],
        duplicates = [copy, ...childrenCopies];
      originals.forEach((source, index) => {
        for (const key of ['items', 'plans', 'fields']) {
          const rows = (source as unknown as Record<string, Array<{ id: string }>>)[key];
          const clonedRows = (
            duplicates[index] as unknown as Record<string, Array<{ id: string }>>
          )[key];
          if (Array.isArray(rows) && Array.isArray(clonedRows))
            rows.forEach((row, i) => {
              if (clonedRows[i]) copies.set(row.id, clonedRows[i]!.id);
            });
        }
      });
    }
    const remapCopyKey = (key: string) =>
      key
        .split(/(::|:|\.)/)
        .map((part) => copies.get(part) || part)
        .join('');
    // Also remap any field-anchored rows in duplicated Section so anchors point inside the copy.
    if (copyRows.length && copy.style) {
      const nextCopyRows = copyRows.map((r) =>
        r.anchor && r.anchor.kind !== 'end'
          ? {
              ...r,
              anchor: {
                ...r.anchor,
                blockId: copies.get(r.anchor.blockId) || r.anchor.blockId,
                ...(r.anchor.kind === 'field' ? { field: remapCopyKey(r.anchor.field) } : {}),
              },
            }
          : r,
      );
      copy.style = { ...copy.style, lpRows: nextCopyRows };
    }
    for (const child of childrenCopies) {
      const p = child.sectionPlacement!;
      let nextRow = p.row;
      if (p.row) {
        const oldRowIdx = origRows.findIndex((r) => r.id === p.row!.id);
        if (oldRowIdx >= 0 && copyRows[oldRowIdx]) {
          const newRow = copyRows[oldRowIdx]!;
          const oldColIdx = resolveChildColumnIndex(child, origRows[oldRowIdx]);
          const boundedIdx = Math.min(newRow.columns.length - 1, Math.max(0, oldColIdx));
          nextRow = {
            id: newRow.id,
            c: boundedIdx,
            colId: newRow.columns[boundedIdx]?.id,
          };
        }
      }
      child.sectionPlacement = {
        ...p,
        sectionId: copy.id,
        ...(nextRow ? { row: nextRow } : {}),
        anchor:
          p.anchor.kind === 'end'
            ? p.anchor
            : {
                ...p.anchor,
                blockId: copies.get(p.anchor.blockId) || p.anchor.blockId,
                ...(p.anchor.kind === 'field' ? { field: remapCopyKey(p.anchor.field) } : {}),
              },
      };
    }
    const duplicates = [copy, ...childrenCopies];
    const remapped = remapLandingPageCanvasReferences(
      remapLandingPageLocalLinks(duplicates, copies),
      copies,
    );
    duplicates.forEach((candidate, index) => Object.assign(candidate, remapped[index]));
    blocks.splice(idx + 1, 0, copy, ...childrenCopies);

    // Copy per-field inline text styles / hide / lock keys for the duplicated block.
    const meta = { ...(specRef.current.meta || {}) } as {
      inlineTextStyles?: Record<string, LandingPageInlineTextStyle>;
      elementFreeLayouts?: Record<string, LandingPageFreeLayout>;
      fieldSources?: Record<string, 'profile' | 'ai' | 'user'>;
      elementHidden?: Record<string, boolean>;
      elementLocked?: Record<string, boolean>;
      responsiveInlineTextStyles?: Record<
        string,
        Partial<Record<Viewport, LandingPageInlineTextStyle>>
      >;
      [k: string]: unknown;
    };
    const remapKeyed = <T,>(map?: Record<string, T>) => {
      if (!map) return map;
      const next = { ...map };
      for (const [sourceId] of copies) {
        const prefix = `${sourceId}::`;
        for (const [key, val] of Object.entries(map)) {
          if (key.startsWith(prefix) || key.startsWith(`${sourceId}.`))
            next[remapCopyKey(key)] = structuredClone(val);
        }
      }
      return next;
    };
    meta.inlineTextStyles = remapKeyed(meta.inlineTextStyles);
    meta.elementFreeLayouts = remapKeyed(meta.elementFreeLayouts);
    meta.fieldSources = remapKeyed(meta.fieldSources);
    meta.elementHidden = remapKeyed(meta.elementHidden);
    meta.elementLocked = remapKeyed(meta.elementLocked);
    meta.responsiveInlineTextStyles = remapKeyed(meta.responsiveInlineTextStyles);

    pushHistory(
      sanitizeLandingPageDraftSpec({
        ...specRef.current,
        blocks,
        meta,
      }),
    );
    selectCanvas({ blockId: copy.id, element: preferElement || 'section' });
    setSaveMsg('Đã nhân bản');
  }

  function dupItem(blockId: string, itemId: string) {
    const block = specRef.current.blocks.find((b) => b.id === blockId) as
      | (LandingPageBlock & {
          items?: Array<Record<string, unknown> & { id: string }>;
          plans?: Array<Record<string, unknown> & { id: string }>;
        })
      | undefined;
    if (!block) return;

    // Query live rendered dimensions from canvas DOM so duplicated item inherits exact size
    let domWidth: number | undefined;
    let domHeight: number | undefined;
    if (typeof document !== 'undefined') {
      try {
        const escId = typeof CSS !== 'undefined' && 'escape' in CSS ? CSS.escape(itemId) : itemId;
        const el = document.querySelector(
          `[data-lp-canvas-root] [data-lp-item-id="${escId}"]`,
        ) as HTMLElement | null;
        if (el) {
          const scale = readCanvasPointerScale(el) || 1;
          const r = el.getBoundingClientRect();
          if (r.width > 0) domWidth = Math.round(r.width / scale);
          if (r.height > 0) domHeight = Math.round(r.height / scale);
        }
      } catch {
        /* ignore */
      }
    }

    if (Array.isArray(block.items)) {
      const idx = block.items.findIndex((it) => it.id === itemId);
      if (idx < 0) return;
      const originalItem = block.items[idx]!;
      const copy = duplicateLandingPageNestedItem(originalItem);

      // Preserve exact visual dimensions and placement of the original box
      const origFl = (originalItem as { freeLayout?: LandingPageFreeLayout }).freeLayout;
      const hasFree =
        (originalItem as { positionMode?: string }).positionMode === 'free' || Boolean(origFl);
      if (hasFree || (domWidth && domWidth > 0 && domHeight && domHeight > 0)) {
        const targetWidth = origFl?.width ?? domWidth;
        const targetHeight = origFl?.height ?? domHeight;
        copy.positionMode = 'free';
        copy.freeLayout = {
          x: Math.round((origFl?.x ?? 0) + 24),
          y: Math.round((origFl?.y ?? 0) + 24),
          ...(targetWidth ? { width: targetWidth } : {}),
          ...(targetHeight ? { height: targetHeight, reserveHeight: targetHeight } : {}),
          ...(origFl?.rotate ? { rotate: origFl.rotate } : {}),
        };
      }

      const items = [...block.items];
      items.splice(idx + 1, 0, copy);

      // Clone lpItemBoxes chrome if present
      let nextStyle = block.style ? { ...block.style } : undefined;
      if (block.style?.lpItemBoxes && typeof block.style.lpItemBoxes === 'object') {
        const currentBoxes = block.style.lpItemBoxes as Record<string, unknown>;
        if (currentBoxes[itemId]) {
          nextStyle = {
            ...nextStyle,
            lpItemBoxes: {
              ...currentBoxes,
              [copy.id]: JSON.parse(JSON.stringify(currentBoxes[itemId])),
            },
          };
        }
      }

      if (block.style?.lpMotion)
        nextStyle = {
          ...nextStyle,
          lpMotion: remapLandingPageMotion(
            block.style.lpMotion,
            new Map([[itemId, copy.id]]),
            true,
          ),
        };

      // Clone meta per-item styles (inlineTextStyles, elementHidden, elementLocked, etc.)
      const meta = { ...(specRef.current.meta || {}) } as Record<string, unknown>;
      const cloneMetaKeyed = (mapName: string) => {
        const currentMap = meta[mapName];
        if (currentMap && typeof currentMap === 'object' && !Array.isArray(currentMap)) {
          const m = { ...(currentMap as Record<string, unknown>) };
          const searchTokens = [
            `::itemTitle:${itemId}`,
            `::itemDesc:${itemId}`,
            `::itemQuestion:${itemId}`,
            `::itemAnswer:${itemId}`,
            `::itemQuote:${itemId}`,
            `::itemAuthor:${itemId}`,
            `::item:${itemId}`,
          ];
          for (const [key, val] of Object.entries(m)) {
            for (const token of searchTokens) {
              if (key.includes(token)) {
                const newKey = key.replace(token, token.replace(`:${itemId}`, `:${copy.id}`));
                m[newKey] = JSON.parse(JSON.stringify(val));
              }
            }
          }
          meta[mapName] = m;
        }
      };
      cloneMetaKeyed('inlineTextStyles');
      cloneMetaKeyed('responsiveInlineTextStyles');
      cloneMetaKeyed('elementHidden');
      cloneMetaKeyed('elementLocked');

      const next = {
        ...specRef.current,
        blocks: specRef.current.blocks.map((b) =>
          b.id === blockId
            ? ({ ...b, items, ...(nextStyle ? { style: nextStyle } : {}) } as LandingPageBlock)
            : b,
        ),
        meta,
      };
      pushHistory(
        sanitizeLandingPageDraftSpec(markLandingPageUserEdits(next, [`${blockId}.items`])),
      );
      selectCanvas({ blockId: blockId, element: `item:${copy.id}` });
      setSaveMsg('Đã nhân bản');
      return;
    }
    if (Array.isArray(block.plans)) {
      const idx = block.plans.findIndex((it) => it.id === itemId);
      if (idx < 0) return;
      const originalPlan = block.plans[idx]!;
      const copy = duplicateLandingPageNestedItem(originalPlan);

      // Preserve exact visual dimensions and placement of the original plan box
      const origFl = (originalPlan as { freeLayout?: LandingPageFreeLayout }).freeLayout;
      const hasFree =
        (originalPlan as { positionMode?: string }).positionMode === 'free' || Boolean(origFl);
      if (hasFree || (domWidth && domWidth > 0 && domHeight && domHeight > 0)) {
        const targetWidth = origFl?.width ?? domWidth;
        const targetHeight = origFl?.height ?? domHeight;
        copy.positionMode = 'free';
        copy.freeLayout = {
          x: Math.round((origFl?.x ?? 0) + 24),
          y: Math.round((origFl?.y ?? 0) + 24),
          ...(targetWidth ? { width: targetWidth } : {}),
          ...(targetHeight ? { height: targetHeight, reserveHeight: targetHeight } : {}),
          ...(origFl?.rotate ? { rotate: origFl.rotate } : {}),
        };
      }

      const plans = [...block.plans];
      plans.splice(idx + 1, 0, copy);

      // Clone lpItemBoxes chrome if present
      let nextStyle = block.style ? { ...block.style } : undefined;
      if (block.style?.lpItemBoxes && typeof block.style.lpItemBoxes === 'object') {
        const currentBoxes = block.style.lpItemBoxes as Record<string, unknown>;
        if (currentBoxes[itemId]) {
          nextStyle = {
            ...nextStyle,
            lpItemBoxes: {
              ...currentBoxes,
              [copy.id]: JSON.parse(JSON.stringify(currentBoxes[itemId])),
            },
          };
        }
      }

      if (block.style?.lpMotion)
        nextStyle = {
          ...nextStyle,
          lpMotion: remapLandingPageMotion(
            block.style.lpMotion,
            new Map([[itemId, copy.id]]),
            true,
          ),
        };

      // Clone meta per-item styles
      const meta = { ...(specRef.current.meta || {}) } as Record<string, unknown>;
      const cloneMetaKeyed = (mapName: string) => {
        const currentMap = meta[mapName];
        if (currentMap && typeof currentMap === 'object' && !Array.isArray(currentMap)) {
          const m = { ...(currentMap as Record<string, unknown>) };
          const searchTokens = [
            `::planName:${itemId}`,
            `::planPrice:${itemId}`,
            `::item:${itemId}`,
          ];
          for (const [key, val] of Object.entries(m)) {
            for (const token of searchTokens) {
              if (key.includes(token)) {
                const newKey = key.replace(token, token.replace(`:${itemId}`, `:${copy.id}`));
                m[newKey] = JSON.parse(JSON.stringify(val));
              }
            }
          }
          meta[mapName] = m;
        }
      };
      cloneMetaKeyed('inlineTextStyles');
      cloneMetaKeyed('responsiveInlineTextStyles');
      cloneMetaKeyed('elementHidden');
      cloneMetaKeyed('elementLocked');

      const next = {
        ...specRef.current,
        blocks: specRef.current.blocks.map((b) =>
          b.id === blockId
            ? ({ ...b, plans, ...(nextStyle ? { style: nextStyle } : {}) } as LandingPageBlock)
            : b,
        ),
        meta,
      };
      pushHistory(
        sanitizeLandingPageDraftSpec(markLandingPageUserEdits(next, [`${blockId}.plans`])),
      );
      selectCanvas({ blockId: blockId, element: `item:${copy.id}` });
      setSaveMsg('Đã nhân bản');
    }
  }

  function moveBlock(id: string, direction: 'up' | 'down') {
    if (!guardSectionUnlocked(id, 'Section đang khóa — mở khóa trước khi di chuyển')) return;
    const current = specRef.current;
    const from = current.blocks.findIndex((b) => b.id === id);
    if (from < 0) return;
    const to = direction === 'up' ? from - 1 : from + 1;
    const target = current.blocks[to];
    if (!target) return;
    reorderBlockById(id, target.id);
  }

  function reorderBlockById(fromBlockId: string, toBlockId: string) {
    if (!guardSectionUnlocked(fromBlockId, 'Section đang khóa — mở khóa trước khi di chuyển')) {
      return;
    }
    const current = specRef.current;
    const from = current.blocks.findIndex((b) => b.id === fromBlockId);
    const to = current.blocks.findIndex((b) => b.id === toBlockId);
    if (from < 0 || to < 0 || from === to) return;
    // Reorder the live draft only; retain every block and meta value verbatim.
    pushHistory({ ...current, blocks: reorderBlocks(current.blocks, from, to) });
  }

  function reorderListItem(blockId: string, fromItemId: string, toItemId: string) {
    if (!guardSectionUnlocked(blockId)) return;
    const current = specRef.current;
    const block = current.blocks.find((b) => b.id === blockId) as
      | (LandingPageBlock & {
          items?: Array<{ id: string } & Record<string, unknown>>;
          plans?: Array<{ id: string } & Record<string, unknown>>;
        })
      | undefined;
    if (!block) return;
    const listKey = Array.isArray(block.items)
      ? 'items'
      : Array.isArray(block.plans)
        ? 'plans'
        : null;
    if (!listKey) return;
    const items = [...(block[listKey] as Array<{ id: string } & Record<string, unknown>>)];
    const fromIndex = items.findIndex((row) => row.id === fromItemId);
    const toIndex = items.findIndex((row) => row.id === toItemId);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex || fromItemId === toItemId) {
      return;
    }
    const [row] = items.splice(fromIndex, 1);
    if (!row || row.id !== fromItemId) return;
    const insertAt = items.findIndex((r) => r.id === toItemId);
    if (insertAt < 0) return;
    items.splice(insertAt, 0, row);
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          blocks: current.blocks.map((b) =>
            b.id === blockId ? ({ ...b, [listKey]: items } as LandingPageBlock) : b,
          ),
        },
        [`${blockId}.${listKey}`],
      ),
    );
  }

  function deselectCanvas() {
    try {
      const ae =
        typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
      const keepSelection = Boolean(
        ae &&
        (ae.tagName === 'INPUT' ||
          ae.tagName === 'TEXTAREA' ||
          ae.tagName === 'SELECT' ||
          ae.isContentEditable ||
          ae.closest?.('[data-lp-thank-you-canvas]')),
      );
      if (!keepSelection) {
        window.getSelection()?.removeAllRanges();
      }
    } catch {
      /* ignore */
    }
    setInsertTarget(null);
    setRowSelection(null);
    setCanvasSelection({ ids: [], primaryId: null });
  }

  const runtimeRowLayoutDisabled =
    isRowLayoutEditingDisabled(spec) ||
    (typeof window !== 'undefined' &&
      Boolean((window as { __LP_ROW_LAYOUT_DISABLED__?: boolean }).__LP_ROW_LAYOUT_DISABLED__));

  function openContextualElementPicker(
    target: LpInsertTargetHint,
    subView: 'root' | 'row-presets' = 'root',
    reveal = true,
  ) {
    setInsertTarget(target);
    setAddPanelInitial({ rootMode: 'add', subView });
    setAddViewState({ rootMode: 'add', subView });
    setAddNavCommand(null);
    setAddPanelNonce((n) => n + 1);
    if (!reveal) {
      setInspectorRailSurface('add-components');
      setInspectorTab('add');
      return;
    }
    if (inspectorDesktop && inspectorMode === 'docked') {
      setInspectorRailSurface('add-components');
      setInspectorPanelOpen(true);
    } else {
      setInspectorRailSurface('add-components');
      setInspectorTab('add');
      setInspectorPanelOpen(true);
    }
  }
  function handleSectionEdgeInsert(
    sectionId: string,
    edge: 'top' | 'bottom',
    action:
      | 'blank-section'
      | 'section-library'
      | 'row'
      | 'row-preset-1'
      | 'row-preset-2'
      | 'row-preset-3'
      | 'row-preset-4'
      | 'element',
  ) {
    const pos: LpSidebarInsertPos = {
      mode: edge === 'top' ? 'before' : 'after',
      blockId: sectionId,
    };
    if (action === 'blank-section') {
      sectionLibraryPosRef.current = pos;
      setSectionLibraryPosState(pos);
      insertBlankSection();
      return;
    }
    if (action === 'section-library') {
      sectionLibraryPosRef.current = pos;
      setSectionLibraryPosState(pos);
      setSectionLibraryOpen(true);
      return;
    }
    if (!guardSectionUnlocked(sectionId, 'Section đang khóa — mở khóa trước khi thêm')) return;
    if (
      action === 'row-preset-1' ||
      action === 'row-preset-2' ||
      action === 'row-preset-3' ||
      action === 'row-preset-4'
    ) {
      if (runtimeRowLayoutDisabled) {
        setSaveMsg('Chế độ lưới mới đang tạm tắt.');
        return;
      }
      const presetMap = {
        'row-preset-1': 'one-col',
        'row-preset-2': 'two-col',
        'row-preset-3': 'three-col',
        'row-preset-4': 'four-col',
      } as const;
      try {
        const current = specRef.current;
        const isTop = edge === 'top';
        const { blocks, row } = appendRowToSectionBlocks(
          current.blocks,
          sectionId,
          presetMap[action],
          {
            anchor: { kind: 'end' },
            edge: isTop ? 'before' : 'after',
          },
        );
        pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
        selectCanvas({ blockId: sectionId, element: 'section', rowId: row.id });
        setRowSelection({ sectionId, rowId: row.id });
        setInsertTarget(null);
        setSaveMsg(`Đã thêm Row (${row.columns.map((c) => c.spanDesktop).join('/')})`);
      } catch (err) {
        setSaveMsg(err instanceof Error ? err.message : 'Chưa tạo được Row.');
      }
      return;
    }
    if (action === 'row') {
      if (runtimeRowLayoutDisabled) {
        setSaveMsg('Chế độ lưới mới đang tạm tắt.');
        return;
      }
      directionalRowRef.current = null;
      sectionEdgeRowRef.current = { sectionId, edge };
      openContextualElementPicker({ sectionId }, 'row-presets');
      return;
    }
    // action === 'element': target (or create) an explicit 1-col Row at top/bottom of Section
    if (!runtimeRowLayoutDisabled) {
      try {
        const current = specRef.current;
        const host = current.blocks.find((b) => b.id === sectionId && !b.sectionPlacement);
        if (host) {
          const isTop = edge === 'top';
          const existingRows = readSectionLpRows(host);
          const candidate = isTop ? existingRows[0] : existingRows[existingRows.length - 1];
          const isReusableEmptyEdgeRow =
            candidate &&
            !candidate.parentColId &&
            candidate.nativeFlow !== 'preserve' &&
            candidate.columns.length === 1 &&
            !candidate.columns[0]?.nativeSlots?.length &&
            !current.blocks.some(
              (b) =>
                b.sectionPlacement?.sectionId === sectionId &&
                b.sectionPlacement.row?.id === candidate.id,
            );
          if (isReusableEmptyEdgeRow && candidate) {
            const col = candidate.columns[0]!;
            openContextualElementPicker(
              { sectionId, rowId: candidate.id, colId: col.id, colIndex: 0 },
              'root',
              true,
            );
            return;
          }
          const { blocks, row } = appendRowToSectionBlocks(current.blocks, sectionId, 'one-col', {
            anchor: { kind: 'end' },
            edge: isTop ? 'before' : 'after',
          });
          const nextSpec = sanitizeLandingPageDraftSpec({ ...current, blocks });
          pushHistory(nextSpec);
          const col = row.columns[0]!;
          openContextualElementPicker(
            { sectionId, rowId: row.id, colId: col.id, colIndex: 0 },
            'root',
            true,
          );
          return;
        }
      } catch {
        // Fallback to section-level picker below
      }
    }
    openContextualElementPicker({ sectionId }, 'root', true);
  }
  const handleSectionEdgeInsertRef = useRef(handleSectionEdgeInsert);
  handleSectionEdgeInsertRef.current = handleSectionEdgeInsert;

  const openContextualElementPickerRef = useRef(openContextualElementPicker);
  openContextualElementPickerRef.current = openContextualElementPicker;
  function directionalTarget(target: LpSelectionTarget): LpElementInsertTarget {
    const block = specRef.current.blocks.find((b) => b.id === target.blockId);
    if (block?.sectionPlacement) return { blockId: block.id };
    const field = target.field || String(target.element);
    return {
      blockId: target.blockId,
      slot: field === 'ctaLabel' ? 'cta' : field === 'submitLabel' ? 'submit' : field,
    };
  }
  function openDirectionalElement(target: LpSelectionTarget, _direction: LpElementDirection) {
    if (runtimeRowLayoutDisabled) return;
    directionalRowRef.current = null;
    try {
      const location = locateLpElement(specRef.current, directionalTarget(target));
      openContextualElementPicker(
        { sectionId: location.host.id, rowId: location.row.id, colId: location.col.id },
        'root',
        inspectorDesktop,
      );
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Chưa mở được danh sách phần tử.');
    }
  }
  function insertDirectionalElement(
    target: LpSelectionTarget,
    direction: LpElementDirection,
    kind: LpDirectionalElementKind,
  ) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chỉnh sửa Row/Column đang tạm khóa.');
      return;
    }
    try {
      const point = directionalTarget(target),
        current = specRef.current,
        location = locateLpElement(current, point);
      if (kind === 'row') {
        directionalRowRef.current = { target: point, direction };
        openContextualElementPicker(
          { sectionId: location.host.id, rowId: location.row.id, colId: location.col.id },
          'row-presets',
        );
        return;
      }
      let block: LandingPageBlock;
      if (kind === 'heading' || kind === 'paragraph')
        block = {
          ...defaultBlock('Benefits'),
          type: 'Benefits',
          headline: kind === 'heading' ? 'Tiêu đề mẫu nổi bật của bạn' : '',
          subheadline: kind === 'paragraph' ? LP_DEFAULT_SAMPLE_TEXT : '',
          items: [],
          spacing: 'none',
          ...(kind === 'paragraph' ? { style: { lpNewTextBox: '1' as const } } : {}),
        };
      else if (kind === 'button')
        block = {
          ...defaultBlock('CTA'),
          type: 'CTA',
          headline: '',
          subheadline: '',
          body: '',
          imageUrl: null,
          ctaLabel: 'Nhận tư vấn',
          ctaUrl: '#lead-form',
          spacing: 'none',
        };
      else if (kind === 'image')
        block = {
          ...defaultBlock('CTA'),
          type: 'CTA',
          headline: '',
          subheadline: '',
          body: '',
          ctaLabel: '',
          imageUrl: null,
          spacing: 'none',
          style: {
            lpBox: 'sq-solid',
            lpFrame: true,
            width: '100%',
            height: '220px',
            background: '#e2e8f0',
          },
        };
      else if (kind === 'video')
        block = {
          ...defaultBlock('Video'),
          type: 'Video',
          videoUrl: '',
          posterUrl: null,
          headline: 'Video',
          spacing: 'none',
        };
      else
        block = defaultBlock(
          kind === 'form'
            ? 'LeadForm'
            : kind === 'countdown'
              ? 'Countdown'
              : kind === 'gallery'
                ? 'Gallery'
                : 'Benefits',
        );
      const next = insertLpElementAdjacent(current, point, direction, block);
      pushHistory(sanitizeLandingPageDraftSpec(next));
      setInsertTarget(null);
      directionalRowRef.current = null;
      const isInsertedText = kind === 'heading' || kind === 'paragraph';
      const insertedTextField = kind === 'heading' ? 'headline' : 'subheadline';
      selectCanvas(
        {
          blockId: block.id,
          element:
            block.type === 'Benefits' ? (block.headline ? 'headline' : 'subheadline') : 'section',
          ...(isInsertedText ? { field: insertedTextField } : {}),
        },
        { keepAddPanel: !isInsertedText, skipScroll: true },
      );
      setSaveMsg('Đã chèn phần tử. Có thể hoàn tác bằng Ctrl+Z.');
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Chưa chèn được phần tử.');
    }
  }

  function appendRowToSection(
    sectionId: string,
    presetId: LpRowPresetId | LpRowLayoutDefinition,
    afterRowId?: string,
    parentColId?: string,
  ) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chế độ lưới mới đang tạm tắt.');
      return;
    }
    try {
      const current = specRef.current;
      const pending = directionalRowRef.current;
      if (pending) {
        const shape = typeof presetId === 'string' ? getLpRowPreset(presetId) : presetId;
        pushHistory(
          sanitizeLandingPageDraftSpec(
            insertLpRowAdjacent(current, pending.target, pending.direction, shape),
          ),
        );
        directionalRowRef.current = null;
        setInsertTarget(null);
        setSaveMsg('Đã áp dụng Row tại phần tử đang chọn.');
        return;
      }
      const edgePending = sectionEdgeRowRef.current;
      if (edgePending && edgePending.sectionId === sectionId && !afterRowId && !parentColId) {
        const isTop = edgePending.edge === 'top';
        const { blocks, row } = appendRowToSectionBlocks(current.blocks, sectionId, presetId, {
          anchor: { kind: 'end' },
          edge: isTop ? 'before' : 'after',
        });
        sectionEdgeRowRef.current = null;
        pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
        selectCanvas({ blockId: sectionId, element: 'section', rowId: row.id });
        setRowSelection({ sectionId, rowId: row.id });
        setInsertTarget(null);
        setSaveMsg(`Đã thêm Row (${row.columns.map((c) => c.spanDesktop).join('/')})`);
        return;
      }
      const host = current.blocks.find((b) => b.id === sectionId && !b.sectionPlacement);
      const afterRow =
        host && afterRowId ? readSectionLpRows(host).find((r) => r.id === afterRowId) : undefined;
      const effectiveParentColId = parentColId ?? afterRow?.parentColId;
      const { blocks, row } = appendRowToSectionBlocks(current.blocks, sectionId, presetId, {
        ...(afterRowId ? { afterRowId } : {}),
        ...(effectiveParentColId ? { parentColId: effectiveParentColId } : {}),
      });
      pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
      selectCanvas({ blockId: sectionId, element: 'section', rowId: row.id });
      setRowSelection({ sectionId, rowId: row.id });
      setInsertTarget(null);
      setSaveMsg(
        effectiveParentColId
          ? `Đã chia cột con (${row.columns.map((c) => c.spanDesktop).join('/')})`
          : `Đã thêm Row (${row.columns.map((c) => c.spanDesktop).join('/')})`,
      );
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Chưa tạo được Row.');
    }
  }

  function applyRowPreset(
    sectionId: string,
    rowId: string,
    presetId: LpRowPresetId | LpRowLayoutDefinition,
    confirmReduce = false,
  ) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chế độ lưới mới đang tạm tắt.');
      return;
    }
    try {
      const current = specRef.current;
      const blocks = applyRowPresetToSectionBlocks(current.blocks, sectionId, rowId, presetId, {
        confirmReduce,
      });
      pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
      setSaveMsg('Đã cập nhật bố cục Row');
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Chưa cập nhật được preset.');
    }
  }

  function updateRowConfig(
    sectionId: string,
    rowId: string,
    updater: (row: LpRowConfig) => LpRowConfig,
  ) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chỉnh sửa Row/Column đang tạm khóa, gồm cả khoảng cách và thiết kế.');
      return;
    }
    const current = specRef.current;
    const hostIdx = current.blocks.findIndex((b) => b.id === sectionId && !b.sectionPlacement);
    if (hostIdx < 0) return;
    const host = current.blocks[hostIdx]!;
    if (host.locked) {
      setSaveMsg('Section đang bị khóa.');
      return;
    }
    const rows = readSectionLpRows(host);
    const rIdx = rows.findIndex((r) => r.id === rowId);
    if (rIdx < 0) return;
    const targetRow = rows[rIdx]!;
    if (targetRow.parentColId) {
      const parentRow = rows.find((r) => r.columns.some((c) => c.id === targetRow.parentColId));
      if (parentRow && isLpRowPathLocked(host, parentRow.id, targetRow.parentColId)) {
        setSaveMsg('Cột hoặc hàng tổ tiên đang bị khóa.');
        return;
      }
    }
    const nextRows = rows.slice();
    nextRows[rIdx] = updater(targetRow);
    const nextBlocks = current.blocks.slice();
    nextBlocks[hostIdx] = writeSectionLpRows(host, nextRows);
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks: nextBlocks }));
  }

  function updateColumnConfig(
    sectionId: string,
    rowId: string,
    colId: string,
    updater: (col: LpRowColumnConfig) => LpRowColumnConfig,
  ) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chỉnh sửa Row/Column đang tạm khóa, gồm cả khoảng cách và thiết kế.');
      return;
    }
    const current = specRef.current;
    const host = current.blocks.find((b) => b.id === sectionId && !b.sectionPlacement);
    if (!host) return;
    if (isLpRowPathLocked(host, rowId)) {
      setSaveMsg('Row hoặc cột tổ tiên đang bị khóa.');
      return;
    }
    updateRowConfig(sectionId, rowId, (row) => ({
      ...row,
      columns: row.columns.map((c) => (c.id === colId ? updater(c) : c)),
    }));
  }

  function handleSetColumnSpan(
    sectionId: string,
    rowId: string,
    colId: string,
    span: number | undefined,
    vp: Viewport,
  ) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chế độ lưới mới đang tạm tắt.');
      return;
    }
    try {
      const current = specRef.current;
      const blocks = setRowColumnSpan(current.blocks, sectionId, rowId, colId, span, vp);
      pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Span cột không hợp lệ.');
    }
  }

  function handleAddColumnToRow(sectionId: string, rowId: string, _afterIndex?: number) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chế độ lưới mới đang tạm tắt.');
      return;
    }
    try {
      const current = specRef.current;
      const host = current.blocks.find((b) => b.id === sectionId);
      if (!host || isLpRowPathLocked(host, rowId)) throw new Error('Row đang bị khóa.');
      openContextualElementPicker({ sectionId, rowId }, 'row-presets');
      setLimitNewRowOffer(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể thêm cột.';
      setSaveMsg(msg);
      if (msg.includes('12 cột')) {
        setLimitNewRowOffer({ sectionId, rowId, message: msg });
      }
    }
  }

  function handleResizeRowColumns(
    sectionId: string,
    rowId: string,
    leftIdx: number,
    rightIdx: number,
    deltaSpan: number,
    commit: boolean,
  ) {
    if (runtimeRowLayoutDisabled) return;
    if (!commit) {
      if (!rowDragBaseSpecRef.current) {
        rowDragBaseSpecRef.current = JSON.parse(JSON.stringify(specRef.current)) as LandingPageSpec;
      }
      const base = rowDragBaseSpecRef.current;
      try {
        const blocks = resizeRowColumnPair(
          base.blocks,
          sectionId,
          rowId,
          leftIdx,
          rightIdx,
          deltaSpan,
          viewport,
        );
        const preview = { ...base, blocks };
        specRef.current = preview;
        setSpec(preview);
      } catch {
        /* ignore locked preview */
      }
      return;
    }
    const baseSpec = rowDragBaseSpecRef.current || specRef.current;
    rowDragBaseSpecRef.current = null;
    specRef.current = baseSpec;
    try {
      const blocks = resizeRowColumnPair(
        baseSpec.blocks,
        sectionId,
        rowId,
        leftIdx,
        rightIdx,
        deltaSpan,
        viewport,
      );
      pushHistory(sanitizeLandingPageDraftSpec({ ...baseSpec, blocks }));
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Không đổi được độ rộng cột.');
    }
  }

  function handleResizeRowColumnsCancel() {
    if (!rowDragBaseSpecRef.current) return;
    const base = rowDragBaseSpecRef.current;
    rowDragBaseSpecRef.current = null;
    specRef.current = base;
    setSpec(base);
  }

  function handleDuplicateRow(sectionId: string, rowId: string) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chỉnh sửa Row/Column đang tạm khóa.');
      return;
    }
    const current = specRef.current;
    const hostIdx = current.blocks.findIndex((b) => b.id === sectionId && !b.sectionPlacement);
    if (hostIdx < 0) return;
    const host = current.blocks[hostIdx]!;
    if (host.locked) {
      setSaveMsg('Section đang bị khóa.');
      return;
    }
    const rows = readSectionLpRows(host);
    const rIdx = rows.findIndex((r) => r.id === rowId);
    if (rIdx < 0) return;
    const srcRow = rows[rIdx]!;
    if (srcRow.parentColId) {
      const parentRow = rows.find((r) => r.columns.some((c) => c.id === srcRow.parentColId));
      if (parentRow && isLpRowPathLocked(host, parentRow.id, srcRow.parentColId)) {
        setSaveMsg('Cột hoặc hàng tổ tiên đang bị khóa.');
        return;
      }
    }
    const subtreeRows = getLpRowSubtree(rows, rowId);
    const subtreeRowIdSet = new Set(subtreeRows.map((r) => r.id));
    if (subtreeRows.some((r) => r.columns.some((c) => c.nativeSlots?.length))) {
      setSaveMsg('Nội dung gốc thuộc Section. Hãy dùng Nhân bản Section để tạo bản sao độc lập.');
      return;
    }
    const subtreeRowById = new Map(subtreeRows.map((r) => [r.id, r]));
    const rowChildren = current.blocks.filter(
      (b) =>
        b.sectionPlacement?.sectionId === sectionId &&
        Boolean(b.sectionPlacement.row?.id && subtreeRowIdSet.has(b.sectionPlacement.row.id)),
    );
    const limit = validateLandingPageBlocksLimit(current.blocks, rowChildren.length);
    if (!limit.ok) {
      setSaveMsg(limit.error || 'Vượt giới hạn 80 block.');
      return;
    }
    const usedRowIds = new Set<string>();
    const usedColIds = new Set<string>();
    for (const b of current.blocks) {
      if (b.sectionPlacement?.row?.id) usedRowIds.add(b.sectionPlacement.row.id);
      if (b.sectionPlacement?.row?.colId) usedColIds.add(b.sectionPlacement.row.colId);
      for (const r of readSectionLpRows(b)) {
        usedRowIds.add(r.id);
        for (const c of r.columns) usedColIds.add(c.id);
      }
    }
    const {
      lpRows: remappedRows,
      rowIdMap,
      colIdMap,
    } = remapLpRowsForClone(subtreeRows, usedRowIds, usedColIds);
    const clonedRow = remappedRows?.[0];
    if (!remappedRows?.length || !clonedRow) return;
    const clonedRowByOldId = new Map(subtreeRows.map((r, i) => [r.id, remappedRows[i]!]));
    // Clone siblings together so anchors (including nested form-field IDs)
    // resolve to their copies. External targets remain unchanged.
    const clonedSpec = rowChildren.length
      ? cloneLandingPageSpecWithNewIds({ ...current, blocks: rowChildren })
      : null;
    const clonedChildren = clonedSpec?.blocks || [];
    const childIdMap = new Map(rowChildren.map((child, i) => [child.id, clonedChildren[i]!.id]));
    for (const [index, child] of rowChildren.entries()) {
      for (const key of ['items', 'plans', 'fields']) {
        const originals = (child as unknown as Record<string, Array<{ id: string }>>)[key];
        const copies = (clonedChildren[index] as unknown as Record<string, Array<{ id: string }>>)[
          key
        ];
        if (Array.isArray(originals) && Array.isArray(copies))
          originals.forEach((item, i) => {
            if (copies[i]) childIdMap.set(item.id, copies[i]!.id);
          });
      }
    }
    for (const row of remappedRows) {
      if (row.anchor && row.anchor.kind !== 'end')
        row.anchor = {
          ...row.anchor,
          blockId: childIdMap.get(row.anchor.blockId) || row.anchor.blockId,
          ...(row.anchor.kind === 'field'
            ? {
                field: row.anchor.field
                  .split(/(:|\.)/)
                  .map((part, i) => (i > 0 ? childIdMap.get(part) || part : part))
                  .join(''),
              }
            : {}),
        };
    }
    const childCopies = clonedChildren.map((cCopy, i) => {
      const origChild = rowChildren[i]!;
      const origRowId = origChild.sectionPlacement!.row!.id;
      const origRow = subtreeRowById.get(origRowId) || srcRow;
      const mappedRow = clonedRowByOldId.get(origRowId) || clonedRow;
      const newRowId = rowIdMap.get(origRowId) || mappedRow.id;
      const oldP = cCopy.sectionPlacement!;
      const colIdx = resolveChildColumnIndex(origChild, origRow);
      const origColId = origChild.sectionPlacement?.row?.colId;
      const nextColId =
        (origColId ? colIdMap.get(origColId) : undefined) || mappedRow.columns[colIdx]?.id;
      cCopy.sectionPlacement = {
        ...oldP,
        row: { id: newRowId, c: colIdx, ...(nextColId ? { colId: nextColId } : {}) },
      };
      if ('ctaUrl' in cCopy && typeof cCopy.ctaUrl === 'string' && cCopy.ctaUrl.startsWith('#')) {
        const targetId = childIdMap.get(cCopy.ctaUrl.slice(1));
        if (targetId) cCopy.ctaUrl = `#${targetId}`;
      }
      return cCopy;
    });
    const lastSubtreeRowIdx = rows.reduce(
      (acc, r, i) => (subtreeRowIdSet.has(r.id) ? i : acc),
      rIdx,
    );
    const nextRows = rows.slice();
    nextRows.splice(lastSubtreeRowIdx + 1, 0, ...remappedRows);
    const nextBlocks = current.blocks.slice();
    nextBlocks[hostIdx] = writeSectionLpRows(host, nextRows);
    const newChildIds = new Set(childCopies.map((child) => child.id));
    const meta = { ...current.meta };
    for (const name of [
      'inlineTextStyles',
      'elementFreeLayouts',
      'elementHidden',
      'elementLocked',
      'responsiveInlineTextStyles',
      'fieldSources',
    ] as const) {
      const copied = Object.fromEntries(
        Object.entries(clonedSpec?.meta?.[name] || {}).filter(([key]) =>
          newChildIds.has(key.split(/::|\./)[0]!),
        ),
      );
      if (Object.keys(copied).length) Object.assign(meta, { [name]: { ...meta[name], ...copied } });
    }
    try {
      const groups = JSON.parse(String(host.style?.lpElementGroups || '[]'));
      const ownedGroups = Array.isArray(groups)
        ? groups.filter(
            (group) =>
              Array.isArray(group?.members) &&
              group.members.length > 1 &&
              group.members.every(
                (key: unknown) => typeof key === 'string' && childIdMap.has(key.split('::')[0]!),
              ),
          )
        : [];
      if (ownedGroups.length) {
        const clonedGroups = remapLandingPageCanvasReferences(
          { style: { lpElementGroups: JSON.stringify(ownedGroups) } },
          childIdMap,
        );
        nextBlocks[hostIdx] = {
          ...nextBlocks[hostIdx]!,
          style: {
            ...nextBlocks[hostIdx]!.style,
            lpElementGroups: JSON.stringify([
              ...groups,
              ...JSON.parse(clonedGroups.style.lpElementGroups),
            ]),
          },
        };
      }
    } catch {
      /* Malformed legacy groups remain ignored; content cloning still succeeds. */
    }
    const lastChildIdx = nextBlocks.reduce(
      (acc, b, i) =>
        b.sectionPlacement?.sectionId === sectionId &&
        Boolean(b.sectionPlacement.row?.id && subtreeRowIdSet.has(b.sectionPlacement.row.id))
          ? i
          : acc,
      hostIdx,
    );
    nextBlocks.splice(lastChildIdx + 1, 0, ...childCopies);
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks: nextBlocks, meta }));
    setRowSelection({ sectionId, rowId: clonedRow.id });
    setSaveMsg('Đã nhân bản Row');
  }

  function handleDeleteRow(sectionId: string, rowId: string) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chỉnh sửa Row/Column đang tạm khóa.');
      return;
    }
    const current = specRef.current;
    const hostIdx = current.blocks.findIndex((b) => b.id === sectionId && !b.sectionPlacement);
    if (hostIdx < 0) return;
    const host = current.blocks[hostIdx]!;
    const rows = readSectionLpRows(host);
    const row = rows.find((r) => r.id === rowId);
    if (!row) return;
    if (isLpRowPathLocked(host, rowId)) {
      setSaveMsg('Row hoặc cột tổ tiên đang bị khóa.');
      return;
    }
    const subtreeRows = getLpRowSubtree(rows, rowId);
    const removeRowIds = new Set(subtreeRows.map((r) => r.id));
    const removeColIds = new Set(subtreeRows.flatMap((r) => r.columns.map((c) => c.id)));
    const nextRows = rows.filter((r) => !removeRowIds.has(r.id));
    const removedNative = subtreeRows.flatMap((r) => r.columns.flatMap((c) => c.nativeSlots || []));
    const nextHost = writeSectionLpRows(markNativeSlotsRemoved(host, removedNative), nextRows);
    const withUpdatedHost = current.blocks.map((b, i) => (i === hostIdx ? nextHost : b));
    const orphanChildIds = withUpdatedHost
      .filter(
        (b) =>
          b.sectionPlacement?.sectionId === sectionId &&
          Boolean(b.sectionPlacement.row?.id && removeRowIds.has(b.sectionPlacement.row.id)),
      )
      .map((b) => b.id);
    const nextBlocks = orphanChildIds.length
      ? removeSectionElements(withUpdatedHost, orphanChildIds)
      : withUpdatedHost;
    pushHistory(
      sanitizeLandingPageDraftSpec(
        removeLandingPageBlockMetadata(
          { ...current, blocks: nextBlocks },
          sectionElementDeletionIds(current.blocks, orphanChildIds),
        ),
      ),
    );
    if (rowSelection && removeRowIds.has(rowSelection.rowId)) {
      const parentRow = row.parentColId
        ? nextRows.find((r) => r.columns.some((c) => c.id === row.parentColId))
        : undefined;
      if (parentRow && row.parentColId) {
        setRowSelection({ sectionId, rowId: parentRow.id, colId: row.parentColId });
      } else {
        setRowSelection(null);
        selectCanvas({ blockId: sectionId, element: 'section' });
      }
    }
    if (
      insertTarget &&
      ((insertTarget.rowId && removeRowIds.has(insertTarget.rowId)) ||
        (insertTarget.colId && removeColIds.has(insertTarget.colId)))
    ) {
      setInsertTarget(null);
    }
    setSaveMsg('Đã xóa Row');
  }

  function handleDeleteColumn(sectionId: string, rowId: string, colId: string) {
    if (runtimeRowLayoutDisabled) {
      setSaveMsg('Chỉnh sửa Row/Column đang tạm khóa.');
      return;
    }
    const current = specRef.current;
    const hostIdx = current.blocks.findIndex((b) => b.id === sectionId && !b.sectionPlacement);
    if (hostIdx < 0) return;
    const host = current.blocks[hostIdx]!;
    const rows = readSectionLpRows(host);
    const rIdx = rows.findIndex((r) => r.id === rowId);
    if (rIdx < 0) return;
    const row = rows[rIdx]!;
    const colIdx = row.columns.findIndex((c) => c.id === colId);
    if (colIdx < 0) return;
    if (isLpRowPathLocked(host, rowId, colId)) {
      setSaveMsg('Cột hoặc hàng tổ tiên đang bị khóa.');
      return;
    }
    if (row.columns.length <= 1) {
      setSaveMsg('Không thể xóa cột cuối cùng của Row.');
      return;
    }
    const descendantRows = getLpColumnSubtreeRows(rows, colId);
    const removedNative = [
      ...(row.columns[colIdx]!.nativeSlots || []),
      ...descendantRows.flatMap((r) => r.columns.flatMap((c) => c.nativeSlots || [])),
    ];
    const removeRowIds = new Set(descendantRows.map((r) => r.id));
    const removeColIds = new Set([
      colId,
      ...descendantRows.flatMap((r) => r.columns.map((c) => c.id)),
    ]);
    const nextCols = row.columns.filter((c) => c.id !== colId);
    const nextRow: LpRowConfig = {
      ...row,
      ...(row.mode === 'equal' ? { equalCount: nextCols.length } : {}),
      columns: nextCols,
    };
    const nextRows = rows
      .map((r, i) => (i === rIdx ? nextRow : r))
      .filter((r) => !removeRowIds.has(r.id));
    const removingIds = current.blocks
      .filter((b) => {
        if (b.sectionPlacement?.sectionId !== sectionId) return false;
        const bRowId = b.sectionPlacement.row?.id;
        if (!bRowId) return false;
        if (removeRowIds.has(bRowId)) return true;
        if (bRowId !== rowId) return false;
        return resolveChildColumnIndex(b, row) === colIdx;
      })
      .map((b) => b.id);
    const shifted = current.blocks.map((b, i) => {
      if (i === hostIdx)
        return writeSectionLpRows(markNativeSlotsRemoved(host, removedNative), nextRows);
      const p = b.sectionPlacement;
      if (!p || p.sectionId !== sectionId || p.row?.id !== rowId) return b;
      const curIdx = resolveChildColumnIndex(b, row);
      if (curIdx > colIdx) {
        return {
          ...b,
          sectionPlacement: {
            ...p,
            row: { id: rowId, c: curIdx - 1, ...(p.row!.colId ? { colId: p.row!.colId } : {}) },
          },
        };
      }
      return b;
    });
    const nextBlocks = removingIds.length ? removeSectionElements(shifted, removingIds) : shifted;
    pushHistory(
      sanitizeLandingPageDraftSpec(
        removeLandingPageBlockMetadata(
          { ...current, blocks: nextBlocks },
          sectionElementDeletionIds(current.blocks, removingIds),
        ),
      ),
    );
    if (
      rowSelection &&
      (rowSelection.colId === colId || (rowSelection.rowId && removeRowIds.has(rowSelection.rowId)))
    ) {
      setRowSelection({ sectionId, rowId });
    }
    if (
      insertTarget &&
      ((insertTarget.colId && removeColIds.has(insertTarget.colId)) ||
        (insertTarget.rowId && removeRowIds.has(insertTarget.rowId)))
    ) {
      setInsertTarget(null);
    }
    setSaveMsg('Đã xóa cột');
  }

  function handleMoveElementToTarget(
    elementId: string,
    target: { sectionId: string; rowId?: string; colId?: string; colIndex?: number },
  ) {
    const current = specRef.current;
    const el = current.blocks.find((b) => b.id === elementId);
    const targetHost = current.blocks.find((b) => b.id === target.sectionId && !b.sectionPlacement);
    if (!el || !targetHost || target.sectionId === elementId) return;
    // Re-read source ancestors from the live draft; a previously opened menu
    // must not bypass a lock applied after selection.
    const sourceHost = el.sectionPlacement
      ? current.blocks.find((b) => b.id === el.sectionPlacement!.sectionId && !b.sectionPlacement)
      : undefined;
    const sourceRow =
      sourceHost && el.sectionPlacement?.row
        ? readSectionLpRows(sourceHost).find((r) => r.id === el.sectionPlacement!.row!.id)
        : undefined;
    const sourceCol = sourceRow
      ? sourceRow.columns[resolveChildColumnIndex(el, sourceRow)]
      : undefined;
    if (
      sourceHost?.locked ||
      (sourceHost && sourceRow && isLpRowPathLocked(sourceHost, sourceRow.id, sourceCol?.id))
    ) {
      setSaveMsg('Section, Row hoặc Cột nguồn đang bị khóa.');
      return;
    }
    if (el.locked || targetHost.locked) {
      setSaveMsg('Element hoặc Section đích đang bị khóa.');
      return;
    }
    let rowRef: { id: string; c: number; colId?: string } | undefined;
    let anchor: NonNullable<LandingPageBlock['sectionPlacement']>['anchor'] = { kind: 'end' };
    let edge: 'before' | 'after' = 'after';
    if (target.rowId) {
      const targetRow = readSectionLpRows(targetHost).find((r) => r.id === target.rowId);
      if (!targetRow) {
        setSaveMsg('Row đích đang bị khóa hoặc không tồn tại.');
        return;
      }
      const cIdx = target.colId
        ? targetRow.columns.findIndex((c) => c.id === target.colId)
        : (target.colIndex ?? 0);
      if (cIdx < 0 || !targetRow.columns[cIdx]) return;
      if (isLpRowPathLocked(targetHost, targetRow.id, targetRow.columns[cIdx]!.id)) {
        setSaveMsg('Row hoặc Cột đích đang bị khóa.');
        return;
      }
      anchor = targetRow.anchor || { kind: 'end' };
      edge = targetRow.edge || 'after';
      rowRef = { id: targetRow.id, c: cIdx, colId: targetRow.columns[cIdx]!.id };
    }
    const cleanEl = { ...el } as Partial<LandingPageBlock>;
    delete cleanEl.freeLayout;
    delete cleanEl.responsiveFreeLayout;
    delete cleanEl.positionMode;
    const nextEl: LandingPageBlock = {
      ...(cleanEl as LandingPageBlock),
      spacing: 'none',
      sectionPlacement: {
        sectionId: targetHost.id,
        anchor,
        edge,
        ...(rowRef ? { row: rowRef } : {}),
      },
    };
    const nextBlocks = current.blocks.map((b) => (b.id === elementId ? nextEl : b));
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks: nextBlocks }));
    setSaveMsg('Đã di chuyển phần tử');
  }

  function applyNestedBlockField(
    current: LandingPageSpec,
    blockId: string,
    field: string,
    value: string,
  ): LandingPageSpec {
    return {
      ...current,
      blocks: current.blocks.map((b) => {
        if (b.id !== blockId) return b;
        if (
          field === 'headline' ||
          field === 'subheadline' ||
          field === 'body' ||
          field === 'ctaLabel'
        ) {
          return { ...b, [field]: value } as LandingPageBlock;
        }
        const trustM = /^trustPoint:(\d+)$/.exec(field);
        if (trustM) {
          const idx = Number(trustM[1]);
          const fallback = ['Tư vấn rõ ràng', 'Phản hồi nhanh', 'Cam kết minh bạch'];
          const existing =
            'trustPoints' in b && Array.isArray((b as { trustPoints?: string[] }).trustPoints)
              ? (b as { trustPoints: string[] }).trustPoints
              : null;
          const prev = existing && existing.length > 0 ? [...existing] : [...fallback];
          while (prev.length <= idx) prev.push(fallback[prev.length] || '');
          prev[idx] = value;
          return { ...b, trustPoints: prev } as LandingPageBlock;
        }
        const itemM =
          /^(itemTitle|itemDesc|itemQuestion|itemAnswer|itemQuote|itemAuthor):(.+)$/.exec(field);
        if (itemM && 'items' in b && Array.isArray((b as { items?: unknown[] }).items)) {
          const kind = itemM[1];
          const itemId = itemM[2];
          const key =
            kind === 'itemTitle'
              ? 'title'
              : kind === 'itemDesc'
                ? 'description'
                : kind === 'itemQuestion'
                  ? 'question'
                  : kind === 'itemAnswer'
                    ? 'answer'
                    : kind === 'itemQuote'
                      ? 'quote'
                      : 'author';
          const items = (b as { items: Array<Record<string, unknown>> }).items.map((row) =>
            row.id === itemId ? { ...row, [key]: value } : row,
          );
          return { ...b, items } as LandingPageBlock;
        }
        const planM = /^(planName|planPrice|planCta):(.+)$/.exec(field);
        if (planM && 'plans' in b && Array.isArray((b as { plans?: unknown[] }).plans)) {
          const kind = planM[1];
          const planId = planM[2];
          const key = kind === 'planName' ? 'name' : kind === 'planPrice' ? 'price' : 'ctaLabel';
          const plans = (b as { plans: Array<Record<string, unknown>> }).plans.map((row) =>
            row.id === planId ? { ...row, [key]: value } : row,
          );
          return { ...b, plans } as LandingPageBlock;
        }
        const fieldM = /^fieldLabel:(.+)$/.exec(field);
        if (fieldM && 'fields' in b && Array.isArray((b as { fields?: unknown[] }).fields)) {
          const fid = fieldM[1];
          const fields = (b as { fields: Array<Record<string, unknown>> }).fields.map((row) =>
            row.id === fid ? { ...row, label: value } : row,
          );
          return { ...b, fields } as LandingPageBlock;
        }
        const optM = /^fieldOption:(.+):(\d+)$/.exec(field);
        if (optM && 'fields' in b && Array.isArray((b as { fields?: unknown[] }).fields)) {
          const fid = optM[1];
          const idx = Number(optM[2]);
          const fields = (b as { fields: Array<Record<string, unknown>> }).fields.map((row) => {
            if (row.id !== fid) return row;
            const options = Array.isArray(row.options) ? [...(row.options as string[])] : [];
            if (idx >= 0 && idx < options.length) options[idx] = value;
            return { ...row, options };
          });
          return { ...b, fields } as LandingPageBlock;
        }
        return { ...b, [field]: value } as LandingPageBlock;
      }),
    };
  }

  function updateBlockFieldLive(id: string, field: string, value: string) {
    if (!guardSectionUnlocked(id)) return;
    const current = specRef.current;
    if (!inlineHistStarted.current) {
      historyRef.current.push(cloneSpec(current));
      if (historyRef.current.length > 50) historyRef.current.shift();
      futureRef.current = [];
      inlineHistStarted.current = true;
      setHistoryNav({ undo: true, redo: false });
    }
    const next = applyNestedBlockField(current, id, field, value);
    const marked = markLandingPageUserEdits(next, [`${id}.${field}`]);
    revisionRef.current += 1;
    specRef.current = marked;
    startTransition(() => setSpec(marked));
    dirtyRef.current = true;
    setSessionEdited(true);
    setSessionPublished(false);
  }

  function updateBlockFieldCommit(id: string, field: string, value: string) {
    if (!guardSectionUnlocked(id)) return;
    const current = specRef.current;
    const next = applyNestedBlockField(current, id, field, value);
    // Focus + blur on unchanged text must not push a no-op snapshot or clear Redo stack.
    let blocksUnchanged = false;
    try {
      blocksUnchanged = JSON.stringify(current.blocks) === JSON.stringify(next.blocks);
    } catch {
      blocksUnchanged = false;
    }
    if (!inlineHistStarted.current && blocksUnchanged) {
      inlineHistStarted.current = false;
      return;
    }
    // History snapshot already taken at first live keystroke (if any).
    if (!inlineHistStarted.current) {
      historyRef.current.push(cloneSpec(current));
      if (historyRef.current.length > 50) historyRef.current.shift();
      futureRef.current = [];
      setHistoryNav({ undo: true, redo: false });
    }
    inlineHistStarted.current = false;
    const marked = markLandingPageUserEdits(next, [`${id}.${field}`]);
    revisionRef.current += 1;
    specRef.current = marked;
    setSpec(marked);
    dirtyRef.current = true;
    setSessionEdited(true);
    setSessionPublished(false);
  }

  function elementStyleKey(blockId: string, field: string) {
    return `${blockId}::${field}`;
  }

  function patchInlineTextStyle(
    blockId: string,
    field: string,
    patch: Partial<LandingPageInlineTextStyle>,
  ) {
    if (!guardSectionUnlocked(blockId)) return;
    const key = elementStyleKey(blockId, field);
    const current = specRef.current;
    const meta = (current.meta && typeof current.meta === 'object' ? current.meta : {}) as {
      inlineTextStyles?: Record<string, LandingPageInlineTextStyle>;
      responsiveInlineTextStyles?: Record<
        string,
        Partial<Record<Viewport, LandingPageInlineTextStyle>>
      >;
    };
    const prevMap = meta.inlineTextStyles || {};
    const prev = { ...(prevMap[key] || {}) };
    const merged = { ...prev, ...patch } as LandingPageInlineTextStyle & Record<string, unknown>;
    // Solid color from toolbar must remove gradient text-fill leftovers.
    if (typeof patch.color === 'string' && patch.color) {
      delete merged.backgroundImage;
      delete merged.backgroundClip;
      delete merged.webkitTextFillColor;
    }
    for (const k of Object.keys(patch)) {
      if ((patch as Record<string, unknown>)[k] === undefined) delete merged[k];
    }
    if ('box' in patch) {
      const normalizedBox = normalizeItemBoxChrome(merged.box);
      if (normalizedBox) merged.box = normalizedBox;
      else delete merged.box;
    }
    const prevRespMap = meta.responsiveInlineTextStyles || {};
    const prevViewport = prevRespMap[key] || {};
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          meta: {
            ...(current.meta || {}),
            inlineTextStyles: {
              ...prevMap,
              [key]: merged,
            },
            responsiveInlineTextStyles: {
              ...prevRespMap,
              [key]: {
                ...prevViewport,
                [viewport]: merged,
              },
            },
          },
        },
        [`${key}.style`],
      ),
    );
  }

  function toggleElementHidden(blockId: string, field: string) {
    if (!guardSectionUnlocked(blockId, 'Section đang khóa — mở khóa trước khi ẩn/hiện phần tử'))
      return;
    const key = elementStyleKey(blockId, field);
    const current = specRef.current;
    const prev =
      (current.meta as { elementHidden?: Record<string, boolean> } | undefined)?.elementHidden ||
      {};
    const nextHidden = !prev[key];
    const nextMap = { ...prev };
    if (nextHidden) nextMap[key] = true;
    else delete nextMap[key];
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          meta: {
            ...(current.meta || {}),
            elementHidden: nextMap,
          },
        },
        [`${key}.hidden`],
      ),
    );
    setSaveMsg(nextHidden ? 'Đã ẩn phần tử' : 'Đã hiện phần tử');
  }

  /**
   * Keyboard Delete on a nested canvas element (trust icon, text, box chrome…).
   * Never escalates to deleting the parent Hero/section.
   */
  function hideCanvasElements(targets: LpSelectionTarget[]) {
    if (!targets.length) return;
    const current = specRef.current;
    const prev =
      (current.meta as { elementHidden?: Record<string, boolean> } | undefined)?.elementHidden ||
      {};
    const nextMap = { ...prev };
    const editKeys: string[] = [];
    for (const t of targets) {
      if (!guardSectionUnlocked(t.blockId, 'Section đang khóa — mở khóa trước khi xóa phần tử')) {
        continue;
      }
      const fieldOrEl = t.field || t.element;
      // A nested field (countdown kicker, form headline, …) stays a field even when
      // elementFromField falls back to 'section'. Only a bare section selection is skipped.
      if (!fieldOrEl || (!t.field && isSectionLevelElement(t.element))) continue;
      const key = elementStyleKey(t.blockId, fieldOrEl);
      nextMap[key] = true;
      editKeys.push(`${key}.hidden`);
    }
    if (!editKeys.length) return;
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          meta: {
            ...(current.meta || {}),
            elementHidden: nextMap,
          },
        },
        editKeys,
      ),
    );
    setSaveMsg(editKeys.length === 1 ? 'Đã xóa phần tử' : `Đã xóa ${editKeys.length} phần tử`);
  }

  function toggleElementLock(blockId: string, field: string) {
    const key = elementStyleKey(blockId, field);
    const current = specRef.current;
    const prev =
      (current.meta as { elementLocked?: Record<string, boolean> } | undefined)?.elementLocked ||
      {};
    const nextLocked = !prev[key];
    const nextMap = { ...prev };
    if (nextLocked) nextMap[key] = true;
    else delete nextMap[key];
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          meta: {
            ...(current.meta || {}),
            elementLocked: nextMap,
          },
        },
        [`${key}.locked`],
      ),
    );
    setSaveMsg(nextLocked ? 'Đã khóa phần tử' : 'Đã mở khóa phần tử');
  }

  // Legacy v1 had no owner. Keep it untouched; never expose it to another tenant.
  const LP_SAVED_BLOCKS_LS = templateContentUser.data?.organizationId
    ? `mkspa.lpSavedBlocks.v2:${templateContentUser.data.organizationId}`
    : null;

  function saveTargetToSavedLibrary(target: LpSelectionTarget) {
    const blockId = target.blockId;
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    if (isSectionLevelElement(target.element) || target.element === 'form') {
      try {
        if (!LP_SAVED_BLOCKS_LS) throw new Error('Tài khoản chưa sẵn sàng.');
        const selectedIds = new Set([blockId]);
        // A Section owns inserted content even when that content sits several
        // Rows/Columns deep. Save the complete ownership closure, not only its shell.
        let changed = true;
        while (changed) {
          changed = false;
          for (const candidate of specRef.current.blocks) {
            if (
              candidate.sectionPlacement &&
              selectedIds.has(candidate.sectionPlacement.sectionId) &&
              !selectedIds.has(candidate.id)
            ) {
              selectedIds.add(candidate.id);
              changed = true;
            }
          }
        }
        if (
          specRef.current.meta?.htmlSource &&
          (!specRef.current.meta.htmlSections?.length ||
            specRef.current.meta.htmlSections.some((section) => selectedIds.has(section.blockId)))
        ) {
          setSaveMsg('Khối HTML chưa hỗ trợ lưu và dùng lại trong thư viện cục bộ.');
          return;
        }
        const snapshot = cloneSpec(specRef.current);
        snapshot.blocks = [
          snapshot.blocks.find((candidate) => candidate.id === blockId)!,
          ...snapshot.blocks.filter(
            (candidate) => candidate.id !== blockId && selectedIds.has(candidate.id),
          ),
        ];
        const clone = snapshot.blocks[0]!;
        // A saved nested block becomes an independent reusable root.
        delete clone.sectionPlacement;
        delete snapshot.chatbot;
        if (snapshot.meta) {
          const meta = snapshot.meta as Record<string, unknown>;
          for (const name of [
            'inlineTextStyles',
            'elementFreeLayouts',
            'elementHidden',
            'elementLocked',
            'responsiveInlineTextStyles',
            'fieldSources',
          ]) {
            const values = meta[name];
            if (values && typeof values === 'object' && !Array.isArray(values)) {
              meta[name] = Object.fromEntries(
                Object.entries(values).filter(([key]) => selectedIds.has(key.split(/::|\./)[0]!)),
              );
            }
          }
          delete meta.clientRevision;
          delete meta.lastAutosaveRequestId;
          delete meta.lastAutosaveRequestHash;
          delete meta.rowLayoutDisabled;
          if (Array.isArray(snapshot.meta.htmlSections)) {
            snapshot.meta.htmlSections = snapshot.meta.htmlSections.filter((section) =>
              selectedIds.has(section.blockId),
            );
            if (snapshot.meta.htmlSections.length && snapshot.meta.htmlSource) {
              snapshot.meta.htmlSource = replaceHtmlBody(
                snapshot.meta.htmlSource,
                snapshot.meta.htmlSections.map((section) => section.html).join('\n'),
              );
            } else {
              delete snapshot.meta.htmlSections;
              delete snapshot.meta.htmlSource;
            }
          }
        }
        const raw = localStorage.getItem(LP_SAVED_BLOCKS_LS);
        const list = raw ? (JSON.parse(raw) as unknown[]) : [];
        const rec = block as Record<string, unknown>;
        const label =
          (typeof rec.headline === 'string' && rec.headline.trim()) ||
          (typeof rec.ctaLabel === 'string' && rec.ctaLabel.trim()) ||
          block.type ||
          'Section';
        const next = [
          {
            id: `sb-${Date.now()}`,
            label: String(label).slice(0, 64),
            block: clone,
            spec: snapshot,
            savedAt: new Date().toISOString(),
          },
          ...(Array.isArray(list) ? list : []),
        ].slice(0, 40);
        localStorage.setItem(LP_SAVED_BLOCKS_LS, JSON.stringify(next));
        setSaveMsg('Đã lưu cục bộ. Mở Thư viện Section → Khối đã lưu để dùng lại.');
      } catch {
        setSaveMsg('Lưu khối thất bại');
      }
      return;
    }
    const field =
      target.field ||
      (target.element === 'cta' ? 'ctaLabel' : target.element === 'headline' ? 'headline' : null);
    if (field) {
      saveTextAsset(blockId, field);
      return;
    }
    setSaveMsg('Chọn phần tử có nội dung để lưu');
  }

  function duplicateToolbarTarget(target: LpSelectionTarget) {
    const norm = normalizeLpSelectionTarget(target);
    if (isSectionLevelElement(norm.element) || norm.element === 'form') {
      dupBlock(norm.blockId);
      return;
    }
    if (typeof norm.element === 'string' && norm.element.startsWith('item:')) {
      dupItem(norm.blockId, norm.element.slice(5));
      return;
    }
    const block = specRef.current.blocks.find((b) => b.id === norm.blockId);
    if (block && isFloatingTextLayerBlock(block)) {
      dupBlock(norm.blockId, norm.element);
      return;
    }
    if (block?.type === 'CTA') {
      const b = block as LandingPageBlock & {
        headline?: string;
        subheadline?: string;
        body?: string;
      };
      const buttonOnly =
        !(b.headline || '').trim() && !(b.subheadline || '').trim() && !(b.body || '').trim();
      if (buttonOnly) {
        dupBlock(norm.blockId, 'cta');
        return;
      }
    }
    dupBlock(norm.blockId, norm.element);
  }

  function removeItem(blockId: string, itemId: string) {
    if (!guardSectionUnlocked(blockId, 'Section đang khóa — mở khóa trước khi xóa')) return;
    const block = specRef.current.blocks.find((b) => b.id === blockId) as
      | (LandingPageBlock & {
          items?: Array<Record<string, unknown> & { id: string }>;
          plans?: Array<Record<string, unknown> & { id: string }>;
        })
      | undefined;
    if (!block) return;
    if (Array.isArray(block.items) && block.items.some((it) => it.id === itemId)) {
      const items = block.items.filter((it) => it.id !== itemId);
      pushHistory(
        sanitizeLandingPageDraftSpec(
          markLandingPageUserEdits(
            {
              ...specRef.current,
              blocks: specRef.current.blocks.map((b) =>
                b.id === blockId ? ({ ...b, items } as LandingPageBlock) : b,
              ),
            },
            [`${blockId}.items`],
          ),
        ),
      );
      deselectCanvas();
      setSaveMsg('Đã xóa phần tử');
      return;
    }
    if (Array.isArray(block.plans) && block.plans.some((it) => it.id === itemId)) {
      const plans = block.plans.filter((it) => it.id !== itemId);
      pushHistory(
        sanitizeLandingPageDraftSpec(
          markLandingPageUserEdits(
            {
              ...specRef.current,
              blocks: specRef.current.blocks.map((b) =>
                b.id === blockId ? ({ ...b, plans } as LandingPageBlock) : b,
              ),
            },
            [`${blockId}.plans`],
          ),
        ),
      );
      deselectCanvas();
      setSaveMsg('Đã xóa phần tử');
    }
  }

  function deleteToolbarTarget(target: LpSelectionTarget) {
    const norm = normalizeLpSelectionTarget(target);
    const block = specRef.current.blocks.find((b) => b.id === norm.blockId);
    if (!block) return;
    if (typeof norm.element === 'string' && norm.element.startsWith('item:')) {
      removeItem(norm.blockId, norm.element.slice(5));
      return;
    }
    const rec = block as LandingPageBlock & {
      headline?: string;
      subheadline?: string;
      body?: string;
    };
    const buttonOnlyCta =
      block.type === 'CTA' &&
      !(rec.headline || '').trim() &&
      !(rec.subheadline || '').trim() &&
      !(rec.body || '').trim();
    // Paragraph / title text layers and section-inserted elements are their own
    // blocks — hiding a field leaves a ghost box and the original copy.
    if (isFloatingTextLayerBlock(block) || buttonOnlyCta || norm.element === 'form') {
      removeBlock(norm.blockId);
      return;
    }
    // Nested text such as the countdown kicker is stored with element 'section'
    // because elementFromField does not know that field. Hide the text only.
    if (norm.field || !isSectionLevelElement(norm.element)) {
      hideCanvasElements([norm]);
      deselectCanvas();
      return;
    }
    removeBlock(norm.blockId);
  }

  function saveTextAsset(blockId: string, field: string) {
    const current = specRef.current;
    const key = elementStyleKey(blockId, field);
    const map =
      (
        specRef.current.meta as
          { inlineTextStyles?: Record<string, LandingPageInlineTextStyle> } | undefined
      )?.inlineTextStyles || {};
    const style = map[key];
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block || !style) {
      setSaveMsg('Không có thiết kế để lưu');
      return;
    }
    const text = readContextFieldValue(block, field);
    if (!text.trim()) {
      setSaveMsg('Chọn văn bản có nội dung để lưu.');
      return;
    }
    // Reuse the existing native text-layer schema; never truncate an asset
    // silently to fit its headline/subheadline field.
    if (text.length > 400) {
      setSaveMsg('Lưu văn bản thất bại: tài sản văn bản hiện hỗ trợ tối đa 400 ký tự.');
      return;
    }
    try {
      if (!LP_SAVED_BLOCKS_LS) throw new Error('Tài khoản chưa sẵn sàng.');
      const raw = localStorage.getItem(LP_SAVED_BLOCKS_LS);
      const list: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) throw new Error('Dữ liệu thư viện không hợp lệ.');
      const id = uid('txt');
      const assetField = field === 'headline' && text.length <= 200 ? 'headline' : 'subheadline';
      const assetKey = `${id}::${assetField}`;
      const asset: LandingPageBlock = {
        id,
        type: 'Benefits',
        enabled: true,
        spacing: 'none',
        headline: assetField === 'headline' ? text : '',
        subheadline: assetField === 'subheadline' ? text : '',
        items: [],
      };
      const responsive = current.meta?.responsiveInlineTextStyles?.[key];
      const snapshot = sanitizeLandingPageDraftSpec({
        ...createEmptyLandingPageSpec(current.theme),
        blocks: [asset],
        meta: {
          inlineTextStyles: { [assetKey]: structuredClone(style) },
          ...(responsive
            ? { responsiveInlineTextStyles: { [assetKey]: structuredClone(responsive) } }
            : {}),
        },
      });
      const next = [
        {
          id: `text-${id}`,
          kind: 'text',
          label: text.slice(0, 64),
          block: snapshot.blocks[0],
          spec: snapshot,
          savedAt: new Date().toISOString(),
        },
        ...list,
      ].slice(0, 40);
      localStorage.setItem(LP_SAVED_BLOCKS_LS, JSON.stringify(next));
      setSaveMsg('Đã lưu văn bản cục bộ. Mở Thư viện Section → Khối đã lưu để dùng lại.');
    } catch {
      setSaveMsg('Lưu văn bản thất bại. Kiểm tra bộ nhớ trình duyệt và thử lại.');
    }
  }

  function syncDesignFromMobile(blockId: string, field: string) {
    const key = elementStyleKey(blockId, field);
    const mobile = (
      specRef.current.meta as
        | {
            responsiveInlineTextStyles?: Record<
              string,
              Partial<Record<Viewport, LandingPageInlineTextStyle>>
            >;
          }
        | undefined
    )?.responsiveInlineTextStyles?.[key]?.mobile;
    if (!mobile || !Object.keys(mobile).length) {
      setSaveMsg('Không có thiết kế Mobile cho phần tử này');
      return;
    }
    patchInlineTextStyle(blockId, field, mobile);
    setSaveMsg('Đã đồng bộ từ Mobile');
  }

  function openTextAiPrompt(blockId: string, field: string, anchorRect: DOMRect) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const element = elementKeyForField(field);
    const ctx = resolveInspectorContext(block, element);
    const { field: resolvedField, fieldKind } = resolveFieldForContext(block, element, ctx.kind);
    const useField = field || resolvedField;
    const rec = block as unknown as Record<string, unknown>;
    const current = typeof rec[useField] === 'string' ? String(rec[useField]) : '';
    setTextAiPopover({
      x: Math.min(
        anchorRect.right + 8,
        (typeof window !== 'undefined' ? window.innerWidth : 1200) - 320,
      ),
      y: anchorRect.top,
      blockId,
      field: useField,
      fieldKind,
      blockType: block.type,
      mode: ctx.kind === 'button' ? 'cta' : 'quick',
      current,
    });
  }

  function focusInspectorAi(blockId: string) {
    selectCanvas({ blockId: blockId, element: 'section' });
    requestAnimationFrame(() => {
      const safeId = blockId.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const root = inspectorPanelRef.current?.querySelector(
        `[data-inspector-block-id="${safeId}"]`,
      );
      const btn = root?.querySelector('[data-lp-inline-ai-trigger]') as HTMLButtonElement | null;
      btn?.click();
    });
  }

  function currentCanvasTargets(): LpSelectionTarget[] {
    return canvasSelectionRef.current.ids
      .map(parseLpSelectionKey)
      .filter((t): t is LpSelectionTarget => Boolean(t))
      .map(normalizeLpSelectionTarget);
  }
  function contextSelectTarget(
    blockId: string,
    element: LandingPageCanvasElementKey,
    field?: string,
  ) {
    const target = normalizeLpSelectionTarget({ blockId, element, field });
    const node = findCanvasTargetNode(target),
      box = selectionBox(node);
    setContextBoxTargets(box ? collectBoxTargets(specRef.current, box) : []);
    if (!canvasSelectionRef.current.ids.some((key) => lpSelectionKeyMatches(key, target)))
      selectCanvas(target);
    if (inspectorDesktop) setInspectorPanelOpen(true);
  }
  function selectAllInContextBox() {
    const keys = contextBoxTargets.map(targetKey);
    if (keys.length < 2) return;
    setCanvasSelection({ ids: keys, primaryId: keys[0] || null });
    setInspectorPanelOpen(true);
    setInspectorRailSurface('element');
  }
  function groupCanvasSelection() {
    const targets = currentCanvasTargets(),
      current = specRef.current;
    if (!canGroupTargets(current, targets)) return;
    const box = selectionBox(findCanvasTargetNode(targets[0]!));
    const identity = box && boxIdentity(box);
    if (!identity) return;
    const members = targets.map(targetKey);
    const groups = readCanvasGroups(current).filter(
      (g) => !g.members.some((key) => members.includes(key)),
    );
    groups.push({ id: uid('group'), ...identity, members });
    pushHistory(
      markLandingPageUserEdits(writeCanvasGroups(current, groups), [
        `${identity.ownerId}.style.lpElementGroups`,
      ]),
    );
    setCanvasSelection({ ids: members, primaryId: members[0] || null });
    setSaveMsg('Đã nhóm phần tử');
  }
  function ungroupCanvasSelection() {
    const current = specRef.current,
      keys = currentCanvasTargets().map(targetKey),
      group = groupForSelection(current, keys);
    if (!group || currentCanvasTargets().some((t) => targetIsLocked(current, t))) return;
    pushHistory(
      markLandingPageUserEdits(
        writeCanvasGroups(
          current,
          readCanvasGroups(current).filter((g) => g.id !== group.id),
        ),
        [`${group.ownerId}.style.lpElementGroups`],
      ),
    );
    setSaveMsg('Đã bỏ nhóm');
  }
  function commitCanvasSelectionMove(moves: CanvasMove[]) {
    if (!moves.length || moves.some((move) => targetIsLocked(specRef.current, move.target))) return;
    let edited = specRef.current;
    for (const move of moves) {
      const node = findCanvasTargetNode(move.target),
        rawField = node?.getAttribute('data-lp-free-id')?.split('::').slice(1).join('::'),
        field = rawField || (isSectionLevelElement(move.target.element) ? '__section' : '');
      if (field) edited = prepareFlowEdit(edited, move.target.blockId, field);
    }
    pushHistory(
      markLandingPageUserEdits(
        applyCanvasMoves(edited, moves),
        moves.map((move) => `${targetKey(move.target)}.freeLayout`),
      ),
    );
  }
  function moveCanvasSelectionBy(dx: number, dy: number) {
    const targets = currentCanvasTargets(),
      rect = selectionRect(targets);
    const first = targets[0]! && findCanvasTargetNode(targets[0]!),
      box = selectionBox(first);
    if (!rect || !first || !box) return;
    const bounds = box.getBoundingClientRect(),
      scale = readCanvasPointerScale(first);
    let x = Math.min(
      Math.max(0, bounds.right - rect.right),
      Math.max(Math.min(0, bounds.left - rect.left), dx * scale),
    );
    let y = Math.min(
      Math.max(0, bounds.bottom - rect.bottom),
      Math.max(Math.min(0, bounds.top - rect.top), dy * scale),
    );
    for (const target of targets) {
      const limit = canvasMoveLimits(specRef.current, target),
        scale = readCanvasPointerScale(findCanvasTargetNode(target));
      x = Math.max(limit.minX * scale, Math.min(limit.maxX * scale, x));
      y = Math.max(limit.minY * scale, Math.min(limit.maxY * scale, y));
    }
    const members = targets
      .map((t) => findCanvasTargetNode(t))
      .filter((n): n is HTMLElement => Boolean(n));
    const safe = protectFreeRect(
      first,
      rect,
      { ...rect, left: rect.left + x, top: rect.top + y },
      { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
      new DOMRect(0, 0, 0, 0),
      1,
      members,
    );
    x = safe.left - rect.left;
    y = safe.top - rect.top;
    if (Math.abs(x) < 0.01 && Math.abs(y) < 0.01) return;
    commitCanvasSelectionMove(
      targets.map((target) => {
        const s = readCanvasPointerScale(findCanvasTargetNode(target));
        return { target, dx: x / s, dy: y / s };
      }),
    );
  }
  function patchCanvasSelectionStyle(patch: Partial<LandingPageInlineTextStyle>) {
    const targets = currentCanvasTargets(),
      current = specRef.current;
    if (
      !targets.length ||
      targets.some(
        (t) =>
          !t.field ||
          t.element === 'cta' ||
          isItemImageField(t.field) ||
          targetIsLocked(current, t),
      )
    )
      return;
    const inline = { ...current.meta?.inlineTextStyles },
      responsive = { ...current.meta?.responsiveInlineTextStyles };
    for (const target of targets) {
      const key = `${target.blockId}::${target.field}`;
      inline[key] = { ...inline[key], ...patch };
      responsive[key] = {
        ...responsive[key],
        [viewport]: { ...responsive[key]?.[viewport], ...patch },
      };
    }
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          meta: {
            ...current.meta,
            inlineTextStyles: inline,
            responsiveInlineTextStyles: responsive,
          },
        },
        targets.map((t) => `${targetKey(t)}.style`),
      ),
    );
  }
  function alignCanvasSelection(_blockId: string, align: 'left' | 'center' | 'right') {
    const targets = currentCanvasTargets(),
      union = selectionRect(targets);
    if (!union || targets.length < 2) return;
    commitCanvasSelectionMove(
      targets.map((target) => {
        const node = findCanvasTargetNode(target)!,
          rect = node.getBoundingClientRect();
        const x =
          align === 'left'
            ? union.left
            : align === 'right'
              ? union.right - rect.width
              : union.left + (union.width - rect.width) / 2;
        return { target, dx: (x - rect.left) / readCanvasPointerScale(node), dy: 0 };
      }),
    );
  }
  function toggleCanvasSelectionLock() {
    const current = specRef.current,
      targets = currentCanvasTargets();
    if (!targets.length) return;
    const unlock = targets.every((t) => targetIsLocked(current, t)),
      locked = { ...current.meta?.elementLocked };
    const blocks = current.blocks.map((block) =>
      targets.some((t) => t.blockId === block.id && isSectionLevelElement(t.element))
        ? ({ ...block, locked: !unlock } as LandingPageBlock)
        : block,
    );
    for (const target of targets) {
      if (isSectionLevelElement(target.element)) continue;
      const key = `${target.blockId}::${target.field || target.element}`;
      if (unlock) delete locked[key];
      else locked[key] = true;
    }
    // Unlocking a previously section-locked target must also release its owning block.
    const unlocked = unlock
      ? blocks.map((block) =>
          targets.some((t) => t.blockId === block.id)
            ? ({ ...block, locked: false } as LandingPageBlock)
            : block,
        )
      : blocks;
    pushHistory(
      markLandingPageUserEdits(
        { ...current, blocks: unlocked, meta: { ...current.meta, elementLocked: locked } },
        targets.map((t) => `${targetKey(t)}.locked`),
      ),
    );
  }
  function deleteCanvasSelection() {
    const current = specRef.current,
      targets = currentCanvasTargets();
    if (!targets.length || targets.some((t) => targetIsLocked(current, t))) return;
    const remove = new Set<string>(),
      hidden = { ...current.meta?.elementHidden };
    for (const target of targets) {
      const block = current.blocks.find((b) => b.id === target.blockId);
      if (!block) continue;
      const rec = block as unknown as Record<string, unknown>;
      const wholeBlock =
        isFloatingTextLayerBlock(block) ||
        (block.type === 'CTA' && !rec.headline && !rec.subheadline && !rec.body) ||
        (!target.field && (isSectionLevelElement(target.element) || target.element === 'form'));
      if (wholeBlock) remove.add(block.id);
      else hidden[`${target.blockId}::${target.field || target.element}`] = true;
    }
    const keys = targets.map(targetKey);
    let next: LandingPageSpec = {
      ...current,
      blocks: removeSectionElements(current.blocks, [...remove]),
      meta: { ...current.meta, elementHidden: hidden },
    };
    next = writeCanvasGroups(
      next,
      readCanvasGroups(next).filter((group) => !group.members.some((key) => keys.includes(key))),
    );
    pushHistory(
      markLandingPageUserEdits(
        next,
        keys.map((key) => `${key}.deleted`),
      ),
    );
    deselectCanvas();
  }
  function moveCanvasSelectionLayer(_blockId: string, direction: 'up' | 'down') {
    const current = specRef.current,
      targets = currentCanvasTargets();
    if (!targets.length || targets.some((t) => targetIsLocked(current, t))) return;
    if (
      targets.length === 1 &&
      !targets[0]!.field &&
      String(targets[0]!.element).startsWith('item:')
    ) {
      const block = current.blocks.find((b) => b.id === targets[0]!.blockId) as LandingPageBlock & {
        items?: Array<{ id: string }>;
      };
      const index =
        block?.items?.findIndex((item) => item.id === String(targets[0]!.element).slice(5)) ?? -1;
      const next = block?.items?.[index + (direction === 'up' ? -1 : 1)];
      if (next) reorderListItem(block.id, String(targets[0]!.element).slice(5), next.id);
      return;
    }
    if (targets.length === 1 && isSectionLevelElement(targets[0]!.element)) {
      moveContextLayer(targets[0]!.blockId, direction);
      return;
    }
    const box = selectionBox(findCanvasTargetNode(targets[0]));
    if (!box) return;
    const members = collectBoxTargets(current, box),
      selected = new Set(targets.map(targetKey));
    const ranked = members
      .map((target, index) => {
        const node = findCanvasTargetNode(target)!,
          freeId = node.getAttribute('data-lp-free-id')!;
        const block = current.blocks.find((b) => b.id === target.blockId)!;
        const field = freeId.slice(freeId.indexOf('::') + 2);
        return {
          target,
          freeId,
          z:
            readCanvasElementLayer(block.style as Record<string, unknown>, block.id, field) ??
            index,
        };
      })
      .sort((a, b) => a.z - b.z);
    const picked = ranked.filter((item) => selected.has(targetKey(item.target))),
      rest = ranked.filter((item) => !selected.has(targetKey(item.target)));
    const order = direction === 'up' ? [...rest, ...picked] : [...picked, ...rest];
    const blocks = current.blocks.map((block) => {
      const owned = order.filter((item) => item.target.blockId === block.id);
      if (!owned.length) return block;
      let layers: Record<string, number> = {};
      try {
        layers = JSON.parse(String(block.style?.lpElementLayers || '{}'));
      } catch {
        /* default ranks */
      }
      const style = { ...block.style };
      owned.forEach((item) => {
        const rank = order.indexOf(item) + 1;
        layers[item.freeId] = rank;
        if (block.sectionPlacement) style.lpZIndex = String(rank);
      });
      style.lpElementLayers = JSON.stringify(layers);
      return { ...block, style } as LandingPageBlock;
    });
    pushHistory(
      markLandingPageUserEdits(
        { ...current, blocks },
        targets.map((t) => `${targetKey(t)}.layer`),
      ),
    );
  }

  function captureCanvasClipboard() {
    const targets = currentCanvasTargets(),
      current = specRef.current;
    if (!targets.length) return null;
    if (targets.length === 1 && isSectionLevelElement(targets[0]!.element)) {
      copyBlockToClipboard(targets[0]!.blockId);
      selectionClipboardRef.current = null;
      return null;
    }
    const first = findCanvasTargetNode(targets[0]!),
      box = selectionBox(first);
    if (!first || !box) return null;
    const br = box.getBoundingClientRect();
    const positions = targets.map((target, index) => {
      const node = findCanvasTargetNode(target)!,
        rect = node.getBoundingClientRect(),
        scale = readCanvasPointerScale(node);
      const image = node.matches('img')
        ? (node as HTMLImageElement)
        : node.querySelector<HTMLImageElement>('img');
      const source = current.blocks.find((b) => b.id === target.blockId) as LandingPageBlock & {
        imageUrl?: string;
        items?: Array<{ id: string; imageUrl?: string }>;
      };
      const backgroundImage = getComputedStyle(
        node.querySelector<HTMLElement>('[data-lp-content-image]') || node,
      ).backgroundImage;
      const imageUrl =
        image?.getAttribute('src') ||
        (target.field?.startsWith('itemImage:')
          ? source?.items?.find((item) => item.id === target.field!.slice(10))?.imageUrl
          : source?.imageUrl) ||
        backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ||
        '';
      const textNode = node.matches('[data-lp-inline-field]')
        ? node
        : node.querySelector<HTMLElement>('[data-lp-inline-field]');
      const css = getComputedStyle(textNode || node),
        fontSize = Number.parseFloat(css.fontSize) || 16;
      const rgb = css.color.match(/\d+/g),
        color = rgb
          ? '#' +
            rgb
              .slice(0, 3)
              .map((n) => Number(n).toString(16).padStart(2, '0'))
              .join('')
          : css.color;
      const textStyle: LandingPageInlineTextStyle = {
        fontSize,
        fontFamily: css.fontFamily,
        fontWeight: Number.parseFloat(css.fontWeight) || 400,
        lineHeight: (Number.parseFloat(css.lineHeight) || fontSize * 1.4) / fontSize,
        color,
      };
      const buttonSurface = node.matches('a,button,[data-lp-button-hit]')
        ? node
        : node.querySelector<HTMLElement>('a,button,[data-lp-button-hit]');
      const buttonCss = getComputedStyle(buttonSurface || textNode || node);
      const buttonStyle = {
        background: buttonCss.backgroundColor,
        color,
        borderRadius: buttonCss.borderRadius,
        padding: buttonCss.padding,
        border: buttonCss.border,
        boxShadow: buttonCss.boxShadow,
      };
      return {
        left: (rect.left - br.left) / scale,
        top: (rect.top - br.top) / scale,
        width: rect.width / scale,
        height: rect.height / scale,
        imageUrl,
        zIndex: Number(getComputedStyle(node).zIndex) || index + 1,
        textStyle,
        buttonStyle,
      };
    });
    return {
      spec: cloneSpec(current),
      targets,
      positions,
      grouped: Boolean(groupForSelection(current, targets.map(targetKey))),
    };
  }
  function copyCanvasSelection() {
    const clip = captureCanvasClipboard();
    if (clip) {
      selectionClipboardRef.current = clip;
      blockClipboardRef.current = null;
      setClipboardTick((n) => n + 1);
      setSaveMsg('Đã sao chép vùng chọn');
    }
  }
  function duplicateCanvasSelection() {
    const targets = currentCanvasTargets();
    if (targets.length === 1 && isSectionLevelElement(targets[0]!.element)) {
      dupBlock(targets[0]!.blockId);
      return;
    }
    if (
      targets.length === 1 &&
      !targets[0]!.field &&
      String(targets[0]!.element).startsWith('item:')
    ) {
      dupItem(targets[0]!.blockId, String(targets[0]!.element).slice(5));
      return;
    }
    const clip = captureCanvasClipboard();
    if (clip) pasteCanvasBundle(clip);
  }
  function canvasClipboardCompatible() {
    const clip = selectionClipboardRef.current;
    if (!clip) return Boolean(blockClipboardRef.current);
    const target = selectionTargets[0] || clip.targets[0];
    const box = selectionBox(findCanvasTargetNode(target));
    if (!box) return false;
    const identity = boxIdentity(box);
    if (!identity || specRef.current.blocks.find((b) => b.id === identity.ownerId)?.locked)
      return false;
    const width =
      Math.max(...clip.positions.map((p) => p.left + p.width)) -
      Math.min(...clip.positions.map((p) => p.left));
    const height =
      Math.max(...clip.positions.map((p) => p.top + p.height)) -
      Math.min(...clip.positions.map((p) => p.top));
    const rect = box.getBoundingClientRect(),
      scale = readCanvasPointerScale(box);
    return width <= rect.width / scale + 1 && height <= rect.height / scale + 1;
  }
  function pasteCanvasSelection() {
    const clip = selectionClipboardRef.current;
    if (clip) pasteCanvasBundle(clip);
    else pasteBlockFromClipboard();
  }
  function pasteCanvasBundle(clip: NonNullable<typeof selectionClipboardRef.current>) {
    const current = specRef.current,
      selected = currentCanvasTargets();
    const original = clip.targets[0]!,
      first = selected[0] || original;
    const box =
      selectionBox(findCanvasTargetNode(first)) || selectionBox(findCanvasTargetNode(original));
    if (!box) return;
    const identity = boxIdentity(box);
    if (!identity || current.blocks.find((b) => b.id === identity.ownerId)?.locked) return;
    const column = box.closest<HTMLElement>('[data-lp-content-column]');
    const nativeFields = Array.from(
      box.querySelectorAll<HTMLElement>('[data-lp-inline-field]'),
    ).filter((node) => !node.closest('[data-lp-section-element]'));
    const anchorNode = nativeFields[nativeFields.length - 1];
    const anchorField = anchorNode?.getAttribute('data-lp-inline-field');
    const anchorOwner = anchorNode?.getAttribute('data-lp-element-id')?.split('::')[0];
    const anchor =
      column || !anchorField || !anchorOwner
        ? { kind: 'end' as const }
        : { kind: 'field' as const, blockId: anchorOwner, field: anchorField };
    const placement = {
      sectionId: identity.ownerId,
      anchor,
      edge: 'after' as const,
      ...(column ? { columnIndex: Number(column.getAttribute('data-lp-content-column')) } : {}),
    };
    const newTargets: LpSelectionTarget[] = [],
      copies: LandingPageBlock[] = [],
      inline = { ...current.meta?.inlineTextStyles };
    for (let i = 0; i < clip.targets.length; i++) {
      const target = clip.targets[i],
        position = clip.positions[i];
      if (!target || !position) continue;
      const source = clip.spec.blocks.find((b) => b.id === target.blockId);
      if (!source) continue;
      const field = targetField(target);
      let copy: LandingPageBlock, nextTarget: LpSelectionTarget;
      if (
        target.element === 'image' ||
        isItemImageField(field) ||
        String(target.element).startsWith('grid:')
      ) {
        copy = {
          ...defaultBlock('CTA'),
          headline: '',
          subheadline: '',
          body: '',
          ctaLabel: '',
          imageUrl: position.imageUrl,
          style: {
            lpBox: 'sq-solid',
            lpFrame: true,
            width: `${position.width}px`,
            height: `${position.height}px`,
            background: 'transparent',
          },
          sectionPlacement: placement,
          spacing: 'none',
        } as LandingPageBlock;
        nextTarget = { blockId: copy.id, element: 'image' };
      } else if (target.element === 'cta') {
        const rec = source as unknown as Record<string, unknown>;
        copy = {
          ...defaultBlock('CTA'),
          headline: '',
          subheadline: '',
          body: '',
          ctaLabel: readContextFieldValue(source, field || 'ctaLabel'),
          ctaUrl: String(rec.ctaUrl || '#'),
          style: source.type === 'CTA' ? { ...source.style } : position.buttonStyle,
          sectionPlacement: placement,
          spacing: 'none',
        } as LandingPageBlock;
        nextTarget = { blockId: copy.id, element: 'cta', field: 'ctaLabel' };
      } else {
        const heading = target.element === 'headline' || /^itemTitle:|^planName:/.test(field || '');
        const nextField = heading ? 'headline' : 'subheadline';
        copy = {
          ...defaultBlock('Benefits'),
          headline: '',
          subheadline: '',
          [nextField]: readContextFieldValue(source, field || String(target.element)),
          items: [],
          sectionPlacement: placement,
          spacing: 'none',
        } as LandingPageBlock;
        nextTarget = { blockId: copy.id, element: nextField, field: nextField };
      }
      const motion = readLandingPageMotion(source.style, lpMotionLocalKey(target));
      const cleanStyle = { ...copy.style } as Record<string, unknown>;
      delete cleanStyle.lpMotion;
      copy = {
        ...copy,
        style: patchLandingPageMotion(cleanStyle, lpMotionLocalKey(nextTarget), motion),
      } as LandingPageBlock;
      if (nextTarget.field)
        inline[`${copy.id}::${nextTarget.field}`] = {
          ...position.textStyle,
          ...clip.spec.meta?.inlineTextStyles?.[`${target.blockId}::${field || target.element}`],
          width: Math.round(position.width),
        };
      const appearance = Object.fromEntries(
        Object.entries(copy.style || {}).filter(
          ([key]) =>
            ![
              'lpElementGroups',
              'lpElementLayers',
              'lpZIndex',
              'lpCanvasAbsolute',
              'lpCanvasX',
              'lpCanvasY',
            ].includes(key),
        ),
      );
      copy = {
        ...copy,
        style: {
          ...appearance,
          lpCanvasAbsolute: '1',
          lpCanvasX: String(position.left),
          lpCanvasY: String(position.top),
          lpZIndex: String(
            Math.max(0, ...current.blocks.map((block) => Number(block.style?.lpZIndex) || 0)) +
              [...clip.positions].sort((a, b) => a.zIndex - b.zIndex).indexOf(position) +
              1,
          ),
        },
      } as LandingPageBlock;
      copies.push(copy);
      newTargets.push(nextTarget);
    }
    if (!copies.length) return;
    let next: LandingPageSpec = {
      ...current,
      blocks: [...current.blocks, ...copies],
      meta: { ...current.meta, inlineTextStyles: inline },
    };
    if (clip.grouped && copies.length > 1)
      next = writeCanvasGroups(next, [
        ...readCanvasGroups(next),
        { id: uid('group'), ...identity, members: newTargets.map(targetKey) },
      ]);
    const br = box.getBoundingClientRect(),
      scale = readCanvasPointerScale(box);
    const maxRight = Math.max(...clip.positions.map((position) => position.left + position.width));
    const maxBottom = Math.max(...clip.positions.map((position) => position.top + position.height));
    const minLeft = Math.min(...clip.positions.map((position) => position.left)),
      minTop = Math.min(...clip.positions.map((position) => position.top));
    if (maxRight - minLeft > br.width / scale + 1 || maxBottom - minTop > br.height / scale + 1)
      return;
    const offsetX = Math.min(br.width / scale - maxRight, Math.max(-minLeft, 12)),
      offsetY = Math.min(br.height / scale - maxBottom, Math.max(-minTop, 12));
    pendingCanvasCloneRef.current = newTargets.map((target, i) => ({
      target,
      left: br.left + (clip.positions[i]!.left + offsetX) * scale,
      top: br.top + (clip.positions[i]!.top + offsetY) * scale,
    }));
    pushHistory(
      markLandingPageUserEdits(
        next,
        copies.map((copy) => `${copy.id}.created`),
      ),
    );
    const keys = newTargets.map(targetKey);
    setCanvasSelection({ ids: keys, primaryId: keys[0] || null });
    setSaveMsg('Đã tạo bản sao vùng chọn');
  }

  function copyBlockToClipboard(blockId: string) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    blockClipboardRef.current = cloneSpec({ blocks: [block] } as LandingPageSpec).blocks[0] || null;
    setClipboardTick((n) => n + 1);
    setSaveMsg('Đã sao chép block');
  }

  function pasteBlockFromClipboard() {
    const clip = blockClipboardRef.current;
    if (!clip) return;
    const copy = duplicateBlock(clip);
    const blocks = [...specRef.current.blocks];
    const idx = selectedId ? blocks.findIndex((b) => b.id === selectedId) : -1;
    const insertAt = idx >= 0 ? idx + 1 : blocks.length;
    blocks.splice(insertAt, 0, copy);
    pushHistory(sanitizeLandingPageDraftSpec({ ...specRef.current, blocks }));
    selectCanvas({ blockId: copy.id, element: 'section' });
    setSaveMsg('Đã dán block');
  }

  function copyStyleToClipboard(blockId: string, contextField?: string) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const field = contextField || inspectorTextFieldKey(selectedElement, primaryTarget?.field);
    const map =
      (
        specRef.current.meta as
          { inlineTextStyles?: Record<string, LandingPageInlineTextStyle> } | undefined
      )?.inlineTextStyles || {};
    const textStyle = field ? map[`${blockId}::${field}`] : undefined;
    // Group membership, layer ranks and clone coordinates are document state, not appearance.
    const appearance = Object.fromEntries(
      Object.entries(block.style || {}).filter(
        ([key]) =>
          ![
            'lpElementGroups',
            'lpElementLayers',
            'lpZIndex',
            'lpCanvasAbsolute',
            'lpCanvasX',
            'lpCanvasY',
          ].includes(key),
      ),
    );
    styleClipboardRef.current = {
      style: appearance,
      background: block.background ?? null,
      imageStyle: {
        ...(((block as { imageStyle?: Record<string, unknown> }).imageStyle || {}) as Record<
          string,
          unknown
        >),
      },
      inlineTextStyle: textStyle ? { ...textStyle } : undefined,
    };
    setClipboardTick((n) => n + 1);
    setSaveMsg('Đã sao chép kiểu');
  }

  function pasteStyleFromClipboard(blockId: string, contextField?: string) {
    const clip = styleClipboardRef.current;
    if (!clip || !guardSectionUnlocked(blockId)) return;
    const current = specRef.current;
    const field = contextField || inspectorTextFieldKey(selectedElement, primaryTarget?.field);
    const key = field ? `${blockId}::${field}` : null;
    const patch: Partial<LandingPageBlock> = {};
    if (clip.style) {
      const documentStyle = Object.fromEntries(
        Object.entries(current.blocks.find((b) => b.id === blockId)?.style || {}).filter(([key]) =>
          [
            'lpElementGroups',
            'lpElementLayers',
            'lpZIndex',
            'lpCanvasAbsolute',
            'lpCanvasX',
            'lpCanvasY',
          ].includes(key),
        ),
      );
      patch.style = { ...clip.style, ...documentStyle } as LandingPageBlock['style'];
    }
    if (clip.background !== undefined) patch.background = clip.background;
    if (clip.imageStyle && Object.keys(clip.imageStyle).length) {
      (patch as { imageStyle?: Record<string, unknown> }).imageStyle = { ...clip.imageStyle };
    }
    const meta = { ...current.meta };
    if (key && clip.inlineTextStyle) {
      const textStyle = { ...meta.inlineTextStyles?.[key], ...clip.inlineTextStyle };
      meta.inlineTextStyles = { ...meta.inlineTextStyles, [key]: textStyle };
      meta.responsiveInlineTextStyles = {
        ...meta.responsiveInlineTextStyles,
        [key]: { ...meta.responsiveInlineTextStyles?.[key], [viewport]: textStyle },
      };
    }
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          blocks: current.blocks.map((block) =>
            block.id === blockId ? ({ ...block, ...patch } as LandingPageBlock) : block,
          ),
          meta,
        },
        [`${blockId}.style`, ...(key ? [`${key}.style`] : [])],
      ),
    );
    setSaveMsg('Đã dán kiểu');
  }

  function moveContextLayer(blockId: string, direction: 'up' | 'down') {
    if (!guardSectionUnlocked(blockId)) return;
    const current = specRef.current;
    const block = current.blocks.find((block) => block.id === blockId);
    if (!block?.sectionPlacement) {
      moveBlock(blockId, direction);
      return;
    }
    // Attached elements share a host; changing page order cannot change their paint order.
    const siblings = current.blocks
      .filter((row) => row.sectionPlacement?.sectionId === block.sectionPlacement!.sectionId)
      .map((row, index) => ({ row, rank: Number(row.style?.lpZIndex) || index + 1 }))
      .sort((a, b) => a.rank - b.rank);
    const from = siblings.findIndex((item) => item.row.id === blockId);
    const to = from + (direction === 'up' ? 1 : -1);
    if (from < 0 || to < 0 || to >= siblings.length) {
      setSaveMsg(direction === 'up' ? 'Đã ở lớp trên cùng' : 'Đã ở lớp dưới cùng');
      return;
    }
    [siblings[from], siblings[to]] = [siblings[to]!, siblings[from]!];
    const ranks = new Map(siblings.map((item, index) => [item.row.id, index + 1]));
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          blocks: current.blocks.map((row) =>
            ranks.has(row.id)
              ? ({
                  ...row,
                  style: { ...row.style, lpZIndex: String(ranks.get(row.id)) },
                } as LandingPageBlock)
              : row,
          ),
        },
        siblings.map((item) => `${item.row.id}.style`),
      ),
    );
    setSaveMsg(direction === 'up' ? 'Đã đưa lên một lớp' : 'Đã đưa xuống một lớp');
  }

  function toggleBlockLock(blockId: string) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    updateBlock(blockId, { locked: !block.locked } as Partial<LandingPageBlock>);
    setSaveMsg(block.locked ? 'Đã mở khóa' : 'Đã khóa section');
  }

  function insertSectionRelative(blockId: string, where: 'above' | 'below') {
    const current = specRef.current;
    const limit = validateLandingPageBlocksLimit(current.blocks, 1);
    if (!limit.ok) {
      setSaveMsg(limit.error || `Trang đã đạt giới hạn tối đa ${LP_MAX_BLOCKS} block.`);
      return;
    }
    const blocks = [...current.blocks];
    const target = blocks.find((b) => b.id === blockId);
    const hostId = target?.sectionPlacement?.sectionId || blockId;
    const idx = blocks.findIndex((b) => b.id === hostId);
    if (idx < 0) return;
    const created = defaultBlock('Benefits');
    let insertAt = where === 'above' ? idx : idx + 1;
    if (where === 'below') {
      while (insertAt < blocks.length && blocks[insertAt]?.sectionPlacement?.sectionId === hostId) {
        insertAt += 1;
      }
    }
    blocks.splice(insertAt, 0, created);
    pushHistory(sanitizeLandingPageDraftSpec({ ...current, blocks }));
    markNewlyCreatedSection(created.id);
    selectCanvas({ blockId: created.id, element: 'section' });
    scheduleScrollToSection(created.id, 'center');
    setSaveMsg(where === 'above' ? 'Đã thêm section phía trên' : 'Đã thêm section phía dưới');
  }

  function applyContextAiField(
    blockId: string,
    field: string,
    value: string,
    mode: 'replace' | 'append',
  ) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const prev = readContextFieldValue(block, field);
    const nextVal = mode === 'append' ? `${prev}${prev ? ' ' : ''}${value}` : value;
    applyAiToBlockField(blockId, field, nextVal);
    setSaveMsg(mode === 'append' ? 'Đã chèn thêm AI' : 'Đã thay thế bằng AI');
  }

  function openContextTextAi(mode: 'quick' | 'rewrite') {
    const target = currentCanvasTargets()[0];
    if (!target || !target.field || targetIsLocked(specRef.current, target)) return;
    const block = specRef.current.blocks.find((b) => b.id === target.blockId),
      node = findCanvasTargetNode(target);
    if (!block || !node) return;
    const rect = node.getBoundingClientRect(),
      resolved = resolveFieldForContext(block, target.element, 'text', target.field);
    setTextAiPopover({
      x: rect.right + 8,
      y: rect.top,
      blockId: block.id,
      field: resolved.field,
      fieldKind: resolved.fieldKind,
      blockType: block.type,
      mode,
      current: readContextFieldValue(block, resolved.field),
    });
  }

  function focusInlineEditField(blockId: string, field: string) {
    const elKey =
      field === 'ctaLabel'
        ? 'cta'
        : field === 'headline' || field === 'subheadline' || field === 'body'
          ? field
          : elementKeyForField(field);
    selectCanvas({
      blockId,
      element: elKey as LandingPageCanvasElementKey,
      field,
    });
    if (field === 'videoUrl') {
      setInspectorTab('content');
      return;
    }
    requestAnimationFrame(() => {
      const node = document.querySelector(
        `[data-lp-block-id="${CSS.escape(blockId)}"] [data-lp-inline-field="${CSS.escape(field)}"]`,
      ) as HTMLElement | null;
      node?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      node?.focus?.();
    });
  }

  function focusButtonLink(blockId: string) {
    selectCanvas({ blockId: blockId, element: 'cta' });
    setInspectorTab('content');
    requestAnimationFrame(() => {
      const input = inspectorPanelRef.current?.querySelector(
        '[data-lp-button-link-value], [data-lp-button-label]',
      ) as HTMLInputElement | null;
      input?.focus();
    });
  }

  function setImageFit(blockId: string, fit: 'cover' | 'contain') {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const prev = {
      ...(((block as { imageStyle?: Record<string, unknown> }).imageStyle || {}) as Record<
        string,
        unknown
      >),
      fit,
    };
    const style = {
      ...((block.style || {}) as Record<string, unknown>),
      objectFit: fit,
    };
    updateBlock(blockId, { imageStyle: prev, style } as Partial<LandingPageBlock>);
    setSaveMsg(`Fit: ${fit}`);
  }

  function triggerReplaceImage(blockId: string) {
    selectCanvas({ blockId: blockId, element: 'image' });
    requestAnimationFrame(() => {
      const safeId = blockId.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const root = inspectorPanelRef.current?.querySelector(
        `[data-inspector-block-id="${safeId}"]`,
      );
      const input = root?.querySelector(
        '[data-lp-image-field] input[type="file"]',
      ) as HTMLInputElement | null;
      input?.click();
    });
  }

  /** Additive section-background toolbar → history via updateBlock. */
  function handleSectionBackgroundAction(blockId: string, action: SectionBackgroundToolbarAction) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const prevStyle = { ...((block.style || {}) as Record<string, unknown>) };

    switch (action.type) {
      case 'edit': {
        selectCanvas({ blockId: blockId, element: 'section-background' });
        setInspectorTab('design');
        requestAnimationFrame(() => {
          const el = inspectorPanelRef.current?.querySelector(
            '[data-lp-inspector-background]',
          ) as HTMLInputElement | null;
          el?.focus({ preventScroll: false });
          el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        return;
      }
      case 'remove-bg': {
        updateBlock(blockId, {
          background: null,
          style: {
            ...prevStyle,
            backgroundImage: undefined,
            backgroundSize: undefined,
            backgroundPosition: undefined,
            backgroundRepeat: undefined,
            lpBgFlip: undefined,
            lpBgMotion: undefined,
          },
        } as Partial<LandingPageBlock>);
        setSaveMsg('Đã xóa nền section');
        return;
      }
      case 'remove-bg-image': {
        updateBlock(blockId, {
          style: {
            ...prevStyle,
            backgroundImage: undefined,
            backgroundSize: undefined,
            backgroundPosition: undefined,
            backgroundRepeat: undefined,
            lpBgFlip: undefined,
          },
        } as Partial<LandingPageBlock>);
        setSaveMsg('Đã xóa ảnh nền');
        return;
      }
      case 'set-color': {
        updateBlock(blockId, { background: action.color });
        setSaveMsg('Đã đổi màu nền');
        return;
      }
      case 'align': {
        updateBlock(blockId, {
          style: {
            ...prevStyle,
            backgroundPosition: action.position,
            ...(action.size ? { backgroundSize: action.size } : {}),
            backgroundRepeat: 'no-repeat',
          },
        } as Partial<LandingPageBlock>);
        setSaveMsg('Đã căn ảnh nền');
        return;
      }
      case 'z-layer': {
        updateBlock(blockId, {
          style: {
            ...prevStyle,
            lpBgZIndex: action.z === 0 ? undefined : String(action.z),
          },
        } as Partial<LandingPageBlock>);
        setSaveMsg('Đã đổi lớp nền');
        return;
      }
      case 'flip': {
        const flip = parseSectionBgFlip(prevStyle as { lpBgFlip?: string });
        if (action.axis === 'x') flip.x = !flip.x;
        else flip.y = !flip.y;
        updateBlock(blockId, {
          style: {
            ...prevStyle,
            lpBgFlip: encodeSectionBgFlip(flip),
          },
        } as Partial<LandingPageBlock>);
        setSaveMsg(action.axis === 'x' ? 'Đã lật ngang nền' : 'Đã lật dọc nền');
        return;
      }
      case 'motion': {
        updateBlock(blockId, {
          style: {
            ...prevStyle,
            lpBgMotion: action.preset === 'none' ? undefined : action.preset,
          },
        } as Partial<LandingPageBlock>);
        setSaveMsg('Đã gán chuyển động nền');
        return;
      }
      case 'replace-image': {
        selectCanvas({ blockId: blockId, element: 'section-background' });
        setMediaOpen(true);
        return;
      }
      case 'reset': {
        updateBlock(blockId, {
          background: null,
          style: {
            ...prevStyle,
            backgroundImage: undefined,
            backgroundSize: undefined,
            backgroundPosition: undefined,
            backgroundRepeat: undefined,
            lpBgFlip: undefined,
            lpBgMotion: undefined,
          },
        } as Partial<LandingPageBlock>);
        setSaveMsg('Đã reset nền');
        return;
      }
      case 'copy-style': {
        try {
          const payload = {
            background: block.background || null,
            style: {
              backgroundImage: prevStyle.backgroundImage,
              backgroundSize: prevStyle.backgroundSize,
              backgroundPosition: prevStyle.backgroundPosition,
              backgroundRepeat: prevStyle.backgroundRepeat,
              lpBgFlip: prevStyle.lpBgFlip,
              lpBgMotion: prevStyle.lpBgMotion,
            },
          };
          void navigator.clipboard.writeText(JSON.stringify(payload));
          setSaveMsg('Đã copy style nền');
        } catch {
          setSaveMsg('Không copy được style nền');
        }
        return;
      }
      default:
        return;
    }
  }

  /** Content-image toolbar (ẢNH) — block.imageUrl / item / grid cell. */
  function handleContentImageAction(
    blockId: string,
    element: LandingPageCanvasElementKey | undefined,
    action: SectionBackgroundToolbarAction,
  ) {
    const block = specRef.current.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const el = element || selectedElement || 'image';
    const itemId = typeof el === 'string' && el.startsWith('item:') ? el.slice(5) : null;
    const gridIdx = typeof el === 'string' && el.startsWith('grid:') ? Number(el.slice(5)) : null;

    const readItemStyle = (): import('@marketingspa/shared').LandingPageImageStyle => {
      const row = block as LandingPageBlock & {
        items?: Array<{
          id: string;
          imageStyle?: import('@marketingspa/shared').LandingPageImageStyle;
        }>;
      };
      const item = row.items?.find((it) => it.id === itemId);
      return { ...(item?.imageStyle || {}) };
    };

    const patchItem = (
      patch: Partial<{
        imageUrl: string | null;
        imageStyle: import('@marketingspa/shared').LandingPageImageStyle | undefined;
      }>,
    ) => {
      const row = block as LandingPageBlock & {
        items?: Array<Record<string, unknown> & { id: string }>;
      };
      if (!Array.isArray(row.items) || !itemId) return;
      updateBlock(blockId, {
        items: row.items.map((it) =>
          it.id === itemId
            ? {
                ...it,
                ...(patch.imageUrl !== undefined ? { imageUrl: patch.imageUrl } : {}),
                ...(patch.imageStyle !== undefined ? { imageStyle: patch.imageStyle } : {}),
              }
            : it,
        ),
      } as Partial<LandingPageBlock>);
    };

    const readBlockStyle = (): import('@marketingspa/shared').LandingPageImageStyle => ({
      ...((block as { imageStyle?: import('@marketingspa/shared').LandingPageImageStyle })
        .imageStyle || {}),
    });

    const readGridStyles = (): Array<Record<string, string>> => {
      const st = (block.style || {}) as Record<string, unknown>;
      try {
        const parsed = JSON.parse(String(st.lpGridImageStyles || '[]'));
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    const writeGridStyles = (styles: Array<Record<string, string>>) => {
      const prevStyle = { ...((block.style || {}) as Record<string, unknown>) };
      updateBlock(blockId, {
        style: { ...prevStyle, lpGridImageStyles: JSON.stringify(styles) },
      } as Partial<LandingPageBlock>);
    };

    const flipToggle = (prev: string | undefined, axis: 'x' | 'y') => {
      const set = new Set((prev || '').split('').filter((c) => c === 'x' || c === 'y'));
      if (set.has(axis)) set.delete(axis);
      else set.add(axis);
      const next = `${set.has('x') ? 'x' : ''}${set.has('y') ? 'y' : ''}`;
      return next || undefined;
    };

    switch (action.type) {
      case 'edit': {
        selectCanvas({ blockId: blockId, element: el });
        setInspectorTab('content');
        requestAnimationFrame(() => {
          const safeId = blockId.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
          const root = inspectorPanelRef.current?.querySelector(
            `[data-inspector-block-id="${safeId}"]`,
          );
          const field = root?.querySelector('[data-lp-image-field]') as HTMLElement | null;
          field?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        return;
      }
      case 'remove-bg': {
        if (itemId) {
          const st = readItemStyle();
          patchItem({ imageStyle: { ...st, bgColor: undefined } });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const styles = readGridStyles();
          styles[gridIdx] = { ...(styles[gridIdx] || {}), bgColor: '' };
          writeGridStyles(styles);
        } else {
          const st = readBlockStyle();
          updateBlock(blockId, {
            imageStyle: { ...st, bgColor: undefined },
          } as Partial<LandingPageBlock>);
        }
        setSaveMsg('Đã xóa màu nền ảnh');
        return;
      }
      case 'remove-bg-image': {
        if (itemId) {
          patchItem({ imageUrl: null });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const prevStyle = { ...((block.style || {}) as Record<string, unknown>) };
          let images: string[] = [];
          try {
            const parsed = JSON.parse(String(prevStyle.lpGridImages || '[]'));
            images = Array.isArray(parsed) ? parsed.map((u) => String(u || '')) : [];
          } catch {
            images = [];
          }
          images[gridIdx] = '';
          updateBlock(blockId, {
            style: { ...prevStyle, lpGridImages: JSON.stringify(images) },
          } as Partial<LandingPageBlock>);
        } else {
          updateBlock(blockId, { imageUrl: null } as Partial<LandingPageBlock>);
        }
        setSaveMsg('Đã xóa ảnh');
        return;
      }
      case 'set-color': {
        if (itemId) {
          patchItem({ imageStyle: { ...readItemStyle(), bgColor: action.color } });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const styles = readGridStyles();
          styles[gridIdx] = { ...(styles[gridIdx] || {}), bgColor: action.color };
          writeGridStyles(styles);
        } else {
          updateBlock(blockId, {
            imageStyle: { ...readBlockStyle(), bgColor: action.color },
          } as Partial<LandingPageBlock>);
        }
        setSaveMsg('Đã đổi màu nền ảnh');
        return;
      }
      case 'align': {
        const fit =
          action.size === 'contain' || action.size === 'cover'
            ? action.size
            : action.size === '100% 100%'
              ? 'contain'
              : undefined;
        if (itemId) {
          patchItem({
            imageStyle: {
              ...readItemStyle(),
              position: action.position,
              ...(fit ? { fit } : {}),
            },
          });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const styles = readGridStyles();
          styles[gridIdx] = {
            ...(styles[gridIdx] || {}),
            position: action.position,
            ...(action.size ? { size: action.size } : {}),
          };
          writeGridStyles(styles);
        } else {
          updateBlock(blockId, {
            imageStyle: {
              ...readBlockStyle(),
              position: action.position,
              ...(fit ? { fit } : {}),
            },
          } as Partial<LandingPageBlock>);
        }
        setSaveMsg('Đã căn ảnh');
        return;
      }
      case 'z-layer': {
        const z = action.z === 0 ? undefined : String(action.z);
        if (itemId) {
          patchItem({ imageStyle: { ...readItemStyle(), zIndex: z } });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const styles = readGridStyles();
          styles[gridIdx] = { ...(styles[gridIdx] || {}), zIndex: z || '' };
          writeGridStyles(styles);
        } else {
          updateBlock(blockId, {
            imageStyle: { ...readBlockStyle(), zIndex: z },
          } as Partial<LandingPageBlock>);
        }
        setSaveMsg('Đã đổi lớp ảnh');
        return;
      }
      case 'flip': {
        if (itemId) {
          const st = readItemStyle();
          patchItem({ imageStyle: { ...st, flip: flipToggle(st.flip, action.axis) } });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const styles = readGridStyles();
          const prev = styles[gridIdx]?.flip;
          styles[gridIdx] = {
            ...(styles[gridIdx] || {}),
            flip: flipToggle(prev, action.axis) || '',
          };
          writeGridStyles(styles);
        } else {
          const st = readBlockStyle();
          updateBlock(blockId, {
            imageStyle: { ...st, flip: flipToggle(st.flip, action.axis) },
          } as Partial<LandingPageBlock>);
        }
        setSaveMsg(action.axis === 'x' ? 'Đã lật ngang ảnh' : 'Đã lật dọc ảnh');
        return;
      }
      case 'motion': {
        const motion = action.preset === 'none' ? undefined : action.preset;
        if (itemId) {
          patchItem({ imageStyle: { ...readItemStyle(), motion } });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const styles = readGridStyles();
          styles[gridIdx] = { ...(styles[gridIdx] || {}), motion: motion || '' };
          writeGridStyles(styles);
        } else {
          updateBlock(blockId, {
            imageStyle: { ...readBlockStyle(), motion },
          } as Partial<LandingPageBlock>);
        }
        setSaveMsg('Đã gán chuyển động ảnh');
        return;
      }
      case 'replace-image': {
        selectCanvas({ blockId: blockId, element: el });
        setMediaOpen(true);
        return;
      }
      case 'reset': {
        if (itemId) {
          patchItem({
            imageStyle: {
              alt: readItemStyle().alt,
            },
          });
        } else if (gridIdx != null && Number.isFinite(gridIdx)) {
          const styles = readGridStyles();
          styles[gridIdx] = {};
          writeGridStyles(styles);
        } else {
          updateBlock(blockId, {
            imageStyle: { alt: readBlockStyle().alt },
          } as Partial<LandingPageBlock>);
        }
        setSaveMsg('Đã reset style ảnh');
        return;
      }
      case 'copy-style': {
        try {
          let payload: unknown;
          if (itemId) payload = readItemStyle();
          else if (gridIdx != null && Number.isFinite(gridIdx)) {
            payload = readGridStyles()[gridIdx] || {};
          } else payload = readBlockStyle();
          void navigator.clipboard.writeText(JSON.stringify(payload));
          setSaveMsg('Đã copy style ảnh');
        } catch {
          setSaveMsg('Không copy được style ảnh');
        }
        return;
      }
      default:
        return;
    }
  }

  /** Free-drag drop → one history entry + dirty/revision (autosave-safe). */
  function commitBlockFreeLayout(
    blockId: string,
    payload: {
      positionMode: 'free' | 'flow';
      freeLayout?: LandingPageFreeLayout;
      flowMinHeight?: number;
      viewport: Viewport;
    },
  ) {
    if (!guardSectionUnlocked(blockId, 'Section đang khóa — mở khóa trước khi kéo')) return;
    const current = prepareFlowEdit(specRef.current, blockId, '__section');
    const prevBlock = current.blocks.find((b) => b.id === blockId);
    // Flow section height resize — stay in document flow; only persist minHeight.
    if (payload.positionMode === 'flow') {
      if (!prevBlock) return;
      const nextMin = Math.max(56, Math.round(payload.flowMinHeight || 0));
      const style = { ...((prevBlock.style || {}) as Record<string, unknown>) };
      const curMin = Number.parseFloat(String(style.minHeight || '0')) || 0;
      if (Math.abs(nextMin - curMin) <= 1) return;
      const shell = document.querySelector(
        `[data-lp-block-id="${CSS.escape(blockId)}"][data-lp-section-chrome="1"]`,
      ) as HTMLElement | null;
      if (shell) {
        shell.style.minHeight = `${nextMin}px`;
        shell.style.setProperty('--lp-flow-section-min-height', `${nextMin}px`);
        shell.style.height = '';
      }
      pushHistory(
        markLandingPageUserEdits(
          {
            ...current,
            blocks: current.blocks.map((b) =>
              b.id === blockId
                ? ({ ...b, style: { ...style, minHeight: `${nextMin}px` } } as LandingPageBlock)
                : b,
            ),
          },
          [`${blockId}.style.minHeight`],
        ),
      );
      return;
    }
    if (!payload.freeLayout) return;
    const prevLayout = prevBlock
      ? resolveFreeLayoutForViewport(
          prevBlock.positionMode,
          prevBlock.freeLayout,
          prevBlock.responsiveFreeLayout,
          payload.viewport,
        )
      : null;
    const freeLayout = ensureSectionFreeLayoutHeight(clampAbsoluteFreeLayout(payload.freeLayout));
    const nextBlocks = reflowFreeSectionsAfterChange(
      current.blocks,
      blockId,
      prevLayout,
      freeLayout,
      payload.viewport,
    );
    pushHistory(
      markLandingPageUserEdits({ ...current, blocks: nextBlocks }, [`${blockId}.freeLayout`]),
    );
  }

  function commitElementFreeLayout(
    blockId: string,
    field: string,
    payload: {
      positionMode: 'free';
      freeLayout: LandingPageFreeLayout;
      viewport: Viewport;
    },
  ) {
    if (!guardSectionUnlocked(blockId)) return;
    const key = `${blockId}::${field}`;
    let current = prepareFlowEdit(specRef.current, blockId, field);
    const editedBlock = current.blocks.find((b) => b.id === blockId);
    if (editedBlock && !editedBlock.sectionPlacement && isFloatingTextLayerBlock(editedBlock))
      current = prepareFlowEdit(current, blockId, '__section');
    const block = current.blocks.find((b) => b.id === blockId);
    if (block?.sectionPlacement) {
      const host = current.blocks.find((b) => b.id === block.sectionPlacement!.sectionId);
      if (!host || host.locked) return;
      const map = current.meta?.elementFreeLayouts || {};
      const { x, y, width, rotate } = payload.freeLayout;
      pushHistory(
        markLandingPageUserEdits(
          {
            ...current,
            meta: {
              ...current.meta,
              elementFreeLayouts: {
                ...map,
                [key]: {
                  x,
                  y,
                  ...(width != null ? { width } : {}),
                  ...(rotate != null ? { rotate } : {}),
                },
              },
            },
          },
          [`${key}.freeLayout`],
        ),
      );
      return;
    }
    // Text-layer sections (Heading/Paragraph): element drag moves the SECTION.
    // Never persist a second translate on the text node — that double-applied
    // transform and let y go negative into neighbouring sections.
    if (block && isLpTextLayerBlock(block) && !field.startsWith('__element:')) {
      let prevSection = resolveFreeLayoutForViewport(
        block.positionMode,
        block.freeLayout,
        block.responsiveFreeLayout,
        payload.viewport,
      );
      if (!prevSection) {
        // First free move from flow: seed from live section box in canvas-local space.
        const shell = document.querySelector(
          `[data-lp-block-id="${CSS.escape(blockId)}"][data-lp-section-chrome="1"]`,
        ) as HTMLElement | null;
        const root = shell?.closest('[data-lp-canvas-root]') as HTMLElement | null;
        if (shell && root) {
          const scale = readCanvasPointerScale(shell);
          const s = scale > 0.05 ? scale : 1;
          const sr = shell.getBoundingClientRect();
          const rr = root.getBoundingClientRect();
          prevSection = {
            x: Math.round((sr.left - rr.left) / s),
            y: Math.round((sr.top - rr.top) / s),
            width: Math.round(sr.width / s) || 420,
            height: Math.round(sr.height / s) || 72,
          };
        } else {
          prevSection = { x: 0, y: 0, width: 420, height: 72 };
        }
      }
      const nextSection = clampAbsoluteFreeLayout({
        ...prevSection,
        x: Math.round((prevSection.x || 0) + (payload.freeLayout.x || 0)),
        y: Math.round((prevSection.y || 0) + (payload.freeLayout.y || 0)),
        width: prevSection.width || payload.freeLayout.width || 420,
        height: prevSection.height || 72,
        reserveHeight: prevSection.reserveHeight || prevSection.height || 72,
      });
      const prevEfl =
        (current.meta && typeof current.meta === 'object'
          ? (current.meta as { elementFreeLayouts?: Record<string, LandingPageFreeLayout> })
              .elementFreeLayouts
          : null) || {};
      const nextEfl = { ...prevEfl };
      delete nextEfl[key];
      // Text layers: update this section only — reflowFreeSectionsAfterChange is a
      // no-op pack for floating text layers (keeps exact x/y).
      const nextBlocks = reflowFreeSectionsAfterChange(
        current.blocks.map((b) =>
          b.id === blockId
            ? ({
                ...b,
                positionMode: 'free' as const,
                freeLayout: nextSection,
                spacing: 'none' as const,
              } as LandingPageBlock)
            : b,
        ),
        blockId,
        prevSection,
        nextSection,
        payload.viewport,
      );
      pushHistory(
        markLandingPageUserEdits(
          {
            ...current,
            blocks: nextBlocks,
            meta: { ...(current.meta || {}), elementFreeLayouts: nextEfl },
          },
          [`${blockId}.freeLayout`],
        ),
      );
      return;
    }
    const prevMap =
      (current.meta && typeof current.meta === 'object'
        ? (current.meta as { elementFreeLayouts?: Record<string, LandingPageFreeLayout> })
            .elementFreeLayouts
        : null) || {};
    // Text hug: never persist a locked geometric height from free-drag measure.
    // Non-text boxes (__element:*, __section, countdownCell:*) keep width & height.
    const keyLooksText =
      !field.startsWith('__element:') &&
      field !== '__section' &&
      !field.startsWith('countdownCell:');
    const freeLayout = keyLooksText
      ? {
          x: payload.freeLayout.x,
          y: payload.freeLayout.y,
          ...(payload.freeLayout.width != null ? { width: payload.freeLayout.width } : null),
          ...(payload.freeLayout.rotate != null ? { rotate: payload.freeLayout.rotate } : null),
        }
      : payload.freeLayout;
    const nextMeta = {
      ...(current.meta || {}),
      elementFreeLayouts: {
        ...prevMap,
        [key]: freeLayout,
      },
    };
    // Spec heuristic grow (works before paint); DOM fit below after push.
    // Capture PREV free height BEFORE expand — expand grows in place and used to
    // skip reflow when "needed" already matched the expanded height, leaving the
    // next free section painted on top.
    const prevParentFree = (() => {
      const parent = current.blocks.find((b) => b.id === blockId);
      if (!parent) return null;
      return resolveFreeLayoutForViewport(
        parent.positionMode,
        parent.freeLayout,
        parent.responsiveFreeLayout,
        payload.viewport,
      );
    })();
    let nextBlocks = expandBlocksToFitElementLayouts(
      current.blocks,
      nextMeta.elementFreeLayouts as Record<string, LandingPageFreeLayout>,
      payload.viewport,
    );
    // Prefer live DOM bottom (offset-mode y is translate, not section-absolute).
    let domNeeded = 0;
    const shell = document.querySelector(
      `[data-lp-block-id="${CSS.escape(blockId)}"][data-lp-section-chrome="1"]`,
    ) as HTMLElement | null;
    if (shell) {
      const scale = readCanvasPointerScale(shell);
      domNeeded = measureSectionContentHeightCss(shell, scale) + SECTION_CONTENT_FIT_PADDING;
    }
    const parent = nextBlocks.find((b) => b.id === blockId);
    const parentFree = parent
      ? resolveFreeLayoutForViewport(
          parent.positionMode,
          parent.freeLayout,
          parent.responsiveFreeLayout,
          payload.viewport,
        )
      : null;
    if (prevParentFree && parentFree) {
      const childBottom =
        Math.max(0, freeLayout.y ?? 0) +
        Math.max(28, freeLayout.height ?? 48) +
        SECTION_CONTENT_FIT_PADDING;
      const needed = Math.max(
        parentFree.height || 0,
        childBottom,
        domNeeded > 0 ? Math.min(domNeeded, 2400) : 0,
      );
      nextBlocks = reflowFreeSectionsAfterChange(
        nextBlocks,
        blockId,
        prevParentFree,
        ensureSectionFreeLayoutHeight({ ...parentFree, height: needed }),
        payload.viewport,
      );
    } else if (parentFree) {
      const childBottom =
        Math.max(0, freeLayout.y ?? 0) +
        Math.max(28, freeLayout.height ?? 48) +
        SECTION_CONTENT_FIT_PADDING;
      const needed = Math.max(
        parentFree.height || 0,
        childBottom,
        domNeeded > 0 ? Math.min(domNeeded, 2400) : 0,
      );
      if (needed > (parentFree.height || 0) + 1) {
        nextBlocks = reflowFreeSectionsAfterChange(
          nextBlocks,
          blockId,
          parentFree,
          ensureSectionFreeLayoutHeight({ ...parentFree, height: needed }),
          payload.viewport,
        );
      }
    } else {
      // Flow parent: expand already set minHeight; pack free siblings if any remain.
      nextBlocks = packFreeSectionsVertical(nextBlocks, payload.viewport);
    }
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          blocks: nextBlocks,
          meta: nextMeta,
        },
        [`${key}.freeLayout`],
      ),
    );
    // After paint: precise DOM measure (transform-aware) + sibling reflow, folded into this step.
    // Skip for registration-row section offsets so moving a block down doesn't inflate its own minHeight.
    const isRegSectionMove =
      field === '__section' || shell?.getAttribute('data-lp-in-registration-row') === '1';
    if (!isRegSectionMove) {
      const commitRev = revisionRef.current;
      requestAnimationFrame(() => {
        if (revisionRef.current === commitRev) {
          fitSectionToContent(blockId, payload.viewport, { mergeLastHistory: true });
        }
      });
    }
  }

  /** Corner resize: geometry and typography share one history entry. */
  function commitTextBoxResize(
    blockId: string,
    field: string,
    payload: {
      width: number;
      height: number;
      fontSize?: number;
      lineHeight?: number | string;
      letterSpacing?: string;
      scaleTypography?: boolean;
      freeLayout: LandingPageFreeLayout;
      viewport: Viewport;
    },
  ) {
    if (!guardSectionUnlocked(blockId)) return;
    const key = elementStyleKey(blockId, field);
    const current = prepareFlowEdit(
      prepareFlowEdit(specRef.current, blockId, field),
      blockId,
      '__size:' + field,
    );
    const meta = (current.meta && typeof current.meta === 'object' ? current.meta : {}) as {
      inlineTextStyles?: Record<string, LandingPageInlineTextStyle>;
      elementFreeLayouts?: Record<string, LandingPageFreeLayout>;
      responsiveInlineTextStyles?: Record<
        string,
        Partial<Record<Viewport, LandingPageInlineTextStyle>>
      >;
    };
    const prevStyles = meta.inlineTextStyles || {};
    const prev = { ...(prevStyles[key] || {}) };
    const merged = {
      ...prev,
      width: payload.width,
      height: Math.max(28, Math.round(payload.height)),
      ...(payload.scaleTypography && typeof payload.fontSize === 'number' && payload.fontSize > 0
        ? {
            fontSize: payload.fontSize,
            fontSizeUnit: 'px' as const,
            ...(payload.lineHeight != null ? { lineHeight: payload.lineHeight } : null),
            ...(payload.letterSpacing != null ? { letterSpacing: payload.letterSpacing } : null),
          }
        : null),
    } as LandingPageInlineTextStyle & Record<string, unknown>;
    const freeLayoutHug = {
      x: payload.freeLayout.x,
      y: payload.freeLayout.y,
      width: payload.freeLayout.width,
    };
    const prevRespMap = meta.responsiveInlineTextStyles || {};
    const prevViewport = prevRespMap[key] || {};
    const prevFree = meta.elementFreeLayouts || {};
    let nextBlocks = current.blocks;
    const nextFreeMap: Record<string, LandingPageFreeLayout> = { ...prevFree };
    const parent = current.blocks.find((b) => b.id === blockId);
    const parentFree = parent
      ? resolveFreeLayoutForViewport(
          parent.positionMode,
          parent.freeLayout,
          parent.responsiveFreeLayout,
          payload.viewport,
        )
      : null;

    if (parent && !parent.sectionPlacement && isLpTextLayerBlock(parent)) {
      const base = parentFree || { x: 0, y: 0, width: payload.width, height: payload.height };
      const nextHeight = Math.max(72, Math.round(payload.height) + 12);
      const nextSection = clampAbsoluteFreeLayout({
        ...base,
        x: Math.round((base.x || 0) + (payload.freeLayout.x || 0)),
        y: Math.round((base.y || 0) + (payload.freeLayout.y || 0)),
        width: Math.max(80, Math.round(payload.width) + 8),
        height: nextHeight,
        reserveHeight: nextHeight,
      });
      delete nextFreeMap[key];
      nextBlocks = reflowFreeSectionsAfterChange(
        current.blocks.map((b) =>
          b.id === blockId
            ? ({
                ...b,
                positionMode: 'free' as const,
                freeLayout: nextSection,
                spacing: 'none' as const,
              } as LandingPageBlock)
            : b,
        ),
        blockId,
        base,
        nextSection,
        payload.viewport,
      );
    } else {
      nextFreeMap[key] = freeLayoutHug;
      // Grow parent free section if child bottom exceeds committed height — always
      // reflow from PREV layout when height changes (never grow in place only).
      if (parentFree) {
        const childBottom =
          Math.max(0, payload.freeLayout.y) +
          Math.max(28, payload.height) +
          SECTION_CONTENT_FIT_PADDING;
        let domNeeded = 0;
        const shell = document.querySelector(
          `[data-lp-block-id="${CSS.escape(blockId)}"][data-lp-section-chrome="1"]`,
        ) as HTMLElement | null;
        if (shell) {
          const scale = readCanvasPointerScale(shell);
          domNeeded = measureSectionContentHeightCss(shell, scale) + SECTION_CONTENT_FIT_PADDING;
        }
        const needed = Math.max(
          parentFree.height || 0,
          childBottom,
          domNeeded > 0 ? Math.min(domNeeded, 2400) : 0,
        );
        if (needed > (parentFree.height || 0) + 1) {
          nextBlocks = reflowFreeSectionsAfterChange(
            current.blocks,
            blockId,
            parentFree,
            ensureSectionFreeLayoutHeight({ ...parentFree, height: needed }),
            payload.viewport,
          );
        } else {
          nextBlocks = packFreeSectionsVertical(current.blocks, payload.viewport);
        }
      }
    }
    pushHistory(
      markLandingPageUserEdits(
        {
          ...current,
          blocks: nextBlocks,
          meta: {
            ...(current.meta || {}),
            inlineTextStyles: { ...prevStyles, [key]: merged },
            responsiveInlineTextStyles: {
              ...prevRespMap,
              [key]: { ...prevViewport, [payload.viewport]: merged },
            },
            elementFreeLayouts: nextFreeMap,
          },
        },
        [`${key}.textBoxResize`],
      ),
    );
    const resizeRev = revisionRef.current;
    requestAnimationFrame(() => {
      if (revisionRef.current === resizeRev) {
        fitSectionToContent(blockId, payload.viewport, { mergeLastHistory: true });
      }
    });
  }

  function commitItemFreeLayout(
    blockId: string,
    itemId: string,
    payload: {
      positionMode: 'free';
      freeLayout: LandingPageFreeLayout;
      viewport: Viewport;
    },
  ) {
    // Mobile without explicit item free layout stays flow — skip writing mobile free coords
    // into the shared item freeLayout when viewport is mobile would break phones; store only
    // when desktop/tablet (item schema has single freeLayout).
    if (payload.viewport === 'mobile') return;
    const edited = prepareFlowEdit(specRef.current, blockId, itemId);
    const next = {
      ...edited,
      blocks: edited.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const row = b as LandingPageBlock & {
          items?: Array<Record<string, unknown>>;
          plans?: Array<Record<string, unknown>>;
        };
        if (Array.isArray(row.items)) {
          return {
            ...row,
            items: row.items.map((it) =>
              it.id === itemId
                ? { ...it, positionMode: 'free', freeLayout: payload.freeLayout }
                : it,
            ),
          } as LandingPageBlock;
        }
        if (Array.isArray(row.plans)) {
          return {
            ...row,
            plans: row.plans.map((it) =>
              it.id === itemId
                ? { ...it, positionMode: 'free', freeLayout: payload.freeLayout }
                : it,
            ),
          } as LandingPageBlock;
        }
        return b;
      }),
    };
    pushHistory(markLandingPageUserEdits(next, [`${blockId}.item.${itemId}.freeLayout`]));
    const itemRev = revisionRef.current;
    requestAnimationFrame(() => {
      if (revisionRef.current === itemRev) {
        fitSectionToContent(blockId, payload.viewport, { mergeLastHistory: true });
      }
    });
  }

  const canvasActionRef = useRef({
    updateBlockFieldLive,
    updateBlockFieldCommit,
    patchInlineTextStyle,
    dupBlock,
    dupItem,
    removeBlock,
    removeBlocks,
    hideCanvasElements,
    deleteToolbarTarget,
    deleteCanvasSelection,
    moveBlock,
    reorderBlockById,
    reorderListItem,
    focusInspectorAi,
    triggerReplaceImage,
    deselectCanvas,
    commitBlockFreeLayout,
    commitItemFreeLayout,
    commitElementFreeLayout,
    commitTextBoxResize,
    insertSidebarPreset,
    copyBlockToClipboard,
    copyStyleToClipboard,
    saveTextAsset,
    syncDesignFromMobile,
    toggleElementHidden,
    toggleElementLock,
    openTextAiPrompt,
  });
  canvasActionRef.current = {
    updateBlockFieldLive,
    updateBlockFieldCommit,
    patchInlineTextStyle,
    dupBlock,
    dupItem,
    removeBlock,
    removeBlocks,
    hideCanvasElements,
    deleteToolbarTarget,
    deleteCanvasSelection,
    moveBlock,
    reorderBlockById,
    reorderListItem,
    focusInspectorAi,
    triggerReplaceImage,
    deselectCanvas,
    commitBlockFreeLayout,
    commitItemFreeLayout,
    commitElementFreeLayout,
    commitTextBoxResize,
    insertSidebarPreset,
    copyBlockToClipboard,
    copyStyleToClipboard,
    saveTextAsset,
    syncDesignFromMobile,
    toggleElementHidden,
    toggleElementLock,
    openTextAiPrompt,
  };

  const canvasHandlers: LandingPageCanvasHandlers = useMemo(
    () => ({
      getElementLayer: (blockId, field) =>
        readCanvasElementLayer(
          specRef.current.blocks.find((b) => b.id === blockId)?.style as
            Record<string, unknown> | undefined,
          blockId,
          field,
        ),
      selection: primaryTarget
        ? {
            blockId: primaryTarget.blockId,
            element: primaryTarget.element,
            field: primaryTarget.field,
            ...(rowSelection ? { rowId: rowSelection.rowId, colId: rowSelection.colId } : {}),
          }
        : null,
      isRowLayoutDisabled: runtimeRowLayoutDisabled,
      onRequestAddElement: (target) => openContextualElementPickerRef.current(target),
      onSectionEdgeInsert: (sectionId, edge, action) =>
        handleSectionEdgeInsertRef.current(sectionId, edge, action),
      onResizeRowColumns: handleResizeRowColumns,
      onResizeRowColumnsCancel: handleResizeRowColumnsCancel,
      onAddColumnToRow: handleAddColumnToRow,
      onSelectRow: (sectionId, rowId) => {
        setRowSelection({ sectionId, rowId });
        selectCanvas({ blockId: sectionId, element: 'section', rowId });
        if (inspectorDesktop) setInspectorPanelOpen(true);
        setInspectorRailSurface('element');
      },
      onSelectColumn: (sectionId, rowId, colId) => {
        setRowSelection({ sectionId, rowId, colId });
        selectCanvas({ blockId: sectionId, element: 'section', rowId, colId });
        if (inspectorDesktop) setInspectorPanelOpen(true);
        setInspectorRailSurface('element');
      },
      selectedElementIds,
      primarySelectedId,
      onSelect: (next: LandingPageCanvasSelection, opts?: LpSelectOptions) => {
        // Keep in sync with selectCanvas — canvas InlineText uses this path (startEdit).
        selectCanvasRef.current(next, opts);
      },
      onMarqueeSelect: (targets: LpSelectionTarget[], opts?: LpSelectOptions) => {
        setCanvasSelection((prev) =>
          applyMarqueeSelection(prev.ids, prev.primaryId, targets, opts),
        );
      },
      isSelected: (target) => {
        const element = (parseElementKey(target.element) ||
          target.element ||
          'section') as LandingPageCanvasElementKey;
        const normalized = normalizeLpSelectionTarget({
          blockId: target.blockId,
          element,
          field: target.field,
        });
        return selectedElementIds.some((id) => lpSelectionKeyMatches(id, normalized));
      },
      isPrimarySelected: (target) => {
        if (selectedElementIds.length > 1) return false;
        const element = (parseElementKey(target.element) ||
          target.element ||
          'section') as LandingPageCanvasElementKey;
        const normalized = normalizeLpSelectionTarget({
          blockId: target.blockId,
          element,
          field: target.field,
        });
        return lpSelectionKeyMatches(primarySelectedId, normalized);
      },
      isSectionPrimary: (blockId) => {
        if (!primarySelectedId) return false;
        const p = parseLpSelectionKey(primarySelectedId);
        return Boolean(p && p.blockId === blockId && isSectionLevelElement(p.element) && !p.field);
      },
      onDeselect: () => canvasActionRef.current.deselectCanvas(),
      onFieldLive: (blockId, field, value) =>
        canvasActionRef.current.updateBlockFieldLive(blockId, field, value),
      onFieldCommit: (blockId, field, value) =>
        canvasActionRef.current.updateBlockFieldCommit(blockId, field, value),
      onDuplicate: (blockId) => {
        const el = selectedElement;
        const prefer =
          el === 'headline' ||
          el === 'subheadline' ||
          el === 'body' ||
          el === 'cta' ||
          (typeof el === 'string' && el.startsWith('item:'))
            ? el
            : undefined;
        canvasActionRef.current.dupBlock(blockId, prefer);
      },
      onDuplicateItem: (blockId, itemId) => canvasActionRef.current.dupItem(blockId, itemId),
      onDelete: (blockId) => {
        const key = canvasSelectionRef.current.primaryId;
        const parsed = key ? parseLpSelectionKey(key) : null;
        if (
          parsed?.blockId === blockId &&
          (parsed.field || !isSectionLevelElement(parsed.element))
        ) {
          canvasActionRef.current.deleteToolbarTarget(parsed);
          return;
        }
        canvasActionRef.current.removeBlock(blockId);
      },
      onDeleteTarget: (target) => {
        canvasActionRef.current.deleteToolbarTarget({
          blockId: target.blockId,
          element: target.element || 'section',
          field: target.field,
        });
      },
      onToggleFreePosition: (blockId) => toggleBlockFreePosition(blockId),
      onMove: (blockId, direction) => canvasActionRef.current.moveBlock(blockId, direction),
      onReorderBlock: (fromId, toId) => canvasActionRef.current.reorderBlockById(fromId, toId),
      onReorderItem: (blockId, fromItemId, toItemId) =>
        canvasActionRef.current.reorderListItem(blockId, fromItemId, toItemId),
      onInsertSidebarPreset: (payload, pos) =>
        canvasActionRef.current.insertSidebarPreset(payload, pos),
      onApplyBlockImage: (blockId, url, opts) => {
        applyBlockImage(blockId, url, opts);
        pickerInsertPosRef.current = null;
        setMediaOpen(false);
      },
      onAi: (blockId) => canvasActionRef.current.focusInspectorAi(blockId),
      onReplaceImage: (blockId) => canvasActionRef.current.triggerReplaceImage(blockId),
      onSectionBackgroundAction: (blockId, action) =>
        handleSectionBackgroundAction(blockId, action),
      onContentImageAction: (blockId, element, action) =>
        handleContentImageAction(blockId, element, action),
      getSectionBackgroundMeta: (blockId) => {
        const b = specRef.current.blocks.find((row) => row.id === blockId);
        if (!b) return { hasImage: false, hasAnyBg: false, motion: undefined };
        const st = (b.style || {}) as { lpBgMotion?: string; lpBgZIndex?: string };
        return {
          hasImage: sectionHasBackgroundImage(b),
          hasAnyBg: sectionHasAnyBackground(b),
          motion:
            typeof st.lpBgMotion === 'string' && st.lpBgMotion && st.lpBgMotion !== 'none'
              ? st.lpBgMotion
              : undefined,
          zIndex: st.lpBgZIndex ? Number(st.lpBgZIndex) : undefined,
        };
      },
      getContentImageMeta: (blockId, element) => {
        const b = specRef.current.blocks.find((row) => row.id === blockId);
        if (!b) return { hasImage: false, hasAnyBg: false };
        const el = element || 'image';
        if (typeof el === 'string' && el.startsWith('item:')) {
          const itemId = el.slice(5);
          const row = b as LandingPageBlock & {
            items?: Array<{
              id: string;
              imageUrl?: string | null;
              imageStyle?: { bgColor?: string };
            }>;
          };
          const item = row.items?.find((it) => it.id === itemId);
          return {
            hasImage: Boolean(item?.imageUrl),
            hasAnyBg: Boolean(item?.imageStyle?.bgColor),
          };
        }
        if (typeof el === 'string' && el.startsWith('grid:')) {
          const idx = Number(el.slice(5));
          const st = (b.style || {}) as Record<string, unknown>;
          let images: string[] = [];
          try {
            const parsed = JSON.parse(String(st.lpGridImages || '[]'));
            images = Array.isArray(parsed) ? parsed.map((u) => String(u || '')) : [];
          } catch {
            images = [];
          }
          let styles: Array<{ bgColor?: string }> = [];
          try {
            const parsed = JSON.parse(String(st.lpGridImageStyles || '[]'));
            styles = Array.isArray(parsed) ? parsed : [];
          } catch {
            styles = [];
          }
          return {
            hasImage: Boolean(images[idx]),
            hasAnyBg: Boolean(styles[idx]?.bgColor),
          };
        }
        const url = (b as { imageUrl?: string | null }).imageUrl;
        const st = (b as { imageStyle?: { bgColor?: string } }).imageStyle;
        return {
          hasImage: Boolean(url),
          hasAnyBg: Boolean(st?.bgColor),
        };
      },
      getElementCustomClass: (blockId, element) => {
        const b = specRef.current.blocks.find((row) => row.id === blockId);
        if (!b) return '';
        return readElementCustomClass(
          (b.style || {}) as Record<string, unknown>,
          String(element || ''),
        );
      },
      getElementCustomCssStyle: (blockId, element) => {
        const b = specRef.current.blocks.find((row) => row.id === blockId);
        if (!b) return {};
        return readElementCustomCssStyle(
          (b.style || {}) as Record<string, unknown>,
          String(element || ''),
        );
      },
      getSectionBackgroundPaint: (blockId) => {
        const b = specRef.current.blocks.find((row) => row.id === blockId);
        if (!b || !sectionHasBackgroundImage(b)) return null;
        const st = (b.style || {}) as Record<string, unknown>;
        const flip = parseSectionBgFlip(st as { lpBgFlip?: string });
        const zRaw = st.lpBgZIndex;
        const z = typeof zRaw === 'string' || typeof zRaw === 'number' ? Number(zRaw) : 0;
        return {
          backgroundImage: (st.backgroundImage as string) || undefined,
          backgroundSize: (st.backgroundSize as string) || 'cover',
          backgroundPosition: (st.backgroundPosition as string) || 'center',
          backgroundRepeat: (st.backgroundRepeat as string) || 'no-repeat',
          transform: flip.x || flip.y ? `scale(${flip.x ? -1 : 1}, ${flip.y ? -1 : 1})` : undefined,
          zIndex: Number.isFinite(z) ? z : 0,
        };
      },
      canReplaceImage: (blockId: string) => {
        const b = specRef.current.blocks.find((row) => row.id === blockId);
        if (!b) return false;
        if ('imageUrl' in b) return true;
        if (b.type === 'Gallery' || b.type === 'Product' || b.type === 'Hero') return true;
        if (
          b.type === 'CTA' &&
          isLandingPageBoxStyle(b.style as Record<string, unknown> | undefined)
        ) {
          return true;
        }
        return false;
      },
      getTextStyle: (blockId, field) => {
        return agencyPortfolioInlineStyle(specRef.current, `${blockId}::${field}`, viewport);
      },
      onTextStyleChange: (blockId, field, patch) =>
        canvasActionRef.current.patchInlineTextStyle(blockId, field, patch),
      viewport,
      getBlockFreeLayout: (blockId) => {
        const b = flowViewRef.current.blocks.find((row) => row.id === blockId);
        if (!b) return null;
        const resolved = resolveFreeLayoutForViewport(
          b.positionMode,
          b.freeLayout,
          b.responsiveFreeLayout,
          viewport,
        );
        // Drop legacy off-canvas free coords (e.g. y=2328) so section stays visible.
        if (
          resolved &&
          (resolved.x > 2400 || resolved.y > 2400 || resolved.x < -40 || resolved.y < -40)
        ) {
          return null;
        }
        return resolved;
      },
      onFreeLayoutCommit: (blockId, payload) =>
        canvasActionRef.current.commitBlockFreeLayout(blockId, payload),
      getItemFreeLayout: (blockId, itemId) => {
        if (viewport === 'mobile') return null;
        const b = specRef.current.blocks.find((row) => row.id === blockId) as
          | (LandingPageBlock & {
              items?: Array<{
                id: string;
                positionMode?: string;
                freeLayout?: LandingPageFreeLayout;
              }>;
              plans?: Array<{
                id: string;
                positionMode?: string;
                freeLayout?: LandingPageFreeLayout;
              }>;
            })
          | undefined;
        const item =
          b?.items?.find((it) => it.id === itemId) || b?.plans?.find((it) => it.id === itemId);
        if (!item || item.positionMode !== 'free' || !item.freeLayout) return null;
        // Reject legacy canvas-absolute saves that made cards vanish.
        const fl = item.freeLayout;
        if (Math.abs(fl.x) > ELEMENT_FREE_MAX_X_PX || Math.abs(fl.y) > ELEMENT_FREE_MAX_Y_PX)
          return null;
        return visibleStoredLayout(b, itemId, fl);
      },
      onItemFreeLayoutCommit: (blockId, itemId, payload) =>
        canvasActionRef.current.commitItemFreeLayout(blockId, itemId, payload),
      getElementFreeLayout: (blockId, field) => {
        if (viewport === 'mobile' || viewport === 'tablet') return null;
        const block = specRef.current.blocks.find((b) => b.id === blockId);
        // Text-layer sections own position via section.freeLayout — never paint a
        // second element translate (double transform / cross-section overlap).
        if (
          block &&
          isLpTextLayerBlock(block) &&
          !field.startsWith('__element:') &&
          field !== '__section'
        ) {
          return null;
        }
        const map =
          (
            specRef.current.meta as
              { elementFreeLayouts?: Record<string, LandingPageFreeLayout> } | undefined
          )?.elementFreeLayouts || {};
        const fl = map[`${blockId}::${field}`];
        if (!fl) return null;
        if (Math.abs(fl.x) > ELEMENT_FREE_MAX_X_PX || Math.abs(fl.y) > ELEMENT_FREE_MAX_Y_PX)
          return null;
        return visibleStoredLayout(block, field, fl);
      },
      onElementFreeLayoutCommit: (blockId, field, payload) =>
        canvasActionRef.current.commitElementFreeLayout(blockId, field, payload),
      onTextBoxResizeCommit: (blockId, field, payload) =>
        canvasActionRef.current.commitTextBoxResize(blockId, field, payload),
      onTextToolbarCopy: (blockId) => canvasActionRef.current.copyBlockToClipboard(blockId),
      onTextToolbarCopyStyle: (blockId) => canvasActionRef.current.copyStyleToClipboard(blockId),
      onTextToolbarSaveAsset: (blockId, field) =>
        canvasActionRef.current.saveTextAsset(blockId, field),
      onTextToolbarSyncFromMobile: (blockId, field) =>
        canvasActionRef.current.syncDesignFromMobile(blockId, field),
      onTextToolbarToggleHidden: (blockId, field) =>
        canvasActionRef.current.toggleElementHidden(blockId, field),
      onTextToolbarToggleLock: (blockId, field) =>
        canvasActionRef.current.toggleElementLock(blockId, field),
      onTextToolbarAiPrompt: (blockId, field, anchorRect) =>
        canvasActionRef.current.openTextAiPrompt(blockId, field, anchorRect),
      isTextElementHidden: (blockId, field) => {
        const key = elementStyleKey(blockId, field);
        return Boolean(
          (specRef.current.meta as { elementHidden?: Record<string, boolean> } | undefined)
            ?.elementHidden?.[key],
        );
      },
      isTextElementLocked: (blockId, field) => {
        if (isSectionLocked(blockId)) return true;
        const key = elementStyleKey(blockId, field);
        return Boolean(
          (specRef.current.meta as { elementLocked?: Record<string, boolean> } | undefined)
            ?.elementLocked?.[key],
        );
      },
      isBlockLocked: (blockId) => isSectionLocked(blockId),
      isNewlyCreatedSection: (blockId) => newlyCreatedSectionIdsRef.current.has(blockId),
    }),
    [
      primaryTarget,
      selectedElementIds,
      primarySelectedId,
      selectedElement,
      viewport,
      newlyCreatedSectionIds,
    ],
  );

  const lpSectionCount = useMemo(
    () => spec.blocks.filter((b) => !b.sectionPlacement && b.enabled).length,
    [spec.blocks],
  );
  const lpPreviewSummary = useMemo(() => {
    const activeBlock = selectedId ? spec.blocks.find((b) => b.id === selectedId) : undefined;
    const firstTextBlock =
      activeBlock ||
      spec.blocks.find(
        (b) =>
          b.enabled &&
          ((typeof (b as { headline?: string }).headline === 'string' &&
            (b as { headline?: string }).headline?.trim()) ||
            (typeof (b as { subheadline?: string }).subheadline === 'string' &&
              (b as { subheadline?: string }).subheadline?.trim())),
      );
    const rec = (firstTextBlock || {}) as { headline?: string; subheadline?: string };
    return clampPreviewText([rec.headline, rec.subheadline].filter(Boolean).join(' — '), 200);
  }, [selectedId, spec.blocks]);
  const lpDirtyDraft = Boolean(
    page?.id && !sessionPublished && (sessionEdited || Boolean(pendingLocalDraft)),
  );
  const lpDockFields = useMemo(
    () => [
      { label: 'Số Section', value: String(lpSectionCount) },
      {
        label: 'Khung nhìn',
        value: viewport === 'mobile' ? 'Di động' : viewport === 'tablet' ? 'Tablet' : 'Desktop',
      },
    ],
    [lpSectionCount, viewport],
  );

  useWorkspaceDockTracker({
    tabKey: 'landing-pages',
    subLabel: 'Trình dựng Landing Page',
    resumeHref: `/landing-pages/builder/${pageId}`,
    previewTitle: page?.name || spec.seo?.title || 'Landing Page',
    previewSummary: lpPreviewSummary,
    previewFields: lpDockFields,
    progressLabel: dirtyRef.current ? 'Đang sửa (chưa lưu)' : 'Đã lưu nháp tạm',
    dirty: lpDirtyDraft,
    enabled: Boolean(pageId),
    suppressAutoClear: true,
  });

  async function publish(selection?: LandingPagePublishSelection): Promise<string | null> {
    if (publishing) return null;
    if (saveConflictRef.current) {
      setPublishPublicPath(null);
      setSaveMsg('Có bản mới hơn ở nơi khác — bấm "Tải bản mới nhất" trước khi publish');
      return null;
    }
    setPublishing(true);
    setPublishPublicPath(null);
    try {
      // LP-PUB-001/002: flush latest canvas (specRef) and wait for in-flight autosave.
      await persist(specRef.current, page?.name, { manual: true, wait: true });
      if (dirtyRef.current || autosaveInflightRef.current) {
        setSaveMsg(
          saveConflictRef.current
            ? 'Có bản mới hơn ở nơi khác — bấm "Tải bản mới nhất" trước khi publish'
            : 'Không lưu kịp trước publish — thử lại',
        );
        return null;
      }
      let updated: PagePayload;
      try {
        updated = await apiClient<PagePayload>(`/landing-pages/${pageId}/publish`, {
          method: 'POST',
          body: JSON.stringify({ clientRevision: ackedRevisionRef.current, ...selection }),
        });
      } catch (e) {
        setSaveMsg(e instanceof Error ? e.message : 'Publish thất bại — bản công khai chưa đổi');
        throw e;
      }
      setPage(updated);
      clearLocalLandingDraft(pageId);
      setSessionEdited(false);
      setSessionPublished(true);
      dock?.dismissSession('landing-pages');
      const publicPath =
        updated.publicUrl || updated.publicPath || (updated.slug ? `/p/${updated.slug}` : null);
      setPublishPublicPath(publicPath);
      const fresh =
        (updated.publicCacheRefresh?.ok ?? false) || (await revalidatePublicLandingPage(pageId));
      setSaveMsg(
        fresh
          ? 'Đã xuất bản thành công'
          : 'Đã xuất bản. Cache trang công khai chưa làm mới — tải lại sau ít phút',
      );
      return publicPath;
    } finally {
      setPublishing(false);
    }
  }

  const templateEditSlug =
    page?.slug && page.slug.startsWith('tpl-edit-') ? page.slug.slice('tpl-edit-'.length) : null;
  const [templateSaving, setTemplateSaving] = useState(false);

  /** Admin đang sửa mẫu gốc: lưu bản hiện tại vào mẫu (và tuỳ chọn xuất bản cho người dùng). */
  async function saveToTemplate(publishToUsers: boolean) {
    if (!templateEditSlug || templateSaving) return;
    if (saveConflictRef.current) {
      setSaveMsg('Có bản mới hơn ở nơi khác — bấm "Tải bản mới nhất" trước khi lưu mẫu');
      return;
    }
    setTemplateSaving(true);
    try {
      await persist(specRef.current, page?.name, { manual: true, wait: true });
      if (dirtyRef.current || autosaveInflightRef.current) {
        setSaveMsg('Không lưu kịp bản nháp — thử lại');
        return;
      }
      await apiClient(
        `/landing-pages/templates/${encodeURIComponent(templateEditSlug)}/save-from-session`,
        {
          method: 'POST',
          body: JSON.stringify({ publish: publishToUsers }),
        },
      );
      setSaveMsg(
        publishToUsers
          ? 'Đã lưu và xuất bản mẫu gốc. Người dùng sẽ thấy bản mới khi tạo trang.'
          : 'Đã lưu vào mẫu gốc (bản nháp). Bấm "Lưu & xuất bản mẫu" để người dùng thấy.',
      );
      if (publishToUsers) {
        setSessionEdited(false);
        setSessionPublished(true);
        dock?.dismissSession('landing-pages');
      }
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : 'Không lưu được vào mẫu gốc');
    } finally {
      setTemplateSaving(false);
    }
  }

  async function viewLive() {
    flushCanvasEdit();
    setOpenAfterPublish(true);
    setPublishDialogOpen(true);
  }

  async function confirmPublish(selection: LandingPagePublishSelection) {
    // Reserve the popup in the user click handler, before autosave/network awaits.
    const preview = openAfterPublish ? window.open('about:blank', '_blank') : null;
    if (preview) preview.opener = null;
    try {
      const url = await publish(selection);
      if (!url)
        throw new Error('Chưa lưu xong bản nháp. Kiểm tra thông báo lưu và thử xuất bản lại.');
      if (preview) {
        const target = new URL(url, window.location.origin);
        target.searchParams.set('v', String(Date.now()));
        preview.location.replace(target.toString());
      }
    } catch (error) {
      if (preview) preview.close();
      throw error;
    }
  }

  async function withDoctorRetry<T>(fn: () => Promise<T>): Promise<T> {
    let lastErr: unknown;
    for (let attempt = 0; attempt < LP_AI_RETRY_MAX_ATTEMPTS; attempt++) {
      try {
        return await fn();
      } catch (e) {
        lastErr = e;
        const status = e instanceof ApiError ? e.statusCode : 0;
        if (!shouldRetryLpAiHttpStatus(status) || attempt >= LP_AI_RETRY_MAX_ATTEMPTS - 1) {
          throw e;
        }
        setDoctorError(
          e instanceof Error
            ? `${e.message} — đang thử lại (${attempt + 1}/${LP_AI_RETRY_MAX_ATTEMPTS})…`
            : 'Lỗi tạm thời — đang thử lại…',
        );
        await new Promise((r) => setTimeout(r, lpAiRetryDelayMs(attempt)));
      }
    }
    throw lastErr;
  }

  async function runPageDoctor() {
    try {
      setDoctorBusy(true);
      setDoctorOpen(true);
      setDoctorError(null);
      const res = await withDoctorRetry(() =>
        apiClient<{ report: NonNullable<typeof doctorReport> }>(
          `/landing-pages/${pageId}/page-doctor`,
          { method: 'POST', body: JSON.stringify({}) },
        ),
      );
      setDoctorReport(res.report);
      const sel: Record<string, boolean> = {};
      for (const p of res.report.patches || []) sel[p.id] = true;
      setSelectedPatches(sel);
    } catch (e) {
      const msg =
        e instanceof ApiError && e.statusCode === 429
          ? 'Quá nhiều yêu cầu (429) — đợi rồi thử lại. Bản nháp không đổi.'
          : e instanceof Error
            ? e.message
            : 'Page Doctor lỗi';
      setDoctorError(msg);
      setSaveMsg(msg);
      // Keep modal open with error so Builder stays usable; draft untouched.
    } finally {
      setDoctorBusy(false);
    }
  }

  async function applyDoctorPatches() {
    if (!doctorReport) return;
    const selectedPatchIds = Object.entries(selectedPatches)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (!selectedPatchIds.length) {
      setSaveMsg('Chọn ít nhất 1 đề xuất');
      return;
    }
    if (!doctorIdemRef.current) {
      doctorIdemRef.current =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `doc-${Date.now()}`;
    }
    const beforeSpec = cloneSpec(spec);
    try {
      setDoctorBusy(true);
      setDoctorError(null);
      const updated = await withDoctorRetry(() =>
        apiClient<
          PagePayload & {
            draftSpec: LandingPageSpec;
            undoVersion?: number;
            canUndo?: boolean;
          }
        >(`/landing-pages/${pageId}/page-doctor/apply`, {
          method: 'POST',
          body: JSON.stringify({
            report: doctorReport,
            selectedPatchIds,
            idempotencyKey: doctorIdemRef.current,
          }),
        }),
      );
      setSpec(sanitizeLandingPagePersistSpec(updated.draftSpec));
      setPage({ ...page!, ...updated });
      dirtyRef.current = true;
      setSessionEdited(true);
      setSessionPublished(false);
      revisionRef.current += 1;
      if (typeof updated.undoVersion === 'number') {
        setDoctorUndoVersion(updated.undoVersion);
      }
      doctorIdemRef.current = null;
      setSaveMsg('Đã Apply tối ưu — sẽ autosave. Có thể Hoàn tác.');
      setDoctorOpen(false);
    } catch (e) {
      // Never apply partial client-side — restore local view to pre-attempt draft.
      setSpec(beforeSpec);
      const msg =
        e instanceof ApiError && (e.statusCode === 429 || e.statusCode >= 500)
          ? `${e.message} — thử lại. Bản nháp không đổi.`
          : e instanceof Error
            ? e.message
            : 'Apply Page Doctor thất bại';
      setDoctorError(msg);
      setSaveMsg(msg);
    } finally {
      setDoctorBusy(false);
    }
  }

  async function undoDoctorApply() {
    if (doctorUndoVersion == null) return;
    try {
      setDoctorBusy(true);
      const updated = await apiClient<PagePayload & { draftSpec: LandingPageSpec }>(
        `/landing-pages/${pageId}/versions/${doctorUndoVersion}/restore`,
        { method: 'POST', body: JSON.stringify({ note: 'undo-page-doctor' }) },
      );
      const restored = sanitizeLandingPagePersistSpec(updated.draftSpec);
      setSpec(restored);
      setPage({ ...page!, ...updated });
      dirtyRef.current = false;
      revisionRef.current = readClientRevision(restored);
      saveConflictRef.current = false;
      setSaveConflict(false);
      setDoctorUndoVersion(null);
      setSaveMsg('Đã hoàn tác Page Doctor — version mới đã lưu lịch sử');
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : 'Hoàn tác thất bại');
    } finally {
      setDoctorBusy(false);
    }
  }

  if (error) {
    return <div className="rounded-lg border border-red-500/30 p-4 text-red-300">{error}</div>;
  }
  if (!page) {
    return <div className="p-6 text-sm opacity-70">Đang tải builder…</div>;
  }

  return (
    <div
      className="relative flex h-full min-h-0 min-w-0 flex-col"
      data-lp-builder-root
      data-lp-builder-vertical-toolbars="1"
      data-lp-inspector-mode={inspectorMode}
      data-lp-canvas-scroll-mode="internal"
      data-lp-fullscreen-preview={fullscreenPreview ? '1' : undefined}
      data-lp-no-double-scroll="1"
      style={{
        // App header h-16 (4rem) + LP toolbar h-11 (2.75rem)
        ['--builder-chrome-offset' as string]: `${builderChromeTop}px`,
        ['--builder-top-offset' as string]: `${builderChromeTop}px`,
        ['--lp-toolbar-h' as string]: '2.75rem',
        ['--builder-left-offset' as string]: 'calc(var(--app-sidebar-width, 16rem) + 1.5rem)',
      }}
    >
      <style>{`
        body:has([data-lp-inspector-drawer], [data-lp-media-modal], [data-lp-section-library-modal], [data-lp-button-library-modal]) [data-lp-floating-toolbar] { visibility: hidden; }
        body:has([data-lp-builder-root]) [data-lp-free-drag-handle], [data-lp-builder-root] [data-lp-resize-handle], [data-lp-builder-root] [data-lp-rotate-handle] { touch-action: none; }
      `}</style>
      <LandingPagePublishDialog
        open={publishDialogOpen}
        pageId={pageId}
        publishing={publishing}
        chatbotEnabledWithoutBot={Boolean(spec.chatbot?.enabled && !spec.chatbot?.botId)}
        onOpenChange={setPublishDialogOpen}
        onPublish={confirmPublish}
        onOpenChatbotSettings={() => {
          setPublishDialogOpen(false);
          setPageSettingsSubTab('chatbot');
          setInspectorRailSurface('page-settings');
          setInspectorPanelOpen(true);
        }}
        onDisableChatbotAndPublish={async (selection) => {
          const currentSpec = specRef.current;
          if (currentSpec.chatbot?.enabled) {
            const nextChatbot = sanitizeLandingPageChatbotConfig(
              { ...currentSpec.chatbot, enabled: false },
              { mode: 'persist' },
            );
            let nextSpec: LandingPageSpec;
            if (nextChatbot) {
              nextSpec = { ...currentSpec, chatbot: nextChatbot };
            } else {
              const { chatbot: _drop, ...rest } = currentSpec;
              void _drop;
              nextSpec = rest;
            }
            pushHistory(markLandingPageUserEdits(nextSpec, ['chatbot']));
          }
          await confirmPublish(selection);
        }}
      />
      {!fullscreenPreview && templateEditSlug ? (
        <div
          className="flex flex-wrap items-center gap-2 border-b border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-100"
          data-lp-template-edit-banner
        >
          <span className="font-semibold">Đang sửa MẪU GỐC: {templateEditSlug}</span>
          <span className="hidden opacity-80 md:inline">
            Thay đổi chỉ vào mẫu khi bạn bấm lưu. Trang của khách đã tạo trước đó không bị ảnh
            hưởng.
          </span>
          <span className="ml-auto flex gap-2">
            <button
              type="button"
              className="rounded border border-amber-300/60 px-2 py-1 hover:bg-amber-400/20 disabled:opacity-50"
              disabled={templateSaving}
              onClick={() => void saveToTemplate(false)}
            >
              Lưu vào mẫu
            </button>
            <button
              type="button"
              className="rounded bg-amber-400 px-2 py-1 font-semibold text-black hover:bg-amber-300 disabled:opacity-50"
              disabled={templateSaving}
              onClick={() => void saveToTemplate(true)}
            >
              Lưu &amp; xuất bản mẫu
            </button>
            <button
              type="button"
              className="rounded border border-amber-300/60 px-2 py-1 hover:bg-amber-400/20"
              onClick={() => router.push('/landing-pages/templates')}
            >
              Thoát
            </button>
          </span>
        </div>
      ) : null}
      {!fullscreenPreview ? (
        <LandingPageBuilderToolbar
          viewport={viewport}
          editingSurface={editingSurface}
          onEditingSurfaceChange={changeEditingSurface}
          previewOn={fullscreenPreview}
          saving={saving}
          publishing={publishing}
          pageStatus={page.status}
          publicSlug={page.slug}
          alignToCanvas
          inspectorDocked={inspectorMode === 'docked' || !inspectorDesktop}
          onBack={() => router.push('/landing-pages/pages')}
          onPreviewChange={onPreviewChange}
          onViewportChange={changeViewport}
          onOpenPanel={() => setInspectorPanelOpen((open) => !open)}
          onUndo={undo}
          onRedo={redo}
          canUndo={historyNav.undo}
          canRedo={historyNav.redo}
          onSave={() => {
            flushCanvasEdit();
            void persist(specRef.current, page.name, { manual: true });
          }}
          onPublish={() => {
            flushCanvasEdit();
            setOpenAfterPublish(false);
            setPublishDialogOpen(true);
          }}
          onViewLive={() => void viewLive()}
          onTemplateContent={
            page.templateId &&
            page.status !== 'ARCHIVED' &&
            !spec.meta?.htmlSource &&
            hasPermission(templateContentUser.data, 'lead.write')
              ? () => {
                  flushCanvasEdit();
                  setTemplateContentOpen(true);
                }
              : undefined
          }
        />
      ) : null}

      {templateContentOpen ? (
        <LandingPageTemplateContentDialog
          pageId={pageId}
          currentSpec={spec}
          onClose={() => setTemplateContentOpen(false)}
          onApply={(snapshot, proposals, selectedIds, images, confirmed, urlSource) => {
            if (saveConflict || pendingLocalDraft)
              throw new Error('Giải quyết xung đột bản nháp trước khi áp dụng nội dung.');
            const outcome = applyTemplateContent(
              specRef.current,
              snapshot,
              proposals,
              selectedIds,
              images,
              confirmed,
            );
            if (outcome.conflicts.length) return { applied: [], conflicts: outcome.conflicts };
            if (outcome.applied.length) {
              if (urlSource) outcome.spec.meta = { ...outcome.spec.meta, contentSource: urlSource };
              pushHistory(outcome.spec);
              setSaveMsg(
                `Đã áp dụng ${outcome.applied.length} vị trí. Có thể hoàn tác bằng Ctrl+Z.`,
              );
            }
            return outcome;
          }}
        />
      ) : null}

      {!fullscreenPreview &&
      (spec.meta?.htmlImportNotes?.length || spec.meta?.isolatedScriptCount) ? (
        <div
          className="border-b border-amber-500/30 bg-amber-950/80 px-4 py-2 text-xs leading-relaxed text-amber-50"
          data-lp-html-import-notes
        >
          {(spec.meta.htmlImportNotes?.length
            ? spec.meta.htmlImportNotes
            : [
                `Đã cô lập ${spec.meta.isolatedScriptCount} đoạn JavaScript. Chúng không chạy trong trang quản trị và không chạy trên trang public.`,
              ]
          ).map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      ) : null}

      {actionBarMounted && (saveConflict || pendingLocalDraft) && !fullscreenPreview
        ? createPortal(
            <div
              className="fixed bottom-4 left-1/2 z-[58] flex w-[min(40rem,calc(100vw-1rem))] -translate-x-1/2 flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-zinc-950 px-3 py-2 text-xs shadow-lg"
              data-lp-save-conflict-toast
            >
              <span className="min-w-0 flex-1 basis-full break-words text-amber-200 sm:basis-auto">
                {pendingLocalDraft
                  ? 'Máy này có chỉnh sửa chưa được xác nhận lưu. Bản trên máy chủ đang mở; bạn có thể giữ lại bản máy hoặc dùng bản đã lưu.'
                  : 'Bản nháp đã được lưu từ một tab hoặc phiên khác. Chỉnh sửa trên máy này vẫn được giữ lại; chọn bản muốn tiếp tục.'}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={resolvingConflict}
                onClick={() => void resolveSaveConflict()}
              >
                {resolvingConflict ? 'Đang tải…' : 'Dùng bản trên máy chủ'}
              </Button>
              {pendingLocalDraft ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={resolvingConflict}
                  onClick={() => void recoverPendingLocalDraft()}
                >
                  Khôi phục bản máy
                </Button>
              ) : null}
            </div>,
            document.body,
          )
        : null}

      {actionBarMounted && saveMsg && !saveConflict && !pendingLocalDraft && !fullscreenPreview
        ? createPortal(
            <div
              className={
                'fixed bottom-4 left-1/2 z-[58] flex max-w-[min(92vw,32rem)] -translate-x-1/2 items-center gap-2 rounded-xl border px-3 py-2 text-xs shadow-lg ' +
                (saveFailed
                  ? 'border-red-400/50 bg-red-950 text-red-100'
                  : 'border-emerald-500/35 bg-zinc-950 text-emerald-100')
              }
              data-lp-status-toast
              data-lp-save-error-toast={saveFailed ? '1' : undefined}
              role={saveFailed ? 'alert' : 'status'}
            >
              <span className="min-w-0 flex-1 leading-snug">{saveMsg}</span>
              {publishPublicPath ? (
                <a
                  href={publishPublicPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-md bg-emerald-600 px-2 py-1 font-semibold text-white hover:bg-emerald-500"
                  data-lp-status-toast-public
                >
                  Mở trang
                </a>
              ) : null}
              <button
                type="button"
                className="shrink-0 rounded-md px-1.5 py-1 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="Đóng"
                onClick={() => {
                  setSaveMsg('');
                  setPublishPublicPath(null);
                }}
              >
                ×
              </button>
            </div>,
            document.body,
          )
        : null}

      {actionBarMounted && doctorUndoVersion != null && !fullscreenPreview
        ? createPortal(
            <div
              className="fixed bottom-4 right-4 z-[58] max-[767px]:bottom-20 max-[767px]:right-3"
              data-lp-doctor-undo-toast
            >
              <Button
                size="sm"
                variant="outline"
                disabled={saving || doctorBusy}
                onClick={() => void undoDoctorApply()}
              >
                Hoàn tác Page Doctor
              </Button>
            </div>,
            document.body,
          )
        : null}

      {/* Full-viewport preview shell: toolbar only + real-page canvas (hides all editor chrome). */}
      {actionBarMounted && fullscreenPreview
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex flex-col bg-white"
              data-lp-preview-shell="1"
              data-lp-fullscreen-preview-surface="1"
              data-lp-toolbar-only="1"
            >
              <LandingPageBuilderToolbar
                hideBack
                viewport={viewport}
                editingSurface={editingSurface}
                onEditingSurfaceChange={changeEditingSurface}
                previewOn
                saving={saving}
                publishing={publishing}
                pageStatus={page.status}
                publicSlug={page.slug}
                onBack={() => router.push('/landing-pages/pages')}
                onPreviewChange={onPreviewChange}
                onViewportChange={changeViewport}
                onUndo={undo}
                onRedo={redo}
                canUndo={historyNav.undo}
                canRedo={historyNav.redo}
                onSave={() => {
                  flushCanvasEdit();
                  void persist(specRef.current, page.name, { manual: true });
                }}
                onPublish={() => {
                  flushCanvasEdit();
                  setOpenAfterPublish(false);
                  setPublishDialogOpen(true);
                }}
                onViewLive={() => void viewLive()}
              />
              <div
                className="relative z-0 min-h-0 flex-1 overflow-auto overscroll-contain bg-white [transform:translateZ(0)]"
                data-lp-preview-canvas="1"
                data-lp-preview-full-canvas="1"
                data-lp-canvas-scroll="1"
                data-lp-viewport={viewport}
              >
                {editingSurface === 'thank-you' ? (
                  viewport === 'desktop' ? (
                    <LandingPagePreviewViewport>
                      <LandingPageThankYouView
                        embedded
                        model={pageThankYouModel}
                        isPreview
                        onBack={() => changeEditingSurface('main')}
                      />
                    </LandingPagePreviewViewport>
                  ) : (
                    <LandingPageDeviceFrame device={viewport} chrome={false}>
                      <LandingPagePreviewViewport>
                        <LandingPageThankYouView
                          embedded
                          model={pageThankYouModel}
                          isPreview
                          onBack={() => changeEditingSurface('main')}
                        />
                      </LandingPagePreviewViewport>
                    </LandingPageDeviceFrame>
                  )
                ) : (
                  <LandingPageCanvasZoomLayer>
                    {viewport === 'desktop' ? (
                      <LandingPagePreviewViewport>
                        <LandingPageRenderer
                          spec={spec}
                          viewport={viewport}
                          mode="preview"
                          className="mx-auto w-full"
                        />
                      </LandingPagePreviewViewport>
                    ) : (
                      <LandingPageDeviceFrame device={viewport} chrome={false}>
                        <LandingPagePreviewViewport>
                          <LandingPageRenderer
                            spec={spec}
                            viewport={viewport}
                            mode="preview"
                            className="mx-auto w-full"
                          />
                        </LandingPagePreviewViewport>
                      </LandingPageDeviceFrame>
                    )}
                  </LandingPageCanvasZoomLayer>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}

      {!fullscreenPreview && doctorOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/70 p-4 pt-16">
          <div className="w-full max-w-2xl rounded-xl border border-white/15 bg-zinc-950 p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">✨ AI Page Doctor</div>
                <p className="text-xs opacity-60">Chỉ đề xuất — không tự publish / đổi tracking.</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setDoctorOpen(false)}>
                Đóng
              </Button>
            </div>
            {doctorError ? (
              <div className="mb-3 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                {doctorError}
                <div className="mt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={doctorBusy}
                    onClick={() => void runPageDoctor()}
                  >
                    Thử lại
                  </Button>
                </div>
              </div>
            ) : null}
            {doctorBusy && !doctorReport ? (
              <p className="text-sm opacity-70">Đang phân tích…</p>
            ) : doctorReport ? (
              <div className="space-y-3">
                <div className="text-2xl font-semibold">
                  Điểm tổng: {doctorReport.overallScore}
                  <span className="text-sm font-normal opacity-50">/100</span>
                </div>
                <div className="max-h-48 space-y-1.5 overflow-auto text-xs">
                  {doctorReport.findings.map((f) => (
                    <div key={f.dim} className="rounded border border-white/10 px-2 py-1.5">
                      <span className="font-medium">
                        {f.status === 'good' ? '✓' : '⚠'} {f.dim}
                      </span>{' '}
                      <span className="opacity-50">({f.score})</span>
                      <div className="opacity-80">{f.message}</div>
                      {f.suggestion ? (
                        <div className="text-amber-200/80">{f.suggestion}</div>
                      ) : null}
                    </div>
                  ))}
                </div>
                <div className="border-t border-white/10 pt-3">
                  <div className="mb-2 text-xs font-semibold uppercase opacity-60">
                    Tối ưu tự động — xem thay đổi trước khi Apply
                  </div>
                  <div className="max-h-56 space-y-2 overflow-auto">
                    {(doctorReport.patches || []).map((p) => (
                      <label
                        key={p.id}
                        className="flex cursor-pointer gap-2 rounded border border-white/10 p-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={!!selectedPatches[p.id]}
                          onChange={(e) =>
                            setSelectedPatches((s) => ({ ...s, [p.id]: e.target.checked }))
                          }
                        />
                        <span className="min-w-0 flex-1">
                          <div className="font-medium">{p.label}</div>
                          <div className="opacity-50">{p.path}</div>
                          {p.before ? (
                            <div className="truncate text-red-300/80">− {p.before}</div>
                          ) : null}
                          <div className="truncate text-emerald-300/90">+ {p.after}</div>
                        </span>
                      </label>
                    ))}
                    {!doctorReport.patches?.length ? (
                      <p className="opacity-60">
                        Không có patch tự động — chỉnh thủ công theo gợi ý.
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={doctorBusy || !doctorReport.patches?.length}
                      onClick={() => void applyDoctorPatches()}
                    >
                      Apply các thay đổi đã chọn
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setDoctorOpen(false)}>
                      Huỷ
                    </Button>
                  </div>
                  {doctorReport.warnings?.length ? (
                    <p className="mt-2 text-[10px] opacity-50">
                      {doctorReport.warnings.join(' · ')}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Left sidebar removed — Layers / Theme / Add / AI live on right Inspector rail (+ Thành phần / Thiết kế tổng thể). */}

      {!fullscreenPreview ? (
        <div
          className={
            // max-lg rows: canvas gets the leftover viewport (scrollport); inspector keeps 70vh.
            // Without 1fr on the canvas row, both rows size to content → canvas never overflows
            // and overscroll-none blocks wheel chaining — same dead-wheel symptom as desktop.
            // Rail mode: reserve a right spacer so fixed Inspector does not cover the LP preview
            // (editor viewport only — does not mutate freeLayout / zoom store / device viewport).
            'relative grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,1fr)] gap-2 overscroll-none ' +
            (useInspectorRail
              ? 'grid-cols-[minmax(0,1fr)_auto] gap-x-0'
              : 'grid-cols-[minmax(0,1fr)]')
          }
          data-lp-builder-layout
          data-lp-fixed-panels="1"
          data-lp-mobile-overflow-guard="1"
          data-lp-inspector-mode={inspectorMode}
          data-lp-inspector-dock={
            useInspectorRail ? (inspectorPanelOpen ? 'open' : 'rail') : undefined
          }
          style={{
            ['--builder-top-offset' as string]: '6.75rem',
            ['--builder-left-offset' as string]: 'calc(var(--app-sidebar-width, 16rem) + 1.5rem)',
            ...(useInspectorRail
              ? {
                  ['--lp-inspector-dock-w' as string]: `${inspectorDockReservePx(
                    inspectorPanelOpen,
                    inspectorPanelWidthPx,
                  )}px`,
                }
              : null),
          }}
        >
          <LandingPageSidebarDropIndicator />
          {elementLibraryError &&
          !elementLibraryPicker &&
          (mediaOpen || sectionLibraryOpen || buttonLibraryOpen || formLibraryOpen) ? (
            <p
              role="alert"
              className="fixed left-1/2 top-6 z-[260] max-w-[90vw] -translate-x-1/2 rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800 shadow-lg"
            >
              {elementLibraryError}
            </p>
          ) : null}
          <LandingPageElementLibraryModal
            picker={elementLibraryPicker}
            error={elementLibraryError}
            onClose={closeElementLibrary}
            onTitle={(preset) => chooseElementPreset((pos) => insertTitlePreset(preset, pos))}
            onParagraph={(preset) =>
              chooseElementPreset((pos) => insertParagraphPreset(preset, pos))
            }
            onList={(preset) => chooseElementPreset((pos) => insertListPreset(preset, pos))}
            onBox={(preset) => chooseElementPreset((pos) => insertBoxPreset(preset, pos))}
            onForm={(preset) => chooseElementPreset((pos) => insertFormPreset(preset, pos))}
            onBlock={(type) => chooseElementPreset((pos) => insertBlockTypeAt(type, pos))}
            onCountdown={(id) => insertCountdownFromLibrary(id)}
            onMedia={() => {
              setElementLibraryPicker(null);
              setMediaOpen(true);
            }}
          />
          <LandingPageMediaModal
            open={mediaOpen}
            pageId={pageId}
            onClose={() => {
              textBoxMediaRef.current = null;
              sectionMediaRef.current = null;
              pickerInsertPosRef.current = null;
              setInsertTarget(null);
              setElementLibraryError('');
              setMediaOpen(false);
            }}
            onUse={(item) => {
              applyMediaToSelection(item);
              setInsertTarget(null);
            }}
          />

          <LandingPageSectionLibraryModal
            open={sectionLibraryOpen}
            savedBlocks={savedBlocks}
            savedBlocksError={savedBlocksError}
            insertPositionLabel={formatSectionInsertPositionLabel(sectionLibraryPosState)}
            onInsertSaved={insertSavedSection}
            onClose={() => {
              setSectionLibraryOpen(false);
              sectionLibraryPosRef.current = null;
              setSectionLibraryPosState(null);
              pickerInsertPosRef.current = null;
              setElementLibraryError('');
            }}
            onInsertTemplate={(id) =>
              consumeDropChoice(sectionLibraryPosRef.current, () =>
                insertLibrarySectionTemplate(id),
              )
            }
            onInsertBlank={() =>
              consumeDropChoice(sectionLibraryPosRef.current, insertBlankSection)
            }
            pageTheme={spec.theme}
            pageThemeTokens={spec.themeTokens}
          />

          <LandingPageButtonLibraryModal
            open={buttonLibraryOpen}
            onClose={() => {
              setButtonLibraryOpen(false);
              buttonLibraryPosRef.current = null;
              pickerInsertPosRef.current = null;
              setInsertTarget(null);
              setElementLibraryError('');
            }}
            onInsertTemplate={(id) => {
              if (
                consumeDropChoice(buttonLibraryPosRef.current, () =>
                  insertLibraryButtonTemplate(id),
                )
              ) {
                setInsertTarget(null);
              }
            }}
          />

          <LandingPageFormLibraryModal
            open={formLibraryOpen}
            onClose={() => {
              setFormLibraryOpen(false);
              formLibraryPosRef.current = null;
              pickerInsertPosRef.current = null;
              setInsertTarget(null);
              setElementLibraryError('');
            }}
            onInsertTemplate={(template) => {
              if (
                consumeDropChoice(formLibraryPosRef.current, () =>
                  insertLibraryFormTemplate(template),
                )
              ) {
                setInsertTarget(null);
              }
            }}
          />

          {textAiPopover ? (
            <LpCanvasAiQuickPopover
              state={textAiPopover}
              pageId={pageId}
              onClose={() => setTextAiPopover(null)}
              onApply={(value, mode) => {
                applyContextAiField(textAiPopover.blockId, textAiPopover.field, value, mode);
                setTextAiPopover(null);
              }}
            />
          ) : null}

          <div
            className="flex h-full min-h-0 min-w-0 flex-col"
            data-lp-thank-you-canvas={editingSurface === 'thank-you' ? '1' : undefined}
          >
            {editingSurface === 'thank-you' ? (
              <div data-lp-ty-top-dock="1" className="shrink-0">
                <div
                  data-lp-ty-canvas-quickbar="1"
                  className="flex flex-nowrap items-center justify-between gap-1.5 overflow-x-auto border-b border-emerald-400/25 bg-[#083529] px-2 py-1.5 text-xs whitespace-nowrap text-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="shrink-0 text-[11.5px] font-extrabold tracking-tight text-emerald-200 uppercase">
                      Mẫu 1 chạm:
                    </span>
                    {LANDING_PAGE_THANK_YOU_PRESETS.map((p) => {
                      const activePreset =
                        (effectivePageAfterSubmit?.thankYou?.subject ||
                          pageThankYouModel.subject) === p.config.subject &&
                        (effectivePageAfterSubmit?.thankYou?.heading ||
                          pageThankYouModel.heading) === p.config.heading;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          data-lp-ty-quick-preset={p.id}
                          aria-pressed={activePreset}
                          onClick={() =>
                            updatePageThankYou(
                              buildPresetThankYouConfig(
                                readCurrentPageAfterSubmit(specRef.current),
                                p.config,
                              ),
                            )
                          }
                          title={p.description}
                          className={`inline-flex h-8 shrink-0 items-center rounded-lg border px-2 text-xs font-bold whitespace-nowrap shadow-sm transition ${
                            activePreset
                              ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                              : 'border-white/25 bg-[#0f4a3a] text-white hover:border-emerald-300/80 hover:bg-[#15614c]'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <div className="mr-0.5 flex shrink-0 items-center gap-1 border-r border-l border-white/20 px-2">
                      <span className="shrink-0 text-[11.5px] font-extrabold tracking-tight text-emerald-200 uppercase">
                        Màu sắc:
                      </span>
                      {(
                        Object.keys(LANDING_PAGE_THANK_YOU_THEMES) as LandingPageThankYouTheme[]
                      ).map((themeId) => {
                        const th = LANDING_PAGE_THANK_YOU_THEMES[themeId];
                        const active =
                          (effectivePageAfterSubmit?.thankYou?.theme || 'crimson') === themeId;
                        return (
                          <button
                            key={themeId}
                            type="button"
                            data-lp-ty-quick-theme={themeId}
                            title={th.name}
                            aria-label={th.name}
                            aria-pressed={active}
                            onClick={() => patchPageThankYouFields({ theme: themeId })}
                            className={`inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 text-white shadow-sm transition ${
                              active
                                ? 'scale-110 border-white ring-2 ring-emerald-300'
                                : 'border-white/60 opacity-95 hover:scale-105 hover:opacity-100'
                            }`}
                            style={{ background: th.badgeBg }}
                          >
                            {active ? <Check className="h-3 w-3 stroke-[3]" aria-hidden /> : null}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      data-lp-ty-quick-meta="1"
                      aria-pressed={effectivePageAfterSubmit?.thankYou?.showMeta === true}
                      onClick={() =>
                        patchPageThankYouFields({
                          showMeta: !(effectivePageAfterSubmit?.thankYou?.showMeta === true),
                        })
                      }
                      className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2 text-xs font-bold whitespace-nowrap shadow-sm transition ${
                        effectivePageAfterSubmit?.thankYou?.showMeta === true
                          ? 'border-emerald-300 bg-[#059669] text-white'
                          : 'border-white/25 bg-[#0f4a3a] text-white/90 hover:border-white/45 hover:bg-[#15614c]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          effectivePageAfterSubmit?.thankYou?.showMeta === true
                            ? 'bg-white'
                            : 'bg-white/45'
                        }`}
                        aria-hidden
                      />
                      <span>Giờ &amp; địa điểm</span>
                    </button>

                    <button
                      type="button"
                      data-lp-ty-quick-aux="1"
                      aria-pressed={effectivePageAfterSubmit?.thankYou?.showAux !== false}
                      onClick={() =>
                        patchPageThankYouFields({
                          showAux: !(effectivePageAfterSubmit?.thankYou?.showAux !== false),
                        })
                      }
                      className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2 text-xs font-bold whitespace-nowrap shadow-sm transition ${
                        effectivePageAfterSubmit?.thankYou?.showAux !== false
                          ? 'border-emerald-300 bg-[#059669] text-white'
                          : 'border-white/25 bg-[#0f4a3a] text-white/90 hover:border-white/45 hover:bg-[#15614c]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          effectivePageAfterSubmit?.thankYou?.showAux !== false
                            ? 'bg-white'
                            : 'bg-white/45'
                        }`}
                        aria-hidden
                      />
                      <span>Nút sao chép / quay lại</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            <div
              ref={canvasScrollRef}
              className={
                'relative z-0 min-h-0 flex-1 min-w-0 max-h-full overflow-y-auto overscroll-contain border border-white/10 [transform:translateZ(0)] ' +
                (editingSurface === 'thank-you' ? 'bg-slate-50 ' : 'bg-neutral-950/40 ') +
                (viewport === 'desktop' ? 'rounded-none p-0 ' : 'rounded-lg p-3 ') +
                'overflow-x-auto ' +
                LP_THIN_SCROLL
              }
              data-lp-canvas-scroll
              data-lp-canvas-below-toolbar="1"
              data-lp-viewport-min="360"
              data-lp-viewport={viewport}
              data-lp-mobile-touch-safe={viewport === 'mobile' ? '1' : undefined}
              data-lp-canvas-scroll-mode="internal"
              data-lp-toolbar-anchor="1"
              style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
              onWheel={(e) => {
                handleCanvasZoomWheel(e);
              }}
              onClick={(e) => {
                if (editingSurface === 'thank-you') return;
                // Tap empty canvas chrome → deselect (blocks stopPropagation).
                if (e.target === e.currentTarget) deselectCanvas();
              }}
            >
              <div
                data-lp-canvas-backdrop
                className={viewport !== 'desktop' ? 'min-h-[560px]' : undefined}
                onClick={(e) => {
                  if (editingSurface === 'thank-you') return;
                  const target = e.target as HTMLElement | null;
                  if (target?.closest?.('[data-lp-html-document]')) return;
                  if (target?.closest?.('[data-lp-block-id]')) return;
                  if (target?.closest?.('[data-lp-device-screen]')) return;
                  if (target?.closest?.('[data-lp-thank-you-canvas]')) return;
                  if (target?.closest?.('input, textarea, select, [contenteditable="true"]'))
                    return;
                  setHtmlNode(null);
                  deselectCanvas();
                }}
              >
                {editingSurface === 'thank-you' ? (
                  <div
                    data-lp-ty-surface-stage="1"
                    className={
                      viewport === 'desktop' ? 'min-h-full w-full bg-slate-50' : 'min-h-full pb-6'
                    }
                  >
                    {viewport === 'desktop' ? (
                      <LandingPagePreviewViewport>
                        <LandingPageThankYouView
                          embedded
                          model={pageThankYouModel}
                          onBack={() => changeEditingSurface('main')}
                          inlineEdit={{
                            config: effectivePageAfterSubmit?.thankYou ?? {},
                            activeMode: effectivePageAfterSubmit?.mode ?? 'thank_you_page',
                            onPatch: patchPageThankYouFields,
                            onModeChange: setPageThankYouMode,
                            fallbackInlineMessage: firstFormInlineMessage,
                          }}
                        />
                      </LandingPagePreviewViewport>
                    ) : (
                      <LandingPageDeviceFrame device={viewport}>
                        <LandingPagePreviewViewport>
                          <LandingPageThankYouView
                            embedded
                            model={pageThankYouModel}
                            onBack={() => changeEditingSurface('main')}
                            inlineEdit={{
                              config: effectivePageAfterSubmit?.thankYou ?? {},
                              activeMode: effectivePageAfterSubmit?.mode ?? 'thank_you_page',
                              onPatch: patchPageThankYouFields,
                              onModeChange: setPageThankYouMode,
                              fallbackInlineMessage: firstFormInlineMessage,
                              deviceFrame: viewport,
                            }}
                          />
                        </LandingPagePreviewViewport>
                      </LandingPageDeviceFrame>
                    )}
                  </div>
                ) : (
                  <LandingPageCanvasZoomLayer>
                    <LandingPageCanvasContextMenu
                      actions={{
                        pageId,
                        selectedBlock: selected,
                        selectedElement,
                        selectionCount: selectionTargets.length,
                        grouped: Boolean(activeCanvasGroup),
                        canGroupSelection,
                        canCopySelection:
                          selectionCanSerialize ||
                          (selectionTargets.length === 1 &&
                            isSectionLevelElement(selectionTargets[0]!.element)),
                        canDuplicateSelection:
                          selectionTargets.length === 1 || selectionCanSerialize,
                        canLayerSelection: selectionTargets.length === 1 || canGroupSelection,
                        canAlignSelection: canGroupSelection,
                        canEditSelection: !selectionHasLocked,
                        selectionLocked: selectionAllLocked,
                        boxSelectionCount: contextBoxTargets.length,
                        onSelectAllInBox: selectAllInContextBox,
                        onGroupSelection: groupCanvasSelection,
                        onUngroupSelection: ungroupCanvasSelection,
                        canPasteBlock: canvasClipboardCompatible(),
                        canPasteStyle: Boolean(styleClipboardRef.current),
                        onSelectFromTarget: contextSelectTarget,
                        onClearSelection: () => {
                          setContextBoxTargets([]);
                          deselectCanvas();
                        },
                        onUndo: () => undo(),
                        onRedo: () => redo(),
                        onDuplicate: duplicateCanvasSelection,
                        onDelete: deleteCanvasSelection,
                        onCopyBlock: copyCanvasSelection,
                        onPasteBlock: pasteCanvasSelection,
                        onCopyStyle: copyStyleToClipboard,
                        onPasteStyle: pasteStyleFromClipboard,
                        onMoveLayer: moveCanvasSelectionLayer,
                        onToggleLock: toggleCanvasSelectionLock,
                        onAlign: alignCanvasSelection,
                        onToggleGroup: groupCanvasSelection,
                        onInsertSection: insertSectionRelative,
                        onReplaceImage: (blockId) => {
                          selectCanvas({ blockId: blockId, element: 'image' });
                          setMediaOpen(true);
                        },
                        onImageFit: setImageFit,
                        onFocusInlineEdit: focusInlineEditField,
                        onFocusButtonLink: focusButtonLink,
                        onApplyField: applyContextAiField,
                      }}
                    >
                      {viewport === 'desktop' ? (
                        <LandingPagePreviewViewport>
                          <LandingPageRenderer
                            spec={spec}
                            viewport={viewport}
                            interactive
                            selectedBlockId={selectedBlockId}
                            onSelectBlock={(id) => {
                              setSelectedBlockId(id);
                            }}
                            canvas={canvasHandlers}
                            onHtmlSourceChange={applyHtmlSource}
                            onHtmlSectionChange={applyHtmlSection}
                            htmlSelectedNodeId={htmlNode?.id ?? null}
                            onHtmlSelectNode={selectHtmlNode}
                            onHtmlBindPatch={(patch) => {
                              htmlPatchRef.current = patch;
                            }}
                          />
                        </LandingPagePreviewViewport>
                      ) : (
                        <LandingPageDeviceFrame device={viewport}>
                          <LandingPagePreviewViewport>
                            <LandingPageRenderer
                              spec={spec}
                              viewport={viewport}
                              interactive
                              selectedBlockId={selectedBlockId}
                              onSelectBlock={(id) => {
                                setSelectedBlockId(id);
                              }}
                              canvas={canvasHandlers}
                              onHtmlSourceChange={applyHtmlSource}
                              onHtmlSectionChange={applyHtmlSection}
                              htmlSelectedNodeId={htmlNode?.id ?? null}
                              onHtmlSelectNode={selectHtmlNode}
                              onHtmlBindPatch={(patch) => {
                                htmlPatchRef.current = patch;
                              }}
                            />
                          </LandingPagePreviewViewport>
                        </LandingPageDeviceFrame>
                      )}
                      {multiSelection && (
                        <LandingPageGroupSelection
                          targets={selectionTargets}
                          spec={spec}
                          grouped={Boolean(activeCanvasGroup)}
                          canGroup={canGroupSelection}
                          onCommit={commitCanvasSelectionMove}
                          onGroup={groupCanvasSelection}
                          onUngroup={ungroupCanvasSelection}
                          onRegisterMove={(fn) => {
                            beginGroupMoveRef.current = fn;
                          }}
                        />
                      )}
                    </LandingPageCanvasContextMenu>
                  </LandingPageCanvasZoomLayer>
                )}
              </div>
              {/* Zoom chrome hidden — canvas zoom/scale still active via wheel + internal store. */}
            </div>
          </div>

          {!fullscreenPreview && editingSurface === 'main' ? (
            <LandingPageElementAddOverlay
              enabled={!runtimeRowLayoutDisabled && !multiSelection}
              canvasRootRef={canvasScrollRef}
              isLocked={(t) => {
                if (targetIsLocked(specRef.current, t)) return true;
                try {
                  const location = locateLpElement(specRef.current, directionalTarget(t));
                  return isLpRowPathLocked(location.host, location.row.id, location.col.id);
                } catch {
                  return true;
                }
              }}
              onSelect={(t) => {
                const location = locateLpElement(specRef.current, directionalTarget(t));
                selectCanvas({
                  blockId: location.host.id,
                  element: 'section',
                  rowId: location.row.id,
                  colId: location.col.id,
                });
              }}
              onSettings={(t) => {
                selectCanvas(t);
                setInspectorRailSurface('element');
              }}
              onOpen={openDirectionalElement}
              onPick={insertDirectionalElement}
            />
          ) : null}
          {!fullscreenPreview && editingSurface === 'main' ? (
            <LandingPageElementVerticalToolbar
              enabled
              canvasRootRef={canvasScrollRef}
              primaryTarget={primaryTarget}
              multiSelection={multiSelection}
              multiLocked={selectionHasLocked}
              multiCanMove={
                !multiSelection ||
                Boolean(activeCanvasGroup) ||
                canGroupSelection ||
                selectionTargets.every(
                  (t) =>
                    Boolean(t.field) ||
                    t.element === 'image' ||
                    t.element === 'cta' ||
                    t.element === 'form' ||
                    t.element === 'countdown' ||
                    String(t.element).startsWith('item:') ||
                    String(t.element).startsWith('grid:') ||
                    isSectionLevelElement(t.element),
                )
              }
              onMultiMove={(e) => beginGroupMoveRef.current?.(e)}
              onSelect={(t) =>
                selectCanvas({
                  blockId: t.blockId,
                  element: t.element,
                  field: t.field,
                })
              }
              onSave={
                multiSelection
                  ? () => {
                      if (selectionTargets[0]) {
                        saveTargetToSavedLibrary({
                          blockId: selectionTargets[0].blockId,
                          element: 'section',
                        });
                      }
                    }
                  : saveTargetToSavedLibrary
              }
              onDuplicate={
                multiSelection ? () => duplicateCanvasSelection() : duplicateToolbarTarget
              }
              onDelete={multiSelection ? () => deleteCanvasSelection() : deleteToolbarTarget}
              sectionLocked={(id) =>
                isSectionLocked(id) ||
                Boolean(
                  primaryTarget &&
                  primaryTarget.blockId === id &&
                  targetIsLocked(specRef.current, primaryTarget),
                )
              }
            />
          ) : null}

          <div
            className={
              !inspectorDesktop
                ? // Compact inspector uses a modal drawer, without reserving canvas height.
                  'hidden'
                : inspectorMode === 'docked'
                  ? // Desktop docked: layout spacer for fixed portal Inspector.
                    // Width tracks panel open/close so canvas scrollport shrinks —
                    // zoom layer ResizeObserver reflows preview width only (no spec).
                    'pointer-events-none relative min-h-0 h-full shrink-0'
                  : 'hidden'
            }
            aria-hidden={!inspectorDesktop ? undefined : true}
            data-lp-inspector-slot
            data-lp-inspector-slot-mode={inspectorMode}
            data-lp-inspector-dock-spacer={useInspectorRail ? '1' : undefined}
            style={
              useInspectorRail
                ? {
                    width: 'var(--lp-inspector-dock-w)',
                    transition: 'width 200ms ease',
                  }
                : undefined
            }
          />
          {(
            actionBarMounted && inspectorDesktop
              ? document.body
              : !inspectorDesktop
                ? dockedInspectorHost
                : null
          )
            ? createPortal(
                <div
                  className={
                    useInspectorRail
                      ? 'pointer-events-auto flex flex-row-reverse items-stretch gap-2'
                      : undefined
                  }
                  data-lp-inspector-shell={useInspectorRail ? '1' : undefined}
                  data-lp-inspector-panel-open={
                    useInspectorRail ? (inspectorPanelOpen ? '1' : '0') : undefined
                  }
                  onPointerDown={useInspectorRail ? (e) => e.stopPropagation() : undefined}
                  onMouseDown={useInspectorRail ? (e) => e.stopPropagation() : undefined}
                  style={
                    useInspectorRail
                      ? {
                          position: 'fixed',
                          top: builderChromeTop,
                          right: '0.75rem',
                          height: `calc(100dvh - ${builderChromeTop}px - 0.5rem)`,
                          maxHeight: `calc(100dvh - ${builderChromeTop}px - 0.5rem)`,
                          zIndex: 56,
                        }
                      : { display: 'contents' }
                  }
                >
                  {useInspectorRail ? (
                    <LandingPageInspectorRail
                      active={inspectorActiveRail}
                      onSelect={handleInspectorRailSelect}
                    />
                  ) : null}
                  <aside
                    ref={inspectorPanelRef}
                    className={
                      inspectorDesktop
                        ? 'flex w-[320px] min-w-[320px] shrink-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0A3D30] shadow-2xl'
                        : 'flex h-full max-h-full min-h-0 w-full min-w-0 flex-col rounded-lg border border-white/10 bg-[#0A3D30]'
                    }
                    data-lp-inspector
                    data-lp-inspector-fixed="1"
                    data-lp-inspector-mode={inspectorMode}
                    data-lp-inspector-tab={inspectorTab}
                    data-lp-inspector-canvas-first="1"
                    data-lp-inspector-viewport-fit="1"
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    style={
                      inspectorDesktop
                        ? useInspectorRail
                          ? inspectorPanelOpen
                            ? {
                                width: inspectorPanelWidthPx,
                                height: '100%',
                                maxHeight: '100%',
                              }
                            : { display: 'none' }
                          : inspectorMode === 'floating'
                            ? {
                                position: 'fixed',
                                left: floatingPosition.x,
                                top: floatingPosition.y,
                                width: INSPECTOR_PANEL_WIDTH,
                                zIndex: 60,
                                maxHeight: `min(calc(100dvh - ${Math.max(0, floatingPosition.y)}px - 0.5rem), calc(100dvh - 0.75rem))`,
                              }
                            : {
                                position: 'fixed',
                                top: 'var(--builder-top-offset, 6.75rem)',
                                right: '0.75rem',
                                width: INSPECTOR_PANEL_WIDTH,
                                height:
                                  'calc(100dvh - var(--builder-top-offset, 6.75rem) - 0.5rem)',
                                maxHeight:
                                  'calc(100dvh - var(--builder-top-offset, 6.75rem) - 0.5rem)',
                                zIndex: 56,
                              }
                        : {
                            height: '100%',
                            maxHeight: '100%',
                          }
                    }
                  >
                    <div
                      className="z-10 shrink-0 space-y-1.5 border-b border-white/10 bg-[#0A3D30]/95 px-3 pb-1.5 pt-2 backdrop-blur-sm"
                      data-lp-inspector-sticky
                    >
                      <div
                        ref={inspectorDragHandleRef}
                        data-lp-inspector-header
                        data-lp-inspector-drag-handle={
                          inspectorMode === 'floating' && inspectorDesktop ? '1' : undefined
                        }
                        className={
                          'flex shrink-0 items-center gap-2 ' +
                          (inspectorMode === 'floating' && inspectorDesktop
                            ? 'cursor-grab active:cursor-grabbing select-none'
                            : '')
                        }
                        onPointerDown={onInspectorDragPointerDown}
                      >
                        {useInspectorRail || !inspectorDesktop ? (
                          <>
                            <button
                              type="button"
                              data-lp-inspector-back
                              title={canInspectorGoBack ? 'Quay lại' : 'Đang ở danh sách Section'}
                              aria-label="Quay lại"
                              disabled={!canInspectorGoBack}
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-white/80"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleInspectorBack();
                              }}
                            >
                              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                            </button>
                            <div
                              className="min-w-0 flex-1 truncate text-center text-sm font-semibold text-white"
                              data-lp-inspector-title
                              title={inspectorPanelTitle}
                            >
                              {inspectorPanelTitle}
                            </div>
                            <button
                              type="button"
                              data-lp-inspector-close
                              title="Đóng panel"
                              aria-label="Đóng panel"
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 text-xs text-white/80 hover:bg-white/10"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectorPanelOpen(false);
                              }}
                            >
                              ✕
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="text-xs font-semibold uppercase opacity-60">
                              Inspector
                            </div>
                            <button
                              type="button"
                              data-lp-inspector-expand
                              title={
                                inspectorMode === 'docked'
                                  ? 'Phóng sidebar (floating)'
                                  : 'Gắn lại sidebar (docked)'
                              }
                              className="ml-auto hidden rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-white/80 hover:bg-white/10 lg:inline-flex"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleInspectorMode();
                              }}
                            >
                              {inspectorMode === 'docked' ? 'Phóng' : 'Gắn'}
                            </button>
                          </>
                        )}
                      </div>
                      {!useInspectorRail ? (
                        <div
                          className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 p-0.5"
                          data-lp-inspector-tabs
                        >
                          {(
                            [
                              { id: 'add' as const, label: 'Thêm' },
                              { id: 'content' as const, label: 'Nội dung' },
                              { id: 'design' as const, label: 'Thiết kế' },
                              { id: 'page-theme' as const, label: 'Tổng thể' },
                              { id: 'page-settings' as const, label: 'Trang' },
                              { id: 'advanced' as const, label: 'Nâng cao' },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              data-lp-inspector-tab-btn={tab.id}
                              className={`min-h-9 min-w-0 rounded-md px-1 py-1 text-[11px] font-medium transition ${
                                (
                                  tab.id === 'page-theme'
                                    ? inspectorRailSurface === 'page-theme'
                                    : tab.id === 'page-settings'
                                      ? inspectorRailSurface === 'page-settings'
                                      : inspectorRailSurface !== 'page-theme' &&
                                        inspectorRailSurface !== 'page-settings' &&
                                        inspectorTab === tab.id
                                )
                                  ? 'bg-white/15 text-white'
                                  : 'text-white/60 hover:bg-white/5 hover:text-white/85'
                              }`}
                              onClick={() => {
                                setInspectorRailSurface(
                                  tab.id === 'page-theme'
                                    ? 'page-theme'
                                    : tab.id === 'page-settings'
                                      ? 'page-settings'
                                      : 'element',
                                );
                                if (tab.id !== 'page-theme' && tab.id !== 'page-settings') {
                                  setInspectorTab(tab.id);
                                  setEditingSurface('main');
                                } else if (tab.id === 'page-theme') {
                                  setEditingSurface('main');
                                } else {
                                  setEditingSurface(
                                    pageSettingsSubTab === 'thank-you' ? 'thank-you' : 'main',
                                  );
                                }
                              }}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div
                      className={
                        (useInspectorRail && inspectorRailSurface === 'add-components') ||
                        (!useInspectorRail &&
                          inspectorRailSurface !== 'page-theme' &&
                          inspectorRailSurface !== 'page-settings' &&
                          inspectorTab === 'add')
                          ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
                          : 'min-h-0 flex-1 space-y-2.5 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-2 ' +
                            LP_THIN_SCROLL
                      }
                      data-lp-inspector-scroll
                      data-lp-inspector-add-components={
                        (useInspectorRail && inspectorRailSurface === 'add-components') ||
                        (!useInspectorRail &&
                          inspectorRailSurface !== 'page-theme' &&
                          inspectorRailSurface !== 'page-settings' &&
                          inspectorTab === 'add')
                          ? '1'
                          : undefined
                      }
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      {multiSelection ? (
                        <CanvasMultiInspector
                          count={selectionTargets.length}
                          allText={selectionAllText}
                          grouped={Boolean(activeCanvasGroup)}
                          canGroup={canGroupSelection}
                          locked={selectionHasLocked}
                          onGroup={groupCanvasSelection}
                          onUngroup={ungroupCanvasSelection}
                          onStyle={patchCanvasSelectionStyle}
                          onMove={moveCanvasSelectionBy}
                        />
                      ) : (
                        <>
                          {primaryTarget?.field &&
                            !isItemImageField(primaryTarget.field) &&
                            !htmlInspectorActive &&
                            inspectorRailSurface === 'element' && (
                              <div
                                data-lp-context-text-actions
                                className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 p-2 text-xs"
                              >
                                <button
                                  type="button"
                                  className="rounded border border-white/20 px-2 py-1.5"
                                  data-lp-text-action="ai-quick"
                                  disabled={selectionHasLocked}
                                  onClick={() => openContextTextAi('quick')}
                                >
                                  ✨ AI nhập nhanh
                                </button>
                                <button
                                  type="button"
                                  className="rounded border border-white/20 px-2 py-1.5"
                                  data-lp-text-action="ai-rewrite"
                                  disabled={selectionHasLocked}
                                  onClick={() => openContextTextAi('rewrite')}
                                >
                                  ✨ AI viết lại
                                </button>
                                <button
                                  type="button"
                                  className="rounded border border-white/20 px-2 py-1.5"
                                  data-lp-text-action="edit"
                                  disabled={selectionHasLocked}
                                  onClick={() =>
                                    focusInlineEditField(
                                      primaryTarget.blockId,
                                      primaryTarget.field!,
                                    )
                                  }
                                >
                                  Sửa text
                                </button>
                                <button
                                  type="button"
                                  className="rounded border border-white/20 px-2 py-1.5"
                                  data-lp-text-action="copy-style"
                                  onClick={() =>
                                    copyStyleToClipboard(primaryTarget.blockId, primaryTarget.field)
                                  }
                                >
                                  Sao chép kiểu
                                </button>
                                {styleClipboardRef.current && (
                                  <button
                                    type="button"
                                    className="rounded border border-white/20 px-2 py-1.5"
                                    data-lp-text-action="paste-style"
                                    disabled={selectionHasLocked}
                                    onClick={() =>
                                      pasteStyleFromClipboard(
                                        primaryTarget.blockId,
                                        primaryTarget.field,
                                      )
                                    }
                                  >
                                    Dán kiểu
                                  </button>
                                )}
                              </div>
                            )}

                          {(useInspectorRail && inspectorRailSurface === 'add-components') ||
                          (!useInspectorRail &&
                            inspectorRailSurface !== 'page-theme' &&
                            inspectorRailSurface !== 'page-settings' &&
                            inspectorTab === 'add') ? (
                            <LandingPageAddComponentsPanel
                              key={addPanelNonce}
                              initialRootMode={addPanelInitial.rootMode}
                              initialAddTab={addPanelInitial.addTab}
                              initialSubView={addPanelInitial.subView}
                              navCommand={addNavCommand}
                              onViewChange={handleAddPanelViewChange}
                              onOpenContactSettings={openContactSettings}
                              insertTarget={insertTarget}
                              onChangeInsertTarget={setInsertTarget}
                              isRowLayoutDisabled={runtimeRowLayoutDisabled}
                              selectedRowId={rowSelection?.rowId ?? null}
                              selectedColId={rowSelection?.colId ?? null}
                              onAddBlock={addBlock}
                              onAddBlocks={addBlocks}
                              onOpenMediaLibrary={() => {
                                pickerInsertPosRef.current =
                                  insertPosFromTarget(insertTarget, specRef.current.blocks) ?? null;
                                setMediaOpen(true);
                              }}
                              onOpenSectionLibrary={(pos) =>
                                openSectionLibrary(pos ?? resolveActiveSectionInsertPos())
                              }
                              onOpenButtonLibrary={() => {
                                const pos = insertPosFromTarget(
                                  insertTarget,
                                  specRef.current.blocks,
                                );
                                openButtonLibrary(pos ?? null);
                              }}
                              onOpenFormLibrary={() => {
                                const pos = insertPosFromTarget(
                                  insertTarget,
                                  specRef.current.blocks,
                                );
                                openFormLibrary(pos ?? null);
                              }}
                              onOpenCountdownLibrary={() => {
                                const pos = insertPosFromTarget(
                                  insertTarget,
                                  specRef.current.blocks,
                                );
                                openCountdownLibrary(pos ?? null);
                              }}
                              onInsertTitlePreset={(preset) => {
                                const pos =
                                  pickerInsertPosRef.current ??
                                  insertPosFromTarget(insertTarget, specRef.current.blocks);
                                pickerInsertPosRef.current = null;
                                setElementLibraryError('');
                                if (pos) {
                                  if (consumeDropChoice(pos, () => insertTitlePreset(preset, pos)))
                                    setInsertTarget(null);
                                  return;
                                }
                                insertTitlePreset(preset, undefined);
                              }}
                              onInsertParagraphPreset={(preset) => {
                                const pos =
                                  pickerInsertPosRef.current ??
                                  insertPosFromTarget(insertTarget, specRef.current.blocks);
                                pickerInsertPosRef.current = null;
                                setElementLibraryError('');
                                if (pos) {
                                  if (
                                    consumeDropChoice(pos, () => insertParagraphPreset(preset, pos))
                                  )
                                    setInsertTarget(null);
                                  return;
                                }
                                insertParagraphPreset(preset, undefined);
                              }}
                              onInsertListPreset={(preset) => {
                                const pos =
                                  pickerInsertPosRef.current ??
                                  insertPosFromTarget(insertTarget, specRef.current.blocks);
                                pickerInsertPosRef.current = null;
                                setElementLibraryError('');
                                if (pos) {
                                  if (consumeDropChoice(pos, () => insertListPreset(preset, pos)))
                                    setInsertTarget(null);
                                  return;
                                }
                                insertListPreset(preset, undefined);
                              }}
                              onInsertButtonPreset={(preset) => {
                                const pos =
                                  pickerInsertPosRef.current ??
                                  insertPosFromTarget(insertTarget, specRef.current.blocks);
                                pickerInsertPosRef.current = null;
                                setElementLibraryError('');
                                if (pos) {
                                  if (consumeDropChoice(pos, () => insertButtonPreset(preset, pos)))
                                    setInsertTarget(null);
                                  return;
                                }
                                insertButtonPreset(preset, undefined);
                              }}
                              onInsertButtonGroupPreset={(preset) => {
                                const pos =
                                  pickerInsertPosRef.current ??
                                  insertPosFromTarget(insertTarget, specRef.current.blocks);
                                pickerInsertPosRef.current = null;
                                setElementLibraryError('');
                                if (pos) {
                                  if (
                                    consumeDropChoice(pos, () =>
                                      insertButtonGroupPreset(preset, pos),
                                    )
                                  )
                                    setInsertTarget(null);
                                  return;
                                }
                                insertButtonGroupPreset(preset, undefined);
                              }}
                              onInsertBoxPreset={(preset) => {
                                const pos =
                                  pickerInsertPosRef.current ??
                                  insertPosFromTarget(insertTarget, specRef.current.blocks);
                                pickerInsertPosRef.current = null;
                                setElementLibraryError('');
                                if (pos) {
                                  if (consumeDropChoice(pos, () => insertBoxPreset(preset, pos)))
                                    setInsertTarget(null);
                                  return;
                                }
                                insertBoxPreset(preset, undefined);
                              }}
                              onInsertFormPreset={(preset) => {
                                const pos =
                                  pickerInsertPosRef.current ??
                                  insertPosFromTarget(insertTarget, specRef.current.blocks);
                                pickerInsertPosRef.current = null;
                                setElementLibraryError('');
                                if (pos) {
                                  if (consumeDropChoice(pos, () => insertFormPreset(preset, pos)))
                                    setInsertTarget(null);
                                  return;
                                }
                                insertFormPreset(preset, undefined);
                              }}
                              blocks={spec.blocks}
                              selectedBlockId={selectedId}
                              selectedElementKey={primarySelectedId}
                              htmlSectionBlockIds={
                                new Set((spec.meta?.htmlSections || []).map((s) => s.blockId))
                              }
                              onSelectBlock={(id, openInspector) => {
                                setRowSelection(null);
                                selectCanvas(
                                  { blockId: id, element: 'section' },
                                  openInspector ? undefined : { keepAddPanel: true },
                                );
                                if (openInspector) setInspectorRailSurface('element');
                              }}
                              onSelectNativeElement={(target, openInspector) => {
                                setRowSelection(null);
                                selectCanvas(
                                  target,
                                  openInspector ? undefined : { keepAddPanel: true },
                                );
                                if (openInspector) setInspectorRailSurface('element');
                              }}
                              onOpenSectionSettings={(sectionId) => {
                                setRowSelection(null);
                                selectCanvas({ blockId: sectionId, element: 'section' });
                                setInspectorRailSurface('element');
                              }}
                              onSelectRow={(sectionId, rowId, openInspector) => {
                                setRowSelection({ sectionId, rowId });
                                selectCanvas(
                                  { blockId: sectionId, element: 'section', rowId },
                                  openInspector ? undefined : { keepAddPanel: true },
                                );
                                if (openInspector) setInspectorRailSurface('element');
                              }}
                              onSelectColumn={(sectionId, rowId, colId, openInspector) => {
                                setRowSelection({ sectionId, rowId, colId });
                                selectCanvas(
                                  { blockId: sectionId, element: 'section', rowId, colId },
                                  openInspector ? undefined : { keepAddPanel: true },
                                );
                                if (openInspector) setInspectorRailSurface('element');
                              }}
                              onAppendRow={(sectionId, presetId, opts) =>
                                appendRowToSection(
                                  sectionId,
                                  presetId,
                                  opts?.afterRowId,
                                  opts?.parentColId,
                                )
                              }
                              onAddColumnToRow={(secId, rId) => handleAddColumnToRow(secId, rId)}
                              onCustomRowLayout={(sectionId, layout, opts) => {
                                if (runtimeRowLayoutDisabled) {
                                  setSaveMsg('Chỉnh sửa Row/Column đang tạm khóa.');
                                  return;
                                }
                                if (directionalRowRef.current) {
                                  try {
                                    const context = directionalRowRef.current;
                                    pushHistory(
                                      sanitizeLandingPageDraftSpec(
                                        insertLpRowAdjacent(
                                          specRef.current,
                                          context.target,
                                          context.direction,
                                          layout,
                                        ),
                                      ),
                                    );
                                    directionalRowRef.current = null;
                                    setSaveMsg('Đã áp dụng Row tại phần tử đang chọn.');
                                  } catch (err) {
                                    setSaveMsg(
                                      err instanceof Error ? err.message : 'Chưa áp dụng được Row.',
                                    );
                                  }
                                  return;
                                }
                                if (opts.rowId)
                                  applyRowPreset(sectionId, opts.rowId, layout, opts.confirmReduce);
                                else
                                  appendRowToSection(
                                    sectionId,
                                    layout,
                                    undefined,
                                    opts.parentColId,
                                  );
                              }}
                              onDeleteColumn={handleDeleteColumn}
                              onPreviewApplyRowPreset={(sectionId, rowId, presetId) =>
                                previewReduceRowPreset(
                                  specRef.current.blocks,
                                  sectionId,
                                  rowId,
                                  presetId,
                                )
                              }
                              onApplyRowPreset={(sectionId, rowId, presetId, confirmReduce) =>
                                applyRowPreset(sectionId, rowId, presetId, confirmReduce)
                              }
                              onDuplicateRow={handleDuplicateRow}
                              onDeleteRow={handleDeleteRow}
                              onCopyStyle={(id) => copyStyleToClipboard(id)}
                              onPasteStyle={(id) => pasteStyleFromClipboard(id)}
                              canPasteStyle={Boolean(styleClipboardRef.current)}
                              onSaveBlockToLibrary={(id) =>
                                saveTargetToSavedLibrary({ blockId: id, element: 'section' })
                              }
                              onToggleBlockHidden={(id) => {
                                const b = specRef.current.blocks.find((row) => row.id === id);
                                if (b) updateBlock(id, { hidden: !(b.hidden === true) });
                              }}
                              onToggleBlockViewportHidden={(id, vp) => {
                                const b = specRef.current.blocks.find((row) => row.id === id);
                                if (!b) return;
                                const nextHidden = !isViewportHidden(b, vp);
                                updateBlock(id, patchResponsiveViewportDisplay(b, vp, nextHidden));
                              }}
                              onToggleBlockLocked={(id) => {
                                const b = specRef.current.blocks.find((row) => row.id === id);
                                if (b) updateBlock(id, { locked: !(b.locked === true) });
                              }}
                              onToggleRowHidden={(secId, rId) =>
                                updateRowConfig(secId, rId, (prev) => ({
                                  ...prev,
                                  hidden: !(prev.hidden === true),
                                }))
                              }
                              onToggleRowViewportHidden={(secId, rId, vp) =>
                                updateRowConfig(secId, rId, (prev) => {
                                  if (vp === 'desktop') {
                                    return {
                                      ...prev,
                                      hiddenDesktop: !(prev.hiddenDesktop ?? prev.hidden === true),
                                    };
                                  }
                                  const curHidden =
                                    prev.responsive?.[vp]?.hidden ?? prev.hidden === true;
                                  return {
                                    ...prev,
                                    responsive: {
                                      ...(prev.responsive || {}),
                                      [vp]: {
                                        ...(prev.responsive?.[vp] || {}),
                                        hidden: !curHidden,
                                      },
                                    },
                                  };
                                })
                              }
                              onToggleRowLocked={(secId, rId) =>
                                updateRowConfig(secId, rId, (prev) => ({
                                  ...prev,
                                  locked: !(prev.locked === true),
                                }))
                              }
                              onToggleColHidden={(secId, rId, cId) =>
                                updateColumnConfig(secId, rId, cId, (prev) => ({
                                  ...prev,
                                  hidden: !(prev.hidden === true),
                                }))
                              }
                              onToggleColViewportHidden={(secId, rId, cId, vp) =>
                                updateColumnConfig(secId, rId, cId, (prev) => {
                                  if (vp === 'mobile') {
                                    return {
                                      ...prev,
                                      hiddenMobile: !(prev.hiddenMobile ?? prev.hidden === true),
                                    };
                                  }
                                  if (vp === 'tablet') {
                                    return {
                                      ...prev,
                                      hiddenTablet: !(prev.hiddenTablet ?? prev.hidden === true),
                                    };
                                  }
                                  return {
                                    ...prev,
                                    hiddenDesktop: !(prev.hiddenDesktop ?? prev.hidden === true),
                                  };
                                })
                              }
                              onToggleColLocked={(secId, rId, cId) =>
                                updateColumnConfig(secId, rId, cId, (prev) => ({
                                  ...prev,
                                  locked: !(prev.locked === true),
                                }))
                              }
                              onRenameBlock={(id, layerName) => updateBlock(id, { layerName })}
                              onRenameRow={(secId, rId, label) =>
                                updateRowConfig(secId, rId, (prev) => ({ ...prev, label }))
                              }
                              onRenameCol={(secId, rId, cId, label) =>
                                updateColumnConfig(secId, rId, cId, (prev) => ({
                                  ...prev,
                                  label,
                                }))
                              }
                              onMoveElementToTarget={handleMoveElementToTarget}
                              onReorderBlocks={(fromIndex, toIndex) => {
                                // Indices belong to the rendered list; resolve its stable IDs,
                                // then let the shared handler reorder the latest live draft.
                                const moving = spec.blocks[fromIndex];
                                const target = spec.blocks[toIndex];
                                if (!moving || !target) return;
                                canvasActionRef.current.reorderBlockById(moving.id, target.id);
                              }}
                              onDupBlock={dupBlock}
                              onRemoveBlock={removeBlock}
                            />
                          ) : null}

                          {limitNewRowOffer ? (
                            <div
                              data-lp-limit-new-row-offer="1"
                              className="space-y-1.5 rounded border border-amber-400/50 bg-amber-500/15 p-2 text-xs text-amber-100"
                            >
                              <div>{limitNewRowOffer.message}</div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  data-lp-limit-create-row-btn="1"
                                  onClick={() => {
                                    const offer = limitNewRowOffer;
                                    setLimitNewRowOffer(null);
                                    appendRowToSection(offer.sectionId, 'two-col', offer.rowId);
                                  }}
                                  className="rounded bg-amber-500 px-2 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
                                >
                                  + Tạo Row mới
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setLimitNewRowOffer(null)}
                                  className="text-[11px] text-white/70 hover:underline"
                                >
                                  Đóng
                                </button>
                              </div>
                            </div>
                          ) : null}

                          {rowSelection &&
                          inspectorRailSurface !== 'page-theme' &&
                          inspectorRailSurface !== 'page-settings' &&
                          inspectorRailSurface !== 'add-components' &&
                          (useInspectorRail || inspectorTab !== 'add')
                            ? (() => {
                                const host = spec.blocks.find(
                                  (b) => b.id === rowSelection.sectionId && !b.sectionPlacement,
                                );
                                const activeRow = host
                                  ? readSectionLpRows(host).find((r) => r.id === rowSelection.rowId)
                                  : undefined;
                                if (!host || !activeRow) return null;
                                const colIdx = rowSelection.colId
                                  ? activeRow.columns.findIndex((c) => c.id === rowSelection.colId)
                                  : -1;
                                const activeCol = colIdx >= 0 ? activeRow.columns[colIdx] : null;
                                return (
                                  <LandingPageRowColInspector
                                    hostBlock={host}
                                    row={activeRow}
                                    column={activeCol}
                                    colIndex={colIdx >= 0 ? colIdx : 0}
                                    viewport={viewport}
                                    isRowLayoutDisabled={runtimeRowLayoutDisabled}
                                    blocksById={new Map(spec.blocks.map((b) => [b.id, b]))}
                                    onSelectSection={(secId) => {
                                      setRowSelection(null);
                                      selectCanvas({ blockId: secId, element: 'section' });
                                    }}
                                    onSelectRow={(secId, rId) => {
                                      setRowSelection({ sectionId: secId, rowId: rId });
                                    }}
                                    onSelectColumn={(secId, rId, cId) => {
                                      setRowSelection({
                                        sectionId: secId,
                                        rowId: rId,
                                        colId: cId,
                                      });
                                    }}
                                    onSubdivideColumn={(target) =>
                                      openContextualElementPicker(target, 'row-presets')
                                    }
                                    onUpdateRow={updateRowConfig}
                                    onUpdateColumn={updateColumnConfig}
                                    onSetColumnSpan={handleSetColumnSpan}
                                    onPreviewPreset={(secId, rId, presetId) =>
                                      previewReduceRowPreset(
                                        specRef.current.blocks,
                                        secId,
                                        rId,
                                        presetId,
                                      )
                                    }
                                    onApplyPreset={(secId, rId, presetId, confirmReduce) =>
                                      applyRowPreset(secId, rId, presetId, confirmReduce)
                                    }
                                    onAddColumn={(secId, rId) => handleAddColumnToRow(secId, rId)}
                                    onCreateRowAfter={(secId, afterRowId, presetId) =>
                                      appendRowToSection(secId, presetId, afterRowId)
                                    }
                                    onDuplicateRow={handleDuplicateRow}
                                    onDeleteRow={handleDeleteRow}
                                    onDeleteColumn={handleDeleteColumn}
                                    onRequestAddElement={(target) =>
                                      openContextualElementPicker(target)
                                    }
                                  />
                                );
                              })()
                            : null}

                          {inspectorRailSurface === 'page-theme' ? (
                            <LandingPageInspectorGlobalDesign
                              spec={spec}
                              productName={page?.name}
                              onChange={(next) => {
                                const current = specRef.current;
                                pushHistory(
                                  sanitizeLandingPageDraftSpec({
                                    ...current,
                                    theme: next.theme,
                                    themeTokens: next.themeTokens,
                                    meta: {
                                      ...(current.meta || {}),
                                      ...(next.meta || {}),
                                      themePreset:
                                        next.meta?.themePreset ?? current.meta?.themePreset,
                                      themeUserLocked: true,
                                    },
                                  }),
                                );
                              }}
                            />
                          ) : null}

                          {inspectorRailSurface === 'page-settings' ? (
                            <div className="space-y-3" data-lp-page-settings="1">
                              <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-2.5">
                                {(
                                  [
                                    {
                                      id: 'thank-you' as const,
                                      label: 'Trang cảm ơn',
                                      badge: true,
                                    },
                                    { id: 'contact' as const, label: 'Liên hệ nổi', badge: true },
                                    { id: 'chatbot' as const, label: 'Chatbot' },
                                    { id: 'seo' as const, label: 'SEO' },
                                    { id: 'tracking' as const, label: 'Tracking' },
                                    { id: 'versions' as const, label: 'Phiên bản' },
                                  ] as const
                                ).map((sub) => {
                                  const active = pageSettingsSubTab === sub.id;
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      data-lp-page-subtab={sub.id}
                                      onClick={() => {
                                        setPageSettingsSubTab(sub.id);
                                        setEditingSurface(
                                          sub.id === 'thank-you' ? 'thank-you' : 'main',
                                        );
                                      }}
                                      className={
                                        'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ' +
                                        (active
                                          ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                          : 'border-white/10 bg-[#0d4838] text-white/80 hover:border-white/25 hover:text-white')
                                      }
                                    >
                                      <span>{sub.label}</span>
                                      {'badge' in sub && sub.badge && !active ? (
                                        <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
                                      ) : null}
                                    </button>
                                  );
                                })}
                              </div>

                              {pageSettingsSubTab === 'thank-you' ? (
                                <LandingPageThankYouInspector
                                  blockId="page-thank-you"
                                  spec={spec}
                                  value={effectivePageAfterSubmit}
                                  contactConfig={buildLandingPageContactPublicConfig({
                                    config: sanitizeLandingPageContactConfig(spec.contactWidget),
                                    fallbackBrandName: page?.name,
                                    themePrimary: spec.themeTokens?.primary,
                                  })}
                                  pageName={page?.name}
                                  scopeNote="Áp dụng chung cho tất cả Form trên trang"
                                  hideMiniPreview={editingSurface === 'thank-you'}
                                  onOpenCanvasEditor={
                                    editingSurface === 'main'
                                      ? () => changeEditingSurface('thank-you')
                                      : undefined
                                  }
                                  onChange={updatePageThankYou}
                                />
                              ) : null}

                              {pageSettingsSubTab === 'contact' ? (
                                <LandingPageContactInspector
                                  spec={spec}
                                  pageName={page?.name}
                                  onChange={(next) =>
                                    pushHistory(markLandingPageUserEdits(next, ['contactWidget']))
                                  }
                                />
                              ) : null}

                              {pageSettingsSubTab === 'chatbot' ? (
                                <div className="space-y-2" data-lp="page-chatbot">
                                  <LandingPageChatbotInspector
                                    spec={spec}
                                    pageId={pageId}
                                    slug={page.slug}
                                    onChange={(next) =>
                                      pushHistory(markLandingPageUserEdits(next, ['chatbot']))
                                    }
                                  />
                                </div>
                              ) : null}

                              {pageSettingsSubTab === 'seo' ? (
                                <div className="space-y-2" data-lp-inspector-seo data-lp="page-seo">
                                  <LandingPageInlineAiField
                                    pageId={pageId}
                                    label="Tiêu đề SEO"
                                    fieldKind="seo.title"
                                    blockType="SEO"
                                    requestKey={`${pageId}.seo.title`}
                                    value={spec.seo.title}
                                    onChange={(v) =>
                                      pushHistory(
                                        markLandingPageUserEdits(
                                          { ...spec, seo: { ...spec.seo, title: v } },
                                          ['seo.title'],
                                        ),
                                      )
                                    }
                                    onApplyAi={(v) => applyAiToSeo('title', v)}
                                  />
                                  <LandingPageInlineAiField
                                    pageId={pageId}
                                    label="Mô tả meta"
                                    fieldKind="seo.metaDescription"
                                    blockType="SEO"
                                    requestKey={`${pageId}.seo.metaDescription`}
                                    value={spec.seo.metaDescription}
                                    multiline
                                    rows={2}
                                    onChange={(v) =>
                                      pushHistory(
                                        markLandingPageUserEdits(
                                          {
                                            ...spec,
                                            seo: { ...spec.seo, metaDescription: v },
                                          },
                                          ['seo.metaDescription'],
                                        ),
                                      )
                                    }
                                    onApplyAi={(v) => applyAiToSeo('metaDescription', v)}
                                  />
                                  <Label className="text-xs">URL chuẩn (canonical)</Label>
                                  <Input
                                    value={spec.seo.canonical || ''}
                                    onChange={(e) =>
                                      pushHistory({
                                        ...spec,
                                        seo: { ...spec.seo, canonical: e.target.value || null },
                                      })
                                    }
                                  />
                                  <label className="flex items-center gap-2 text-xs">
                                    <input
                                      type="checkbox"
                                      checked={spec.seo.robotsIndex}
                                      onChange={(e) =>
                                        pushHistory({
                                          ...spec,
                                          seo: { ...spec.seo, robotsIndex: e.target.checked },
                                        })
                                      }
                                    />
                                    Cho phép index (robots)
                                  </label>
                                </div>
                              ) : null}

                              {pageSettingsSubTab === 'tracking' ? (
                                <div
                                  className="space-y-2"
                                  data-lp-inspector-tracking
                                  data-lp="page-tracking"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-white">
                                      Mã đo lường (Tracking)
                                    </span>
                                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] text-emerald-200">
                                      {trackingSavedMsg || '✓ Tự lưu khi rời ô'}
                                    </span>
                                  </div>
                                  <Label className="text-xs">GA4 Measurement ID</Label>
                                  <Input
                                    value={page.trackingConfig?.ga4MeasurementId || ''}
                                    onChange={(e) =>
                                      setPage({
                                        ...page,
                                        trackingConfig: {
                                          ...(page.trackingConfig || {}),
                                          ga4MeasurementId: e.target.value,
                                        },
                                      })
                                    }
                                    onBlur={() => {
                                      setTrackingSavedMsg('Đang lưu...');
                                      void apiClient(`/landing-pages/${pageId}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({
                                          trackingConfig: page.trackingConfig || {},
                                        }),
                                      })
                                        .then(() => setTrackingSavedMsg('✓ Đã lưu GA4'))
                                        .catch(() => setTrackingSavedMsg('Lỗi lưu — thử lại'));
                                    }}
                                  />
                                  <Label className="text-xs">Google Ads ID</Label>
                                  <Input
                                    value={page.trackingConfig?.googleAdsId || ''}
                                    onChange={(e) =>
                                      setPage({
                                        ...page,
                                        trackingConfig: {
                                          ...(page.trackingConfig || {}),
                                          googleAdsId: e.target.value,
                                        },
                                      })
                                    }
                                    onBlur={() => {
                                      setTrackingSavedMsg('Đang lưu...');
                                      void apiClient(`/landing-pages/${pageId}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({
                                          trackingConfig: page.trackingConfig || {},
                                        }),
                                      })
                                        .then(() => setTrackingSavedMsg('✓ Đã lưu Ads ID'))
                                        .catch(() => setTrackingSavedMsg('Lỗi lưu — thử lại'));
                                    }}
                                  />
                                  <Label className="text-xs">Meta Pixel ID</Label>
                                  <Input
                                    value={page.trackingConfig?.metaPixelId || ''}
                                    onChange={(e) =>
                                      setPage({
                                        ...page,
                                        trackingConfig: {
                                          ...(page.trackingConfig || {}),
                                          metaPixelId: e.target.value,
                                        },
                                      })
                                    }
                                    onBlur={() => {
                                      setTrackingSavedMsg('Đang lưu...');
                                      void apiClient(`/landing-pages/${pageId}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({
                                          trackingConfig: page.trackingConfig || {},
                                        }),
                                      })
                                        .then(() => setTrackingSavedMsg('✓ Đã lưu Pixel'))
                                        .catch(() => setTrackingSavedMsg('Lỗi lưu — thử lại'));
                                    }}
                                  />
                                  <p className="text-[11px] text-white/60">
                                    Đo qua Pixel trình duyệt (Meta / GA4 / Google Ads). CAPI server
                                    chưa cấu hình.
                                  </p>
                                </div>
                              ) : null}

                              {pageSettingsSubTab === 'versions' ? (
                                <div
                                  className="space-y-2"
                                  data-lp-inspector-versions
                                  data-lp="page-versions"
                                >
                                  <LandingPageVersionHistoryPanel
                                    pageId={pageId}
                                    pageStatus={page.status}
                                    onRestored={(next) => {
                                      const restored = sanitizeLandingPagePersistSpec(
                                        next.draftSpec,
                                      );
                                      historyRef.current.push(cloneSpec(specRef.current));
                                      if (historyRef.current.length > 50)
                                        historyRef.current.shift();
                                      futureRef.current = [];
                                      inlineHistStarted.current = false;
                                      gestureHistStarted.current = false;
                                      const cleaned = sanitizeLandingPageDraftSpec(restored);
                                      specRef.current = cleaned;
                                      setSpec(cleaned);
                                      setHistoryNav({
                                        undo: historyRef.current.length > 0,
                                        redo: futureRef.current.length > 0,
                                      });
                                      revisionRef.current = readClientRevision(restored);
                                      ackedRevisionRef.current = readClientRevision(restored);
                                      pendingAutosaveRef.current = null;
                                      dirtyRef.current = false;
                                      clearLocalLandingDraft(pageId);
                                      setPendingLocalDraft(null);
                                      saveConflictRef.current = false;
                                      setSaveConflict(false);
                                      setPage({
                                        ...page,
                                        draftSpec: restored,
                                        name: next.name || page.name,
                                        status: next.status || page.status,
                                      });
                                    }}
                                  />
                                  <LandingPageDraftPreviewPanel pageId={pageId} />
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          {htmlInspectorActive &&
                          htmlNode &&
                          inspectorRailSurface !== 'page-theme' &&
                          inspectorRailSurface !== 'page-settings' &&
                          inspectorRailSurface !== 'add-components' ? (
                            <LandingPageHtmlInspector
                              node={htmlNode}
                              tab={inspectorTab}
                              onLive={(patch) => {
                                if (
                                  selectedBlockId &&
                                  specRef.current.blocks.find(
                                    (block) => block.id === selectedBlockId,
                                  )?.locked
                                ) {
                                  return;
                                }
                                const next = htmlPatchRef.current?.(htmlNode.id, patch, false);
                                if (next) setHtmlNode(next);
                              }}
                              onCommit={(patch) => {
                                if (
                                  selectedBlockId &&
                                  specRef.current.blocks.find(
                                    (block) => block.id === selectedBlockId,
                                  )?.locked
                                ) {
                                  setSaveMsg('Section đang khóa — mở khóa trước khi chỉnh sửa');
                                  return;
                                }
                                const next = htmlPatchRef.current?.(htmlNode.id, patch, true);
                                if (next) setHtmlNode(next);
                              }}
                            />
                          ) : null}

                          {!rowSelection &&
                          !htmlInspectorActive &&
                          selected &&
                          inspectorRailSurface !== 'page-theme' &&
                          inspectorRailSurface !== 'page-settings' &&
                          inspectorRailSurface !== 'add-components' &&
                          inspectorTab === 'design'
                            ? motionPanel()
                            : null}

                          {!rowSelection &&
                          !htmlInspectorActive &&
                          isButtonInspector &&
                          selected &&
                          (!useInspectorRail ||
                            (inspectorRailSurface !== 'page-theme' &&
                              inspectorRailSurface !== 'page-settings' &&
                              inspectorRailSurface !== 'add-components')) &&
                          (useInspectorRail || inspectorTab !== 'add') ? (
                            <LandingPageButtonInspector
                              block={selected}
                              labelField={
                                inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                'ctaLabel'
                              }
                              textStyle={(() => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                const map =
                                  (
                                    spec.meta as
                                      | {
                                          inlineTextStyles?: Record<
                                            string,
                                            LandingPageInlineTextStyle
                                          >;
                                        }
                                      | undefined
                                  )?.inlineTextStyles || {};
                                return map[`${selected.id}::${field}`] || null;
                              })()}
                              isHidden={(() => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                const key = elementStyleKey(selected.id, field);
                                return Boolean(
                                  (
                                    spec.meta as
                                      { elementHidden?: Record<string, boolean> } | undefined
                                  )?.elementHidden?.[key],
                                );
                              })()}
                              isLocked={(() => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                if (isSectionLocked(selected.id)) return true;
                                const key = elementStyleKey(selected.id, field);
                                return Boolean(
                                  (
                                    spec.meta as
                                      { elementLocked?: Record<string, boolean> } | undefined
                                  )?.elementLocked?.[key],
                                );
                              })()}
                              onUpdateBlock={updateBlock}
                              onPatchTextStyle={(patch) => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                canvasActionRef.current.patchInlineTextStyle(
                                  selected.id,
                                  field,
                                  patch,
                                );
                              }}
                              onLiveLabel={(value) => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                canvasActionRef.current.updateBlockFieldLive(
                                  selected.id,
                                  field,
                                  value,
                                );
                              }}
                              onCommitLabel={(value) => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                canvasActionRef.current.updateBlockFieldCommit(
                                  selected.id,
                                  field,
                                  value,
                                );
                              }}
                              onToggleHidden={() => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                canvasActionRef.current.toggleElementHidden(selected.id, field);
                              }}
                              onToggleLock={() => {
                                const field =
                                  inspectorTextFieldKey(selectedElement, primaryTarget?.field) ||
                                  'ctaLabel';
                                canvasActionRef.current.toggleElementLock(selected.id, field);
                              }}
                            />
                          ) : null}

                          {!rowSelection &&
                          !htmlInspectorActive &&
                          isIconInspector &&
                          selected &&
                          (!useInspectorRail ||
                            (inspectorRailSurface !== 'page-theme' &&
                              inspectorRailSurface !== 'page-settings' &&
                              inspectorRailSurface !== 'add-components')) &&
                          (useInspectorRail || inspectorTab !== 'add') ? (
                            <LandingPageIconInspector
                              block={selected}
                              elementKey={
                                typeof selectedElement === 'string' &&
                                selectedElement.startsWith('item:trust-icon-')
                                  ? selectedElement
                                  : typeof primaryTarget?.field === 'string' &&
                                      primaryTarget.field.startsWith('item:trust-icon-')
                                    ? primaryTarget.field
                                    : typeof primaryTarget?.element === 'string' &&
                                        primaryTarget.element.startsWith('item:trust-icon-')
                                      ? primaryTarget.element
                                      : null
                              }
                              onUpdateBlock={updateBlock}
                            />
                          ) : null}

                          {!rowSelection &&
                          !htmlInspectorActive &&
                          !isButtonInspector &&
                          !isIconInspector &&
                          (!useInspectorRail ||
                            (inspectorRailSurface !== 'page-theme' &&
                              inspectorRailSurface !== 'page-settings' &&
                              inspectorRailSurface !== 'add-components')) &&
                          inspectorTab === 'content' ? (
                            <div
                              className="space-y-3"
                              data-lp-inspector-content
                              data-lp-canvas-first="1"
                              data-lp-context-aware="1"
                            >
                              {(() => {
                                const ctx = resolveInspectorContext(
                                  selected,
                                  selectedElement,
                                  primaryTarget?.field,
                                );
                                const el = selectedElement;
                                const isItemEl = typeof el === 'string' && el.startsWith('item:');
                                return (
                                  <>
                                    {!selected ? (
                                      <InspectorEmptyHint>
                                        Chọn một phần tử trên canvas.
                                      </InspectorEmptyHint>
                                    ) : (
                                      <div
                                        className="space-y-2"
                                        data-inspector-block-id={selected.id}
                                        data-selected-block-id={selectedBlockId || ''}
                                        data-lp-content-focus={ctx.dataAttr}
                                        data-lp-context={ctx.dataAttr}
                                      >
                                        {!useInspectorRail ? (
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="text-sm font-medium">{ctx.label}</div>
                                            {ctx.kind === 'section' ||
                                            ctx.kind === 'form' ||
                                            ctx.kind === 'video' ||
                                            ctx.kind === 'countdown' ? (
                                              <label className="flex items-center gap-1.5 text-[11px] opacity-80">
                                                <input
                                                  type="checkbox"
                                                  checked={selected.enabled}
                                                  onChange={(e) =>
                                                    updateBlock(selected.id, {
                                                      enabled: e.target.checked,
                                                    })
                                                  }
                                                />
                                                Hiện
                                              </label>
                                            ) : null}
                                          </div>
                                        ) : null}

                                        {ctx.kind === 'card' &&
                                        typeof selectedElement === 'string' &&
                                        selectedElement.startsWith('item:') ? (
                                          <LandingPageItemBoxPanel
                                            block={selected}
                                            itemId={selectedElement.slice('item:'.length)}
                                            resolveBlock={() =>
                                              specRef.current.blocks.find(
                                                (b) => b.id === selected.id,
                                              ) ?? selected
                                            }
                                            onUpdateBlock={updateBlock}
                                            onPickMedia={() => {
                                              const blockId = selected.id;
                                              const itemId = selectedElement.slice('item:'.length);
                                              textBoxMediaRef.current = (url) => {
                                                const current = specRef.current.blocks.find(
                                                  (b) => b.id === blockId,
                                                );
                                                if (!current) return;
                                                const prev =
                                                  readBlockItemBox(current, itemId) || {};
                                                updateBlock(
                                                  blockId,
                                                  withLpItemBox(current, itemId, {
                                                    ...prev,
                                                    mediaOn: true,
                                                    mediaUrl: url,
                                                  }),
                                                );
                                              };
                                              setMediaOpen(true);
                                            }}
                                          />
                                        ) : null}

                                        {selected.type === 'Header' ? (
                                          <LandingPageHeaderMenuInspector
                                            block={selected}
                                            blocks={spec.blocks}
                                            rendererVersion={spec.meta?.rendererVersion}
                                            onChange={(body) => updateBlock(selected.id, { body })}
                                          />
                                        ) : null}

                                        {ctx.kind === 'section' ? (
                                          <LandingPageSectionSettingsPanel
                                            embedded
                                            block={selected}
                                            pageId={pageId}
                                            onUpdateBlock={updateBlock}
                                            onEndGesture={endUpdateBlockGesture}
                                            onPickImage={() => {
                                              const blockId = selected.id;
                                              sectionMediaRef.current = (url) => {
                                                const current = specRef.current.blocks.find(
                                                  (b) => b.id === blockId,
                                                );
                                                if (!current) return;
                                                updateBlock(
                                                  blockId,
                                                  applySectionSettingsChange(current, {
                                                    imageUrl: url,
                                                    mediaOn: true,
                                                    kind: 'image',
                                                  }),
                                                );
                                              };
                                              setMediaOpen(true);
                                            }}
                                          />
                                        ) : null}

                                        {(() => {
                                          const field = inspectorTextFieldKey(
                                            selectedElement,
                                            primaryTarget?.field,
                                          );
                                          if (selected.type === 'Header' && field === 'body')
                                            return null;
                                          if (
                                            (ctx.kind === 'text' || ctx.kind === 'button') &&
                                            field
                                          ) {
                                            const textStyle =
                                              (
                                                spec.meta as
                                                  | {
                                                      inlineTextStyles?: Record<
                                                        string,
                                                        import('./landing-page-canvas-ux').LandingPageInlineTextStyle
                                                      >;
                                                    }
                                                  | undefined
                                              )?.inlineTextStyles?.[`${selected.id}::${field}`] ||
                                              null;
                                            return (
                                              <>
                                                <LandingPageInspectorTextContent
                                                  block={selected}
                                                  field={field}
                                                  pageId={pageId}
                                                  pageMeta={{
                                                    category:
                                                      typeof spec.meta?.category === 'string'
                                                        ? spec.meta.category
                                                        : null,
                                                    conversionGoal:
                                                      typeof spec.meta?.conversionGoal === 'string'
                                                        ? spec.meta.conversionGoal
                                                        : null,
                                                    pageGoal:
                                                      typeof spec.meta?.aiPageGoal === 'string'
                                                        ? spec.meta.aiPageGoal
                                                        : null,
                                                    tone:
                                                      typeof spec.meta?.aiTone === 'string'
                                                        ? spec.meta.aiTone
                                                        : null,
                                                    aiTopicHint:
                                                      typeof spec.meta?.aiTopicHint === 'string'
                                                        ? spec.meta.aiTopicHint
                                                        : null,
                                                  }}
                                                  onSaveTopicHint={(hint) => {
                                                    const current = specRef.current;
                                                    pushHistory(
                                                      markLandingPageUserEdits(
                                                        {
                                                          ...current,
                                                          meta: {
                                                            ...(current.meta || {}),
                                                            aiTopicHint: hint,
                                                          },
                                                        },
                                                        ['meta.aiTopicHint'],
                                                      ),
                                                    );
                                                  }}
                                                  onLive={(value) =>
                                                    canvasActionRef.current.updateBlockFieldLive(
                                                      selected.id,
                                                      field,
                                                      value,
                                                    )
                                                  }
                                                  onCommit={(value) =>
                                                    canvasActionRef.current.updateBlockFieldCommit(
                                                      selected.id,
                                                      field,
                                                      value,
                                                    )
                                                  }
                                                />
                                                {ctx.kind === 'text' ? (
                                                  <>
                                                    <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-2 text-xs">
                                                      <span className="text-emerald-100/85">
                                                        Font chữ, Cỡ chữ, Màu &amp; Hiệu ứng
                                                      </span>
                                                      <button
                                                        type="button"
                                                        data-lp-goto-design-shortcut="1"
                                                        onClick={() => setInspectorTab('design')}
                                                        className="shrink-0 rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/35"
                                                      >
                                                        Sang tab Kiểu dáng →
                                                      </button>
                                                    </div>
                                                    <LandingPageTextQuickPanel
                                                      embedded
                                                      open
                                                      block={selected}
                                                      field={field}
                                                      textStyle={textStyle}
                                                      onLive={(value) =>
                                                        canvasActionRef.current.updateBlockFieldLive(
                                                          selected.id,
                                                          field,
                                                          value,
                                                        )
                                                      }
                                                      onCommit={(value) =>
                                                        canvasActionRef.current.updateBlockFieldCommit(
                                                          selected.id,
                                                          field,
                                                          value,
                                                        )
                                                      }
                                                      onPatchBox={(box) =>
                                                        canvasActionRef.current.patchInlineTextStyle(
                                                          selected.id,
                                                          field,
                                                          { box },
                                                        )
                                                      }
                                                      onPickMedia={() => {
                                                        const blockId = selected.id;
                                                        textBoxMediaRef.current = (url) => {
                                                          const map =
                                                            (
                                                              specRef.current.meta as
                                                                | {
                                                                    inlineTextStyles?: Record<
                                                                      string,
                                                                      import('./landing-page-canvas-ux').LandingPageInlineTextStyle
                                                                    >;
                                                                  }
                                                                | undefined
                                                            )?.inlineTextStyles || {};
                                                          const prev =
                                                            map[`${blockId}::${field}`]?.box || {};
                                                          canvasActionRef.current.patchInlineTextStyle(
                                                            blockId,
                                                            field,
                                                            {
                                                              box: {
                                                                ...prev,
                                                                mediaOn: true,
                                                                mediaUrl: url,
                                                              },
                                                            },
                                                          );
                                                        };
                                                        setMediaOpen(true);
                                                      }}
                                                      onClose={() => undefined}
                                                    />
                                                  </>
                                                ) : null}
                                              </>
                                            );
                                          }
                                          if (ctx.kind === 'card' || ctx.kind === 'image')
                                            return null;
                                          if (ctx.kind === 'text' || isItemEl) {
                                            return (
                                              <InspectorEmptyHint>
                                                Chọn một vùng chữ trên canvas. Tab{' '}
                                                <strong>Thiết kế</strong> cho typography.
                                              </InspectorEmptyHint>
                                            );
                                          }
                                          return null;
                                        })()}

                                        {ctx.kind === 'section' && selected.type === 'Hero' ? (
                                          // Single column always: `sm:` is a viewport breakpoint, but this
                                          // panel's own rendered width (240px docked, up to 360px mobile) is
                                          // independent of viewport — sm:grid-cols-3 squeezed these fields at
                                          // any browser width >= 640px regardless of the panel's real width.
                                          <div
                                            className="grid gap-2 rounded border border-white/10 p-2"
                                            data-lp-hero-meta
                                          >
                                            <label className="text-xs">
                                              <span className="mb-1 block opacity-60">Ngày</span>
                                              <input
                                                className="w-full rounded border border-white/10 bg-transparent px-2 py-1.5 text-sm"
                                                value={
                                                  (selected as { eventDate?: string }).eventDate ||
                                                  ''
                                                }
                                                onChange={(e) =>
                                                  updateBlock(selected.id, {
                                                    eventDate: e.target.value,
                                                  } as Partial<LandingPageBlock>)
                                                }
                                              />
                                            </label>
                                            <label className="text-xs">
                                              <span className="mb-1 block opacity-60">Giờ</span>
                                              <input
                                                className="w-full rounded border border-white/10 bg-transparent px-2 py-1.5 text-sm"
                                                value={
                                                  (selected as { eventTime?: string }).eventTime ||
                                                  ''
                                                }
                                                onChange={(e) =>
                                                  updateBlock(selected.id, {
                                                    eventTime: e.target.value,
                                                  } as Partial<LandingPageBlock>)
                                                }
                                              />
                                            </label>
                                            <label className="text-xs">
                                              <span className="mb-1 block opacity-60">
                                                Hình thức
                                              </span>
                                              <input
                                                className="w-full rounded border border-white/10 bg-transparent px-2 py-1.5 text-sm"
                                                value={
                                                  (selected as { eventFormat?: string })
                                                    .eventFormat || ''
                                                }
                                                onChange={(e) =>
                                                  updateBlock(selected.id, {
                                                    eventFormat: e.target.value,
                                                  } as Partial<LandingPageBlock>)
                                                }
                                              />
                                            </label>
                                          </div>
                                        ) : null}

                                        {ctx.kind === 'section' &&
                                        ![
                                          'Hero',
                                          'Video',
                                          'Countdown',
                                          'LeadForm',
                                          'Pricing',
                                          'FAQ',
                                          'Benefits',
                                          'Features',
                                          'Testimonials',
                                          'Process',
                                          'Gallery',
                                          'Product',
                                          'Speaker',
                                        ].includes(selected.type) ? (
                                          <InspectorEmptyHint>
                                            Double-click chữ trên canvas. Nền / kích thước / khoảng
                                            cách: tab <strong>Thiết kế</strong>.
                                          </InspectorEmptyHint>
                                        ) : null}

                                        {ctx.kind === 'image' &&
                                        !isItemEl &&
                                        'imageUrl' in selected ? (
                                          <LandingPageImageField
                                            pageId={pageId}
                                            label="Đổi ảnh"
                                            defaultFit={
                                              selected.sectionPlacement ? 'contain' : 'cover'
                                            }
                                            imageUrl={
                                              (selected as { imageUrl?: string | null }).imageUrl
                                            }
                                            imageStyle={
                                              (
                                                selected as {
                                                  imageStyle?: import('@marketingspa/shared').LandingPageImageStyle;
                                                }
                                              ).imageStyle
                                            }
                                            onChange={({ imageUrl, imageStyle }) =>
                                              updateBlock(selected.id, {
                                                imageUrl,
                                                imageStyle,
                                              } as Partial<LandingPageBlock>)
                                            }
                                          />
                                        ) : null}

                                        {(ctx.kind === 'image' || ctx.kind === 'card') &&
                                        isItemEl &&
                                        'items' in selected
                                          ? (() => {
                                              const itemId = String(el).slice(5);
                                              const items =
                                                (
                                                  selected as {
                                                    items: Array<{
                                                      id: string;
                                                      imageUrl?: string | null;
                                                      imageStyle?: import('@marketingspa/shared').LandingPageImageStyle;
                                                    }>;
                                                  }
                                                ).items || [];
                                              const item = items.find((it) => it.id === itemId);
                                              if (!item) return null;
                                              // Image selection: always show replace. Card box: only when card has an image.
                                              if (
                                                ctx.kind === 'card' &&
                                                !item.imageUrl &&
                                                !isItemImageField(primaryTarget?.field)
                                              ) {
                                                return null;
                                              }
                                              return (
                                                <LandingPageImageField
                                                  pageId={pageId}
                                                  label="Đổi ảnh"
                                                  defaultFit={
                                                    selected.sectionPlacement ? 'contain' : 'cover'
                                                  }
                                                  imageUrl={item.imageUrl}
                                                  imageStyle={item.imageStyle}
                                                  onChange={({ imageUrl, imageStyle }) => {
                                                    const nextItems = items.map((it) =>
                                                      it.id === itemId
                                                        ? { ...it, imageUrl, imageStyle }
                                                        : it,
                                                    );
                                                    updateBlock(selected.id, {
                                                      items: nextItems,
                                                    } as Partial<LandingPageBlock>);
                                                  }}
                                                />
                                              );
                                            })()
                                          : null}

                                        {ctx.kind === 'form' ? (
                                          <div className="space-y-2" data-lp-inspector-form>
                                            <p className="rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-[10px] leading-snug text-white/55">
                                              Màu nền / chữ / nút: tab{' '}
                                              <strong className="text-white/80">Thiết kế</strong>.
                                              Giữ kéo form trên canvas để di chuyển.
                                            </p>
                                            <LandingPageLeadFormFieldsInspector
                                              block={
                                                selected as import('@marketingspa/shared').LandingPageLeadFormBlock
                                              }
                                              onChange={(fields) =>
                                                updateBlock(selected.id, {
                                                  fields,
                                                } as Partial<LandingPageBlock>)
                                              }
                                            />
                                            <InspectorAccordion
                                              title="CRM (Lead)"
                                              data-lp="form-crm"
                                              defaultOpen={false}
                                            >
                                              <div data-lp-inspector-crm>
                                                <LeadFormCrmInspector
                                                  block={
                                                    selected as import('@marketingspa/shared').LandingPageLeadFormBlock
                                                  }
                                                  onChange={(crm) =>
                                                    updateBlock(selected.id, {
                                                      crm,
                                                    } as Partial<LandingPageBlock>)
                                                  }
                                                />
                                              </div>
                                            </InspectorAccordion>
                                            <InspectorAccordion
                                              title="Trang Cảm ơn (Sau khi gửi Form)"
                                              data-lp="form-after-submit"
                                              defaultOpen={true}
                                            >
                                              <LandingPageThankYouInspector
                                                blockId={selected.id}
                                                spec={spec}
                                                value={effectivePageAfterSubmit}
                                                contactConfig={buildLandingPageContactPublicConfig({
                                                  config: sanitizeLandingPageContactConfig(
                                                    spec.contactWidget,
                                                  ),
                                                  fallbackBrandName: page?.name,
                                                  themePrimary: spec.themeTokens?.primary,
                                                })}
                                                pageName={page?.name}
                                                scopeNote="Áp dụng chung cho tất cả Form trên trang"
                                                onOpenCanvasEditor={() =>
                                                  changeEditingSurface('thank-you')
                                                }
                                                onChange={updatePageThankYou}
                                              />
                                            </InspectorAccordion>
                                          </div>
                                        ) : null}

                                        {ctx.kind === 'countdown' &&
                                        selected.type === 'Countdown' ? (
                                          <div
                                            className="space-y-2 rounded border border-white/10 p-2"
                                            data-lp-countdown-inspector
                                          >
                                            <div className="text-[10px] font-semibold uppercase opacity-60">
                                              Đồng hồ đếm ngược
                                            </div>
                                            <Label className="text-xs">Kết thúc lúc</Label>
                                            <Input
                                              type="datetime-local"
                                              value={(() => {
                                                const iso =
                                                  (selected as { endsAt?: string }).endsAt || '';
                                                const d = Date.parse(iso);
                                                if (Number.isNaN(d)) return '';
                                                const local = new Date(d);
                                                const pad = (n: number) =>
                                                  String(n).padStart(2, '0');
                                                return `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}T${pad(local.getHours())}:${pad(local.getMinutes())}`;
                                              })()}
                                              onChange={(e) => {
                                                const v = e.target.value;
                                                if (!v) return;
                                                updateBlock(selected.id, {
                                                  endsAt: new Date(v).toISOString(),
                                                } as Partial<LandingPageBlock>);
                                              }}
                                            />
                                            <Label className="text-xs">Múi giờ</Label>
                                            <Input
                                              value={
                                                (selected as { timezone?: string }).timezone ||
                                                'Asia/Ho_Chi_Minh'
                                              }
                                              onChange={(e) =>
                                                updateBlock(selected.id, {
                                                  timezone: e.target.value,
                                                } as Partial<LandingPageBlock>)
                                              }
                                            />
                                            <div className="grid grid-cols-2 gap-2 text-xs">
                                              {(
                                                [
                                                  ['showDays', 'Ngày'],
                                                  ['showHours', 'Giờ'],
                                                  ['showMinutes', 'Phút'],
                                                  ['showSeconds', 'Giây'],
                                                ] as const
                                              ).map(([key, label]) => (
                                                <label
                                                  key={key}
                                                  className="flex items-center gap-2"
                                                >
                                                  <input
                                                    type="checkbox"
                                                    checked={
                                                      (selected as Record<string, unknown>)[key] !==
                                                      false
                                                    }
                                                    onChange={(e) =>
                                                      updateBlock(selected.id, {
                                                        [key]: e.target.checked,
                                                      } as Partial<LandingPageBlock>)
                                                    }
                                                  />
                                                  {label}
                                                </label>
                                              ))}
                                            </div>
                                            <Label className="text-xs">Kiểu hiển thị</Label>
                                            <select
                                              className="lp-dark-select w-full rounded-md border border-white/10 bg-zinc-900 px-2 py-1.5 text-sm text-white"
                                              value={
                                                (selected as { styleVariant?: string })
                                                  .styleVariant || 'boxes'
                                              }
                                              onChange={(e) => {
                                                const nextStyle = e.target.value;
                                                const preset = countdownPresetById(nextStyle);
                                                if (preset) {
                                                  const patch = countdownLaunchInsertPatch(
                                                    preset,
                                                    ((
                                                      selected as {
                                                        style?: Record<string, unknown>;
                                                      }
                                                    ).style || {}) as Record<string, unknown>,
                                                  );
                                                  updateBlock(selected.id, {
                                                    styleVariant: patch.styleVariant,
                                                    variant: patch.variant,
                                                    showSignup: true,
                                                    background: patch.background,
                                                    style: patch.style,
                                                    kicker:
                                                      (selected as { kicker?: string }).kicker ||
                                                      patch.kicker,
                                                    formHeadline:
                                                      (selected as { formHeadline?: string })
                                                        .formHeadline || patch.formHeadline,
                                                    submitLabel:
                                                      (selected as { submitLabel?: string })
                                                        .submitLabel || patch.submitLabel,
                                                  } as Partial<LandingPageBlock>);
                                                  return;
                                                }
                                                updateBlock(selected.id, {
                                                  styleVariant: nextStyle,
                                                  showSignup: false,
                                                } as Partial<LandingPageBlock>);
                                              }}
                                            >
                                              <option value="boxes">Ô số</option>
                                              <option value="inline">Nằm ngang</option>
                                              <option value="minimal">Tối giản</option>
                                              {LP_COUNTDOWN_PRESETS.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                  {p.label}
                                                </option>
                                              ))}
                                            </select>
                                            {isCountdownLaunchStyle(
                                              (selected as { styleVariant?: string }).styleVariant,
                                            ) ? (
                                              <>
                                                <Label className="text-xs">Nhãn thương hiệu</Label>
                                                <Input
                                                  value={
                                                    (selected as { kicker?: string }).kicker || ''
                                                  }
                                                  onChange={(e) =>
                                                    updateBlock(selected.id, {
                                                      kicker: e.target.value,
                                                    } as Partial<LandingPageBlock>)
                                                  }
                                                />
                                                <Label className="text-xs">Tiêu đề form</Label>
                                                <Input
                                                  value={
                                                    (selected as { formHeadline?: string })
                                                      .formHeadline || ''
                                                  }
                                                  onChange={(e) =>
                                                    updateBlock(selected.id, {
                                                      formHeadline: e.target.value,
                                                    } as Partial<LandingPageBlock>)
                                                  }
                                                />
                                                <Label className="text-xs">Nút đăng ký</Label>
                                                <Input
                                                  value={
                                                    (selected as { submitLabel?: string })
                                                      .submitLabel || ''
                                                  }
                                                  onChange={(e) =>
                                                    updateBlock(selected.id, {
                                                      submitLabel: e.target.value,
                                                    } as Partial<LandingPageBlock>)
                                                  }
                                                />
                                                <LandingPageThankYouInspector
                                                  blockId={selected.id}
                                                  spec={spec}
                                                  value={effectivePageAfterSubmit}
                                                  contactConfig={buildLandingPageContactPublicConfig(
                                                    {
                                                      config: sanitizeLandingPageContactConfig(
                                                        spec.contactWidget,
                                                      ),
                                                      fallbackBrandName: page?.name,
                                                      themePrimary: spec.themeTokens?.primary,
                                                    },
                                                  )}
                                                  pageName={page?.name}
                                                  scopeNote="Áp dụng chung cho tất cả Form trên trang"
                                                  onOpenCanvasEditor={() =>
                                                    changeEditingSurface('thank-you')
                                                  }
                                                  onChange={updatePageThankYou}
                                                />
                                              </>
                                            ) : null}
                                            <Label className="text-xs">Khi hết giờ</Label>
                                            <select
                                              className="lp-dark-select w-full rounded-md border border-white/10 bg-zinc-900 px-2 py-1.5 text-sm text-white"
                                              value={
                                                (selected as { expireBehavior?: string })
                                                  .expireBehavior || 'zero'
                                              }
                                              onChange={(e) =>
                                                updateBlock(selected.id, {
                                                  expireBehavior: e.target.value,
                                                } as Partial<LandingPageBlock>)
                                              }
                                            >
                                              <option value="zero">Về 0</option>
                                              <option value="hide">Ẩn</option>
                                              <option value="message">Hiện thông báo</option>
                                              <option value="cta">Hiện nút CTA</option>
                                            </select>
                                            <Label className="text-xs">URL CTA khi hết giờ</Label>
                                            <Input
                                              value={
                                                (selected as { expireCtaUrl?: string })
                                                  .expireCtaUrl || ''
                                              }
                                              onChange={(e) =>
                                                updateBlock(selected.id, {
                                                  expireCtaUrl: e.target.value,
                                                } as Partial<LandingPageBlock>)
                                              }
                                            />
                                          </div>
                                        ) : null}

                                        {ctx.kind === 'video' ||
                                        (selected.type === 'Video' &&
                                          ['restaurant-menu-v2', 'local-service-v2'].includes(
                                            spec.meta?.rendererVersion || '',
                                          )) ? (
                                          <div
                                            className="space-y-1.5 rounded-lg border border-white/10 p-2"
                                            data-lp-inspector-video
                                          >
                                            <div className="text-[10px] font-semibold uppercase opacity-60">
                                              Video
                                            </div>
                                            <Label className="text-xs">Nguồn video (URL)</Label>
                                            <Input
                                              value={
                                                (selected as { videoUrl?: string }).videoUrl || ''
                                              }
                                              onChange={(e) =>
                                                updateBlock(selected.id, {
                                                  videoUrl: e.target.value,
                                                } as Partial<LandingPageBlock>)
                                              }
                                              placeholder="https://www.youtube.com/embed/…"
                                            />
                                            {selected.type === 'Video' &&
                                            ['restaurant-menu-v2', 'local-service-v2'].includes(
                                              spec.meta?.rendererVersion || '',
                                            ) ? (
                                              <LandingPageImageField
                                                pageId={pageId}
                                                label="Ảnh bìa khi chưa có video"
                                                imageUrl={selected.posterUrl}
                                                imageStyle={
                                                  selected.style?.posterImageStyle as
                                                    | import('@marketingspa/shared').LandingPageImageStyle
                                                    | undefined
                                                }
                                                onChange={({ imageUrl, imageStyle }) =>
                                                  updateBlock(selected.id, {
                                                    posterUrl: imageUrl,
                                                    style: {
                                                      ...selected.style,
                                                      posterImageStyle: imageStyle,
                                                    },
                                                  } as Partial<LandingPageBlock>)
                                                }
                                              />
                                            ) : null}
                                          </div>
                                        ) : null}

                                        {ctx.kind === 'section' &&
                                        selected.type === 'Pricing' &&
                                        'plans' in selected ? (
                                          <div
                                            className="space-y-2 rounded border border-white/10 p-2"
                                            data-lp-pricing-inspector
                                          >
                                            <div className="text-[10px] font-semibold uppercase opacity-60">
                                              Gói giá
                                            </div>
                                            <p className="text-[10px] opacity-45">
                                              Double-click tên / giá / nút trên canvas. Dùng tab
                                              Thiết kế cho nền &amp; khoảng cách.
                                            </p>
                                            {(
                                              (
                                                selected as {
                                                  plans?: Array<{ id: string; name?: string }>;
                                                }
                                              ).plans || []
                                            ).map((plan, i) => (
                                              <div
                                                key={plan.id}
                                                className="rounded border border-white/5 px-2 py-1.5 text-[11px] text-white/70"
                                              >
                                                Gói {i + 1}: {plan.name || '(chưa đặt tên)'}
                                              </div>
                                            ))}
                                          </div>
                                        ) : null}
                                      </div>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          ) : null}

                          {!rowSelection &&
                          !htmlInspectorActive &&
                          !isButtonInspector &&
                          !isIconInspector &&
                          (!useInspectorRail ||
                            (inspectorRailSurface !== 'page-theme' &&
                              inspectorRailSurface !== 'page-settings' &&
                              inspectorRailSurface !== 'add-components')) &&
                          inspectorTab === 'design' ? (
                            <LandingPageInspectorDesignTab
                              selected={selected}
                              selectedElement={selectedElement}
                              selectedField={primaryTarget?.field}
                              viewport={viewport}
                              resolvedFreeLayout={resolvedSelectedFreeLayout}
                              onPatchFreeLayout={
                                selected
                                  ? (layout) => patchBlockFreeLayoutForViewport(selected.id, layout)
                                  : undefined
                              }
                              textField={inspectorTextFieldKey(
                                selectedElement,
                                primaryTarget?.field,
                              )}
                              textStyle={(() => {
                                const field = inspectorTextFieldKey(
                                  selectedElement,
                                  primaryTarget?.field,
                                );
                                if (!selected || !field) return null;
                                const map =
                                  (
                                    spec.meta as
                                      | {
                                          inlineTextStyles?: Record<
                                            string,
                                            import('./landing-page-canvas-ux').LandingPageInlineTextStyle
                                          >;
                                        }
                                      | undefined
                                  )?.inlineTextStyles || {};
                                return map[`${selected.id}::${field}`] || null;
                              })()}
                              themePrimary={spec.themeTokens.primary}
                              onUpdateBlock={updateBlock}
                              onPatchTextStyle={(patch) => {
                                const field = inspectorTextFieldKey(
                                  selectedElement,
                                  primaryTarget?.field,
                                );
                                if (!selected || !field) return;
                                canvasActionRef.current.patchInlineTextStyle(
                                  selected.id,
                                  field,
                                  patch,
                                );
                              }}
                              onThemePrimary={(color) =>
                                pushHistory(
                                  sanitizeLandingPageDraftSpec({
                                    ...spec,
                                    themeTokens: {
                                      ...spec.themeTokens,
                                      primary: color,
                                      button: color,
                                    },
                                    meta: {
                                      ...spec.meta,
                                      themePreset: 'custom',
                                      themeUserLocked: true,
                                    },
                                  }),
                                )
                              }
                              onPickBackgroundImage={() => {
                                if (!selected) return;
                                selectCanvas({
                                  blockId: selected.id,
                                  element: 'section-background',
                                });
                                setMediaOpen(true);
                              }}
                              onPickTextBoxMedia={() => {
                                if (
                                  selected &&
                                  !primaryTarget?.field &&
                                  typeof selectedElement === 'string' &&
                                  selectedElement.startsWith('item:') &&
                                  !selectedElement.startsWith('item:trust-icon-')
                                ) {
                                  const blockId = selected.id;
                                  const itemId = selectedElement.slice('item:'.length);
                                  textBoxMediaRef.current = (url) => {
                                    const current = specRef.current.blocks.find(
                                      (b) => b.id === blockId,
                                    );
                                    if (!current) return;
                                    const prev = readBlockItemBox(current, itemId) || {};
                                    updateBlock(
                                      blockId,
                                      withLpItemBox(current, itemId, {
                                        ...prev,
                                        mediaOn: true,
                                        mediaUrl: url,
                                      }),
                                    );
                                  };
                                  setMediaOpen(true);
                                  return;
                                }
                                const field = inspectorTextFieldKey(
                                  selectedElement,
                                  primaryTarget?.field,
                                );
                                if (!selected || !field) return;
                                const blockId = selected.id;
                                textBoxMediaRef.current = (url) => {
                                  const map =
                                    (
                                      specRef.current.meta as
                                        | {
                                            inlineTextStyles?: Record<
                                              string,
                                              import('./landing-page-canvas-ux').LandingPageInlineTextStyle
                                            >;
                                          }
                                        | undefined
                                    )?.inlineTextStyles || {};
                                  const prev = map[`${blockId}::${field}`]?.box || {};
                                  canvasActionRef.current.patchInlineTextStyle(blockId, field, {
                                    box: { ...prev, mediaOn: true, mediaUrl: url },
                                  });
                                };
                                setMediaOpen(true);
                              }}
                              hidePageTheme={useInspectorRail}
                              hideElementCustomCss={useInspectorRail}
                            />
                          ) : null}

                          {!rowSelection &&
                          !htmlInspectorActive &&
                          !isButtonInspector &&
                          !isIconInspector &&
                          (!useInspectorRail ||
                            (inspectorRailSurface !== 'page-theme' &&
                              inspectorRailSurface !== 'page-settings' &&
                              inspectorRailSurface !== 'add-components')) &&
                          inspectorTab === 'advanced' ? (
                            <div
                              className="space-y-2"
                              data-lp-inspector-advanced
                              data-lp-advanced-accordions="1"
                            >
                              {selected && useInspectorRail ? (
                                <InspectorAccordion
                                  title="Khóa &amp; hiển thị"
                                  data-lp="advanced-visibility"
                                  defaultOpen
                                >
                                  <div className="space-y-2" data-lp-inspector-visibility-controls>
                                    {(() => {
                                      const ctx = resolveInspectorContext(
                                        selected,
                                        selectedElement,
                                        primaryTarget?.field,
                                      );
                                      const field = inspectorTextFieldKey(
                                        selectedElement,
                                        primaryTarget?.field,
                                      );
                                      const hiddenKey = field
                                        ? elementStyleKey(selected.id, field)
                                        : null;
                                      const isTextHidden =
                                        hiddenKey &&
                                        Boolean(
                                          (
                                            spec.meta as
                                              | { elementHidden?: Record<string, boolean> }
                                              | undefined
                                          )?.elementHidden?.[hiddenKey],
                                        );
                                      const isTextLocked =
                                        hiddenKey &&
                                        (isSectionLocked(selected.id) ||
                                          Boolean(
                                            (
                                              spec.meta as
                                                | { elementLocked?: Record<string, boolean> }
                                                | undefined
                                            )?.elementLocked?.[hiddenKey],
                                          ));
                                      return (
                                        <>
                                          {ctx.kind === 'section' ||
                                          ctx.kind === 'form' ||
                                          ctx.kind === 'video' ||
                                          ctx.kind === 'countdown' ? (
                                            <label className="flex items-center gap-2 text-xs">
                                              <input
                                                type="checkbox"
                                                checked={selected.enabled}
                                                onChange={(e) =>
                                                  updateBlock(selected.id, {
                                                    enabled: e.target.checked,
                                                  })
                                                }
                                              />
                                              Hiện section trên canvas
                                            </label>
                                          ) : null}
                                          {field ? (
                                            <div className="flex flex-wrap gap-1.5">
                                              <button
                                                type="button"
                                                disabled={isSectionLocked(selected.id)}
                                                className="rounded border border-white/10 px-2 py-1 text-[11px] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                                                onClick={() =>
                                                  canvasActionRef.current.toggleElementHidden(
                                                    selected.id,
                                                    field,
                                                  )
                                                }
                                              >
                                                {isTextHidden ? 'Hiện phần tử' : 'Ẩn phần tử'}
                                              </button>
                                              <button
                                                type="button"
                                                className="rounded border border-white/10 px-2 py-1 text-[11px] hover:bg-white/5"
                                                onClick={() =>
                                                  canvasActionRef.current.toggleElementLock(
                                                    selected.id,
                                                    field,
                                                  )
                                                }
                                              >
                                                {isTextLocked ? 'Mở khóa' : 'Khóa chỉnh sửa'}
                                              </button>
                                            </div>
                                          ) : (
                                            <p className="text-[10px] opacity-40">
                                              Chọn text / button trên canvas để ẩn hoặc khóa phần
                                              tử.
                                            </p>
                                          )}
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <button
                                              type="button"
                                              className="rounded border border-white/10 px-2 py-1 text-[11px] hover:bg-white/5"
                                              onClick={() => toggleBlockLock(selected.id)}
                                            >
                                              {selected.locked ? 'Mở khóa section' : 'Khóa section'}
                                            </button>
                                          </div>
                                          {selected.locked ? (
                                            <p className="text-[10px] text-amber-200/80">
                                              Section đang khóa — mở khóa để chỉnh sửa.
                                            </p>
                                          ) : null}
                                        </>
                                      );
                                    })()}
                                  </div>
                                </InspectorAccordion>
                              ) : null}
                              <InspectorAccordion
                                title="Responsive"
                                data-lp="advanced-responsive"
                                defaultOpen={false}
                              >
                                {selected ? (
                                  <LandingPageInspectorResponsiveVisibility
                                    block={selected}
                                    activeViewport={viewport}
                                    onUpdateBlock={updateBlock}
                                  />
                                ) : (
                                  <p className="text-[10px] opacity-40">
                                    Chọn section để chỉnh responsive riêng.
                                  </p>
                                )}
                              </InspectorAccordion>

                              <InspectorAccordion
                                title="Vị trí nâng cao (Kỹ thuật)"
                                data-lp="advanced-position"
                                defaultOpen={false}
                              >
                                {selected ? (
                                  <div className="space-y-2" data-lp-advanced-free-layout>
                                    <p className="rounded border border-amber-400/30 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-100/90">
                                      Lưu ý: Chế độ tọa độ tự do X/Y chỉ dành cho người rành bố cục
                                      — chỉnh sai có thể lệch trên Mobile.
                                    </p>
                                    <p className="text-[10px] opacity-50">
                                      Viewport:{' '}
                                      <strong className="text-white/75">{viewport}</strong> — toạ
                                      độ/rotate lưu theo breakpoint đang xem.
                                    </p>
                                    {selected.locked ? (
                                      <p
                                        className="text-[10px] text-amber-200/80"
                                        data-lp-section-locked-hint
                                      >
                                        Section đang khóa — mở khóa để chỉnh vị trí.
                                      </p>
                                    ) : null}
                                    <label className="flex items-center gap-2 text-xs">
                                      <input
                                        type="checkbox"
                                        disabled={selected.locked === true}
                                        checked={selected.positionMode === 'free'}
                                        onChange={(e) => {
                                          if (selected.locked) return;
                                          if (e.target.checked) {
                                            const prev = selected.freeLayout;
                                            const { x, y, width, height } = measureFreeToggleLayout(
                                              selected.id,
                                              prev,
                                            );
                                            updateBlock(selected.id, {
                                              positionMode: 'free',
                                              freeLayout: clampAbsoluteFreeLayout({
                                                x,
                                                y,
                                                ...(width ? { width } : {}),
                                                height,
                                                reserveHeight: height,
                                                ...(prev?.rotate != null
                                                  ? { rotate: prev.rotate }
                                                  : {}),
                                              }),
                                            } as Partial<LandingPageBlock>);
                                          } else {
                                            updateBlock(selected.id, {
                                              positionMode: 'flow',
                                            } as Partial<LandingPageBlock>);
                                          }
                                        }}
                                      />
                                      Free position (kéo tự do)
                                    </label>
                                    {selected.positionMode === 'free' &&
                                    resolvedSelectedFreeLayout ? (
                                      <>
                                        <div className="grid grid-cols-2 gap-2">
                                          {(
                                            [
                                              ['x', 'X'],
                                              ['y', 'Y'],
                                              ['width', 'W'],
                                              ['height', 'H'],
                                              ['rotate', 'Rotate°'],
                                            ] as const
                                          ).map(([key, label]) => (
                                            <label key={key} className="text-[11px]">
                                              <span className="mb-0.5 block opacity-50">
                                                {label}
                                              </span>
                                              <Input
                                                type="number"
                                                className="h-8 text-xs"
                                                disabled={selected.locked === true}
                                                value={
                                                  typeof resolvedSelectedFreeLayout[key] ===
                                                  'number'
                                                    ? resolvedSelectedFreeLayout[key]
                                                    : ''
                                                }
                                                onChange={(e) => {
                                                  if (selected.locked) return;
                                                  const n =
                                                    e.target.value === ''
                                                      ? undefined
                                                      : Number(e.target.value);
                                                  const base =
                                                    resolvedSelectedFreeLayout ||
                                                    ({ x: 0, y: 0 } as LandingPageFreeLayout);
                                                  const nextLayout = patchAbsoluteFreeLayoutField(
                                                    base,
                                                    key,
                                                    Number.isFinite(n as number)
                                                      ? (n as number)
                                                      : undefined,
                                                  );
                                                  patchBlockFreeLayoutForViewport(
                                                    selected.id,
                                                    nextLayout,
                                                  );
                                                }}
                                              />
                                            </label>
                                          ))}
                                        </div>
                                        <button
                                          type="button"
                                          className="w-full rounded border border-white/15 px-2 py-1.5 text-[11px] hover:bg-white/5"
                                          data-lp-reset-rotate
                                          disabled={selected.locked === true}
                                          onClick={() => {
                                            if (selected.locked) return;
                                            const base =
                                              resolvedSelectedFreeLayout ||
                                              ({ x: 0, y: 0 } as LandingPageFreeLayout);
                                            patchBlockFreeLayoutForViewport(
                                              selected.id,
                                              patchAbsoluteFreeLayoutField(
                                                base,
                                                'rotate',
                                                undefined,
                                              ),
                                            );
                                          }}
                                        >
                                          Reset góc xoay (0°)
                                        </button>
                                      </>
                                    ) : (
                                      <p className="text-[10px] opacity-40">
                                        Bật Free hoặc kéo trên canvas để ghi toạ độ. Trang cũ giữ
                                        flow.
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-[10px] opacity-40">
                                    Chọn section để chỉnh vị trí.
                                  </p>
                                )}
                              </InspectorAccordion>

                              <InspectorAccordion
                                title="Class / CSS tùy chỉnh"
                                data-lp="advanced-custom-css"
                                defaultOpen={false}
                              >
                                {selected ? (
                                  <CustomCssPanel
                                    blockId={selected.id}
                                    selectedElement={selectedElement}
                                    style={{
                                      ...((selected.style || {}) as Record<string, unknown>),
                                    }}
                                    onPatchStyle={(nextStyle) => {
                                      updateBlock(selected.id, {
                                        style: nextStyle,
                                      } as Partial<LandingPageBlock>);
                                    }}
                                    bare
                                  />
                                ) : (
                                  <p className="text-[10px] opacity-40">
                                    Chọn section để gắn class / CSS.
                                  </p>
                                )}
                              </InspectorAccordion>

                              <button
                                type="button"
                                data-lp-advanced-goto-page-settings="1"
                                onClick={() => setInspectorRailSurface('page-settings')}
                                className="flex w-full items-center justify-between gap-2 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-2 text-left text-xs text-emerald-100 transition hover:bg-emerald-500/25"
                              >
                                <span>
                                  Tìm <strong>Liên hệ nổi · Chatbot · SEO · Tracking</strong>?
                                </span>
                                <span className="shrink-0 font-semibold text-emerald-300">
                                  Mở Trang →
                                </span>
                              </button>

                              <p className="text-[11px] text-white/60">
                                Nút <strong>✨ Tạo nội dung cho mẫu bằng AI</strong> &amp; Page
                                Doctor nằm ở thanh công cụ phía trên — không tự ghi đè khi chưa bấm
                                Áp dụng.
                              </p>
                            </div>
                          ) : null}

                          {page.publicUrl || page.publicPath ? (
                            <a
                              className="block text-xs underline opacity-80"
                              href={page.publicUrl || page.publicPath}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Public: {page.publicUrl || page.publicPath}
                            </a>
                          ) : null}
                        </>
                      )}
                    </div>
                  </aside>
                </div>,
                actionBarMounted && inspectorDesktop
                  ? document.body
                  : (dockedInspectorHost as HTMLElement),
              )
            : null}
        </div>
      ) : null}
      <Dialog.Root
        open={!inspectorDesktop && inspectorPanelOpen && !fullscreenPreview}
        onOpenChange={setInspectorPanelOpen}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[54] bg-black/40" />
          <Dialog.Content
            className="fixed inset-x-2 bottom-2 z-[55] h-[min(75dvh,40rem)] max-h-[calc(100dvh-1rem)] rounded-xl bg-[#0A3D30] text-white shadow-2xl outline-none sm:left-auto sm:top-2 sm:h-auto sm:w-[360px]"
            data-lp-inspector-drawer="1"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              document
                .querySelector<HTMLButtonElement>('[data-lp-toolbar-btn="inspector"]')
                ?.focus({ preventScroll: true });
            }}
            aria-describedby={undefined}
          >
            <Dialog.Title className="sr-only">Bảng thuộc tính Landing Page Builder</Dialog.Title>
            <div ref={setDockedInspectorHost} className="h-full min-h-0 min-w-0" />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
