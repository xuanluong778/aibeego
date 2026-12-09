const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.BG_PLAYWRIGHT_MODULE||'playwright');
const {fixture,user}=require('./audit-dark-theme-ui.cjs');
const base=process.env.AUTOPILOT_QA_BASE_URL||'http://localhost:8080';
const stage=process.env.AUTOPILOT_QA_STAGE||'baseline';
const out=path.resolve('tmp/autopilot-tabs-20261208');
const project={id:'qa-autopilot-project',organizationId:user.organizationId,createdById:user.id,name:'Project kiểm thử',status:'DRAFT',productName:'Dịch vụ chăm sóc da',productPrice:'2000000',monthlyBudget:'10000000',customerProfile:'Khách hàng từ 28 đến 40 tuổi',targetArea:'TP Hồ Chí Minh',primaryGoal:'Tăng Lead',inputSnapshot:{projectName:'Project kiểm thử',goals:['tang-lead']},analysisSummary:'Kế hoạch mẫu kiểm tra giao diện.',analysisJson:{summary:'Kế hoạch mẫu kiểm tra giao diện.',score:75,suggestedChannels:['Facebook'],nextBestActions:[],budgetScenarios:[],budgetSplit:[]},drafts:[],mission:null,createdAt:'2026-12-08T00:00:00.000Z',updatedAt:'2026-12-08T00:00:00.000Z'};
async function run(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,channel:process.env.BG_BROWSER_CHANNEL||'msedge'});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});const page=await context.newPage();const errors=[],css=[];
 const token='qa.'+Buffer.from(JSON.stringify({sub:user.id,organizationId:user.organizationId,exp:Math.floor(Date.now()/1000)+36000})).toString('base64url')+'.qa';
 await context.addInitScript(token=>{localStorage.setItem('ms_access_token',token);localStorage.setItem('aibeego.sidebar.collapsed:theme-qa-user','1')},token);
 page.on('pageerror',error=>errors.push(error.message));page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('.css'))css.push(req.url())});
 await page.route('**/api/v1/**',async route=>{
  const p=new URL(route.request().url()).pathname;
  if(!p.includes('/marketing-autopilot/'))return fixture(route);
  let data={};
  if(p.endsWith('/status'))data={enabled:true,organizationId:user.organizationId,liveActionsEnabled:false,facebookSafetyMode:'DRAFT_ONLY'};
  else if(p.endsWith('/form-options'))data={products:[],segments:[],provinces:['TP Hồ Chí Minh'],defaultProvince:null,organizationName:'Ai Bee Go',goals:[{id:'tang-lead',label:'Tăng Lead'}],budgetPresets:[{id:'10m',label:'10 triệu',amount:10000000}]};
  else if(p.endsWith('/context'))data={snapshot:null,fromCache:true,snapshotId:null};
  else if(p.endsWith('/filter-options'))data={products:['Dịch vụ chăm sóc da'],statuses:['DRAFT'],goals:['Tăng Lead'],budgetMin:0,budgetMax:10000000};
  else if(p.endsWith('/projects'))data={items:[project],total:1,page:1,pageSize:20,totalPages:1};
  else if(p.endsWith('/projects/'+project.id))data=project;
  else if(p.endsWith('/content-ideas'))data={items:[],ideas:[]};
  await route.fulfill({json:data});
 });
 await page.route('**/socket.io/**',route=>route.abort());
 await page.goto(base+'/marketing-autopilot',{waitUntil:'domcontentloaded'});
 await page.getByRole('tab',{name:'Tạo project Autopilot',exact:true}).waitFor();
 await page.locator('#projectName').fill('Giữ nguyên nội dung đang nhập');
 const read=()=>page.evaluate(()=>{
  const title=[...document.querySelectorAll('main h1')].find(el=>el.textContent.includes('Marketing Autopilot'));
  const tabs=document.querySelector('main [role=tablist]'),font=el=>{const s=getComputedStyle(el);return {fontSize:s.fontSize,lineHeight:s.lineHeight,fontFamily:s.fontFamily,fontWeight:s.fontWeight}},rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
  return {html:font(document.documentElement),body:font(document.body),title:{...font(title),...rect(title)},tabs:{...rect(tabs),buttons:[...tabs.querySelectorAll('[role=tab]')].map(el=>({...font(el),text:el.textContent}))},width:innerWidth,scrollWidth:document.documentElement.scrollWidth};
 });
 const samples=[];
 for(const tab of ['create','analysis','history','create','history','analysis','create']){
  const name={create:'Tạo project Autopilot',analysis:'Kết quả phân tích',history:'Lịch sử project'}[tab];
  await page.getByRole('tab',{name,exact:true}).click();
  await page.waitForFunction(tab=>new URLSearchParams(location.search).get('tab')===tab||tab==='create'&&!location.search,tab);
  await page.getByRole('tab',{name,exact:true}).evaluate(el=>el.getAttribute('data-state'));
  await page.waitForLoadState('networkidle',{timeout:5000}).catch(()=>{});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  samples.push({tab,...await read()});
  await page.screenshot({path:path.join(out,stage+'-'+tab+'.png'),fullPage:true});
  if(tab==='create')assert.equal(await page.locator('#projectName').inputValue(),'Giữ nguyên nội dung đang nhập');
 }
 fs.writeFileSync(path.join(out,stage+'-metrics.json'),JSON.stringify({samples,errors,css},null,2));
 if(stage!=='baseline'){
  const first=samples[0];
  for(const item of samples){
   assert.deepEqual(item.html,first.html,'Root typography stays unchanged');assert.deepEqual(item.body,first.body,'Body typography stays unchanged');
   assert.deepEqual(item.title,first.title,'Title typography and geometry stay unchanged in '+item.tab);
   assert.deepEqual(item.tabs,first.tabs,'Tab bar typography and geometry stay unchanged in '+item.tab);
  }
  for(const width of [390,320]){
   await page.setViewportSize({width,height:900});let mobileFirst=null;
   for(const tab of ['analysis','history','create']){
    await page.getByRole('tab',{name:{analysis:'Kết quả phân tích',history:'Lịch sử project',create:'Tạo project Autopilot'}[tab],exact:true}).click();
    await page.waitForLoadState('networkidle',{timeout:3000}).catch(()=>{});await page.evaluate(()=>window.scrollTo(0,0));
    const metric=await read();assert(metric.scrollWidth<=width+1,'No page overflow');
    if(!mobileFirst)mobileFirst=metric;
    assert.deepEqual(metric.title,mobileFirst.title,'Mobile title stays stable at '+width);
    assert.deepEqual(metric.tabs,mobileFirst.tabs,'Mobile tab bar stays stable at '+width);
   }
   await page.screenshot({path:path.join(out,stage+'-mobile-'+width+'.png'),fullPage:true});
  }
  await page.setViewportSize({width:1440,height:1000});
  for(const tab of ['analysis','history']){
   await page.goto(base+'/marketing-autopilot?tab='+tab,{waitUntil:'domcontentloaded'});
   await page.getByRole('tab',{name:tab==='analysis'?'Kết quả phân tích':'Lịch sử project',exact:true}).waitFor();
   await page.waitForLoadState('networkidle',{timeout:5000}).catch(()=>{});
   const metric=await read();assert.deepEqual(metric.title,first.title,'Direct navigation title stays stable');assert.deepEqual(metric.tabs,first.tabs,'Direct navigation tab bar stays stable');
  }
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({stage,samples:samples.map(s=>({tab:s.tab,titleSize:s.title.fontSize,titleY:s.title.y,tabsY:s.tabs.y,tabsHeight:s.tabs.height,htmlSize:s.html.fontSize})),errors,css}));await browser.close();
}
run().catch(error=>{console.error(error);process.exit(1)});
