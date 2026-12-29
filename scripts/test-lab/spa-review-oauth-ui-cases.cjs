const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{context,emit}=require('./events.cjs');
module.exports=async h=>{
 const {harness,fixture,requests,unhandled,step,state,pages}=h;
 const SECRET_RE=/EAAG|enc-|access_token|pageAccessToken|appSecret/i;
 async function authenticated(options){fixture.user.uiLocale='vi';const t=await harness.open({...options,locale:'vi-VN'});await t.ctx.addInitScript(({access})=>{localStorage.setItem('ms_access_token',access);localStorage.setItem('maz.uiLocale','vi')},{access:fixture.loginUiResponse.accessToken});t.page.setDefaultTimeout(15000);return t;}
 async function caseRun(id,title,input,fn){await context.run(id,async()=>{emit({type:'case-start',id,title,input,layer:'Actual AutoPostChannelsPanelReviewer UI in Chromium; API/router fixtures synced to PG16 backend contract'});let error;try{await fn()}catch(e){error=e;}emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});if(error)throw error;});}

 await caseRun('SP1-FR03-02-UI','UI callback oauth_connected mở Page picker đúng tenant, không workflow Spa',{route:'/content?tab=channels&facebook=oauth_connected&mode=oauth'},async()=>{
  state.connected=[];state.pending=true;state.pagesMode='ok';
  const {ctx,page,jsErrors}=await authenticated({viewport:{width:1440,height:960}});
  try{
   await page.goto(harness.origin+'/content?tab=channels&facebook=oauth_connected&mode=oauth');
   await page.getByRole('checkbox').first().waitFor();
   await step('Mở đúng picker trên Content channels cùng tenant Reviewer QA',{url:'/content?tab=channels&facebook=oauth_connected&mode=oauth'},{path:'/content',tab:'channels',pickerCheckboxes:2,tenantVisible:true,noSpaOverlay:true,secretFree:true,jsErrors:[]},async()=>{
    const html=await page.evaluate(()=>document.body.innerText);
    return{path:new URL(page.url()).pathname,tab:new URL(page.url()).searchParams.get('tab'),pickerCheckboxes:await page.getByRole('checkbox').count(),tenantVisible:await page.getByText(fixture.user.organization.name,{exact:true}).isVisible(),noSpaOverlay:!(await page.locator('[data-spa-optin-banner]').count()),secretFree:!SECRET_RE.test(html),jsErrors:[...jsErrors]};
   });
  }finally{await ctx.close();state.connected=[];state.pending=false;state.pagesMode='ok';}
 });

 await caseRun('SP1-FR03-03-UI','UI hiển thị lỗi access_denied và giữ Page đã lưu khi /oauth/pages 500',{scenarios:['facebook=error','oauth/pages HTTP 500 with P1 saved']},async()=>{
  state.connected=[];state.pending=false;state.pagesMode='ok';
  const {ctx,page,jsErrors}=await authenticated({viewport:{width:1440,height:960}});
  try{
   await page.goto(harness.origin+'/content?tab=channels&facebook=error&message=access_denied');
   await page.getByRole('button',{name:'Kết nối Facebook',exact:true}).waitFor();
   const cancelText=await page.evaluate(()=>document.body.innerText);
   // Seed saved P1 + pending OAuth returning HTTP 500 on page list
   state.connected=[pages[0]];state.pending=true;state.pagesMode='error500';
   await page.goto(harness.origin+'/content?tab=channels&facebook=oauth_connected&mode=oauth');
   await page.getByRole('button',{name:'Kết nối lại',exact:true}).first().waitFor();
   await page.getByText(pages[0].pageName,{exact:true}).waitFor();
   const body500=await page.evaluate(()=>document.body.innerText);
   await step('Hủy không nối giả; lỗi 500 page list vẫn giữ nguyên P1 đang kết nối',{cancel:'access_denied',provider500:true},{cancelHasConnectBtn:true,cancelShowsConnectedCount:false,reconnectBtnOn500:true,savedP1PreservedInUi:true,jsErrors:[]},async()=>({
    cancelHasConnectBtn:/Kết nối Facebook/.test(cancelText),
    cancelShowsConnectedCount:/Fanpage đã kết nối|đã kết nối thành công/i.test(cancelText),
    reconnectBtnOn500:await page.getByRole('button',{name:'Kết nối lại',exact:true}).first().isVisible(),
    savedP1PreservedInUi:body500.includes(pages[0].pageName),
    jsErrors:[...jsErrors]
   }));
  }finally{await ctx.close();state.connected=[];state.pending=false;state.pagesMode='ok';}
 });

 await caseRun('SP1-FR04-01-UI','UI hiển thị P1/P2 có avatar khác biệt và trạng thái rỗng khi []',{modes:['two_pages','empty']},async()=>{
  state.connected=[];state.pending=true;state.pagesMode='ok';
  const {ctx,page,jsErrors}=await authenticated({viewport:{width:1440,height:960}});
  try{
   await page.goto(harness.origin+'/content?tab=channels&facebook=oauth_connected&mode=oauth');
   await page.getByRole('checkbox').first().waitFor();
   const twoText=await page.evaluate(()=>document.body.innerText);
   const avatars=await page.locator('ul img').evaluateAll(els=>els.map(e=>e.getAttribute('src')));
   state.pagesMode='empty';
   await page.goto(harness.origin+'/content?tab=channels&facebook=oauth_connected&mode=oauth');
   await page.getByRole('button',{name:'Kết nối lại',exact:true}).first().waitFor();
   const emptyText=await page.evaluate(()=>document.body.innerText);
   await step('Render P1/P2 và empty state rỗng không rò dữ liệu cũ',{expectedPages:2},{hasP1:true,hasP2:true,distinctAvatars:true,emptyCheckboxes:0,emptyHidesOldPages:true,secretFree:true,jsErrors:[]},async()=>({
    hasP1:twoText.includes(pages[0].pageName),hasP2:twoText.includes(pages[1].pageName),
    distinctAvatars:avatars.length===2&&avatars[0]!==avatars[1],
    emptyCheckboxes:await page.getByRole('checkbox').count(),
    emptyHidesOldPages:!emptyText.includes(pages[0].pageName)&&!emptyText.includes(pages[1].pageName),
    secretFree:!SECRET_RE.test(twoText+emptyText),jsErrors:[...jsErrors]
   }));
  }finally{await ctx.close();state.connected=[];state.pending=false;state.pagesMode='ok';}
 });

 await caseRun('SP1-FR04-02-UI','UI chỉ lưu P1 và giữ nguyên trạng thái sau reload',{selected:'P1'},async()=>{
  state.connected=[];state.pending=true;state.pagesMode='ok';
  const {ctx,page,jsErrors}=await authenticated({viewport:{width:1440,height:960}});
  try{
   await page.goto(harness.origin+'/content?tab=channels&facebook=oauth_connected&mode=oauth');
   await page.getByRole('checkbox').nth(0).check();
   await page.getByRole('button',{name:/^Kết nối Fanpage đã chọn \(1\)/}).click();
   await page.getByRole('button',{name:'Ngắt kết nối',exact:true}).first().waitFor();
   await page.reload();
   await page.getByRole('button',{name:'Ngắt kết nối',exact:true}).first().waitFor();
   const afterText=await page.evaluate(()=>document.body.innerText);
   await step('Reload chỉ hiện P1 connected, không gắn P2 hay lộ token',{selectedPage:pages[0].pageId},{disconnectBtns:1,p1Visible:true,p2Visible:false,secretFree:true,jsErrors:[]},async()=>({
    disconnectBtns:await page.getByRole('button',{name:'Ngắt kết nối',exact:true}).count(),
    p1Visible:afterText.includes(pages[0].pageName),p2Visible:afterText.includes(pages[1].pageName),
    secretFree:!SECRET_RE.test(afterText),jsErrors:[...jsErrors]
   }));
  }finally{await ctx.close();state.connected=[];state.pending=false;state.pagesMode='ok';}
 });

 await caseRun('SP1-FR04-03-UI','UI ngắt riêng P1 giữ nguyên P2',{disconnect:pages[0].id},async()=>{
  state.connected=[pages[0],pages[1]];state.pending=false;state.pagesMode='ok';
  const startLen=requests.length;
  const {ctx,page,jsErrors}=await authenticated({viewport:{width:1440,height:960}});
  try{
   await page.goto(harness.origin+'/content?tab=channels');
   await page.getByText(pages[0].pageName,{exact:true}).waitFor();
   await page.getByText(pages[1].pageName,{exact:true}).waitFor();
   await page.getByRole('button',{name:'Ngắt kết nối',exact:true}).first().click();
   await page.waitForFunction(n1=>!document.body.innerText.includes(n1),pages[0].pageName);
   const remainingText=await page.evaluate(()=>document.body.innerText);
   await step('Ngắt riêng P1 khỏi UI, P2 vẫn connected và chỉ gọi DELETE đúng P1',{disconnectId:pages[0].id},{p1Present:false,p2Present:true,deletePaths:['/auto-post/facebook/pages/'+pages[0].id],unhandled:[],jsErrors:[]},async()=>({
    p1Present:remainingText.includes(pages[0].pageName),
    p2Present:remainingText.includes(pages[1].pageName),
    deletePaths:requests.slice(startLen).filter(r=>r.method==='DELETE').map(r=>r.path),
    unhandled:[...unhandled],jsErrors:[...jsErrors]
   }));
  }finally{await ctx.close();state.connected=[];state.pending=false;state.pagesMode='ok';}
 });
 fs.writeFileSync(path.join(harness.out,'oauth-ui-ledger.json'),JSON.stringify({requests,unhandled},null,2));
};
