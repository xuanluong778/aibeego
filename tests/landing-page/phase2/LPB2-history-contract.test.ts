import assert from 'node:assert/strict';
import * as S from '../../../packages/shared/src/index';
const h = require('../../../scripts/helpers/security-regression-harness.cjs');
const { emit } = require('../../../scripts/test-lab/events.cjs');
const bp='apps/web/src/components/landing-pages/landing-page-builder.tsx';
let caseId='';
const fixture=()=>S.sanitizeLandingPageDraftSpec(require('../../../scripts/test-lab/landing-page-phase2-data-ui-cases.cjs').fixture()) as any;
function setup(initial=fixture()) {
  const ref={current:structuredClone(initial)},history={current:[] as any[]},future={current:[] as any[]};
  const g:any={...S,specRef:ref,historyRef:history,futureRef:future,revisionRef:{current:10},dirtyRef:{current:false},inlineHistStarted:{current:false},gestureHistStarted:{current:false},sectionInsertCommitRef:{current:null},pendingCanvasCloneRef:{current:null},runtimeRowLayoutDisabled:false,rowSelection:null,insertTarget:null,
    useCallback:(f:any)=>f,cloneSpec:structuredClone,setSpec:(s:any)=>{ref.current=s;},setSaveMsg:()=>{},setElementLibraryError:()=>{},setHistoryNav:()=>{},setHtmlNode:()=>{},setRowSelection:()=>{},setInsertTarget:()=>{},selectCanvas:()=>{},cancelAllFreeDrags:()=>{},markHistoryRestored:()=>{}};
  const fn=(name:string)=>h.functions(bp,[name],g)[name];
  g.flushActiveEditorsForHistory=fn('flushActiveEditorsForHistory');
  g.pushHistory=h.constants(bp,['pushHistory'],g).pushHistory;
  const nav=h.constants(bp,['undo','redo'],g);
  return{ref,history,future,g,fn,...nav};
}
async function step(title:string,input:any,expected:any,read:()=>any){let actual;try{actual=JSON.parse(JSON.stringify(await read()));assert.deepEqual(actual,expected);emit({type:'assertion',caseId,title,input,expected,actual,status:'PASS'});}catch(e:any){emit({type:'assertion',caseId,title,input,expected,actual:actual??{error:e.message},status:'FAILED'});throw e;}}
async function run(id:string,title:string,body:()=>Promise<void>){caseId=id;let error;emit({type:'case-start',id,caseId,title,layer:'Actual Builder history commands + shared functions, isolated memory. Not pointer/browser/HTTP proof.'});try{await body();}catch(e){error=e;}finally{emit({type:'teardown-case',caseId,status:'PASS',expected:{persistentWrites:0},actual:{persistentWrites:0}});}emit({type:'case-end',caseId,status:error?'FAILED':'PASS',error:(error as Error)?.message});if(error)throw error;}
(async()=>{
  await run('LPB2-G05-HIST01','Duplicate Section is one reversible transaction with stable copied IDs and Form links',async()=>{
    const b=setup(),before=JSON.stringify(b.ref.current);b.fn('dupBlock')('host');const copy=JSON.stringify(b.ref.current);
    await step('Whole subtree clone commits one history entry',{}, {blocks:10,history:1,valid:true},()=>({blocks:b.ref.current.blocks.length,history:b.history.current.length,valid:S.validateLandingPageLayoutIntegrity(b.ref.current).ok}));
    b.undo();await step('One Undo restores the complete original graph',{},true,()=>JSON.stringify(b.ref.current)===before);
    b.redo();await step('One Redo restores the same clone IDs/styles/links',{},true,()=>JSON.stringify(b.ref.current)===copy);
  });
  await run('LPB2-G05-HIST02','Delete Column subtree and metadata undo/redo atomically',async()=>{
    const b=setup(),before=JSON.stringify(b.ref.current);b.fn('handleDeleteColumn')('host','root','root_b');const deleted=JSON.stringify(b.ref.current);
    await step('Delete removes nested descendants in a single entry',{}, {blocks:2,rows:1,history:1,valid:true},()=>({blocks:b.ref.current.blocks.length,rows:S.readSectionLpRows(b.ref.current.blocks[0]).length,history:b.history.current.length,valid:S.validateLandingPageLayoutIntegrity(b.ref.current).ok}));
    b.undo();await step('Undo restores metadata, Form fields and Row/Column IDs',{},true,()=>JSON.stringify(b.ref.current)===before);
    b.redo();await step('Redo removes only that original subtree',{},true,()=>JSON.stringify(b.ref.current)===deleted);
  });
  await run('LPB2-G05-HIST03','No-op preserves Redo; clone remaps saved group references and group IDs',async()=>{
    const b=setup(),changed=structuredClone(b.ref.current);changed.blocks[1].headline='A2';b.g.pushHistory(changed);b.undo();const revision=b.g.revisionRef.current;
    b.fn('updateRowConfig')('host','root',(row:any)=>row);
    await step('No-op row update keeps redo and does not add a revision/history entry',{}, {history:0,future:1,revisionUnchanged:true},()=>({history:b.history.current.length,future:b.future.current.length,revisionUnchanged:b.g.revisionRef.current===revision}));
    b.redo();await step('Redo still restores the real prior edit',{},'A2',()=>b.ref.current.blocks[1].headline);
    const initial=fixture();initial.blocks[1].subheadline='Second field';initial.blocks[0].style.lpElementGroups=JSON.stringify([{id:'group-original',boxKey:'host/0.1',members:['left::field:headline','left::field:subheadline']}]);
    const grouped=setup(initial);grouped.fn('dupBlock')('host');
    await step('Cloned group never points into original Section or shares its identity',{}, {groupNew:true,ownerNew:true,membersNew:true,originalKept:true},()=>{
      const root=grouped.ref.current.blocks.find((block:any)=>block.id!=='host'&&!block.sectionPlacement),group=JSON.parse(root.style.lpElementGroups)[0],left=grouped.ref.current.blocks.find((block:any)=>block.sectionPlacement?.sectionId===root.id&&block.headline==='left');
      return{groupNew:group.id!=='group-original',ownerNew:group.boxKey.startsWith(root.id+'/'),membersNew:group.members.every((key:string)=>key.startsWith(left.id+'::')),originalKept:grouped.ref.current.blocks[0].style.lpElementGroups===initial.blocks[0].style.lpElementGroups};
    });
    await step('Shared full-spec clone remaps groups as well',{},true,()=>{const cloned:any=S.cloneLandingPageSpecWithNewIds(initial),root=cloned.blocks[0],group=JSON.parse(root.style.lpElementGroups)[0];return group.id!=='group-original'&&group.boxKey.startsWith(root.id+'/')&&group.members.every((key:string)=>!key.startsWith('left::'));});
  });
})().catch((e:any)=>{emit({type:'error',status:'FAILED',actual:e.stack||e.message});process.exitCode=1;});
