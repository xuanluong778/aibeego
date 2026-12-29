const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const{spawnSync}=require('node:child_process');
const{context,emit}=require('./events.cjs');
const root=path.resolve(__dirname,'../..'),id=process.argv[2];
assert.match(id||'',/^[a-f0-9]{12}$/);
const out=path.join(root,'tmp/test-lab',id),manifest=path.join(out,'spa-home-baseline.json');fs.mkdirSync(out,{recursive:true});
const fragment='C:/Users/xuan Luong/.codex/visualizations/2026/12/19/01a28db1-7411-7310-913d-b232f89fd13e/aibeego-spa-home.html';
const render='C:/Users/xuan Luong/.codex/plugins/cache/openai-curated-remote/visualize/1.1.1/skills/visualize/scripts/render.py';
const preview=path.join(out,'spa-home-preview.html');
const protectedFiles=['apps/web/src/app/page.tsx','apps/web/src/config/navigation.ts','apps/web/src/components/home/home.module.css','apps/web/src/components/landing-pages/landing-page-builder.tsx'];
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const sourceBaseline=()=>Object.fromEntries(protectedFiles.map(file=>[file,hash(path.join(root,file))]));
const pw=require(path.join(root,'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'));
const chrome=path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium-1217/chrome-win64/chrome.exe');
let server,browser,port,before,origin,failed=false;const contexts=new Set(),errors=[],mutations=[],blocked=[];
async function step(title,input,expected,read){let actual;try{actual=await read();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'});}catch(e){emit({type:'assertion',title,input,expected,actual:actual??{error:e.message},status:'FAILED'});throw e;}}
async function make(viewport={width:1056,height:920}){
 const c=await browser.newContext({viewport,colorScheme:'light',locale:'vi-VN'});contexts.add(c);
 await c.route('**/*',route=>{const req=route.request(),u=new URL(req.url());if(req.method()!=='GET')mutations.push({method:req.method(),origin:u.origin,path:u.pathname});const runtimeAsset=u.hostname==='unpkg.com'&&['/lucide@1.17.0/dist/umd/lucide.js','/@floating-ui/core@1.7.3/dist/floating-ui.core.umd.min.js','/@floating-ui/dom@1.7.4/dist/floating-ui.dom.umd.min.js'].includes(u.pathname);if(u.origin===origin||((['fonts.googleapis.com','fonts.gstatic.com'].includes(u.hostname)||runtimeAsset)&&req.method()==='GET'))return route.continue();blocked.push({method:req.method(),origin:u.origin,path:u.pathname});return route.abort();});
 const page=await c.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(origin,{waitUntil:'domcontentloaded'});const frame=page.frameLocator('iframe');await frame.locator('#aibeego-spa-home-v1').waitFor();await page.waitForTimeout(350);return{c,page,frame};
}
async function run(caseId,title,input,fn){let error;await context.run(caseId,async()=>{emit({type:'case-start',id:caseId,title,input,layer:'Standalone proposed UI in real Chromium; no production/API integration'});try{await fn();}catch(e){error=e;}finally{const failures=[];for(const c of [...contexts]){try{await c.close();contexts.delete(c);}catch(e){failures.push(e.message);}}emit({type:'teardown-case',status:failures.length?'FAILED':'PASS',expected:{contexts:0,errors:[]},actual:{contexts:contexts.size,errors:failures}});if(failures.length)error||=Error(failures.join(';'));}emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.message});});if(error)throw error;}
async function portClosed(n){return new Promise(resolve=>{const socket=net.connect({host:'127.0.0.1',port:n});socket.once('error',()=>resolve(true));socket.once('connect',()=>{socket.destroy();resolve(false);});});}
(async()=>{
 try{
  if(process.argv.includes('--cleanup-only'))throw Error('No detached resources are created by this worker; inspect original process and baseline before recovery.');
  before=sourceBaseline();fs.writeFileSync(manifest,JSON.stringify({before,fragment,fragmentHash:hash(fragment),startedAt:new Date().toISOString()},null,2));
  const text=fs.readFileSync(fragment,'utf8');assert(Buffer.byteLength(text)<1000000);assert(!/<!doctype|<html[\s>]|<body[\s>]/i.test(text));assert(!text.includes('__AIBEEGO_LOGO__'));
  for(const match of text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(match[1]);
  const built=spawnSync('python',[render,fragment,preview,'--title','AiBeeGo Spa — bản mẫu tương tác'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000,env:{...process.env,PYTHONIOENCODING:'utf-8'}});assert.equal(built.status,0,built.stderr||built.stdout);
  server=http.createServer((req,res)=>{if(req.method!=='GET'){res.writeHead(405);return res.end();}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(preview));});await new Promise(r=>server.listen(0,'127.0.0.1',r));port=server.address().port;origin='http://127.0.0.1:'+port;
  browser=await pw.chromium.launch({executablePath:chrome,headless:true});emit({type:'setup',status:'PASS',input:{fragment,fragmentHash:hash(fragment),browser:await browser.version(),origin},expected:{applicationEdits:0,websiteDBWrites:0},actual:{applicationEdits:0,websiteDBWrites:0}});
  await run('SPA-HOME-01','Home, journey tabs, section links and FAQ respond',{journeys:['capture','booking','return'],navigation:'plans'},async()=>{
   const{page,frame}=await make();await step('Hero and real brand asset render',{}, {heading:true,logo:true},async()=>({heading:await frame.getByRole('heading',{name:/Khách mới đến/}).isVisible(),logo:await frame.locator('.ab-brand img').evaluate(n=>n.complete&&n.naturalWidth>0)}));
   for(const [journey,label]of [['booking','Chờ xác nhận'],['return','Chăm sóc lại'],['capture','Cần tư vấn']]){await frame.locator('#ab-home [data-journey="'+journey+'"]').click();await step('Hero selection updates the actual preview',{journey},label,()=>frame.locator('#ab-mini-status').innerText());}
   await frame.locator('.ab-nav [data-jump="ab-plans"]').click();await page.waitForTimeout(700);await step('Plans navigation scrolls its heading into the visible browser area',{},true,async()=>{const box=await frame.locator('#ab-plans-title').boundingBox();return box.y>=0&&box.y<page.viewportSize().height&&box.y+box.height>0;});
   await frame.locator('#ab-faq summary').first().click();await step('FAQ opens its answer',{},true,()=>frame.locator('#ab-faq details').first().evaluate(n=>n.open));
   await frame.locator('.ab-brand').click();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(out,'spa-home-desktop.png')});
  });
  await run('SPA-HOME-02','Demo actions make real local state changes and cannot confirm without checking the slot',{capture:'claim',booking:'explicit availability check',return:'preview only'},async()=>{
   const{frame}=await make();await frame.locator('.ab-header-cta').click();await step('Primary CTA opens the working demo view',{},true,()=>frame.locator('#ab-demo').isVisible());
   await frame.locator('#ab-demo-action').click();await step('Claim updates status and prevents duplicate claim',{}, {status:'Bạn đang phụ trách khách mẫu',disabled:true},async()=>({status:await frame.locator('#ab-demo-state').innerText(),disabled:await frame.locator('#ab-demo-action').isDisabled()}));
   await frame.locator('#ab-demo [data-journey="booking"]').click();await step('Unverified requested slot is not called confirmed',{}, {status:'Yêu cầu hẹn · chờ Spa xác nhận',disabled:true},async()=>({status:await frame.locator('#ab-demo-state').innerText(),disabled:await frame.locator('#ab-demo-action').isDisabled()}));
   await frame.locator('#ab-slot-check').check();await frame.locator('#ab-demo-action').click();await step('Checked sample slot is marked as sample confirmation',{},'Lịch mẫu đã được xác nhận',()=>frame.locator('#ab-demo-state').innerText());
   await frame.locator('#ab-demo [data-journey="return"]').click();await frame.locator('#ab-demo-action').click();await step('Care message is previewed and clearly not sent',{}, {visible:true,label:'Tin nhắn mẫu · chưa gửi',networkMutations:0},async()=>({visible:await frame.locator('#ab-message-preview').isVisible(),label:await frame.locator('#ab-message-preview strong').innerText(),networkMutations:mutations.length}));
  });
  await run('SPA-HOME-03','Plan selection, validation and sample confirmation preserve privacy',{plans:['Spa Khởi động','Spa Tăng trưởng'],spa:'Spa minh họa QA',phone:'0900000000'},async()=>{
   const{frame}=await make();for(const plan of ['Spa Khởi động','Spa Tăng trưởng']){await frame.locator('#ab-plans [data-plan="'+plan+'"]').click();await step('Clicked plan is selected in the form',{plan},plan,()=>frame.locator('#ab-plan-choice').inputValue());await frame.locator('#ab-consult [data-view="home"]').click();}
   await frame.locator('#ab-home [data-plan="Tư vấn giải pháp"]').first().click();await frame.locator('#ab-consult-form button[type="submit"]').click();await step('Empty submission displays both field errors and stays in form',{}, {spaError:true,phoneError:true,confirm:false},async()=>({spaError:await frame.locator('#ab-spa-error').isVisible(),phoneError:await frame.locator('#ab-phone-error').isVisible(),confirm:await frame.locator('#ab-confirm').isVisible()}));
   await frame.locator('#ab-spa-name').fill('Spa minh họa QA');await frame.locator('#ab-phone').fill('12');await frame.locator('#ab-consult-form button[type="submit"]').click();await step('Invalid phone stays rejected',{},true,()=>frame.locator('#ab-phone-error').isVisible());
   await frame.locator('#ab-phone').fill('0900000000');await frame.locator('#ab-phone').press('Enter');await step('Valid sample supports keyboard confirmation and clears contact fields',{}, {confirm:true,spa:'Spa minh họa QA',phone:'',networkMutations:0,contactInState:false},async()=>({confirm:await frame.locator('#ab-confirm').isVisible(),spa:await frame.locator('#ab-confirm-spa').innerText(),phone:await frame.locator('#ab-phone').inputValue(),networkMutations:mutations.length,contactInState:await frame.locator('#aibeego-spa-home-v1').evaluate(()=>{const s=JSON.stringify(window.openai?.widgetState||{});return s.includes('0900000000')||s.includes('Spa minh họa QA');})}));
  });
  await run('SPA-HOME-04','Responsive layout, mobile menu and light/dark presentation',{effectiveWidths:[320,390,768,1024],themes:['light','dark'],views:['home','demo','consult']},async()=>{
   const{page,frame}=await make(),themes=[];
   for(const theme of ['light','dark']){await page.emulateMedia({colorScheme:theme});for(const width of [320,390,768,1024]){await page.setViewportSize({width:width+32,height:920});await page.waitForTimeout(90);
    for(const view of ['home','demo','consult']){
     if(view==='home')await frame.locator('.ab-brand').click();else if(view==='demo')await frame.locator('#ab-home [data-view="demo"]').first().click();else await frame.locator('#ab-demo [data-plan]').click();
     if(theme==='light'&&width===320&&view==='home'){emit({type:'observation',title:'Small-screen overflow diagnosis',actual:await frame.locator('#aibeego-spa-home-v1').evaluate(root=>({doc:[document.documentElement.clientWidth,document.documentElement.scrollWidth],root:[root.clientWidth,root.scrollWidth],nodes:[...root.querySelectorAll('*')].filter(n=>n.clientWidth>0&&n.scrollWidth>n.clientWidth+2).map(n=>({tag:n.tagName,cls:n.className.baseVal||n.className,width:n.clientWidth,scroll:n.scrollWidth,text:n.textContent.trim().slice(0,70)})).slice(0,12)}))});await page.screenshot({path:path.join(out,'spa-home-320-diagnosis.png')});}
     await step('No horizontal overflow or clipped main controls',{theme,width,view},{width,overflow:false,clipped:[]},()=>frame.locator('#aibeego-spa-home-v1').evaluate(root=>{const rr=root.getBoundingClientRect();const bad=[...root.querySelectorAll('button,input,select')].filter(n=>n.getClientRects().length).filter(n=>{const r=n.getBoundingClientRect();return r.width>0&&(r.left<rr.left-1||r.right>rr.right+1);}).map(n=>n.getAttribute('aria-label')||n.textContent.trim().slice(0,45));return {width:Math.round(window.innerWidth),overflow:document.documentElement.scrollWidth>window.innerWidth+1||root.scrollWidth>root.clientWidth+1,clipped:bad};}));
    }
    await frame.locator('.ab-brand').click();if(width===320){await frame.locator('#ab-menu-toggle').click();await step('Mobile menu opens', {theme},true,()=>frame.locator('#ab-mobile-nav').isVisible());await frame.locator('#ab-mobile-nav [data-jump="ab-plans"]').click();await step('Mobile navigation closes after selection',{theme},false,()=>frame.locator('#ab-mobile-nav').isVisible());}
    if(theme==='light'&&width===390){await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(out,'spa-home-mobile.png')});}
   }themes.push(await frame.locator('#aibeego-spa-home-v1').evaluate(n=>({background:getComputedStyle(n).backgroundColor,ink:getComputedStyle(n).color})));if(theme==='dark'){await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(out,'spa-home-dark.png')});}}
   await step('Appearance follows the light/dark preference',{}, {backgroundChanges:true,inkChanges:true},()=>({backgroundChanges:themes[0].background!==themes[1].background,inkChanges:themes[0].ink!==themes[1].ink}));
   await step('No JavaScript errors or unintended network actions',{}, {errors:[],mutations:[],blocked:[]},()=>({errors,mutations,blocked}));
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack||e.message});}
 finally{
  const problems=[];for(const c of [...contexts])try{await c.close();contexts.delete(c);}catch(e){problems.push(e.message);}
  try{await browser?.close();}catch(e){problems.push(e.message);}try{if(server?.listening)await new Promise((r,j)=>server.close(e=>e?j(e):r()));}catch(e){problems.push(e.message);}
  let unchanged=false;try{unchanged=JSON.stringify(sourceBaseline())===JSON.stringify(before);}catch(e){problems.push(e.message);}
  const actual={contexts:contexts.size,browserClosed:!browser||!browser.isConnected(),serverClosed:!server?.listening,portClosed:port?await portClosed(port):true,protectedSourceUnchanged:unchanged,networkMutations:mutations.length,errors:problems};
  const expected={contexts:0,browserClosed:true,serverClosed:true,portClosed:true,protectedSourceUnchanged:true,networkMutations:0,errors:[]};const clean=JSON.stringify(actual)===JSON.stringify(expected);emit({type:'cleanup',status:clean?'PASS':'FAILED',expected,actual});process.exitCode=failed||!clean?1:0;
 }
})();
