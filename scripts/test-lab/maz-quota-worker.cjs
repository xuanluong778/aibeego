// Run the existing quota contracts against this checkout's compiled code and dependencies.
const {spawnSync}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict'),{emit}=require('./events.cjs');
const id=process.argv[2],root=path.resolve(__dirname,'../..');assert.match(id,/^[a-f0-9]{12}$/);
const label='aibeego.maz-quota='+id,pg='maz-quota-'+id+'-pg';let failed=false,owned=false;
function docker(args){const r=spawnSync('docker',args,{encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:8*1024*1024});if(r.error||r.status)throw Error(r.error?.message||r.stdout+r.stderr);return r.stdout.trim()}
try{
 assert.equal(docker(['ps','-aq','--filter','name=^/'+pg+'$']),'');
 docker(['run','-d','--name',pg,'--label',label,'--tmpfs','/var/lib/postgresql/data','-p','127.0.0.1::5432','-e','POSTGRES_PASSWORD=Fixture-only-qa','-e','POSTGRES_DB=qa','postgres:16-alpine']);owned=true;
 let ready=false;for(let i=0;i<60;i++){try{docker(['exec',pg,'pg_isready','-U','postgres','-d','qa']);ready=true;break}catch{Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,250)}}assert.ok(ready);
 const port=docker(['port',pg,'5432/tcp']).split(':').at(-1);
 const result=spawnSync(process.execPath,[path.join(__dirname,'maz-quota-artifact.cjs')],{cwd:root,env:{...process.env,QA_WORKSPACE_ROOT:root,QA_DATABASE_URL:'postgresql://postgres:Fixture-only-qa@127.0.0.1:'+port+'/qa',DATABASE_URL:'postgresql://fixture:fixture@127.0.0.1:9/unused'},encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:8*1024*1024});
 for(const line of (result.stdout||'').split(/\r?\n/))if(line.startsWith('LAB_EVENT '))process.stdout.write(line+'\n');
 if(result.error||result.status){failed=true;emit({type:'error',status:'FAILED',actual:result.error?.message||result.stderr||'Quota assertions failed; see case evidence'})}
}catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.message})}
finally{let remaining='UNKNOWN';const errors=[];try{if(owned){assert.equal(docker(['inspect','--format','{{ index .Config.Labels "aibeego.maz-quota" }}',pg]),id);docker(['rm','-f',pg])}remaining=docker(['ps','-aq','--filter','label='+label])}catch(e){errors.push(e.message)}const clean=!remaining&&!errors.length;emit({type:'cleanup',status:clean?'PASS':'FAILED',expected:{containers:'',websiteWrites:false},actual:{containers:remaining,websiteWrites:false,errors}});process.exitCode=failed||!clean?1:0}
