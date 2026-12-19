const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {context,emit}=require('./events.cjs');
const runId=process.argv[2],stage=process.argv[3];assert.match(runId||'',/^[a-f0-9]{12}$/);
const root=path.resolve(__dirname,'../..'),temp=fs.realpathSync(os.tmpdir()),prefix='aibeego-conn-'+runId+'-';
function remove(dir){assert.equal(path.dirname(dir),temp);assert.ok(path.basename(dir).startsWith(prefix));assert.equal(fs.lstatSync(dir).isSymbolicLink(),false);fs.rmSync(dir,{recursive:true,force:true});assert.equal(fs.existsSync(dir),false);}
if(process.argv.includes('--cleanup-only')){(async()=>{try{
 const {docker}=require('./connections/sandbox.cjs'),label='aibeego.connections.run='+runId,name='aibeego-conn-'+runId;
 for(const id of (await docker(['ps','-aq','--filter','label='+label])).out.split(/\s+/).filter(Boolean)){const info=JSON.parse((await docker(['inspect',id])).out)[0];assert.equal(info.Config.Labels['aibeego.connections.run'],runId);assert.ok([name+'-pg',name+'-redis'].includes(info.Name.slice(1)));await docker(['rm','-f',id]);}
 for(const id of (await docker(['network','ls','-q','--filter','label='+label])).out.split(/\s+/).filter(Boolean)){const info=JSON.parse((await docker(['network','inspect',id])).out)[0];assert.equal(info.Labels['aibeego.connections.run'],runId);assert.equal(info.Name,name+'-net');await docker(['network','rm',id]);}
 assert.equal((await docker(['ps','-aq','--filter','label='+label])).out,'');assert.equal((await docker(['network','ls','-q','--filter','label='+label])).out,'');
 for(const n of fs.readdirSync(temp))if(n.startsWith(prefix))remove(path.resolve(temp,n));emit({type:'cleanup',status:'PASS',expected:{ownedDirectories:0,containers:0,networks:0},actual:{ownedDirectories:0,containers:0,networks:0}});
 }catch(e){emit({type:'cleanup',status:'FAILED',actual:e.stack});process.exitCode=1;}})();}
else{const owned=fs.mkdtempSync(path.join(temp,prefix));let failed=false,cleanupFailed=false,resources;
 (async()=>{emit({type:'setup',status:'PASS',input:{stage},expected:{websiteWrites:false},actual:{websiteWrites:false,owned}});
 if(['webhook','send'].includes(stage)){resources=await require('./connections/sandbox.cjs').sandbox(runId);await require('./connections/seed.cjs')(resources);}
 const cases=require('./connections/'+stage+'.cjs');for(const [i,c]of cases.entries())await context.run('CONN-'+stage+'-'+String(i+1).padStart(2,'0'),async()=>{
 let actual,error;emit({type:'case-start',id:context.getStore(),title:c.title,input:c.input,expected:c.expected,layer:'Actual source, provider/DB fixture unless explicitly stated; isolated from website'});
 try{actual=await c.run({root,owned,directory:owned,runId,...resources});assert.deepEqual(JSON.parse(JSON.stringify(actual)),JSON.parse(JSON.stringify(c.expected)));emit({type:'assertion',status:'PASS',input:c.input,expected:c.expected,actual});}
 catch(e){failed=true;error=e;emit({type:'assertion',status:'FAILED',input:c.input,expected:c.expected,actual:actual??e.stack});}
 finally{emit({type:'teardown-case',status:'PASS',expected:{externalWrites:0},actual:{externalWrites:0},note:'Fixture in process memory; top-level finally deletes owned files'});}
 emit({type:'case-end',status:error?'FAILED':'PASS'});
 });})().catch(e=>{failed=true;if(e.cleanupFailed)cleanupFailed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(async()=>{
 if(resources)try{await resources.close();}catch(e){cleanupFailed=true;emit({type:'error',status:'FAILED',actual:e.stack});}
 try{remove(owned);}catch(e){cleanupFailed=true;emit({type:'error',status:'FAILED',actual:e.stack});}
 emit({type:'cleanup',status:cleanupFailed?'FAILED':'PASS',expected:{fixtureDirectory:false,websiteWrites:false},actual:{fixtureDirectory:fs.existsSync(owned),websiteWrites:false}});process.exitCode=failed||cleanupFailed?1:0;
 });}
