'use client';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Sparkles, Plus, X, ArrowRight, Copy, Save, Send, Check } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatMutationError } from '@/lib/format-mutation-error';
import { buildLiveAiPayload, sendToAutoPost } from '@/lib/auto-post-ai-marketing-bridge';
import type {
  StudioInput,
  StudioAsset,
  StudioCheck,
  StudioFinding,
  StudioVariant,
} from '@/types/content-ads-studio';
import {
  emptyStudioInput,
  studioCheck,
  studioOptimize,
  studioRequest,
  studioUpload,
  STUDIO_STATUS,
} from './studio-client';
import styles from './content-ads-studio.module.css';
import { useWorkspaceDock, useWorkspaceDockTracker } from '@/providers/workspace-dock-provider';
import {
  clampPreviewText,
  clearScopedDraft,
  readScopedDraft,
  writeScopedDraft,
} from '@/lib/workspace-draft-dock';

const terminal = (a: StudioAsset) => ['complete', 'partial', 'failed'].includes(a.state);
const fieldLabel: Record<string, string> = {
  headline: 'Tiêu đề',
  primaryText: 'Nội dung',
  description: 'Mô tả',
  cta: 'Kêu gọi hành động',
  productService: 'Sản phẩm',
  image: 'Hình ảnh / chữ trên ảnh',
  transcript: 'Âm thanh / transcript',
  landing: 'Trang đích',
};
const fullText = (p: Pick<StudioInput, 'headline' | 'primaryText' | 'cta'>) =>
  [p.headline, p.primaryText, p.cta].filter(Boolean).join('\n\n');
const localDate = (iso?: string) =>
  iso ? new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 10) : '';
const canRewriteFinding = (f: StudioFinding) =>
  f.remediation?.kind !== 'landing' &&
  ['headline', 'primaryText', 'cta'].includes(f.evidence.field) &&
  f.evidence.start !== undefined &&
  f.evidence.end !== undefined;
type Capability = { aiConfigured: boolean; audioCreditPerMinute: number; retentionHours: number };
type DraftProposal = { base: StudioInput; variants: StudioVariant[]; source: 'ai' | 'template' };

export function ContentAdsStudio() {
  const router = useRouter();
  const workspaceDock = useWorkspaceDock();
  const adsDraftScope = workspaceDock?.scopeKey ?? null;
  const [sessionEdited, setSessionEdited] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [stage, setStage] = useState<'input' | 'issues' | 'review'>('input');
  const panelId = useId();
  const anchor = useRef<HTMLDivElement>(null),
    workspace = useRef<HTMLDivElement>(null),
    inputScroll = useRef<HTMLDivElement>(null),
    resultsScroll = useRef<HTMLDivElement>(null),
    dock = useRef<HTMLElement>(null),
    moreMenu = useRef<HTMLDetailsElement>(null),
    toolsDetails = useRef<HTMLDetailsElement>(null),
    scopeDialog = useRef<HTMLDialogElement>(null);
  const [dialogKind, setDialogKind] = useState<'policy' | 'message'>('policy');
  const [dockHeight, setDockHeight] = useState(92),
    [layout, setLayout] = useState({ left: 0, width: 0, top: 0, viewport: 0 });
  const root = useRef<HTMLElement>(null);
  function navigate(next: 'input' | 'issues' | 'review') {
    setStage(next);
    if (next === 'input')
      setTimeout(() => {
        inputScroll.current?.scrollTo({ top: 0 });
        root.current
          ?.querySelector<HTMLTextAreaElement>('[data-studio-field=primaryText]')
          ?.focus({ preventScroll: true });
      }, 0);
    else resultsScroll.current?.scrollTo({ top: 0 });
  }
  function locate(f: StudioFinding) {
    navigate('input');
    setTimeout(() => {
      const control = root.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        `[data-studio-field="${f.evidence.field}"]`,
      );
      if (!control) return;
      control.closest('details')?.setAttribute('open', '');
      control.focus({ preventScroll: true });
      const scroller = inputScroll.current;
      if (scroller)
        scroller.scrollTo({
          top:
            scroller.scrollTop +
            control.getBoundingClientRect().top -
            scroller.getBoundingClientRect().top -
            scroller.clientHeight / 3,
          behavior: 'smooth',
        });
      if (f.evidence.start !== undefined)
        control.setSelectionRange(f.evidence.start, f.evidence.end ?? f.evidence.start);
    }, 0);
  }
  const [input, setInput] = useState<StudioInput>(emptyStudioInput),
    [assets, setAssets] = useState<StudioAsset[]>([]),
    [capability, setCapability] = useState<Capability | null>(null);
  const [busy, setBusy] = useState(''),
    [proposalMessage, setProposalMessage] = useState(''),
    [message, setMessage] = useState(''),
    [sourceTab, setSourceTab] = useState<'text' | 'url'>('text'),
    [url, setUrl] = useState('');
  const [result, setResult] = useState<StudioCheck | null>(null),
    [checkedInput, setCheckedInput] = useState(''),
    [selected, setSelected] = useState<string[]>([]);
  const [proposal, setProposal] = useState<DraftProposal | null>(null),
    [variantIndex, setVariantIndex] = useState(0),
    [creative, setCreative] = useState<{ hooks: string[]; ctas: string[]; source: string } | null>(
      null,
    );
  const [audioConsent, setAudioConsent] = useState(false),
    [showCompare, setShowCompare] = useState(false),
    [versions, setVersions] = useState<Array<{ id: string; title: string }>>([]);
  const [appliedRecovery, setAppliedRecovery] = useState<{
      base: StudioInput;
      applied: string;
    } | null>(null),
    [recheckFailed, setRecheckFailed] = useState(false);
  const urls = useRef(new Map<string, string>()),
    inFlight = useRef(false),
    latest = useRef(input),
    importField = useRef<HTMLInputElement>(null),
    offerDetails = useRef<HTMLDetailsElement>(null);
  latest.current = input;
  const payload = { ...input, assetIds: assets.map((a) => a.id) };
  const fingerprint = JSON.stringify(payload),
    stale = Boolean(result && checkedInput !== fingerprint);
  const processing = assets.some((a) => !terminal(a));
  const patch = (p: Partial<StudioInput>) => {
    setSessionEdited(true);
    setInput((old) => ({ ...old, ...p }));
  };
  const patchOffer = (p: Partial<StudioInput['offer']>) => {
    setSessionEdited(true);
    setInput((old) => ({ ...old, offer: { ...old.offer, ...p, confirmed: p.confirmed === true } }));
  };

  useEffect(() => {
    if (!adsDraftScope || draftHydrated) return;
    const savedDraft = readScopedDraft<{ input?: StudioInput; edited?: boolean }>(
      adsDraftScope,
      'content-ads-studio',
    );
    if (savedDraft?.input) {
      setInput(savedDraft.input);
      if (savedDraft.edited) setSessionEdited(true);
    }
    setDraftHydrated(true);
  }, [adsDraftScope, draftHydrated]);

  useEffect(() => {
    if (!adsDraftScope || !draftHydrated) return;
    const hasContent = Boolean(
      input.headline.trim() ||
      input.primaryText.trim() ||
      input.cta.trim() ||
      input.productService.trim(),
    );
    const t = window.setTimeout(() => {
      if (!hasContent) {
        clearScopedDraft(adsDraftScope, 'content-ads-studio');
      } else {
        writeScopedDraft(adsDraftScope, 'content-ads-studio', {
          input,
          edited: sessionEdited,
        });
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [adsDraftScope, draftHydrated, input, sessionEdited]);

  useWorkspaceDockTracker({
    tabKey: 'content-marketing',
    subLabel: 'Kiểm tra Content Ads',
    resumeHref: '/content?tab=create&section=facebook-check',
    previewTitle: input.headline || input.productService || 'Kiểm tra Content Ads',
    previewSummary: clampPreviewText(input.primaryText || input.description || input.cta, 220),
    previewFields: [
      {
        label: 'Giai đoạn',
        value: stage === 'issues' ? 'Rà lỗi' : stage === 'review' ? 'Bản sửa' : 'Nhập bài',
      },
      { label: 'Lỗi phát hiện', value: result ? String(result.findings.length) : 'Chưa kiểm' },
    ],
    progressLabel: result ? 'Đã kiểm tra nháp' : 'Đang nhập bài Ads',
    dirty: sessionEdited,
    enabled: Boolean(adsDraftScope ? draftHydrated : true),
    suppressAutoClear: true,
  });
  function openLanding(f: StudioFinding) {
    if (!input.landingUrl.trim()) {
      const candidate = f.evidence.quote.match(/https?:\/\/[^\s<>"']+/i)?.[0];
      if (candidate) {
        try {
          const url = new URL(candidate);
          if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password)
            patch({ landingUrl: url.href, landingText: '', landingState: 'not_provided' });
        } catch {
          // Leave the field empty for the user when the quoted URL is not valid.
        }
      }
    }
    navigate('input');
    setTimeout(() => {
      const control = root.current?.querySelector<HTMLInputElement>(
        '[data-studio-field="landingUrl"]',
      );
      if (!control) return;
      control.closest('details')?.setAttribute('open', '');
      control.focus({ preventScroll: true });
      const scroller = inputScroll.current;
      if (scroller)
        scroller.scrollTo({
          top:
            scroller.scrollTop +
            control.getBoundingClientRect().top -
            scroller.getBoundingClientRect().top -
            60,
        });
    }, 0);
    setMessage(
      'Kiểm tra URL trang đích bên trái, rồi bấm “Kiểm tra nội dung” hoặc “Kiểm tra lại”. Bài gốc chưa thay đổi.',
    );
  }
  useEffect(() => {
    let active = true;
    studioRequest<Capability>('/capabilities')
      .then((v) => {
        if (active) setCapability(v);
      })
      .catch(() => {
        if (active)
          setMessage('Chưa kết nối được Content Ads Studio. Hãy kiểm tra API rồi thử lại.');
      });
    return () => {
      active = false;
      for (const u of urls.current.values()) URL.revokeObjectURL(u);
      urls.current.clear();
    };
  }, []);
  const pollingKey = assets
    .filter((a) => !terminal(a))
    .map((a) => a.id)
    .join(',');
  useEffect(() => {
    if (!pollingKey) return;
    let active = true,
      pending = false;
    const poll = async () => {
      if (pending) return;
      pending = true;
      try {
        const updated = await Promise.all(
          pollingKey.split(',').map((id) => studioRequest<StudioAsset>('/assets/' + id)),
        );
        if (active) setAssets((prev) => prev.map((a) => updated.find((v) => v.id === a.id) || a));
      } catch {
        if (active) setMessage('Chưa cập nhật được tiến trình tệp; hệ thống sẽ thử lại.');
      } finally {
        pending = false;
      }
    };
    const timer = setInterval(() => void poll(), 1500);
    void poll();
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pollingKey]);
  async function run(label: string, fn: () => Promise<void>) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(label);
    setMessage('');
    try {
      await fn();
      return true;
    } catch (e) {
      const reason = formatMutationError(e) || 'Không thực hiện được thao tác.';
      if (label === 'optimize') {
        setProposalMessage(reason);
        setMessage('Chưa có bản sửa hợp lệ. Xem lý do tại “Bản sửa đề xuất”.');
      } else setMessage(reason);
      return false;
    } finally {
      inFlight.current = false;
      setBusy('');
    }
  }
  function makeProposal(variant: StudioVariant) {
    setProposal({ base: structuredClone(payload), variants: [variant], source: 'ai' });
    setVariantIndex(0);
    setShowCompare(true);
    navigate('review');
  }
  async function check(next: StudioInput = payload) {
    const ok = await run('check', async () => {
      const captured = JSON.stringify(next),
        r = await studioCheck(next);
      setResult(r);
      setCheckedInput(captured);
      setSelected([]);
      setRecheckFailed(false);

      navigate('issues');
      setMessage(
        r.coverageComplete
          ? 'Đã kiểm tra trong phạm vi được hiển thị bên dưới.'
          : 'Kết quả còn phần chưa kiểm tra đầy đủ. Xem trạng thái từng phần.',
      );
    });
    return ok;
  }
  async function upload(files: FileList | File[] | null) {
    if (!files?.length || busy) return;
    await run('upload', async () => {
      const list = Array.from(files);
      if (list.length + assets.length > 6) throw new Error('Mỗi lần kiểm tra tối đa 6 ảnh/video.');
      for (const file of list) {
        if (file.size > (file.type.startsWith('image/') ? 10 : 25) * 1024 * 1024)
          throw new Error('Giới hạn ảnh 10 MB, video 25 MB.');
        const asset = await studioUpload(file, audioConsent);
        if (!urls.current.has(asset.id)) urls.current.set(asset.id, URL.createObjectURL(file));
        setAssets((prev) => (prev.some((a) => a.id === asset.id) ? prev : [...prev, asset]));
      }
      setMessage('Đã nhận tệp. Tiến trình phân tích hiển thị trên từng tệp.');
    });
  }
  async function importUrl() {
    await run('import', async () => {
      const r = await apiClient<{
        headline?: string;
        primaryText?: string;
        sourceType: string;
        finalUrl?: string;
        url: string;
        warnings: string[];
        insufficientData: boolean;
      }>('/content-marketing/facebook-policy/import-url', {
        method: 'POST',
        body: JSON.stringify({ url: url.trim() }),
      });
      if (r.insufficientData || !r.primaryText?.trim())
        throw new Error(
          r.warnings.join(' ') || 'Chưa lấy được nội dung; bạn có thể nhập thủ công.',
        );
      patch({
        headline: r.headline || input.headline,
        primaryText: r.primaryText,
        source: {
          url: url.trim(),
          finalUrl: r.finalUrl || r.url,
          kind:
            r.sourceType === 'facebook_video' || r.sourceType === 'facebook_reel'
              ? r.sourceType
              : r.sourceType.startsWith('facebook_')
                ? 'facebook_post'
                : 'website',
          scope: 'full_post',
          mediaAssetIds: [],
        },
        ...(['website', 'landing_page'].includes(r.sourceType)
          ? { landingUrl: r.finalUrl || r.url, landingText: r.primaryText }
          : {}),
      });
      setSourceTab('text');
      setMessage('Đã lấy nội dung. Hãy kiểm tra lại trước khi sử dụng. ' + r.warnings.join(' '));
    });
  }
  async function optimize(
    action: 'rewrite' | 'optimize',
    scope: 'all' | 'headline' | 'primaryText' | 'cta' | 'selected' = 'all',
  ) {
    await run('optimize', async () => {
      setProposal(null);
      setShowCompare(false);
      setProposalMessage('');
      navigate('review');
      const captured = structuredClone(payload),
        r = await studioOptimize(
          captured,
          action,
          scope,
          scope === 'selected' ? selected : undefined,
          result && !stale ? result.id : undefined,
        );
      if (!r.variants.length) {
        setProposalMessage(r.warnings.join(' ') || 'AI chưa tạo được bản sửa hợp lệ.');
        setMessage('Chưa có bản sửa hợp lệ. Xem lý do tại “Bản sửa đề xuất”.');
        if (/ưu đãi/i.test(r.warnings.join(' '))) offerDetails.current?.setAttribute('open', '');
        return;
      }
      setProposal({ base: captured, variants: r.variants, source: r.source });
      setVariantIndex(0);
      setShowCompare(true);
      navigate('review');
      setMessage(
        r.warnings.join(' ') || 'Đã tạo bản đề xuất. So sánh và xác nhận trước khi áp dụng.',
      );
    });
  }
  async function createCreative() {
    await run('creative', async () => {
      const r = await studioRequest<{
        hooks: string[];
        ctas: string[];
        source: string;
        warnings: string[];
      }>('/creative', { input: payload });
      setCreative(r);
      setMessage(
        r.warnings.join(' ') || 'Đã tạo 5 mở đầu và 3 lời kêu gọi hành động để bạn lựa chọn.',
      );
    });
  }
  function chooseText(kind: 'hook' | 'cta', text: string) {
    const v: StudioVariant = {
      id: 'choice',
      label: kind === 'hook' ? 'Mở đầu đã chọn' : 'CTA đã chọn',
      headline: input.headline,
      primaryText: input.primaryText,
      cta: input.cta,
    };
    if (kind === 'hook') {
      const lines = input.primaryText.split('\n');
      v.primaryText = [text, ...lines.slice(1)].join('\n');
    } else v.cta = text;
    makeProposal(v);
  }
  async function applyProposal() {
    if (!proposal) return;
    const v = proposal.variants[variantIndex];
    if (!v) return;
    if (JSON.stringify(proposal.base) !== fingerprint) {
      setMessage('Nội dung gốc đã đổi sau khi tạo đề xuất. Hãy tạo lại để tránh ghi đè nhầm.');
      return;
    }
    const next = {
      ...proposal.base,
      headline: v.headline,
      primaryText: v.primaryText,
      cta: v.cta,
    };
    setAppliedRecovery({ base: structuredClone(proposal.base), applied: JSON.stringify(next) });
    setRecheckFailed(false);
    setInput(next);
    setProposal(null);
    setShowCompare(false);
    setCreative(null);
    navigate('issues');
    const ok = await check(next);
    if (!ok) {
      setResult(null);
      setCheckedInput('');
      setSelected([]);
      setRecheckFailed(true);
      setMessage(
        'Nội dung đã đổi — chưa kiểm tra lại thành công. Bạn có thể thử kiểm tra lại hoặc quay về bản trước.',
      );
    }
  }
  async function save() {
    await run('save', async () => {
      const v = await studioRequest<{ id: string }>('/versions', { input: payload });
      setVersions((prev) => [...prev, { id: v.id, title: 'Bản ' + (prev.length + 1) }]);
      setMessage(
        'Đã lưu bản nháp trong 24 giờ. Các phiên bản dùng để so sánh/thử nghiệm; chưa có số liệu chuyển đổi.',
      );
    });
  }
  async function restoreVersion(id: string) {
    await run('restore', async () => {
      const v = await studioRequest<{ input: StudioInput }>('/versions/' + id);
      patch(v.input);
      setAssets([]);
      setResult(null);
      setCreative(null);
      setProposal(null);
      navigate('input');
      setMessage('Đã mở bản đã lưu. Chọn lại tệp cần dùng rồi kiểm tra phiên bản này.');
    });
  }
  async function handoff(target: 'ads' | 'auto_post') {
    if (!result || stale) {
      setMessage('Kiểm tra lại phiên bản hiện tại trước khi chuyển bản nháp.');
      return;
    }
    if (
      result.coverage.source === 'text_only' &&
      !window.confirm(
        'Chỉ kiểm tra phần chữ. Ảnh và lời nói trong video bài gốc chưa được xác nhận bằng kết quả này. Tiếp tục chuyển bản nháp chữ?',
      )
    )
      return;
    if (
      assets.length &&
      !window.confirm(
        'Công cụ đích sẽ nhận nội dung nháp. Bạn cần chọn lại tệp đăng trong công cụ đó. Tiếp tục?',
      )
    )
      return;
    const confirmed =
      result.status !== 'review' ||
      window.confirm('Bạn đã xem toàn bộ cảnh báo và muốn chuyển bản nháp để tiếp tục rà soát?');
    if (!confirmed) return;
    await run('handoff', async () => {
      const r = await studioRequest<{ draftId: string }>('/handoff', {
        input: payload,
        checkId: result.id,
        target,
        confirmed,
      });
      if (target === 'ads') router.push('/ads?contentAdsDraft=' + r.draftId);
      else
        sendToAutoPost(
          router,
          buildLiveAiPayload(
            'ad',
            input.headline || input.productService || 'Bài viết',
            fullText(input),
          ),
        );
    });
  }

  useEffect(() => {
    const measure = () => {
      const r = anchor.current?.getBoundingClientRect();
      if (!r) return;
      const maxWidth = root.current ? parseFloat(getComputedStyle(root.current).maxWidth) : NaN;
      let top =
        document.querySelector('[data-app-shell-header]')?.getBoundingClientRect().bottom ?? 0;
      for (const tabs of document.querySelectorAll('[role="tablist"]')) {
        const parent = tabs.parentElement;
        if (
          parent &&
          !root.current?.contains(tabs) &&
          getComputedStyle(parent).position === 'fixed'
        )
          top = Math.max(top, parent.getBoundingClientRect().bottom);
      }
      const next = {
        viewport: window.innerWidth,
        left: Math.max(0, r.left),
        width: Math.max(
          0,
          Math.min(
            r.width,
            Number.isFinite(maxWidth) ? maxWidth : Infinity,
            window.innerWidth - Math.max(0, r.left),
          ),
        ),
        top: Math.ceil(top) + 4,
      };
      setLayout((p) =>
        p.left === next.left &&
        p.width === next.width &&
        p.top === next.top &&
        p.viewport === next.viewport
          ? p
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (anchor.current) observer.observe(anchor.current);
    if (root.current) observer.observe(root.current);
    const main = anchor.current?.closest('main');
    if (main) observer.observe(main);
    const shellHeader = document.querySelector('[data-app-shell-header]');
    if (shellHeader) observer.observe(shellHeader);
    for (const tabs of document.querySelectorAll('[role="tablist"]')) {
      const parent = tabs.parentElement;
      if (parent && !root.current?.contains(tabs) && getComputedStyle(parent).position === 'fixed')
        observer.observe(parent);
    }
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);
  const dockMounted = layout.width > 0;
  useEffect(() => {
    const node = dock.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setDockHeight(Math.ceil(node.getBoundingClientRect().height) + 8),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [dockMounted]);
  useEffect(() => {
    const close = (e: Event) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return;
      if (e.type === 'pointerdown' && moreMenu.current?.contains(e.target as Node)) return;
      moreMenu.current?.removeAttribute('open');
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  function undoApplied() {
    if (!appliedRecovery || fingerprint !== appliedRecovery.applied) return;
    setInput(structuredClone(appliedRecovery.base));
    setAppliedRecovery(null);
    setRecheckFailed(false);
    setResult(null);
    setCheckedInput('');
    setProposal(null);
    setShowCompare(false);
    setStage('input');
    setMessage(
      'Đã quay về bản trước khi áp dụng. Hãy kiểm tra nội dung này trước khi chuyển bản nháp.',
    );
  }
  function openScope(kind: 'policy' | 'message') {
    moreMenu.current?.removeAttribute('open');
    setDialogKind(kind);
    scopeDialog.current?.showModal();
  }
  const eligibleFindings: StudioFinding[] = [];
  for (const f of [...(result?.findings ?? [])]
    .filter(canRewriteFinding)
    .sort((a, b) => b.evidence.quote.length - a.evidence.quote.length)) {
    if (
      !eligibleFindings.some(
        (v) =>
          v.evidence.field === f.evidence.field &&
          v.evidence.start! < f.evidence.end! &&
          f.evidence.start! < v.evidence.end!,
      )
    )
      eligibleFindings.push(f);
  }
  function toggleFinding(f: StudioFinding) {
    setSelected((previous) =>
      previous.includes(f.id)
        ? previous.filter((id) => id !== f.id)
        : [
            ...previous.filter((id) => {
              const other = result?.findings.find((v) => v.id === id);
              return (
                !other ||
                other.evidence.field !== f.evidence.field ||
                other.evidence.end! <= f.evidence.start! ||
                f.evidence.end! <= other.evidence.start!
              );
            }),
            f.id,
          ],
    );
  }
  const canCheck =
    !busy &&
    !processing &&
    Boolean(input.primaryText.trim() || input.headline.trim() || assets.length);
  const reviewing = stage === 'review' && showCompare && Boolean(proposal);
  const reviewVisible = stage === 'review';
  const reviewState =
    busy === 'optimize'
      ? 'loading'
      : proposal
        ? 'ready'
        : proposalMessage
          ? 'unavailable'
          : 'empty';
  const proposalStale = Boolean(proposal && JSON.stringify(proposal.base) !== fingerprint);
  const canUndo = Boolean(appliedRecovery && fingerprint === appliedRecovery.applied);
  const variant = proposal?.variants[variantIndex];
  const landingFindings = result?.findings.filter((f) => f.remediation?.kind === 'landing') ?? [];
  const landingOnly = Boolean(
    result && !stale && !eligibleFindings.length && landingFindings.length,
  );
  const primaryLabel = reviewing
    ? 'Áp dụng & kiểm tra lại'
    : !result || stale || recheckFailed
      ? 'Kiểm tra nội dung'
      : landingOnly
        ? input.landingUrl.trim()
          ? 'Kiểm tra lại'
          : 'Bổ sung trang đích'
        : result.findings.length
          ? `Sửa ${selected.length} vấn đề bằng AI`
          : 'Kiểm tra lại';
  const primaryDisabled = reviewing
    ? Boolean(busy) || proposalStale
    : !result || stale || recheckFailed
      ? !canCheck
      : Boolean(busy) ||
        processing ||
        (!landingOnly && Boolean(result.findings.length) && !selected.length);
  const primaryAction = () => {
    if (reviewing) void applyProposal();
    else if (!result || stale || recheckFailed || !result.findings.length) void check();
    else if (landingOnly) {
      if (input.landingUrl.trim()) void check();
      else openLanding(landingFindings[0]!);
    } else void optimize('rewrite', 'selected');
  };
  const copyCurrent = () =>
    void run('copy', async () => {
      await navigator.clipboard.writeText(fullText(reviewing && variant ? variant : input));
      setMessage('Đã copy nội dung hiện tại.');
    });
  return (
    <div ref={anchor} className={styles.workspaceAnchor} data-studio-anchor>
      <section
        ref={root}
        className={styles.studio}
        data-content-ads-studio="1"
        data-stage={stage}
        data-compact={layout.width < 900 ? 'true' : undefined}
        data-layout={layout.width < 880 ? 'stacked' : 'columns'}
        style={
          {
            '--cas-workspace-top': `${layout.top}px`,
            '--cas-workspace-left': `${layout.left}px`,
            '--cas-workspace-width': `${layout.width}px`,
            '--cas-dock-height': `${dockHeight}px`,
          } as CSSProperties
        }
        aria-label="Content Ads Studio"
        aria-busy={Boolean(busy)}
      >
        <div className={styles.workspaceBar}>
          <header className={styles.header}>
            <div>
              <h2>Content Ads Studio</h2>
              <p>Kiểm tra nội dung, xem vấn đề và duyệt bản sửa cùng một chỗ.</p>
            </div>
            <div className={styles.modes} aria-label="Chế độ kiểm tra">
              <button
                type="button"
                aria-pressed={input.mode === 'meta_ads'}
                onClick={() => patch({ mode: 'meta_ads' })}
              >
                Quảng cáo Meta
              </button>
              <button
                type="button"
                aria-pressed={input.mode === 'facebook_post'}
                onClick={() => patch({ mode: 'facebook_post' })}
              >
                Bài đăng Facebook
              </button>
            </div>
          </header>
          <ol className={styles.steps} aria-label="Các bước">
            {(['input', 'issues', 'review'] as const).map((s, i) => (
              <li key={s}>
                <button
                  type="button"
                  aria-current={stage === s ? 'step' : undefined}
                  aria-label={`Bước ${i + 1}: ${['Nhập nội dung', 'Xem vấn đề', 'Duyệt bản sửa'][i]}`}
                  disabled={
                    Boolean(busy) ||
                    (s === 'issues' && !result && !recheckFailed) ||
                    (s === 'review' && !result && !proposal && !proposalMessage)
                  }
                  onClick={() => navigate(s)}
                >
                  <b>{i + 1}</b>
                  <span>{['Nhập nội dung', 'Xem vấn đề', 'Duyệt bản sửa'][i]}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div ref={workspace} className={styles.grid}>
          <section className={styles.panel} data-studio-input aria-label="Nội dung của bạn">
            <div className={styles.top}>
              <div>
                <h3>Nội dung của bạn</h3>
                <p className={styles.panelSubtitle}>Bài gốc được giữ để đối chiếu.</p>
              </div>
              <small>{input.primaryText.length.toLocaleString('vi-VN')} ký tự</small>
            </div>
            <div ref={inputScroll} className={styles.paneBody} data-studio-scroll="input">
              <div className={styles.tabs}>
                <button
                  type="button"
                  aria-pressed={sourceTab === 'text'}
                  onClick={() => setSourceTab('text')}
                >
                  Dán nội dung
                </button>
                <button
                  type="button"
                  aria-pressed={sourceTab === 'url'}
                  onClick={() => {
                    setSourceTab('url');
                    setTimeout(() => importField.current?.focus(), 0);
                  }}
                >
                  Lấy từ liên kết
                </button>
              </div>
              {sourceTab === 'url' && (
                <div className={styles.stack}>
                  <label>
                    <span>Liên kết bài viết hoặc trang đích</span>
                    <input
                      aria-label="Liên kết bài viết hoặc trang đích"
                      ref={importField}
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://…"
                      type="url"
                    />
                  </label>
                  <button type="button" disabled={Boolean(busy) || !url.trim()} onClick={importUrl}>
                    Lấy nội dung
                  </button>
                  <p className={styles.note}>
                    Chỉ lấy được nội dung công khai hoặc bài bạn có quyền truy cập.
                  </p>
                </div>
              )}
              <label>
                <span>Nội dung cần kiểm tra</span>
                <textarea
                  data-studio-field="primaryText"
                  aria-label="Nội dung cần kiểm tra"
                  className={styles.editor}
                  value={input.primaryText}
                  onChange={(e) => patch({ primaryText: e.target.value })}
                  placeholder="Dán bài viết của bạn vào đây. Có thể thêm ảnh hoặc video bên dưới."
                  maxLength={20000}
                />
              </label>
              {input.source && input.source.kind !== 'website' && (
                <div className={styles.notice} data-studio-source>
                  <p>Đã lấy phần chữ. Ảnh và lời nói trong video chưa được kiểm tra từ liên kết.</p>
                  <label>
                    <span>Phạm vi kiểm tra bài gốc</span>
                    <select
                      aria-label="Phạm vi kiểm tra bài gốc"
                      value={input.source.scope}
                      onChange={(e) =>
                        patch({
                          source: {
                            ...input.source!,
                            scope: e.target.value as 'full_post' | 'text_only',
                          },
                        })
                      }
                    >
                      <option value="full_post">Cả bài — cần bổ sung ảnh/video</option>
                      <option value="text_only">Chỉ kiểm tra phần chữ</option>
                    </select>
                  </label>
                  {input.source.scope === 'full_post' && assets.length > 0 && (
                    <label className={styles.checkLabel}>
                      <input
                        type="checkbox"
                        aria-label="Đã tải đầy đủ ảnh/video của bài gốc"
                        checked={assets.every((a) => input.source!.mediaAssetIds.includes(a.id))}
                        onChange={(e) =>
                          patch({
                            source: {
                              ...input.source!,
                              mediaAssetIds: e.target.checked ? assets.map((a) => a.id) : [],
                            },
                          })
                        }
                      />
                      Tôi xác nhận đã tải đầy đủ ảnh/video của bài gốc ở bên dưới.
                    </label>
                  )}
                  {input.source.scope === 'text_only' && (
                    <p>Chỉ kiểm tra phần chữ; kết quả không đại diện cho video của bài gốc.</p>
                  )}
                </div>
              )}
              <div className={styles.context}>
                <label>
                  <span>Mục tiêu</span>
                  <select
                    aria-label="Mục tiêu"
                    value={input.goal}
                    onChange={(e) => patch({ goal: e.target.value as StudioInput['goal'] })}
                  >
                    <option value="messages">Nhận tin nhắn</option>
                    <option value="appointments">Đặt lịch</option>
                    <option value="leads">Đăng ký tư vấn</option>
                    <option value="sales">Mua hàng</option>
                  </select>
                </label>
                <label>
                  <span>Sản phẩm / dịch vụ</span>
                  <input
                    aria-label="Sản phẩm / dịch vụ"
                    value={input.productService}
                    onChange={(e) => patch({ productService: e.target.value })}
                    placeholder="Tên sản phẩm hoặc dịch vụ"
                    maxLength={500}
                  />
                </label>
              </div>
              <details className={styles.audioOptions} data-studio-audio>
                <summary>
                  Âm thanh video{' '}
                  <small>
                    {capability
                      ? `${capability.audioCreditPerMinute} AI Credit/phút`
                      : 'Xem chi phí'}
                  </small>
                  <span>{audioConsent ? 'Đã bật' : 'Chưa bật'}</span>
                </summary>{' '}
                <label className={styles.checkLabel + ' ' + styles.consent}>
                  <input
                    type="checkbox"
                    checked={audioConsent}
                    onChange={(e) => setAudioConsent(e.target.checked)}
                  />
                  <span>
                    Phiên âm âm thanh khi tải video mới · {capability?.audioCreditPerMinute ?? 50}{' '}
                    AI Credit/phút, tính theo thời lượng.
                    <small className={styles.muted}>
                      {' '}
                      Video có lời nói chưa phiên âm sẽ được ghi là chưa kiểm tra đủ.
                    </small>
                  </span>
                </label>
              </details>
              <div
                className={styles.drop}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void upload(e.dataTransfer.files);
                }}
              >
                <label>
                  <span>
                    <Plus size={18} style={{ display: 'inline', verticalAlign: 'middle' }} /> Thêm
                    ảnh hoặc video
                  </span>
                  <input
                    type="file"
                    aria-label="Chọn ảnh hoặc video"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                    multiple
                    disabled={Boolean(busy)}
                    onChange={(e) => {
                      void upload(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
                <p>Tối đa 6 tệp · Ảnh 10 MB · Video 25 MB, tối đa 3 phút</p>
              </div>
              <div className={styles.assets}>
                {assets.map((a) => (
                  <div key={a.id} className={styles.asset}>
                    {urls.current.get(a.id) &&
                      (a.kind === 'image' ? (
                        <img src={urls.current.get(a.id)} alt={a.filename} />
                      ) : (
                        <video
                          src={urls.current.get(a.id)}
                          muted
                          preload="metadata"
                          aria-label={a.filename}
                        />
                      ))}
                    <div className={styles.assetInfo}>
                      <div className={styles.assetName}>{a.filename}</div>
                      <small>
                        {a.state === 'complete'
                          ? 'Đã phân tích trong phạm vi'
                          : a.state === 'partial'
                            ? 'Chưa kiểm tra đủ'
                            : a.state === 'failed'
                              ? 'Chưa xử lý được'
                              : a.state === 'queued'
                                ? 'Đang chờ'
                                : 'Đang phân tích'}
                      </small>
                      <progress
                        value={a.progress}
                        max="100"
                        aria-label={'Tiến trình ' + a.filename}
                      />
                      {a.warnings.length > 0 && (
                        <details className={styles.assetWarnings}>
                          <summary>Xem lưu ý</summary>
                          {a.warnings.map((w, i) => (
                            <p key={i}>{w}</p>
                          ))}
                        </details>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={'Bỏ tệp ' + a.filename}
                      disabled={Boolean(busy)}
                      onClick={() => {
                        setAssets((p) => p.filter((v) => v.id !== a.id));
                        const u = urls.current.get(a.id);
                        if (u) URL.revokeObjectURL(u);
                        urls.current.delete(a.id);
                      }}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
              <details className={styles.disclosure}>
                <summary>
                  Thông tin bổ sung{' '}
                  <small>
                    {input.country} · Từ {input.ageMin} tuổi
                  </small>
                </summary>
                <div className={styles.fields}>
                  <label>
                    <span>Tiêu đề</span>
                    <input
                      aria-label="Tiêu đề"
                      data-studio-field="headline"
                      value={input.headline}
                      onChange={(e) => patch({ headline: e.target.value })}
                      maxLength={1000}
                    />
                  </label>
                  <label>
                    <span>Thương hiệu</span>
                    <input
                      aria-label="Thương hiệu"
                      value={input.brandName}
                      onChange={(e) => patch({ brandName: e.target.value })}
                      maxLength={200}
                    />
                  </label>
                  <label className={styles.span}>
                    <span>Kêu gọi hành động hiện tại</span>
                    <input
                      aria-label="Kêu gọi hành động hiện tại"
                      data-studio-field="cta"
                      value={input.cta}
                      onChange={(e) => patch({ cta: e.target.value })}
                      maxLength={500}
                    />
                  </label>
                  <label className={styles.span}>
                    <span>Thông tin sản phẩm đã xác nhận</span>
                    <textarea
                      aria-label="Thông tin sản phẩm đã xác nhận"
                      rows={3}
                      value={input.facts}
                      onChange={(e) => patch({ facts: e.target.value })}
                      placeholder="Giá, công dụng có căn cứ, thông tin cần giữ…"
                      maxLength={5000}
                    />
                  </label>
                  <label>
                    <span>Khách hàng mục tiêu</span>
                    <input
                      aria-label="Khách hàng mục tiêu"
                      value={input.audience}
                      onChange={(e) => patch({ audience: e.target.value })}
                      maxLength={1000}
                    />
                  </label>
                  <label>
                    <span>Giọng văn</span>
                    <input
                      aria-label="Giọng văn"
                      value={input.tone}
                      onChange={(e) => patch({ tone: e.target.value })}
                      maxLength={100}
                    />
                  </label>
                  <label>
                    <span>Quốc gia (mã 2 chữ)</span>
                    <input
                      aria-label="Quốc gia (mã 2 chữ)"
                      value={input.country}
                      onChange={(e) => patch({ country: e.target.value.toUpperCase() })}
                      maxLength={2}
                    />
                  </label>
                  <label>
                    <span>Độ tuổi tối thiểu</span>
                    <input
                      aria-label="Độ tuổi tối thiểu"
                      type="number"
                      min={13}
                      max={65}
                      value={input.ageMin}
                      onChange={(e) => patch({ ageMin: Number(e.target.value) })}
                    />
                  </label>
                  {input.mode === 'meta_ads' && (
                    <label className={styles.span}>
                      <span>Nhóm quảng cáo đặc biệt</span>
                      <select
                        aria-label="Nhóm quảng cáo đặc biệt"
                        value={input.specialAdCategory}
                        onChange={(e) =>
                          patch({
                            specialAdCategory: e.target.value as StudioInput['specialAdCategory'],
                          })
                        }
                      >
                        <option value="NONE">Chưa xác định / Không thuộc nhóm đặc biệt</option>
                        <option value="HOUSING">Nhà ở</option>
                        <option value="EMPLOYMENT">Việc làm</option>
                        <option value="CREDIT">Tín dụng / tài chính</option>
                        <option value="SOCIAL_ISSUES_ELECTIONS_POLITICS">
                          Chính trị / bầu cử / vấn đề xã hội
                        </option>
                      </select>
                    </label>
                  )}
                  <label className={styles.span}>
                    <span>Trang đích cần kiểm tra</span>
                    <input
                      aria-label="Trang đích cần kiểm tra"
                      data-studio-field="landingUrl"
                      type="url"
                      value={input.landingUrl}
                      onChange={(e) => patch({ landingUrl: e.target.value })}
                      placeholder="https://…"
                    />
                  </label>
                </div>
              </details>
            </div>
          </section>
          <aside className={styles.panel} data-studio-results aria-label="Kết quả và trợ lý AI">
            <div className={styles.top}>
              <div>
                <h3>Kết quả &amp; bản sửa</h3>
                <p className={styles.panelSubtitle}>Xem từng vấn đề trước khi sử dụng.</p>
              </div>
              <span
                className={[
                  styles.badge,
                  result && !stale && ['high', 'prohibited'].includes(result.status)
                    ? styles.danger
                    : '',
                  result && !stale && result.status === 'no_findings' ? styles.success : '',
                ].join(' ')}
              >
                {stale
                  ? 'Đã đổi · Cần kiểm tra lại'
                  : result
                    ? result.status === 'no_findings'
                      ? 'Đã rà soát'
                      : STUDIO_STATUS[result.status]
                    : 'Chưa kiểm tra'}
              </span>
            </div>
            <div className={styles.resultTabs} role="tablist" aria-label="Kết quả kiểm tra">
              <button
                type="button"
                role="tab"
                id={panelId + '-issues-tab'}
                aria-selected={!reviewVisible}
                aria-controls={panelId + '-issues'}
                onClick={() => navigate('issues')}
              >
                Vấn đề <span>{result?.findings.length ?? 0}</span>
              </button>
              <button
                type="button"
                role="tab"
                id={panelId + '-review-tab'}
                aria-selected={reviewVisible}
                aria-label="Bản sửa đề xuất"
                aria-controls={panelId + '-review'}
                onClick={() => {
                  setShowCompare(true);
                  navigate('review');
                }}
              >
                Bản sửa đề xuất
                {busy === 'optimize' && <small> · Đang tạo</small>}
              </button>
            </div>
            <div ref={resultsScroll} className={styles.paneBody} data-studio-scroll="results">
              <div
                role="tabpanel"
                id={panelId + '-issues'}
                aria-labelledby={panelId + '-issues-tab'}
                hidden={reviewVisible}
              >
                {!result ? (
                  <p className={styles.empty}>
                    Nhập bài viết, thêm tệp nếu có, rồi bấm “Kiểm tra nội dung”. Kết quả sẽ chỉ rõ
                    vị trí cần xem lại.
                  </p>
                ) : (
                  <>
                    <div className={styles.coverage}>
                      {result.coverage.source && (
                        <span data-studio-result-scope>
                          {result.coverage.source === 'text_only'
                            ? 'Chỉ kiểm tra phần chữ'
                            : result.coverage.source === 'missing_media'
                              ? 'Ảnh/video bài gốc: chưa kiểm tra đủ'
                              : 'Media: các tệp đã xác nhận'}
                        </span>
                      )}
                      <span>Văn bản {result.coverage.text === 'complete' ? '✓' : '—'}</span>
                      <span>
                        Ảnh {result.coverage.images.done}/{result.coverage.images.total}
                      </span>
                      <span>
                        Video {result.coverage.videos.done}/{result.coverage.videos.total}
                      </span>
                      <span>AI {result.coverage.ai === 'complete' ? '✓' : 'chưa đủ'}</span>
                      {input.landingUrl && (
                        <span>
                          Trang đích {result.coverage.landing === 'complete' ? '✓' : 'chưa đủ'}
                        </span>
                      )}
                    </div>
                    {!result.coverageComplete && (
                      <div className={styles.notice}>
                        Còn phần chưa được kiểm tra đầy đủ. Không xem việc chưa phát hiện lỗi là bảo
                        đảm an toàn.
                      </div>
                    )}
                    {result.aiDiagnostic && result.coverage.ai !== 'complete' && (
                      <div className={styles.notice} role="status" data-studio-ai-diagnostic>
                        <p>{result.aiDiagnostic.message}</p>
                        <small>Mã hỗ trợ: {result.aiDiagnostic.code}</small>
                      </div>
                    )}
                    {eligibleFindings.length > 0 && (
                      <div className={styles.selection}>
                        <label className={styles.checkLabel}>
                          <input
                            type="checkbox"
                            aria-label="Chọn tất cả vấn đề văn bản"
                            checked={eligibleFindings.every((f) => selected.includes(f.id))}
                            disabled={Boolean(busy) || stale}
                            onChange={(e) =>
                              setSelected(e.target.checked ? eligibleFindings.map((f) => f.id) : [])
                            }
                          />
                          <span>Chọn tất cả vấn đề văn bản</span>
                        </label>
                        <small>
                          Đã chọn {selected.length}/{eligibleFindings.length}
                        </small>
                      </div>
                    )}
                    <div className={styles.findings}>
                      {result.findings.map((f) => (
                        <Finding
                          key={f.id}
                          finding={f}
                          result={result}
                          preview={
                            f.evidence.assetId ? urls.current.get(f.evidence.assetId) : undefined
                          }
                          selected={selected.includes(f.id)}
                          onSelect={() => toggleFinding(f)}
                          stale={stale || Boolean(busy)}
                          onLocate={() => locate(f)}
                          onLanding={() => openLanding(f)}
                        />
                      ))}
                    </div>
                    <p className={styles.note}>
                      {result.findings.length} vấn đề cần xem lại. Các cảnh báo là hỗ trợ rà soát,
                      không phải kết luận phê duyệt.
                    </p>

                    {result.findings.length === 0 && result.coverageComplete && (
                      <p className={styles.muted}>
                        Chưa phát hiện rủi ro trong phạm vi đã quét. Vẫn cần xem lại sản phẩm, bằng
                        chứng và điều kiện áp dụng.
                      </p>
                    )}
                  </>
                )}
                {recheckFailed && appliedRecovery && (
                  <div className={styles.notice} role="alert" data-studio-recheck-failed>
                    <p>
                      Nội dung đã đổi — chưa kiểm tra lại thành công. Kết quả trước không áp dụng
                      cho bản này.
                    </p>
                    <button
                      type="button"
                      disabled={Boolean(busy) || fingerprint !== appliedRecovery.applied}
                      onClick={undoApplied}
                    >
                      Quay về bản trước khi áp dụng
                    </button>
                    {fingerprint !== appliedRecovery.applied && (
                      <p>Bạn đã sửa tiếp nội dung; không tự ghi đè các chỉnh sửa mới.</p>
                    )}
                  </div>
                )}
                <details className={styles.disclosure} ref={toolsDetails} data-studio-tools>
                  <summary>Tùy chọn sửa & tối ưu</summary>
                  <div>
                    <h3>
                      <Sparkles size={21} />
                      Sửa & tối ưu bằng AI
                    </h3>
                    <p className={styles.note}>
                      Dựa trên thông tin bạn cung cấp. Mọi bản sửa cần được kiểm tra lại.
                    </p>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        disabled={Boolean(busy) || !input.primaryText.trim()}
                        onClick={() => void optimize('rewrite')}
                      >
                        Sửa bài bằng AI
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busy) || !input.primaryText.trim()}
                        onClick={() => void optimize('optimize')}
                      >
                        Tạo 3 phiên bản
                      </button>
                    </div>
                    <details className={styles.disclosure}>
                      <summary>Câu mở đầu & kêu gọi hành động</summary>
                      <div>
                        <button
                          type="button"
                          disabled={Boolean(busy) || !input.primaryText.trim()}
                          onClick={createCreative}
                        >
                          {creative ? 'Tạo lại gợi ý' : 'Tạo 5 mở đầu & 3 CTA'}
                        </button>
                        {creative && (
                          <>
                            <p className={styles.note}>
                              {creative.source === 'ai' ? 'Gợi ý từ AI' : 'Gợi ý mẫu tham khảo'}
                            </p>
                            <h4>Câu mở đầu</h4>
                            <ul className={styles.suggestions}>
                              {creative.hooks.map((s, i) => (
                                <li key={i}>
                                  <button type="button" onClick={() => chooseText('hook', s)}>
                                    {s}
                                    <ArrowRight size={14} />
                                  </button>
                                </li>
                              ))}
                            </ul>
                            <h4>Kêu gọi hành động</h4>
                            <ul className={styles.suggestions}>
                              {creative.ctas.map((s, i) => (
                                <li key={i}>
                                  <button type="button" onClick={() => chooseText('cta', s)}>
                                    {s}
                                    <ArrowRight size={14} />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                    </details>
                    <details ref={offerDetails} className={styles.disclosure}>
                      <summary>
                        Quà tặng & khuyến mãi{' '}
                        <small>{input.offer.confirmed ? 'Đã xác nhận' : 'Tùy chọn'}</small>
                      </summary>
                      <div className={styles.stack}>
                        <label>
                          <span>Loại ưu đãi</span>
                          <select
                            aria-label="Loại ưu đãi"
                            value={input.offer.type}
                            onChange={(e) =>
                              patchOffer({ type: e.target.value as StudioInput['offer']['type'] })
                            }
                          >
                            <option value="none">Không có ưu đãi</option>
                            <option value="discount">Giảm giá</option>
                            <option value="coupon">Mã giảm giá</option>
                            <option value="gift">Quà tặng</option>
                            <option value="combo">Combo</option>
                            <option value="shipping">Miễn phí vận chuyển</option>
                          </select>
                        </label>
                        {input.offer.type !== 'none' && (
                          <>
                            <label>
                              <span>Mô tả ưu đãi có thật</span>
                              <input
                                aria-label="Mô tả ưu đãi có thật"
                                value={input.offer.description}
                                onChange={(e) => patchOffer({ description: e.target.value })}
                                maxLength={1000}
                              />
                            </label>
                            <label>
                              <span>Điều kiện áp dụng</span>
                              <input
                                aria-label="Điều kiện áp dụng"
                                value={input.offer.conditions}
                                onChange={(e) => patchOffer({ conditions: e.target.value })}
                                maxLength={1000}
                              />
                            </label>
                            <div className={styles.fields}>
                              <label>
                                <span>Ngày bắt đầu (nếu có)</span>
                                <input
                                  aria-label="Ngày bắt đầu (nếu có)"
                                  type="date"
                                  value={localDate(input.offer.startsAt)}
                                  onChange={(e) =>
                                    patchOffer({
                                      startsAt: e.target.value
                                        ? new Date(e.target.value + 'T00:00:00+07:00').toISOString()
                                        : undefined,
                                    })
                                  }
                                />
                              </label>
                              <label>
                                <span>Ngày kết thúc (nếu có)</span>
                                <input
                                  aria-label="Ngày kết thúc (nếu có)"
                                  type="date"
                                  value={localDate(input.offer.endsAt)}
                                  onChange={(e) =>
                                    patchOffer({
                                      endsAt: e.target.value
                                        ? new Date(e.target.value + 'T23:59:59+07:00').toISOString()
                                        : undefined,
                                    })
                                  }
                                />
                              </label>
                              <label>
                                <span>Số lượng thật (nếu có)</span>
                                <input
                                  aria-label="Số lượng thật (nếu có)"
                                  type="number"
                                  min={1}
                                  value={input.offer.quantity || ''}
                                  onChange={(e) =>
                                    patchOffer({
                                      quantity: e.target.value ? Number(e.target.value) : undefined,
                                    })
                                  }
                                />
                              </label>
                            </div>
                            <label className={styles.checkLabel}>
                              <input
                                type="checkbox"
                                checked={input.offer.confirmed}
                                onChange={(e) => patchOffer({ confirmed: e.target.checked })}
                              />
                              <span>Tôi xác nhận ưu đãi và điều kiện trên là chính xác.</span>
                            </label>
                          </>
                        )}
                        <p className={styles.note}>
                          AI không tự tạo quà tặng, mức giảm hoặc thông tin khan hiếm.
                        </p>
                      </div>
                    </details>
                  </div>
                </details>
              </div>
              <div
                role="tabpanel"
                id={panelId + '-review'}
                aria-labelledby={panelId + '-review-tab'}
                hidden={!reviewVisible}
                aria-busy={busy === 'optimize'}
              >
                {!proposal && (
                  <div className={styles.reviewState} data-studio-review-state={reviewState}>
                    <h4>
                      {reviewState === 'loading'
                        ? 'AI đang tạo và kiểm chứng bản sửa…'
                        : proposalMessage
                          ? 'Chưa tạo được bản sửa hợp lệ'
                          : 'Chưa có bản sửa đề xuất'}
                    </h4>
                    <p>
                      {reviewState === 'loading'
                        ? 'Bạn có thể tiếp tục xem bài gốc. Hệ thống sẽ báo kết quả hoặc lỗi, tối đa 3 phút.'
                        : proposalMessage
                          ? 'Bài gốc chưa thay đổi. Bản sửa chưa đạt kiểm chứng hoặc dịch vụ AI chưa hoàn tất; hãy xem lý do trước khi thử lại.'
                          : 'Chọn vấn đề ở tab Vấn đề, rồi bấm nút sửa bằng AI ở cuối màn hình.'}
                    </p>
                    {proposalMessage && reviewState !== 'loading' && (
                      <>
                        <p className={styles.notice} role="alert">
                          {proposalMessage.startsWith('Chưa áp dụng bản AI:')
                            ? 'Yêu cầu đã kết thúc. Bản sửa vẫn còn vấn đề cần kiểm chứng; xem chi tiết bên dưới.'
                            : proposalMessage}
                        </p>
                        <details className={styles.disclosure}>
                          <summary>Chi tiết kiểm chứng</summary>
                          <p>{proposalMessage}</p>
                        </details>
                      </>
                    )}
                    {reviewState !== 'loading' && (
                      <div className={styles.actions}>
                        <button type="button" onClick={() => navigate('issues')}>
                          Chọn vấn đề cần sửa
                        </button>
                        {landingFindings.length > 0 && (
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => openLanding(landingFindings[0]!)}
                          >
                            Bổ sung trang đích
                          </button>
                        )}
                        {proposalMessage && selected.length > 0 && result && !stale && (
                          <button
                            type="button"
                            className={styles.primary}
                            disabled={Boolean(busy) || processing}
                            onClick={() => void optimize('rewrite', 'selected')}
                          >
                            Thử tạo lại bản sửa
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {proposal && variant && (
                  <div data-studio-compare className={styles.proposal}>
                    {landingFindings.length > 0 && (
                      <div className={styles.notice} data-studio-manual-warning>
                        <strong>Trang đích vẫn cần đối chiếu</strong>
                        <p>{landingFindings[0]!.remediation!.message}</p>
                        <button
                          type="button"
                          disabled={Boolean(busy)}
                          onClick={() => openLanding(landingFindings[0]!)}
                        >
                          Bổ sung trang đích
                        </button>
                      </div>
                    )}
                    <div className={styles.notice}>
                      <strong>Đề xuất chưa áp dụng</strong>
                      <p>Đối chiếu bài gốc ở cột bên trái trước khi sử dụng.</p>
                    </div>
                    <div className={styles.pills} aria-label="Phiên bản đề xuất">
                      {proposal.variants.map((v, i) => (
                        <button
                          type="button"
                          key={v.id}
                          aria-pressed={variantIndex === i}
                          onClick={() => setVariantIndex(i)}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                    <div className={styles.compare}>
                      <h4>{variant.label}</h4>
                      <pre>
                        <TextChange
                          before={fullText(proposal.base)}
                          after={fullText(variant)}
                          side="after"
                        />
                      </pre>
                    </div>
                    <details className={styles.disclosure}>
                      <summary>Đối chiếu phần thay đổi trong bài gốc</summary>
                      <div className={styles.compare}>
                        <pre>
                          <TextChange
                            before={fullText(proposal.base)}
                            after={fullText(variant)}
                            side="before"
                          />
                        </pre>
                      </div>
                    </details>
                    {proposalStale && (
                      <p role="alert" className={styles.notice}>
                        Nội dung gốc đã đổi. Hãy tạo lại đề xuất để tránh ghi đè chỉnh sửa mới.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
            <p className={styles.panelFootnote}>
              Kết quả hỗ trợ rà soát, không bảo đảm Meta phê duyệt.
            </p>
          </aside>
        </div>
        <dialog
          ref={scopeDialog}
          className={styles.scopeDialog}
          aria-labelledby={panelId + '-dialog-title'}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <header>
            <h3 id={panelId + '-dialog-title'}>
              {dialogKind === 'message' ? 'Thông báo thao tác' : 'Phạm vi & nguồn chính sách'}
            </h3>
            <button
              type="button"
              aria-label="Đóng thông tin"
              onClick={() => scopeDialog.current?.close()}
            >
              <X size={17} />
            </button>
          </header>
          <div className={styles.dialogBody}>
            {dialogKind === 'message' ? (
              <p>{message}</p>
            ) : result ? (
              <>
                {' '}
                <div>
                  <ul>
                    {result.limitations.map((s, i) => (
                      <li key={i} className={styles.note}>
                        {s}
                      </li>
                    ))}
                  </ul>
                  {result.policies.map((p) => (
                    <p key={p.id} className={styles.note}>
                      <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                        {p.title}
                      </a>
                      {p.sourceStatus === 'reference_requires_review'
                        ? ' · Cần đối chiếu thêm'
                        : ''}
                    </p>
                  ))}
                  <p className={styles.note}>
                    Kiểm tra lúc {new Date(result.checkedAt).toLocaleString('vi-VN')} ·{' '}
                    {result.policyVersion}
                  </p>
                </div>
              </>
            ) : (
              <p>
                Kết quả phụ thuộc phần chữ, media, âm thanh và trang đích được cung cấp. Liên kết
                Fanpage chỉ có phần chữ không đại diện cho video. Hãy kiểm tra nội dung để xem phạm
                vi thực tế.
              </p>
            )}
            <p className={styles.note}>
              Quyền sử dụng nhạc, hình ảnh và giấy phép cần tài liệu thực tế. Công cụ không bảo đảm
              Meta phê duyệt.
            </p>
          </div>
          <footer>
            <button type="button" onClick={() => scopeDialog.current?.close()}>
              Đã hiểu
            </button>
          </footer>
        </dialog>
        {layout.width > 0 &&
          createPortal(
            <footer
              ref={dock}
              className={styles.studio + ' ' + styles.dock}
              data-studio-dock
              data-fixed-bottom-bar
              aria-busy={Boolean(busy)}
              aria-label="Thanh thao tác cố định"
              style={{ left: layout.left, width: layout.width }}
            >
              <div className={styles.dockStatus}>
                <span className={styles.statusDot} />
                <div>
                  <strong>
                    {reviewing
                      ? 'Bản sửa chưa áp dụng'
                      : stale
                        ? 'Nội dung đã thay đổi'
                        : result
                          ? `${result.findings.length} vấn đề cần xem lại`
                          : 'Sẵn sàng kiểm tra'}
                  </strong>
                  <p role="status" aria-live="polite">
                    {message ||
                      (reviewing
                        ? 'Đối chiếu hai cột trước khi áp dụng.'
                        : selected.length
                          ? `Đã chọn ${selected.length} vấn đề văn bản.`
                          : 'Chọn vấn đề ở ô vuông để tạo bản sửa.')}
                  </p>
                  {message.length > 150 && (
                    <button
                      type="button"
                      className={styles.bare}
                      onClick={() => openScope('message')}
                    >
                      Xem thông báo
                    </button>
                  )}
                </div>
              </div>
              <div className={styles.dockActions}>
                <details ref={moreMenu} className={styles.moreMenu}>
                  <summary aria-label="Thao tác khác">⋯</summary>
                  <div
                    onClick={(e) => {
                      if ((e.target as Element).closest('button'))
                        moreMenu.current?.removeAttribute('open');
                    }}
                  >
                    <button type="button" disabled={Boolean(busy)} onClick={copyCurrent}>
                      <Copy size={15} />
                      Sao chép nội dung
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busy) || !canUndo}
                      onClick={() => {
                        moreMenu.current?.removeAttribute('open');
                        undoApplied();
                      }}
                    >
                      Hoàn tác áp dụng
                    </button>
                    <button type="button" onClick={() => openScope('policy')}>
                      Phạm vi &amp; nguồn chính sách
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        moreMenu.current?.removeAttribute('open');
                        navigate('issues');
                        setTimeout(() => {
                          toolsDetails.current?.setAttribute('open', '');
                          toolsDetails.current?.scrollIntoView({ block: 'nearest' });
                        }, 0);
                      }}
                    >
                      Tùy chọn sửa &amp; tối ưu
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busy) || !result || stale}
                      onClick={() => void handoff('ads')}
                    >
                      Chuyển nháp Ads
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busy) || !result || stale}
                      onClick={() => void handoff('auto_post')}
                    >
                      <Send size={15} />
                      Chuyển Auto Post
                    </button>
                    {versions.map((v) => (
                      <button
                        type="button"
                        key={v.id}
                        disabled={Boolean(busy)}
                        onClick={() => void restoreVersion(v.id)}
                      >
                        Mở {v.title}
                      </button>
                    ))}
                  </div>
                </details>
                <button
                  type="button"
                  disabled={Boolean(busy) || !input.primaryText.trim()}
                  onClick={save}
                >
                  <Save size={16} />
                  Lưu nháp
                </button>
                <button
                  type="button"
                  hidden={!reviewing && (!result?.findings.length || landingOnly)}
                  disabled={Boolean(busy) || (!reviewing && !canCheck)}
                  onClick={() => {
                    if (reviewing) {
                      setProposal(null);
                      setShowCompare(false);
                      navigate('issues');
                    } else void check();
                  }}
                >
                  {reviewing ? 'Hủy đề xuất' : 'Kiểm tra lại'}
                </button>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={primaryDisabled}
                  onClick={primaryAction}
                >
                  {reviewing ? (
                    <Check size={17} />
                  ) : result && !stale && result.findings.length ? (
                    <Sparkles size={17} />
                  ) : (
                    <ShieldCheck size={17} />
                  )}{' '}
                  {busy
                    ? busy === 'check'
                      ? 'Đang kiểm tra…'
                      : 'Đang xử lý…'
                    : processing
                      ? 'Đang phân tích tệp…'
                      : primaryLabel}
                </button>
              </div>
            </footer>,
            document.body,
          )}
      </section>
    </div>
  );
}
function TextChange({
  before,
  after,
  side,
}: {
  before: string;
  after: string;
  side: 'before' | 'after';
}) {
  const original = Array.from(before),
    proposed = Array.from(after);
  let start = 0,
    end = 0;
  while (start < original.length && start < proposed.length && original[start] === proposed[start])
    start++;
  while (
    end < original.length - start &&
    end < proposed.length - start &&
    original[original.length - 1 - end] === proposed[proposed.length - 1 - end]
  )
    end++;
  const text = side === 'before' ? original : proposed,
    changed = text.slice(start, text.length - end).join('');
  return (
    <>
      {text.slice(0, start).join('')}
      {side === 'before' ? <del>{changed}</del> : <ins>{changed}</ins>}
      {end ? text.slice(-end).join('') : ''}
    </>
  );
}

function Finding({
  finding: f,
  result,
  preview,
  selected,
  onSelect,
  stale,
  onLocate,
  onLanding,
}: {
  finding: StudioFinding;
  result: StudioCheck;
  preview?: string;
  selected: boolean;
  onSelect: () => void;
  stale: boolean;
  onLocate: () => void;
  onLanding: () => void;
}) {
  const asset = result.assets.find((a) => a.id === f.evidence.assetId),
    box = f.evidence.box,
    editable = canRewriteFinding(f);
  const policy = result.policies.find((p) => p.id === f.policyId);
  return (
    <article className={styles.finding} data-studio-finding>
      <div className={styles.findingHeading}>
        <label className={styles.checkLabel}>
          {editable && (
            <input
              type="checkbox"
              disabled={stale}
              checked={selected}
              onChange={onSelect}
              aria-label={'Chọn lỗi ' + f.title}
            />
          )}
          <strong>
            {f.severity === 'prohibited' ? '⛔ ' : f.severity === 'high' ? '⚠ ' : ''}
            {f.title}
          </strong>
        </label>
        {editable && (
          <button type="button" className={styles.bare} disabled={stale} onClick={onLocate}>
            Xem đúng câu
          </button>
        )}
      </div>
      {(f.evidence.field !== 'primaryText' || asset || f.evidence.startSec !== undefined) && (
        <small>
          {fieldLabel[f.evidence.field]}
          {asset ? ' · ' + asset.filename : ''}
          {f.evidence.startSec !== undefined
            ? ` · ${f.evidence.startSec.toFixed(1)}–${f.evidence.endSec?.toFixed(1) || '?'}s`
            : ''}
        </small>
      )}
      <blockquote>{f.evidence.quote}</blockquote>
      <p className={styles.findingReason}>{f.reason}</p>
      {f.remediation?.kind === 'landing' && (
        <div className={styles.notice} data-studio-landing-action>
          <p>{f.remediation.message}</p>
          <button type="button" disabled={stale} onClick={onLanding}>
            Bổ sung trang đích
          </button>
        </div>
      )}
      <details>
        <summary>Cách xử lý & bằng chứng</summary>
        <p>{f.reason}</p>
        <p>{f.suggestion}</p>
        {preview && (
          <div className={styles.evidenceMedia}>
            {asset?.kind === 'video' ? (
              <video src={preview + `#t=${f.evidence.startSec || 0}`} controls preload="metadata" />
            ) : (
              <>
                <img src={preview} alt="Ảnh có vùng cần xem lại" />
                {box && (
                  <span
                    className={styles.region}
                    style={{
                      left: box.x * 100 + '%',
                      top: box.y * 100 + '%',
                      width: box.w * 100 + '%',
                      height: box.h * 100 + '%',
                    }}
                  />
                )}
              </>
            )}
          </div>
        )}
        {policy && (
          <a href={policy.sourceUrl} target="_blank" rel="noreferrer">
            Nguồn: {policy.title}
          </a>
        )}
      </details>
    </article>
  );
}
