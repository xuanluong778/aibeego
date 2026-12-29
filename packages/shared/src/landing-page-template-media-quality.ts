/** Conservative metadata checks; a matching filename is not proof of a real treatment result. */
export function templateImageTopicMatch(
  productName: string,
  image: { name?: string; url?: string },
): 'matched' | 'mismatch' | 'unknown' {
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase();
  const service = fold(productName),
    media = fold(`${image.name || ''} ${image.url || ''}`);
  const brow = /chan may|dieu khac|phun may|brow/;
  const skin = /cham soc da|da mat|facial|skincare/;
  const relax = /yoga|meditat|massage|thu gian|duong sinh/;
  if (brow.test(service)) {
    if (brow.test(media)) return 'matched';
    if (
      skin.test(media) ||
      relax.test(media) ||
      /my pham|cosmetic|spa-0[123]\.(?:webp|jpg|png)/.test(media)
    )
      return 'mismatch';
  } else if (skin.test(service)) {
    if (skin.test(media)) return 'matched';
    if (brow.test(media) || /yoga|meditat/.test(media)) return 'mismatch';
  }
  return 'unknown';
}
