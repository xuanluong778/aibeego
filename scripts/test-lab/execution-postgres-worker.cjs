const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process');
const {emit}=require('./events.cjs');
const runId=process.argv[2];assert.match(runId||'',/^[a-f0-9]{12}$/);
if(!process.argv.includes('--cleanup-only')) {
  const child=spawn(process.execPath,[path.join(__dirname,'execution-standardization-worker.cjs'),'execution-postgres',runId],{windowsHide:true,stdio:'inherit'});
  child.on('error',e=>{emit({type:'error',status:'FAILED',actual:e.message});process.exitCode=1;});
  child.on('close',code=>{process.exitCode=code??1;});
} else {
  function docker(args){const p=spawnSync('docker',args,{encoding:'utf8',windowsHide:true,timeout:30000});if(p.status!==0)throw Error(p.stderr||p.error?.message||'Docker failed');return p.stdout.trim();}
  try {
    const label='aibeego.execution.run='+runId,name='aibeego-execution-'+runId;
    const ids=docker(['ps','-aq','--filter','label='+label]).split(/\s+/).filter(Boolean);
    for(const id of ids){const info=JSON.parse(docker(['inspect',id]))[0];assert.equal(info.Config.Labels['aibeego.execution.run'],runId);assert.equal(info.Name,'/'+name);docker(['rm','-f',id]);}
    const networks=docker(['network','ls','-q','--filter','label='+label]).split(/\s+/).filter(Boolean);
    for(const id of networks){const info=JSON.parse(docker(['network','inspect',id]))[0];assert.equal(info.Labels['aibeego.execution.run'],runId);assert.equal(info.Name,name+'-net');docker(['network','rm',id]);}
    const temp=fs.realpathSync(os.tmpdir()),prefix='aibeego-execution-'+runId+'-';
    for(const entry of fs.readdirSync(temp)){if(!entry.startsWith(prefix))continue;const target=path.resolve(temp,entry);assert.equal(path.dirname(target),temp);assert.equal(fs.lstatSync(target).isSymbolicLink(),false);fs.rmSync(target,{recursive:true,force:true});assert.equal(fs.existsSync(target),false);}
    assert.equal(docker(['ps','-aq','--filter','label='+label]),'');assert.equal(docker(['network','ls','-q','--filter','label='+label]),'');
    assert.equal(fs.readdirSync(temp).filter(x=>x.startsWith(prefix)).length,0);
    emit({type:'cleanup',status:'PASS',expected:{ownedContainers:0,ownedNetworks:0,tempFixtures:0,websiteWrites:false},actual:{ownedContainers:0,ownedNetworks:0,tempFixtures:0,websiteWrites:false},note:'Cleanup-only: no product tests rerun; original test status remains FAILED.'});
  }catch(e){emit({type:'cleanup',status:'FAILED',actual:e.stack});process.exitCode=1;}
}
