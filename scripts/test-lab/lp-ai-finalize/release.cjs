const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{isDeepStrictEqual:eq}=require('node:util');
const B=require('../spa-review-g0/baseline.cjs'),pageData=require('./page-data.cjs'),folder=path.join(B.root,'tmp/lp-ai-finalize-20261226');
const required=['lp-ai-sidebar-typecheck','lp-ai-finalize-p0','lp-ai-finalize-outline','lp-ai-p001-logic','lp-ai-p002-logic','lp-ai-evidence-logic','lp-ai-existing-api','lp-ai-existing-ui','lp-ai-sidebar-complete-ui','lp-ai-media-countdown-ui','lp-ai-media-countdown-typecheck','lp-ai-finalize-p0-ui','lp-ai-finalize-outline-ui','lp-ai-finalize-copy','lp-ai-p001-ui','lp-ai-p002-ui'];
let deploymentAttempted=false;
function command(args,label,timeout=30000){console.log(label);const stdout=path.join(folder,label+'.stdout.log'),stderr=path.join(folder,label+'.stderr.log'),of=fs.openSync(stdout,'w'),ef=fs.openSync(stderr,'w');let r;try{r=spawnSync('docker',args,{cwd:B.root,windowsHide:true,stdio:['ignore',of,ef],timeout});}finally{fs.closeSync(of);fs.closeSync(ef);}if(r.status!==0)throw Error(label+' failed; see log');return fs.readFileSync(stdout,'utf8').trim()}
function inspect(name){return JSON.parse(B.docker(['inspect',name]))[0]}
function sourceCheck(){const initial=JSON.parse(fs.readFileSync(path.join(folder,'baseline.json'))).source,now=B.source(),allow=JSON.parse(fs.readFileSync(path.join(folder,'changed-source.json')));assert(Object.keys({...initial,...now}).filter(p=>initial[p]!==now[p]).every(p=>allow.includes(p)),'Protected source changed');return now}
async function main(){
 const reports=fs.readdirSync(path.join(B.root,'tmp/test-lab-lp-ai-finalize')).filter(p=>p.endsWith('.json')).map(p=>{try{return JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-ai-finalize',p)))}catch{return null}}).filter(Boolean);
 // Report structure is checked against runner results; never infer PASS from a process merely exiting.
 const log=fs.existsSync(path.join(folder,'regression.log'))?fs.readFileSync(path.join(folder,'regression.log'),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
 for(const suite of required){if(suite==='lp-ai-sidebar-typecheck'){assert(reports.some(r=>r.suite===suite&&r.status==='PASS'&&r.cleanup==='PASS')||reports.some(r=>r.suiteId===suite&&r.status==='PASS'&&r.cleanup==='PASS'),'Missing typecheck PASS');continue;}const latest=log.filter(r=>r.suite===suite).at(-1);assert(latest&&latest.status===0&&latest.stdout.includes('Kết quả: PASS; dọn dữ liệu: PASS'),'Missing gate '+suite);}
 const source=sourceCheck(),runtime=B.runtime(),page=pageData(),api=inspect('marketingspa-api'),web=inspect('marketingspa-web');
 fs.writeFileSync(path.join(folder,'pre-deploy.json'),JSON.stringify({source,runtime,pageHash:page.hash},null,2));
 command(['tag',api.Image,'aibeego-api:before-lp-ai-finalize-20261226'],'rollback-api');command(['tag',web.Image,'aibeego-web:before-lp-ai-finalize-20261226'],'rollback-web');
 command(['build','-f','apps/api/Dockerfile','-t','aibeego-api:lp-ai-finalize-20261226-local','.'],'build-api',1200000);
 const webEnv=Object.fromEntries(web.Config.Env.map(v=>[v.slice(0,v.indexOf('=')),v.slice(v.indexOf('=')+1)]));
 command(['build','-f','apps/web/Dockerfile','--build-arg','LP_RELEASE_BUILD=1','--build-arg','NEXT_PUBLIC_APP_URL=http://localhost:8080','--build-arg','NEXT_PUBLIC_API_URL=http://localhost:8080','--build-arg','NEXT_PUBLIC_WS_URL=ws://localhost:8080','--build-arg','NEXT_PUBLIC_GOOGLE_CLIENT_ID='+(webEnv.NEXT_PUBLIC_GOOGLE_CLIENT_ID||''),'--build-arg','API_INTERNAL_URL=http://api:4000','-t','aibeego-web:lp-ai-finalize-20261226-local','.'],'build-web',1200000);
 assert(eq(source,B.source()),'Source changed during build');
 const version=JSON.parse(command(['run','--rm','--network','none','--entrypoint','cat','aibeego-web:lp-ai-finalize-20261226-local','/app/apps/web/public/landing-page-builder-version.json'],'read-version'));
 const publicVersion=path.join(B.root,'apps/web/public/landing-page-builder-version.json');fs.copyFileSync(publicVersion,path.join(folder,'public-version-before.json'));fs.writeFileSync(publicVersion,JSON.stringify(version));
 const compose=['compose','-p','aibeego','-f','docker-compose.yml','-f','docker-compose.local-db.yml','-f','deploy/local-lp-ai-finalize.yml'];
 deploymentAttempted=true;
 command([...compose,'up','-d','--no-deps','--no-build','api','web'],'deploy-api-web',180000);
 // Nginx may retain old upstream IPs after container replacement. Reload its existing process only.
 command(['exec','marketingspa-nginx','nginx','-s','reload'],'reload-local-nginx');
 let healthy=false;for(let n=0;n<40;n++){try{const health=await fetch('http://127.0.0.1:8080/api/v1/health',{signal:AbortSignal.timeout(3000)});if(health.ok){healthy=true;break}}catch{}await new Promise(r=>setTimeout(r,1500));}
 assert(healthy,'Local API health did not recover');
 const after=B.runtime();assert(runtime.filter(c=>!['marketingspa-api','marketingspa-web'].includes(c.name)).every(c=>after.some(n=>eq(n,c))),'Unrelated container changed');
 for(const name of ['marketingspa-api','marketingspa-web'])assert.equal(after.find(c=>c.name===name).envDigest,runtime.find(c=>c.name===name).envDigest,'Environment changed '+name);
 assert.equal(pageData().hash,page.hash,'Website page changed');
 const release={built:true,apiImage:inspect('marketingspa-api').Image,webImage:inspect('marketingspa-web').Image,buildId:B.docker(['exec','marketingspa-web','cat','/app/apps/web/.next/BUILD_ID']),version,source,unrelatedKept:true,pageHash:page.hash,createdAt:new Date().toISOString()};assert.equal(release.buildId,version.buildId);fs.writeFileSync(path.join(folder,'deployed.json'),JSON.stringify(release,null,2));console.log('LOCAL RELEASE READY '+release.buildId);
}
main().catch(e=>{console.error(e.message);if(deploymentAttempted){try{const rollback=path.join(folder,'rollback.yml');fs.writeFileSync(rollback,'services:\n  api:\n    image: aibeego-api:before-lp-ai-finalize-20261226\n  web:\n    image: aibeego-web:before-lp-ai-finalize-20261226\n');fs.copyFileSync(path.join(folder,'public-version-before.json'),path.join(B.root,'apps/web/public/landing-page-builder-version.json'));command(['compose','-p','aibeego','-f','docker-compose.yml','-f','docker-compose.local-db.yml','-f',rollback,'up','-d','--no-deps','--no-build','api','web'],'rollback-deployment',180000);command(['exec','marketingspa-nginx','nginx','-s','reload'],'rollback-nginx');console.error('Restored previous local API/web images; no DB operation');}catch(rollbackError){console.error('Rollback requires attention: '+rollbackError.message);}}process.exitCode=1});
