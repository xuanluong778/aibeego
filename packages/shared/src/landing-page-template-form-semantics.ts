/** Stable form meaning for template copy only. Never changes field keys or submission schemas. */
import type { LandingPageLeadFormField } from './landing-page-types';

export const DEFAULT_OPTIONAL_GIFT_EMAIL_LABEL = 'Email / Gmail (nhận quà tặng)';
export const DEFAULT_OPTIONAL_GIFT_EMAIL_PLACEHOLDER = 'Nhập Gmail của bạn (không bắt buộc)';
export const DEFAULT_OPTIONAL_GIFT_EMAIL_NOTE =
  'Không bắt buộc — điền thông tin Gmail để chúng tôi gửi quà tặng.';

export function createOptionalGiftEmailField(id = 'field_email'): LandingPageLeadFormField {
  return {
    id,
    name: 'email',
    label: DEFAULT_OPTIONAL_GIFT_EMAIL_LABEL,
    fieldType: 'email',
    required: false,
    placeholder: DEFAULT_OPTIONAL_GIFT_EMAIL_PLACEHOLDER,
  };
}

export function ensureOptionalGiftEmailInFields(
  fields: LandingPageLeadFormField[],
  idFactory: () => string = () => `f_${Math.random().toString(36).slice(2, 10)}`,
): LandingPageLeadFormField[] {
  const list = Array.isArray(fields) ? fields : [];
  if (list.some((f) => f.name === 'email' || f.fieldType === 'email')) return list;
  const phoneIdx = list.findIndex((f) => f.name === 'phone' || f.fieldType === 'tel');
  const next = [...list];
  const emailField = createOptionalGiftEmailField(idFactory());
  if (phoneIdx >= 0) next.splice(phoneIdx + 1, 0, emailField);
  else next.push(emailField);
  return next;
}

export type TemplateFormRole =
  'name' | 'phone' | 'email' | 'service' | 'date' | 'time' | 'message' | 'unknown';

export function templateFormRole(name = '', fieldType = ''): TemplateFormRole {
  const key = name
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  if (['name', 'full_name', 'fullname', 'customer_name', 'contact_name', 'ho_ten'].includes(key))
    return 'name';
  if (
    ['phone', 'phone_number', 'telephone', 'mobile', 'contact_phone'].includes(key) ||
    fieldType === 'tel'
  )
    return 'phone';
  if (['email', 'e_mail', 'contact_email'].includes(key) || fieldType === 'email') return 'email';
  if (
    ['service', 'service_id', 'service_name', 'treatment', 'product', 'product_service'].includes(
      key,
    )
  )
    return 'service';
  if (
    ['preferred_date', 'appointment_date', 'booking_date', 'date', 'preferred_datetime'].includes(
      key,
    )
  )
    return 'date';
  if (['preferred_time', 'appointment_time', 'time', 'time_slot'].includes(key)) return 'time';
  if (['message', 'notes', 'note', 'request', 'customer_need', 'needs'].includes(key))
    return 'message';
  return 'unknown';
}

export function templateFormCopy(
  role: TemplateFormRole,
  field: string,
  productName: string,
): string | undefined {
  const labels: Partial<Record<TemplateFormRole, string>> = {
    name: 'Họ và tên',
    phone: 'Số điện thoại',
    email: DEFAULT_OPTIONAL_GIFT_EMAIL_LABEL,
    service: 'Dịch vụ quan tâm',
    date: 'Thời gian mong muốn',
    time: 'Khung giờ mong muốn',
    message: 'Nội dung cần tư vấn',
  };
  const hints: Partial<Record<TemplateFormRole, string>> = {
    name: 'Nhập tên của bạn',
    phone: 'Số điện thoại liên hệ',
    email: DEFAULT_OPTIONAL_GIFT_EMAIL_PLACEHOLDER,
    service: productName,
    date: 'Ví dụ: ngày mai, buổi chiều',
    time: 'Ví dụ: buổi sáng',
    message: 'Chia sẻ điều bạn muốn được tư vấn',
  };
  return (field === 'label' ? labels : hints)[role];
}
