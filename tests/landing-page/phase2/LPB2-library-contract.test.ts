import assert from 'node:assert/strict';
import * as S from '../../../packages/shared/src/index';
const h=require('../../../scripts/helpers/security-regression-harness.cjs');
const {emit}=require('../../../scripts/test-lab/events.cjs');
const bp='apps/web/src/components/landing-pages/landing-page-builder.tsx';
const readContextFieldValue=h.functions('apps/web/src/components/landing-pages/landing-page-canvas-context-menu.tsx',['readContextFieldValue'],{}).readContextFieldValue;
const KEY='mkspa.lpSavedBlocks.v2:qa-lpb2';
const TEXT='Nội dung tiếng Việt cần giữ nguyên, không cắt chỉ còn tên.\nDòng thứ hai giữ đầy đủ nội dung và thiết kế của tài sản văn bản.';
let caseId='';
function setup(html=false){
  const ref={current:S.sanitizeLandingPageDraftSpec({...S.createEmptyLandingPageSpec(),blocks:[{id:'text',type:'Benefits',enabled:true,headline:TEXT,items:[],spacing:'none'}],meta:{inlineTextStyles:{'text::headline':{fontSize:24,color:'#123456'}},...(html?{htmlSource:'<html><body><h1>Keep imported HTML</h1></body></html>'}:{})}})},store=new Map<string,string>(),messages:string[]=[],baseline=JSON.stringify(ref.current);
  let seq=0,fail=false;
  const g:any={...S,readContextFieldValue,structuredClone,specRef:ref,LP_SAVED_BLOCKS_LS:KEY,uid:()=>`saved_text_${++seq}`,cloneSpec:(s:any)=>structuredClone(s),isSectionLevelElement:(s:string)=>s==='section',setSaveMsg:(s:string)=>messages.push(s),localStorage:{getItem:(k:string)=>store.get(k)||null,setItem:(k:string,v:string)=>{if(fail)throw Error('QuotaExceededError');store.set(k,v);}},setSavedBlocksError:(s:string)=>messages.push(s)};
  const fn=(name:string)=>h.functions(bp,[name],g)[name];g.elementStyleKey=fn('elementStyleKey');g.saveTextAsset=fn('saveTextAsset');
  return{ref,store,messages,baseline,fn,quota:()=>fail=true};
}
async function step(title:string,input:any,expected:any,read:()=>any){let actual;try{actual=await read();assert.deepEqual(actual,expected);emit({type:'assertion',caseId,title,input,expected,actual,status:'PASS'});}catch(e:any){emit({type:'assertion',caseId,title,input,expected,actual:actual??{error:e.message},status:'FAILED'});throw e;}}
async function run(id:string,title:string,fn:()=>Promise<void>){caseId=id;let error;emit({type:'case-start',id,caseId,title,input:{storage:'owned in-memory map'},layer:'Actual source-extracted save commands; storage fixture, not UI/DB proof'});try{await fn();}catch(e){error=e;}finally{emit({type:'teardown-case',caseId,status:'PASS',expected:{persistentWrites:false},actual:{persistentWrites:false}});}emit({type:'case-end',caseId,status:error?'FAILED':'PASS',error:error instanceof Error?error.message:undefined});if(error)throw error;}
(async()=>{
  await run('LPB2-G08-LIB01','Unsupported saved HTML must be blocked explicitly before success',async()=>{
    const b=setup(true);b.fn('saveTargetToSavedLibrary')({blockId:'text',element:'section'});
    await step('No false saved success for an HTML snapshot without a supported reuse contract',{}, {writes:0,htmlNotice:true,sourceUnchanged:true},()=>({writes:b.store.size,htmlNotice:b.messages.some(s=>/HTML/i.test(s)&&/chưa hỗ trợ/i.test(s)),sourceUnchanged:JSON.stringify(b.ref.current)===b.baseline}));
  });
  await run('LPB2-G08-LIB02','Saved Text asset has complete reusable content and style, scoped to organization',async()=>{
    const b=setup();b.fn('saveTextAsset')('text','headline');const entries=JSON.parse(b.store.get(KEY)||'[]'),entry=entries[0],root=entry?.spec?.blocks?.[0];
    await step('Saved record uses the existing scoped library and retains full text/style',{}, {count:1,text:TEXT,font:24,color:'#123456',valid:true,sourceUnchanged:true,legacyWrites:false},()=>({count:entries.length,text:root?.headline,font:entry?.spec?.meta?.inlineTextStyles?.[root?.id+'::headline']?.fontSize,color:entry?.spec?.meta?.inlineTextStyles?.[root?.id+'::headline']?.color,valid:!!entry?.spec&&S.validateLandingPageLayoutIntegrity(entry.spec).ok,sourceUnchanged:JSON.stringify(b.ref.current)===b.baseline,legacyWrites:b.store.has('mkspa.lpSavedTextAssets.v1')}));
  });
  await run('LPB2-G08-LIB03','Library corruption/quota never reports success or changes draft; newest40 remain',async()=>{
    const corrupt=setup();corrupt.store.set(KEY,'{invalid');corrupt.fn('saveTextAsset')('text','headline');await step('Corrupt JSON is retained for recovery and failure is explicit',{}, {raw:'{invalid',failure:true,unchanged:true},()=>({raw:corrupt.store.get(KEY),failure:corrupt.messages.some(s=>/thất bại/i.test(s)),unchanged:JSON.stringify(corrupt.ref.current)===corrupt.baseline}));
    const quota=setup();quota.quota();quota.fn('saveTextAsset')('text','headline');await step('Quota failure performs no write and preserves current page',{}, {writes:0,failure:true,unchanged:true},()=>({writes:quota.store.size,failure:quota.messages.some(s=>/thất bại/i.test(s)),unchanged:JSON.stringify(quota.ref.current)===quota.baseline}));
    const full=setup();full.store.set(KEY,JSON.stringify(Array.from({length:40},(_,i)=>({id:'old-'+i,spec:full.ref.current}))));full.fn('saveTextAsset')('text','headline');const records=JSON.parse(full.store.get(KEY)||'[]');await step('Entry41 retains exactly the40 most recent entries',{}, {count:40,last:'old-38',newFirst:true,unchanged:true},()=>({count:records.length,last:records.at(-1)?.id,newFirst:!records[0].id.startsWith('old-'),unchanged:JSON.stringify(full.ref.current)===full.baseline}));
  });
})().catch((e:any)=>{emit({type:'error',status:'FAILED',actual:e.stack||e.message});process.exitCode=1;});
