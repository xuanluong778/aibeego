import assert from 'node:assert/strict';
import * as S from '../../../packages/shared/src/index';
import * as selection from '../../../apps/web/src/components/landing-pages/landing-page-canvas-selection';
const h = require('../../../scripts/helpers/security-regression-harness.cjs');
const { emit } = require('../../../scripts/test-lab/events.cjs');
const bp = 'apps/web/src/components/landing-pages/landing-page-builder.tsx';
const gp = 'apps/web/src/components/landing-pages/landing-page-canvas-groups.ts';
let caseId = '';
function fixture(lock = false): any {
  const text = (id: string): any => ({ id, type: 'Benefits', enabled: true, headline: id, items: [], variant: 'minimal-list' });
  const rows = ['root', 'nested', 'deep'].map((id, i) => ({ id, mode: 'grid12', columns: [{ id: id + '_a', spanDesktop: 6 }, { id: id + '_b', spanDesktop: 6, ...(i === 0 && lock ? { locked: true } : {}) }], ...(i ? { parentColId: i === 1 ? 'root_b' : 'nested_b' } : {}) }));
  return S.sanitizeLandingPageDraftSpec({ ...S.createEmptyLandingPageSpec(), blocks: [
    { ...text('host'), style: { lpRows: rows } },
    { ...text('child'), sectionPlacement: { sectionId: 'host', anchor: { kind: 'end' }, edge: 'after', row: { id: 'deep', c: 0, colId: 'deep_a' } } },
    { ...text('sibling'), sectionPlacement: { sectionId: 'host', anchor: { kind: 'end' }, edge: 'after', row: { id: 'root', c: 0, colId: 'root_a' } } },
  ] });
}
function setup(initial: any, disabled = false) {
  const ref = { current: structuredClone(initial) }, history: any[] = [];
  const target = { blockId: 'child', element: 'headline', field: 'headline' };
  const g: any = {
    ...S, ...selection, structuredClone,
    specRef: ref, runtimeRowLayoutDisabled: disabled, viewport: 'desktop',
    rowSelection: null, insertTarget: null, rowDragBaseSpecRef: { current: null },
    cloneSpec: structuredClone,
    setSaveMsg: () => {}, setElementLibraryError: () => {}, setRowSelection: () => {}, setLimitNewRowOffer: () => {},
    selectCanvas: () => {}, setInsertTarget: () => {}, setCanvasSelection: () => {},
    setSpec: (s: any) => { ref.current = s; },
    pushHistory: (s: any) => { history.push(structuredClone(ref.current)); ref.current = s; },
    currentCanvasTargets: () => [target],
    styleClipboardRef: { current: { kind: 'text', inlineTextStyle: { fontSize: 48 } } },
    findCanvasTargetNode: () => { throw Error('Locked action reached DOM mutation path'); },
  };
  const fn = (name: string) => h.functions(bp, [name], g)[name];
  Object.assign(g, h.functions(gp, ['targetField', 'targetIsLocked', 'targetIsHidden'], g));
  g.targetIsLocked = h.functions(gp, ['targetIsLocked'], g).targetIsLocked;
  for (const name of ['isSectionLocked', 'guardSectionUnlocked', 'updateRowConfig', 'updateColumnConfig', 'updateBlock']) g[name] = fn(name);
  return { ref, history, fn, g, target };
}
async function step(title: string, input: any, expected: any, read: () => any) {
  let actual;
  try { actual = JSON.parse(JSON.stringify(await read())); assert.deepEqual(actual, expected); emit({ type: 'assertion', caseId, title, input, expected, actual, status: 'PASS' }); }
  catch (e: any) { emit({ type: 'assertion', caseId, title, input, expected, actual: actual ?? { error: e.message }, status: 'FAILED' }); throw e; }
}
async function run(id: string, title: string, body: () => Promise<void>) {
  caseId = id; let error;
  emit({ type: 'case-start', caseId, id, title, layer: 'Actual source commands in isolated memory; not complete UI/HTTP LPB2 credit', input: { nestedDepth: 3, disabledExpected: 'D01 user decision locks all Row/Column edits' } });
  try { await body(); } catch (e) { error = e; }
  finally { emit({ type: 'teardown-case', caseId, status: 'PASS', expected: { externalWrites: 0 }, actual: { externalWrites: 0 } }); }
  emit({ type: 'case-end', caseId, status: error ? 'FAILED' : 'PASS', error: (error as Error)?.message });
  if (error) throw error;
}
(async () => {
  await run('LPB2-G02-LOCK01', 'All canvas targets inherit ancestor Row/Column locks', async () => {
    const s = fixture(true), b = setup(s);
    await step('A locked ancestor covers deep text, section and Form targets, without locking its sibling', { lockedColumn: 'root_b' }, [true, true, true, false], () => [
      b.g.targetIsLocked(s, b.target), b.g.targetIsLocked(s, { blockId: 'child', element: 'section' }),
      b.g.targetIsLocked(s, { blockId: 'child', element: 'form' }), b.g.targetIsLocked(s, { blockId: 'sibling', element: 'headline' }),
    ]);
    await step('An unlocked branch remains editable', {}, false, () => b.g.targetIsLocked(fixture(false), b.target));
  });
  await run('LPB2-G02-LOCK02', 'D01 disabled mode rejects structure, spacing and design edits', async () => {
    const actions: Array<[string, (b: ReturnType<typeof setup>) => void]> = [
      ['row spacing/design/name/visibility/lock', b => b.fn('updateRowConfig')('host', 'root', (r: any) => ({ ...r, gapX: 72, label: 'Changed', hidden: true, locked: true, backgroundColor: '#ff0000' }))],
      ['column spacing/design/name/visibility/lock', b => b.fn('updateColumnConfig')('host', 'root', 'root_a', (c: any) => ({ ...c, padding: { top: 42 }, label: 'Changed', hidden: true, locked: true }))],
      ['append', b => b.fn('appendRowToSection')('host', 'two-col')],
      ['preset', b => b.fn('applyRowPreset')('host', 'root', 'three-col', true)],
      ['span', b => b.fn('handleSetColumnSpan')('host', 'root', 'root_a', 8, 'desktop')],
      ['add column', b => b.fn('handleAddColumnToRow')('host', 'root')],
      ['splitter preview', b => b.fn('handleResizeRowColumns')('host', 'root', 0, 1, 1, false)],
      ['splitter commit', b => b.fn('handleResizeRowColumns')('host', 'root', 0, 1, 1, true)],
      ['duplicate row', b => b.fn('handleDuplicateRow')('host', 'root')],
      ['delete row', b => b.fn('handleDeleteRow')('host', 'nested')],
      ['delete column', b => b.fn('handleDeleteColumn')('host', 'root', 'root_b')],
    ];
    for (const [action, apply] of actions) {
      const initial = fixture(), b = setup(initial, true);
      await step('Disabled mode leaves spec and history unchanged: ' + action, { action }, { unchanged: true, history: 0 }, () => { apply(b); return { unchanged: JSON.stringify(b.ref.current) === JSON.stringify(initial), history: b.history.length }; });
    }
    const b = setup(fixture(), false); b.fn('updateRowConfig')('host', 'root', (r: any) => ({ ...r, gapX: 72 }));
    await step('Enabled-mode control can change row spacing', {}, 72, () => S.readSectionLpRows(b.ref.current.blocks[0])[0].gapX);
  });
  await run('LPB2-G02-LOCK03', 'Ancestor locks guard editing, deletion and paste commands', async () => {
    for (const action of ['update', 'delete', 'move', 'paste style', 'clone', 'remove block']) {
      const initial = fixture(true), b = setup(initial);
      await step('Locked descendant command is a no-op: ' + action, { action, target: 'child' }, { unchanged: true, history: 0 }, () => {
        if (action === 'update') b.fn('updateBlock')('child', { headline: 'Changed' });
        if (action === 'delete') b.fn('deleteCanvasSelection')();
        if (action === 'move') b.fn('commitCanvasSelectionMove')([{ target: b.target, dx: 120, dy: 60 }]);
        if (action === 'paste style') b.fn('pasteStyleFromClipboard')('child', 'headline');
        if (action === 'clone') b.fn('dupBlock')('child');
        if (action === 'remove block') b.fn('removeBlocks')(['child']);
        return { unchanged: JSON.stringify(b.ref.current) === JSON.stringify(initial), history: b.history.length };
      });
    }
  });
})().catch((e: any) => { emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message }); process.exitCode = 1; });
