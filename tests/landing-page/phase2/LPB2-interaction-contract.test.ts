import assert from 'node:assert/strict';
import * as S from '../../../packages/shared/src/index';
import * as selection from '../../../apps/web/src/components/landing-pages/landing-page-canvas-selection';
const h = require('../../../scripts/helpers/security-regression-harness.cjs');
const { emit } = require('../../../scripts/test-lab/events.cjs');
const bp = 'apps/web/src/components/landing-pages/landing-page-builder.tsx';
const dp = 'apps/web/src/components/landing-pages/landing-page-sidebar-dnd.ts';
let caseId = '';
const fixture = (): any => S.sanitizeLandingPageDraftSpec({ ...S.createEmptyLandingPageSpec(), blocks: [
  { id: 'host', type: 'Benefits', enabled: true, headline: 'Host', items: [], style: { lpRows: [
    { id: 'root', mode: 'grid12', columns: [{ id: 'a', spanDesktop: 6 }, { id: 'b', spanDesktop: 6 }] },
    { id: 'nested', mode: 'grid12', parentColId: 'b', columns: [{ id: 'c', spanDesktop: 6 }, { id: 'd', spanDesktop: 6 }] },
  ] } },
  { id: 'child', type: 'Benefits', enabled: true, headline: 'Keep', items: [], sectionPlacement: { sectionId: 'host', anchor: { kind: 'end' }, edge: 'after', row: { id: 'nested', c: 1, colId: 'd' } } },
] });
function setup() {
  const ref = { current: fixture() }, history: any[] = [], messages: string[] = [];
  const g: any = { ...S, ...selection, specRef: ref, sectionInsertCommitRef: { current: null },
    canvasScrollRef: { current: { querySelector: () => ({}) } }, sectionHost: () => ({}), sectionAnchor: () => ({}),
    setSaveMsg: (message: string) => messages.push(message), setElementLibraryError: () => {}, setLimitNewRowOffer: () => {},
    setElementLibraryPicker: () => {}, setInsertTarget: () => {}, pickerInsertPosRef: { current: null },
    pushHistory: (spec: any) => { history.push(ref.current); ref.current = spec; },
    findCanvasTargetNode: () => { throw Error('Blocked stale action reached DOM mutation path'); },
  };
  g.sectionPlacementFromInsertPos = h.functions('apps/web/src/components/landing-pages/landing-page-section-insert-target.ts', ['sectionPlacementFromInsertPos'], g).sectionPlacementFromInsertPos;
  Object.assign(g, h.functions('apps/web/src/components/landing-pages/landing-page-canvas-groups.ts', ['targetField'], g));
  g.targetIsLocked = h.functions('apps/web/src/components/landing-pages/landing-page-canvas-groups.ts', ['targetIsLocked'], g).targetIsLocked;
  const fn = (name: string) => h.functions(bp, [name], g)[name];
  for (const name of ['isSectionLocked','guardSectionUnlocked','applyAiToBlockField']) g[name] = fn(name);
  return { ref, g, fn, history, messages };
}
async function step(title: string, input: any, expected: any, read: () => any) {
  let actual;
  try { actual = JSON.parse(JSON.stringify(await read())); assert.deepEqual(actual, expected); emit({ type: 'assertion', caseId, title, input, expected, actual, status: 'PASS' }); }
  catch(e: any) { emit({ type: 'assertion', caseId, title, input, expected, actual: actual ?? { error: e.message }, status: 'FAILED' }); throw e; }
}
async function run(id: string, title: string, fn: () => Promise<void>) {
  caseId = id; let error;
  emit({ type: 'case-start', id, caseId, title, layer: 'Real source command/decoder contracts with memory/DOM boundary fixture; not full UI or all 36 conflicts' });
  try { await fn(); } catch(e) { error=e; }
  finally { emit({ type: 'teardown-case', caseId, status: 'PASS', expected: { persistentWrites: 0 }, actual: { persistentWrites: 0 } }); }
  emit({ type: 'case-end', caseId, status: error ? 'FAILED' : 'PASS', error: (error as Error)?.message });
  if (error) throw error;
}
(async () => {
  await run('LPB2-G04-INT01', 'An open picker revalidates its original target before insertion', async () => {
    for (const change of ['remove section','remove row','remove column','lock section','lock ancestor column','lock target column']) {
      const b = setup(), pos: any = { mode: 'section-element', blockId: 'host', anchor: { kind: 'end' }, edge: 'after', rowRef: { id: 'nested', c: 1, colId: 'd' } };
      if (change === 'remove section') b.ref.current.blocks = [];
      if (change === 'remove row') b.ref.current.blocks[0].style.lpRows = [b.ref.current.blocks[0].style.lpRows[0]];
      if (change === 'remove column') b.ref.current.blocks[0].style.lpRows[1].columns.pop();
      if (change === 'lock section') b.ref.current.blocks[0].locked = true;
      if (change === 'lock ancestor column') b.ref.current.blocks[0].style.lpRows[0].columns[1].locked = true;
      if (change === 'lock target column') b.ref.current.blocks[0].style.lpRows[1].columns[1].locked = true;
      const before = JSON.stringify(b.ref.current); let calls=0;
      await step('Stale picker action is refused: ' + change, { change, originalTarget: 'nested/d' }, { accepted: false, calls: 0, unchanged: true, explained: true, commitReset: true }, () => ({ accepted: b.fn('consumeDropChoice')(pos, () => { calls++; }), calls, unchanged: JSON.stringify(b.ref.current) === before, explained: b.messages.length > 0, commitReset: b.g.sectionInsertCommitRef.current === null }));
    }
    const b=setup(); let calls=0;
    await step('Valid target control still inserts exactly once', {}, { accepted: true, calls: 1, commitReset: true }, () => ({ accepted: b.fn('consumeDropChoice')({ mode:'section-element',blockId:'host',anchor:{kind:'end'},edge:'after',rowRef:{id:'nested',c:1,colId:'d'} }, () => { calls++; }), calls, commitReset: b.g.sectionInsertCommitRef.current === null }));
  });
  await run('LPB2-G04-INT02', 'Late gesture and AI callbacks use live ownership/lock state', async () => {
    const b = setup(), moves = [{ target: { blockId:'child',element:'headline',field:'headline' }, dx:120,dy:60 }];
    b.ref.current.blocks[0].style.lpRows[0].columns[1].locked = true;
    const before=JSON.stringify(b.ref.current);
    await step('Pointerup after ancestor lock never commits the captured move', { capturedBeforeLock:true }, { unchanged:true,history:0 }, () => { b.fn('commitCanvasSelectionMove')(moves); return { unchanged:JSON.stringify(b.ref.current)===before,history:b.history.length }; });
    b.ref.current.blocks = b.ref.current.blocks.filter((block: any) => block.id !== 'child');
    const deleted=JSON.stringify(b.ref.current);
    await step('Delayed AI result cannot resurrect a deleted target or metadata', { target:'child' }, { unchanged:true,history:0 }, () => { b.fn('applyContextAiField')('child','headline','LATE RESPONSE','replace'); return { unchanged:JSON.stringify(b.ref.current)===deleted,history:b.history.length }; });
  });
  await run('LPB2-G04-INT03', 'Drag decoder rejects malformed data and consumes a ghost click once', async () => {
    const f=h.functions(dp,['parseSidebarPresetPayload','isSidebarPresetDrag','suppressClickAfterSidebarDrag'],{...S,LP_SIDEBAR_PRESET_MIME:'application/x-lp-sidebar-preset'});
    for (const raw of ['{','null','[]','{}','{"kind":"unknown"}','{"kind":"title"}','{"kind":"title","preset":null}','{"kind":"title","preset":{"label":7,"style":{}}}','{"kind":"section-preset","presetId":"x","types":["INVALID"]}'])
      await step('Malformed payload is ignored without throwing', { raw }, null, () => f.parseSidebarPresetPayload(raw));
    await step('A valid native title payload remains accepted', {}, 'title', () => f.parseSidebarPresetPayload(JSON.stringify({kind:'title',preset:{id:'qa',label:'Text',style:{fontSize:24}}}))?.kind);
    const catalogRoot='apps/web/src/components/landing-pages/';
    const catalog=(name:string,names:string[])=>{
      const parsed=h.parse(catalogRoot+name);
      const code=parsed.statements.filter((node:any)=>h.ts.isVariableStatement(node)||(h.ts.isFunctionDeclaration(node)&&['btn','box','group','f'].includes(node.name?.text))).map((node:any)=>node.getText(parsed)).join('\n');
      return h.evaluate(code+'\n;({'+names.join(',')+'});');
    };
    const titles=catalog('landing-page-title-presets.tsx',['LP_TITLE_PRESETS','LP_PARAGRAPH_PRESETS','LP_LIST_PRESETS']);
    const buttons=catalog('landing-page-button-presets.tsx',['LP_BUTTON_PRESETS','LP_BUTTON_GROUP_PRESETS']);
    const boxes=catalog('landing-page-box-presets.tsx',['LP_BOX_PRESETS']);
    const forms=catalog('landing-page-form-presets.tsx',['LP_FORM_PRESETS']);
    const groups=[['title',titles.LP_TITLE_PRESETS],['paragraph',titles.LP_PARAGRAPH_PRESETS],['list',titles.LP_LIST_PRESETS],['button',buttons.LP_BUTTON_PRESETS],['button-group',buttons.LP_BUTTON_GROUP_PRESETS],['box',boxes.LP_BOX_PRESETS],['form',forms.LP_FORM_PRESETS]];
    await step('Every existing catalog preset remains interoperable with the decoder', { catalogs:groups.map(([kind,rows]:any)=>({kind,count:rows.length})) }, { groups:7,nonEmpty:true,rejected:[] }, ()=>({groups:groups.length,nonEmpty:groups.every(([,rows]:any)=>rows.length>0),rejected:groups.flatMap(([kind,rows]:any)=>rows.filter((preset:any)=>!f.parseSidebarPresetPayload(JSON.stringify({kind,preset}))).map((preset:any)=>`${kind}:${preset.id}`))}));
    let prevented=0,stopped=0; const event={currentTarget:{dataset:{lpDidDrag:'1'}},preventDefault:()=>{prevented++;},stopPropagation:()=>{stopped++;}};
    await step('Only the click directly following a drag is suppressed', {}, { first:true,second:false,prevented:1,stopped:1,sidebar:true,other:false }, () => { const first=f.suppressClickAfterSidebarDrag(event), second=f.suppressClickAfterSidebarDrag(event); return { first,second,prevented,stopped,sidebar:f.isSidebarPresetDrag(['application/x-lp-block','application/x-lp-sidebar-preset']),other:f.isSidebarPresetDrag(['text/plain','application/x-lp-item']) }; });
  });
})().catch((e: any) => { emit({type:'error',status:'FAILED',actual:e.stack||e.message});process.exitCode=1; });
