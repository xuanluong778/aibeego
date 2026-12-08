const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(path.resolve('.tmp/image-frame-qa/node_modules/playwright'));
const base = process.env.WORK_LAYOUT_BASE || 'http://localhost:8080';
const phase = process.env.WORK_LAYOUT_PHASE || 'live';
const out = path.resolve('docs/reports/my-work-width-links-2026-11-30');
const errors = [], failures = [], requests = [], results = [];
const keys = ['today','upcoming','overdue','inProgress','pendingReview','done','assignedByMe'];
const task = (id,title) => ({id,title,projectId:'qa-layout-project',project:{id:'qa-layout-project',name:'Dự án kiểm tra giao diện'},columnId:'new',columnName:'Cần làm',columnKey:'NEW',priority:'MEDIUM',deadline:'2026-11-30',labels:[],checklist:[],assignees:[],watchers:[],progress:0,sortOrder:0,isArchived:false,createdAt:'2026-11-30T00:00:00Z',updatedAt:'2026-11-30T00:00:00Z'});
const buckets = Object.fromEntries(keys.map(k=>[k,k==='assignedByMe'?Array.from({length:11},(_,i)=>task('qa-layout-'+i,i===10?'Tiêu đề dài để kiểm tra nội dung tự xuống dòng trên màn hình nhỏ':'Công việc đã giao '+(i+1))):k==='upcoming'?[]:[task('qa-'+k,'Công việc kiểm tra '+k)]]));
const install=buckets.assignedByMe[3];install.title='cài phần mềm';delete install.projectId;
const second=buckets.assignedByMe[4];second.title='cài phần mềm';second.projectId='qa-other-project';second.organizationId='qa-layout-org';second.project={id:second.projectId,name:'Dự án khác'};
const allTasks=Object.values(buckets).flat();
const projects=['qa-layout-project','qa-other-project'].map(id=>({id,name:id==='qa-other-project'?'Dự án khác':'Dự án kiểm tra giao diện',isArchived:false,columns:[{id:'new',key:'NEW',name:'Cần làm',sortOrder:0},{id:'done',key:'DONE',name:'Hoàn thành',sortOrder:1}],tasks:allTasks.filter(t=>(t.projectId||t.project.id)===id).map(t=>({...t,projectId:id})),customFieldDefs:[],_count:{tasks:allTasks.length}}));
const data = {today:'2026-11-30',timezone:'Asia/Ho_Chi_Minh',buckets,counts:Object.fromEntries(keys.map(k=>[k,buckets[k].length]))};
(async()=>{
  fs.mkdirSync(out+'/screenshots',{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'});
  let page;
  try {
    page=await browser.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>{if(r.url().includes('/_next/'))failures.push({url:r.url(),error:r.failure()?.errorText});});
    page.on('response',r=>{if(r.url().includes('/_next/')&&r.status()>=400)failures.push({url:r.url(),status:r.status()});});
    await page.addInitScript(()=>localStorage.setItem('ms_access_token',`fixture.${btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600,sub:'qa-layout-user',organizationId:'qa-layout-org'}))}.fixture`));
    // Only API responses are fixtures; all HTML, JS, CSS, routing and rendering
    // are loaded from the actual candidate/live web server. No API/DB writes.
    await page.route('**/api/v1/**',async route=>{
      const req=route.request(),p=new URL(req.url()).pathname.replace('/api/v1','');
      requests.push({method:req.method(),path:p});
      const headers={'access-control-allow-origin':new URL(base).origin,'access-control-allow-credentials':'true','access-control-allow-headers':'*','access-control-allow-methods':'*'};
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      let json=[];
      if(p==='/auth/me')json={id:'qa-layout-user',name:'Kiểm tra giao diện',email:'layout@qa.invalid',role:'OWNER',organizationId:'qa-layout-org',organization:{id:'qa-layout-org',name:'Kiểm tra giao diện',slug:'qa-layout'}};
      else if(p==='/billing/subscription')json={hasPlan:true,isExpired:false,status:'ACTIVE',subscriptionStatus:'ACTIVE',daysRemaining:289};
      else if(p==='/work-management/my-work')json=data;
      else if(p==='/work-management/projects')json=projects;
      else if(p.startsWith('/work-management/projects/'))json=projects.find(x=>x.id===p.split('/').pop())||{};
      else if(/^\/work-management\/tasks\/[^/]+$/.test(p)){const t=allTasks.find(x=>x.id===p.split('/').pop());json=t?{...t,projectId:t.projectId||t.project.id}:{};}
      else if(p==='/hrm/employees')json={items:[],total:0,page:1,totalPages:1};
      else if(p==='/work-management/dashboard')json={summary:{inProgress:1,pendingReview:1,overdue:1,done:1,doneOnTime:1},groups:[]};
      else if(p==='/work-management/calendar')json={items:[],tasks:[]};
      return route.fulfill({json,headers});
    });
    await page.setViewportSize({width:1920,height:1100});
    await page.goto(base+'/work-management/my',{waitUntil:'networkidle'});
    await page.getByRole('heading',{name:'Việc của tôi',exact:true}).waitFor();
    await page.getByText('Công việc đã giao 11',{exact:true}).count();
    for(const [name,width,height,columns] of [['desktop-wide',1920,1100,3],['desktop',1440,1000,3],['tablet',820,1000,2],['mobile',390,844,1]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(150);
      const sections=page.getByRole('region'),rects=await sections.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width};}));
      assert.equal(rects.length,7,'All seven task groups remain');
      assert.equal(rects.filter(r=>Math.abs(r.y-rects[0].y)<2).length,columns);
      const assigned=page.getByRole('region',{name:'Việc tôi giao',exact:true});
      const cards=await assigned.getByRole('listitem').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width};}));
      assert.equal(cards.length,11);
      assert.equal(cards.filter(r=>Math.abs(r.y-cards[0].y)<2).length,columns);
      const stats=await page.locator('div.grid').evaluateAll(nodes=>nodes.filter(n=>n.children.length===7&&!n.querySelector('h3')).map(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length));
      assert.deepEqual(stats,[columns],'Statistics use the requested responsive columns');
      const widths=await page.locator('.work-my-content-grid').evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,parentWidth:n.parentElement.getBoundingClientRect().width,ratio:n.getBoundingClientRect().width/n.parentElement.getBoundingClientRect().width,centerError:Math.abs(n.getBoundingClientRect().left-n.parentElement.getBoundingClientRect().left-(n.parentElement.getBoundingClientRect().width-n.getBoundingClientRect().width)/2)})));
      assert.equal(widths.length,2);
      for(const w of widths){assert.ok(Math.abs(w.ratio-(width>=1024?0.8:1))<0.005,'Desktop grids occupy 80%, mobile/tablet 100%');assert.ok(w.centerError<1,'Grids are centered');}
      assert.equal(await assigned.getByRole('link').count(),11,'Every assigned card is linked');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal page overflow');
      await page.screenshot({path:out+'/screenshots/'+phase+'-'+name+'.png',fullPage:true});
      results.push({name,width,columns,statisticsColumns:columns,taskGroups:7,assignedCards:11,widths,status:'PASS'});
      console.log('PASS '+phase+' '+name+': '+columns+' columns, '+(width>=1024?'80%':'100%')+' width');
    }
    await page.setViewportSize({width:1440,height:1000});
    // Client-side navigation must also resolve the new chunk references.
    await page.getByRole('link',{name:'Tổng quan',exact:true}).last().click();
    await page.waitForURL('**/work-management/dashboard');
    await page.getByRole('link',{name:'Việc của tôi',exact:true}).last().click();
    await page.waitForURL('**/work-management/my');
    await page.getByRole('region',{name:'Việc tôi giao',exact:true}).waitFor();
    await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.getByRole('region').count(),7);
    const deepLinks=[];
    for(const target of [install,second,buckets.overdue[0]]){
      const sourceId=target.id;
      const link=page.locator('a[href*="taskId='+sourceId+'"]').first();
      const href=await link.getAttribute('href'),u=new URL(href,base),pid=target.projectId||target.project.id;
      assert.equal(u.searchParams.get('taskId'),sourceId);
      assert.equal(u.searchParams.get('projectId'),pid);
      if(target.organizationId)assert.equal(u.searchParams.get('workspaceId'),target.organizationId);
      const bounds=await link.boundingBox();
      await link.click({position:{x:bounds.width-6,y:bounds.height-6}});
      await page.waitForURL(url=>url.pathname==='/work-management'&&url.searchParams.get('taskId')===sourceId);
      const dialog=page.getByRole('dialog');await dialog.waitFor();
      await dialog.getByText(target.title,{exact:true}).first().waitFor();
      assert.ok(requests.some(r=>r.path==='/work-management/tasks/'+sourceId),'Correct task details requested');
      await page.screenshot({path:out+'/screenshots/'+phase+'-task-'+sourceId+'.png',fullPage:true});
      deepLinks.push({id:sourceId,title:target.title,projectId:pid,href,status:'PASS'});
      await page.goBack({waitUntil:'networkidle'});
      assert.equal(new URL(page.url()).pathname,'/work-management/my','Browser Back returns to My Work');
      await page.getByRole('region',{name:'Việc tôi giao',exact:true}).waitFor();
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(failures,[]);
    const assets=await page.locator('script[src]').evaluateAll(nodes=>nodes.map(n=>n.src));
    const r={status:'PASS',base,phase,scope:'Actual full web application and assets; API intercepted with synthetic data; no business data changes',results,deepLinks,clientNavigationAndReload:'PASS',pageErrors:errors,assetFailures:failures,assets,requests};
    fs.writeFileSync(out+'/'+phase+'.json',JSON.stringify(r,null,2));
  }catch(e){
    if(page)await page.screenshot({path:out+'/screenshots/'+phase+'-failure.png',fullPage:true}).catch(()=>{});
    fs.writeFileSync(out+'/'+phase+'.json',JSON.stringify({status:'FAIL',error:e.stack,errors,failures,results,requests},null,2));
    throw e;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
