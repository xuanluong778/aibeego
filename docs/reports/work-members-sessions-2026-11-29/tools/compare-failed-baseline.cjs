const fs=require('fs'),{spawnSync}=require('child_process');
const base='/qa/baseline-failed-suites',out='/results/members-sessions-20261129';
fs.cpSync('/workspace/docs/reports/work-members-sessions-2026-11-29/baseline-failed-suites',base,{recursive:true});
fs.symlinkSync('/qa/node_modules',base+'/node_modules','dir');
fs.mkdirSync(base+'/packages/shared',{recursive:true});fs.symlinkSync('/qa/packages/shared/dist',base+'/packages/shared/dist','dir');
fs.symlinkSync('/qa/apps/web/node_modules',base+'/apps/web/node_modules','dir');
fs.copyFileSync('/qa/apps/web/package.json',base+'/apps/web/package.json');
const results=[];
for(const script of ['test-subscription-display.cjs','test-landing-page-autosave-stuck.cjs']){
  const r=spawnSync(process.execPath,[base+'/scripts/'+script],{cwd:base,encoding:'utf8',timeout:120000,maxBuffer:4000000,env:{...process.env,NODE_PATH:'/qa/apps/api/node_modules:/app/node_modules'}});
  const log=(r.stdout||'')+'\n'+(r.stderr||'');fs.writeFileSync(out+'/baseline-'+script+'.log',log);
  const sameReason=script.includes('subscription')?log.includes('API_DISPLAY_FIELD | FAIL')&&log.includes('API_PAID_PERIOD_END | FAIL'):log.includes('ReferenceError: authStorage is not defined');
  results.push({script,baselineExit:r.status,currentExit:1,sameKnownFailure:sameReason});console.log(script+' baselineExit='+r.status+' sameKnownFailure='+sameReason);
}
fs.writeFileSync(out+'/baseline-failure-comparison.json',JSON.stringify(results,null,2));if(results.some(r=>r.baselineExit!==1||!r.sameKnownFailure))process.exitCode=1;
