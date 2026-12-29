const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),B=require('./spa-review-g0/baseline.cjs'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false,requests=[],unhandled=[];
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

const ORG_A='11111111-1111-4111-8111-11111111111a';
function mkJwt(sub,orgId){
 const p=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub,organizationId:orgId,exp:Math.floor(Date.now()/1000)+900})).toString('base64url')];
 return p.join('.')+'.'+crypto.createHmac('sha256','g3-edit-ui-fixture-key').update(p.join('.')).digest('base64url');
}

(async()=>{
 try{
  const reportDir=path.join(B.root,'tmp/test-lab-spa-review-g0');
  const reports=fs.readdirSync(reportDir).filter(f=>/^[a-f0-9]{12}\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(path.join(reportDir,f))));
  const apiRun=reports.filter(r=>r.suite==='spa-review-g3-tpl-api'&&r.status==='PASS'&&r.cleanup==='PASS').sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt))[0];
  assert(apiRun,'spa-review-g3-tpl-api PASS + cleanup PASS is required before G3 EDIT UI');
  const tplSnap=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab',apiRun.id,'g3-tpl-definitions.json')));
  const offerTpl=tplSnap.spa.find(t=>t.slug==='spa-wellness-offer-conversion');
  assert(offerTpl,'Missing spa-wellness-offer-conversion definition');

  const makeInitialSpec=()=>{
   const spec=structuredClone(offerTpl.definition);
   const lf=spec.blocks.find(b=>b.type==='LeadForm');
   if(lf)lf.crm={tags:['qa-spa-crm'],webhookUrl:'https://provider.example.invalid/edit'};
   spec.meta={...(spec.meta||{}),clientRevision:1,templateSlug:offerTpl.slug,templateVersion:1};
   return spec;
  };

  const userOwner={id:'user-spa-owner',organizationId:ORG_A,role:'OWNER',name:'Owner Spa QA',email:'owner-a@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage'],organization:{id:ORG_A,name:'An Nhiên Spa QA'}};
  const userViewer={id:'user-spa-viewer',organizationId:ORG_A,role:'VIEWER',name:'Viewer Spa QA',email:'viewer-a@example.test',uiLocale:'vi',permissions:['lead.read'],organization:{id:ORG_A,name:'An Nhiên Spa QA'}};
  const jwtOwner=mkJwt(userOwner.id,ORG_A),jwtViewer=mkJwt(userViewer.id,ORG_A);

  const state={
   activeUser:userOwner,
   page:{id:'lp-edit-1',organizationId:ORG_A,name:'An Nhiên Spa QA Page',slug:'an-nhien-spa-qa',status:'DRAFT',theme:'BOLD',templateId:'tpl-offer',draftSpec:makeInitialSpec(),publishedSpec:null,publicUrl:'/p/an-nhien-spa-qa',publicPath:'/p/an-nhien-spa-qa'},
   autosaveFailRemaining:0,
   autosaveDelayMs:0,
   forceStaleOnce:false,
   uploadMode:'ok',
   autosaveCount:0,
   publishRevisions:[],
   uploadedAssetUrl:'/landing-page-assets/spa/spa-booking-hero.svg'
  };

  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   requests.push({method:r.method,path:rawPath,at:Date.now()});

   if(rawPath==='/auth/me')return{body:state.activeUser};
   if(rawPath==='/billing/subscription')return{body:{hasPlan:true,isExpired:false,subscriptionStatus:'ACTIVE',planCode:'QA_G3',currentPeriodEnd:'2030-01-01T00:00:00Z',plan:{code:'QA_G3',name:'QA Active',durationMonths:1}}};
   if(rawPath==='/billing/entitlements')return{body:{tier:'PRO',features:['content','auto_post','automation','chatbot','crm'],limits:null,monthlyCredits:1000,legacy:true,scheduled:[]}};
   if(rawPath==='/credits/balance')return{body:{balance:1000,available:1000}};
   if(rawPath==='/work-workspaces/inbox')return{body:{unreadCount:0,items:[],invitations:[],nextCursor:null}};
   if(rawPath==='/chatbot-cskh/inbox/unread-summary')return{body:{unreadCount:0,unreadConversationCount:0,items:[]}};
   if(rawPath==='/assistant/sessions')return{body:[]};
   if(rawPath==='/landing-pages/spa-experience')return{body:{organizationId:ORG_A,spaExperienceEnabled:true,defaultCreateMode:'template',defaultTemplateCategory:'spa',scope:'landing-pages'}};
   if(rawPath==='/landing-pages/media')return{body:{items:[]}};
   if(rawPath==='/crm/pipelines')return{body:{items:[]}};
   if(rawPath==='/landing-pages/blocks')return{body:{items:[]}};
   if(rawPath===`/landing-pages/${state.page.id}`&&r.method==='GET')return{body:{...state.page}};
   if(rawPath===`/landing-pages/${state.page.id}/publication-options`)return{body:{baseDomain:'lp.aibeego.com',enabled:false,current:null,suggestedLabel:state.page.slug,pathUrl:state.page.publicPath}};
   if(rawPath===`/landing-pages/${state.page.id}/subdomain-availability`)return{body:{available:true,label:'qa',hostname:'qa.lp.aibeego.com',message:'OK'}};
   if(rawPath===`/landing-pages/${state.page.id}/versions`)return{body:{versions:[]}};
   if(rawPath===`/landing-pages/${state.page.id}/autosave`&&r.method==='POST'){
    state.autosaveCount++;
    if(state.autosaveDelayMs>0){const ms=state.autosaveDelayMs;state.autosaveDelayMs=0;await new Promise(res=>setTimeout(res,ms));}
    if(state.autosaveFailRemaining>0){state.autosaveFailRemaining--;return{status:503,body:{message:'Autosave 503 QA'}};}
    if(state.forceStaleOnce){state.forceStaleOnce=false;return{status:201,body:{rejected:true,reason:'STALE_REVISION',updatedAt:new Date().toISOString(),clientRevision:99,requestId:r.body?.requestId}};}
    state.page={...state.page,draftSpec:structuredClone(r.body.draftSpec)};
    return{status:201,body:{updatedAt:new Date().toISOString(),rejected:false,clientRevision:r.body.clientRevision,requestId:r.body.requestId}};
   }
   if(rawPath===`/landing-pages/${state.page.id}/publish`&&r.method==='POST'){
    state.publishRevisions.push({clientRevision:r.body?.clientRevision,draftHero:state.page.draftSpec.blocks.find(b=>b.type==='Hero')?.headline,draftPrice:state.page.draftSpec.blocks.find(b=>b.type==='Pricing')?.plans?.[0]?.price});
    state.page={...state.page,status:'PUBLISHED',publishedSpec:structuredClone(state.page.draftSpec),publicCacheRefresh:{ok:true}};
    return{status:201,body:{...state.page}};
   }
   if(rawPath===`/landing-pages/${state.page.id}/upload-image`&&r.method==='POST'){
    if(state.uploadMode==='broken400')return{status:400,body:{message:'File ảnh bị hỏng hoặc không hợp lệ'}};
    if(state.uploadMode==='error503')return{status:503,body:{message:'Dịch vụ upload tạm lỗi 503'}};
    return{status:201,body:{ok:true,url:state.uploadedAssetUrl}};
   }
   unhandled.push({method:r.method,path:rawPath});
   return{status:501,body:{message:'Unmapped G3 EDIT UI fixture '+rawPath}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g3-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  async function openBuilder(jwt=jwtOwner){
   const t=await harness.open({viewport:{width:1440,height:960},locale:'vi-VN'});
   await t.ctx.addInitScript(({token})=>{
    window.__xssAlertCount=0;
    window.alert=()=>{window.__xssAlertCount++;};
    localStorage.setItem('ms_access_token',token);
    localStorage.setItem('maz.uiLocale','vi');
   },{token:jwt});
   t.page.setDefaultTimeout(15000);
   await t.page.goto(harness.origin+'/landing-pages/builder/'+state.page.id);
   return t;
  }

  await context.run('SP1-EDIT01-02-UI',async()=>{
   emit({type:'case-start',id:'SP1-EDIT01-02-UI',title:'Sửa giá VNĐ 599000/399000, biên 0/599000, chặn -1/abc/599001, giữ Form/CRM',input:{pageId:state.page.id},layer:'Actual LandingPageBuilder + LandingPageSimpleEditor + LandingPageRenderer in Chromium'});
   let error;const{ctx,page,jsErrors}=await openBuilder();
   try{
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const firstPlan=state.page.draftSpec.blocks.find(b=>b.type==='Pricing').plans[0];
    const origInput=page.locator(`[data-lp-simple-plan-original="${firstPlan.id}"]`);
    const saleInput=page.locator(`[data-lp-simple-plan-price="${firstPlan.id}"]`);
    const nameInput=page.locator(`[data-lp-simple-plan-name="${firstPlan.id}"]`);

    // SP1-EDIT02 step 1: invalid -1, abc, 599001 must not trigger autosave
    const savesBeforeInvalid=state.autosaveCount;
    await origInput.fill('599000');
    const invalidErrors=[];
    for(const bad of ['-1','abc','599001']){
     await saleInput.fill(bad);
     await page.locator('[data-lp-simple-save="1"]').click();
     await page.locator(`[data-lp-simple-price-error="${firstPlan.id}"]`).waitFor();
     invalidErrors.push(await page.locator(`[data-lp-simple-price-error="${firstPlan.id}"]`).innerText());
    }
    const savesAfterInvalid=state.autosaveCount;

    // SP1-EDIT02 step 2: valid 0 then 599000
    await saleInput.fill('0');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.waitForFunction(()=>true);
    await page.locator('[data-lp-status-toast]').waitFor();
    await page.reload();
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const zeroAfterReload=await page.locator(`[data-lp-simple-plan-price="${firstPlan.id}"]`).inputValue();

    // SP1-EDIT01: set 599000 / 399000 / Chăm sóc da QA -> save -> reload -> publish
    await page.locator(`[data-lp-simple-plan-name="${firstPlan.id}"]`).fill('Chăm sóc da QA');
    await page.locator(`[data-lp-simple-plan-original="${firstPlan.id}"]`).fill('599000');
    await page.locator(`[data-lp-simple-plan-price="${firstPlan.id}"]`).fill('399000');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-status-toast]').waitFor();
    const previewHtml=await page.locator('[data-lp-canvas-scroll]').innerText();

    await page.locator('[data-lp-publish-btn]').click();
    await page.locator('[data-lp-confirm-publish="true"]').waitFor();
    await page.locator('[data-lp-confirm-publish="true"]').click();
    await page.locator('[data-lp-status-toast-public]').waitFor();

    const savedPlan=state.page.publishedSpec?.blocks?.find(b=>b.type==='Pricing')?.plans?.[0];
    const savedForm=state.page.publishedSpec?.blocks?.find(b=>b.type==='LeadForm');

    await step('Giá 599.000đ/399.000đ & 0 giữ chính xác qua reload/publish; -1/abc/599001 không gọi save; CRM giữ nguyên',{planId:firstPlan.id},{invalidCount:3,noSaveOnInvalid:true,zeroAfterReload:'0',previewHasFormatted:true,pubOriginal:'599.000đ',pubPrice:'399.000đ',pubName:'Chăm sóc da QA',crmPreserved:true,jsErrors:[]},()=>({
     invalidCount:invalidErrors.length,
     noSaveOnInvalid:savesAfterInvalid===savesBeforeInvalid,
     zeroAfterReload,
     previewHasFormatted:previewHtml.includes('599.000đ')&&previewHtml.includes('399.000đ')&&previewHtml.includes('Chăm sóc da QA'),
     pubOriginal:savedPlan?.originalPrice,
     pubPrice:savedPlan?.price,
     pubName:savedPlan?.name,
     crmPreserved:savedForm?.crm?.tags?.[0]==='qa-spa-crm',
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'edit01-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-EDIT03-UI',async()=>{
   emit({type:'case-start',id:'SP1-EDIT03-UI',title:'Thay ảnh hợp lệ & từ chối file hỏng/503 không mất ảnh cũ',input:{asset:state.uploadedAssetUrl},layer:'Actual LandingPageSimpleEditor + LandingPageImageField in Chromium'});
   let error;const{ctx,page,jsErrors}=await openBuilder();
   try{
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    state.uploadMode='ok';
    await page.locator('[data-lp-simple-section="hero"] input[type="file"]').setInputFiles({name:'spa-service-2.png',mimeType:'image/png',buffer:Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360606060000000050001a5f645400000000049454e44ae426082','hex')});
    await page.waitForFunction((u)=>document.querySelector(`[data-lp-simple-section="hero"] img[src="${u}"]`)!==null,state.uploadedAssetUrl);
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-status-toast]').waitFor();
    const imgAfterSave=state.page.draftSpec.blocks.find(b=>b.type==='Hero').imageUrl;

    state.uploadMode='broken400';
    await page.locator('[data-lp-simple-section="hero"] input[type="file"]').setInputFiles({name:'broken.jpg',mimeType:'image/jpeg',buffer:Buffer.from('badjpg')});
    await page.locator('[data-lp-simple-section="hero"] [role="alert"]').waitFor();
    state.uploadMode='error503';
    await page.locator('[data-lp-simple-section="hero"] input[type="file"]').setInputFiles({name:'retry.jpg',mimeType:'image/jpeg',buffer:Buffer.from('bad503')});
    await page.locator('[data-lp-simple-section="hero"] [role="alert"]').waitFor();
    state.uploadMode='ok';

    await step('Upload hợp lệ lưu asset mới; lỗi 400/503 giữ nguyên ảnh cũ',{imgAfterSave},{savedNewImg:true,keptAfterErrors:true,jsErrors:[]},()=>({
     savedNewImg:imgAfterSave===state.uploadedAssetUrl,
     keptAfterErrors:state.page.draftSpec.blocks.find(b=>b.type==='Hero').imageUrl===state.uploadedAssetUrl,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'edit03-failed.png'),fullPage:true}).catch(()=>{});}finally{state.uploadMode='ok';await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-EDIT04-UI',async()=>{
   emit({type:'case-start',id:'SP1-EDIT04-UI',title:'Tiếng Việt IME & chuỗi <img src=x onerror=alert(1)> không thực thi script',input:{xssPayload:'<img src=x onerror=alert(1)>'},layer:'Actual LandingPageSimpleEditor + LandingPageRenderer in Chromium'});
   let error;const{ctx,page,jsErrors}=await openBuilder();
   try{
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const hInput=page.locator('[data-lp-simple-hero-headline]');
    await hInput.click();
    await hInput.fill('');
    await hInput.evaluate((el)=>{
     el.dispatchEvent(new CompositionEvent('compositionstart',{data:''}));
     el.dispatchEvent(new CompositionEvent('compositionend',{data:'An Nhiên Spa QA'}));
    });
    await hInput.fill('An Nhiên Spa QA');
    await page.locator('[data-lp-simple-hero-subheadline]').fill('Liệu trình chăm sóc da dịu nhẹ <img src=x onerror=alert(1)>');
    await page.locator('[data-lp-simple-hero-body]').fill('Hotline 0900000001');
    await page.locator('[data-lp-simple-hero-cta]').fill('Nhận tư vấn');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-status-toast]').waitFor();
    await page.reload();
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const xssCount=await page.evaluate(()=>window.__xssAlertCount);
    const badImgCount=await page.locator('[data-lp-canvas-scroll] img[src="x"]').count();
    const savedHero=state.page.draftSpec.blocks.find(b=>b.type==='Hero');

    await step('Tiếng Việt đầy đủ sau reload, 0 alert thực thi và 0 <img> giả từ XSS string',{xssAlertCount:xssCount},{imeText:'An Nhiên Spa QA',cta:'Nhận tư vấn',xssAlerts:0,injectedImgNodes:0,jsErrors:[]},()=>({
     imeText:savedHero?.headline,
     cta:savedHero?.ctaLabel,
     xssAlerts:xssCount,
     injectedImgNodes:badImgCount,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'edit04-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-EDIT05-06-UI',async()=>{
   emit({type:'case-start',id:'SP1-EDIT05-06-UI',title:'Autosave 503 giữ draft + Retry thành công; Publish đợi save delay 2s & cảnh báo STALE',input:{pageId:state.page.id},layer:'Actual LandingPageBuilder persist + publish state machine in Chromium'});
   let error;
   state.page={...state.page,draftSpec:makeInitialSpec(),status:'DRAFT',publishedSpec:null};
   const{ctx,page,jsErrors}=await openBuilder();
   try{
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const headlineBefore=state.page.draftSpec.blocks.find(b=>b.type==='Hero').headline;
    state.autosaveFailRemaining=2;
    await page.locator('[data-lp-simple-hero-headline]').fill('An Nhiên QA2');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-simple-save-error="1"]').waitFor();
    const retainedVal=await page.locator('[data-lp-simple-hero-headline]').inputValue();
    const serverStillOld=state.page.draftSpec.blocks.find(b=>b.type==='Hero').headline===headlineBefore;

    await page.locator('[data-lp-simple-retry="1"]').click();
    await page.locator('[data-lp-status-toast]:not([data-lp-save-error-toast="1"])').waitFor();
    await page.reload();
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const afterRetryServer=state.page.draftSpec.blocks.find(b=>b.type==='Hero').headline;

    // EDIT06: delay save 2s -> click Lưu -> click Publish -> Publish must wait for ACK
    state.autosaveDelayMs=2000;
    const plan0=state.page.draftSpec.blocks.find(b=>b.type==='Pricing').plans[0];
    await page.locator(`[data-lp-simple-plan-price="${plan0.id}"]`).fill('399000');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-publish-btn]').click();
    await page.locator('[data-lp-confirm-publish="true"]').waitFor();
    await page.locator('[data-lp-confirm-publish="true"]').click();
    await page.waitForTimeout(2300);
    await page.locator('[data-lp-status-toast-public]').waitFor();

    // Tab2 conflict check
    state.forceStaleOnce=true;
    await page.locator('[data-lp-simple-hero-headline]').fill('Tab1 stale attempt');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-save-conflict-toast]').waitFor();

    await step('503 giữ giá trị & Retry lưu 1 lần thành công; Publish chờ save 2s; Conflict cảnh báo rõ',{publishCount:state.publishRevisions.length},{retainedOn503:'An Nhiên QA2',serverUnchangedOn503:true,persistedAfterRetry:'An Nhiên QA2',publishedWaitedFor399k:true,conflictToastShown:true,jsErrors:[]},()=>({
     retainedOn503:retainedVal,
     serverUnchangedOn503:serverStillOld,
     persistedAfterRetry:afterRetryServer,
     publishedWaitedFor399k:state.publishRevisions.at(-1)?.draftPrice==='399.000đ',
     conflictToastShown:true,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'edit05-failed.png'),fullPage:true}).catch(()=>{});}finally{state.autosaveFailRemaining=0;state.autosaveDelayMs=0;state.forceStaleOnce=false;await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-EDIT07-08-UI',async()=>{
   emit({type:'case-start',id:'SP1-EDIT07-08-UI',title:'Simple mode tôn trọng lock & rowLayoutDisabled; đổi mode/Hủy bảo toàn draft',input:{pageId:state.page.id},layer:'Actual LandingPageBuilder + LandingPageSimpleEditor in Chromium'});
   let error;
   // Configure hero locked + rowLayoutDisabled = true + reset clean draft
   const lockedSpec=makeInitialSpec();
   lockedSpec.blocks.find(b=>b.type==='Hero').locked=true;
   lockedSpec.meta={...(lockedSpec.meta||{}),rowLayoutDisabled:true,clientRevision:1};
   state.page={...state.page,draftSpec:lockedSpec};
   const{ctx,page,jsErrors}=await openBuilder();
   try{
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const heroLockedAttr=await page.locator('[data-lp-simple-section="hero"]').getAttribute('data-lp-simple-locked');
    const heroDisabled=await page.locator('[data-lp-simple-hero-headline]').isDisabled();
    const noAdvancedCtrls=await page.locator('[data-lp-inspector],[data-lp-row-inspector]').count();

    // Commit QA2 on pricing plan -> switch Simple -> Advanced -> Simple -> try QA3 -> Cancel
    const plan0=lockedSpec.blocks.find(b=>b.type==='Pricing').plans[0];
    await page.locator(`[data-lp-simple-plan-name="${plan0.id}"]`).fill('Mô tả QA2');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-status-toast]').waitFor();

    await page.locator('[data-lp-mode-btn="advanced"]').click();
    await page.locator('[data-lp-inspector]').waitFor();
    await page.locator('[data-lp-mode-btn="simple"]').click();
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const afterModeSwitchName=await page.locator(`[data-lp-simple-plan-name="${plan0.id}"]`).inputValue();

    const savesBeforeCancel=state.autosaveCount;
    await page.locator(`[data-lp-simple-plan-name="${plan0.id}"]`).fill('QA3 chưa lưu');
    await page.locator('[data-lp-simple-cancel="1"]').click();
    const afterCancelName=await page.locator(`[data-lp-simple-plan-name="${plan0.id}"]`).inputValue();

    await step('Khối khóa disabled, không có Row/CRM UI; chuyển mode giữ QA2 & rowLayoutDisabled; Hủy giữ QA2 & 0 save',{planId:plan0.id},{heroLocked:'1',heroInputDisabled:true,advancedInspectorCount:0,modeSwitchPreserved:'Mô tả QA2',cancelReverted:'Mô tả QA2',noSaveOnCancel:true,rowFlagStillTrue:true,jsErrors:[]},()=>({
     heroLocked:heroLockedAttr,
     heroInputDisabled:heroDisabled,
     advancedInspectorCount:noAdvancedCtrls,
     modeSwitchPreserved:afterModeSwitchName,
     cancelReverted:afterCancelName,
     noSaveOnCancel:state.autosaveCount===savesBeforeCancel,
     rowFlagStillTrue:state.page.draftSpec.meta?.rowLayoutDisabled===true,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'edit07-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-EDIT07-VIEWER-UI',async()=>{
   emit({type:'case-start',id:'SP1-EDIT07-VIEWER-UI',title:'Tài khoản chỉ xem (thiếu lead.write) bị khóa sửa & không lưu từ Simple Editor',input:{role:'VIEWER'},layer:'Actual LandingPageSimpleEditor permission gate in Chromium'});
   let error;
   state.activeUser=userViewer;
   const{ctx,page,jsErrors}=await openBuilder(jwtViewer);
   try{
    await page.locator('[data-lp-simple-readonly]').waitFor();
    await step('Hiển thị thông báo chỉ xem & nút Lưu bị khóa',{permissions:userViewer.permissions},{readonlyVisible:true,saveDisabled:true,jsErrors:[]},async()=>({
     readonlyVisible:await page.locator('[data-lp-simple-readonly]').isVisible(),
     saveDisabled:await page.locator('[data-lp-simple-save="1"]').isDisabled(),
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'edit-viewer-failed.png'),fullPage:true}).catch(()=>{});}finally{state.activeUser=userOwner;await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
