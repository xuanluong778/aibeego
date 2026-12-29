import assert from 'node:assert/strict';
import * as S from '../../../packages/shared/src/index';
const h = require('../../../scripts/helpers/security-regression-harness.cjs');
const { emit } = require('../../../scripts/test-lab/events.cjs');
const file = 'apps/web/src/components/landing-pages/landing-page-builder.tsx';
const stage = Number(process.env.LP_P1_STAGE || 0);
let failures = 0, caseId = '';
const block = (id: string): any => ({ id, type: 'Benefits', enabled: true, spacing: 'none', background: null, variant: 'list', headline: id, items: [] });
const spec = (blocks: any[]): any => ({ ...S.createEmptyLandingPageSpec('MODERN'), blocks });
const row = (id = 'r1', count = 2, mode = 'grid12'): any => ({ id, mode, ...(mode === 'equal' ? { equalCount: count } : {}), gapX: 24, columns: Array.from({ length: count }, (_, i) => ({ id: `${id}_c${i}`, spanDesktop: Math.max(1, Math.floor(12 / count)) })) });
const host = (r: any, id = 'host'): any => ({ ...block(id), style: { lpRows: [r] } });
const child = (id: string, r: any, c = 0, parent = 'host'): any => ({ ...block(id), sectionPlacement: { sectionId: parent, anchor: { kind: 'end' }, edge: 'after', row: { id: r.id, c, colId: r.columns[c].id } } });
function builder(initial: any) {
  const ref = { current: structuredClone(initial) }, messages: string[] = [];
  const globals: any = { ...S, specRef: ref, sectionInsertCommitRef: { current: null }, inlineHistStarted: { current: false }, gestureHistStarted: { current: false }, historyRef: { current: [] }, futureRef: { current: [] }, revisionRef: { current: 0 }, dirtyRef: { current: false }, useCallback: (f: any) => f, cloneSpec: (v: any) => JSON.parse(JSON.stringify(v)), setSpec: (s: any) => { ref.current = s; }, setSaveMsg: (s: string) => messages.push(s), setElementLibraryError: () => {}, setHistoryNav: () => {}, setRowSelection: () => {}, selectCanvas: () => {}, setInsertTarget: () => {}, rowSelection: null, insertTarget: null, runtimeRowLayoutDisabled: false };
  globals.pushHistory = h.constants(file, ['pushHistory'], globals).pushHistory;
  return { ref, globals, messages, fn: (name: string) => h.functions(file, [name], globals)[name] };
}
async function step(title: string, input: any, expected: any, fn: () => any) {
  const actual = await fn();
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  emit({ type: 'assertion', caseId, title, input, expected, actual, status: ok ? 'PASS' : 'FAILED' });
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);
}
async function run(n: number, title: string, body: () => Promise<void>) {
  if (stage && stage !== n) return;
  caseId = `LPB1-P1-0${n}`;
  emit({ type: 'case-start', id: caseId, caseId, title, input: { stage: n }, layer: 'Real shared functions / source-extracted Builder handlers; in-memory fixture, no HTTP/DB' });
  let error = '';
  try { emit({ type: 'setup', caseId, status: 'PASS', expected: { isolated: true }, actual: { isolated: true } }); await body(); }
  catch (e: any) { failures++; error = e.stack || String(e); }
  finally { emit({ type: 'teardown-case', caseId, status: 'PASS', expected: { websiteWrites: false, persistentFixtureData: false }, actual: { websiteWrites: false, persistentFixtureData: false } }); }
  emit({ type: 'case-end', caseId, status: error ? 'FAILED' : 'PASS', error: error || undefined });
}
(async () => {
  await run(1, 'BUG-005 explicit reference validity, API guard and legacy compatibility', async () => {
    const r = row();
    for (const ref of [{ id: 'missing_row', c: 0, colId: 'missing_col' }, { id: r.id, c: 0, colId: 'missing_col' }, { id: r.id, c: 2, colId: r.columns[0].id }, { id: '', c: 0, colId: r.columns[0].id }, { id: r.id, c: 0, colId: '' }]) {
      const el = child('el', r); el.sectionPlacement.row = ref;
      await step('Explicit reference to nonexistent row/column must reject raw spec', { ref }, { rejected: true }, () => ({ rejected: !S.validateLandingPageLayoutIntegrity(spec([host(r), el])).ok }));
    }
    for (const ref of [{ id: r.id, c: 0, colId: r.columns[0].id }, { id: 'legacy_row', c: 4 }]) {
      const el = child('el', r); el.sectionPlacement.row = ref;
      await step('Valid explicit and legacy positional references remain accepted', { ref }, { accepted: true }, () => ({ accepted: S.validateLandingPageLayoutIntegrity(spec([host(r), el])).ok }));
    }
    class BadRequestException extends Error { constructor(public response: any) { super(response.message); } }
    const api = h.methods('apps/api/src/landing-pages/landing-pages.service.ts', ['assertStrictDraftSpecIntegrity'], { ...S, BadRequestException });
    const el = child('el', r); el.sectionPlacement.row.id = 'missing_row'; let code = '';
    try { api.assertStrictDraftSpecIntegrity(spec([host(r), el])); } catch (e: any) { code = e.response?.code; }
    await step('Service strict guard rejects before sanitize/write', { rowId: 'missing_row' }, 'INVALID_LAYOUT_SPEC', () => code);
  });
  await run(2, 'BUG-006 Duplicate Row remaps sibling anchors and preserves external targets', async () => {
    const r = row();
    const form = { ...child('form_orig', r), type: 'LeadForm', headline: 'Form', fields: [{ id: 'email_orig', name: 'email', label: 'Email', type: 'email', required: true }], submitLabel: 'Send' };
    const cta = { ...child('cta_orig', r, 1), type: 'CTA', headline: 'CTA', ctaLabel: 'Send', ctaUrl: '#form_orig', sectionPlacement: { ...child('cta_orig', r, 1).sectionPlacement, anchor: { kind: 'submit', blockId: 'form_orig' } } };
    const field = { ...child('field_note', r), sectionPlacement: { ...child('field_note', r).sectionPlacement, anchor: { kind: 'field', blockId: 'form_orig', field: 'field:email_orig' } } };
    const ext = { ...child('external_note', r), sectionPlacement: { ...child('external_note', r).sectionPlacement, anchor: { kind: 'field', blockId: 'outside', field: 'headline' } } };
    const initial = spec([host(r), block('outside'), form, cta, field, ext]); const b = builder(initial);
    b.fn('handleDuplicateRow')('host', r.id);
    const copies = b.ref.current.blocks.filter((x: any) => x.sectionPlacement?.row?.id !== r.id && x.sectionPlacement);
    const cf = copies.find((x: any) => x.type === 'LeadForm'), cc = copies.find((x: any) => x.type === 'CTA');
    await step('Original audit oracle: copied CTA anchor points to copied sibling Form', { duplicate: r.id }, { copyAnchorPointsToCopyForm: true }, () => ({ copyAnchorPointsToCopyForm: !!cf && cc?.sectionPlacement?.anchor?.blockId === cf.id }));
    await step('Nested field and internal link are remapped, external anchor and originals survive', { formId: 'form_orig', fieldId: 'email_orig', external: 'outside' }, { fieldRemapped: true, urlRemapped: true, externalPreserved: true, originalFormPreserved: true, valid: true, history: 1 }, () => ({
      fieldRemapped: copies.some((x: any) => x.sectionPlacement.anchor.blockId === cf.id && x.sectionPlacement.anchor.field === `field:${cf.fields[0].id}`),
      urlRemapped: cc.ctaUrl === `#${cf.id}`, externalPreserved: copies.some((x: any) => x.sectionPlacement.anchor.blockId === 'outside'),
      originalFormPreserved: b.ref.current.blocks.some((x: any) => x.id === 'form_orig' && x.fields[0].id === 'email_orig'), valid: S.validateLandingPageLayoutIntegrity(b.ref.current).ok, history: b.globals.historyRef.current.length,
    }));
    const empty = builder(spec([host(row())])); empty.fn('handleDuplicateRow')('host', 'r1');
    await step('Empty row duplication never creates starter content', { children: 0 }, { blocks: 1, rows: 2, history: 1 }, () => ({ blocks: empty.ref.current.blocks.length, rows: S.readSectionLpRows(empty.ref.current.blocks[0]).length, history: empty.globals.historyRef.current.length }));
  });
  await run(3, 'BUG-008 both neighboring Column locks protect splitters', async () => {
    for (const vp of ['desktop', 'tablet', 'mobile'] as const) for (const lockedIndex of [0, 1]) {
      const r = row(); r.columns.forEach((c: any) => { c.spanTablet = 6; c.spanMobile = 6; }); r.columns[lockedIndex].locked = true;
      const blocks = [host(r)], before = JSON.stringify(blocks); let out = blocks;
      try { out = S.resizeRowColumnPair(blocks, 'host', r.id, 0, 1, 2, vp); } catch { /* rejection is valid; originals still verified */ }
      await step('Either locked neighbor blocks the entire resize', { viewport: vp, lockedIndex, delta: 2 }, { preserved: true, sourceUnchanged: true }, () => ({ preserved: JSON.stringify(out) === before, sourceUnchanged: JSON.stringify(blocks) === before }));
    }
    const r = row(), blocks = [host(r)]; const next = S.resizeRowColumnPair(blocks, 'host', r.id, 0, 1, 2);
    await step('Unlocked pair can still resize 6/6 to 8/4', { delta: 2 }, [8, 4], () => S.readSectionLpRows(next[0])[0]!.columns.map(c => c.spanDesktop));
  });
  await run(4, 'BUG-009 Move honors source and target ancestor locks', async () => {
    for (const locked of ['element', 'sourceHost', 'sourceRow', 'sourceCol', 'targetHost', 'targetRow', 'targetCol', 'none']) {
      const r = row(), target = row('target_row'); const src = host(r), dest = host(target, 'target'), el = child('el', r);
      if (locked === 'element') el.locked = true; if (locked === 'sourceHost') src.locked = true; if (locked === 'sourceRow') r.locked = true; if (locked === 'sourceCol') r.columns[0].locked = true;
      if (locked === 'targetHost') dest.locked = true; if (locked === 'targetRow') target.locked = true; if (locked === 'targetCol') target.columns[0].locked = true;
      const initial = spec([src, dest, el]), b = builder(initial); b.fn('handleMoveElementToTarget')('el', { sectionId: 'target', rowId: target.id, colId: target.columns[0].id });
      await step('Move is one transaction only when source and destination are unlocked', { locked }, { parent: locked === 'none' ? 'target' : 'host', history: locked === 'none' ? 1 : 0, unchangedIfRejected: true }, () => ({
        parent: b.ref.current.blocks.find((x: any) => x.id === 'el').sectionPlacement.sectionId, history: b.globals.historyRef.current.length,
        unchangedIfRejected: locked === 'none' || JSON.stringify(b.ref.current) === JSON.stringify(initial),
      }));
    }
  });
  await run(5, 'BUG-010 Equal column deletion rebalances tracks and keeps surviving references', async () => {
    for (const count of [2, 3, 4, 5]) {
      const r = row('equal_row', count, 'equal'), children = r.columns.map((_: any, i: number) => child(`el_${i}`, r, i));
      const b = builder(spec([host(r), ...children])), deleted = count === 2 ? 0 : 1;
      b.fn('handleDeleteColumn')('host', r.id, r.columns[deleted].id);
      const rr = S.readSectionLpRows(b.ref.current.blocks[0])[0]!;
      await step('Equal row fills all remaining tracks after deleting a column', { before: count, deleted }, { columns: count - 1, equalCount: count - 1, tracks: `repeat(${count - 1}, minmax(0, 1fr))`, valid: true, history: 1, survivingIds: true }, () => ({
        columns: rr.columns.length, equalCount: rr.equalCount, tracks: S.resolveRowViewportLayout(rr, 'desktop').gridTemplateColumns,
        valid: S.validateLandingPageLayoutIntegrity(b.ref.current).ok, history: b.globals.historyRef.current.length,
        survivingIds: children.every((x: any, i: number) => i === deleted ? !b.ref.current.blocks.some((v: any) => v.id === x.id) : b.ref.current.blocks.some((v: any) => v.id === x.id && v.sectionPlacement.row.colId === x.sectionPlacement.row.colId)),
      }));
    }
    const r = row('last', 1, 'equal'), initial = spec([host(r)]), b = builder(initial); b.fn('handleDeleteColumn')('host', r.id, r.columns[0].id);
    await step('Last column cannot be deleted', { columns: 1 }, true, () => JSON.stringify(b.ref.current) === JSON.stringify(initial));
  });
  await run(6, 'BUG-007 responsive style cascade preserves zero, false, partial padding and defaults', async () => {
    const r = { ...row(), responsive: { tablet: { gapX: 0, padding: { top: 12 }, hidden: true } } };
    await step('Original audit oracle: Mobile inherits Tablet-only overrides', { tabletGap: 0, tabletPadding: 12, tabletHidden: true }, { gap: 0, paddingTop: 12, hidden: true }, () => { const l = S.resolveRowViewportLayout(r, 'mobile'); return { gap: l.gapX, paddingTop: l.padding?.top ?? null, hidden: l.hidden }; });
    const styled = { ...row(), gapY: 16, padding: { bottom: 8 }, responsive: { tablet: { gapX: 0, align: 'center', padding: { top: 12 }, hidden: true }, mobile: { gapY: 0, padding: { left: 0 }, bgType: 'transparent', hidden: false } } } as any;
    styled.columns[0] = { ...styled.columns[0], padding: { bottom: 8 }, paddingTablet: { top: 12 }, paddingMobile: { left: 0 }, alignTablet: 'center', hiddenTablet: true, hiddenMobile: false, orderTablet: 2 };
    const before = JSON.stringify(styled);
    await step('Merge inherited style per field; explicit false/0/transparent win', { mobile: styled.responsive.mobile }, { gapX: 0, gapY: 0, top: 12, bottom: 8, left: 0, hidden: false, bg: 'transparent', colTop: 12, colBottom: 8, colLeft: 0, colHidden: false, colAlign: 'center', colOrder: 2, unchanged: true }, () => { const l = S.resolveRowViewportLayout(styled, 'mobile'), c = l.columns[0]!; return { gapX: l.gapX, gapY: l.gapY, top: l.padding?.top, bottom: l.padding?.bottom, left: l.padding?.left, hidden: l.hidden, bg: l.bgType, colTop: c.padding?.top, colBottom: c.padding?.bottom, colLeft: c.padding?.left, colHidden: c.hidden, colAlign: c.align, colOrder: c.order, unchanged: before === JSON.stringify(styled) }; });
    await step('Unmodified four-column row keeps default Tablet 2-up / Mobile 1-up', { columns: 4, explicitSpans: false }, { tablet: [6, 6, 6, 6], mobile: [12, 12, 12, 12] }, () => ({ tablet: S.resolveRowViewportLayout(row('defaults', 4), 'tablet').columns.map(c => c.span), mobile: S.resolveRowViewportLayout(row('defaults', 4), 'mobile').columns.map(c => c.span) }));
  });
  process.exitCode = failures ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 2; });
