/** Keep path separators/control characters out of stored names; retain the 200-unit limit. */
export function sanitizeStudioFilename(original: string): string {
  let result = '';
  const limit = Math.min(original.length, 200);
  for (let index = 0; index < limit; index++) {
    const character = original.charAt(index);
    const code = original.charCodeAt(index);
    result += code <= 0x1f || character === '/' || character === '\\' ? '_' : character;
  }
  return result;
}
