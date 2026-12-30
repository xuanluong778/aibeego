const fs=require('fs'),path=require('path'),{spawn}=require('child_process');const root=path.resolve(__dirname,'../../..'),origin='http://127.0.0.1:4439',dir=path.join(root,'tmp/lp-builder-audit-20261230');
(async()=>{for(const suite of process.argv.slice(2)){
 console.log('AUDIT '+suite);const code=await new Promise(resolve=>{const c=spawn(process.execPath,[path.join(root,'scripts/test-lab/run.cjs'),suite],{cwd:root,windowsHide:true,env:{...process.env,TEST_LAB_PORT:'4439'},stdio:'inherit'});c.on('exit',resolve);});
 const state=await fetch(origin+'/api/state').then(r=>r.json()),r=state.runs.find(r=>r.suite===suite);if(!r)throw Error('Missing report '+suite);
 const reports=fs.existsSync(path.join(dir,'runs.json'))?JSON.parse(fs.readFileSync(path.join(dir,'runs.json'))):[];reports.push({suite,id:r.id,status:r.status,cleanup:r.cleanup,exitCode:code});fs.writeFileSync(path.join(dir,'runs.json'),JSON.stringify(reports,null,2));
 if(r.cleanup!=='PASS')throw Error('Cleanup not PASS; stop audit '+r.id);
 // Audit only: retain FAILED results and continue independent suites after cleanup.
}})().catch(e=>{console.error(e.message);process.exitCode=1;});
