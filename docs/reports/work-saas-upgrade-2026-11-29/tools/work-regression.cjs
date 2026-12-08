const fs=require('fs'),{spawnSync}=require('child_process');
const phase=process.argv[2]||'current',out='/results/work-saas-20261129',results=[];fs.mkdirSync(out,{recursive:true});
for(const script of ['test-work-management-rbac.ts','test-work-management-collab.ts','test-work-management-insights.ts','test-work-task-detail.ts','test-work-management-full-matrix.ts','test-work-management-service-integration.cjs']){
 const r=spawnSync(process.execPath,['-r','/workspace/docs/reports/work-management-implementation-2026-11-28/tools/register-ts.cjs','/workspace/scripts/'+script],{cwd:'/qa/apps/api',encoding:'utf8',timeout:180000,maxBuffer:8000000,env:{...process.env,NODE_PATH:'/qa/apps/api/node_modules:/app/node_modules',WM_TEST_DATABASE_CONFIRMED:'1',WM_PRISMA_CLIENT:'/qa/generated-client',WM_QA_REPORT:out+'/'+phase+'-service.json'}});
 fs.writeFileSync(out+'/'+phase+'-'+script+'.log',(r.stdout||'')+'\n'+(r.stderr||''));results.push({script,status:r.status===0?'PASS':'FAIL',code:r.status});console.log(script+' '+results.at(-1).status);
}
fs.writeFileSync(out+'/'+phase+'-work-regression.json',JSON.stringify(results,null,2));if(results.some(x=>x.status!=='PASS'))process.exitCode=1;
