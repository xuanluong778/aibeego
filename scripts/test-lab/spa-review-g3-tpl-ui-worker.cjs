const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),B=require('./spa-review-g0/baseline.cjs'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false,requests=[],unhandled=[];
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

const ORG_A='11111111-1111-4111-8111-11111111111a';
function mkJwt(sub,orgId){
 const p=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub,organizationId:orgId,exp:Math.floor(Date.now()/1000)+900})).toString('base64url')];
 return p.join('.')+'.'+crypto.createHmac('sha256','g3-tpl-ui-fixture-key').update(p.join('.')).digest('base64url');
}

(async()=>{
 try{
  const reportDir=path.join(B.root,'tmp/test-lab-spa-review-g0');
  const reports=fs.readdirSync(reportDir).filter(f=>/^[a-f0-9]{12}\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(path.join(reportDir,f))));
  const apiRun=reports.filter(r=>r.suite==='spa-review-g3-tpl-api'&&r.status==='PASS'&&r.cleanup==='PASS').sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt))[0];
  assert(apiRun,'spa-review-g3-tpl-api PASS + cleanup PASS is required before G3 TPL UI');
  const tplSnap=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab',apiRun.id,'g3-tpl-definitions.json')));
  const allTemplates=[...tplSnap.spa,tplSnap.other];

  const userA={id:'user-spa-a',organizationId:ORG_A,role:'OWNER',name:'An Nhiên Spa QA',email:'owner-a@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage'],organization:{id:ORG_A,name:'An Nhiên Spa QA'}};
  const jwtA=mkJwt(userA.id,ORG_A);
  const state={listMode:'ok',detailDelaySlug:null,detailDelayMs:0,created:[],aiCalls:0,creditCalls:0,leadWrites:0,appointmentWrites:0,providerWrites:0};

  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   const query=r.query instanceof URLSearchParams?r.query:new URLSearchParams();
   requests.push({method:r.method,path:rawPath,query:Object.fromEntries(query.entries())});

   if(rawPath==='/auth/me')return{body:userA};
   if(rawPath==='/billing/subscription')return{body:{hasPlan:true,isExpired:false,subscriptionStatus:'ACTIVE',planCode:'QA_G3',currentPeriodEnd:'2030-01-01T00:00:00Z',plan:{code:'QA_G3',name:'QA Active',durationMonths:1}}};
   if(rawPath==='/billing/entitlements')return{body:{tier:'PRO',features:['content','auto_post','automation','chatbot','crm'],limits:null,monthlyCredits:1000,legacy:true,scheduled:[]}};
   if(rawPath==='/credits/balance')return{body:{balance:1000,available:1000}};
   if(/credit/i.test(rawPath)&&r.method!=='GET'){state.creditCalls++;}
   if(rawPath==='/work-workspaces/inbox')return{body:{unreadCount:0,items:[],invitations:[],nextCursor:null}};
   if(rawPath==='/chatbot-cskh/inbox/unread-summary')return{body:{unreadCount:0,unreadConversationCount:0,items:[]}};
   if(rawPath==='/assistant/sessions')return{body:[]};

   if(rawPath==='/landing-pages/spa-experience')return{body:{organizationId:ORG_A,spaExperienceEnabled:true,defaultCreateMode:'template',defaultTemplateCategory:'spa',scope:'landing-pages'}};
   if(rawPath==='/landing-pages/business-profile')return{body:{organizationId:ORG_A,isEmpty:true}};
   if(rawPath==='/landing-pages/ai-generate'){state.aiCalls++;return{status:500,body:{message:'AI should not auto-run'}};}
   if(rawPath.includes('/lead')||rawPath.includes('/appointments')){if(rawPath.includes('/lead'))state.leadWrites++;else state.appointmentWrites++;return{status:500,body:{message:'Preview must not write leads/appointments'}};}
   if(rawPath==='/landing-pages/templates'){
    if(state.listMode==='error500')return{status:500,body:{message:'Lỗi tải thư viện mẫu QA'}};
    if(state.listMode==='emptySpa'){
     const cat=query.get('category')||'';
     const filtered=cat==='spa'?[]:[tplSnap.other];
     return{body:{items:filtered.map(({definition,...m})=>m),total:filtered.length}};
    }
    const cat=query.get('category')||'';
    const q=(query.get('q')||'').trim().toLowerCase();
    const list=allTemplates.filter(t=>(!cat||t.category===cat)&&(!q||`${t.name} ${t.slug} ${t.description} ${t.category}`.toLowerCase().includes(q)));
    return{body:{items:list.map(({definition,...m})=>m),total:list.length}};
   }
   if(rawPath.startsWith('/landing-pages/templates/')){
    const slug=decodeURIComponent(rawPath.split('/').at(-1));
    if(state.detailDelaySlug===slug&&state.detailDelayMs>0)await new Promise(res=>setTimeout(res,state.detailDelayMs));
    const found=allTemplates.find(t=>t.slug===slug)||allTemplates[0];
    return{body:{...found}};
   }
   if(rawPath==='/landing-pages'&&r.method==='POST'){
    const created={id:'lp-g3-'+crypto.randomBytes(3).toString('hex'),name:r.body?.name,templateSlug:r.body?.templateSlug,status:'DRAFT',publishedSpec:null};
    state.created.push(created);
    return{status:201,body:created};
   }
   unhandled.push({method:r.method,path:rawPath});
   return{status:501,body:{message:'Unmapped G3 TPL UI fixture '+rawPath}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g2-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  async function openPage(){
   const t=await harness.open({viewport:{width:1440,height:960},locale:'vi-VN'});
   await t.ctx.addInitScript(({token})=>{localStorage.setItem('ms_access_token',token);localStorage.setItem('maz.uiLocale','vi')},{token:jwtA});
   t.page.setDefaultTimeout(15000);
   return t;
  }

  await context.run('SP1-TPL01-UI',async()=>{
   emit({type:'case-start',id:'SP1-TPL01-UI',title:'Hai entry mặc định ưu tiên 3 mẫu Spa, 0 AI/credit call trước xác nhận',input:{org:ORG_A,apiRun:apiRun.id},layer:'Actual TemplatesPage & CreatePage TSX in Chromium + real catalog definitions from PG16'});
   let error;const{ctx,page,jsErrors}=await openPage();
   try{
    await page.goto(harness.origin+'/landing-pages/templates');
    await page.locator('[data-lp-template-card="spa-wellness-booking-first"]').waitFor();
    const visibleSlugs=await page.locator('[data-lp-template-card]').evaluateAll(els=>els.map(e=>e.getAttribute('data-lp-template-card')));
    await page.goto(harness.origin+'/landing-pages/create');
    await page.locator('[data-lp-template-picker]').waitFor();
    await step('Templates mở nhóm Spa (3 mẫu flagship); Create mặc định Template Spa, 0 AI/credit/page',{entries:['/landing-pages/templates','/landing-pages/create']},{spaCards:3,top3Match:true,pickerDefaultSpa:true,aiCalls:0,creditCalls:0,pagesCreated:0,jsErrors:[]},async()=>({
     spaCards:visibleSlugs.length,
     top3Match:JSON.stringify(visibleSlugs)===JSON.stringify(['spa-wellness-booking-first','spa-wellness-offer-conversion','spa-wellness-local-business']),
     pickerDefaultSpa:(await page.locator('[data-lp-template-picker]').count())===1,
     aiCalls:state.aiCalls,
     creditCalls:state.creditCalls,
     pagesCreated:state.created.length,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'tpl01-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-TPL02',async()=>{
   emit({type:'case-start',id:'SP1-TPL02',title:'Giữ lựa chọn chủ động và Tất cả mẫu (T-OTHER)',input:{otherSlug:tplSnap.other.slug},layer:'Actual TemplatesPage & CreatePage TSX in Chromium'});
   let error;const{ctx,page,jsErrors}=await openPage();
   try{
    await page.goto(harness.origin+'/landing-pages/templates');
    await page.locator('[data-lp-template-card="spa-wellness-booking-first"]').waitFor();
    await page.getByRole('button',{name:'Tất cả',exact:true}).click();
    await page.locator(`[data-lp-template-card="${tplSnap.other.slug}"]`).waitFor();
    const otherVisibleBeforeNav=await page.locator(`[data-lp-template-card="${tplSnap.other.slug}"]`).isVisible();

    await page.goto(harness.origin+'/landing-pages/create');
    await page.locator('[data-lp-template-picker]').waitFor();
    await page.getByRole('button',{name:/Tạo nhanh bằng AI/}).click();
    await page.getByRole('heading',{name:'Tạo Landing Page bằng AI'}).waitFor();
    await page.waitForTimeout(250);
    await step('T-OTHER hiển thị ở Tất cả mẫu giữ category gốc; chọn AI trên Create không bị Spa ghi đè',{otherSlug:tplSnap.other.slug},{otherVisible:true,otherCategoryUnchanged:tplSnap.other.category,createStaysAi:true,aiAutoCalls:0,jsErrors:[]},async()=>({
     otherVisible:otherVisibleBeforeNav,
     otherCategoryUnchanged:tplSnap.other.category,
     createStaysAi:await page.getByRole('heading',{name:'Tạo Landing Page bằng AI'}).isVisible(),
     aiAutoCalls:state.aiCalls,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'tpl02-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-TPL04',async()=>{
   emit({type:'case-start',id:'SP1-TPL04',title:'Lỗi 500 + Retry, empty state Spa, và Preview race (delay 2s -> T-B -> đóng)',input:{delaySlug:tplSnap.spa[0].slug,fastSlug:tplSnap.spa[1].slug},layer:'Actual TemplatesPage TSX in Chromium'});
   let error;const{ctx,page,jsErrors}=await openPage();
   try{
    state.listMode='error500';
    await page.goto(harness.origin+'/landing-pages/templates');
    await page.locator('[data-lp-template-load-error]').waitFor();
    const errCardCount=await page.locator('[data-lp-template-card]').count();
    state.listMode='ok';
    await page.locator('[data-lp-template-load-error] button',{hasText:'Thử lại'}).click();
    await page.locator('[data-lp-template-card="spa-wellness-booking-first"]').waitFor();

    // Preview race: click T-A (delay 2000ms), click Close immediately -> wait 2200ms -> confirm closed
    state.detailDelaySlug=tplSnap.spa[0].slug;state.detailDelayMs=2000;
    await page.locator(`[data-lp-template-card="${tplSnap.spa[0].slug}"] button`,{hasText:'Xem trước'}).click();
    await page.locator('[data-lp-fullscreen-preview-surface]').waitFor();
    await page.locator('[data-lp-preview-switch]').click();
    await page.waitForTimeout(2200);
    const reopenedCount=await page.locator('[data-lp-fullscreen-preview-surface]').count();
    state.detailDelaySlug=null;state.detailDelayMs=0;

    // Empty Spa iteration
    state.listMode='emptySpa';
    await page.goto(harness.origin+'/landing-pages/templates');
    await page.locator('[data-lp-template-empty]').waitFor();
    const emptyText=await page.locator('[data-lp-template-empty]').innerText();
    state.listMode='ok';

    await step('500+Thử lại phục hồi; đóng preview khi T-A đang trễ 2s không tự mở lại; Spa rỗng hiện thông báo',{scenarios:['500->retry','preview-race-2s','empty-spa']},{errCards:0,recoveredCards:true,modalReopenedAfterClose:0,emptyNoticeShown:true,jsErrors:[]},()=>({
     errCards:errCardCount,
     recoveredCards:true,
     modalReopenedAfterClose:reopenedCount,
     emptyNoticeShown:emptyText.includes('Chưa có mẫu nào'),
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'tpl04-failed.png'),fullPage:true}).catch(()=>{});}finally{state.listMode='ok';state.detailDelaySlug=null;state.detailDelayMs=0;await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-TPL05',async()=>{
   emit({type:'case-start',id:'SP1-TPL05',title:'Preview 3 mẫu Spa trên 1440/768/390: ảnh đủ, giá mẫu rõ & submit mô phỏng 0 lead write',input:{templates:tplSnap.spa.map(t=>t.slug),viewports:[1440,768,390]},layer:'Actual TemplateFullscreenPreview & LandingPageRenderer in Chromium'});
   let error;const{ctx,page,jsErrors}=await openPage();
   try{
    await page.goto(harness.origin+'/landing-pages/templates');
    await page.locator('[data-lp-template-card="spa-wellness-booking-first"]').waitFor();
    const checks=[];
    for(const tpl of tplSnap.spa){
     await page.locator(`[data-lp-template-card="${tpl.slug}"] button`,{hasText:'Xem trước'}).click();
     await page.locator('[data-lp-template-preview-renderer] [data-lp-form-block="1"]').waitFor();
     for(const [vpLabel,width] of [['desktop',1440],['tablet',768],['mobile',390]]){
      await page.setViewportSize({width,height:960});
      if(vpLabel!=='desktop'){
       const vpBtn=page.locator(`[data-lp-template-preview-toolbar] button`).filter({hasText:vpLabel==='tablet'?/Tablet|768/i:/Mobile|390/i}).first();
       if(await vpBtn.count())await vpBtn.click();
      }
      await page.waitForTimeout(80);
      const imgs=await page.locator('[data-lp-template-preview-renderer] img').evaluateAll(els=>els.map(e=>({src:e.getAttribute('src'),ok:e.complete&&e.naturalWidth>0})));
      const overflow=await page.locator('[data-lp-preview-full-canvas]').evaluate(el=>el.scrollWidth<=el.clientWidth+2);
      const ctaCount=await page.locator('[data-lp-template-preview-renderer] a[href="#lead-form"]').count();
      const previewDom=await page.locator('[data-lp-template-preview-renderer]').innerText();
      const samplePriceOk=tpl.slug.includes('offer-conversion')?previewDom.includes('Giá mẫu tham khảo'):true;
      checks.push({slug:tpl.slug,vpLabel,imgCount:imgs.length,allImgsLoaded:imgs.length>0&&imgs.every(i=>i.ok),noOverflow:overflow,hasCta:ctaCount>0,samplePriceOk});
     }
     await page.setViewportSize({width:1440,height:960});
     const form=page.locator('[data-lp-template-preview-renderer] form[data-lp-form-block="1"]').first();
     await form.locator('input[name="name"]').fill('Khách QA01');
     await form.locator('input[name="phone"]').fill('0900000001');
     if(await form.locator('input[name="date"]').count())await form.locator('input[name="date"]').fill('Thứ Bảy tuần này');
     if(await form.locator('select[name="slot"]').count())await form.locator('select[name="slot"]').selectOption('Chiều (14–17h)');
     if(await form.locator('select[name="service"]').count())await form.locator('select[name="service"]').selectOption('Chăm sóc da mặt');
     await form.locator('button[type="submit"]').click();
     await form.locator('[data-lp-preview-form-notice="1"]').waitFor();
     await page.locator('[data-lp-preview-switch]').click();
     await page.waitForTimeout(60);
    }
    await step('3 mẫu × 3 viewport ảnh tải đủ, không tràn, CTA #lead-form, giá mẫu rõ, submit preview 0 write',{count:checks.length},{allChecksPass:true,leadWrites:0,appointmentWrites:0,providerWrites:0,jsErrors:[]},()=>({
     allChecksPass:checks.every(c=>c.allImgsLoaded&&c.noOverflow&&c.hasCta&&c.samplePriceOk),
     leadWrites:state.leadWrites,
     appointmentWrites:state.appointmentWrites,
     providerWrites:state.providerWrites,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'tpl05-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-TPL03-UI',async()=>{
   emit({type:'case-start',id:'SP1-TPL03-UI',title:'Tạo nháp từ picker trên /landing-pages/create dẫn tới Builder với 1 POST và 0 AI call',input:{slug:tplSnap.spa[0].slug},layer:'Actual CreatePage + Picker TSX in Chromium'});
   let error;const{ctx,page,jsErrors}=await openPage();
   try{
    const beforeCreated=state.created.length;
    await page.goto(harness.origin+'/landing-pages/create');
    await page.locator('[data-lp-template-picker]').waitFor();
    await page.getByRole('button',{name:`Chọn mẫu ${tplSnap.spa[0].name}`,exact:true}).click();
    await page.getByRole('button',{name:'Dùng template này',exact:true}).click();
    await page.waitForURL('**/landing-pages/builder/**');
    await step('Tạo 1 bản nháp mới, điều hướng Builder, 0 AI/credit call',{slug:tplSnap.spa[0].slug},{createdDelta:1,usedSlug:tplSnap.spa[0].slug,aiCalls:0,unhandled:[],jsErrors:[]},()=>({
     createdDelta:state.created.length-beforeCreated,
     usedSlug:state.created.at(-1)?.templateSlug,
     aiCalls:state.aiCalls,
     unhandled:[...unhandled],
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'tpl03ui-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
