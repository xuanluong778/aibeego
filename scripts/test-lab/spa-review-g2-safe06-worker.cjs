const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path'),{context,emit}=require('./events.cjs');
const id=process.argv.find(a=>/^[a-f0-9]{12}$/.test(a));assert(id);
let harness,failed=false,requests=[],unhandled=[];
async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}}

const ORG_A='11111111-1111-4111-8111-11111111111a';
const ORG_B='22222222-2222-4222-8222-22222222222b';
const templatesByOrg={
 [ORG_A]:[{id:'tpl-a-spa',slug:'spa-booking-first',name:'ORG_A_SPA_ONLY_TPL',category:'spa',theme:'MODERN',description:'Mẫu spa riêng của A',tags:['spa'],isSystem:true}],
 [ORG_B]:[{id:'tpl-b-legacy',slug:'course-master',name:'ORG_B_LEGACY_ONLY_TPL',category:'course',theme:'CORPORATE',description:'Mẫu legacy của B',tags:['course'],isSystem:true}]
};
function mkJwt(sub,orgId){
 const p=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub,organizationId:orgId,exp:Math.floor(Date.now()/1000)+900})).toString('base64url')];
 return p.join('.')+'.'+crypto.createHmac('sha256','g2-safe06-fixture-key').update(p.join('.')).digest('base64url');
}
function parseJwtOrg(authHeader){
 if(!authHeader||!authHeader.startsWith('Bearer '))return ORG_A;
 try{const payload=JSON.parse(Buffer.from(authHeader.slice(7).split('.')[1],'base64url').toString('utf8'));return payload.organizationId||ORG_A;}catch{return ORG_A;}
}

(async()=>{
 try{
  const jwtA=mkJwt('user-spa-a',ORG_A),jwtB=mkJwt('user-legacy-b',ORG_B);
  const state={delayOrgAMs:2000,lateOrgAStarted:0,lateOrgAResolved:0,createdPages:{[ORG_A]:[],[ORG_B]:[]},spaByOrg:{[ORG_A]:true,[ORG_B]:false}};
  const users={
   [ORG_A]:{id:'user-spa-a',organizationId:ORG_A,role:'OWNER',name:'Owner A Spa',email:'owner-a@example.test',uiLocale:'vi',permissions:['lead.read','lead.write','settings.manage'],organization:{id:ORG_A,name:'ORG A SPA'}},
   [ORG_B]:{id:'user-legacy-b',organizationId:ORG_B,role:'MARKETING',name:'User B Legacy',email:'user-b@example.test',uiLocale:'vi',permissions:['lead.read','lead.write'],organization:{id:ORG_B,name:'ORG B LEGACY'}}
  };

  const api=async r=>{
   const rawPath=r.path.split('?')[0].replace('/api/v1','');
   const query=r.query instanceof URLSearchParams?r.query:new URLSearchParams();
   const reqOrg=parseJwtOrg(r.headers?.authorization);
   requests.push({method:r.method,path:rawPath,query:Object.fromEntries(query.entries()),reqOrg,at:Date.now()});

   if(rawPath==='/auth/me')return{body:users[reqOrg]};
   if(rawPath==='/billing/subscription')return{body:{hasPlan:true,isExpired:false,subscriptionStatus:'ACTIVE',planCode:'QA_G2',currentPeriodEnd:'2030-01-01T00:00:00Z',plan:{code:'QA_G2',name:'QA Active',durationMonths:1}}};
   if(rawPath==='/billing/entitlements')return{body:{tier:'PRO',features:['content','auto_post','automation','chatbot','crm'],limits:null,monthlyCredits:1000,legacy:true,scheduled:[]}};
   if(rawPath==='/credits/balance')return{body:{balance:1000,available:1000}};
   if(rawPath==='/work-workspaces/inbox')return{body:{unreadCount:0,items:[],invitations:[],nextCursor:null}};
   if(rawPath==='/chatbot-cskh/inbox/unread-summary')return{body:{unreadCount:0,unreadConversationCount:0,items:[]}};
   if(rawPath==='/assistant/sessions')return{body:[]};

   if(rawPath==='/landing-pages/spa-experience'){
    if(reqOrg===ORG_A&&state.delayOrgAMs>0){
     state.lateOrgAStarted++;
     await new Promise(res=>setTimeout(res,state.delayOrgAMs));
     state.lateOrgAResolved++;
    }
    const enabled=Boolean(state.spaByOrg[reqOrg]);
    return{body:{organizationId:reqOrg,spaExperienceEnabled:enabled,defaultCreateMode:enabled?'template':'ai',defaultTemplateCategory:enabled?'spa':'',scope:'landing-pages'}};
   }
   if(rawPath==='/landing-pages/business-profile'){
    return{body:reqOrg===ORG_A?{organizationId:ORG_A,brandName:'Brand A Spa',defaultCta:'CRM_A_ONLY',isEmpty:false}:{organizationId:ORG_B,isEmpty:true}};
   }
   if(rawPath==='/landing-pages/templates'){
    if(reqOrg===ORG_A&&state.delayOrgAMs>0){
     state.lateOrgAStarted++;
     await new Promise(res=>setTimeout(res,state.delayOrgAMs));
     state.lateOrgAResolved++;
    }
    const cat=query.get('category')||'';
    const list=templatesByOrg[reqOrg]||[];
    const filtered=cat?list.filter(t=>t.category===cat):list;
    return{body:{items:filtered,total:filtered.length}};
   }
   if(rawPath.startsWith('/landing-pages/templates/')){
    const slug=decodeURIComponent(rawPath.split('/').at(-1));
    const found=[...templatesByOrg[ORG_A],...templatesByOrg[ORG_B]].find(t=>t.slug===slug)||templatesByOrg[reqOrg][0];
    return{body:{...found,definition:{version:1,theme:found.theme,themeTokens:{primary:'#123a42',background:'#ffffff',text:'#0f172a'},seo:{title:found.name,metaDescription:'',canonical:null,ogImage:null,robotsIndex:true},blocks:[{id:'h1',type:'Hero',enabled:true,spacing:'lg',headline:found.name,subheadline:found.description,ctaLabel:'Gửi',ctaUrl:'#lead-form',imageUrl:null}]}}};
   }
   if(rawPath==='/landing-pages'&&r.method==='POST'){
    const created={id:'lp-'+reqOrg.slice(0,4)+'-'+crypto.randomBytes(3).toString('hex'),orgId:reqOrg,name:r.body?.name,templateSlug:r.body?.templateSlug||null,mode:r.body?.mode||null};
    state.createdPages[reqOrg].push(created);
    return{status:201,body:{id:created.id,name:created.name,slug:created.id}};
   }
   unhandled.push({method:r.method,path:rawPath});
   return{status:501,body:{message:'Unmapped SAFE06 fixture '+rawPath}};
  };

  harness=await require('./spa-review-g0/browser-harness.cjs')({id,buildFile:'spa-review-g2-ui-build.cjs',api});
  if(process.argv.includes('--cleanup-only')){process.exitCode=await harness.cleanup()?0:1;return}

  await context.run('SP1-SAFE06',async()=>{
   emit({type:'case-start',id:'SP1-SAFE06',title:'Đổi tổ chức trong khi dữ liệu cũ đang tải (delay A 2s → chuyển B legacy)',input:{orgA:ORG_A,orgB:ORG_B,delayMs:2000},layer:'Actual AppLayout/useLpSpaExperience/LandingPagesTemplates/LandingPagesCreate TSX in Chromium + AbortController + delay A 2000ms fixture'});
   let error;
   const{ctx,page,jsErrors}=await harness.open({viewport:{width:1440,height:960},locale:'vi-VN'});
   try{
    await ctx.addInitScript(({token})=>{localStorage.setItem('ms_access_token',token);localStorage.setItem('maz.uiLocale','vi')},{token:jwtA});
    page.setDefaultTimeout(15000);

    // Phase 1: open /landing-pages/templates in A (A responses delayed 2000ms), then switch to B before 2s
    const startedPhase1=state.lateOrgAStarted;
    await page.goto(harness.origin+'/landing-pages/templates');
    for(let i=0;i<60&&state.lateOrgAStarted===startedPhase1;i++)await page.waitForTimeout(50);
    assert(state.lateOrgAStarted>startedPhase1,'Phase 1 delayed Org A request should start before org switch');
    await page.evaluate(({tB})=>window.__qaSwitchOrg(tB),{tB:jwtB});
    await page.locator('[data-lp-template-card="course-master"]').waitFor();

    // Wait for delayed Org A responses (2000ms+) to arrive and confirm UI stays Org B
    await page.waitForTimeout(2300);
    const tplDomAfterLate=await page.evaluate(()=>document.body.innerText);
    const tplOrgACards=await page.locator('[data-lp-template-card="spa-booking-first"]').count();

    await step('Hủy/bỏ qua response trễ 2s của A trên Templates; UI giữ Org B & quyền B',{switchTiming:'Org A in-flight -> switch B; check after 2.3s'},{orgBLegacyVisible:true,orgASpaCardCount:0,lateAResponsesIgnored:true,headerShowsOrgB:true,jsErrors:[]},()=>({
     orgBLegacyVisible:tplDomAfterLate.includes('ORG_B_LEGACY_ONLY_TPL'),
     orgASpaCardCount:tplOrgACards,
     lateAResponsesIgnored:state.lateOrgAResolved>=1&&!tplDomAfterLate.includes('ORG_A_SPA_ONLY_TPL'),
     headerShowsOrgB:tplDomAfterLate.includes('ORG B LEGACY')&&!tplDomAfterLate.includes('ORG A SPA'),
     jsErrors:[...jsErrors]
    }));

    // Phase 2: repeat 2s race on /landing-pages/create starting in A -> wait for A delayed fetch to start -> switch to B -> create in B after A settles
    const startedBeforeCreate=state.lateOrgAStarted;
    const lateBeforeCreate=state.lateOrgAResolved;
    await page.evaluate(({tA})=>window.__qaSwitchOrg(tA,'/landing-pages/create'),{tA:jwtA});
    for(let i=0;i<80&&state.lateOrgAStarted===startedBeforeCreate;i++)await page.waitForTimeout(50);
    assert(state.lateOrgAStarted>startedBeforeCreate,'Phase 2 delayed Org A request should start before org switch');
    await page.evaluate(({tB})=>window.__qaSwitchOrg(tB),{tB:jwtB});
    await page.getByRole('heading',{name:'Tạo Landing Page bằng AI'}).waitFor();
    await page.waitForTimeout(2300);
    // Open Blank mode & create a page in ORG_B after delayed A finished arriving
    await page.getByRole('button',{name:/Trang trống/}).click();
    await page.locator('#lp-blank-name').fill('Trang B sau race SAFE06');
    await page.getByRole('button',{name:'Tạo bản nháp → Builder',exact:true}).click();
    await page.waitForURL('**/landing-pages/builder/**');
    const createDomAfterLate=await page.evaluate(()=>document.body.innerText);

    await step('Sau khi response A về, tạo trang ở B chỉ tạo trong Org B, không dùng template/CRM A',{targetOrg:ORG_B,forbiddenOrg:ORG_A},{lateAObserved:true,orgACreated:0,orgBCreated:1,orgBName:'Trang B sau race SAFE06',usedTemplateA:false,orgASpaLeakedInDom:false,unhandled:[],jsErrors:[]},()=>({
     lateAObserved:state.lateOrgAResolved>lateBeforeCreate,
     orgACreated:state.createdPages[ORG_A].length,
     orgBCreated:state.createdPages[ORG_B].length,
     orgBName:state.createdPages[ORG_B][0]?.name||'',
     usedTemplateA:Boolean(state.createdPages[ORG_B][0]?.templateSlug&&state.createdPages[ORG_B][0].templateSlug.includes('spa')),
     orgASpaLeakedInDom:createDomAfterLate.includes('ORG_A_SPA_ONLY_TPL')||createDomAfterLate.includes('CRM_A_ONLY'),
     unhandled:[...unhandled],
     jsErrors:[...jsErrors]
    }));
   }catch(e){error=e;await page.screenshot({path:path.join(harness.out,'safe06-failed.png'),fullPage:true}).catch(()=>{});}finally{await ctx.close();}
   emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.stack});
   if(error)throw error;
  });
 }catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}finally{
  if(harness){const clean=await harness.cleanup();process.exitCode=failed||!clean?1:0;}else process.exitCode=1;
 }
})();
