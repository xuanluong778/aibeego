import * as crypto from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;

function resolveSecretKey(): Buffer {
  const raw =
    process.env.SEO_SECRETS_KEY?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    'siteauto-local-seo-secrets-fallback-key';
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

export function encryptSecret(plainText: string): string {
  const value = (plainText ?? '').toString();
  if (!value) return '';
  const iv = crypto.randomBytes(IV_LEN);
  const key = resolveSecretKey();
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(cipherText: string): string {
  const raw = (cipherText ?? '').toString().trim();
  if (!raw) return '';
  const parts = raw.split(':');
  if (parts.length !== 3) return '';
  try {
    const [ivB64, tagB64, dataB64] = parts;
    if (!ivB64 || !tagB64 || !dataB64) return '';
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const encrypted = Buffer.from(dataB64, 'base64');
    const key = resolveSecretKey();
    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

export function maskSecret(plainText: string): string {
  const clean = (plainText ?? '').trim();
  if (!clean) return '****';
  if (clean.length <= 8) return `${clean.slice(0, 2)}****`;
  return `${clean.slice(0, 4)}...${clean.slice(-4)}`;
}
