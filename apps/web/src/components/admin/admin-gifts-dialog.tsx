'use client';

import { useEffect, useRef, useState } from 'react';
import { Gift, Plus, X, History, ArrowRight, ShieldCheck, Loader2 } from 'lucide-react';
import { GIFT_FEATURE_LABELS, GIFT_RESOURCE_LABELS, type PlanTier } from '@marketingspa/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useAdminGifts, useAdminGiftActions } from '@/hooks/use-admin-gifts';
import type { AdminSubscriptionItem } from '@/hooks/use-platform-admin';
import type {
  AdminGiftPreview,
  GiftDuration,
  GiftItemInput,
  GiftResolvedItem,
  GiftRights,
} from '@/types/admin-gifts';

const kinds = [
  ['plan', 'Gói đăng ký'],
  ['feature', 'Tính năng'],
  ['limit', 'Hạn mức'],
  ['credit', 'AI Credit'],
  ['time', 'Thời hạn'],
] as const;
const number = (n: number | null | undefined) =>
  n == null ? 'Không giới hạn' : n.toLocaleString('vi-VN');
const date = (value: string | null | undefined) =>
  value
    ? new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(value))
    : '—';
const durationText = (d: GiftDuration) =>
  `${d.amount} ${d.unit === 'months' ? 'tháng' : d.unit === 'years' ? 'năm' : 'ngày'}`;
const itemKey = (i: GiftItemInput) =>
  i.kind + ':' + (i.kind === 'feature' ? i.feature : i.kind === 'limit' ? i.resource : '');
function title(i: GiftItemInput | GiftResolvedItem) {
  if (i.kind === 'plan')
    return `Gói ${i.tier === 'BASIC' ? 'Basic' : i.tier === 'PRO' ? 'Pro' : 'VIP'}`;
  if (i.kind === 'feature') return GIFT_FEATURE_LABELS[i.feature!] ?? i.feature!;
  if (i.kind === 'limit')
    return `+${number(i.quantity)} ${GIFT_RESOURCE_LABELS[i.resource!] ?? i.resource}`;
  if (i.kind === 'credit') return `+${number(i.quantity)} AI Credit`;
  return `Gia hạn gói · ${durationText(i.duration)}`;
}
function itemDetail(i: GiftItemInput | GiftResolvedItem) {
  const recurring =
    i.kind === 'limit' && i.period === 'once'
      ? ' · Cấp một lần'
      : i.kind === 'limit' &&
          [
            'seo_articles',
            'posts',
            'chatbotReplies',
            'emails',
            'images',
            'automationSteps',
            'transcriptionMinutes',
            'sourcePages',
          ].includes(i.resource!)
        ? ' · Mỗi chu kỳ'
        : '';
  return (
    durationText(i.duration) +
    recurring +
    (i.kind === 'plan' && i.activation === 'after_current' ? ' · Sau gói hiện tại' : '')
  );
}
const field =
  'min-h-11 w-full min-w-0 rounded-lg border border-white/20 bg-[#0B352C] px-3 py-2 text-sm text-white disabled:opacity-50';
const label = 'flex min-w-0 flex-col gap-1.5 text-sm text-white/80';

export function AdminGiftsDialog({
  open,
  onOpenChange,
  subscription,
  onComplete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: AdminSubscriptionItem | null;
  onComplete: (message: string) => void;
}) {
  const organizationId = open ? (subscription?.organizationId ?? null) : null;
  const data = useAdminGifts(organizationId),
    actions = useAdminGiftActions(organizationId);
  const [view, setView] = useState<'edit' | 'review' | 'history'>('edit'),
    [kind, setKind] = useState<GiftItemInput['kind']>('plan');
  const [tier, setTier] = useState<PlanTier>('PRO'),
    [feature, setFeature] = useState('chatbot_cskh'),
    [resource, setResource] = useState('fanpages');
  const [quantity, setQuantity] = useState('5'),
    [credit, setCredit] = useState('1000'),
    [period, setPeriod] = useState<'once' | 'recurring'>('recurring');
  const [amount, setAmount] = useState('1'),
    [unit, setUnit] = useState<GiftDuration['unit']>('months'),
    [activation, setActivation] = useState<'now' | 'after_current'>('after_current');
  const [startsAt, setStartsAt] = useState(''),
    [items, setItems] = useState<GiftItemInput[]>([]),
    [reason, setReason] = useState('Chăm sóc khách hàng'),
    [note, setNote] = useState('');
  const [preview, setPreview] = useState<AdminGiftPreview | null>(null),
    [moment, setMoment] = useState(0),
    [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState(''),
    [revokeId, setRevokeId] = useState<string | null>(null),
    [revokeReason, setRevokeReason] = useState('');
  const confirmLock = useRef(false),
    busy = actions.preview.isPending || actions.confirm.isPending || actions.revoke.isPending;
  const current = data.data?.current,
    catalog = data.data?.catalog,
    selectedResource = catalog?.resources.find((r) => r.code === resource);
  useEffect(() => {
    if (!open) return;
    setView('edit');
    setKind('plan');
    setTier('PRO');
    setFeature('chatbot_cskh');
    setResource('fanpages');
    setQuantity('5');
    setCredit('1000');
    setPeriod('recurring');
    setAmount('1');
    setUnit('months');
    setActivation('after_current');
    setStartsAt('');
    setItems([]);
    setReason('Chăm sóc khách hàng');
    setNote('');
    setPreview(null);
    setError(null);
    setSuccess(null);
    setRevokeId(null);
    setConfirmKey('');
    confirmLock.current = false;
  }, [open, organizationId]);
  function add() {
    if (busy) return;
    setSuccess(null);
    setError(null);
    const n = Number(amount);
    if (!Number.isInteger(n) || n < 1) {
      setError('Thời gian sử dụng phải là số nguyên dương.');
      return;
    }
    const duration = { unit, amount: n };
    let start: string | undefined;
    if (startsAt) {
      const parsed = new Date(startsAt + ':00+07:00');
      if (!Number.isFinite(parsed.getTime())) {
        setError('Ngày bắt đầu không hợp lệ.');
        return;
      }
      start = parsed.toISOString();
    }
    const dated = { duration, ...(start ? { startsAt: start } : {}) };
    let item: GiftItemInput;
    if (kind === 'plan') item = { ...dated, kind, tier, activation };
    else if (kind === 'feature') item = { ...dated, kind, feature };
    else if (kind === 'limit')
      item = {
        ...dated,
        kind,
        resource,
        quantity: Number(quantity),
        period: selectedResource?.metered ? period : 'recurring',
      };
    else if (kind === 'credit') item = { ...dated, kind, quantity: Number(credit) };
    else item = { ...dated, kind };
    if ('quantity' in item && (!Number.isSafeInteger(item.quantity) || item.quantity < 1)) {
      setError('Số lượng phải là số nguyên dương.');
      return;
    }
    if (items.some((i) => i.kind === (kind === 'time' ? 'plan' : kind === 'plan' ? 'time' : ''))) {
      setError('Tặng gói mới và gia hạn gói hiện tại cần thực hiện thành hai lượt riêng.');
      return;
    }
    setItems((old) =>
      old.some((i) => itemKey(i) === itemKey(item))
        ? old.map((i) => (itemKey(i) === itemKey(item) ? item : i))
        : [...old, item],
    );
    setPreview(null);
  }
  async function review() {
    if (busy || !items.length) return;
    setError(null);
    try {
      const result = await actions.preview.mutateAsync({
        items,
        reason,
        note: note.trim() || undefined,
      });
      setPreview(result);
      setConfirmKey(crypto.randomUUID());
      const first = items
        .map((i) => i.startsAt)
        .filter(Boolean)
        .sort()[0];
      const firstItemStart = result.items.map((i) => i.startsAt).sort()[0];
      setMoment(
        Math.max(
          0,
          result.timeline.findIndex((t) => t.at === (first ?? firstItemStart)),
        ),
      );
      setView('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không lấy được bản xem trước.');
    }
  }
  async function confirm() {
    if (!preview || busy || confirmLock.current) return;
    confirmLock.current = true;
    setError(null);
    try {
      const r = await actions.confirm.mutateAsync({
        previewId: preview.previewId,
        idempotencyKey: confirmKey,
      });
      setItems([]);
      setPreview(null);
      setView('history');
      const message = r.idempotent
        ? 'Quà đã được cấp trước đó, không cộng trùng.'
        : 'Đã cấp quà tặng cho tổ chức.';
      setSuccess(message);
      onComplete(message);
      await data.refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể xác nhận quà.');
      if ((e as { statusCode?: number })?.statusCode === 409) {
        setView('edit');
        setPreview(null);
      }
    } finally {
      confirmLock.current = false;
    }
  }
  async function revoke() {
    if (!revokeId || busy || revokeReason.trim().length < 3) return;
    setError(null);
    try {
      await actions.revoke.mutateAsync({ id: revokeId, reason: revokeReason.trim() });
      setRevokeId(null);
      setRevokeReason('');
      setSuccess('Đã thu hồi quyền lợi quà tặng còn lại.');
      onComplete('Đã thu hồi quyền lợi quà tặng còn lại.');
      await data.refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể thu hồi quà.');
    }
  }
  const point = preview?.timeline[moment] ?? preview?.timeline[0];
  function changedRows(before: GiftRights, after: GiftRights) {
    const keys = [
      ...new Set([...Object.keys(before.limits ?? {}), ...Object.keys(after.limits ?? {})]),
    ].filter((k) => !['seo_articles', 'workMembers'].includes(k));
    const rows = keys
      .filter((k) => before.limits?.[k] !== after.limits?.[k])
      .map((k) => ({
        key: k,
        label: GIFT_RESOURCE_LABELS[k] ?? k,
        before: before.limits?.[k] ?? null,
        after: after.limits?.[k] ?? null,
      }));
    if (before.seoLimit !== after.seoLimit)
      rows.unshift({
        key: 'seo_articles',
        label: 'Bài Content SEO / tháng',
        before: before.seoLimit,
        after: after.seoLimit,
      });
    if (before.workMembers !== after.workMembers)
      rows.push({
        key: 'workMembers',
        label: 'Tài khoản cộng tác',
        before: before.workMembers,
        after: after.workMembers,
      });
    if (before.monthlyCredits !== after.monthlyCredits)
      rows.push({
        key: 'monthlyCredits',
        label: 'AI Credit / tháng',
        before: before.monthlyCredits,
        after: after.monthlyCredits,
      });
    return rows;
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent
        data-admin-gifts="1"
        closeOnlyWithButton
        className="flex max-h-[92dvh] max-w-5xl flex-col gap-0 overflow-hidden border-emerald-200/20 bg-[#0C3B30] p-0 text-white sm:rounded-2xl sm:p-0"
      >
        <DialogHeader className="shrink-0 px-5 pb-3 pr-14 pt-5 text-left sm:px-6 sm:pr-14">
          <DialogTitle className="flex items-center gap-2 text-xl text-orange-400">
            <Gift className="h-5 w-5" aria-hidden="true" />
            Quà tặng tổ chức
          </DialogTitle>
          <DialogDescription className="text-white/70">
            Chọn quyền lợi, xem thay đổi và xác nhận cấp quà.
          </DialogDescription>
        </DialogHeader>
        <div className="mx-5 mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/5 p-3 sm:mx-6">
          <div className="min-w-0">
            <p className="break-words font-semibold">
              {data.data?.organization.name ?? subscription?.organization?.name ?? 'Tổ chức'}
            </p>
            <p className="text-xs text-white/70">
              Áp dụng cho toàn tổ chức · Phân quyền nhân viên được giữ nguyên
            </p>
          </div>
          {current && (
            <div className="text-xs text-white/80">
              <p>{current.planName}</p>
              <p>Hạn hiện tại: {date(current.currentEndsAt)}</p>
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 border-b border-white/15 px-5 pb-3 sm:px-6">
          <Button
            size="sm"
            variant={view !== 'history' ? 'default' : 'outline'}
            disabled={busy}
            onClick={() => {
              setView('edit');
              setError(null);
            }}
          >
            Tặng quà
          </Button>
          <Button
            size="sm"
            variant={view === 'history' ? 'default' : 'outline'}
            disabled={busy}
            onClick={() => {
              setView('history');
              setError(null);
            }}
          >
            <History className="mr-1 h-4 w-4" aria-hidden="true" />
            Lịch sử quà tặng
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {data.isLoading && (
            <p className="flex items-center gap-2 py-8 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tải quyền lợi…
            </p>
          )}
          {data.isError && (
            <div role="alert" className="space-y-3 text-sm">
              <p>{data.error instanceof Error ? data.error.message : 'Không tải được quà tặng.'}</p>
              <Button variant="outline" onClick={() => void data.refetch()}>
                Thử lại
              </Button>
            </div>
          )}
          {success && (
            <p
              role="status"
              className="mb-4 rounded-lg border border-emerald-400/40 bg-emerald-500/10 p-3 text-sm text-emerald-100"
            >
              {success}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm text-amber-100"
            >
              {error}
            </p>
          )}
          {data.data && view === 'history' && (
            <div className="space-y-3">
              {!data.data.history.length && (
                <p className="py-8 text-sm text-white/70">Tổ chức chưa nhận quà tặng.</p>
              )}
              {data.data.history.map((g) => (
                <article
                  key={g.id}
                  className="space-y-2 rounded-xl border border-white/15 bg-white/5 p-4"
                  data-gift-status={g.status}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-white/70">
                      {date(g.createdAt)} · {g.createdByName ?? 'Quản trị viên'}
                    </span>
                    <span className="rounded-full border border-white/20 px-2 py-1 text-xs">
                      {
                        {
                          ACTIVE: 'Đang hiệu lực',
                          SCHEDULED: 'Chờ bắt đầu',
                          EXPIRED: 'Đã hết hạn',
                          REVOKED: 'Đã thu hồi',
                        }[g.status]
                      }
                    </span>
                  </div>
                  {g.items.map((i, index) => (
                    <div key={index} className="text-sm">
                      <p className="font-medium">{title(i)}</p>
                      <p className="text-xs text-white/70">
                        {date(i.startsAt)} → {date(i.endsAt)} · {itemDetail(i)}
                      </p>
                    </div>
                  ))}
                  <p className="text-sm text-white/80">Lý do: {g.reason}</p>
                  {g.note && <p className="text-xs text-white/65">{g.note}</p>}
                  {g.revokeReason && (
                    <p className="text-xs text-amber-200">Thu hồi: {g.revokeReason}</p>
                  )}
                  {['ACTIVE', 'SCHEDULED'].includes(g.status) && revokeId !== g.id && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setRevokeId(g.id);
                        setRevokeReason('');
                      }}
                    >
                      Thu hồi quà
                    </Button>
                  )}
                  {revokeId === g.id && (
                    <div className="space-y-2 border-t border-white/15 pt-3">
                      <label className={label}>
                        Lý do thu hồi
                        <input
                          className={field}
                          value={revokeReason}
                          maxLength={200}
                          disabled={busy}
                          onChange={(e) => setRevokeReason(e.target.value)}
                          placeholder="Nhập lý do thu hồi"
                        />
                      </label>
                      <p className="text-xs text-white/70">
                        Thu hồi các quyền lợi của lượt tặng này và credit quà chưa dùng. Dữ liệu đã
                        tạo và credit đã mua được giữ.
                      </p>
                      <div className="flex gap-2">
                        <Button variant="outline" disabled={busy} onClick={() => setRevokeId(null)}>
                          Bỏ qua
                        </Button>
                        <Button
                          disabled={busy || revokeReason.trim().length < 3}
                          onClick={() => void revoke()}
                        >
                          Xác nhận thu hồi
                        </Button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
          {data.data && view !== 'history' && (
            <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <section
                className="min-w-0 space-y-4"
                aria-label={view === 'edit' ? 'Chọn quà tặng' : 'Xem lại quà tặng'}
              >
                {view === 'edit' ? (
                  <>
                    <Tabs value={kind} onValueChange={(v) => setKind(v as GiftItemInput['kind'])}>
                      <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-white/5">
                        {kinds.map(([code, text]) => (
                          <TabsTrigger
                            key={code}
                            value={code}
                            disabled={busy}
                            className="min-h-10 text-xs data-[state=active]:bg-orange-500 data-[state=active]:text-black"
                          >
                            {text}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                      <TabsContent value={kind} className="mt-4">
                        <fieldset disabled={busy} className="min-w-0 space-y-4">
                          {kind === 'plan' && (
                            <>
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                {catalog?.plans.map((p) => (
                                  <button
                                    type="button"
                                    key={p.tier}
                                    aria-pressed={tier === p.tier}
                                    onClick={() => setTier(p.tier)}
                                    className={`min-w-0 rounded-xl border bg-white/5 px-2 py-4 text-center shadow-md transition hover:border-orange-400 ${tier === p.tier ? 'border-orange-400 ring-1 ring-orange-400' : 'border-white/20'}`}
                                  >
                                    <strong className="block">{p.name}</strong>
                                    <span className="mt-1 block text-xs text-white/75">
                                      {number(p.limits.seo_articles)} bài SEO/tháng
                                    </span>
                                  </button>
                                ))}
                              </div>
                              <p className="text-xs text-white/70">
                                {number(
                                  catalog?.plans.find((p) => p.tier === tier)?.limits.fanpages,
                                )}{' '}
                                Fanpage ·{' '}
                                {number(catalog?.plans.find((p) => p.tier === tier)?.limits.bots)}{' '}
                                Chatbot ·{' '}
                                {number(
                                  catalog?.plans.find((p) => p.tier === tier)?.monthlyCredits,
                                )}{' '}
                                AI Credit/tháng
                              </p>
                              <label className={label}>
                                Thời điểm nhận gói
                                <select
                                  aria-label="Thời điểm nhận gói"
                                  className={field}
                                  value={activation}
                                  onChange={(e) =>
                                    setActivation(e.target.value as typeof activation)
                                  }
                                >
                                  <option value="after_current">Sau gói và quà đã lên lịch</option>
                                  <option value="now">Trải nghiệm ngay, giữ hạn gói đã mua</option>
                                </select>
                              </label>
                              {activation === 'now' && (
                                <p className="text-xs text-amber-200">
                                  Thời hạn gói đã mua vẫn tiếp tục trong lúc dùng gói quà.
                                </p>
                              )}
                            </>
                          )}
                          {kind === 'feature' && (
                            <>
                              <label className={label}>
                                Tính năng muốn tặng
                                <select
                                  aria-label="Tính năng muốn tặng"
                                  className={field}
                                  value={feature}
                                  onChange={(e) => setFeature(e.target.value)}
                                >
                                  {catalog?.features.map((f) => (
                                    <option key={f.code} value={f.code}>
                                      {f.label}
                                      {current?.features.includes(f.code) ? ' · Đã có' : ''}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              {current?.features.includes(feature) && (
                                <p className="text-xs text-amber-100">
                                  Tính năng đã có trong quyền lợi hiện tại. Quà này không cộng số
                                  bot hoặc số trang.
                                </p>
                              )}
                              <div className="space-y-1 text-xs text-white/70">
                                {Boolean(
                                  catalog?.features.find((f) => f.code === feature)?.dependencies
                                    ?.length,
                                ) && (
                                  <p>
                                    Kèm quyền:{' '}
                                    {catalog?.features
                                      .find((f) => f.code === feature)
                                      ?.dependencies?.map((f) => GIFT_FEATURE_LABELS[f] ?? f)
                                      .join(', ')}
                                  </p>
                                )}
                                {Object.entries(
                                  catalog?.features.find((f) => f.code === feature)?.limits ?? {},
                                ).map(([r, v]) => (
                                  <p key={r}>
                                    Kèm {GIFT_RESOURCE_LABELS[r] ?? r}: {number(v)}
                                  </p>
                                ))}
                              </div>
                              {[
                                'chatbot_cskh',
                                'fanpage_connection',
                                'content_seo',
                                'work_management',
                              ].includes(feature) && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    setKind('limit');
                                    setResource(
                                      {
                                        chatbot_cskh: 'bots',
                                        fanpage_connection: 'fanpages',
                                        content_seo: 'seo_articles',
                                        work_management: 'workMembers',
                                      }[feature]!,
                                    );
                                    setQuantity(feature === 'content_seo' ? '50' : '1');
                                  }}
                                >
                                  Tặng thêm hạn mức <ArrowRight className="h-4 w-4" />
                                </Button>
                              )}
                            </>
                          )}
                          {kind === 'limit' && (
                            <>
                              <label className={label}>
                                Quyền lợi muốn cộng
                                <select
                                  aria-label="Quyền lợi muốn cộng"
                                  className={field}
                                  value={resource}
                                  onChange={(e) => {
                                    setResource(e.target.value);
                                    setPeriod('recurring');
                                  }}
                                >
                                  {catalog?.resources.map((r) => (
                                    <option
                                      key={r.code}
                                      value={r.code}
                                      disabled={Boolean(
                                        current?.legacy && r.code !== 'seo_articles',
                                      )}
                                    >
                                      {r.label}
                                      {current?.legacy && r.code !== 'seo_articles'
                                        ? ' · Không giới hạn'
                                        : ''}
                                    </option>
                                  ))}
                                  <option disabled value="projects">
                                    Dự án công việc · Chưa áp dụng hạn mức
                                  </option>
                                </select>
                              </label>
                              <label className={label}>
                                Số lượng cộng thêm
                                <input
                                  className={field}
                                  type="number"
                                  min={1}
                                  max={1000000}
                                  step={1}
                                  value={quantity}
                                  onChange={(e) => setQuantity(e.target.value)}
                                />
                              </label>
                              {selectedResource?.metered ? (
                                <label className={label}>
                                  Cách cấp lượt
                                  <select
                                    aria-label="Cách cấp lượt"
                                    className={field}
                                    value={period}
                                    onChange={(e) => setPeriod(e.target.value as typeof period)}
                                  >
                                    <option value="recurring">Bổ sung mỗi chu kỳ sử dụng</option>
                                    <option value="once">Một lần, dùng đến hết hạn quà</option>
                                  </select>
                                </label>
                              ) : (
                                <p className="text-xs text-white/70">
                                  Cộng vào sức chứa trong thời gian quà còn hiệu lực.
                                </p>
                              )}
                              <p className="text-xs text-white/70">
                                Hạn mức hiện tại:{' '}
                                {number(
                                  resource === 'seo_articles'
                                    ? current?.seoLimit
                                    : resource === 'workMembers'
                                      ? current?.workMembers
                                      : current?.limits?.[resource],
                                )}
                              </p>
                            </>
                          )}
                          {kind === 'credit' && (
                            <>
                              <label className={label}>
                                AI Credit cộng thêm một lần
                                <input
                                  className={field}
                                  type="number"
                                  min={1}
                                  max={10000000}
                                  step={1}
                                  value={credit}
                                  onChange={(e) => setCredit(e.target.value)}
                                />
                              </label>
                              <p className="text-xs text-white/70">
                                Credit quà có ngày hết hạn riêng. Ưu tiên dùng quà gần hết hạn trước
                                credit đã mua.
                              </p>
                            </>
                          )}
                          {kind === 'time' && (
                            <div className="space-y-2">
                              <h3 className="font-medium">Gia hạn quyền lợi gói hiện tại</h3>
                              <p className="text-sm text-white/70">
                                Cộng từ ngày hết hạn nếu còn gói, hoặc từ hiện tại nếu gói đã hết
                                hạn. Bản xem trước sẽ xác nhận gói và ngày mới.
                              </p>
                            </div>
                          )}
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label className={label}>
                              {kind === 'time' ? 'Tặng thêm' : 'Thời gian sử dụng'}
                              <input
                                className={field}
                                type="number"
                                min={1}
                                max={unit === 'years' ? 10 : unit === 'months' ? 120 : 3660}
                                step={1}
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                              />
                            </label>
                            <label className={label}>
                              Đơn vị
                              <select
                                aria-label="Đơn vị"
                                className={field}
                                value={unit}
                                onChange={(e) => setUnit(e.target.value as typeof unit)}
                              >
                                <option value="days">Ngày</option>
                                <option value="months">Tháng</option>
                                <option value="years">Năm</option>
                              </select>
                            </label>
                          </div>
                          <details className="space-y-2 text-sm">
                            <summary className="cursor-pointer text-white/75">
                              Lên lịch bắt đầu
                            </summary>
                            <label className={label}>
                              Ngày giờ bắt đầu · Giờ Việt Nam
                              <input
                                className={field}
                                type="datetime-local"
                                value={startsAt}
                                onChange={(e) => setStartsAt(e.target.value)}
                              />
                            </label>
                            <p className="mt-1 text-xs text-white/65">
                              Để trống để áp dụng theo thời điểm nhận quà đã chọn.
                            </p>
                          </details>
                          <Button type="button" variant="outline" className="w-full" onClick={add}>
                            <Plus className="mr-1 h-4 w-4" />
                            Thêm vào quà tặng
                          </Button>
                        </fieldset>
                      </TabsContent>
                    </Tabs>
                  </>
                ) : (
                  <>
                    <h3 className="flex items-center gap-2 font-semibold">
                      <ShieldCheck className="h-4 w-4 text-emerald-300" />
                      Xem lại trước khi tặng
                    </h3>
                    <p className="text-sm text-white/75">
                      Quà tặng miễn phí, có thời hạn riêng. Hệ thống giữ gói đã mua và số lượng đã
                      sử dụng.
                    </p>
                    {preview?.items.map((i, index) => (
                      <div key={index} className="rounded-lg border border-white/15 p-3 text-sm">
                        <p className="font-medium">{title(i)}</p>
                        <p className="mt-1 text-xs text-white/70">
                          {date(i.startsAt)} → {date(i.endsAt)}
                        </p>
                        <p className="text-xs text-white/70">{itemDetail(i)}</p>
                      </div>
                    ))}
                    {preview?.warnings.map((w, i) => (
                      <p key={i} className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-100">
                        {w}
                      </p>
                    ))}
                    <p className="text-xs text-white/60">
                      Bản xem trước có hiệu lực đến {date(preview?.expiresAt)}.
                    </p>
                  </>
                )}
                <div className="grid gap-3">
                  <label className={label}>
                    Lý do tặng
                    <select
                      aria-label="Lý do tặng"
                      className={field}
                      disabled={busy || view === 'review'}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    >
                      <option>Chăm sóc khách hàng</option>
                      <option>Dùng thử tính năng</option>
                      <option>Bù thời gian gián đoạn</option>
                      <option>Chương trình đối tác</option>
                      <option>Chương trình khuyến mại</option>
                    </select>
                  </label>
                  <label className={label}>
                    Ghi chú nội bộ
                    <input
                      className={field}
                      disabled={busy || view === 'review'}
                      maxLength={1000}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ví dụ: Hỗ trợ khách mở rộng kênh"
                    />
                  </label>
                </div>
              </section>
              <aside
                className="min-w-0 space-y-4 border-t border-white/15 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0"
                aria-label="Danh sách quà và quyền lợi dự kiến"
              >
                <h3 className="font-semibold">
                  Quà sẽ tặng{' '}
                  <span className="ml-1 rounded-full border border-white/20 px-2 py-0.5 text-xs">
                    {items.length}
                  </span>
                </h3>
                {!items.length && (
                  <p className="text-sm text-white/65">
                    Chọn quyền lợi bên trái và thêm vào danh sách.
                  </p>
                )}
                <ul className="space-y-3">
                  {items.map((i, index) => (
                    <li
                      key={itemKey(i)}
                      className="flex min-w-0 justify-between gap-2 border-b border-white/10 pb-3"
                    >
                      <div className="min-w-0 text-sm">
                        <p className="break-words font-medium">{title(i)}</p>
                        <p className="mt-1 text-xs text-white/65">{itemDetail(i)}</p>
                      </div>
                      {view === 'edit' && (
                        <button
                          type="button"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/70 hover:bg-white/10"
                          aria-label={'Bỏ ' + title(i)}
                          disabled={busy}
                          onClick={() => {
                            setItems((old) => old.filter((_, n) => n !== index));
                            setPreview(null);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {view === 'review' && point ? (
                  <>
                    <label className={label}>
                      Thời điểm xem quyền lợi
                      <select
                        aria-label="Thời điểm xem quyền lợi"
                        className={field}
                        value={moment}
                        onChange={(e) => setMoment(Number(e.target.value))}
                      >
                        {preview?.timeline.map((p, index) => (
                          <option key={p.at} value={index}>
                            {date(p.at)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div aria-live="polite" className="space-y-3">
                      <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <span>Gói</span>
                        <strong>
                          {point.before.tier ?? 'Quyền riêng'} → {point.after.tier ?? 'Quyền riêng'}
                        </strong>
                      </div>
                      {changedRows(point.before, point.after).map((r) => (
                        <div
                          key={r.key}
                          data-gift-compare={r.key}
                          className="flex flex-wrap justify-between gap-2 border-b border-white/10 pb-2 text-sm"
                        >
                          <span>{r.label}</span>
                          <strong>
                            {number(r.before)} → {number(r.after)}
                          </strong>
                        </div>
                      ))}
                      {point.after.features
                        .filter((f) => !point.before.features.includes(f))
                        .map((f) => (
                          <p key={f} className="text-sm text-emerald-200">
                            Mở: {GIFT_FEATURE_LABELS[f] ?? f}
                          </p>
                        ))}
                      {preview?.items
                        .filter((i) => i.kind === 'limit' && i.period === 'once')
                        .map((i, n) => (
                          <p key={n} className="text-sm text-amber-100">
                            Bonus một lần: {title(i)} · Dùng đến {date(i.endsAt)}
                          </p>
                        ))}
                      {preview?.items
                        .filter((i) => i.kind === 'credit')
                        .map((i, n) => (
                          <p key={n} className="text-sm text-emerald-200">
                            Credit cộng thêm: {number(i.quantity)} · {date(i.startsAt)} →{' '}
                            {date(i.endsAt)}
                          </p>
                        ))}
                    </div>
                  </>
                ) : (
                  <p className="rounded-xl border border-white/15 bg-white/5 p-3 text-sm text-white/70">
                    Bấm “Xem lại quà tặng” để hệ thống tính ngày bắt đầu, ngày hết hạn và hạn mức
                    trước–sau.
                  </p>
                )}
                <p className="text-xs leading-5 text-white/65">
                  Hạn mức SEO dùng tháng lịch Việt Nam. Các lượt dùng khác theo chu kỳ tài nguyên
                  hiện tại. Quà không tự đặt lại số đã dùng.
                </p>
              </aside>
            </div>
          )}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/15 bg-[#103F34] px-5 py-4 sm:px-6">
          <p className="text-xs text-white/65">
            {view === 'history'
              ? 'Theo dõi quà đang dùng và lịch sử cấp/thu hồi.'
              : `${items.length} quyền lợi đã chọn · Chỉ cấp sau khi xác nhận`}
          </p>
          <div className="flex flex-wrap gap-2">
            {view === 'review' && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setView('edit');
                  setPreview(null);
                }}
              >
                Quay lại
              </Button>
            )}
            <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
              {view === 'history' ? 'Đóng' : 'Hủy'}
            </Button>
            {view !== 'history' && (
              <Button
                disabled={busy || !items.length || !data.data}
                onClick={() => void (view === 'review' ? confirm() : review())}
                className="bg-orange-500 text-black hover:bg-orange-400"
              >
                {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                {view === 'review' ? 'Xác nhận tặng' : 'Xem lại quà tặng →'}
              </Button>
            )}
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
