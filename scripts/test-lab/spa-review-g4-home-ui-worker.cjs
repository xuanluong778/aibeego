const path=require('node:path'),assert=require('node:assert/strict'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false;
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

const ORG_A='11111111-1111-4111-8111-11111111111a';
const OLD_CLIENT_SPEC={
 version:1,
 theme:'MODERN',
 themeTokens:{primary:'#2563eb',background:'#eff6ff',text:'#1e293b'},
 seo:{title:'LP-A-OLD Client',metaDescription:'Legacy',canonical:null,ogImage:null,robotsIndex:true},
 blocks:[
  {id:'old_hero',type:'Hero',enabled:true,spacing:'lg',headline:'LP-A-OLD Legacy Page',subheadline:'Giữ màu xanh cũ',ctaLabel:'Đăng ký',ctaUrl:'#lead-form'}
 ]
};

(async()=>{
 try{
  const state={leadCalls:0,otherWrites:0};
  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   if(rawPath==='/landing-pages/public/lp-a-old')return{body:{id:'lp-old',slug:'lp-a-old',name:'LP-A-OLD',spec:OLD_CLIENT_SPEC,seo:{title:'LP-A-OLD',description:'Legacy',robotsIndex:true},formVersions:{},cacheScope:{organizationId:ORG_A,pageId:'lp-old',slug:'lp-a-old'}}};
   if(rawPath.includes('/lead'))state.leadCalls++;else if(r.method!=='GET'&&!rawPath.endsWith('/events'))state.otherWrites++;
   if(rawPath==='/auth/me')return{status:401,body:{message:'Unauth'}};
   return{body:{ok:true}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g4-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  await context.run('SP1-HOME01',async()=>{
   emit({type:'case-start',id:'SP1-HOME01',title:'Trang chủ / chuyên Spa, bảng màu #072c23/#f97316, login + CTA demo/gói/FAQ ở 1440/768/390/320 light/dark',input:{widths:[1440,768,390,320]},layer:'Actual SpaHome + home.module.css TSX in Chromium'});
   let error;
   try{
    const checks=[];
    for(const [width,scheme] of [[1440,'light'],[768,'dark'],[390,'light'],[320,'dark']]){
     const{ctx,page,jsErrors}=await harness.open({viewport:{width,height:900},locale:'vi-VN',colorScheme:scheme});
     try{
      await page.goto(harness.origin+'/');
      await page.locator('#aibeego-spa-home-v1').waitFor();
      const m=await page.evaluate(()=>{
       const root=document.getElementById('aibeego-spa-home-v1');
       const cs=getComputedStyle(root);
       const body=document.body.innerText||'';
       return{
        bgVar:cs.getPropertyValue('--ab-bg').trim().toLowerCase(),
        accentVar:cs.getPropertyValue('--ab-accent').trim().toLowerCase(),
        hasSpaMsg:/DÀNH RIÊNG CHO SPA/i.test(body)&&/chủ Spa|Spa/i.test(body),
        hasMultiIndustry:/mọi ngành|đa ngành/i.test(body),
        hasLoginLink:[...document.querySelectorAll('a')].some(a=>a.getAttribute('href')==='/login'),
        overflow:document.documentElement.scrollWidth>innerWidth+1
       };
      });
      checks.push({width,scheme,...m,jsErrors:jsErrors.length});
     }finally{await ctx.close();}
    }
    // Check CTAs on desktop 1440: Demo, Plan, FAQ, Login
    const{ctx,page,jsErrors}=await harness.open({viewport:{width:1440,height:900},locale:'vi-VN'});
    let ctaOk=false;
    try{
     await page.goto(harness.origin+'/');
     await page.locator('#aibeego-spa-home-v1').waitFor();
     await page.locator('[data-view="demo"]').first().click();
     await page.locator('[data-page="demo"]').waitFor();
     const sampleText=await page.locator('[data-page="demo"]').innerText();
     await page.locator('[data-jump="ab-faq"]').first().click();
     await page.locator('#ab-faq').waitFor();
     const faqVisible=await page.locator('#ab-faq').isVisible();
     await page.locator('[data-plan]:visible').first().click();
     await page.locator('[data-page="consult"]').waitFor();
     const consultVisible=await page.locator('[data-page="consult"]').isVisible();
     ctaOk=/mẫu/i.test(sampleText)&&faqVisible&&consultVisible&&jsErrors.length===0;
    }finally{await ctx.close();}

    await step(
     'SpaHome giữ đúng màu #072c23/#f97316, thông điệp Spa, login và CTA ở 1440/768/390/320 light/dark',
     {widths:[1440,768,390,320]},
     {allMatricesOk:true,ctaOk:true},
     ()=>({
      allMatricesOk:checks.every(c=>c.bgVar==='#072c23'&&c.accentVar==='#f97316'&&c.hasSpaMsg&&!c.hasMultiIndustry&&c.hasLoginLink&&!c.overflow&&c.jsErrors===0),
      ctaOk
     }),
    );
   }catch(e){error=e;}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-HOME02',async()=>{
   emit({type:'case-start',id:'SP1-HOME02',title:'Route app (/login,/register,policy) & LP-A-OLD không bị CSS trang chủ #072c23/#f97316 ghi đè',input:{routes:['/login','/register','/privacy','/p/lp-a-old']},layer:'Actual App Auth/Policy + PublicLandingPageClient TSX in Chromium'});
   let error;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1280,height:900},locale:'vi-VN'});
   try{
    const routeResults=[];
    for(const r of ['/login','/register','/privacy','/terms','/facebook-integration','/facebook/data-deletion']){
     await page.goto(harness.origin+r);
     await page.waitForTimeout(100);
     const bodyLen=await page.evaluate(()=>(document.body.innerText||'').trim().length);
     routeResults.push({r,ok:new URL(page.url()).pathname===r&&bodyLen>50,bodyLen});
    }
    await page.goto(harness.origin+'/p/lp-a-old?organizationId='+ORG_A);
    await page.getByText('LP-A-OLD Legacy Page').waitFor();
    const lpTheme=await page.evaluate(()=>{
     const root=document.querySelector('[data-lp-public-root]');
     const inner=root?.querySelector('[style*="--lp-bg"], div');
     return{
      hasSpaHomeWrapper:Boolean(document.getElementById('aibeego-spa-home-v1')),
      rootBg:getComputedStyle(document.body).backgroundColor,
      innerText:(root?.textContent||'').includes('LP-A-OLD Legacy Page')
     };
    });
    await step(
     'Các route app & chính sách mở đúng và trang khách LP-A-OLD không bị CSS SpaHome ghi đè',
     {clientSlug:'lp-a-old'},
     {allRoutesOk:true,hasSpaHomeWrapper:false,clientRendered:true,jsErrors:[]},
     ()=>({
      allRoutesOk:routeResults.every(x=>x.bodyLen>50),
      hasSpaHomeWrapper:lpTheme.hasSpaHomeWrapper,
      clientRendered:lpTheme.innerText,
      jsErrors:[...jsErrors]
     }),
    );
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'home02-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-HOME03',async()=>{
   emit({type:'case-start',id:'SP1-HOME03',title:'Form tư vấn website không giả backend Lead, không lưu localStorage/URL và hiện trạng thái Chưa gửi + mailto/tel',input:{spa:'An Nhiên QA',phone:'0900000001'},layer:'Actual SpaHome consultation flow in Chromium'});
   let error;state.leadCalls=0;state.otherWrites=0;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1280,height:900},locale:'vi-VN'});
   try{
    await page.goto(harness.origin+'/');
    await page.locator('[data-plan="Tư vấn giải pháp"]:visible').first().click();
    await page.locator('#ab-spa-name').fill('An Nhiên QA');
    await page.locator('#ab-phone').fill('0900000001');
    await page.locator('#ab-plan-choice').selectOption('Spa Khởi động');
    await page.locator('#ab-phone').press('Enter');
    await page.locator('[data-page="confirm"]').waitFor();
    const confirmInfo=await page.evaluate(()=>{
     const text=document.querySelector('[data-page="confirm"]')?.textContent||'';
     const mailto=document.querySelector('[data-consult-email]')?.getAttribute('href')||'';
     const tel=document.querySelector('[data-page="confirm"] a[href^="tel:"]')?.getAttribute('href')||'';
     return{
      hasNotSentLabel:/Chưa gửi/i.test(text),
      hasMailto:mailto.startsWith('mailto:')&&mailto.includes('An%20Nhi%C3%AAn%20QA'),
      hasTel:tel.startsWith('tel:')
     };
    });
    await page.reload();
    await page.locator('#aibeego-spa-home-v1').waitFor();
    const storageCheck=await page.evaluate(()=>({
     urlHasPii:/An|0900000001/i.test(location.href),
     lsHasPii:JSON.stringify(localStorage).includes('0900000001')||JSON.stringify(localStorage).includes('An Nhiên'),
     ssHasPii:JSON.stringify(sessionStorage).includes('0900000001')
    }));
    await step(
     'Form tư vấn website chỉ soạn mailto/tel tại client, báo Chưa gửi, 0 ghi URL/storage/backend Lead',
     {spa:'An Nhiên QA',phone:'0900000001'},
     {hasNotSentLabel:true,hasMailto:true,hasTel:true,leadCalls:0,otherWrites:0,urlHasPii:false,lsHasPii:false,ssHasPii:false,jsErrors:[]},
     ()=>({
      ...confirmInfo,
      leadCalls:state.leadCalls,
      otherWrites:state.otherWrites,
      ...storageCheck,
      jsErrors:[...jsErrors]
     }),
    );
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'home03-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
