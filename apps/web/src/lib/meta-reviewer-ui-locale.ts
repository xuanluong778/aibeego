/** Helper for forced-English Meta reviewer locale overrides when present on user profile. */
export function isForcedEnglishUiUser(user?: { email?: string | null } | null): boolean {
  void user;
  return false;
}
