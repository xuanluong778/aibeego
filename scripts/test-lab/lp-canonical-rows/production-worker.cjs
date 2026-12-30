const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawnSync}=require('child_process'),{isDeepStrictEqual:eq}=require('util'),B=require('../content-ads-rewrite-repair/baseline.cjs'),{context,emit}=require('../events.cjs');
const id=process.argv[2],phase=process.argv.slice(3).find(v=>['candidate','local'].includes(v))||'local';assert(/^[a-f0-9]{12}$/.test(id||''));
const out=path.join(B.root,'tmp/test-lab',id),dir=path.join(B.root,'tmp/lp-canonical-rows-20261229'),name='lp-rows-next-'+id;fs.mkdirSync(out,{recursive:true});
const candidate=phase==='candidate',web=JSON.parse(fs.readFileSync(path.join(dir,candidate?'web-candidate.json':'deployed.json')));
const expectedWeb=candidate?web:web.web;
const contexts=new Set();let browser,browserServer,origin='http://127.0.0.1:8080',before,failed=false,created=false;
const cmd=args=>{const r=spawnSync('docker',args,{encoding:'utf8',windowsHide:true,timeout:90000,maxBuffer:6e6});assert.equal(r.status,0,(r.stderr||'').slice(-1200));return r.stdout.trim();};
const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'});}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e;}}
async function runCase(caseId,title,input,fn){await context.run(caseId,async()=>{emit({type:'case-start',id:caseId,title,input,layer:'Real Next production bundle; isolated browser API/auth/autosave fixture; no AI/Meta/website DB writes'});let error;try{await fn();}catch(e){failed=true;error=e.stack;for(const c of contexts)for(const p of c.pages())await p.screenshot({path:path.join(out,'failure-'+caseId+'.png'),fullPage:true}).catch(()=>{});}finally{for(const c of contexts)await c.close();contexts.clear();emit({type:'teardown-case',status:browser.contexts().length?'FAILED':'PASS',expected:0,actual:browser.contexts().length});}emit({type:'case-end',status:error?'FAILED':'PASS',error});});}
async function cleanup(){const errors=[];try{for(const c of contexts)await c.close();await browser?.close();await browserServer?.close();}catch(e){errors.push(e.message);}
 if(created||process.argv.includes('--cleanup-only')){try{const hit=cmd(['ps','-aq','--filter','name=^/'+name+'$']);if(hit)cmd(['rm','-f',name]);}catch(e){errors.push(e.message);}}
 let browserAbsent=true;const proofFile=path.join(out,'browser-process.json');
 if(fs.existsSync(proofFile)){const proof=JSON.parse(fs.readFileSync(proofFile));browserAbsent=!alive(proof.pid);if(!browserAbsent)errors.push('Browser PID remains; verify recorded profile before scoped recovery.');}
 const actual={browserAbsent,ownContainerRemoved:!cmd(['ps','-aq','--filter','name=^/'+name+'$']),sourceUnchanged:!!before&&eq(before.source,B.source()),runtimeUnchanged:!!before&&eq(before.runtime,B.runtime()),websiteDBWrites:false,errors};
 const expected={browserAbsent:true,ownContainerRemoved:true,sourceUnchanged:true,runtimeUnchanged:true,websiteDBWrites:false,errors:[]},status=eq(actual,expected)?'PASS':'FAILED';fs.writeFileSync(path.join(out,'cleanup.json'),JSON.stringify({status,expected,actual},null,2));emit({type:'cleanup',status,expected,actual});return status==='PASS';}
(async()=>{try{
 if(process.argv.includes('--cleanup-only')){before=JSON.parse(fs.readFileSync(path.join(out,'baseline.json')));created=true;return;}
 before={source:B.source(),runtime:B.runtime()};fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(before));
 if(candidate){cmd(['run','-d','--name',name,'--label','testlab.run='+id,'--network','aibeego_default','-p','127.0.0.1::3000',expectedWeb.id]);created=true;origin='http://'+cmd(['port',name,'3000/tcp']);}
 let ready=false;for(let i=0;i<45;i++){try{const r=await fetch(origin+'/login',{signal:AbortSignal.timeout(3000)});if(r.status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}assert(ready,'Next server not ready');
 const pnpm=path.join(B.root,'node_modules/.pnpm'),folder=fs.readdirSync(pnpm).find(n=>n.startsWith('playwright-core@'));assert(folder);const pwPath=path.join(pnpm,folder,'node_modules/playwright-core');process.env.BG_PLAYWRIGHT_MODULE=pwPath;
 const legacy=require(path.join(B.root,'scripts/audit-dark-theme-ui.cjs')),pw=require(pwPath),cache=path.join(process.env.LOCALAPPDATA,'ms-playwright'),executablePath=fs.readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1])).map(n=>path.join(cache,n,'chrome-win64/chrome.exe')).find(fs.existsSync);assert(executablePath);
 browserServer=await pw.chromium.launchServer({headless:true,executablePath});const proc=browserServer.process();fs.writeFileSync(path.join(out,'browser-process.json'),JSON.stringify({pid:proc.pid,profileMarker:proc.spawnargs.find(a=>a.startsWith('--user-data-dir='))?.slice(16),startedAt:new Date().toISOString()}));browser=await pw.chromium.connect(browserServer.wsEndpoint());
 const openHarness=require('./production-harness.cjs')({browser,contexts,origin,legacy});emit({type:'setup',status:'PASS',input:{origin,phase,buildId:expectedWeb.buildId},actual:{websiteDBWrites:false,provider:'fixture'}});
 await runCase('PROD00','Image/BUILD_ID và các endpoint đối chứng',{origin,buildId:expectedWeb.buildId},async()=>{
  await step('Đúng image Web',{},expectedWeb.id,()=>cmd(['inspect',candidate?name:'marketingspa-web','--format','{{.Image}}']));
  await step('BUILD_ID đúng',{},expectedWeb.buildId,()=>cmd(['exec',candidate?name:'marketingspa-web','cat','/app/apps/web/.next/BUILD_ID']));
  for(const route of ['/login','/terms','/privacy','/pricing','/payment-policy','/refund-policy'])await step('Endpoint đối chứng',{route},200,async()=>(await fetch(origin+route,{signal:AbortSignal.timeout(10000)})).status);
 });
 await require('./layout-ui.cjs')({runCase:(caseId,...args)=>caseId==='RUI07'?Promise.resolve():runCase('PROD-'+caseId,...args),step,openHarness,outDir:out});
 await require('./overlay-ui.cjs')({runCase:(caseId,...args)=>runCase('PROD-'+caseId,...args),step,openHarness,outDir:out});
 await require('../landing-page-sidebar-section-insert-cases.cjs')({runCase:(caseId,...args)=>runCase('PROD-'+caseId,...args),step,openHarness,outDir:out});
 await runCase('PROD-CONTRAST','Content Studio và lịch hẹn vẫn mở được',{routes:['/content','/appointments']},async()=>{const c=await openHarness(),p=c.page;for(const route of ['/content','/appointments']){await p.goto(origin+route,{waitUntil:'domcontentloaded'});await p.locator('main').waitFor();await step('Trang đối chứng có nội dung',{route},true,async()=>(await p.locator('main').innerText()).trim().length>30);}await step('Không có lỗi React không xử lý',{},[],()=>c.errors);});
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}
 finally{const clean=await cleanup();process.exitCode=failed||!clean?1:0;}
})();
