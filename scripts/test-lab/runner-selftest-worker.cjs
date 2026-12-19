const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict'),{context,emit}=require('./events.cjs');
const {cases,fixture,ended}=require('./runner-selftest-cases.cjs');
const root=path.resolve(__dirname,'../..'),id=process.argv[2];assert.match(id,/^[a-f0-9]{12}$/);let failed=false,cleanupFailed=false;
(async()=>{for(const [index,c]of cases.entries())await context.run('LAB-BATCH-'+(index+1),async()=>{
 emit({type:'case-start',id:context.getStore(),title:c.title,input:c.input,expected:c.expected,layer:'Test Lab engine thật; worker fixture, HTTP loopback, filesystem riêng'});
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'aibeego-lab-meta-'+id+'-'));let lab,error,actual;
 try{lab=await fixture(folder,root,c.modes,c.suites);emit({type:'setup',status:'PASS',input:{output:folder,port:'ephemeral loopback'},expected:{websiteWrites:false},actual:{websiteWrites:false}});actual=await c.run(lab,folder,root,replacement=>{lab=replacement});assert.deepEqual(actual,c.expected);emit({type:'assertion',status:'PASS',input:c.input,expected:c.expected,actual});}
 catch(e){failed=true;error=e;emit({type:'assertion',status:'FAILED',input:c.input,expected:c.expected,actual:actual??e.stack});}
 finally{try{if(lab){await ended(lab);await lab.close();}assert.equal(path.dirname(folder),path.resolve(os.tmpdir()));assert.ok(path.basename(folder).startsWith('aibeego-lab-meta-'+id+'-'));fs.rmSync(folder,{recursive:true,force:true});assert.equal(fs.existsSync(folder),false);emit({type:'teardown-case',status:'PASS',expected:{httpClosed:true,fixtureDirectory:false,websiteWrites:false},actual:{httpClosed:!lab?.server.listening,fixtureDirectory:fs.existsSync(folder),websiteWrites:false}});}catch(e){cleanupFailed=true;emit({type:'teardown-case',status:'FAILED',actual:e.stack});}}
 emit({type:'case-end',status:error?'FAILED':'PASS'});
});})().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(()=>{emit({type:'cleanup',status:cleanupFailed?'FAILED':'PASS',expected:{allFixturesDisposed:true,websiteWrites:false},actual:{allFixturesDisposed:!cleanupFailed,websiteWrites:false}});process.exitCode=failed||cleanupFailed?1:0;});
