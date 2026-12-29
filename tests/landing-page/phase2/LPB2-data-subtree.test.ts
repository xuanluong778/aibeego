import assert from 'node:assert/strict';
import * as S from '../../../packages/shared/src/index';
const h = require('../../../scripts/helpers/security-regression-harness.cjs');
const { emit } = require('../../../scripts/test-lab/events.cjs');
const builderPath = 'apps/web/src/components/landing-pages/landing-page-builder.tsx';
let caseId = '';
const text = (id: string): any => ({
  id,
  type: 'Benefits',
  enabled: true,
  spacing: 'none',
  headline: id,
  items: [],
  variant: 'minimal-list',
});
const row = (id: string, parentColId?: string): any => ({
  id,
  mode: 'grid12',
  gapX: 24,
  columns: [
    { id: id + '_a', spanDesktop: 6 },
    { id: id + '_b', spanDesktop: 6 },
  ],
  ...(parentColId ? { parentColId } : {}),
});
function fixture(): any {
  const rows = [row('root'), row('nested', 'root_b'), row('deep', 'nested_b')];
  const placed = (b: any, r: string, c: string): any => ({
    ...b,
    sectionPlacement: {
      sectionId: 'host',
      anchor: { kind: 'end' },
      edge: 'after',
      row: { id: r, c: 0, colId: c },
    },
  });
  const initial = {
    ...S.createEmptyLandingPageSpec('MODERN'),
    blocks: [
      { ...text('host'), style: { lpRows: rows } },
      placed(text('left'), 'root', 'root_a'),
      placed(text('middle'), 'nested', 'nested_a'),
      placed(
        {
          id: 'form',
          type: 'LeadForm',
          enabled: true,
          headline: 'QA Form',
          submitLabel: 'Gửi',
          fields: [
            { id: 'field_phone', name: 'phone', label: 'Phone', fieldType: 'tel', required: true },
          ],
        },
        'deep',
        'deep_a',
      ),
      placed(
        {
          id: 'button',
          type: 'CTA',
          enabled: true,
          headline: '',
          ctaLabel: 'QA Submit',
          ctaUrl: '#form',
        },
        'deep',
        'deep_b',
      ),
    ],
    meta: {
      clientRevision: 10,
      inlineTextStyles: {
        'left::headline': { fontSize: 24 },
        'form::headline': { color: '#123456' },
      },
      elementFreeLayouts: { 'left::headline': { x: 24, y: 16 } },
    },
  };
  // Builder.load normalizes persisted fixtures before any command. Preserve the
  // same canonical baseline so added optional defaults are not called data loss.
  return S.sanitizeLandingPageDraftSpec(initial);
}
function builder(initial: any) {
  const ref = { current: structuredClone(initial) },
    store = new Map<string, string>(),
    messages: string[] = [];
  const g: any = {
    ...S,
    structuredClone,
    specRef: ref,
    LP_SAVED_BLOCKS_LS: 'mkspa.lpSavedBlocks.v1',
    localStorage: {
      getItem: (key: string) => store.get(key) || null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
    cloneSpec: (s: any) => JSON.parse(JSON.stringify(s)),
    isSectionLevelElement: (e: string) => ['section', 'section-background'].includes(e),
    setSaveMsg: (s: string) => messages.push(s),
    setElementLibraryError: () => {},
    selectCanvas: () => {},
    sectionInsertCommitRef: { current: null },
    inlineHistStarted: { current: false },
    gestureHistStarted: { current: false },
    historyRef: { current: [] },
    futureRef: { current: [] },
    revisionRef: { current: 10 },
    dirtyRef: { current: false },
    setSpec: (s: any) => {
      ref.current = s;
    },
    setHistoryNav: () => {},
    useCallback: (f: any) => f,
    runtimeRowLayoutDisabled: false,
    rowSelection: null,
    insertTarget: null,
    setRowSelection: () => {},
    setInsertTarget: () => {},
  };
  g.pushHistory = h.constants(builderPath, ['pushHistory'], g).pushHistory;
  return {
    ref,
    store,
    messages,
    g,
    fn: (name: string) => h.functions(builderPath, [name], g)[name],
  };
}
async function step(title: string, input: any, expected: any, read: () => any) {
  let actual;
  try {
    actual = JSON.parse(JSON.stringify(await read()));
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', caseId, title, input, expected, actual, status: 'PASS' });
  } catch (e: any) {
    emit({
      type: 'assertion',
      caseId,
      title,
      input,
      expected,
      actual: actual ?? { error: e.message },
      status: 'FAILED',
    });
    throw e;
  }
}
async function run(id: string, title: string, body: () => Promise<void>) {
  caseId = id;
  let error;
  emit({
    type: 'case-start',
    id,
    caseId,
    title,
    input: { fixture: '5 blocks,3 nested Rows,Form/CTA internal link' },
    layer:
      'Real source-extracted Builder commands + shared functions, isolated memory storage. Supports LPB2 cases partially; not UI/HTTP proof.',
  });
  try {
    await body();
  } catch (e: any) {
    error = e;
  } finally {
    emit({
      type: 'teardown-case',
      caseId,
      status: 'PASS',
      expected: { persistentWrites: false },
      actual: { persistentWrites: false },
    });
  }
  emit({ type: 'case-end', caseId, status: error ? 'FAILED' : 'PASS', error: error?.message });
  if (error) throw error;
}
(async () => {
  await run(
    'LPB2-G02-SUB01',
    'Saving a Section must retain all descendants and row configuration',
    async () => {
      const initial = fixture(),
        b = builder(initial);
      b.fn('saveTargetToSavedLibrary')({ blockId: 'host', element: 'section' });
      const record = JSON.parse(b.store.get('mkspa.lpSavedBlocks.v1') || '[]')[0];
      const saved = record?.spec || {
        ...initial,
        blocks: record?.blocks || (record?.block ? [record.block] : []),
      };
      await step(
        'Saved data represents complete subtree, not root-only success',
        { section: 'host' },
        { blocks: 5, descendants: 4, rows: 3, form: true, cta: true, sourceUnchanged: true },
        () => ({
          blocks: saved.blocks.length,
          descendants: saved.blocks.filter(
            (x: any) => x.sectionPlacement?.sectionId === saved.blocks[0]?.id,
          ).length,
          rows: S.readSectionLpRows(saved.blocks[0]).length,
          form: saved.blocks.some((x: any) => x.type === 'LeadForm'),
          cta: saved.blocks.some((x: any) => x.type === 'CTA'),
          sourceUnchanged: JSON.stringify(b.ref.current) === JSON.stringify(initial),
        }),
      );
      await step('Saved snapshot remains detached from later page edits', {}, true, () => {
        b.ref.current.blocks[1].headline = 'CHANGED_AFTER_SAVE';
        const r = JSON.parse(b.store.get('mkspa.lpSavedBlocks.v1') || '[]')[0];
        return !JSON.stringify(r).includes('CHANGED_AFTER_SAVE');
      });
    },
  );
  await run(
    'LPB2-G02-SUB02',
    'Duplicate complete Section remaps nested rows and Form CTA references',
    async () => {
      const initial = fixture(),
        b = builder(initial);
      b.fn('dupBlock')('host');
      const copies = b.ref.current.blocks.filter(
        (x: any) => !initial.blocks.some((old: any) => old.id === x.id),
      );
      const host = copies.find((x: any) => !x.sectionPlacement),
        form = copies.find((x: any) => x.type === 'LeadForm'),
        cta = copies.find((x: any) => x.type === 'CTA');
      await step(
        'Clone has all nodes and internal references resolve inside clone',
        {},
        {
          copies: 5,
          rows: 3,
          childrenOwned: true,
          ctaOwnForm: true,
          newFieldId: true,
          integrity: true,
          originalsKept: true,
        },
        () => ({
          copies: copies.length,
          rows: S.readSectionLpRows(host).length,
          childrenOwned: copies
            .filter((x: any) => x.sectionPlacement)
            .every((x: any) => x.sectionPlacement.sectionId === host?.id),
          ctaOwnForm: cta?.ctaUrl === `#${form?.id}`,
          newFieldId: form?.fields[0]?.id !== 'field_phone',
          integrity: S.validateLandingPageLayoutIntegrity(b.ref.current).ok,
          originalsKept: initial.blocks.every(
            (x: any) =>
              JSON.stringify(b.ref.current.blocks.find((v: any) => v.id === x.id)) ===
              JSON.stringify(x),
          ),
        }),
      );
      await step('Clone keeps per-field free layout and styles', {}, true, () => {
        const left = copies.find((x: any) => x.headline === 'left');
        const key = `${left?.id}::headline`;
        return (
          b.ref.current.meta?.elementFreeLayouts?.[key]?.x === 24 &&
          b.ref.current.meta?.inlineTextStyles?.[key]?.fontSize === 24
        );
      });
      await step('Shared full-spec clone also retargets native Form links', {}, true, () => {
        const cloned = S.cloneLandingPageSpecWithNewIds(initial);
        const target = cloned.blocks.find((x: any) => x.type === 'LeadForm');
        const button = cloned.blocks.find((x: any) => x.type === 'CTA') as any;
        return button?.ctaUrl === `#${target?.id}`;
      });
    },
  );
  await run(
    'LPB2-G02-SUB03',
    'Delete nested Row removes exactly its subtree with no orphan',
    async () => {
      const initial = fixture(),
        b = builder(initial);
      b.fn('handleDeleteRow')('host', 'nested');
      await step(
        'Only root Row and left content remain',
        {},
        { ids: ['host', 'left'], rowIds: ['root'], integrity: true },
        () => ({
          ids: b.ref.current.blocks.map((x: any) => x.id),
          rowIds: S.readSectionLpRows(b.ref.current.blocks[0]).map((x) => x.id),
          integrity: S.validateLandingPageLayoutIntegrity(b.ref.current).ok,
        }),
      );
      await step('Deleted subtree leaves no dangling field metadata', {}, [], () => {
        const ids = new Set(b.ref.current.blocks.map((x: any) => x.id));
        return Object.keys(b.ref.current.meta?.inlineTextStyles || {}).filter(
          (key) => !ids.has(key.split('::')[0]),
        );
      });
    },
  );
})().catch((e: any) => {
  emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  process.exitCode = 1;
});
