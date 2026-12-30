const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{isDeepStrictEqual:eq}=require('util');
const B=require('../content-ads-rewrite-repair/baseline.cjs'),H=require('./db-host.cjs'),{context,emit}=require('../events.cjs');
const id=process.argv[2];assert(/^[a-f0-9]{12}$/.test(id||''));
const out=path.join(B.root,'tmp/test-lab',id);fs.mkdirSync(out,{recursive:true});
let before,backup,after,failed=false,writeAttempted=false;
const call=payload=>H.invoke(['exec','-i','-w','/app','marketingspa-api','node','-'],payload);
const durable=(name,data)=>{const file=path.join(out,name),fd=fs.openSync(file,'wx');try{fs.writeFileSync(fd,JSON.stringify(data));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}return file;};
(async()=>{try{if(process.argv.includes('--cleanup-only'))throw Error('Cleanup-only cannot rerun an authorized deployment/migration; inspect its saved proof without writes');
 before={source:B.source(),runtime:B.runtime()};durable('baseline.json',before);
 const deployed=JSON.parse(fs.readFileSync(path.join(H.dir,'deployed.json')));
 assert.equal(JSON.parse(B.docker(['inspect','marketingspa-api']))[0].Image,deployed.api.id);
 const arm=JSON.parse(fs.readFileSync(path.join(H.dir,'migration-gates.json')));
 for(const gate of arm.runs){const r=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-canonical-rows',gate+'.json')));assert(r.status==='PASS'&&r.cleanup==='PASS','Migration gate not PASS: '+gate);}
 emit({type:'setup',status:'PASS',input:{authorized:'Managed template migration only',DB:'local8080'},actual:{pageWrites:false,wholeDBRestore:false}});
 await context.run('LIVE-MIG01',async()=>{
  emit({type:'case-start',id:'LIVE-MIG01',title:'Backup durable, CAS200 managed templates, protect user pages',input:{expectedTemplates:200,fields:['definition','publishedDefinition'],userPageWrites:false}});
  backup=call({mode:'backup'});const file=durable('templates-before.json',backup);assert.equal(backup.templates.length,200);
  emit({type:'assertion',title:'Backup before write',input:{file},expected:200,actual:backup.templates.length,status:'PASS'});
  writeAttempted=true;after=call({mode:'apply',backup});durable('templates-after.json',after);
  const actual={templates:after.templates.length,canonical:after.templates.every(t=>[t.definition,t.publishedDefinition].filter(Boolean).every(v=>(v.spec||v).blocks.filter(b=>!b.sectionPlacement).every(b=>b.style?.lpRows?.length))),pages:eq(after.protectedPages,backup.protectedPages),otherTemplates:eq(after.protectedTemplates,backup.protectedTemplates)};
  const expected={templates:200,canonical:true,pages:true,otherTemplates:true};assert.deepEqual(actual,expected);
  emit({type:'assertion',title:'All200 normalized; user pages/other templates unchanged',input:{backupSha:B.sha(fs.readFileSync(file))},expected,actual,status:'PASS'});
  durable('migration-result.json',{at:new Date().toISOString(),backupFile:file,backupSha:B.sha(fs.readFileSync(file)),expected,actual,wholeDBRestore:false});
  fs.writeFileSync(path.join(H.dir,'migrated.json'),JSON.stringify({runId:id,backupFile:file,afterFile:path.join(out,'templates-after.json'),at:new Date().toISOString(),...actual}));
  emit({type:'case-end',status:'PASS'});
 });
}catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});emit({type:'case-end',status:'FAILED',error:e.stack});
 if(writeAttempted&&backup){try{const current=call({mode:'backup'});if(!eq(current.templates,backup.templates)){assert(after,'Migration response missing; inspect before any rollback');call({mode:'rollback',backup,after});}durable('rollback-proof.json',{status:'PASS',wholeDBRestore:false});}catch(recovery){durable('rollback-proof.json',{status:'FAILED',error:recovery.message,wholeDBRestore:false});}}
}finally{
 const errors=[];let protectedData=false;try{const now=call({mode:'backup'});protectedData=!!backup&&eq(now.protectedPages,backup.protectedPages)&&eq(now.protectedTemplates,backup.protectedTemplates);}catch(e){errors.push(e.message);}
 const actual={sourceUnchanged:!!before&&eq(before.source,B.source()),runtimeUnchanged:!!before&&eq(before.runtime,B.runtime()),protectedData,temporaryResources:false,wholeDBRestore:false,errors};
 const expected={sourceUnchanged:true,runtimeUnchanged:true,protectedData:true,temporaryResources:false,wholeDBRestore:false,errors:[]};const status=eq(actual,expected)?'PASS':'FAILED';fs.writeFileSync(path.join(out,'cleanup.json'),JSON.stringify({status,expected,actual},null,2));emit({type:'cleanup',status,expected,actual});process.exitCode=failed||status!=='PASS'?1:0;
}})();
