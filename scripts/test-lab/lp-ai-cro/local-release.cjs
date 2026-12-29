const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{isDeepStrictEqual:eq}=require('node:util');
const B=require('../spa-review-g0/baseline.cjs'),dir=path.join(B.root,'tmp/lp-ai-cro-local-20261227'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'context-manifest.json'))),base=JSON.parse(fs.readFileSync(path.join(dir,'baseline.json')));
const mode=process.argv[2],tags={api:'aibeego-api:lp-ai-cro-20261227-local',web:'aibeego-web:lp-ai-cro-20261227-local'},oldTags={api:'aibeego-api:before-lp-ai-cro-20261227',web:'aibeego-web:before-lp-ai-cro-20261227'};
const compose=['compose','-p','aibeego','-f','docker-compose.yml','-f','docker-compose.local-db.yml'];
const runtimeCheck=require('./local-runtime.cjs');
function unchangedRuntime(){const state=runtimeCheck(B,base.runtime,B.runtime());assert(state.protectedUnchanged&&state.externalRecognized,'Protected runtime changed or an unknown container appeared');fs.appendFileSync(path.join(dir,'external-test-observations.jsonl'),JSON.stringify({at:new Date().toISOString(),...state})+'\n');}
const inspect=n=>JSON.parse(B.docker(['inspect',n]))[0];
function cmd(args,label,timeout=30000){console.log(label);const of=fs.openSync(path.join(dir,label+'.out.log'),'w'),ef=fs.openSync(path.join(dir,label+'.err.log'),'w');let r;try{r=spawnSync('docker',args,{cwd:B.root,windowsHide:true,stdio:['ignore',of,ef],timeout});}finally{fs.closeSync(of);fs.closeSync(ef);}assert(r.status===0,label+' failed; see logs');return fs.readFileSync(path.join(dir,label+'.out.log'),'utf8').trim();}
function source(){const state=require('./local-source.cjs')(base.source,B.source(),manifest);assert(state.protectedSourceUnchanged,'Protected workspace source changed');fs.appendFileSync(path.join(dir,'external-source-observations.jsonl'),JSON.stringify({at:new Date().toISOString(),...state})+'\n');}
function finishBuild(){const version=JSON.parse(cmd(['run','--rm','--network','none','--entrypoint','cat',tags.web,'/app/apps/web/public/landing-page-builder-version.json'],'read-version'));fs.writeFileSync(path.join(dir,'candidate.json'),JSON.stringify({apiImage:inspect(tags.api).Id,webImage:inspect(tags.web).Id,tags,version,builtAt:new Date().toISOString()},null,2));fs.writeFileSync(path.join(B.root,'deploy/local-lp-ai-cro.yml'),'# Local8080 only; API/web artifacts, no migrations or worker update.\nservices:\n  api:\n    image: '+tags.api+'\n  web:\n    image: '+tags.web+'\n');fs.writeFileSync(path.join(B.root,'deploy/local-lp-ai-cro-rollback.yml'),'services:\n  api:\n    image: '+oldTags.api+'\n  web:\n    image: '+oldTags.web+'\n');console.log('CANDIDATE READY '+version.buildId);}
async function ready(){for(let i=0;i<50;i++){try{const results=await Promise.all(['/api/v1/health','/api/v1/ready','/login'].map(p=>fetch('http://127.0.0.1:8080'+p,{signal:AbortSignal.timeout(3000)}).then(r=>r.status)));if(results.every(s=>s===200))return;}catch{}await new Promise(r=>setTimeout(r,1200));}throw Error('Local API/web did not become ready');}
async function rollback(){cmd([...compose,'-f','deploy/local-lp-ai-cro-rollback.yml','up','-d','--no-deps','--no-build','api','web'],'rollback-api-web',180000);fs.copyFileSync(path.join(dir,'public-version-before.json'),path.join(B.root,'apps/web/public/landing-page-builder-version.json'));cmd(['exec','marketingspa-nginx','nginx','-s','reload'],'rollback-nginx');await ready();fs.writeFileSync(path.join(dir,'rolled-back.json'),JSON.stringify({at:new Date().toISOString(),api:inspect('marketingspa-api').Image,web:inspect('marketingspa-web').Image,dbRestore:false},null,2));}
let attempted=false;
(async()=>{
 source();assert.equal(base.runtime.length,58);assert(manifest.excludedForeignEdits===11&&manifest.changedFiles.length===10);
 if(mode==='adopt'){
  const current=B.runtime(),state=runtimeCheck(B,base.runtime,current,['marketingspa-api','marketingspa-web']);assert(state.protectedUnchanged&&state.externalRecognized,'Unrelated runtime changed');
  for(const name of ['marketingspa-api','marketingspa-web'])assert.equal(current.find(c=>c.name===name).envDigest,base.runtime.find(c=>c.name===name).envDigest,'Environment changed '+name);
  const evidence=[];for(const file of manifest.changedFiles.filter(f=>f.startsWith('apps/api/')||f.startsWith('packages/shared/'))){const remote=file.startsWith('apps/api/')?'/app/'+file.slice(9):'/app/node_modules/@marketingspa/shared/src/'+file.slice('packages/shared/src/'.length),live=B.docker(['exec','marketingspa-api','cat',remote]),expected=fs.readFileSync(path.join(B.root,file),'utf8');assert.equal(B.sha(live.replace(/\r\n/g,'\n').trimEnd()),B.sha(expected.replace(/\r\n/g,'\n').trimEnd()),'Live CRO source differs '+file);evidence.push({file,match:true});}
  const api=inspect('marketingspa-api'),web=inspect('marketingspa-web'),buildId=B.docker(['exec','marketingspa-web','cat','/app/apps/web/.next/BUILD_ID']);
  fs.copyFileSync(path.join(B.root,'apps/web/public/landing-page-builder-version.json'),path.join(dir,'public-version-before-adoption.json'));fs.writeFileSync(path.join(B.root,'apps/web/public/landing-page-builder-version.json'),JSON.stringify({buildId}));
  fs.writeFileSync(path.join(dir,'pre-deploy-page.json'),JSON.stringify(require('./local-page.cjs')(),null,2));
  for(const [service,c]of [['api',api],['web',web]])cmd(['tag',c.Image,'aibeego-'+service+':before-cro-local-adoption-20261227'],'backup-combined-'+service);
  const release={apiImage:api.Image,webImage:web.Image,version:{buildId},source:base.source,runtime:current,adoptedCombinedRelease:true,provenance:{api:api.Config.Image,web:web.Config.Image,reason:'Concurrent Opinion release already contains current CRO; preserve both upgrades'},liveAPISourceEvidence:evidence,deployedAt:new Date().toISOString(),noMigrations:true};fs.writeFileSync(path.join(dir,'deployed.json'),JSON.stringify(release,null,2));await ready();
  const test=spawnSync(process.execPath,['scripts/test-lab/run.cjs','lp-ai-cro-local'],{cwd:B.root,env:{...process.env,TEST_LAB_PORT:'4406'},encoding:'utf8',windowsHide:true,timeout:600000,maxBuffer:15e6});fs.writeFileSync(path.join(dir,'post-deploy-test.log'),(test.stdout||'')+(test.stderr||''));process.stdout.write(test.stdout||'');const id=/Lượt chạy: ([a-f0-9]{12})/.exec(test.stdout||'')?.[1],report=id&&JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-ai-cro-local',id+'.json')));assert(test.status===0&&report?.status==='PASS'&&report?.cleanup==='PASS','Combined release verification failed; kept current combined images');release.testRun=id;release.acceptedAt=new Date().toISOString();fs.writeFileSync(path.join(dir,'deployed.json'),JSON.stringify(release,null,2));console.log('LOCAL8080 COMBINED RELEASE ACCEPTED '+buildId);return;
 }
 if(mode==='finalize'){
  for(const service of ['api','web']){const log=fs.readFileSync(path.join(dir,'build-'+service+'.err.log'),'utf8');assert(!log.includes('ERROR: failed')&&/#20 DONE/.test(log),'Build not complete '+service);}
  finishBuild();return;
 }
 if(mode==='build'){
  unchangedRuntime();
  for(const service of ['api','web'])cmd(['tag',base.runtime.find(c=>c.name==='marketingspa-'+service).image,oldTags[service]],'backup-'+service);
  const ctx=path.join(B.root,manifest.context);
  cmd(['build','--progress=plain','-f',path.join(ctx,'apps/api/Dockerfile'),'-t',tags.api,ctx],'build-api',1500000);
  const web=inspect('marketingspa-web'),env=Object.fromEntries(web.Config.Env.map(s=>{const i=s.indexOf('=');return[s.slice(0,i),s.slice(i+1)];}));
  const args=['build','--progress=plain','-f',path.join(ctx,'apps/web/Dockerfile'),'--build-arg','LP_RELEASE_BUILD=1'];
  for(const key of ['NEXT_PUBLIC_APP_URL','NEXT_PUBLIC_API_URL','NEXT_PUBLIC_WS_URL','NEXT_PUBLIC_GOOGLE_CLIENT_ID','API_INTERNAL_URL'])args.push('--build-arg',key+'='+(env[key]||''));
  cmd([...args,'-t',tags.web,ctx],'build-web',1500000);source();
  finishBuild();return;
 }
 if(mode==='rollback'){await rollback();return;}
 assert.equal(mode,'deploy');const candidate=JSON.parse(fs.readFileSync(path.join(dir,'candidate.json')));unchangedRuntime();
 const reportsDir=path.join(B.root,'tmp/test-lab-lp-ai-cro-local'),reports=fs.readdirSync(reportsDir).filter(f=>/^[a-f0-9]{12}\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(path.join(reportsDir,f))));
 const candidateRun=reports.filter(r=>r.suite==='lp-ai-cro-candidate').sort((a,b)=>b.startedAt.localeCompare(a.startedAt))[0];assert(candidateRun?.status==='PASS'&&candidateRun.cleanup==='PASS','Candidate compiled test/cleanup must PASS before deployment');
 assert(require('./local-source.cjs')(base.source,JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab',candidateRun.id,'baseline.json'))).source,manifest).protectedSourceUnchanged,'Protected source changed after candidate test');
 const config=JSON.parse(B.docker([...compose,'-f','deploy/local-lp-ai-cro.yml','config','--format','json']));
 for(const service of ['api','web']){const current=inspect('marketingspa-'+service),env=Object.fromEntries(current.Config.Env.map(s=>{const i=s.indexOf('=');return[s.slice(0,i),s.slice(i+1)];}));assert(Object.entries(config.services[service].environment).every(([k,v])=>String(v)===env[k]),'Compose would change environment '+service);}
 fs.writeFileSync(path.join(dir,'pre-deploy-page.json'),JSON.stringify(require('./local-page.cjs')(),null,2));
 attempted=true;fs.writeFileSync(path.join(B.root,'apps/web/public/landing-page-builder-version.json'),JSON.stringify(candidate.version));
 cmd([...compose,'-f','deploy/local-lp-ai-cro.yml','up','-d','--no-deps','--no-build','api','web'],'deploy-api-web',180000);cmd(['exec','marketingspa-nginx','nginx','-s','reload'],'reload-nginx');await ready();
 source();const now=B.runtime(),state=runtimeCheck(B,base.runtime,now,['marketingspa-api','marketingspa-web']);assert(state.protectedUnchanged&&state.externalRecognized,'Unrelated runtime changed');
 for(const name of ['marketingspa-api','marketingspa-web'])assert.equal(now.find(c=>c.name===name).envDigest,base.runtime.find(c=>c.name===name).envDigest,'Environment changed '+name);
 const release={...candidate,deployedAt:new Date().toISOString(),source:base.source,runtime:now,onlyApiWebUpdated:true,noMigrations:true};fs.writeFileSync(path.join(dir,'deployed.json'),JSON.stringify(release,null,2));
 const test=spawnSync(process.execPath,['scripts/test-lab/run.cjs','lp-ai-cro-local'],{cwd:B.root,env:{...process.env,TEST_LAB_PORT:'4406'},encoding:'utf8',windowsHide:true,timeout:600000,maxBuffer:15e6});fs.writeFileSync(path.join(dir,'post-deploy-test.log'),(test.stdout||'')+(test.stderr||''));process.stdout.write(test.stdout||'');
 const id=/Lượt chạy: ([a-f0-9]{12})/.exec(test.stdout||'')?.[1],report=id&&JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-ai-cro-local',id+'.json')));assert(test.status===0&&report?.status==='PASS'&&report?.cleanup==='PASS','Post-deploy verification failed');
 release.testRun=id;release.acceptedAt=new Date().toISOString();fs.writeFileSync(path.join(dir,'deployed.json'),JSON.stringify(release,null,2));console.log('LOCAL8080 ACCEPTED '+candidate.version.buildId);
})().catch(async e=>{console.error(e.message);if(attempted)try{await rollback();console.error('Previous API/web images restored; no database restore');}catch(err){console.error('Rollback requires attention: '+err.message);}process.exitCode=1;});
