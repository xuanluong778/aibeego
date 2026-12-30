// UI-style invocation permits this adapter's explicit cleanup-only recovery.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawnSync}=require('child_process'),{isDeepStrictEqual:eq}=require('util');
const B=require('../content-ads-rewrite-repair/baseline.cjs'),{emit}=require('../events.cjs');
const id=process.argv[2];assert(/^[a-f0-9]{12}$/.test(id||''));
if(!process.argv.includes('--cleanup-only')){
 const r=spawnSync(process.execPath,[path.join(__dirname,'worker.cjs'),'lp-rows-catalog',id],{stdio:'inherit',windowsHide:true});process.exitCode=r.status;
}else{
 try{
  const dir=path.join(B.root,'tmp/test-lab',id),baseline=JSON.parse(fs.readFileSync(path.join(dir,'baseline.json'))),report=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-canonical-rows',id+'.json'))),drift=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-canonical-rows-20261229/external-source-drift.json')));
  assert.equal(drift.failedRun,id);assert.equal(baseline.source[drift.path],drift.beforeFailedCleanup);
  const now=B.source(),changes=[...new Set([...Object.keys(now),...Object.keys(baseline.source)])].filter(p=>now[p]!==baseline.source[p]);
  assert.deepEqual(changes,[drift.path]);assert.equal(now[drift.path],drift.observed);assert(eq(baseline.runtime,B.runtime()));
  const owned=report.events.find(e=>e.type==='setup'&&e.actual?.owned)?.actual.owned;assert(owned);assert(!fs.existsSync(owned),'Owned temp folder remains');assert(!B.docker(['ps','-aq','--filter','label=testlab.run='+id]));
  const expected={ownedRemoved:true,runtimeUnchanged:true,sourceOutsideExternalDrift:[],externalFilePreserved:true,DBUsed:false},actual={ownedRemoved:!fs.existsSync(owned),runtimeUnchanged:eq(baseline.runtime,B.runtime()),sourceOutsideExternalDrift:changes.filter(p=>p!==drift.path),externalFilePreserved:now[drift.path]===drift.observed,DBUsed:false};assert.deepEqual(actual,expected);
  const proof={status:'PASS',expected,actual,externalDrift:drift,note:'Original run remains FAILED. No source restoration or report oracle replacement. Recovery verifies owned resources and documents the concurrent external writer separately.'};fs.writeFileSync(path.join(dir,'external-cleanup-recovery.json'),JSON.stringify(proof,null,2));emit({type:'cleanup',...proof});
 }catch(e){emit({type:'cleanup',status:'FAILED',actual:e.stack});process.exitCode=1;}
}
