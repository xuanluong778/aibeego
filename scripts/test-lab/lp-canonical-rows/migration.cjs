const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawnSync}=require('child_process'),B=require('../content-ads-rewrite-repair/baseline.cjs'),H=require('./db-host.cjs');
const cmd=args=>{const r=spawnSync('docker',args,{encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:3e6});assert.equal(r.status,0,(r.stderr||'').slice(-1200));return r.stdout.trim();};
module.exports=[{id:'MIG01',title:'Rehearsal200templates trong DB riêng, CAS, backup/rollback và bảo vệ trang khách',input:{snapshot:200,DB:'private internal network + PostgreSQL tmpfs',websiteWrites:false},expected:{templates:200,rows:true,protected:true,rollback:true,cas:true},run({out}){
 const id=path.basename(out),net='lp-rows-net-'+id,pg='lp-rows-pg-'+id,app='lp-rows-db-'+id;let created=false;
 const image=cmd(['inspect','marketingspa-api','--format','{{.Image}}']);
 const call=payload=>{try{return H.invoke(['run','--rm','-i','--name',app,'--label','testlab.run='+id,'--network',net,'-e','DATABASE_URL=postgresql://fixture:fixture@lp-db:5432/fixture','-w','/app','--entrypoint','node',image,'-'],payload);}catch(e){fs.writeFileSync(path.join(out,'db-error-'+payload.mode+'.json'),JSON.stringify(e.diagnostics||{error:e.stack},null,2));throw e;}};
 try{
  cmd(['network','create','--internal','--label','testlab.run='+id,net]);created=true;
  cmd(['run','-d','--name',pg,'--label','testlab.run='+id,'--network',net,'--network-alias','lp-db','-e','POSTGRES_USER=fixture','-e','POSTGRES_PASSWORD=fixture','-e','POSTGRES_DB=fixture','--tmpfs','/var/lib/postgresql/data','postgres:16-alpine']);
  let ready=false;for(let i=0;i<30;i++){const r=spawnSync('docker',['exec',pg,'pg_isready','-U','fixture','-d','fixture'],{windowsHide:true,stdio:'ignore'});if(r.status===0){ready=true;break;}spawnSync('docker',['exec',pg,'sleep','1'],{windowsHide:true,stdio:'ignore'});}assert(ready,'Private PostgreSQL not ready');
  const templates=JSON.parse(fs.readFileSync(path.join(H.dir,'templates-readonly.json'))).templates;
  const backup=call({mode:'seed',templates});fs.writeFileSync(path.join(out,'isolated-backup.json'),JSON.stringify(backup));
  const after=call({mode:'apply',backup});fs.writeFileSync(path.join(out,'isolated-after.json'),JSON.stringify(after));
  let cas=false;try{call({mode:'apply',backup});}catch(e){cas=/concurrently|version changed|CAS/.test(e.message);}assert(cas,'Stale backup must be rejected');
  const rollback=call({mode:'rollback',backup,after});fs.writeFileSync(path.join(out,'isolated-rollback.json'),JSON.stringify(rollback));
  const entries=s=>s.templates.map(t=>[t.id,t.definition,t.publishedDefinition,t.updatedAt]);assert.deepEqual(entries(rollback),entries(backup));
  return{templates:after.templates.length,rows:after.templates.every(t=>(t.definition.spec||t.definition).blocks.filter(b=>!b.sectionPlacement).every(b=>b.style?.lpRows?.length)),protected:JSON.stringify(after.protectedPages)===JSON.stringify(backup.protectedPages),rollback:true,cas};
 }finally{
  const logs=spawnSync('docker',['logs',pg],{encoding:'utf8',windowsHide:true});fs.writeFileSync(path.join(out,'postgres.log'),(logs.stdout||'')+(logs.stderr||''));
  for(const n of [app,pg])spawnSync('docker',['rm','-f',n],{windowsHide:true,stdio:'ignore'});
  if(created)spawnSync('docker',['network','rm',net],{windowsHide:true,stdio:'ignore'});
  const actual={containersRemoved:!B.docker(['ps','-aq','--filter','label=testlab.run='+id]),networkRemoved:!B.docker(['network','ls','-q','--filter','name=^'+net+'$']),websiteDBUsed:false};
  const clean=actual.containersRemoved&&actual.networkRemoved;fs.writeFileSync(path.join(out,'migration-cleanup.json'),JSON.stringify({status:clean?'PASS':'FAILED',actual},null,2));assert(clean,'Private DB cleanup failed');
 }
}}];
