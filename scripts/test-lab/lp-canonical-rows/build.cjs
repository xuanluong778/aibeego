const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawnSync}=require('child_process'),B=require('../content-ads-rewrite-repair/baseline.cjs');
module.exports=mode=>[{id:mode==='build-web'?'BUILDWEB':'BUILDAPI',title:mode==='build-web'?'Full Next build từ bản local đã duyệt +20file được khoanh':'Build API Shared overlay, giữ nguyên API dist/Auth/OAuth',input:{mode,base:'accepted local images',scope:require('./product-files.json')},expected:0,run({out}){
 const id=path.basename(out),r=spawnSync(process.execPath,[path.join(__dirname,'release.cjs'),mode],{cwd:B.root,windowsHide:true,encoding:'utf8',timeout:1800000,maxBuffer:4e6,env:{...process.env,LP_ROWS_BUILD_RUN:id}});
 fs.writeFileSync(path.join(out,'release.log'),(r.stdout||'')+(r.stderr||''));
 const dir=path.join(B.root,'tmp/lp-canonical-rows-20261229');for(const name of fs.readdirSync(dir).filter(f=>f.endsWith('.log')))fs.copyFileSync(path.join(dir,name),path.join(out,name));
 const owned=B.docker(['ps','-aq','--filter','label=aibeego.canonical-rows.build='+id]);
 fs.writeFileSync(path.join(out,'build-cleanup.json'),JSON.stringify({status:owned?'FAILED':'PASS',ownContainersRemoved:!owned,candidateImageRetained:true,privateSourceContextRetainedForReview:true}));assert(!owned,'Build containers remain');
 return r.status;
}}];
