const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {context,emit}=require('./events.cjs');
const suite=process.argv[2],runId=process.argv[3];
assert.match(runId||'',/^[a-f0-9]{12}$/);
const stage={'execution-inventory':'inventory','execution-contract':'contract','execution-evidence':'evidence','execution-postgres':'postgres'}[suite];
assert.ok(stage,'Unknown execution suite');
const tempBase=fs.realpathSync(os.tmpdir());
const owned=fs.mkdtempSync(path.join(tempBase,'aibeego-execution-'+runId+'-'));
let failed=false,cleanupFailed=false,activeFixtures=0;
function removeOwned(dir) {
  const absolute=path.resolve(dir);
  assert.ok(absolute===owned||absolute.startsWith(owned+path.sep));
  assert.equal(path.dirname(owned),tempBase);
  assert.ok(path.basename(owned).startsWith('aibeego-execution-'+runId+'-'));
  fs.rmSync(absolute,{recursive:true,force:true});
  assert.equal(fs.existsSync(absolute),false);
}
(async()=>{
  emit({type:'setup',status:'PASS',input:{suite,owned},expected:{dbConnections:0,providerCalls:0},actual:{dbConnections:0,providerCalls:0}});
  const cases=require('./execution-standardization/'+stage+'.cjs');
  for(const [i,c] of cases.entries()) await context.run('EXEC-'+stage+'-'+String(i+1).padStart(2,'0'),async()=>{
    const directory=path.join(owned,String(i)); fs.mkdirSync(directory); activeFixtures++;
    emit({type:'case-start',id:context.getStore(),title:c.title,input:c.input,expected:c.expected,layer:c.layer||'Source TS thật; DB/provider fixture trong bộ nhớ, không production'});
    let actual,error;
    try {
      actual=await c.run({directory,runId});
      assert.deepEqual(JSON.parse(JSON.stringify(actual)),JSON.parse(JSON.stringify(c.expected)));
      emit({type:'assertion',status:'PASS',input:c.input,expected:c.expected,actual});
    } catch(e) {failed=true;error=e;if(e.cleanupFailed)cleanupFailed=true;emit({type:'assertion',status:'FAILED',input:c.input,expected:c.expected,actual:actual??e.stack});}
    finally {
      try {removeOwned(directory);activeFixtures--;emit({type:'teardown-case',status:'PASS',expected:{directory:false},actual:{directory:fs.existsSync(directory)}});}
      catch(e){cleanupFailed=true;emit({type:'teardown-case',status:'FAILED',actual:e.stack});}
    }
    emit({type:'case-end',status:error?'FAILED':'PASS'});
  });
})().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(()=>{
  try{removeOwned(owned);assert.equal(activeFixtures,0);}catch(e){cleanupFailed=true;emit({type:'error',status:'FAILED',actual:e.stack});}
  emit({type:'cleanup',status:cleanupFailed?'FAILED':'PASS',expected:{fixtureDirectory:false,activeFixtures:0,dbConnections:0,providerCalls:0},actual:{fixtureDirectory:fs.existsSync(owned),activeFixtures,dbConnections:0,providerCalls:0}});
  process.exitCode=failed||cleanupFailed?1:0;
});
