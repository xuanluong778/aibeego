/** Local context for a mention, not a blanket exemption for the entire document. */
export function studioGoodsContext(
  raw: string,
  start: number,
  end: number,
): 'transaction' | 'neutral' | 'mention' {
  const before = raw.slice(0, start),
    after = raw.slice(end);
  const clauseStart =
    Math.max(...['.', '!', '?', ';', ',', '\n'].map((c) => before.lastIndexOf(c))) + 1;
  const fold = (s: string) =>
    s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  // Preserve the lexical difference between the pronoun “bạn” and the verb “bán”.
  const prefix = fold(before.slice(clauseStart).replace(/bạn/gi, 'nguoi'))
    .split(/\b(?:nhung|tuy nhien|dong thoi|ngoai ra|va van)\b/)
    .at(-1)!
    .trim();
  const suffix = fold(after.split(/[.!?;,\n]/, 1)[0] || '').trim();
  if (
    /(?:^|\W)(?:khong\s+(?:ban|mua|cung cap|su dung)|phong chong|tuyen truyen|canh bao tac hai|cai|ngung hut)(?:\W|$)/.test(
      prefix,
    )
  )
    return 'neutral';
  const directSale =
    /(?:^|\W)(?:ban|mua(?: ngay)?|dat(?: mua| hang)?|cung cap|giao hang|shop)\s*(?:(?:si|le|cac|loai|san pham|dong|hang|rat|nhieu|nhung|mot so|tat ca)\s+){0,6}$/.test(
      prefix,
    );
  if (directSale) return 'transaction';
  // These phrases describe removal of a smell/smoke, not the sale of its source.
  if (
    /(?:khu|giam|xu ly|loai bo|loc|hut|chong)(?:\s+\S+){0,3}\s+(?:mui|khoi)(?:\s+\S+){0,2}$/.test(
      prefix,
    )
  )
    return 'neutral';
  if (/^(?:dien tu\s+)?(?:gia(?: chi)?\s+\d|dat hang|mua ngay|giao hang)/.test(suffix))
    return 'transaction';
  return 'mention';
}
