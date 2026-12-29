import type { TemplateContentProposal, TemplateContentSlot } from './landing-page-template-content';
import { parseTemplateVnd } from './landing-page-template-pricing';

export const TEMPLATE_CONTENT_TIMEZONE = 'Asia/Ho_Chi_Minh';

/** An explicit offset and a real calendar date are required; Date.parse alone normalizes Feb 30. */
export function isTemplateScheduleIso(value: string): boolean {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.exec(
      value,
    );
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, y, m, d, h, min, sec = '0', offset = ''] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return (
    Boolean(offset) &&
    date.getUTCFullYear() === Number(y) &&
    date.getUTCMonth() === Number(m) - 1 &&
    date.getUTCDate() === Number(d) &&
    Number(h) < 24 &&
    Number(min) < 60 &&
    Number(sec) < 60 &&
    (offset === 'Z' || (Number(offset.slice(1, 3)) <= 23 && Number(offset.slice(4)) < 60))
  );
}

/** Calendar wall time is interpreted in the Spa timezone, never the browser timezone. */
export function templateScheduleLocal(
  value?: string,
  timezone = TEMPLATE_CONTENT_TIMEZONE,
): string {
  if (!value || !isTemplateScheduleIso(value)) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(value));
    const get = (key: string) => parts.find((p) => p.type === key)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
  } catch {
    return '';
  }
}

export function templateScheduleToIso(local: string, timezone = TEMPLATE_CONTENT_TIMEZONE): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) || !isTemplateScheduleIso(`${local}:00Z`))
    throw new Error('Chọn ngày và giờ hợp lệ trên lịch.');
  const wall = Date.parse(`${local}:00Z`);
  let instant = wall;
  for (let i = 0; i < 3; i++) {
    const formatted = templateScheduleLocal(new Date(instant).toISOString(), timezone);
    if (!formatted) throw new Error('Múi giờ Spa không hợp lệ.');
    instant += wall - Date.parse(`${formatted}:00Z`);
  }
  const iso = new Date(instant).toISOString();
  if (templateScheduleLocal(iso, timezone) !== local)
    throw new Error('Thời điểm này không tồn tại trong múi giờ đã chọn.');
  return iso;
}

export function templateContentControlError(
  slot: TemplateContentSlot,
  text: string,
  now = Date.now(),
): string {
  if (slot.blockType === 'Countdown' && slot.field === 'endsAt') {
    if (!isTemplateScheduleIso(text))
      return 'Chọn ngày và giờ kết thúc bằng lịch. Không nhập mô tả vào ô ngày.';
    if (Date.parse(text) !== Date.parse(slot.current) && Date.parse(text) <= now)
      return 'Ngày kết thúc mới phải ở tương lai. Lịch cũ không được tự gia hạn.';
  }
  if (
    slot.blockType === 'Countdown' &&
    slot.field === 'clockMode' &&
    !['timer', 'offer'].includes(text)
  )
    return 'Chọn chế độ Đếm ngược hoặc Chỉ hiển thị ưu đãi.';
  if (
    ['Countdown', 'Pricing'].includes(slot.blockType) &&
    ['price', 'originalPrice'].includes(slot.field) &&
    text !== slot.current
  ) {
    try {
      if (parseTemplateVnd(text) === undefined) return 'Nhập giá bằng số tiền VNĐ đã xác nhận.';
    } catch (error) {
      return error instanceof Error ? error.message : 'Giá không hợp lệ.';
    }
  }
  return '';
}

export function templateContentControlIssues(
  slots: TemplateContentSlot[],
  proposals: TemplateContentProposal[],
  selectedIds: string[],
  now = Date.now(),
): { slotId: string; message: string }[] {
  const selected = new Set(selectedIds),
    byId = new Map(proposals.map((p) => [p.slotId, p]));
  const issues: { slotId: string; message: string }[] = [];
  for (const slot of slots) {
    const p = byId.get(slot.id);
    if (
      !selected.has(slot.id) ||
      !p ||
      slot.kind !== 'text' ||
      p.action === 'clear' ||
      p.action === 'hide'
    )
      continue;
    const message = templateContentControlError(slot, p.text || '', now);
    if (message) issues.push({ slotId: slot.id, message });
  }
  for (const price of slots.filter(
    (s) => ['Countdown', 'Pricing'].includes(s.blockType) && s.field === 'price',
  )) {
    const original = slots.find(
      (s) =>
        s.blockId === price.blockId && s.itemId === price.itemId && s.field === 'originalPrice',
    );
    if (!original || ![price.id, original.id].some((id) => selected.has(id))) continue;
    const nextValue = (slot: TemplateContentSlot) =>
      selected.has(slot.id) ? (byId.get(slot.id)?.text ?? slot.current) : slot.current;
    const saleText = nextValue(price),
      originalText = nextValue(original);
    if (saleText === price.current && originalText === original.current) continue;
    try {
      const sale = parseTemplateVnd(saleText),
        old = parseTemplateVnd(originalText);
      if (sale !== undefined && old !== undefined && sale >= old)
        issues.push({ slotId: price.id, message: 'Giá ưu đãi phải nhỏ hơn giá gốc.' });
    } catch {
      /* The per-field error above handles invalid newly entered values. Legacy strings are preserved. */
    }
  }
  return issues;
}
