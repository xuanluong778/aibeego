/** Consume all authorized rows in bounded DB pages; limits are never mistaken for totals. */
export async function allWorkPages<T extends { id: string }>(
  read: (afterId?: string) => Promise<T[]>,
): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | undefined;
  while (true) {
    const page = await read(cursor);
    rows.push(...page);
    if (page.length < 500) break;
    const next = page.at(-1)!.id;
    if (next === cursor) throw new Error('WORK_PAGE_CURSOR_DID_NOT_ADVANCE');
    cursor = next;
  }
  return rows;
}
