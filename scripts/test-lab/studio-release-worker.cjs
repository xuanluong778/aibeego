const {spawnSync}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const {emit}=require('./events.cjs');
const runId=process.argv[2];assert.match(runId,/^[a-f0-9]{12}$/);
const label='aibeego.content-ads-release='+runId,name='content-ads-release-'+runId,root=path.resolve(__dirname,'../..');let failed=false;
function docker(args,allow=false){const r=spawnSync('docker',args,{encoding:'utf8',windowsHide:true,timeout:240000,maxBuffer:16*1024*1024});if(!allow&&(r.error||r.status!==0))throw new Error(r.error?.message||r.stderr);return r;}
async function main(){
  docker(['network','create','--internal','--label',label,name+'-net']);
  docker(['run','-d','--name',name+'-redis','--label',label,'--network',name+'-net','--tmpfs','/data:rw,nosuid,size=64m','redis:7-alpine','redis-server','--save','','--appendonly','no']);
  let ready=false;for(let i=0;i<30;i++){if(docker(['exec',name+'-redis','redis-cli','ping'],true).stdout.trim()==='PONG'){ready=true;break;}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
  const image='aibeego-api:local-content-ads-studio-20261212',imageId=JSON.parse(docker(['image','inspect',image]).stdout)[0].Id;
  emit({type:'setup',status:'PASS',input:{imageId,network:'internal isolated',redis:'tmpfs',ai:'fixture'},expected:{databaseUsed:false,providerNetwork:false},actual:{databaseUsed:false,providerNetwork:false}});
  const r=docker(['run','--name',name+'-api','--label',label,'--network',name+'-net','-e','STUDIO_QA_REDIS_URL=redis://'+name+'-redis:6379','--mount','type=bind,source='+path.join(root,'scripts/test-lab')+',target=/qa,readonly','--tmpfs','/qa-storage:rw,nosuid,size=128m','--entrypoint','node',image,'/qa/studio/release-artifact.cjs'],true);
  for(const line of r.stdout.split(/\r?\n/))if(line.startsWith('LAB_EVENT '))process.stdout.write(line+'\n');
  if(r.status!==0)throw new Error(r.stderr||'Artifact contract failed');
}
main().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.message});}).finally(()=>{
 const errors=[];try{const ids=docker(['ps','-aq','--filter','label='+label]).stdout.trim().split(/\s+/).filter(Boolean);if(ids.length)docker(['rm','-f',...ids]);const nets=docker(['network','ls','-q','--filter','label='+label]).stdout.trim().split(/\s+/).filter(Boolean);for(const n of nets)docker(['network','rm',n]);}catch(e){errors.push(e.message);}
 const containers=docker(['ps','-aq','--filter','label='+label],true),networks=docker(['network','ls','-q','--filter','label='+label],true);if(containers.status!==0||networks.status!==0||containers.stdout.trim()||networks.stdout.trim())errors.push('Baseline not confirmed');
 emit({type:'cleanup',status:errors.length?'FAILED':'PASS',expected:{containers:'',networks:'',databaseUsed:false},actual:{containers:containers.stdout.trim(),networks:networks.stdout.trim(),databaseUsed:false,errors}});process.exitCode=failed||errors.length?1:0;
});
