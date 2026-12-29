const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{isDeepStrictEqual:eq}=require('util');
const B=require('../spa-review-g0/baseline.cjs'),{emit}=require('../events.cjs'),id=process.argv[2];
try {
 assert(/^[a-f0-9]{12}$/.test(id));
 const report=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-content-ads-height-fill',id+'.json')));
 assert.equal(report.events.filter(e=>e.type==='setup'||e.type==='case-start').length,0,'Recovery only supports failure before resource setup');
 assert(report.events.some(e=>e.type==='error'&&String(e.actual).includes('Docker read failed: ps')));
 const baseline=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/content-ads-height-fill-20261228/baseline.json')));
 assert(eq(B.runtime(),baseline.runtime),'Runtime baseline differs after restart');
 const source=B.source(),allowed=['apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.tsx','apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.module.css'];
 assert(Object.keys(source).every(f=>allowed.includes(f)||baseline.source[f]===source[f]),'Protected source differs');
 const name='ads-height-ui-'+id;
 assert.equal(B.docker(['ps','-a','--filter','name=^/'+name+'$','--format','{{.Names}}']),'','Owned container remains');
 const actual={preSetupFailureConfirmed:true,browserAndServerNeverStarted:true,ownedContainerAbsent:true,runtimeMatchesTaskBaseline:true,protectedSourceIntact:true,websiteDBUsed:false};
 fs.writeFileSync(path.join(B.root,'tmp/test-lab',id,'cleanup-only.json'),JSON.stringify({at:new Date().toISOString(),status:'PASS',originalTestStatus:'FAILED',actual},null,2));
 emit({type:'cleanup',status:'PASS',expected:{preSetupFailureConfirmed:true,browserAndServerNeverStarted:true,ownedContainerAbsent:true,runtimeMatchesTaskBaseline:true,protectedSourceIntact:true,websiteDBUsed:false},actual,title:'Recovery riêng: Docker tắt trước setup; không chạy lại test'});
} catch(e) {
 emit({type:'cleanup',status:'FAILED',actual:e.stack});process.exitCode=1;
}
