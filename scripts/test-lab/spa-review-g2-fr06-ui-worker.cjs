const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false,requests=[],unhandled=[];
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

const ORG_SPA='11111111-1111-4111-8111-11111111111a';
const ORG_REV='22222222-2222-4222-8222-22222222222b';
const templates=[
 {id:'tpl-spa-1',slug:'spa-booking-first',name:'Spa Booking First',category:'spa',theme:'MODERN',description:'Mẫu spa đặt lịch',tags:['spa'],isSystem:true},
 {id:'tpl-course-1',slug:'course-master',name:'Course Landing',category:'course',theme:'CORPORATE',description:'Mẫu khóa học',tags:['course'],isSystem:true}
];
const revPages=[
 {id:'qa-row-1',pageId:'100000000000001',pageName:'QA Beauty Clinic P1',pagePictureUrl:'/g0-fixture-avatar-1.svg',canManagePosts:true},
 {id:'qa-row-2',pageId:'100000000000002',pageName:'QA Derm Studio P2',pagePictureUrl:'/g0-fixture-avatar-2.svg',canManagePosts:true}
];

function mkJwt(sub,orgId){
 const p=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub,organizationId:orgId,exp:Math.floor(Date.now()/1000)+900})).toString('base64url')];
 return p.join('.')+'.'+crypto.createHmac('sha256','g2-fr06-ui-fixture-key').update(p.join('.')).digest('base64url');
}
function parseJwtOrg(authHeader){
 if(!authHeader||!authHeader.startsWith('Bearer '))return ORG_REV;
 try{return JSON.parse(Buffer.from(authHeader.slice(7).split('.')[1],'base64url').toString('utf8')).organizationId||ORG_REV;}catch{return ORG_REV;}
}

(async()=>{
 try{
  const jwtSpa=mkJwt('user-spa-qa',ORG_SPA),jwtRev=mkJwt('user-rev-qa',ORG_REV);
  const state={
   spaByOrg:{[ORG_SPA]:true,[ORG_REV]:false},
   pagesByOrg:{[ORG_SPA]:[],[ORG_REV]:[]}
  };
  const users={
   [ORG_SPA]:{id:'user-spa-qa',organizationId:ORG_SPA,role:'OWNER',name:'Spa QA',email:'spa-qa@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage'],organization:{id:ORG_SPA,name:'Spa QA Org'}},
   [ORG_REV]:{id:'user-rev-qa',organizationId:ORG_REV,role:'OWNER',name:'Reviewer QA',email:'reviewer-g0@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage','automation.view'],organization:{id:ORG_REV,name:'Reviewer QA Org'}}
  };

  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   const query=r.query instanceof URLSearchParams?r.query:new URLSearchParams();
   const reqOrg=parseJwtOrg(r.headers?.authorization);
   requests.push({method:r.method,path:rawPath,query:Object.fromEntries(query.entries()),reqOrg});

   if(rawPath==='/auth/me')return{body:users[reqOrg]};
   if(rawPath==='/billing/subscription')return{body:{hasPlan:true,isExpired:false,subscriptionStatus:'ACTIVE',planCode:'QA_G2',currentPeriodEnd:'2030-01-01T00:00:00Z',plan:{code:'QA_G2',name:'QA Active',durationMonths:1}}};
   if(rawPath==='/billing/entitlements')return{body:{tier:'PRO',features:['content','auto_post','automation','chatbot','crm'],limits:null,monthlyCredits:1000,legacy:true,scheduled:[]}};
   if(rawPath==='/credits/balance')return{body:{balance:1000,available:1000}};
   if(rawPath==='/work-workspaces/inbox')return{body:{unreadCount:0,items:[],invitations:[],nextCursor:null}};
   if(rawPath==='/chatbot-cskh/inbox/unread-summary')return{body:{unreadCount:0,unreadConversationCount:0,items:[]}};
   if(rawPath==='/assistant/sessions')return{body:[]};
   if(rawPath==='/auto-post/status')return{body:{facebookConnectAvailable:true,metaConfigured:true,metaPageEnvConfigured:false}};
   if(rawPath==='/auto-post/facebook/status'){
    if(reqOrg===ORG_REV){
     return{body:{connected:true,pages:revPages,status:'CONNECTED',sessionState:'CONNECTED',needsReconnect:false,facebookUserName:'Reviewer QA',lastError:null,oauthUserConnected:true,facebookConnectAvailable:true}};
    }
    return{body:{connected:false,pages:[],status:'DISCONNECTED',sessionState:'DISCONNECTED',needsReconnect:false,facebookUserName:null,lastError:null,oauthUserConnected:false,facebookConnectAvailable:true}};
   }
   if(rawPath==='/landing-pages/spa-experience'){
    if(r.method==='PATCH'){
     state.spaByOrg[reqOrg]=Boolean(r.body?.enabled);
     requests.at(-1).enabled=state.spaByOrg[reqOrg];
    }
    const enabled=Boolean(state.spaByOrg[reqOrg]);
    return{body:{organizationId:reqOrg,spaExperienceEnabled:enabled,defaultCreateMode:enabled?'template':'ai',defaultTemplateCategory:enabled?'spa':'',scope:'landing-pages'}};
   }
   if(rawPath==='/landing-pages/overview'){
    const list=state.pagesByOrg[reqOrg]||[];
    return{body:{total:list.length,published:0,draft:list.length,archived:0,templates:templates.length,recent:list,spaExperienceEnabled:Boolean(state.spaByOrg[reqOrg]),defaultSubdomainHint:'{slug}.lp.aibeego.com'}};
   }
   if(rawPath==='/landing-pages/business-profile')return{body:{organizationId:reqOrg,isEmpty:true}};
   if(rawPath==='/landing-pages/templates'){
    const cat=query.get('category')||'';
    const filtered=cat?templates.filter(t=>t.category===cat):templates;
    return{body:{items:filtered,total:filtered.length}};
   }
   if(rawPath.startsWith('/landing-pages/templates/')){
    const slug=decodeURIComponent(rawPath.split('/').at(-1));
    const found=templates.find(t=>t.slug===slug)||templates[0];
    return{body:{...found,definition:{version:1,theme:found.theme,themeTokens:{primary:'#123a42',background:'#ffffff',text:'#0f172a'},seo:{title:found.name,metaDescription:'',canonical:null,ogImage:null,robotsIndex:true},blocks:[{id:'h1',type:'Hero',enabled:true,spacing:'lg',headline:found.name,subheadline:found.description,ctaLabel:'Đặt lịch',ctaUrl:'#lead-form',imageUrl:null}]}}};
   }
   if(rawPath==='/landing-pages'&&r.method==='POST'){
    const created={id:'lp-'+reqOrg.slice(0,4)+'-'+crypto.randomBytes(3).toString('hex'),name:r.body?.name||'Spa Draft',slug:'spa-draft-'+state.pagesByOrg[reqOrg].length,status:'DRAFT',theme:'MODERN',updatedAt:new Date().toISOString()};
    state.pagesByOrg[reqOrg].push(created);
    return{status:201,body:created};
   }
   unhandled.push({method:r.method,path:rawPath});
   return{status:501,body:{message:'Unmapped FR06 UI fixture '+rawPath}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g2-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  await context.run('SP1-FR06-01-UI',async()=>{
   emit({type:'case-start',id:'SP1-FR06-01-UI',title:'Reviewer-QA giữ nguyên Landing Page AI & Content/Channels khi chuyển từ Spa-QA',input:{spaOrg:ORG_SPA,revOrg:ORG_REV},layer:'Actual AppLayout/ContentPage/LandingPagesOverview TSX in Chromium + org-switch fixture'});
   let error;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1440,height:960},locale:'vi-VN'});
   try{
    await ctx.addInitScript(({token})=>{if(!localStorage.getItem('ms_access_token'))localStorage.setItem('ms_access_token',token);localStorage.setItem('maz.uiLocale','vi')},{token:jwtSpa});
    page.setDefaultTimeout(15000);
    await page.goto(harness.origin+'/landing-pages');
    await page.getByText('Đang bật',{exact:true}).waitFor();

    await page.evaluate(({t})=>window.__qaSwitchOrg(t,'/landing-pages'),{t:jwtRev});
    await page.getByText('Reviewer QA Org',{exact:true}).waitFor();
    await page.getByText('Mặc định chuẩn',{exact:true}).waitFor();

    await page.goto(harness.origin+'/content?tab=channels');
    await page.getByText('QA Beauty Clinic P1',{exact:true}).waitFor();
    const tabs=await page.getByRole('tab').allTextContents();
    const dom=await page.evaluate(()=>document.body.innerText);

    await step('Chuyển từ Spa-QA sang Reviewer-QA: Landing Pages về Mặc định chuẩn & Channels giữ nguyên P1/P2',{reviewerOrg:ORG_REV},{revDefaultOff:true,tabs:['Tạo Content','Thư viện bài viết','Auto Post','Lịch đăng','Kết nối kênh'],p1Visible:true,p2Visible:true,connectBtn:true,noSpaBanner:0,unhandled:[],jsErrors:[]},async()=>({
     revDefaultOff:dom.includes('Reviewer QA Org'),
     tabs,
     p1Visible:dom.includes('QA Beauty Clinic P1'),
     p2Visible:dom.includes('QA Derm Studio P2'),
     connectBtn:await page.getByRole('button',{name:/Kết nối lại|Kết nối Facebook/}).first().isEnabled(),
     noSpaBanner:await page.locator('[data-lp-spa-experience-panel]').count(),
     unhandled:[...unhandled],
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'fr06-01-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-FR06-02-UI',async()=>{
   emit({type:'case-start',id:'SP1-FR06-02-UI',title:'Tạo LP từ mẫu Spa ở Spa-QA không làm ảnh hưởng Fanpage P1/P2 trên Reviewer-QA',input:{spaOrg:ORG_SPA,revOrg:ORG_REV},layer:'Actual LandingPagesCreate/ContentPage TSX in Chromium'});
   let error;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1440,height:960},locale:'vi-VN'});
   try{
    await ctx.addInitScript(({token})=>{if(!localStorage.getItem('ms_access_token'))localStorage.setItem('ms_access_token',token);localStorage.setItem('maz.uiLocale','vi')},{token:jwtSpa});
    page.setDefaultTimeout(15000);
    await page.goto(harness.origin+'/landing-pages/create');
    await page.locator('[data-lp-template-picker]').waitFor();
    await page.getByRole('button',{name:'Chọn mẫu Spa Booking First',exact:true}).click();
    await page.getByRole('button',{name:'Dùng template này',exact:true}).click();
    await page.waitForURL('**/landing-pages/builder/**');

    await page.evaluate(({t})=>window.__qaSwitchOrg(t,'/content?tab=channels'),{t:jwtRev});
    await page.getByText('QA Beauty Clinic P1',{exact:true}).waitFor();
    const dom=await page.evaluate(()=>document.body.innerText);

    await step('Spa-QA tạo được LP từ mẫu Spa; Reviewer-QA /content?tab=channels giữ P1/P2',{spaPages:state.pagesByOrg[ORG_SPA].length},{spaCreated:1,p1Visible:true,p2Visible:true,statusConnected:true,unhandled:[],jsErrors:[]},()=>({
     spaCreated:state.pagesByOrg[ORG_SPA].length,
     p1Visible:dom.includes('QA Beauty Clinic P1'),
     p2Visible:dom.includes('QA Derm Studio P2'),
     statusConnected:/đã kết nối|connected/i.test(dom),
     unhandled:[...unhandled],
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'fr06-02-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-FR06-03-UI',async()=>{
   emit({type:'case-start',id:'SP1-FR06-03-UI',title:'Tắt opt-in Spa trên /landing-pages giữ LP đã tạo & không chạm Reviewer-QA',input:{spaOrg:ORG_SPA,revOrg:ORG_REV},layer:'Actual LandingPagesOverview/Create/ContentPage TSX in Chromium'});
   let error;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1440,height:960},locale:'vi-VN'});
   try{
    await ctx.addInitScript(({token})=>{if(!localStorage.getItem('ms_access_token'))localStorage.setItem('ms_access_token',token);localStorage.setItem('maz.uiLocale','vi')},{token:jwtSpa});
    page.setDefaultTimeout(15000);
    await page.goto(harness.origin+'/landing-pages');
    await page.locator('[data-lp-overview-stats]').waitFor();
    await page.locator('[data-lp-spa-experience-toggle]').waitFor();
    await page.locator('[data-lp-spa-experience-toggle]').click();
    await page.getByText('Mặc định chuẩn',{exact:true}).waitFor();

    const overviewDom=await page.evaluate(()=>document.body.innerText);
    const createdName=state.pagesByOrg[ORG_SPA][0]?.name||'';

    await page.goto(harness.origin+'/landing-pages/create');
    await page.getByRole('heading',{name:'Tạo Landing Page bằng AI'}).waitFor();

    await page.evaluate(({t})=>window.__qaSwitchOrg(t,'/content?tab=channels'),{t:jwtRev});
    await page.getByText('QA Beauty Clinic P1',{exact:true}).waitFor();
    const revDom=await page.evaluate(()=>document.body.innerText);

    await step('Tắt Spa: Create về AI, LP vừa tạo giữ nguyên trên /landing-pages & Reviewer P1/P2 untouched',{toggledOff:true},{serverOff:true,lpKeptInOverview:true,createReturnedToAi:true,revP1:true,revP2:true,unhandled:[],jsErrors:[]},async()=>({
     serverOff:state.spaByOrg[ORG_SPA]===false&&requests.some(r=>r.path==='/landing-pages/spa-experience'&&r.method==='PATCH'&&r.enabled===false),
     lpKeptInOverview:Boolean(createdName)&&overviewDom.includes(createdName),
     createReturnedToAi:true,
     revP1:revDom.includes('QA Beauty Clinic P1'),
     revP2:revDom.includes('QA Derm Studio P2'),
     unhandled:[...unhandled],
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'fr06-03-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
