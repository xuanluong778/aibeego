import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LANDING_PAGE_SYSTEM_TEMPLATES,
  LP_MAX_BLOCKS,
  LP_ROW_MAX_COLUMNS,
  LP_ROW_PRESETS,
  addColumnToLpRow,
  appendRowToSectionBlocks,
  applyRowPresetToSectionBlocks,
  cloneLandingPageSpecWithNewIds,
  createEmptyLandingPageSpec,
  duplicateBlock,
  isRowLayoutEditingDisabled,
  previewReduceRowPreset,
  readSectionLpRows,
  resizeRowColumnPair,
  resolveRowViewportLayout,
  sanitizeLandingPageSpec,
  sanitizeLpRowConfig,
  sanitizeSectionRowRef,
  setRowColumnSpan,
  validateLandingPageBlocksLimit,
  validateLandingPageLayoutIntegrity,
  type LandingPageBlock,
  type LandingPageSpec,
} from '../../../packages/shared/src/index';

function makeBaseSpec(): LandingPageSpec {
  const base = createEmptyLandingPageSpec('MODERN');
  base.seo.title = 'Phase 1 Test Page';
  const secA: LandingPageBlock = {
    id: 'sec_a',
    type: 'Hero',
    enabled: true,
    spacing: 'md',
    background: null,
    variant: 'center',
    headline: 'Section A',
    subheadline: 'Sub A',
  };
  const secB: LandingPageBlock = {
    id: 'sec_b',
    type: 'Benefits',
    enabled: true,
    spacing: 'md',
    background: null,
    variant: 'grid',
    headline: 'Section B',
    items: [],
  };
  return { ...base, blocks: [secA, secB] };
}

function trackWidthPx(containerWidth: number, gap: number, span: number): number {
  const singleTrack = (containerWidth - 11 * gap) / 12;
  return singleTrack * span + (span - 1) * gap;
}

test('LPB1-S02-TC001..TC003: O-GRID presets 12-track spans & exact math W=1200 gap=24', () => {
  assert.equal(LP_ROW_MAX_COLUMNS, 12);
  const spec = makeBaseSpec();

  const presetExpectations: Array<{ id: (typeof LP_ROW_PRESETS)[number]['id']; spans: number[] }> = [
    { id: 'one-col', spans: [12] },
    { id: 'two-col', spans: [6, 6] },
    { id: 'three-col', spans: [4, 4, 4] },
    { id: 'four-col', spans: [3, 3, 3, 3] },
    { id: 'large-left', spans: [8, 4] },
    { id: 'large-right', spans: [4, 8] },
  ];

  for (const exp of presetExpectations) {
    const res = appendRowToSectionBlocks(spec.blocks, 'sec_b', exp.id);
    const rows = readSectionLpRows(res.blocks.find((b) => b.id === 'sec_b'));
    assert.equal(rows.length, 1);
    const row = rows[0]!;
    assert.equal(row.mode, 'grid12');
    assert.deepEqual(
      row.columns.map((c) => c.spanDesktop),
      exp.spans,
    );
    // Ensure zero fake child blocks were spawned inside the new empty row.
    assert.equal(res.blocks.length, spec.blocks.length);

    const desktop = resolveRowViewportLayout(row, 'desktop');
    assert.equal(desktop.gridTemplateColumns, 'repeat(12, minmax(0, 1fr))');
    assert.equal(desktop.gapX, 24);
    assert.equal(desktop.gapY, 16);
  }

  assert.equal(trackWidthPx(1200, 24, 12), 1200);
  assert.equal(trackWidthPx(1200, 24, 8), 792);
  assert.equal(trackWidthPx(1200, 24, 6), 588);
  assert.equal(trackWidthPx(1200, 24, 4), 384);
  assert.equal(trackWidthPx(1200, 24, 3), 282);
  assert.equal(trackWidthPx(1200, 24, 1), 78);
});

test('LPB1-S02-TC005: Equal mode 2->3->4->5 keeps equal repeat(N) without grid12 distortion', () => {
  const spec = makeBaseSpec();
  let state = appendRowToSectionBlocks(spec.blocks, 'sec_b', 'equal-2');
  const rowId = state.row.id;

  for (const targetCount of [3, 4, 5]) {
    const next = addColumnToLpRow(state.blocks, 'sec_b', rowId);
    state = { blocks: next.blocks, row: state.row };
    const rows = readSectionLpRows(next.blocks.find((b) => b.id === 'sec_b'));
    const row = rows[0]!;
    assert.equal(row.mode, 'equal');
    assert.equal(row.equalCount, targetCount);
    assert.equal(row.columns.length, targetCount);
    const desktop = resolveRowViewportLayout(row, 'desktop');
    assert.equal(desktop.gridTemplateColumns, `repeat(${targetCount}, minmax(0, 1fr))`);
  }
  const w5 = (1200 - 4 * 24) / 5;
  assert.ok(Math.abs(w5 - 220.8) < 0.01);
});

test('LPB1-S02-TC006: Row with 12 columns rejects 13th column atomically and permits new row', () => {
  const spec = makeBaseSpec();
  let blocks = appendRowToSectionBlocks(spec.blocks, 'sec_b', 'one-col').blocks;
  const rowId = readSectionLpRows(blocks[1])[0]!.id;
  for (let i = 1; i < 12; i++) {
    blocks = addColumnToLpRow(blocks, 'sec_b', rowId).blocks;
  }
  const cols12 = readSectionLpRows(blocks[1])[0]!.columns;
  assert.equal(cols12.length, 12);

  assert.throws(
    () => addColumnToLpRow(blocks, 'sec_b', rowId),
    /12 cột/,
  );
  // Snapshot untouched
  assert.equal(readSectionLpRows(blocks[1])[0]!.columns.length, 12);

  // Adding a new Row succeeds cleanly
  const withSecondRow = appendRowToSectionBlocks(blocks, 'sec_b', 'two-col', { afterRowId: rowId });
  assert.equal(readSectionLpRows(withSecondRow.blocks[1]).length, 2);
});

test('LPB1-S02-TC007 & TC004: Pair resize bounds [1..11] & reject invalid numeric spans', () => {
  const spec = makeBaseSpec();
  const { blocks: withRow, row } = appendRowToSectionBlocks(spec.blocks, 'sec_b', 'two-col');
  const col0Id = row.columns[0]!.id;
  const col1Id = row.columns[1]!.id;

  const resized = resizeRowColumnPair(withRow, 'sec_b', row.id, 0, 1, 2, 'desktop');
  const r1 = readSectionLpRows(resized[1])[0]!;
  assert.deepEqual(
    r1.columns.map((c) => c.spanDesktop),
    [8, 4],
  );

  // Clamp at minimum span 1 on extreme drag
  const extreme = resizeRowColumnPair(withRow, 'sec_b', row.id, 0, 1, 99, 'desktop');
  assert.deepEqual(
    readSectionLpRows(extreme[1])[0]!.columns.map((c) => c.spanDesktop),
    [11, 1],
  );

  // Invalid numeric inputs rejected on Desktop
  for (const bad of [0, 13, -1, 2.5, Number.NaN, undefined]) {
    assert.throws(() => setRowColumnSpan(withRow, 'sec_b', row.id, col0Id, bad, 'desktop'));
  }
  assert.equal(readSectionLpRows(withRow[1])[0]!.columns[0]!.spanDesktop, 6);
  assert.equal(readSectionLpRows(withRow[1])[0]!.columns[1]!.spanDesktop, 6);
  assert.ok(col1Id.length > 0);
});

test('LPB1-S02-TC008: Reduce preset 4+4+4 -> 6+6 moves C3 children to end of C2 preserving IDs', () => {
  const spec = makeBaseSpec();
  const { blocks: startBlocks, row } = appendRowToSectionBlocks(spec.blocks, 'sec_b', 'three-col');
  const [c0, c1, c2] = row.columns;

  const t1: LandingPageBlock = {
    id: 'txt_c1',
    type: 'Benefits',
    enabled: true,
    spacing: 'none',
    background: null,
    variant: 'list',
    headline: 'T1',
    items: [],
    sectionPlacement: { sectionId: 'sec_b', anchor: { kind: 'end' }, edge: 'after', row: { id: row.id, c: 0, colId: c0!.id } },
  };
  const img1: LandingPageBlock = {
    id: 'img_c2',
    type: 'Gallery',
    enabled: true,
    spacing: 'none',
    background: null,
    variant: 'grid',
    headline: 'IMG1',
    items: [],
    sectionPlacement: { sectionId: 'sec_b', anchor: { kind: 'end' }, edge: 'after', row: { id: row.id, c: 1, colId: c1!.id } },
  };
  const form1: LandingPageBlock = {
    id: 'frm_c3',
    type: 'LeadForm',
    enabled: true,
    spacing: 'none',
    background: null,
    variant: 'card',
    headline: 'FORM1',
    submitLabel: 'Gửi',
    fields: [{ id: 'fld_email', name: 'email', label: 'Email', type: 'email', required: true }],
    sectionPlacement: { sectionId: 'sec_b', anchor: { kind: 'end' }, edge: 'after', row: { id: row.id, c: 2, colId: c2!.id } },
  };
  const populated = [...startBlocks, t1, img1, form1];

  const preview = previewReduceRowPreset(populated, 'sec_b', row.id, 'two-col');
  assert.equal(preview.requiresConfirm, true);
  assert.deepEqual(preview.movedBlockIds, ['frm_c3']);
  assert.equal(preview.targetColIndex, 1);

  assert.throws(() =>
    applyRowPresetToSectionBlocks(populated, 'sec_b', row.id, 'two-col', { confirmReduce: false }),
  );

  const reduced = applyRowPresetToSectionBlocks(populated, 'sec_b', row.id, 'two-col', {
    confirmReduce: true,
  });
  const nextRow = readSectionLpRows(reduced.find((b) => b.id === 'sec_b'))[0]!;
  assert.deepEqual(
    nextRow.columns.map((c) => c.spanDesktop),
    [6, 6],
  );
  assert.equal(nextRow.columns[0]!.id, c0!.id);
  assert.equal(nextRow.columns[1]!.id, c1!.id);

  const c2Blocks = reduced.filter((b) => b.sectionPlacement?.row?.c === 1);
  assert.deepEqual(
    c2Blocks.map((b) => b.id),
    ['img_c2', 'frm_c3'],
  );
  const movedForm = reduced.find((b) => b.id === 'frm_c3')!;
  assert.equal(movedForm.sectionPlacement?.row?.colId, c1!.id);
  assert.equal((movedForm as { fields?: Array<{ id: string }> }).fields?.[0]?.id, 'fld_email');
});

test('LPB1-S06-TC001..TC004: Responsive fallback O-RESP, 0/false/transparent & reset inheritance', () => {
  const spec = makeBaseSpec();
  const { blocks, row } = appendRowToSectionBlocks(spec.blocks, 'sec_b', 'four-col');
  const d = resolveRowViewportLayout(row, 'desktop');
  const t = resolveRowViewportLayout(row, 'tablet');
  const m = resolveRowViewportLayout(row, 'mobile');
  assert.deepEqual(
    d.columns.map((c) => c.span),
    [3, 3, 3, 3],
  );
  assert.deepEqual(
    t.columns.map((c) => c.span),
    [6, 6, 6, 6],
  );
  assert.deepEqual(
    m.columns.map((c) => c.span),
    [12, 12, 12, 12],
  );

  // Preserve 0, false, transparent explicitly
  const customRow = {
    ...row,
    gapX: 0,
    gapY: 0,
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    bgType: 'transparent' as const,
    bgValue: 'transparent',
    hidden: false,
    columns: row.columns.map((c, idx) =>
      idx === 0 ? { ...c, spanMobile: 6, hidden: false, bgType: 'transparent' as const, padding: { top: 0, left: 0 } } : c,
    ),
  };
  const mCustom = resolveRowViewportLayout(customRow, 'mobile');
  assert.equal(mCustom.gapX, 0);
  assert.equal(mCustom.gapY, 0);
  assert.deepEqual(mCustom.padding, { top: 0, right: 0, bottom: 0, left: 0 });
  assert.equal(mCustom.bgValue, 'transparent');
  assert.equal(mCustom.hidden, false);
  assert.equal(mCustom.columns[0]!.span, 6);
  assert.equal(mCustom.columns[0]!.isSpanOverridden, true);

  // Reset mobile span inheritance without mutating Desktop
  const bAfterOverride = setRowColumnSpan(blocks, 'sec_b', row.id, row.columns[0]!.id, 12, 'mobile');
  const bAfterReset = setRowColumnSpan(bAfterOverride, 'sec_b', row.id, row.columns[0]!.id, undefined, 'mobile');
  const resetRow = readSectionLpRows(bAfterReset[1])[0]!;
  assert.equal(resetRow.columns[0]!.spanMobile, undefined);
  assert.equal(resetRow.columns[0]!.spanDesktop, 3);

  // Desktop-only hide, column borderRadius, colStyle & widthMode round-trip safely
  const desktopHiddenRow = sanitizeLpRowConfig({
    ...row,
    hiddenDesktop: true,
    colStyle: 'shadow',
    widthMode: 'full',
    columns: row.columns.map((c, idx) =>
      idx === 0 ? { ...c, hiddenDesktop: true, borderRadius: 16 } : c,
    ),
  })!;
  assert.equal(desktopHiddenRow.hiddenDesktop, true);
  assert.equal(desktopHiddenRow.colStyle, 'shadow');
  assert.equal(desktopHiddenRow.widthMode, 'full');
  assert.equal(desktopHiddenRow.columns[0]!.borderRadius, 16);
  assert.equal(resolveRowViewportLayout(desktopHiddenRow, 'desktop').hidden, true);
  assert.equal(resolveRowViewportLayout(desktopHiddenRow, 'mobile').hidden, false);
  assert.equal(resolveRowViewportLayout(desktopHiddenRow, 'desktop').columns[0]!.hidden, true);
  assert.equal(resolveRowViewportLayout(desktopHiddenRow, 'mobile').columns[0]!.hidden, false);
});

test('LPB1-S07-TC001..TC003: Atomic 80-block limit rejects >80 without truncation', () => {
  assert.equal(LP_MAX_BLOCKS, 80);
  const spec = makeBaseSpec();
  const blocks79: LandingPageBlock[] = Array.from({ length: 79 }, (_, i) => ({
    id: `blk_${i}`,
    type: 'Benefits',
    enabled: true,
    spacing: 'md',
    background: null,
    variant: 'list',
    headline: `Block ${i}`,
    items: [],
  }));
  assert.equal(validateLandingPageBlocksLimit(blocks79, 1).ok, true);
  assert.equal(validateLandingPageBlocksLimit(blocks79, 2).ok, false);

  const blocks81: LandingPageBlock[] = [
    ...blocks79,
    { ...blocks79[0]!, id: 'blk_79' },
    { ...blocks79[0]!, id: 'blk_80' },
  ];
  const integrity = validateLandingPageLayoutIntegrity({ ...spec, blocks: blocks81 });
  assert.equal(integrity.ok, false);
  assert.ok(integrity.errors.some((e) => /80 block/.test(e)));
});

test('LPB1-S07-TC007: Strict validation rejects duplicate colId, cross-section row, NaN/non-array, cycle', async () => {
  const base = makeBaseSpec();
  const rA = appendRowToSectionBlocks(base.blocks, 'sec_a', 'two-col').blocks;
  const rowA = readSectionLpRows(rA.find((b) => b.id === 'sec_a'))[0]!;

  // 1. Duplicate colId
  const dupColSpec = {
    ...base,
    blocks: [
      {
        ...base.blocks[0]!,
        style: { lpRows: [{ ...rowA, columns: [{ id: 'dup_c', spanDesktop: 6 }, { id: 'dup_c', spanDesktop: 6 }] }] },
      },
      base.blocks[1]!,
    ],
  };
  assert.equal(validateLandingPageLayoutIntegrity(dupColSpec).ok, false);

  // 2. Cross-section ownership (child claims sectionId='sec_b' while row.id belongs to 'sec_a')
  const crossSec = {
    ...base,
    blocks: [
      ...rA,
      {
        id: 'child_cross',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        background: null,
        variant: 'primary',
        headline: 'Bad',
        sectionPlacement: { sectionId: 'sec_b', anchor: { kind: 'end' }, edge: 'after', row: { id: rowA.id, c: 0 } },
      },
    ],
  };
  const crossRes = validateLandingPageLayoutIntegrity(crossSec);
  assert.equal(crossRes.ok, false);
  assert.ok(crossRes.errors.some((e) => /cross-section/.test(e)));

  // 3. NaN / non-array columns / c out of range
  const badTypes = {
    ...base,
    blocks: [
      {
        ...base.blocks[0]!,
        style: { lpRows: [{ id: 'row_bad', mode: 'grid12', columns: [{ id: 'c1', spanDesktop: Number.NaN }] }] },
      },
    ],
  };
  assert.equal(validateLandingPageLayoutIntegrity(badTypes).ok, false);
  assert.equal(
    validateLandingPageLayoutIntegrity({
      ...base,
      blocks: [{ ...base.blocks[0]!, style: { lpRows: [{ id: 'row_bad', mode: 'grid12', columns: 'bad' }] } }],
    }).ok,
    false,
  );

  // 4. Anchor cycle A -> B -> A
  const cycleSpec = {
    ...base,
    blocks: [
      base.blocks[0]!,
      {
        id: 'cy_1',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        background: null,
        variant: 'primary',
        headline: '1',
        sectionPlacement: { sectionId: 'sec_a', anchor: { kind: 'field', blockId: 'cy_2', field: '__whole' }, edge: 'after' },
      },
      {
        id: 'cy_2',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        background: null,
        variant: 'primary',
        headline: '2',
        sectionPlacement: { sectionId: 'sec_a', anchor: { kind: 'field', blockId: 'cy_1', field: '__whole' }, edge: 'after' },
      },
    ],
  };
  assert.equal(validateLandingPageLayoutIntegrity(cycleSpec).ok, false);
});

test('LPB1-S07-TC005-S08-TC006: Clone ID remap, Legacy preservation & Rollback safety', () => {
  const base = makeBaseSpec();
  const { blocks, row } = appendRowToSectionBlocks(base.blocks, 'sec_b', 'large-left');
  const child: LandingPageBlock = {
    id: 'btn_orig',
    type: 'CTA',
    enabled: true,
    spacing: 'none',
    background: null,
    variant: 'primary',
    headline: 'CTA',
    sectionPlacement: {
      sectionId: 'sec_b',
      anchor: { kind: 'end' },
      edge: 'after',
      row: { id: row.id, c: 1, colId: row.columns[1]!.id },
    },
  };
  const spec: LandingPageSpec = { ...base, blocks: [...blocks, child] };
  const cloned = cloneLandingPageSpecWithNewIds(spec);
  const clonedHost = cloned.blocks.find((b) => readSectionLpRows(b).length > 0)!;
  const clonedRow = readSectionLpRows(clonedHost)[0]!;
  const clonedChild = cloned.blocks.find((b) => b.sectionPlacement?.row)!;

  assert.notEqual(clonedHost.id, 'sec_b');
  assert.notEqual(clonedRow.id, row.id);
  assert.notEqual(clonedRow.columns[1]!.id, row.columns[1]!.id);
  assert.equal(clonedChild.sectionPlacement?.sectionId, clonedHost.id);
  assert.equal(clonedChild.sectionPlacement?.row?.id, clonedRow.id);
  assert.equal(clonedChild.sectionPlacement?.row?.colId, clonedRow.columns[1]!.id);
  assert.equal(validateLandingPageLayoutIntegrity(cloned).ok, true);

  // duplicateBlock regenerates row/col IDs
  const dupHost = duplicateBlock(blocks[1]!);
  assert.notEqual(dupHost.id, 'sec_b');
  assert.notEqual(readSectionLpRows(dupHost)[0]!.id, row.id);

  // Rollback flag preserves columns 5..12 (never clamps down to 4!)
  const row12 = Array.from({ length: 12 }, (_, idx) => ({ id: `col12_${idx}`, spanDesktop: 1 }));
  const flaggedSpec: LandingPageSpec = {
    ...base,
    meta: { rowLayoutDisabled: true },
    blocks: [
      {
        ...base.blocks[0]!,
        style: { lpRows: [{ id: 'row_12', mode: 'grid12', columns: row12 }] },
      },
      {
        id: 'el_c11',
        type: 'CTA',
        enabled: true,
        spacing: 'none',
        background: null,
        variant: 'primary',
        headline: 'C12',
        sectionPlacement: {
          sectionId: 'sec_a',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'row_12', c: 11, colId: 'col12_11' },
        },
      },
    ],
  };
  assert.equal(isRowLayoutEditingDisabled(flaggedSpec), true);
  const sanitizedFlagged = sanitizeLandingPageSpec(flaggedSpec);
  assert.equal(sanitizedFlagged.meta?.rowLayoutDisabled, true);
  assert.equal(readSectionLpRows(sanitizedFlagged.blocks[0])[0]!.columns.length, 12);
  assert.equal(sanitizedFlagged.blocks[1]!.sectionPlacement?.row?.c, 11);
  assert.deepEqual(sanitizeSectionRowRef({ id: 'row_12', c: 11 }), { id: 'row_12', c: 11 });

  // Validate all system templates pass strict layout integrity!
  for (const tpl of LANDING_PAGE_SYSTEM_TEMPLATES) {
    const res = validateLandingPageLayoutIntegrity(tpl.spec);
    assert.equal(res.ok, true, `System template ${tpl.slug} failed integrity: ${res.errors.join('; ')}`);
  }
});
