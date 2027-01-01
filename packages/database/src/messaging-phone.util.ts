/**
 * Chuẩn hóa SĐT VN cho liên kết identity ↔ Customer/Lead.
 * Không dùng tên — chỉ phone đã xác minh mới auto-gợi ý liên kết.
 */
export function normalizeMessagingPhone(phone?: string | null): string | null {
  if (!phone?.trim()) return null;
  const trimmed = phone.trim();
  if (/[a-zA-Z]/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('84')) {
    // Valid VN international format: 84 + 9..10 digits (total 11..12 digits)
    if (digits.length === 11 || digits.length === 12) {
      return `0${digits.slice(2)}`;
    }
    return null;
  }
  if (digits.startsWith('0')) {
    return digits.length >= 10 && digits.length <= 11 ? digits : null;
  }
  // Local 9-digit number without leading zero (e.g. 901234567 -> 0901234567)
  if (digits.length === 9) {
    return `0${digits}`;
  }
  return null;
}

export function buildIntegrationScopeKey(params: {
  integrationId?: string | null;
  channel: string;
  channelAccountRef?: string | null;
}): string {
  if (params.integrationId) {
    return `integration:${params.integrationId}`;
  }
  const ref = params.channelAccountRef?.trim();
  if (!ref) {
    throw new Error('channelAccountRef bắt buộc khi chưa có integrationId');
  }
  return `${params.channel.toLowerCase()}:${ref}`;
}
