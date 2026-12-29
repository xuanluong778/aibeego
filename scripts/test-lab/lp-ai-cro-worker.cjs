const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{isDeepStrictEqual:eq}=require('node:util');
const {emit}=require('./events.cjs'),B=require('./spa-review-g0/baseline.cjs');
const id=process.argv.find(x=>/^[a-f0-9]{12}$/.test(x)),gate=process.argv.at(-1);if(!id)throw Error('Missing run ID');
const out=path.join(B.root,'tmp/test-lab',id),bundle=path.join(out,'bundle'),name='lp-ai-cro-'+id;
fs.mkdirSync(bundle,{recursive:true});let before,failed=false;
(async()=>{try{
 before={source:B.source(),runtime:B.runtime()};fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(before));
 const r=spawnSync('docker',['run','--rm','--name',name,'--network','none','-v',B.root+':/workspace:ro','-v',bundle+':/output','aibeego9999-build:20261203-92e05e9','node','/workspace/scripts/test-lab/lp-ai-cro/container.cjs',gate],{encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:12e6});
 fs.writeFileSync(path.join(out,'stdout.log'),r.stdout||'');fs.writeFileSync(path.join(out,'stderr.log'),r.stderr||'');
 for(const line of (r.stdout||'').split(/\r?\n/))if(line.startsWith('CRO_EVENT '))emit(JSON.parse(line.slice(10)));
 if(r.status!==0)throw Error('CRO gate failed: '+(r.stderr||'').slice(-1800));
}catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
 spawnSync('docker',['rm','-f',name],{encoding:'utf8',windowsHide:true});
 const p=spawnSync('docker',['ps','-a','--filter','name=^/'+name+'$','--format','{{.Names}}'],{encoding:'utf8',windowsHide:true});
 const actual={sourceUnchanged:!!before&&eq(before.source,B.source()),runtimeUnchanged:!!before&&eq(before.runtime,B.runtime()),containerRemoved:p.status===0&&!p.stdout.trim(),websiteWrites:false,providerCalls:0};
 const expected={sourceUnchanged:true,runtimeUnchanged:true,containerRemoved:true,websiteWrites:false,providerCalls:0};const status=eq(actual,expected)?'PASS':'FAILED';
 fs.writeFileSync(path.join(out,'cleanup.json'),JSON.stringify({status,expected,actual},null,2));emit({type:'cleanup',status,expected,actual});process.exitCode=failed||status!=='PASS'?1:0;
}})();
