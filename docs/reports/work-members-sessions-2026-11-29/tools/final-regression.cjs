const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const out='/results/members-sessions-20261129',results=[];
for(const script of ['test-subscription-display.cjs','test-auth-session-web-logic.ts','test-landing-page-tenant-isolation.cjs','test-landing-page-autosave-identity.cjs','test-landing-page-autosave-stuck.cjs','test-content-marketing-logic.cjs']){
  fs.mkdirSync('/qa/scripts',{recursive:true});fs.copyFileSync('/workspace/scripts/'+script,'/qa/scripts/'+script);
  const r=spawnSync(process.execPath,['-r','/workspace/docs/reports/work-management-implementation-2026-11-28/tools/register-ts.cjs','/qa/scripts/'+script],{cwd:'/qa',encoding:'utf8',timeout:120000,maxBuffer:4000000,env:{...process.env,NODE_PATH:'/qa/apps/api/node_modules:/app/node_modules'}});
  fs.writeFileSync(out+'/final-'+script+'.log',(r.stdout||'')+'\n'+(r.stderr||''));results.push({script,status:r.status===0?'PASS':'FAIL',code:r.status});console.log(script+' '+results.at(-1).status);
}
fs.writeFileSync(out+'/final-regression.json',JSON.stringify(results,null,2));if(results.some(r=>r.status!=='PASS'))process.exitCode=1;
