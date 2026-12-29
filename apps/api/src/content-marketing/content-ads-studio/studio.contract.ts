import { STUDIO_LIMITS, type StudioInput } from './studio.types';
import { normalizeStudioSource } from './studio.source';
export function normalizeStudioInput(raw: unknown): StudioInput {
  const p = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const str = (key: string, max: number = STUDIO_LIMITS.text) =>
    typeof p[key] === 'string' ? String(p[key]).trim().slice(0, max) : '';
  const modes = ['meta_ads', 'facebook_post'];
  if (p.mode !== undefined && !modes.includes(String(p.mode)))
    throw new Error('Chế độ kiểm tra không hợp lệ');
  const age = p.ageMin === undefined ? 18 : Number(p.ageMin);
  if (!Number.isInteger(age) || age < 13 || age > 65) throw new Error('Độ tuổi phải từ 13 đến 65');
  const categories = [
    'NONE',
    'HOUSING',
    'EMPLOYMENT',
    'CREDIT',
    'SOCIAL_ISSUES_ELECTIONS_POLITICS',
  ];
  const special = String(p.specialAdCategory || 'NONE');
  if (!categories.includes(special)) throw new Error('Nhóm quảng cáo không hợp lệ');
  const ids = p.assetIds === undefined ? [] : p.assetIds;
  if (
    !Array.isArray(ids) ||
    ids.length > STUDIO_LIMITS.assets ||
    ids.some((id) => typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id))
  )
    throw new Error('Danh sách tệp không hợp lệ (tối đa 6 tệp)');
  const offer = p.offer && typeof p.offer === 'object' ? (p.offer as Record<string, unknown>) : {};
  const type = ['none', 'discount', 'coupon', 'gift', 'combo', 'shipping'].includes(
    String(offer.type),
  )
    ? (String(offer.type) as StudioInput['offer']['type'])
    : 'none';
  const date = (v: unknown) =>
    typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : undefined;
  const startsAt = date(offer.startsAt),
    endsAt = date(offer.endsAt);
  if (startsAt && endsAt && startsAt > endsAt)
    throw new Error('Ngày kết thúc ưu đãi phải sau ngày bắt đầu');
  const quantity =
    offer.quantity === undefined || offer.quantity === '' ? undefined : Number(offer.quantity);
  if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 1))
    throw new Error('Số lượng ưu đãi phải là số nguyên dương');
  const source = normalizeStudioSource(p.source, ids as string[]);
  return {
    mode: p.mode === 'facebook_post' ? 'facebook_post' : 'meta_ads',
    headline: str('headline', 1000),
    primaryText: str('primaryText'),
    description: str('description', 5000),
    cta: str('cta', 500),
    productService: str('productService', 500),
    brandName: str('brandName', 200),
    audience: str('audience', 1000),
    country: str('country', 2).toUpperCase() || 'VN',
    ageMin: age,
    specialAdCategory: special as StudioInput['specialAdCategory'],
    goal: ['messages', 'appointments', 'leads', 'sales'].includes(String(p.goal))
      ? (p.goal as StudioInput['goal'])
      : 'messages',
    tone: str('tone', 100) || 'Rõ ràng, gần gũi',
    facts: str('facts', 5000),
    landingUrl: str('landingUrl', 2000),
    landingText: str('landingText', 30000),
    // A caller cannot assert that a remote page was fetched; server sets this after import.
    landingState: str('landingUrl') ? 'unavailable' : 'not_provided',
    assetIds: [...new Set(ids as string[])],
    ...(source ? { source } : {}),
    offer: {
      type,
      description:
        typeof offer.description === 'string' ? offer.description.trim().slice(0, 1000) : '',
      conditions:
        typeof offer.conditions === 'string' ? offer.conditions.trim().slice(0, 1000) : '',
      startsAt,
      endsAt,
      quantity,
      confirmed: offer.confirmed === true,
    },
  };
}
