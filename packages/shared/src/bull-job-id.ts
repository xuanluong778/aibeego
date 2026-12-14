import { createHash } from 'crypto';

/** BullMQ custom jobId: no `:`, unique for distinct inputs (not a 1:1 char replace). */
const SAFE = /^[A-Za-z0-9._-]+$/;

export function sanitizeBullJobId(raw: string, maxLen = 120): string {
  const s = String(raw || '').trim();
  if (s && SAFE.test(s) && s.length <= maxLen) return s;
  const hash = createHash('sha256')
    .update(s || 'empty')
    .digest('hex')
    .slice(0, 20);
  const prefix = s
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, Math.max(0, maxLen - 21));
  const out = prefix ? `${prefix}-${hash}` : hash;
  return out.slice(0, maxLen);
}
