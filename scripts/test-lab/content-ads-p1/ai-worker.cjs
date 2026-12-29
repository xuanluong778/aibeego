const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict'),B=require('../spa-review-g0/baseline.cjs'),{emit}=require('../events.cjs');
const id=process.argv[2];
if(process.argv.includes('--cleanup-only')){
 try{
  assert.match(id,/^[a-f0-9]{12}$/);const report=require(path.join(B.root,'tmp/test-lab-content-ads-p1',id+'.json')),before=require(path.join(B.root,'tmp/test-lab',id,'baseline.json'));
  assert.equal(report.suite,'ads-p1-ai');assert.notEqual(report.status,'RUNNING');assert.equal(report.exitCode,1);
  assert.deepEqual(B.source(),before.source);
  const release=require(path.join(B.root,'tmp/lp-ai-sidebar-height-20261228-v2/deployed.json'));
  const current=B.runtime();assert.deepEqual(current,release.runtime);
  assert.deepEqual(before.runtime.filter(x=>x.name!=='marketingspa-web'),current.filter(x=>x.name!=='marketingspa-web'));
  assert.equal(current.find(x=>x.name==='marketingspa-web').image,release.image);
  assert.equal(fs.readdirSync(os.tmpdir()).filter(n=>n.startsWith('aibeego-ads-p1-'+id+'-')).length,0);
  const proof={originalTestRemains:'FAILED',sourceUnchanged:true,websiteDBUsed:false,ownedResourcesAbsent:true,externalWebRelease:{image:release.image,buildId:release.buildId,at:release.at},protectedRuntimeUnchanged:true};
  fs.writeFileSync(path.join(B.root,'tmp/test-lab',id,'external-release-recovery.json'),JSON.stringify(proof,null,2));
  emit({type:'cleanup',status:'PASS',title:'Kiểm chứng cleanup riêng sau cập nhật web bởi tác vụ khác; test FAILED giữ nguyên',actual:proof});
 }catch(e){emit({type:'cleanup',status:'FAILED',actual:e.stack});process.exitCode=1;}
}else{process.argv=['node','worker','ads-p1-ai',id];require('./worker.cjs');}
