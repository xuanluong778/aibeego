const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{context,emit}=require('./events.cjs'),B=require('./spa-review-g0/baseline.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false;
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

const ORG_A='11111111-1111-4111-8111-11111111111a';
const FORM_ID='lf_g4_lead_ui';
const SPEC={
 version:1,
 theme:'BOLD',
 themeTokens:{primary:'#0f766e',background:'#ffffff',text:'#0f172a'},
 seo:{title:'An Nhiên Spa G4 UI',metaDescription:'QA',canonical:null,ogImage:null,robotsIndex:true},
 blocks:[
  {id:'hero_g4',type:'Hero',enabled:true,spacing:'lg',headline:'An Nhiên Spa QA',subheadline:'Liệu trình thư giãn',ctaLabel:'Đặt lịch',ctaUrl:'#lead-form'},
  {id:FORM_ID,type:'LeadForm',enabled:true,spacing:'md',headline:'Đặt lịch tư vấn',subheadline:'Để lại thông tin để nhân viên liên hệ xác nhận.',submitLabel:'Gửi thông tin',successMessage:'Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.',fields:[
   {id:'f_name',name:'name',label:'Họ tên',fieldType:'text',required:true},
   {id:'f_phone',name:'phone',label:'Số điện thoại',fieldType:'tel',required:true},
   {id:'f_need',name:'need',label:'Nhu cầu',fieldType:'text',required:false}
  ]}
 ]
};

(async()=>{
 try{
  const state={mode:'ok',leadCalls:0,eventCalls:0,providerCalls:0};
  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   if(rawPath==='/landing-pages/public/spa-lead-ui'&&r.method==='GET'){
    return{body:{id:'lp-ui-1',slug:'spa-lead-ui',name:'Spa Lead UI',spec:SPEC,seo:{title:'An Nhiên Spa G4 UI',description:'QA',robotsIndex:true},formVersions:{[FORM_ID]:'a'.repeat(64)},cacheScope:{organizationId:ORG_A,pageId:'lp-ui-1',slug:'spa-lead-ui'}}};
   }
   if(rawPath==='/landing-pages/preview-fixture/spa-lead-ui'&&r.method==='GET'){
    return{body:{id:'lp-ui-1',slug:'spa-lead-ui',name:'Spa Lead UI Preview',spec:SPEC,seo:{title:'An Nhiên Spa G4 Preview',description:'QA',robotsIndex:false},formVersions:{[FORM_ID]:'a'.repeat(64)},cacheScope:{organizationId:ORG_A,pageId:'lp-ui-1',slug:'spa-lead-ui'},isPreview:true}};
   }
   if(rawPath==='/landing-pages/public/spa-lead-ui/events'){
    state.eventCalls++;
    return{body:{ok:true}};
   }
   if(rawPath==='/landing-pages/public/spa-lead-ui/lead'&&r.method==='POST'){
    state.leadCalls++;
    if(state.mode==='stale409')return{status:409,body:{code:'LANDING_PAGE_FORM_CHANGED',message:'Trang đã thay đổi. Vui lòng tải lại trang trước khi gửi thông tin.'}};
    if(state.mode==='crm500')return{status:500,body:{message:'CRM tạm thời lỗi 500 — thử lại sau.'}};
    if(state.mode==='rate429')return{status:429,body:{message:'Thông tin vừa được gửi. Vui lòng đợi một lát trước khi gửi lại.'}};
    return{status:201,body:{ok:true,leadId:'lead-ui-1',updated:false,landingPageId:'lp-ui-1'}};
   }
   return{status:404,body:{message:'Unmapped '+rawPath}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g4-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  async function fillAndSubmit(page,needText='Chăm sóc da QA'){
   await page.locator('[data-lp-field-name="name"] input').fill('Khách QA01');
   await page.locator('[data-lp-field-name="phone"] input').fill('0900000001');
   await page.locator('[data-lp-field-name="need"] input').fill(needText);
   await page.getByRole('button',{name:'Gửi thông tin'}).click();
  }

  await context.run('SP1-LEAD04-UI',async()=>{
   emit({type:'case-start',id:'SP1-LEAD04-UI',title:'Form stale 409 LANDING_PAGE_FORM_CHANGED hiện yêu cầu tải lại, không hiện thành công giả',input:{slug:'spa-lead-ui'},layer:'Actual PublicLandingPageClient + LandingPageRenderer in Chromium'});
   let error;state.mode='stale409';state.leadCalls=0;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1280,height:900},locale:'vi-VN'});
   try{
    await page.goto(harness.origin+'/p/spa-lead-ui?organizationId='+ORG_A);
    await page.locator('[data-lp-field-name="name"] input').waitFor();
    await fillAndSubmit(page);
    await page.locator('[data-lp-form-error]').first().waitFor();
    const errText=await page.locator('[data-lp-form-error]').first().innerText();
    const hasFakeThanks=await page.getByText('Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.').count();
    await step('409 hiển thị cảnh báo tải lại, 0 banner cảm ơn giả',{mode:'stale409'},{mentionsReload:true,hasFakeThanks:0,jsErrors:[]},()=>({
     mentionsReload:/tải lại|thay đổi/i.test(errText),
     hasFakeThanks,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'lead04-ui-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-LEAD05-UI',async()=>{
   emit({type:'case-start',id:'SP1-LEAD05-UI',title:'CRM 500 & 429 hiển thị lỗi rõ (role=alert), không hiện Cảm ơn/đã nhận giả',input:{slug:'spa-lead-ui'},layer:'Actual PublicLandingPageClient + LeadFormCard error UI in Chromium'});
   let error;state.mode='crm500';state.leadCalls=0;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1280,height:900},locale:'vi-VN'});
   try{
    await page.goto(harness.origin+'/p/spa-lead-ui?organizationId='+ORG_A);
    await page.locator('[data-lp-field-name="name"] input').waitFor();
    await fillAndSubmit(page);
    await page.locator('[role="alert"][data-lp-form-error]').waitFor();
    const err500=await page.locator('[role="alert"][data-lp-form-error]').innerText();
    const thanksOn500=await page.getByText('Cảm ơn bạn!').count();

    state.mode='rate429';
    await page.getByRole('button',{name:'Gửi thông tin'}).click();
    await page.waitForTimeout(200);
    const err429=await page.locator('[role="alert"][data-lp-form-error]').innerText();
    const thanksOn429=await page.getByText('Cảm ơn bạn!').count();

    await step('Lỗi CRM 500 và 429 đều báo alert trung thực, không báo thành công giả',{modes:['crm500','rate429']},{shows500:true,shows429:true,thanksOn500:0,thanksOn429:0,jsErrors:[]},()=>({
     shows500:/500|lỗi/i.test(err500),
     shows429:/đợi|gửi/i.test(err429),
     thanksOn500,
     thanksOn429,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'lead05-ui-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-LEAD06-UI',async()=>{
   emit({type:'case-start',id:'SP1-LEAD06-UI',title:'Draft preview ghi nhãn Đang xem thử & 0 gọi /lead, /events, provider hay appointment',input:{slug:'spa-lead-ui',isPreview:true},layer:'Actual PublicLandingPageClient preview mode in Chromium'});
   let error;state.mode='ok';state.leadCalls=0;state.eventCalls=0;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1280,height:900},locale:'vi-VN'});
   try{
    await page.goto(harness.origin+'/preview/spa-lead-ui');
    await page.locator('[data-lp-preview-banner]').waitFor();
    await fillAndSubmit(page,'15:00 ngày fixture');
    await page.getByText(/Đang xem thử/i).first().waitFor();
    const previewNotice=await page.getByText(/Đang xem thử/i).first().innerText();
    const hasConfirmedLabel=await page.getByText(/lịch đã xác nhận|CONFIRMED/i).count();
    await step('Preview hiện Đang xem thử, 0 gửi lead/analytics, 0 nhãn lịch đã xác nhận',{need:'15:00 ngày fixture'},{mentionsPreview:true,leadCalls:0,eventCalls:0,hasConfirmedLabel:0,jsErrors:[]},()=>({
     mentionsPreview:/Đang xem thử/i.test(previewNotice),
     leadCalls:state.leadCalls,
     eventCalls:state.eventCalls,
     hasConfirmedLabel,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'lead06-ui-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
