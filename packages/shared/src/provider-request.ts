/** One transport attempt only. A timeout does not prove that a send was rejected. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function requestProviderJson<T extends Record<string, any> = Record<string, any>>(
  url: string,
  init: RequestInit,
  timeoutMs = 20_000,
): Promise<{ response: Response; data: T }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, redirect: 'error' });
    const data = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('Invalid provider response');
    return { response, data: data as T };
  } finally {
    clearTimeout(timer);
  }
}

export function safeProviderMessage(value: unknown, secrets: string[] = []): string {
  let text = typeof value === 'string' ? value : 'Nhà cung cấp chưa xác nhận kết quả';
  for (const secret of secrets.filter(Boolean)) text = text.split(secret).join('[ẩn]');
  return text
    .replace(
      /(access_token|refresh_token|secret_key|api-key|authorization)([=:\s]+)[^\s&,;]+/gi,
      '$1$2[ẩn]',
    )
    .replace(/Bearer\s+[^\s,;]+/gi, 'Bearer [ẩn]')
    .slice(0, 500);
}
