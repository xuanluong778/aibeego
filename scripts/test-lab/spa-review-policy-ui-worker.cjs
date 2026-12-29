const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false,requests=[],unhandled=[];
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

(async()=>{
 try{
  const state={statusMode:'PENDING'};
  const api=async r=>{
   const p=r.path.replace('/api/v1','');
   requests.push({method:r.method,path:p});
   if(p==='/auto-post/facebook/data-deletion/status/QA-code'){
    return state.statusMode==='COMPLETED'
     ?{body:{confirmation_code:'QA-code',status:'COMPLETED',message:'Đã xóa/ẩn danh dữ liệu Facebook Auto Post liên quan.',completed_at:'2026-12-25T07:00:00.000Z',facebook_user_id_masked:'fb_***0077',pages_removed:1,posts_anonymized:2,scheduled_cancelled:1}}
     :{body:{confirmation_code:'QA-code',status:'PENDING',message:'Yêu cầu đang được xử lý.',completed_at:null,facebook_user_id_masked:'fb_***0077'}};
   }
   unhandled.push({method:r.method,path:p});
   return{status:404,body:{message:'Unmapped policy fixture route '+p}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-policy-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  const rootDir=path.resolve(__dirname,'../..');
  const mw=fs.readFileSync(path.join(rootDir,'apps/web/src/middleware.ts'),'utf8');
  const policyRoutes=[
   {route:'/facebook-integration',h1:/Facebook Fanpage integration/i,canonical:'https://aibeego.com/facebook-integration',links:['/privacy','/facebook/data-deletion']},
   {route:'/privacy',h1:/Chính sách bảo mật/i,canonical:'https://aibeego.com/privacy',links:['/']},
   {route:'/terms',h1:/Điều khoản dịch vụ/i,canonical:'https://aibeego.com/terms',links:['/']},
   {route:'/facebook/data-deletion',h1:/Hướng dẫn xóa dữ liệu Facebook/i,canonical:'https://aibeego.com/facebook/data-deletion',links:['/privacy']}
  ];

  await context.run('SP1-FR05-01',async()=>{
   emit({type:'case-start',id:'SP1-FR05-01',title:'Policy public không đổi',input:{routes:policyRoutes.map(r=>r.route),widths:[1440,390,320]},layer:'Actual Next.js public policy/deletion page components in Chromium (unauthenticated) + metadata/middleware baseline check'});
   let error;
   try{
    for(const width of [1440,390,320]){
     const {ctx,page,jsErrors}=await harness.open({viewport:{width,height:900},locale:'vi-VN'});
     try{
      for(const r of policyRoutes){
       await page.goto(harness.origin+r.route);
       await page.locator('h1').first().waitFor();
       const metaAll=await page.evaluate(()=>({meta:window.__qaPolicyMetadata,path:location.pathname,h1:document.querySelector('h1')?.textContent||'',overflow:document.documentElement.scrollWidth>innerWidth+1,hrefs:[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')),textLen:(document.body.innerText||'').trim().length}));
       const key=r.route==='/facebook-integration'?'facebookIntegration':r.route==='/privacy'?'privacy':r.route==='/terms'?'terms':'dataDeletion';
       const canonical=metaAll.meta?.[key]?.alternates?.canonical;
       await step(`Public route ${r.route} không auth/Spa redirect ở ${width}px`,{route:r.route,width,authenticated:false},{path:r.route,h1Match:true,canonical:r.canonical,hasRequiredLinks:true,readable:true,overflow:false,noAuthOrSpaMiddlewareRedirect:true,jsErrors:[]},()=>({
        path:metaAll.path,
        h1Match:r.h1.test(metaAll.h1),
        canonical,
        hasRequiredLinks:r.links.every(l=>metaAll.hrefs.includes(l)),
        readable:metaAll.textLen>200,
        overflow:metaAll.overflow,
        noAuthOrSpaMiddlewareRedirect:!/\/login|\/spa|NextResponse\.redirect/.test(mw),
        jsErrors:[...jsErrors]
       }));
      }
     }finally{await ctx.close();emit({type:'teardown-iteration',status:'PASS',input:{width},expected:{contextClosed:true},actual:{contextClosed:true}});}
    }
   }catch(e){error=e;}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-FR05-02-UI',async()=>{
   emit({type:'case-start',id:'SP1-FR05-02-UI',title:'UI trạng thái xóa dữ liệu /facebook/data-deletion/status/QA-code (PENDING/COMPLETED)',input:{code:'QA-code',modes:['PENDING','COMPLETED']},layer:'Actual FacebookDataDeletionStatusPage TSX in Chromium + status fixture API (zero live Meta/DB writes)'});
   let error;
   const {ctx,page,jsErrors}=await harness.open({viewport:{width:1440,height:900},locale:'en-US'});
   try{
    state.statusMode='PENDING';
    await page.goto(harness.origin+'/facebook/data-deletion/status/QA-code');
    await page.getByText('PENDING',{exact:true}).waitFor();
    const pendingText=await page.evaluate(()=>document.body.innerText);

    state.statusMode='COMPLETED';
    await page.goto(harness.origin+'/facebook/data-deletion/status/QA-code');
    await page.getByText('COMPLETED',{exact:true}).waitFor();
    const completedText=await page.evaluate(()=>document.body.innerText);

    await step('Trang status hiển thị đúng PENDING & COMPLETED cho QA-code, không lộ FB ID thô',{code:'QA-code'},{pendingVisible:true,pendingCodeShown:true,completedVisible:true,maskedUserShown:true,pagesRemovedShown:true,rawIdHidden:true,statusFetches:2,unhandled:[],jsErrors:[]},()=>({
     pendingVisible:pendingText.includes('PENDING'),
     pendingCodeShown:pendingText.includes('QA-code'),
     completedVisible:completedText.includes('COMPLETED'),
     maskedUserShown:completedText.includes('fb_***0077'),
     pagesRemovedShown:completedText.includes('Pages removed: 1'),
     rawIdHidden:!completedText.includes('990000000000077'),
     statusFetches:requests.filter(r=>r.path==='/auto-post/facebook/data-deletion/status/QA-code').length,
     unhandled:[...unhandled],
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;}finally{await ctx.close();fs.writeFileSync(path.join(harness.out,'policy-ui-ledger.json'),JSON.stringify({requests,unhandled},null,2));emit({type:'teardown-iteration',status:'PASS',expected:{contextClosed:true},actual:{contextClosed:true}});}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
