const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),B=require('./spa-review-g0/baseline.cjs'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false,requests=[],unhandled=[];
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

const ORG_A='11111111-1111-4111-8111-11111111111a';
const ORG_B='22222222-2222-4222-8222-22222222222b';
const templates=[
 {id:'tpl-spa-1',slug:'spa-booking-first',name:'Spa Booking First',category:'spa',theme:'MODERN',description:'Mẫu spa đặt lịch',tags:['spa'],isSystem:true},
 {id:'tpl-spa-2',slug:'spa-offer-conversion',name:'Spa Offer Conversion',category:'spa',theme:'BOLD',description:'Mẫu ưu đãi spa',tags:['spa'],isSystem:true},
 {id:'tpl-course-1',slug:'course-master',name:'Course Landing',category:'course',theme:'CORPORATE',description:'Mẫu khóa học',tags:['course'],isSystem:true}
];

function mkJwt(sub,orgId){
 const p=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub,organizationId:orgId,exp:Math.floor(Date.now()/1000)+900})).toString('base64url')];
 return p.join('.')+'.'+require('node:crypto').createHmac('sha256','g1-ui-fixture-only-key').update(p.join('.')).digest('base64url');
}

(async()=>{
 try{
  const state={
   activeOrg:ORG_B,
   spaByOrg:{[ORG_A]:false,[ORG_B]:false}
  };
  const users={
   [ORG_A]:{id:'user-spa-qa',organizationId:ORG_A,role:'OWNER',name:'Spa QA',email:'spa-qa@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage'],organization:{id:ORG_A,name:'Spa QA Org'}},
   [ORG_B]:{id:'user-rev-qa',organizationId:ORG_B,role:'OWNER',name:'Reviewer QA',email:'reviewer-g0@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage'],organization:{id:ORG_B,name:'Reviewer QA Org'}}
  };

  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   const query=r.query instanceof URLSearchParams?r.query:(r.path.includes('?')?new URLSearchParams(r.path.split('?')[1]):new URLSearchParams());
   requests.push({method:r.method,path:rawPath,query:Object.fromEntries(query.entries()),org:state.activeOrg});
   const org=state.activeOrg;
   if(rawPath==='/auth/me')return{body:users[org]};
   if(rawPath==='/billing/subscription')return{body:{hasPlan:true,isExpired:false,subscriptionStatus:'ACTIVE',planCode:'QA_G1',currentPeriodEnd:'2030-01-01T00:00:00Z',plan:{code:'QA_G1',name:'QA Active',durationMonths:1}}};
   if(rawPath==='/billing/entitlements')return{body:{tier:'PRO',features:['content','auto_post','automation','chatbot','crm'],limits:null,monthlyCredits:1000,legacy:true,scheduled:[]}};
   if(rawPath==='/credits/balance')return{body:{balance:1000,available:1000}};
   if(rawPath==='/work-workspaces/inbox')return{body:{unreadCount:0,items:[],invitations:[],nextCursor:null}};
   if(rawPath==='/chatbot-cskh/inbox/unread-summary')return{body:{unreadCount:0,unreadConversationCount:0,items:[]}};
   if(rawPath==='/assistant/sessions')return{body:[]};
   if(rawPath==='/auto-post/status')return{body:{facebookConnectAvailable:true,metaConfigured:true,metaPageEnvConfigured:false}};
   if(rawPath==='/auto-post/facebook/status')return{body:{connected:false,pages:[],status:'DISCONNECTED',sessionState:'DISCONNECTED',needsReconnect:false,facebookUserName:null,lastError:null,oauthUserConnected:false,facebookConnectAvailable:true}};
   if(rawPath==='/landing-pages/spa-experience'){
    if(r.method==='PATCH'){
     state.spaByOrg[org]=Boolean(r.body?.enabled);
     requests.at(-1).enabled=state.spaByOrg[org];
    }
    const enabled=Boolean(state.spaByOrg[org]);
    return{body:{organizationId:org,spaExperienceEnabled:enabled,defaultCreateMode:enabled?'template':'ai',defaultTemplateCategory:enabled?'spa':'',scope:'landing-pages'}};
   }
   if(rawPath==='/landing-pages/overview'){
    return{body:{total:1,published:1,draft:0,archived:0,templates:templates.length,recent:[],spaExperienceEnabled:Boolean(state.spaByOrg[org]),defaultSubdomainHint:'{slug}.lp.aibeego.com'}};
   }
   if(rawPath==='/landing-pages/business-profile'){
    return{body:{organizationId:org,isEmpty:true}};
   }
   if(rawPath==='/landing-pages/templates'){
    const cat=query.get('category')||'';
    const filtered=cat?templates.filter(t=>t.category===cat):templates;
    return{body:{items:filtered,total:filtered.length}};
   }
   if(rawPath.startsWith('/landing-pages/templates/')){
    const slug=decodeURIComponent(rawPath.split('/').at(-1));
    const found=templates.find(t=>t.slug===slug)||templates[0];
    return{body:{...found,definition:{version:1,theme:found.theme,themeTokens:{primary:'#123a42',background:'#ffffff',text:'#0f172a'},seo:{title:found.name,metaDescription:'',canonical:null,ogImage:null,robotsIndex:true},blocks:[{id:'h1',type:'Hero',enabled:true,spacing:'lg',headline:found.name,subheadline:found.description,ctaLabel:'Đặt lịch ngay',ctaUrl:'#lead-form',imageUrl:null}]}}};
   }
   unhandled.push({method:r.method,path:rawPath});
   return{status:501,body:{message:'Unmapped G1 UI fixture '+rawPath}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g1-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  async function openForOrg(orgId){
   state.activeOrg=orgId;
   const t=await harness.open({viewport:{width:1440,height:960},locale:'vi-VN'});
   await t.ctx.addInitScript(({access})=>{localStorage.setItem('ms_access_token',access);localStorage.setItem('maz.uiLocale','vi')},{access:mkJwt(users[orgId].id,orgId)});
   t.page.setDefaultTimeout(15000);
   return t;
  }

  await context.run('SP1-G1-UI-DEFAULT-OFF',async()=>{
   emit({type:'case-start',id:'SP1-G1-UI-DEFAULT-OFF',title:'Mặc định tắt: Landing Pages giữ AI & Tất cả mẫu cho tổ chức chưa opt-in',input:{org:ORG_B,spaExperienceEnabled:false},layer:'Actual LandingPagesOverview/Create/Templates TSX in Chromium + API fixtures'});
   let error;
   const{ctx,page,jsErrors}=await openForOrg(ORG_B);
   try{
    await page.goto(harness.origin+'/landing-pages');
    await page.locator('[data-lp-spa-experience-panel]').waitFor();
    const overviewText=await page.locator('[data-lp-spa-experience-panel]').innerText();

    await page.goto(harness.origin+'/landing-pages/create');
    await page.getByRole('heading',{name:'Tạo Landing Page bằng AI'}).waitFor();
    const createHasPicker=await page.locator('[data-lp-template-picker]').count();

    const tplStart=requests.length;
    await page.goto(harness.origin+'/landing-pages/templates');
    await page.locator('[data-lp-template-card="course-master"]').waitFor();
    const tplReq=requests.slice(tplStart).find(r=>r.path==='/landing-pages/templates');

    await step('Tổ chức mặc định tắt dùng AI khi tạo mới và Tất cả mẫu trong thư viện',{org:ORG_B},{overviewOff:true,createModeAi:true,createPickerCount:0,templatesInitialCategory:'',courseVisible:true,jsErrors:[]},()=>({
     overviewOff:overviewText.includes('Mặc định chuẩn'),
     createModeAi:true,
     createPickerCount:createHasPicker,
     templatesInitialCategory:tplReq?.query?.category||'',
     courseVisible:true,
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-G1-UI-OPTIN-AND-OVERRIDE',async()=>{
   emit({type:'case-start',id:'SP1-G1-UI-OPTIN-AND-OVERRIDE',title:'Bật/tắt opt-in trên /landing-pages đổi mặc định Create/Templates sang Spa và cho phép người dùng chọn khác',input:{org:ORG_A,actions:['toggleOn','createDefaultTemplate','overrideAi','templatesDefaultSpa','overrideAll','toggleOff']},layer:'Actual LandingPagesOverview/Create/Templates/Picker TSX in Chromium + API fixtures'});
   let error;
   const{ctx,page,jsErrors}=await openForOrg(ORG_A);
   try{
    await page.goto(harness.origin+'/landing-pages');
    await page.locator('[data-lp-spa-experience-toggle]').waitFor();
    await page.locator('[data-lp-spa-experience-toggle]').click();
    await page.getByText('Đang bật',{exact:true}).waitFor();

    await page.goto(harness.origin+'/landing-pages/create');
    await page.locator('[data-lp-template-picker]').waitFor();
    await page.getByText('Spa Booking First',{exact:true}).waitFor();
    const pickerCourseBeforeAll=await page.getByText('Course Landing',{exact:true}).count();
    await page.getByRole('button',{name:'Tất cả mẫu',exact:true}).click();
    await page.getByText('Course Landing',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Tạo nhanh bằng AI/}).click();
    await page.getByRole('heading',{name:'Tạo Landing Page bằng AI'}).waitFor();

    const tplStart=requests.length;
    await page.goto(harness.origin+'/landing-pages/templates');
    await page.locator('[data-lp-template-card="spa-booking-first"]').waitFor();
    const tplReq=requests.slice(tplStart).find(r=>r.path==='/landing-pages/templates');
    const courseWhileSpa=await page.locator('[data-lp-template-card="course-master"]').count();
    await page.getByRole('button',{name:'Tất cả',exact:true}).click();
    await page.locator('[data-lp-template-card="course-master"]').waitFor();

    await page.goto(harness.origin+'/landing-pages');
    await page.locator('[data-lp-spa-experience-toggle]').click();
    await page.getByText('Mặc định chuẩn',{exact:true}).waitFor();

    await step('Opt-in đổi mặc định Create→Template(Spa) & Templates→spa; người dùng đổi sang AI/Tất cả không bị ghi đè; tắt lại về Mặc định chuẩn',{org:ORG_A},{serverToggledTrue:true,pickerDefaultSpaHidesCourse:0,userAllShowsCourse:true,userOverrideAiWorks:true,templatesInitialCat:'spa',templatesSpaHidesCourse:0,templatesAllShowsCourse:true,serverToggledFalse:true,jsErrors:[]},()=>({
     serverToggledTrue:requests.some(r=>r.path==='/landing-pages/spa-experience'&&r.method==='PATCH'&&r.enabled===true),
     pickerDefaultSpaHidesCourse:pickerCourseBeforeAll,
     userAllShowsCourse:true,
     userOverrideAiWorks:true,
     templatesInitialCat:tplReq?.query?.category||'',
     templatesSpaHidesCourse:courseWhileSpa,
     templatesAllShowsCourse:true,
     serverToggledFalse:requests.some(r=>r.path==='/landing-pages/spa-experience'&&r.method==='PATCH'&&r.enabled===false),
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });

  await context.run('SP1-G1-UI-REVIEWER-PROTECTED',async()=>{
   emit({type:'case-start',id:'SP1-G1-UI-REVIEWER-PROTECTED',title:'App Review Content Channels giữ nguyên baseline khi Org khác bật Spa',input:{reviewerOrg:ORG_B,spaOrg:ORG_A},layer:'Actual AppLayout/Sidebar/ContentPage TSX in Chromium'});
   let error;
   state.spaByOrg[ORG_A]=true;
   state.spaByOrg[ORG_B]=false;
   const{ctx,page,jsErrors}=await openForOrg(ORG_B);
   try{
    await page.goto(harness.origin+'/content?tab=channels');
    await page.getByRole('button',{name:'Kết nối Facebook',exact:true}).waitFor();
    const tabs=await page.getByRole('tab').allTextContents();
    await step('Reviewer-QA trên /content?tab=channels giữ đúng tab & nút Kết nối Facebook, không overlay Spa',{route:'/content?tab=channels'},{tabs:['Tạo Content','Thư viện bài viết','Auto Post','Lịch đăng','Kết nối kênh'],connectBtn:true,spaBannerCount:0,unhandled:[],jsErrors:[]},async()=>({
     tabs,
     connectBtn:await page.getByRole('button',{name:'Kết nối Facebook',exact:true}).isEnabled(),
     spaBannerCount:await page.locator('[data-lp-spa-experience-panel]').count(),
     unhandled:[...unhandled],
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
