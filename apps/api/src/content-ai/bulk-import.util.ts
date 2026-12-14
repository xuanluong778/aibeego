import * as zlib from 'zlib';

export type ParsedBulkRow = {
  primaryKeyword: string;
  title?: string;
  secondaryKeywords?: string;
  metaDescription?: string;
  outlineContent?: string;
  competitorUrl?: string;
  targetWordCount?: number;
  clusterName?: string;
};

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function readZipEntries(buf: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= buf.length) {
    const sig = buf.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const flags = buf.readUInt16LE(offset + 6);
    const method = buf.readUInt16LE(offset + 8);
    let compSize = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = buf.subarray(nameStart, nameStart + nameLen).toString('utf8');

    // If bit 3 (data descriptor) is set and compSize is 0, scan for PK\x07\x08 or next PK\x03\x04
    if ((flags & 0x08) !== 0 && compSize === 0) {
      const nextSig = buf.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), dataStart);
      const ddSig = buf.indexOf(Buffer.from([0x50, 0x4b, 0x07, 0x08]), dataStart);
      if (ddSig !== -1 && (nextSig === -1 || ddSig < nextSig)) {
        compSize = ddSig - dataStart;
      } else if (nextSig !== -1) {
        compSize = nextSig - dataStart;
      } else {
        compSize = buf.length - dataStart;
      }
    }

    const compData = buf.subarray(dataStart, dataStart + compSize);
    let data: Buffer;
    if (method === 0) {
      data = compData;
    } else if (method === 8) {
      try {
        data = zlib.inflateRawSync(compData);
      } catch {
        data = Buffer.alloc(0);
      }
    } else {
      data = Buffer.alloc(0);
    }
    entries.set(fileName, data);

    let nextOffset = dataStart + compSize;
    if ((flags & 0x08) !== 0) {
      if (buf.subarray(nextOffset, nextOffset + 4).equals(Buffer.from([0x50, 0x4b, 0x07, 0x08]))) {
        nextOffset += 16;
      } else {
        nextOffset += 12;
      }
    }
    offset = nextOffset;
  }
  return entries;
}

function colLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

export function parseXlsxRows(buf: Buffer): string[][] {
  const entries = readZipEntries(buf);
  const sharedStrings: string[] = [];
  const ssBuf = entries.get('xl/sharedStrings.xml');
  if (ssBuf) {
    const ssXml = ssBuf.toString('utf8');
    const siMatches = [...ssXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)];
    for (const m of siMatches) {
      const siBody = m[1] ?? '';
      const tMatches = [...siBody.matchAll(/<t(?:\s+[^>]*)?>([\s\S]*?)<\/t>/g)];
      sharedStrings.push(decodeXmlEntities(tMatches.map((t) => t[1] ?? '').join('')));
    }
  }

  let sheetBuf: Buffer | undefined = entries.get('xl/worksheets/sheet1.xml');
  if (!sheetBuf) {
    for (const [k, v] of entries.entries()) {
      if (k.startsWith('xl/worksheets/sheet') && k.endsWith('.xml')) {
        sheetBuf = v;
        break;
      }
    }
  }
  if (!sheetBuf) return [];

  const xml = sheetBuf.toString('utf8');
  const rows: string[][] = [];
  const rowMatches = [...xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)];
  for (const rm of rowMatches) {
    const rowCells: string[] = [];
    const rowBody = rm[1] ?? '';
    const cellMatches = [...rowBody.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)];
    for (const cm of cellMatches) {
      const attrs = cm[1] ?? '';
      const body = cm[2] ?? '';
      const refM = attrs.match(/\br=["']([A-Z]+)\d+["']/);
      const colIdx = refM?.[1] ? colLettersToIndex(refM[1]) : rowCells.length;
      const typeM = attrs.match(/\bt=["']([^"']+)["']/);
      const cellType = typeM?.[1] ?? '';

      let val = '';
      if (cellType === 'inlineStr') {
        const tM = body.match(/<t(?:\s+[^>]*)?>([\s\S]*?)<\/t>/);
        val = tM?.[1] ? decodeXmlEntities(tM[1]) : '';
      } else {
        const vM = body.match(/<v>([\s\S]*?)<\/v>/);
        const rawV = vM?.[1] ?? '';
        if (cellType === 's') {
          val = sharedStrings[Number(rawV)] ?? '';
        } else {
          val = decodeXmlEntities(rawV);
        }
      }
      while (rowCells.length <= colIdx) rowCells.push('');
      rowCells[colIdx] = val.trim();
    }
    if (rowCells.some((c) => c !== '')) rows.push(rowCells);
  }
  return rows;
}

export function parseCsvRows(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const delim =
    (firstLine.match(/\t/g) || []).length > (firstLine.match(/,/g) || []).length
      ? '\t'
      : (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length
        ? ';'
        : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

export function parseBulkKeywordsText(
  rawText: string,
  importMode: 'normal' | 'clustered' = 'normal',
): ParsedBulkRow[] {
  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const results: ParsedBulkRow[] = [];
  for (const line of lines) {
    if (line.includes('|')) {
      const parts = line.split('|').map((p) => p.trim());
      if (parts[0]) {
        results.push({
          primaryKeyword: parts[0],
          title: parts[1] || undefined,
          metaDescription: parts[2] || undefined,
          outlineContent: parts[3] || undefined,
        });
      }
      continue;
    }
    const tokens = line
      .split(/[,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (importMode === 'clustered' && tokens.length > 1) {
      results.push({
        primaryKeyword: tokens[0] ?? '',
        secondaryKeywords: tokens.slice(1).join(', '),
      });
    } else {
      for (const t of tokens) {
        results.push({ primaryKeyword: t });
      }
    }
  }
  return results;
}

export function rowsToBulkItems(
  rows: string[][],
  importMode: 'normal' | 'clustered' = 'normal',
): ParsedBulkRow[] {
  if (rows.length === 0) return [];
  const header = (rows[0] ?? []).map((h) => h.toLowerCase());
  const looksLikeHeader = header.some((h) =>
    ['keyword', 'từ khóa', 'tu khoa', 'primary_keyword', 'title', 'cluster', 'nhóm'].some((k) =>
      h.includes(k),
    ),
  );

  const startIdx = looksLikeHeader ? 1 : 0;
  const colIndex = (keys: string[], fallback: number): number => {
    if (!looksLikeHeader) return fallback;
    const idx = header.findIndex((h) => keys.some((k) => h.includes(k)));
    return idx >= 0 ? idx : -1;
  };

  const kwCol = colIndex(['keyword', 'từ khóa chính', 'tu khoa', 'primary'], 0);
  const titleCol = colIndex(['title', 'tiêu đề'], looksLikeHeader ? -1 : 1);
  const metaCol = colIndex(['meta', 'mô tả'], looksLikeHeader ? -1 : 2);
  const outlineCol = colIndex(['outline', 'dàn ý'], looksLikeHeader ? -1 : 3);
  const wcCol = colIndex(['word_count', 'word count', 'target_word', 'số từ', 'so tu', 'wc'], -1);
  const compCol = colIndex(['competitor', 'đối thủ', 'url'], -1);
  const clusterCol = colIndex(['cluster', 'nhóm', 'group'], -1);
  const secCol = colIndex(['secondary', 'từ khóa phụ', 'sub'], -1);

  const items: ParsedBulkRow[] = [];
  const clusterMap = new Map<string, ParsedBulkRow>();

  for (let i = startIdx; i < rows.length; i++) {
    const r = rows[i];
    if (!r) continue;
    const kw = (r[kwCol >= 0 ? kwCol : 0] || '').trim();
    if (!kw) continue;

    const clusterKey = clusterCol >= 0 ? (r[clusterCol] || '').trim() : '';
    const wcRaw = wcCol >= 0 ? Number(r[wcCol]) : NaN;
    const item: ParsedBulkRow = {
      primaryKeyword: kw,
      title: titleCol >= 0 ? r[titleCol] || undefined : undefined,
      metaDescription: metaCol >= 0 ? r[metaCol] || undefined : undefined,
      outlineContent: outlineCol >= 0 ? r[outlineCol] || undefined : undefined,
      targetWordCount: Number.isFinite(wcRaw) && wcRaw >= 200 ? Math.round(wcRaw) : undefined,
      competitorUrl: compCol >= 0 ? r[compCol] || undefined : undefined,
      secondaryKeywords: secCol >= 0 ? r[secCol] || undefined : undefined,
      clusterName: clusterKey || undefined,
    };

    if (importMode === 'clustered' && clusterKey) {
      const existing = clusterMap.get(clusterKey);
      if (existing) {
        existing.secondaryKeywords = [existing.secondaryKeywords, kw].filter(Boolean).join(', ');
      } else {
        clusterMap.set(clusterKey, item);
        items.push(item);
      }
    } else {
      items.push(item);
    }
  }

  return items;
}
