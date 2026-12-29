const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),B=require('./spa-review-g0/baseline.cjs'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false;
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

function mkJwt(sub,orgId){
 const p=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub,organizationId:orgId,exp:Math.floor(Date.now()/1000)+900})).toString('base64url')];
 return p.join('.')+'.'+crypto.createHmac('sha256','g4-uat-ui-fixture').update(p.join('.')).digest('base64url');
}

(async()=>{
 try{
  const reportDir=path.join(B.root,'tmp/test-lab-spa-review-g0');
  const reports=fs.readdirSync(reportDir).filter(f=>/^[a-f0-9]{12}\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(path.join(reportDir,f))));
  const apiRun=reports.filter(r=>r.suite==='spa-review-g3-tpl-api'&&r.status==='PASS'&&r.cleanup==='PASS').sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt))[0];
  assert(apiRun,'spa-review-g3-tpl-api PASS + cleanup PASS is required before G4 UAT UI');
  const tplSnap=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab',apiRun.id,'g3-tpl-definitions.json')));
  const offerTpl=tplSnap.spa.find(t=>t.slug==='spa-wellness-offer-conversion');
  assert(offerTpl,'Missing spa-wellness-offer-conversion definition');
  const bookingTpl=offerTpl;

  const orgStates=new Map();
  function ensureOrg(orgId){
   if(!orgStates.has(orgId)){
    orgStates.set(orgId,{
     orgId,
     save503Count:0,
     pages:[],
     user:{id:'user-'+orgId,organizationId:orgId,role:'OWNER',name:'UAT Owner',email:'uat@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage'],organization:{id:orgId,name:'Spa UAT'}}
    });
   }
   return orgStates.get(orgId);
  }
  const ORG_A='11111111-1111-4111-8111-11111111111a';
  const stA=ensureOrg(ORG_A);
  stA.pages.push({id:'lp-uat-1',organizationId:ORG_A,name:'An Nhiên UAT Page',slug:'an-nhien-uat',status:'DRAFT',theme:'BOLD',templateId:bookingTpl.id,draftSpec:structuredClone(bookingTpl.definition),publishedSpec:null,publicUrl:'/p/an-nhien-uat',publicPath:'/p/an-nhien-uat'});

  let activeOrg=ORG_A;
  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   const st=ensureOrg(activeOrg);
   if(rawPath==='/auth/me')return{body:st.user};
   if(rawPath==='/billing/subscription')return{body:{hasPlan:true,isExpired:false,subscriptionStatus:'ACTIVE',planCode:'QA_G4',currentPeriodEnd:'2030-01-01T00:00:00Z',plan:{code:'QA_G4',name:'QA Active',durationMonths:1}}};
   if(rawPath==='/billing/entitlements')return{body:{tier:'PRO',features:['content','auto_post','automation','chatbot','crm'],limits:null,monthlyCredits:1000,legacy:true,scheduled:[]}};
   if(rawPath==='/credits/balance')return{body:{balance:1000,available:1000}};
   if(rawPath==='/work-workspaces/inbox')return{body:{unreadCount:0,items:[],invitations:[],nextCursor:null}};
   if(rawPath==='/chatbot-cskh/inbox/unread-summary')return{body:{unreadCount:0,unreadConversationCount:0,items:[]}};
   if(rawPath==='/assistant/sessions')return{body:[]};
   if(rawPath==='/landing-pages/spa-experience')return{body:{organizationId:activeOrg,spaExperienceEnabled:true,defaultCreateMode:'template',defaultTemplateCategory:'spa',scope:'landing-pages'}};
   if(rawPath==='/landing-pages/templates')return{body:{items:tplSnap.spa}};
   if(rawPath==='/landing-pages/overview')return{body:{total:st.pages.length,published:0,draft:st.pages.length,archived:0,templates:tplSnap.spa.length,recent:st.pages,spaExperienceEnabled:true}};
   if(rawPath==='/landing-pages'&&r.method==='GET')return{body:{items:st.pages}};
   if(rawPath==='/landing-pages'&&r.method==='POST'){
    const created={id:'lp-'+activeOrg,organizationId:activeOrg,name:r.body.name||'An Nhiên QA',slug:'spa-'+activeOrg.slice(-4),status:'DRAFT',theme:'BOLD',templateId:bookingTpl.id,draftSpec:structuredClone(bookingTpl.definition),publishedSpec:null,publicUrl:'/p/spa-'+activeOrg.slice(-4),publicPath:'/p/spa-'+activeOrg.slice(-4)};
    st.pages=[created];
    return{status:201,body:created};
   }
   if(rawPath==='/landing-pages/media')return{body:{items:[]}};
   if(rawPath==='/crm/pipelines')return{body:{items:[]}};
   if(rawPath==='/landing-pages/blocks')return{body:{items:[]}};
   const pageMatch=/^\/landing-pages\/([^/]+)$/.exec(rawPath);
   if(pageMatch&&r.method==='GET'){
    const found=st.pages.find(p=>p.id===pageMatch[1]);
    return found?{body:found}:{status:404,body:{message:'Not found'}};
   }
   const saveMatch=/^\/landing-pages\/([^/]+)\/autosave$/.exec(rawPath);
   if(saveMatch&&r.method==='POST'){
    if(st.save503Count>0){st.save503Count--;return{status:503,body:{message:'Autosave 503 UAT'}};}
    const found=st.pages.find(p=>p.id===saveMatch[1]);
    if(found)found.draftSpec=structuredClone(r.body.draftSpec);
    return{status:201,body:{updatedAt:new Date().toISOString(),rejected:false,clientRevision:r.body.clientRevision,requestId:r.body.requestId}};
   }
   const upMatch=/^\/landing-pages\/([^/]+)\/upload-image$/.exec(rawPath);
   if(upMatch&&r.method==='POST')return{status:201,body:{ok:true,url:'/landing-page-assets/spa/spa-booking-hero.svg'}};
   if(rawPath.endsWith('/versions'))return{body:{versions:[]}};
   if(rawPath.endsWith('/publication-options'))return{body:{baseDomain:'lp.aibeego.com',enabled:false,current:null,suggestedLabel:'spa-uat',pathUrl:'/p/spa-uat'}};
   return{status:404,body:{message:'Unmapped UAT '+rawPath}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g4-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  await context.run('SP1-UAT02',async()=>{
   emit({type:'case-start',id:'SP1-UAT02',title:'Keyboard (Tab/Shift+Tab/Enter/Escape/IME) & Touch 320/390 (vùng bấm 44px, không tràn)',input:{widths:[1440,390,320]},layer:'Actual LandingPageBuilder + LandingPageSimpleEditor TSX in Chromium'});
   let error;
   // 1. Desktop keyboard navigation + IME + field error + Escape modal close + focus restoration
   activeOrg=ORG_A;
   const{ctx:kCtx,page:kPage,jsErrors:kErrs}=await harness.open({viewport:{width:1440,height:900},locale:'vi-VN'});
   await kCtx.addInitScript(({t})=>{localStorage.setItem('ms_access_token',t);localStorage.setItem('maz.uiLocale','vi');},{t:mkJwt('u-a',ORG_A)});
   let kbMetrics;
   try{
    await kPage.goto(harness.origin+'/landing-pages/builder/lp-uat-1');
    await kPage.locator('[data-lp-simple-editor="1"]').waitFor();
    const head=kPage.locator('[data-lp-simple-hero-headline]');
    await head.focus();
    await head.fill('An Nhiên Spa QA');
    await kPage.keyboard.press('Tab');
    const afterTab=await kPage.evaluate(()=>document.activeElement?.getAttribute('data-lp-simple-hero-subheadline')!==null||document.activeElement?.id==='lp-simple-hero-sub');
    await kPage.keyboard.press('Shift+Tab');
    const afterShiftTab=await kPage.evaluate(()=>document.activeElement?.hasAttribute('data-lp-simple-hero-headline'));

    // Field validation via keyboard + Enter
    const plan0=bookingTpl.definition.blocks.find(b=>b.type==='Pricing').plans[0];
    const priceInput=kPage.locator(`[data-lp-simple-plan-price="${plan0.id}"]`);
    await priceInput.focus();
    await priceInput.fill('-5');
    await kPage.locator('[data-lp-simple-save="1"]').click();
    await kPage.locator(`[data-lp-simple-price-error="${plan0.id}"]`).waitFor();
    const fieldErrVisible=await kPage.locator(`[data-lp-simple-price-error="${plan0.id}"]`).isVisible();

    // Publish dialog Escape closes and restores focus to publish button
    await kPage.locator('[data-lp-publish-btn]').focus();
    await kPage.keyboard.press('Enter');
    await kPage.locator('[data-lp-confirm-publish]').waitFor();
    await kPage.keyboard.press('Escape');
    await kPage.locator('[data-lp-confirm-publish]').waitFor({state:'detached'});
    const focusReturned=await kPage.waitForFunction(()=>document.activeElement?.hasAttribute('data-lp-publish-btn'),null,{timeout:2000}).then(()=>true).catch(()=>false);
    kbMetrics={imeOk:(await head.inputValue())==='An Nhiên Spa QA',afterTab,afterShiftTab,fieldErrVisible,focusReturned,jsErrors:kErrs.length};
   }catch(e){error=e;}finally{await kCtx.close();}
   const touchResults=[];
   if(!error){
   // 2. Touch at 390 and 320px: open drawer, >= 44px primary buttons, no horizontal overflow
   for(const width of [390,320]){
    const{ctx,page,jsErrors}=await harness.open({viewport:{width,height:844},locale:'vi-VN',hasTouch:true});
    await ctx.addInitScript(({t})=>{localStorage.setItem('ms_access_token',t);localStorage.setItem('maz.uiLocale','vi');},{t:mkJwt('u-a',ORG_A)});
    try{
     await page.goto(harness.origin+'/landing-pages/builder/lp-uat-1');
     await page.locator('[data-lp-toolbar-btn="inspector"]').waitFor();
     const toolbarOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
     const inspBtnH=await page.locator('[data-lp-toolbar-btn="inspector"]').evaluate(el=>el.getBoundingClientRect().height);
     const pubBtnH=await page.locator('[data-lp-publish-btn]').evaluate(el=>el.getBoundingClientRect().height);
     await page.locator('[data-lp-toolbar-btn="inspector"]').click();
     await page.locator('[data-lp-simple-editor="1"]').waitFor();
     const saveH=await page.locator('[data-lp-simple-save="1"]').evaluate(el=>el.getBoundingClientRect().height);
     const cancelH=await page.locator('[data-lp-simple-cancel="1"]').evaluate(el=>el.getBoundingClientRect().height);
     const saveVisible=await page.locator('[data-lp-simple-save="1"]').isVisible();
     await page.keyboard.press('Escape');
     touchResults.push({width,toolbarOverflow,inspBtnH:Math.round(inspBtnH),pubBtnH:Math.round(pubBtnH),saveH:Math.round(saveH),cancelH:Math.round(cancelH),saveVisible,jsErrors:jsErrors.length});
    }catch(e){error=e;}finally{await ctx.close();}
   }
   }

   try{
    if(error)throw error;
    await step(
     'Keyboard (Tab/Shift+Tab/Enter/Escape/IME/focus return) & Touch 390/320 (>=44px, không tràn) đạt chuẩn',
     {widths:[1440,390,320]},
     {imeOk:true,afterTab:true,afterShiftTab:true,fieldErrVisible:true,focusReturned:true,jsErrors:0,allTouch44px:true,noOverflow:true},
     ()=>({
      ...kbMetrics,
      allTouch44px:touchResults.every(t=>t.inspBtnH>=44&&t.pubBtnH>=44&&t.saveH>=44&&t.cancelH>=44&&t.saveVisible&&t.jsErrors===0),
      noOverflow:touchResults.every(t=>!t.toolbarOverflow)
     }),
    );
   }catch(e){error=e;}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-UAT01-SANDBOX-PREP',async()=>{
   emit({type:'case-start',id:'SP1-UAT01-SANDBOX-PREP',title:'[Tech Prep - Not Human Measurement] 5 org sandbox độc lập tạo mẫu Spa, đổi tên/giá/ảnh & lưu/reload',input:{orgs:5},layer:'Sandbox technical readiness for SP1-UAT01 (5 real human sessions still PENDING_HUMAN_UAT)'});
   let error;
   try{
    let passedOrgs=0;
    for(let i=1;i<=5;i++){
     const orgId=`11111111-1111-4111-8111-11111111110${i}`;
     activeOrg=orgId;ensureOrg(orgId);
     const{ctx,page,jsErrors}=await harness.open({viewport:{width:1280,height:900},locale:'vi-VN'});
     await ctx.addInitScript(({t})=>{localStorage.setItem('ms_access_token',t);localStorage.setItem('maz.uiLocale','vi');},{t:mkJwt('uat-'+i,orgId)});
     try{
      await page.goto(harness.origin+'/landing-pages/templates');
      await page.locator('[data-lp-use-template]').first().waitFor();
      await page.locator('[data-lp-use-template]').first().click();
      await page.locator('[data-lp-simple-editor="1"]').waitFor();
      await page.locator('[data-lp-simple-hero-headline]').fill('An Nhiên QA '+i);
      const plan0=bookingTpl.definition.blocks.find(b=>b.type==='Pricing').plans[0];
      await page.locator(`[data-lp-simple-plan-price="${plan0.id}"]`).fill('399000');
      await page.locator('[data-lp-simple-save="1"]').click();
      await page.locator('[data-lp-status-toast]').waitFor();
      await page.reload();
      await page.locator('[data-lp-simple-editor="1"]').waitFor();
      const val=await page.locator('[data-lp-simple-hero-headline]').inputValue();
      if(val==='An Nhiên QA '+i&&jsErrors.length===0)passedOrgs++;
     }finally{await ctx.close();}
    }
    await step('5/5 org sandbox sẵn sàng cho buổi UAT thực tế với 5 người dùng (chưa tính đo thời gian người thật)',{orgs:5},{passedOrgs:5,humanSessionsStatus:'PENDING_HUMAN_UAT'},()=>({passedOrgs,humanSessionsStatus:'PENDING_HUMAN_UAT'}));
   }catch(e){error=e;}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-UAT03-SIM-UI',async()=>{
   emit({type:'case-start',id:'SP1-UAT03-SIM-UI',title:'[Tech Sim - Not Human Measurement] Save 503 giữ dữ liệu + Retry thành công sau phục hồi',input:{orgId:ORG_A},layer:'Sandbox technical error-recovery verification for SP1-UAT03 (5 real human sessions still PENDING_HUMAN_UAT)'});
   let error;
   activeOrg=ORG_A;
   const st=ensureOrg(ORG_A);
   st.save503Count=2;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1280,height:900},locale:'vi-VN'});
   await ctx.addInitScript(({t})=>{localStorage.setItem('ms_access_token',t);localStorage.setItem('maz.uiLocale','vi');},{t:mkJwt('u-a',ORG_A)});
   try{
    await page.goto(harness.origin+'/landing-pages/builder/lp-uat-1');
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    await page.locator('[data-lp-simple-hero-headline]').fill('Phục hồi UAT03');
    await page.locator('[data-lp-simple-save="1"]').click();
    await page.locator('[data-lp-simple-save-error="1"]').waitFor();
    const kept=await page.locator('[data-lp-simple-hero-headline]').inputValue();
    await page.locator('[data-lp-simple-retry="1"]').click();
    await page.locator('[data-lp-status-toast]:not([data-lp-save-error-toast="1"])').waitFor();
    await page.reload();
    await page.locator('[data-lp-simple-editor="1"]').waitFor();
    const reloaded=await page.locator('[data-lp-simple-hero-headline]').inputValue();
    await step('Lỗi 503 hiển thị cảnh báo, giữ dữ liệu nhập & Retry thành công qua reload',{errorStatus:503},{kept:'Phục hồi UAT03',reloaded:'Phục hồi UAT03',jsErrors:0,humanSessionsStatus:'PENDING_HUMAN_UAT'},()=>({
     kept,reloaded,jsErrors:jsErrors.length,humanSessionsStatus:'PENDING_HUMAN_UAT'
    }));
   }catch(e){error=e;}finally{st.save503Count=0;await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
