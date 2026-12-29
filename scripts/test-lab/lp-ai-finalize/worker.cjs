const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const B=require('../spa-review-g0/baseline.cjs');
module.exports=async({id,gate,out,emit})=>{
 const bundle=path.join(out,'bundle');fs.mkdirSync(bundle,{recursive:true});
 if(gate==='local')return require('./local.cjs')({id,gate,out,emit});
 if(gate.endsWith('ui')){
   const p=spawnSync(process.execPath,[path.join(__dirname,'ui-worker.cjs'),id,'mc-ui',gate],{encoding:'utf8',windowsHide:true,timeout:240000,maxBuffer:15e6});
   for(const line of (p.stdout||'').split(/\r?\n/)) if(line.startsWith('LAB_EVENT ')) emit(JSON.parse(line.slice(10)));
   fs.writeFileSync(path.join(out,'ui.stdout.log'),p.stdout||'');fs.writeFileSync(path.join(out,'ui.stderr.log'),p.stderr||'');
   if(fs.existsSync(path.join(out,'cleanup.json')))fs.copyFileSync(path.join(out,'cleanup.json'),path.join(out,'ui-resource-cleanup.json'));
   if(p.status!==0)throw Error('UI gate failed: '+(p.stderr||p.stdout||'').slice(-1500));return;
 }
 const pageBefore=gate==='copy'?require('./page-data.cjs')():null;
 if(pageBefore)fs.writeFileSync(path.join(bundle,'website-copy.json'),JSON.stringify(pageBefore.data));
 const name='lp-ai-final-'+id;
 try{
 const p=spawnSync('docker',['run','--rm','--name',name,'--network','none','-v',B.root+':/workspace:ro','-v',bundle+':/output','aibeego9999-build:20261203-92e05e9','node','/workspace/scripts/test-lab/lp-ai-finalize/container.cjs',gate],{encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:15e6});
 fs.writeFileSync(path.join(out,'logic.stdout.log'),p.stdout||'');fs.writeFileSync(path.join(out,'logic.stderr.log'),p.stderr||'');
 for(const line of (p.stdout||'').split(/\r?\n/))if(line.startsWith('FINAL_EVENT '))emit(JSON.parse(line.slice(12)));
 if(p.status!==0)throw Error('Logic gate failed: '+(p.stderr||p.stdout||'').slice(-2000));
 }finally{
 spawnSync('docker',['rm','-f',name],{windowsHide:true,encoding:'utf8'});
 const p=spawnSync('docker',['ps','-a','--filter','name=^/'+name+'$','--format','{{.Names}}'],{windowsHide:true,encoding:'utf8'});
 const absent=p.status===0&&!p.stdout.trim(),pageUnchanged=!pageBefore||require('./page-data.cjs')().hash===pageBefore.hash;
 const copyPath=path.join(bundle,'isolated-copy.json');if(fs.existsSync(copyPath))fs.unlinkSync(copyPath);
 const copyRemoved=!fs.existsSync(copyPath);const ok=absent&&pageUnchanged&&copyRemoved;
 fs.writeFileSync(path.join(out,'resource-cleanup.json'),JSON.stringify({status:ok?'PASS':'FAILED',containerAbsent:absent,pageUnchanged,copyRemoved}));if(!ok)throw Error('Container/page/copy cleanup unverified');
 }
};
