/** Ghép Fanpage → Bot theo tên (tránh gán nhầm bot mặc định org). */
export function normalizeFanpageLabel(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function fanpageNameMatchesBot(
  pageName: string,
  bot: { botName: string; businessName?: string | null },
): boolean {
  const pn = normalizeFanpageLabel(pageName);
  const bn = normalizeFanpageLabel(bot.botName || '');
  const bus = normalizeFanpageLabel(bot.businessName || '');
  if (bn.length >= 3 && (pn.includes(bn) || bn.includes(pn))) return true;
  if (bus.length >= 3 && (pn.includes(bus) || bus.includes(pn))) return true;
  return false;
}

export function resolveBotIdForFanpageName<
  T extends { id: string; botName: string; businessName?: string | null },
>(pageName: string, bots: T[], existingBotId?: string | null): string | null {
  if (!bots.length) return null;

  const byName = bots.find((b) => fanpageNameMatchesBot(pageName, b));
  if (byName) return byName.id;

  if (existingBotId && bots.some((b) => b.id === existingBotId)) {
    return existingBotId;
  }

  return bots[0]?.id ?? null;
}
