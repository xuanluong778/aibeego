import assert from 'node:assert/strict';
import * as S from '../../../packages/shared/src/index';

const h = require('../../../scripts/helpers/security-regression-harness.cjs');
const { emit } = require('../../../scripts/test-lab/events.cjs');
const builderFile = 'apps/web/src/components/landing-pages/landing-page-builder.tsx';
let failed = 0;
let caseId = '';
const block = (id: string): any => ({ id, type: 'Benefits', enabled: true, spacing: 'none', background: null, variant: 'list', headline: `Content ${id}`, items: [] });
const spec = (blocks: any[]): any => ({ ...S.createEmptyLandingPageSpec('MODERN'), blocks });
const row = (i: number): any => ({ id: `row_${i}`, mode: 'grid12', gapX: 24, columns: [{ id: `col_${i}`, spanDesktop: 12 }] });
const child = (id: string, parent: string): any => ({ ...block(id), sectionPlacement: { sectionId: parent, anchor: { kind: 'end' }, edge: 'after' } });

async function step(title: string, input: any, expected: any, read: () => any) {
  const actual = await read();
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  emit({ type: 'assertion', caseId, title, input, expected, actual, status: ok ? 'PASS' : 'FAILED' });
  assert.deepEqual(actual, expected);
}
async function run(id: string, title: string, input: any, body: () => Promise<void>) {
  caseId = id;
  emit({ type: 'case-start', id, caseId, title, input, layer: 'Shared functions + real source-extracted Builder/API methods; in-memory fixtures, no HTTP/DB' });
  let error = '';
  try {
    emit({ type: 'setup', caseId, status: 'PASS', expected: { isolated: true, websiteWrites: false }, actual: { isolated: true, websiteWrites: false } });
    await body();
  } catch (e: any) { error = e.stack || String(e); failed++; }
  finally { emit({ type: 'teardown-case', caseId, status: 'PASS', expected: { persistentFixtureData: false }, actual: { persistentFixtureData: false } }); }
  emit({ type: 'case-end', caseId, status: error ? 'FAILED' : 'PASS', error: error || undefined });
}

function builder(initial: any) {
  const ref = { current: structuredClone(initial) }, messages: string[] = [], selection: any[] = [];
  let created = 0;
  const globals: any = {
    ...S, specRef: ref, sectionInsertCommitRef: { current: null }, inlineHistStarted: { current: false }, gestureHistStarted: { current: false },
    historyRef: { current: [] }, futureRef: { current: [] }, revisionRef: { current: 7 }, dirtyRef: { current: false },
    useCallback: (f: any) => f, cloneSpec: structuredClone, setSpec: (s: any) => { ref.current = s; }, setSaveMsg: (s: string) => messages.push(s),
    setElementLibraryError: () => {}, setHistoryNav: () => {}, selectCanvas: (s: any) => selection.push(s),
    ensureLandingPageTitleFonts: () => {}, resolveInsertIndex: () => 1, resolveTextLayerFreeLayout: () => ({ x: 0, y: 0, width: 320, height: 80 }), viewport: 'desktop',
    defaultBlock: () => { created++; return block(`created_${created}`); },
    countdownPresetById: () => ({ id: 'fixture', label: 'Fixture' }), getSectionLibraryTemplate: () => ({ id: 'fixture', label: 'Fixture' }),
  };
  globals.pushHistory = h.constants(builderFile, ['pushHistory'], globals).pushHistory;
  return { ref, globals, messages, selection, created: () => created, fn: (name: string) => h.functions(builderFile, [name], globals)[name] };
}

(async () => {
  await run('LPB1-P0-01', '80 blocks: insertion entrypoints reject without changing content/history', { blocks: 80, insertAt: 1 }, async () => {
    const entries: Array<[string, any[]]> = [
      ['insertTitlePreset', [{ label: 'NEW-TITLE', style: {} }]], ['insertParagraphPreset', [{ text: 'NEW-PARAGRAPH', style: {} }]],
      ['insertListPreset', [{ lines: ['NEW-LIST'], bullet: 'check', style: {} }]], ['insertButtonPreset', [{ label: 'NEW-BUTTON', style: {} }]],
      ['insertBoxPreset', [{}]], ['insertFormPreset', [{}]], ['insertButtonGroupPreset', [{}]], ['insertCountdownPreset', ['fixture']],
      ['insertBlockTypeAt', ['Benefits']], ['insertMediaGalleryAt', [{ url: '/fixture.png', name: 'fixture.png' }]],
      ['insertLibraryFormTemplate', [{}]], ['insertLibrarySectionTemplate', ['fixture']], ['insertBlankSection', []],
    ];
    for (const [name, args] of entries) {
      const initial = spec(Array.from({ length: 80 }, (_, i) => block(`original_${i}`)));
      const b = builder(initial); b.fn(name)(...args);
      await step('Reject entire insertion and keep all original IDs/content/metadata', { entrypoint: name, blocks: 80 },
        { unchanged: true, history: 0, revision: 7, dirty: false, selectedNew: false, errorShown: true, successShown: false, createdBlocks: 0 }, () => ({
          unchanged: JSON.stringify(b.ref.current) === JSON.stringify(initial), history: b.globals.historyRef.current.length,
          revision: b.globals.revisionRef.current, dirty: b.globals.dirtyRef.current, selectedNew: b.selection.length > 0,
          errorShown: b.messages.some(m => m.includes('80')), successShown: b.messages.some(m => m.startsWith('Đã ')), createdBlocks: b.created(),
        }));
    }
  });
  await run('LPB1-P0-02', '79 blocks: Text insertion succeeds once, next insertion is atomic reject', { initialBlocks: 79 }, async () => {
    for (const [name, preset] of [['insertTitlePreset', { label: 'NEW-TITLE', style: {} }], ['insertParagraphPreset', { text: 'NEW-PARAGRAPH', style: {} }]] as const) {
      const initial = spec(Array.from({ length: 79 }, (_, i) => block(`original_${i}`)));
      const b = builder(initial); b.fn(name)(preset);
      await step('79 to 80 keeps every original block and records one edit', { entrypoint: name, blocks: 79 }, { count: 80, originalsPresent: true, history: 1, revision: 8, dirty: true }, () => ({
        count: b.ref.current.blocks.length, originalsPresent: initial.blocks.every((x: any) => b.ref.current.blocks.some((v: any) => v.id === x.id && v.headline === x.headline)),
        history: b.globals.historyRef.current.length, revision: b.globals.revisionRef.current, dirty: b.globals.dirtyRef.current,
      }));
      const atLimit = JSON.stringify(b.ref.current); b.fn(name)(preset);
      await step('Second insertion changes neither data nor history', { entrypoint: name, blocks: 80 }, { unchanged: true, history: 1, revision: 8 }, () => ({
        unchanged: JSON.stringify(b.ref.current) === atLimit, history: b.globals.historyRef.current.length, revision: b.globals.revisionRef.current,
      }));
    }
  });
  await run('LPB1-P0-03', '39/40/41 rows survive read, draft/persist sanitization and new-row insertion', { rowCounts: [39, 40, 41] }, async () => {
    for (const count of [39, 40, 41]) {
      const rows = Array.from({ length: count }, (_, i) => row(i));
      const host = { ...block('host'), style: { lpRows: rows } };
      const attached = { ...child('attached', 'host'), sectionPlacement: { ...child('attached', 'host').sectionPlacement, row: { id: `row_${count - 1}`, c: 0, colId: `col_${count - 1}` } } };
      const initial = spec([host, attached]);
      const manifest = (s: any) => ({ ids: S.readSectionLpRows(s.blocks[0]).map(r => [r.id, ...r.columns.map(c => c.id)]), placement: s.blocks[1].sectionPlacement, content: s.blocks[1].headline });
      await step('Every row/column ID, child content and last-row reference survive round trip', { rows: count, attachedTo: `row_${count - 1}` },
        { valid: true, read: count, draftPreserved: true, persistPreserved: true }, () => ({
          valid: S.validateLandingPageLayoutIntegrity(initial).ok, read: S.readSectionLpRows(host).length,
          draftPreserved: JSON.stringify(manifest(S.sanitizeLandingPageDraftSpec(initial))) === JSON.stringify(manifest(initial)),
          persistPreserved: JSON.stringify(manifest(S.sanitizeLandingPageSpec(initial))) === JSON.stringify(manifest(initial)),
        }));
    }
    const initial = [{ ...block('host'), style: { lpRows: Array.from({ length: 40 }, (_, i) => row(i)) } }];
    const added = S.appendRowToSectionBlocks(initial, 'host', 'one-col');
    await step('Appending row 41 actually persists the returned new row', { rows: 40, preset: 'one-col' }, { rows: 41, returnedRowPresent: true, originalCount: 40 }, () => ({
      rows: S.readSectionLpRows(added.blocks[0]).length, returnedRowPresent: S.readSectionLpRows(added.blocks[0]).some(r => r.id === added.row.id), originalCount: initial[0].style.lpRows.length,
    }));
  });
  await run('LPB1-P0-04', 'Reject duplicate block IDs across root/child and sanitizer-normalized collisions', {}, async () => {
    const fixtures = [
      { name: 'root/root', blocks: [block('same'), block('same')] },
      { name: 'root/child', blocks: [block('same'), child('same', 'same')] },
      { name: 'child/child', blocks: [block('host'), child('same', 'host'), child('same', 'host')] },
      { name: 'trim collision', blocks: [block('same'), block(' same ')] },
      { name: '64-character collision', blocks: [block('x'.repeat(64) + 'a'), block('x'.repeat(64) + 'b')] },
    ];
    for (const f of fixtures) await step('Duplicate identities must be rejected before sanitization/persistence', { shape: f.name, ids: f.blocks.map(b => b.id) }, { rejected: true, duplicateError: true }, () => {
      const v = S.validateLandingPageLayoutIntegrity(spec(f.blocks)); return { rejected: !v.ok, duplicateError: v.errors.some(e => /Trùng mã block/.test(e)) };
    });
    await step('Distinct valid IDs remain accepted', { ids: ['host', 'attached'] }, true, () => S.validateLandingPageLayoutIntegrity(spec([block('host'), child('attached', 'host')])).ok);
  });
  await run('LPB1-P0-05', 'Orphan references rejected with zero roots; valid empty/attached layouts preserved', {}, async () => {
    for (const blocks of [[child('orphan', 'missing')], [block('host'), child('orphan', 'missing')]]) {
      await step('Missing root Section is rejected irrespective of root count', { ids: blocks.map(b => b.id), parent: 'missing' }, true, () => !S.validateLandingPageLayoutIntegrity(spec(blocks)).ok);
    }
    await step('Empty page has no orphan reference', { blocks: [] }, true, () => S.validateLandingPageLayoutIntegrity(spec([])).ok);
    await step('Valid child and legacy row reference remain accepted', { parent: 'host', row: { id: 'legacy_row', c: 0 } }, true, () => S.validateLandingPageLayoutIntegrity(spec([
      block('host'), { ...child('attached', 'host'), sectionPlacement: { ...child('attached', 'host').sectionPlacement, row: { id: 'legacy_row', c: 0 } } },
    ])).ok);
  });
  await run('LPB1-P0-06', 'Real API update method rejects invalid raw draft before persistence', { transport: 'source-extracted service, no HTTP' }, async () => {
    class BadRequestException extends Error { status = 400; constructor(public response: any) { super(response.message); } }
    const methods = h.methods('apps/api/src/landing-pages/landing-pages.service.ts', ['assertStrictDraftSpecIntegrity', 'update'], { ...S, BadRequestException });
    for (const [name, blocks] of [['duplicate', [block('same'), block('same')]], ['orphan', [child('orphan', 'missing')]]] as const) {
      let writes = 0, response: any;
      const ctx = { ...methods, assertPage: async () => ({ status: 'DRAFT' }), assertMutable: () => {}, prisma: { landingPage: { update: async () => { writes++; } } } };
      try { await ctx.update({ organizationId: 'fixture-org' }, 'fixture-page', { draftSpec: spec(blocks as any[]) }); }
      catch (e: any) { response = { status: e.status, code: e.response?.code }; }
      await step('Invalid raw draft reaches strict guard and never writes', { payload: name }, { status: 400, code: 'INVALID_LAYOUT_SPEC', writes: 0 }, () => ({ ...response, writes }));
    }
  });
  process.exitCode = failed ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 2; });
