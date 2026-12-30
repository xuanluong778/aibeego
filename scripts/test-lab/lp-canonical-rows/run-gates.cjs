const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'../../..'),origin='http://127.0.0.1:4424',file=path.join(root,'tmp/lp-canonical-rows-20261229/final-gates.json');
(async()=>{for(const suite of process.argv.slice(2)){
 console.log('GATE '+suite);
 const code=await new Promise(resolve=>{const c=spawn(process.execPath,[path.join(root,'scripts/test-lab/run.cjs'),suite],{cwd:root,windowsHide:true,env:{...process.env,TEST_LAB_PORT:'4424'},stdio:'inherit'});c.on('exit',resolve);});
 assert.equal(code,0,'Gate failed; stop: '+suite);
 const state=await fetch(origin+'/api/state').then(r=>r.json());
 const candidates=fs.readdirSync(path.dirname(file).replace(/lp-canonical-rows-20261229$/,'test-lab-lp-canonical-rows')).filter(n=>/^[a-f0-9]{12}\.json$/.test(n)).map(n=>JSON.parse(fs.readFileSync(path.join(root,'tmp/test-lab-lp-canonical-rows',n)))).filter(r=>r.suite===suite||r.suite?.id===suite).sort((a,b)=>String(b.startedAt||b.createdAt).localeCompare(String(a.startedAt||a.createdAt)));
 assert(candidates.length,'Missing report '+suite);const r=candidates[0];assert(r.status==='PASS'&&r.cleanup==='PASS','Gate/cleanup not PASS '+suite);
 const all=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{};all[suite]={id:r.id,status:r.status,cleanup:r.cleanup};fs.writeFileSync(file,JSON.stringify(all,null,2));
 console.log('ACCEPTED '+suite+' '+r.id);
}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
