/**
 * Meta App Review — Fanpage Connect reviewer accounts (UI + OAuth mode).
 * Single source of truth for both API and web.
 */
export const FACEBOOK_PAGE_REVIEWER_EMAILS = [
  'xuanluongmarketing@gmail.com',
  'xuanluong778@gmail.com',
] as const;

const REVIEWER_EMAIL_SET = new Set<string>(
  FACEBOOK_PAGE_REVIEWER_EMAILS.map((e) => e.toLowerCase()),
);

/** Reviewer UI + Facebook Login for Business (config_id) OAuth. */
export function isFacebookPageReviewer(email: string | null | undefined): boolean {
  if (!email?.trim()) return false;
  return REVIEWER_EMAIL_SET.has(email.trim().toLowerCase());
}
