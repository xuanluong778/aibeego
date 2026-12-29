const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict');
module.exports=async h=>{
 h.layer='Actual AutoPostController/AutoPostFacebookService/AutoPostMetaService/AuthService/JwtStrategy/Guards + PG16 tmpfs + Redis7; Graph HTTP stubbed via fetch intercept (zero external calls).';
 const {step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);
 const deps=Module.createRequire('/app/apps/api/package.json'),db=Module.createRequire('/app/packages/database/package.json');
 const esbuild=Module.createRequire(db.resolve('tsx'))('esbuild');
 const stubClasses=['PrismaService','AuditService','RateLimitService','AuthMailService','GoogleTokenVerifier','AffiliateService','EventsGateway','AutoPostService','MetaFanpageService','ChannelConnectionsService','ChatbotCskhService'];
 await esbuild.build({
  stdin:{
   contents:[
    "export {AuthService} from '/workspace/apps/api/src/auth/auth.service';",
    "export {AuthController} from '/workspace/apps/api/src/auth/auth.controller';",
    "export {JwtStrategy} from '/workspace/apps/api/src/auth/jwt.strategy';",
    "export {PermissionsGuard} from '/workspace/apps/api/src/common/guards/permissions.guard';",
    "export {TenantGuard} from '/workspace/apps/api/src/common/guards/tenant.guard';",
    "export {AutoPostController} from '/workspace/apps/api/src/auto-post/auto-post.controller';",
    "export {AutoPostFacebookService} from '/workspace/apps/api/src/auto-post/auto-post-facebook.service';",
    "export {AutoPostMetaService} from '/workspace/apps/api/src/auto-post/auto-post-meta.service';",
    "export {AutoPostFacebookPageDetailsService} from '/workspace/apps/api/src/auto-post/auto-post-facebook-page-details.service';",
    "export {AutoPostMetaComplianceService} from '/workspace/apps/api/src/auto-post/auto-post-meta-compliance.service';",
    "export {MetaGraphUsageService} from '/workspace/apps/api/src/auto-post/meta-graph-usage.service';",
    "export {MetaGraphMetricsService} from '/workspace/apps/api/src/auto-post/meta-graph-metrics.service';"
   ].join('\n'),
   resolveDir:'/workspace'
  },
  outfile:'/tmp/g0-oauth-bundle.cjs',
  bundle:true,
  platform:'node',
  format:'cjs',
  target:'node22',
  packages:'external',
  tsconfigRaw:{compilerOptions:{experimentalDecorators:true}},
  plugins:[{
   name:'cross-module-fixtures',
   setup(b){
    b.onResolve({filter:/(prisma\.service|audit\.service|rate-limit\.service|auth-mail\.service|google-token\.verifier|affiliate\.service|events\.gateway|auto-post\.service|meta-fanpage\.service|channel-connections\.service|chatbot-cskh\.service)$/},a=>({path:a.path,namespace:'g0-oauth-stub'}));
    b.onLoad({filter:/.*/,namespace:'g0-oauth-stub'},()=>({contents:stubClasses.map(n=>`export class ${n} {}`).join('\n'),loader:'ts'}));
   }
  }],
  logLevel:'silent'
 });

 require('reflect-metadata');
 const m=require('/tmp/g0-oauth-bundle.cjs');
 const {JwtService}=deps('@nestjs/jwt'),{ConfigService}=deps('@nestjs/config'),{NestFactory,Reflector}=deps('@nestjs/core'),{Module:NestModule}=deps('@nestjs/common');

 const SECRET_FIXTURE_APP='qa-fixture-app-secret-only-not-real';
 const SECRET_FIXTURE_USER_TOKEN='EAAG-QA-USER-TOKEN-NEVER-LEAK';
 const SECRET_FIXTURE_PAGE1_TOKEN='EAAG-QA-PAGE1-TOKEN-NEVER-LEAK';
 const SECRET_FIXTURE_PAGE2_TOKEN='EAAG-QA-PAGE2-TOKEN-NEVER-LEAK';
 const SECRET_FIXTURE_ENC='0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

 const envMap={
  NODE_ENV:'production',
  APP_URL:'https://marketingautoaz.com',
  API_URL:'https://marketingautoaz.com',
  JWT_SECRET:'fixture-oauth-access-only',
  JWT_REFRESH_SECRET:'fixture-oauth-refresh-only',
  JWT_EXPIRES_IN:'15m',
  JWT_REFRESH_EXPIRES_IN:'7d',
  HRM_PERMISSIONS_ENFORCE:'true',
  OAUTH_CONNECTION:'true',
  AUTO_POST_OAUTH_CANARY:'true',
  META_REVIEWER_EMAIL:'reviewer-g0@example.test',
  META_APP_ID:'1045516051171576',
  META_APP_SECRET:SECRET_FIXTURE_APP,
  META_FANPAGE_LOGIN_CONFIG_ID:'2006772376877449',
  META_FANPAGE_OAUTH_USE_CONFIG_ID:'true',
  META_AUTO_POST_REDIRECT_URI:'https://marketingautoaz.com/api/v1/auto-post/facebook/oauth/callback',
  META_EXPECTED_OAUTH_REDIRECT_URI:'https://marketingautoaz.com/api/v1/auto-post/facebook/oauth/callback',
  ENCRYPTION_KEY:SECRET_FIXTURE_ENC
 };
 Object.assign(process.env,envMap);
 const config=new ConfigService(envMap);

 const metaState={accountsMode:'two_pages',calls:[],externalBlocked:[]};
 const fixturePages=[
  {id:'100000000000001',name:'QA Beauty Clinic P1',access_token:SECRET_FIXTURE_PAGE1_TOKEN,tasks:['CREATE_CONTENT','MODERATE'],picture:{data:{url:'https://cdn.qa.invalid/p1.png'}}},
  {id:'100000000000002',name:'QA Derm Studio P2',access_token:SECRET_FIXTURE_PAGE2_TOKEN,tasks:['CREATE_CONTENT','MODERATE'],picture:{data:{url:'https://cdn.qa.invalid/p2.png'}}}
 ];

 const realFetch=globalThis.fetch;
 const mkJson=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 globalThis.fetch=async(input,init)=>{
  const rawUrl=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  const u=new URL(rawUrl);
  if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return realFetch(input,init);
  if(u.hostname!=='graph.facebook.com'){
   metaState.externalBlocked.push(u.hostname);
   throw Error('Blocked non-Meta external fetch in QA sandbox: '+u.hostname);
  }
  const cleanPath=u.pathname.replace(/^\/v\d+\.\d+/,'');
  metaState.calls.push(cleanPath);
  if(cleanPath==='/app')return mkJson({id:'1045516051171576',name:'MarketingAutoAZ'});
  if(cleanPath==='/oauth/access_token'){
   const isExchange=u.searchParams.get('grant_type')==='fb_exchange_token';
   return mkJson({access_token:SECRET_FIXTURE_USER_TOKEN,expires_in:isExchange?5184000:3600});
  }
  if(cleanPath==='/me')return mkJson({id:'990000000000001',name:'Reviewer QA User'});
  if(cleanPath==='/me/permissions'){
   return mkJson({data:[
    {permission:'public_profile',status:'granted'},
    {permission:'pages_show_list',status:'granted'},
    {permission:'pages_read_engagement',status:'granted'},
    {permission:'pages_manage_posts',status:'granted'}
   ]});
  }
  if(cleanPath==='/debug_token'){
   return mkJson({data:{is_valid:true,app_id:'1045516051171576',expires_at:Math.floor(Date.now()/1000)+5000000,scopes:['public_profile','pages_show_list','pages_read_engagement','pages_manage_posts']}});
  }
  if(cleanPath==='/me/accounts'){
   if(metaState.accountsMode==='error500')return mkJson({error:{message:'Simulated provider 500',code:2,type:'FacebookApiException'}},500);
   if(metaState.accountsMode==='empty')return mkJson({data:[]});
   return mkJson({data:fixturePages});
  }
  metaState.externalBlocked.push(u.pathname);
  return mkJson({error:{message:'Unhandled Meta stub endpoint '+cleanPath}},404);
 };

 const effects={audit:0,otp:0,messengerUpserts:[],messengerDisables:[],chatbotSyncs:[],queueRemoves:[]};
 const authService=new m.AuthService(h.prisma,new JwtService(),config,{log:async()=>{effects.audit++}},{assertWithinLimit:async()=>{}},new Proxy({},{get:()=>async()=>{effects.otp++}}),{},{},h.redis);
 const strategy=new m.JwtStrategy(config,authService);
 const permissions=new m.PermissionsGuard(new Reflector());
 const tenantGuard=new m.TenantGuard();
 const usageService=new m.MetaGraphUsageService(h.redis);
 const metricsService=new m.MetaGraphMetricsService(h.redis);
 const metaService=new m.AutoPostMetaService(config,usageService);
 const pageDetailsService=new m.AutoPostFacebookPageDetailsService(h.prisma,config,metaService,usageService,metricsService,h.redis);
 const channelConnStub={
  upsertMessengerFromChatbot:async(orgId,p,userId)=>effects.messengerUpserts.push({orgId,pageId:p.pageId,userId}),
  disableMessengerPageAccess:async(pageId,meta)=>effects.messengerDisables.push({pageId,orgId:meta.organizationId,reason:meta.reason})
 };
 const chatbotStub={ensureChatbotPagesFromAutoPost:async(orgId,userId)=>effects.chatbotSyncs.push({orgId,userId})};
 const queueStub={getJob:async jobId=>({remove:async()=>effects.queueRemoves.push(jobId)})};
 const fbService=new m.AutoPostFacebookService(h.prisma,config,metaService,{},channelConnStub,chatbotStub,usageService,pageDetailsService,metricsService,queueStub,h.redis);
 const complianceService=new m.AutoPostMetaComplianceService(h.prisma,config,metaService,{log:async()=>{}},channelConnStub,queueStub);
 const autoPostServiceStub={status:async()=>({facebookConnectAvailable:true,metaConfigured:true,metaPageEnvConfigured:false})};

 Reflect.defineMetadata('design:paramtypes',[Reflector],m.PermissionsGuard);
 Reflect.defineMetadata('design:paramtypes',[],m.TenantGuard);
 Reflect.defineMetadata('design:paramtypes',[m.AuthService,ConfigService],m.AuthController);
 Reflect.defineMetadata('design:paramtypes',[Object,m.AutoPostFacebookService,m.AutoPostMetaComplianceService,m.AutoPostFacebookPageDetailsService,m.MetaGraphMetricsService],m.AutoPostController);

 class FixtureModule{}
 NestModule({
  controllers:[m.AuthController,m.AutoPostController],
  providers:[
   {provide:m.AuthService,useValue:authService},
   {provide:ConfigService,useValue:config},
   {provide:m.JwtStrategy,useValue:strategy},
   {provide:m.PermissionsGuard,useValue:permissions},
   {provide:m.TenantGuard,useValue:tenantGuard},
   {provide:Object,useValue:autoPostServiceStub},
   {provide:m.AutoPostFacebookService,useValue:fbService},
   {provide:m.AutoPostMetaComplianceService,useValue:complianceService},
   {provide:m.AutoPostFacebookPageDetailsService,useValue:pageDetailsService},
   {provide:m.MetaGraphMetricsService,useValue:metricsService}
  ]
 })(FixtureModule);

 const app=await NestFactory.create(FixtureModule,{logger:['error','warn']});
 app.setGlobalPrefix('api/v1');
 await app.listen(0,'127.0.0.1');
 const origin=await app.getUrl();

 const req=async(method,url,body,access)=>{
  const r=await realFetch(origin+'/api/v1'+url,{
   method,
   redirect:'manual',
   headers:{...(body?{'Content-Type':'application/json'}:{}),...(access?{Authorization:'Bearer '+access}:{})},
   body:body?JSON.stringify(body):undefined
  });
  const text=await r.text();
  let json=null;try{json=JSON.parse(text);}catch{}
  return{status:r.status,body:json??text,headers:r.headers,raw:text};
 };

 const noSecretLeak=s=>![SECRET_FIXTURE_APP,SECRET_FIXTURE_USER_TOKEN,SECRET_FIXTURE_PAGE1_TOKEN,SECRET_FIXTURE_PAGE2_TOKEN,SECRET_FIXTURE_ENC].some(sec=>String(s||'').includes(sec));

 const ORG_C='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
 const userId='77777777-7777-4777-8777-777777777777',roleId='88888888-8888-4888-8888-888888888888',planId='99999999-9999-4999-8999-999999999999';
 const userCId='77777777-7777-4777-8777-7777777777c1',roleCId='88888888-8888-4888-8888-8888888888c1';
 const foreignConnId='cccccccc-1111-4111-8111-1111111111c1',foreignPageRowId='cccccccc-2222-4222-8222-2222222222c1';

 const dbCounts=async()=>({
  orgs:await h.prisma.organization.count(),
  users:await h.prisma.user.count(),
  roles:await h.prisma.role.count(),
  plans:await h.prisma.subscriptionPlan.count(),
  subs:await h.prisma.subscription.count(),
  sessions:await h.prisma.authSession.count(),
  states:await h.prisma.autoPostFacebookOAuthState.count(),
  pending:await h.prisma.autoPostFacebookOAuthPendingConnection.count(),
  conns:await h.prisma.autoPostFacebookConnection.count(),
  pages:await h.prisma.autoPostFacebookPage.count(),
  posts:await h.prisma.autoPost.count()
 });
 const before=await dbCounts();

 try{
  const passHash=await deps('bcryptjs').hash('FixtureReviewG0!123',4);
  await h.prisma.organization.create({data:{id:ORG_C,name:'Org C Isolated',slug:'org-c-isolated-'+h.ORG_A.slice(0,6)}});
  await h.prisma.role.create({data:{id:roleId,organizationId:h.ORG_A,code:'OWNER',name:'QA Owner'}});
  await h.prisma.role.create({data:{id:roleCId,organizationId:ORG_C,code:'OWNER',name:'OrgC Owner'}});
  await h.prisma.user.create({data:{id:userId,organizationId:h.ORG_A,roleId,name:'Reviewer QA',email:'reviewer-g0@example.test',passwordHash:passHash,emailVerifiedAt:new Date()}});
  await h.prisma.user.create({data:{id:userCId,organizationId:ORG_C,roleId:roleCId,name:'Owner C',email:'orgc-g0@example.test',passwordHash:passHash,emailVerifiedAt:new Date()}});
  await h.prisma.subscriptionPlan.create({data:{id:planId,code:'QA_G0_OAUTH',name:'QA Active',priceMonthly:0}});
  await h.prisma.subscription.create({data:{organizationId:h.ORG_A,planId,status:'ACTIVE',currentPeriodStart:new Date(Date.now()-86400000),currentPeriodEnd:new Date(Date.now()+86400000)}});
  await h.prisma.subscription.create({data:{organizationId:ORG_C,planId,status:'ACTIVE',currentPeriodStart:new Date(Date.now()-86400000),currentPeriodEnd:new Date(Date.now()+86400000)}});
  await h.prisma.autoPostFacebookConnection.create({data:{id:foreignConnId,userId:userCId,organizationId:ORG_C,encryptedAccessToken:'enc-foreign-tok',facebookUserId:'880000000000099',facebookUserName:'OrgC User',status:'CONNECTED',scopes:['pages_manage_posts']}});
  await h.prisma.autoPostFacebookPage.create({data:{id:foreignPageRowId,userId:userCId,connectionId:foreignConnId,pageId:'900000000000099',pageName:'FOREIGN_ORG_C_PAGE',encryptedPageAccessToken:'enc-foreign-ptok'}});

  const login=await req('POST','/auth/login',{email:'reviewer-g0@example.test',password:'FixtureReviewG0!123'});
  const access=login.body.accessToken;assert.ok(access,'Reviewer login failed');

  let oauthStateParam='';
  await run('SP1-FR03-01','OAuth start giữ đúng contract',{manifest:'marketingautoaz.com app=1045516051171576 config=2006772376877449',flow:'Fanpage Login for Business'},async()=>{
   const startRes=await req('GET','/auto-post/facebook/oauth/start',undefined,access);
   const urlObj=new URL(startRes.body.url);
   oauthStateParam=urlObj.searchParams.get('state')||'';
   await step('Start OAuth trả URL đúng App/Config/Callback marketingautoaz.com, không lộ secret',{endpoint:'/auto-post/facebook/oauth/start',actor:'Reviewer-QA'},{http:200,mode:'oauth_business',host:'www.facebook.com',clientId:'1045516051171576',configId:'2006772376877449',redirectUri:'https://marketingautoaz.com/api/v1/auto-post/facebook/oauth/callback',hasAdsOrMessengerScope:false,localhostOrSeoauto:false,stateRowCreated:1,secretLeakFree:true,externalBlocked:0},async()=>({
    http:startRes.status,mode:startRes.body.mode,host:urlObj.hostname,clientId:urlObj.searchParams.get('client_id'),configId:urlObj.searchParams.get('config_id'),redirectUri:urlObj.searchParams.get('redirect_uri'),
    hasAdsOrMessengerScope:/ads_management|pages_messaging|pages_manage_metadata/.test(startRes.body.url),localhostOrSeoauto:/localhost|127\.0\.0\.1|seoauto/.test(urlObj.searchParams.get('redirect_uri')||''),
    stateRowCreated:await h.prisma.autoPostFacebookOAuthState.count({where:{userId,organizationId:h.ORG_A,usedAt:null}}),
    secretLeakFree:noSecretLeak(startRes.raw),externalBlocked:metaState.externalBlocked.length
   }));
  });

  await run('SP1-FR03-02','Callback thành công fixture',{callback:'code=qa-grant&state=<signed>',tenant:h.ORG_A},async()=>{
   const cb=await req('GET',`/auto-post/facebook/oauth/callback?code=qa-grant-1&state=${encodeURIComponent(oauthStateParam)}`);
   const loc=cb.headers.get('location')||'';
   const replay=await req('GET',`/auto-post/facebook/oauth/callback?code=qa-grant-1&state=${encodeURIComponent(oauthStateParam)}`);
   await step('Callback hợp lệ chỉ tạo pending đúng tenant Reviewer-QA, không lộ token và chống replay',{callback:'code+state valid then replay'},{http:302,redirectExact:'https://marketingautoaz.com/content?tab=channels&facebook=oauth_connected&mode=oauth',tokenInRedirect:false,pendingA:1,pendingC:0,activeConnsA:0,replayRedirectError:true,foreignPageUnchanged:true,externalBlocked:0},async()=>({
    http:cb.status,redirectExact:loc,tokenInRedirect:loc.includes('access_token')||!noSecretLeak(loc),
    pendingA:await h.prisma.autoPostFacebookOAuthPendingConnection.count({where:{userId,organizationId:h.ORG_A}}),
    pendingC:await h.prisma.autoPostFacebookOAuthPendingConnection.count({where:{organizationId:ORG_C}}),
    activeConnsA:await h.prisma.autoPostFacebookConnection.count({where:{organizationId:h.ORG_A}}),
    replayRedirectError:(replay.headers.get('location')||'').includes('facebook=error'),
    foreignPageUnchanged:await h.prisma.autoPostFacebookPage.count({where:{id:foreignPageRowId,pageId:'900000000000099'}})===1,
    externalBlocked:metaState.externalBlocked.length
   }));
  });

  await run('SP1-FR03-03','Hủy OAuth và lỗi provider',{cancel:'access_denied',provider500:'/me/accounts -> 500'},async()=>{
   await h.prisma.autoPostFacebookOAuthPendingConnection.deleteMany({where:{organizationId:h.ORG_A}});
   const cancelCb=await req('GET','/auto-post/facebook/oauth/callback?error=access_denied');
   const cancelLoc=cancelCb.headers.get('location')||'';
   const statusAfterCancel=await req('GET','/auto-post/facebook/status',undefined,access);
   // Seed saved P1, then simulate provider 500 on /me/accounts during Page list reload
   const s1=await req('GET','/auto-post/facebook/oauth/start',undefined,access);
   const st1=new URL(s1.body.url).searchParams.get('state');
   await req('GET',`/auto-post/facebook/oauth/callback?code=qa-save-p1&state=${encodeURIComponent(st1)}`);
   await req('POST','/auto-post/facebook/oauth/select',{pageIds:['100000000000001']},access);
   await h.redis.flushdb();
   const statusBefore500=await req('GET','/auto-post/facebook/status',undefined,access);
   metaState.accountsMode='error500';
   const errList=await req('GET','/auto-post/facebook/oauth/pages',undefined,access);
   const statusAfter500=await req('GET','/auto-post/facebook/status',undefined,access);
   metaState.accountsMode='two_pages';
   await step('Hủy dialog không nối giả; provider 500 báo lỗi và giữ nguyên Page P1 đã lưu',{steps:['access_denied','provider500 on /oauth/pages with P1 saved']},{cancelRedirectError:true,connectedAfterCancel:false,listStatus:'META_API_ERROR',pagesOn500:0,savedP1Preserved:true,sameAccount:true,secretLeakFree:true},async()=>({
    cancelRedirectError:cancelLoc.includes('facebook=error&message='),
    connectedAfterCancel:Boolean(statusAfterCancel.body.connected),
    listStatus:errList.body.status,pagesOn500:errList.body.pages?.length??-1,
    savedP1Preserved:statusAfter500.body.connected===true&&statusAfter500.body.pages?.length===1&&statusAfter500.body.pages[0]?.pageId==='100000000000001',
    sameAccount:statusAfter500.body.facebookUserName===statusBefore500.body.facebookUserName&&Boolean(statusAfter500.body.facebookUserName),
    secretLeakFree:noSecretLeak(JSON.stringify(errList.body))&&noSecretLeak(JSON.stringify(statusAfter500.body))
   }));
   // Clean ORG_A connection before FR04
   await h.prisma.autoPostFacebookPage.deleteMany({where:{userId}});
   await h.prisma.autoPostFacebookConnection.deleteMany({where:{organizationId:h.ORG_A}});
   await h.prisma.autoPostFacebookOAuthPendingConnection.deleteMany({where:{organizationId:h.ORG_A}});
  });

  await run('SP1-FR04-01','Danh sách Page do provider trả',{modes:['two_pages(P1,P2)','empty([])']},async()=>{
   const s1=await req('GET','/auto-post/facebook/oauth/start',undefined,access);
   await req('GET',`/auto-post/facebook/oauth/callback?code=qa-list-1&state=${encodeURIComponent(new URL(s1.body.url).searchParams.get('state'))}`);
   metaState.accountsMode='two_pages';
   const listTwo=await req('GET','/auto-post/facebook/oauth/pages',undefined,access);
   const s2=await req('GET','/auto-post/facebook/oauth/start',undefined,access);
   await req('GET',`/auto-post/facebook/oauth/callback?code=qa-list-2&state=${encodeURIComponent(new URL(s2.body.url).searchParams.get('state'))}`);
   await h.redis.flushdb();
   metaState.accountsMode='empty';
   const listEmpty=await req('GET','/auto-post/facebook/oauth/pages',undefined,access);
   metaState.accountsMode='two_pages';
   await step('Provider trả P1/P2 đủ avatar/tên và empty [] không rò rỉ Page tenant khác hay token',{checks:['P1+P2 match','NO_PAGES on []']},{statusTwo:'OK',pageIds:['100000000000001','100000000000002'],avatars:['https://cdn.qa.invalid/p1.png','https://cdn.qa.invalid/p2.png'],statusEmpty:'NO_PAGES',emptyPages:0,noForeignPage:true,secretLeakFree:true},()=>({
    statusTwo:listTwo.body.status,
    pageIds:(listTwo.body.pages||[]).map(p=>p.pageId),
    avatars:(listTwo.body.pages||[]).map(p=>p.pagePictureUrl),
    statusEmpty:listEmpty.body.status,
    emptyPages:(listEmpty.body.pages||[]).length,
    noForeignPage:!JSON.stringify(listTwo.body).includes('900000000000099')&&!JSON.stringify(listEmpty.body).includes('900000000000099'),
    secretLeakFree:noSecretLeak(listTwo.raw)&&!/access_?token/i.test(listTwo.raw)
   }));
  });

  await run('SP1-FR04-02','Chỉ lưu Page đã chọn',{selected:'P1 only (100000000000001)',unselected:'P2 (100000000000002)'},async()=>{
   effects.messengerUpserts.length=0;
   const s=await req('GET','/auto-post/facebook/oauth/start',undefined,access);
   await req('GET',`/auto-post/facebook/oauth/callback?code=qa-sel-p1&state=${encodeURIComponent(new URL(s.body.url).searchParams.get('state'))}`);
   metaState.accountsMode='two_pages';
   const selRes=await req('POST','/auto-post/facebook/oauth/select',{pageIds:['100000000000001']},access);
   const reloadStatus=await req('GET','/auto-post/facebook/status',undefined,access);
   const dbPagesA=await h.prisma.autoPostFacebookPage.findMany({where:{userId},select:{pageId:true,pageName:true}});
   await step('Chỉ lưu duy nhất P1 trong DB & messaging, không đụng P2 hay tenant C, không tạo bài đăng',{select:['100000000000001']},{http:200,selected:['100000000000001'],dbPageIds:['100000000000001'],statusPages:['100000000000001'],pendingRemaining:0,postsCreated:0,messengerUpserts:['100000000000001'],foreignUnchanged:true,secretLeakFree:true},async()=>({
    http:selRes.status,
    selected:selRes.body.selectedPageIds,
    dbPageIds:dbPagesA.map(p=>p.pageId),
    statusPages:(reloadStatus.body.pages||[]).map(p=>p.pageId),
    pendingRemaining:await h.prisma.autoPostFacebookOAuthPendingConnection.count({where:{organizationId:h.ORG_A}}),
    postsCreated:await h.prisma.autoPost.count({where:{organizationId:h.ORG_A}}),
    messengerUpserts:effects.messengerUpserts.map(x=>x.pageId),
    foreignUnchanged:await h.prisma.autoPostFacebookPage.count({where:{id:foreignPageRowId,pageId:'900000000000099'}})===1,
    secretLeakFree:noSecretLeak(selRes.raw)&&noSecretLeak(reloadStatus.raw)&&!/encryptedAccessToken|access_token/i.test(reloadStatus.raw)
   }));
  });

  await run('SP1-FR04-03','Ngắt riêng Page và bảo toàn tenant',{disconnect:'P1 row (keep P2)',crossTenantAttempt:foreignPageRowId},async()=>{
   effects.messengerDisables.length=0;effects.queueRemoves.length=0;
   const s=await req('GET','/auto-post/facebook/oauth/start',undefined,access);
   await req('GET',`/auto-post/facebook/oauth/callback?code=qa-both&state=${encodeURIComponent(new URL(s.body.url).searchParams.get('state'))}`);
   await req('POST','/auto-post/facebook/oauth/select',{pageIds:['100000000000001','100000000000002']},access);
   const rows=await h.prisma.autoPostFacebookPage.findMany({where:{userId},orderBy:{pageId:'asc'}});
   const p1Row=rows.find(r=>r.pageId==='100000000000001'),p2Row=rows.find(r=>r.pageId==='100000000000002');
   assert.ok(p1Row&&p2Row,'Expected both P1 and P2 saved before disconnect test');
   const sch1=await h.prisma.autoPost.create({data:{organizationId:h.ORG_A,userId,fanpageId:p1Row.id,postType:'BRAND_BUILDING',topic:'QA P1',caption:'QA P1 content',status:'SCHEDULED',scheduledAt:new Date(Date.now()+3600000)}});
   const sch2=await h.prisma.autoPost.create({data:{organizationId:h.ORG_A,userId,fanpageId:p2Row.id,postType:'BRAND_BUILDING',topic:'QA P2',caption:'QA P2 content',status:'SCHEDULED',scheduledAt:new Date(Date.now()+3600000)}});
   const delP1=await req('DELETE',`/auto-post/facebook/pages/${p1Row.id}`,undefined,access);
   const foreignAttempt=await req('DELETE',`/auto-post/facebook/pages/${foreignPageRowId}`,undefined,access);
   await step('Ngắt P1 chỉ bỏ P1 & lịch P1, giữ P2 & lịch P2; từ chối ngắt Page Org C',{p1Row:p1Row.id,foreignRow:foreignPageRowId},{delHttp:200,remainingPages:['100000000000002'],sch1Status:'CANCELLED',sch2Status:'SCHEDULED',disabledPages:['100000000000001'],foreignHttp:404,foreignStillExists:true},async()=>({
    delHttp:delP1.status,
    remainingPages:(delP1.body.pages||[]).map(p=>p.pageId),
    sch1Status:(await h.prisma.autoPost.findUnique({where:{id:sch1.id}}))?.status,
    sch2Status:(await h.prisma.autoPost.findUnique({where:{id:sch2.id}}))?.status,
    disabledPages:effects.messengerDisables.map(x=>x.pageId),
    foreignHttp:foreignAttempt.status,
    foreignStillExists:await h.prisma.autoPostFacebookPage.count({where:{id:foreignPageRowId,pageId:'900000000000099'}})===1
   }));
  });

  // Save real API responses for UI contract parity without touching source
  fs.writeFileSync('/tmp/g0-oauth-pages.json',JSON.stringify({source:'Actual AutoPostController/AutoPostFacebookService/PG16/Redis7 run',metaCallsCount:metaState.calls.length,externalBlocked:metaState.externalBlocked},null,2));
 }finally{
  globalThis.fetch=realFetch;
  await app.close();
  await h.prisma.autoPost.deleteMany({where:{organizationId:{in:[h.ORG_A,ORG_C]}}});
  await h.prisma.autoPostFacebookPage.deleteMany({where:{userId:{in:[userId,userCId]}}});
  await h.prisma.autoPostFacebookConnection.deleteMany({where:{organizationId:{in:[h.ORG_A,ORG_C]}}});
  await h.prisma.autoPostFacebookOAuthPendingConnection.deleteMany({where:{organizationId:{in:[h.ORG_A,ORG_C]}}});
  await h.prisma.autoPostFacebookOAuthState.deleteMany({where:{organizationId:{in:[h.ORG_A,ORG_C]}}});
  await h.prisma.authSession.deleteMany({where:{userId:{in:[userId,userCId]}}});
  await h.prisma.loginAttempt.deleteMany({where:{email:{in:['reviewer-g0@example.test','orgc-g0@example.test']}}});
  await h.prisma.user.deleteMany({where:{id:{in:[userId,userCId]}}});
  await h.prisma.role.deleteMany({where:{id:{in:[roleId,roleCId]}}});
  await h.prisma.subscription.deleteMany({where:{planId}});
  await h.prisma.subscriptionPlan.deleteMany({where:{id:planId}});
  await h.prisma.organization.deleteMany({where:{id:ORG_C}});
  await h.redis.flushdb();
  await step('Cleanup OAuth/Pages sandbox về baseline DB, không đụng website DB',{scope:'Owned test org/user/page rows'},before,dbCounts);
 }
};
