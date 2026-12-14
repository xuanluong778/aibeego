'use client';
import { useEffect, useRef, useState } from 'react';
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
type Capability = { aiConfigured: boolean; audioCreditPerMinute: number; retentionHours: number };
type DraftProposal = { base: StudioInput; variants: StudioVariant[]; source: 'ai' | 'template' };

export function ContentAdsStudio() {
  const router = useRouter();
  const [input, setInput] = useState<StudioInput>(emptyStudioInput),
    [assets, setAssets] = useState<StudioAsset[]>([]),
    [capability, setCapability] = useState<Capability | null>(null);
  const [busy, setBusy] = useState(''),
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
  const urls = useRef(new Map<string, string>()),
    latest = useRef(input),
    importField = useRef<HTMLInputElement>(null),
    comparison = useRef<HTMLDivElement>(null),
    offerDetails = useRef<HTMLDetailsElement>(null);
  latest.current = input;
  const payload = { ...input, assetIds: assets.map((a) => a.id) };
  const fingerprint = JSON.stringify(payload),
    stale = Boolean(result && checkedInput !== fingerprint);
  const processing = assets.some((a) => !terminal(a));
  const patch = (p: Partial<StudioInput>) => setInput((old) => ({ ...old, ...p }));
  const patchOffer = (p: Partial<StudioInput['offer']>) =>
    setInput((old) => ({ ...old, offer: { ...old.offer, ...p, confirmed: p.confirmed === true } }));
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
    if (busy) return;
    setBusy(label);
    setMessage('');
    try {
      await fn();
    } catch (e) {
      setMessage(formatMutationError(e) || 'Không thực hiện được thao tác.');
    } finally {
      setBusy('');
    }
  }
  function makeProposal(variant: StudioVariant) {
    setProposal({ base: structuredClone(payload), variants: [variant], source: 'ai' });
    setVariantIndex(0);
    setShowCompare(true);
    setTimeout(
      () => comparison.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
      0,
    );
  }
  async function check(next: StudioInput = payload) {
    await run('check', async () => {
      const captured = JSON.stringify(next),
        r = await studioCheck(next);
      setResult(r);
      setCheckedInput(captured);
      setSelected([]);
      setMessage(
        r.coverageComplete
          ? 'Đã kiểm tra trong phạm vi được hiển thị bên dưới.'
          : 'Kết quả còn phần chưa kiểm tra đầy đủ. Xem trạng thái từng phần.',
      );
    });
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
      const captured = structuredClone(payload),
        r = await studioOptimize(
          captured,
          action,
          scope,
          scope === 'selected' ? selected : undefined,
          result && !stale ? result.id : undefined,
        );
      if (!r.variants.length) {
        setMessage(r.warnings.join(' ') || 'Chưa có bản sửa hợp lệ.');
        if (/ưu đãi/i.test(r.warnings.join(' '))) offerDetails.current?.setAttribute('open', '');
        return;
      }
      setProposal({ base: captured, variants: r.variants, source: r.source });
      setVariantIndex(0);
      setShowCompare(true);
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
    const next = { ...proposal.base, headline: v.headline, primaryText: v.primaryText, cta: v.cta };
    setInput(next);
    setProposal(null);
    setShowCompare(false);
    setCreative(null);
    await check(next);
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
      setMessage('Đã mở bản đã lưu. Chọn lại tệp cần dùng rồi kiểm tra phiên bản này.');
    });
  }
  async function handoff(target: 'ads' | 'auto_post') {
    if (!result || stale) {
      setMessage('Kiểm tra lại phiên bản hiện tại trước khi chuyển bản nháp.');
      return;
    }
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
  const variant = proposal?.variants[variantIndex];
  return (
    <section className={styles.studio} data-content-ads-studio="1" aria-label="Content Ads Studio">
      <header className={styles.header}>
        <div>
          <h2>Content Ads Studio</h2>
          <p>Kiểm tra chính sách · Sửa bằng AI · Tối ưu chuyển đổi</p>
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
        <li>
          <b>1</b>Nhập nội dung
        </li>
        <li>
          <b>2</b>Kiểm tra
        </li>
        <li>
          <b>3</b>Tối ưu & kiểm tra lại
        </li>
      </ol>
      <div className={styles.grid}>
        <div className={styles.panel}>
          <div className={styles.top}>
            <h3>Nội dung & media</h3>
          </div>
          <div className={styles.tabs}>
            <button
              type="button"
              aria-pressed={sourceTab === 'text'}
              onClick={() => setSourceTab('text')}
            >
              Nhập nội dung
            </button>
            <button
              type="button"
              aria-pressed={sourceTab === 'url'}
              onClick={() => {
                setSourceTab('url');
                setTimeout(() => importField.current?.focus(), 0);
              }}
            >
              Lấy từ URL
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
          <label>
            <span>Nội dung cần kiểm tra</span>
            <textarea
              aria-label="Nội dung cần kiểm tra"
              className={styles.editor}
              value={input.primaryText}
              onChange={(e) => patch({ primaryText: e.target.value })}
              placeholder="Dán bài viết của bạn vào đây. Có thể thêm ảnh hoặc video bên dưới."
              maxLength={20000}
            />
          </label>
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
                <Plus size={18} style={{ display: 'inline', verticalAlign: 'middle' }} /> Thêm ảnh
                hoặc video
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
                  <progress value={a.progress} max="100" aria-label={'Tiến trình ' + a.filename} />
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
                  type="url"
                  value={input.landingUrl}
                  onChange={(e) => patch({ landingUrl: e.target.value })}
                  placeholder="https://…"
                />
              </label>
              <label className={styles.checkLabel + ' ' + styles.span}>
                <input
                  type="checkbox"
                  checked={audioConsent}
                  onChange={(e) => setAudioConsent(e.target.checked)}
                />
                <span>
                  Phiên âm âm thanh khi tải video mới
                  {capability
                    ? ` · ${capability.audioCreditPerMinute} AI Credit/phút, tính theo thời lượng`
                    : ''}
                  . Video có âm thanh chưa phiên âm sẽ được ghi là chưa kiểm tra đủ.
                </span>
              </label>
            </div>
          </details>
          <div className={styles.footer}>
            <span className={styles.note}>Nội dung sẽ được giữ để so sánh khi sửa.</span>
            <button
              type="button"
              className={styles.primary}
              disabled={
                Boolean(busy) ||
                processing ||
                (!input.primaryText.trim() && !input.headline.trim() && !assets.length)
              }
              onClick={() => void check()}
            >
              <ShieldCheck size={17} />
              {busy === 'check'
                ? 'Đang kiểm tra…'
                : processing
                  ? 'Đang phân tích tệp…'
                  : 'Kiểm tra nội dung'}
            </button>
          </div>
          <p role="status" aria-live="polite" className={message ? styles.live : undefined}>
            {message}
          </p>
        </div>
        <aside className={styles.panel} aria-label="Kết quả và trợ lý AI">
          <div className={styles.top}>
            <h3>
              <ShieldCheck size={22} />
              Kiểm tra chính sách
            </h3>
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
                  ? STUDIO_STATUS[result.status]
                  : 'Chưa kiểm tra'}
            </span>
          </div>
          {!result ? (
            <p className={styles.empty}>
              Nhập bài viết, thêm tệp nếu có, rồi bấm “Kiểm tra nội dung”. Kết quả sẽ chỉ rõ vị trí
              cần xem lại.
            </p>
          ) : (
            <>
              <div className={styles.coverage}>
                <span>Văn bản {result.coverage.text === 'complete' ? '✓' : '—'}</span>
                <span>
                  Ảnh {result.coverage.images.done}/{result.coverage.images.total}
                </span>
                <span>
                  Video {result.coverage.videos.done}/{result.coverage.videos.total}
                </span>
                <span>AI {result.coverage.ai === 'complete' ? '✓' : 'chưa đủ'}</span>
                {input.landingUrl && (
                  <span>Trang đích {result.coverage.landing === 'complete' ? '✓' : 'chưa đủ'}</span>
                )}
              </div>
              {!result.coverageComplete && (
                <div className={styles.notice}>
                  Còn phần chưa được kiểm tra đầy đủ. Không xem việc chưa phát hiện lỗi là bảo đảm
                  an toàn.
                </div>
              )}
              <div className={styles.findings}>
                {result.findings.map((f) => (
                  <Finding
                    key={f.id}
                    finding={f}
                    result={result}
                    preview={f.evidence.assetId ? urls.current.get(f.evidence.assetId) : undefined}
                    selected={selected.includes(f.id)}
                    onSelect={() =>
                      setSelected((p) =>
                        p.includes(f.id) ? p.filter((id) => id !== f.id) : [...p, f.id],
                      )
                    }
                    stale={stale}
                  />
                ))}
              </div>
              {result.findings.length === 0 && result.coverageComplete && (
                <p className={styles.muted}>
                  Chưa phát hiện rủi ro trong phạm vi đã quét. Vẫn cần xem lại sản phẩm, bằng chứng
                  và điều kiện áp dụng.
                </p>
              )}
              {result.findings.length > 0 && (
                <button
                  type="button"
                  disabled={Boolean(busy) || stale || !selected.length}
                  onClick={() => void optimize('rewrite', 'selected')}
                >
                  Sửa lỗi văn bản đã chọn ({selected.length})
                </button>
              )}
              <details className={styles.disclosure}>
                <summary>Xem phạm vi & nguồn chính sách</summary>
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
              </details>
            </>
          )}
          <hr className={styles.divider} />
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
          {proposal && (
            <div className={styles.section}>
              <div className={styles.pills} aria-label="Phiên bản đề xuất">
                {proposal.variants.map((v, i) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={variantIndex === i}
                    onClick={() => setVariantIndex(i)}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={styles.bare}
                onClick={() => setShowCompare((v) => !v)}
              >
                So sánh trước / sau
              </button>
            </div>
          )}
          <details className={styles.disclosure}>
            <summary>Lưu, copy & chuyển bản nháp</summary>
            <div>
              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() =>
                    void run('copy', async () => {
                      await navigator.clipboard.writeText(fullText(input));
                      setMessage('Đã copy nội dung hiện tại.');
                    })
                  }
                >
                  <Copy size={16} />
                  Copy bài
                </button>
                <button
                  type="button"
                  disabled={Boolean(busy) || !input.primaryText.trim()}
                  onClick={save}
                >
                  <Save size={16} />
                  Lưu bản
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
                  <Send size={16} />
                  Chuyển Auto Post
                </button>
              </div>
              <div className={styles.pills}>
                {versions.map((v) => (
                  <button
                    type="button"
                    key={v.id}
                    disabled={Boolean(busy)}
                    onClick={() => void restoreVersion(v.id)}
                  >
                    {v.title}
                  </button>
                ))}
              </div>
              <p className={styles.note}>
                Bản lưu có thời hạn 24 giờ. Hiệu quả chuyển đổi cần được đo bằng thử nghiệm thực tế;
                thao tác này không tự đăng bài.
              </p>
            </div>
          </details>
        </aside>
      </div>
      {showCompare && proposal && variant && (
        <div ref={comparison} className={styles.scrollTarget} data-studio-compare>
          <div className={styles.compare}>
            <div>
              <h3>Bản gốc</h3>
              <pre>{fullText(proposal.base)}</pre>
            </div>
            <div>
              <h3>{variant.label} · Chưa áp dụng</h3>
              <pre>{fullText(variant)}</pre>
            </div>
          </div>
          <div className={styles.footer}>
            <button
              type="button"
              onClick={() => {
                setProposal(null);
                setShowCompare(false);
              }}
            >
              Hủy đề xuất
            </button>
            <button
              type="button"
              className={styles.primary}
              disabled={Boolean(busy)}
              onClick={applyProposal}
            >
              <Check size={17} />
              Áp dụng & kiểm tra lại
            </button>
          </div>
        </div>
      )}
      <p className={styles.note}>
        Kết quả hỗ trợ rà soát, không bảo đảm Meta phê duyệt. Không suy luận quyền sử dụng nhạc,
        hình ảnh hoặc giấy phép sản phẩm chỉ từ nội dung quảng cáo.
      </p>
    </section>
  );
}

function Finding({
  finding: f,
  result,
  preview,
  selected,
  onSelect,
  stale,
}: {
  finding: StudioFinding;
  result: StudioCheck;
  preview?: string;
  selected: boolean;
  onSelect: () => void;
  stale: boolean;
}) {
  const asset = result.assets.find((a) => a.id === f.evidence.assetId),
    box = f.evidence.box,
    editable =
      ['headline', 'primaryText', 'cta'].includes(f.evidence.field) &&
      f.evidence.start !== undefined;
  const policy = result.policies.find((p) => p.id === f.policyId);
  return (
    <article className={styles.finding}>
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
      <small>
        {fieldLabel[f.evidence.field]}
        {asset ? ' · ' + asset.filename : ''}
        {f.evidence.startSec !== undefined
          ? ` · ${f.evidence.startSec.toFixed(1)}–${f.evidence.endSec?.toFixed(1) || '?'}s`
          : ''}
      </small>
      <blockquote>{f.evidence.quote}</blockquote>
      <p>{f.reason}</p>
      <details>
        <summary>Cách xử lý & bằng chứng</summary>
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
