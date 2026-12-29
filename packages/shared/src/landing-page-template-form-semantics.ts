/** Stable form meaning for template copy only. Never changes field keys or submission schemas. */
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
    email: 'Email',
    service: 'Dịch vụ quan tâm',
    date: 'Thời gian mong muốn',
    time: 'Khung giờ mong muốn',
    message: 'Nội dung cần tư vấn',
  };
  const hints: Partial<Record<TemplateFormRole, string>> = {
    name: 'Nhập tên của bạn',
    phone: 'Số điện thoại liên hệ',
    email: 'Email của bạn',
    service: productName,
    date: 'Ví dụ: ngày mai, buổi chiều',
    time: 'Ví dụ: buổi sáng',
    message: 'Chia sẻ điều bạn muốn được tư vấn',
  };
  return (field === 'label' ? labels : hints)[role];
}
