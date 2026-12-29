const Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{isDeepStrictEqual:eq}=require('node:util');
module.exports=async h=>{
 h.layer='Actual LandingPagesController/Service + AutoPostController/AutoPostFacebookService + AuthService/JwtStrategy/Guards + PG16 tmpfs + Redis7; zero external HTTP calls.';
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
  outfile:'/tmp/g2-fr06-oauth-bundle.cjs',
  bundle:true,
  platform:'node',
  format:'cjs',
  target:'node22',
  packages:'external',
  tsconfigRaw:{compilerOptions:{experimentalDecorators:true}},
  plugins:[{
   name:'cross-module-fixtures',
   setup(b){
    b.onResolve({filter:/(prisma\.service|audit\.service|rate-limit\.service|auth-mail\.service|google-token\.verifier|affiliate\.service|events\.gateway|auto-post\.service|meta-fanpage\.service|channel-connections\.service|chatbot-cskh\.service)$/},a=>({path:a.path,namespace:'g2-fr06-stub'}));
    b.onLoad({filter:/.*/,namespace:'g2-fr06-stub'},()=>({contents:stubClasses.map(n=>`export class ${n} {}`).join('\n'),loader:'ts'}));
   }
  }],
  logLevel:'silent'
 });

 require('reflect-metadata');
 const m=require('/tmp/g2-fr06-oauth-bundle.cjs');
 const {JwtService}=deps('@nestjs/jwt'),{ConfigService}=deps('@nestjs/config'),{NestFactory,Reflector}=deps('@nestjs/core'),{Module:NestModule}=deps('@nestjs/common');

 const SECRET_FIXTURE_APP='qa-g2-app-secret-only-not-real';
 const SECRET_FIXTURE_USER='EAAG-G2-USER-TOKEN-NEVER-LEAK';
 const SECRET_FIXTURE_P1='EAAG-G2-P1-TOKEN-NEVER-LEAK';
 const SECRET_FIXTURE_P2='EAAG-G2-P2-TOKEN-NEVER-LEAK';
 const SECRET_FIXTURE_ENC='0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

 const envMap={
  NODE_ENV:'production',
  APP_URL:'https://marketingautoaz.com',
  API_URL:'https://marketingautoaz.com',
  JWT_SECRET:'fixture-g2-access-only',
  JWT_REFRESH_SECRET:'fixture-g2-refresh-only',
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

 const externalCalls=[];
 const realFetch=globalThis.fetch;
 globalThis.fetch=async(input,init)=>{
  const rawUrl=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  const u=new URL(rawUrl);
  if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return realFetch(input,init);
  externalCalls.push(u.href);
  throw Error('Blocked external HTTP call in G2 FR06 sandbox: '+u.hostname);
 };

 const jwtSvc=new JwtService();
 const authService=new m.AuthService(h.prisma,jwtSvc,config,{log:async()=>{}},{assertWithinLimit:async()=>{}},new Proxy({},{get:()=>async()=>{}}),{},{},h.redis);
 const strategy=new m.JwtStrategy(config,authService);
 const permissions=new m.PermissionsGuard(new Reflector());
 const tenantGuard=new m.TenantGuard();
 const usageService=new m.MetaGraphUsageService(h.redis);
 const metricsService=new m.MetaGraphMetricsService(h.redis);
 const metaService=new m.AutoPostMetaService(config,usageService);
 const pageDetailsService=new m.AutoPostFacebookPageDetailsService(h.prisma,config,metaService,usageService,metricsService,h.redis);
 const channelConnStub={upsertMessengerFromChatbot:async()=>{},disableMessengerPageAccess:async()=>{}};
 const fbService=new m.AutoPostFacebookService(h.prisma,config,metaService,{},channelConnStub,{ensureChatbotPagesFromAutoPost:async()=>{}},usageService,pageDetailsService,metricsService,{getJob:async()=>null},h.redis);
 const complianceService=new m.AutoPostMetaComplianceService(h.prisma,config,metaService,{log:async()=>{}},channelConnStub,{getJob:async()=>null});
 const autoPostServiceStub={status:async()=>({facebookConnectAvailable:true,metaConfigured:true,metaPageEnvConfigured:false})};

 Reflect.defineMetadata('design:paramtypes',[Reflector],m.PermissionsGuard);
 Reflect.defineMetadata('design:paramtypes',[],m.TenantGuard);
 Reflect.defineMetadata('design:paramtypes',[m.AuthService,ConfigService],m.AuthController);
 Reflect.defineMetadata('design:paramtypes',[Object,m.AutoPostFacebookService,m.AutoPostMetaComplianceService,m.AutoPostFacebookPageDetailsService,m.MetaGraphMetricsService],m.AutoPostController);

 class OAuthFixtureModule{}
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
 })(OAuthFixtureModule);

 const oauthApp=await NestFactory.create(OAuthFixtureModule,{logger:['error','warn']});
 oauthApp.setGlobalPrefix('api/v1');
 await oauthApp.listen(0,'127.0.0.1');
 const oauthOrigin=await oauthApp.getUrl();

 const oauthReq=async(method,url,body,access)=>{
  const r=await realFetch(oauthOrigin+'/api/v1'+url,{
   method,
   headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...(access?{Authorization:'Bearer '+access}:{})},
   body:body?JSON.stringify(body):undefined
  });
  const txt=await r.text();
  let json=txt;try{json=txt?JSON.parse(txt):null}catch{}
  return{status:r.status,body:json};
 };

 const enc=plain=>{
  const key=crypto.scryptSync(SECRET_FIXTURE_ENC,'marketingspa-integration-v1',32);
  const iv=crypto.randomBytes(16);
  const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
  const encBuf=Buffer.concat([cipher.update(plain,'utf8'),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),encBuf]).toString('base64');
 };

 const passHash=await deps('bcryptjs').hash('FixtureReviewG0!123',4);
 const roleBId='88888888-8888-4888-8888-8888888888b2',planId='99999999-9999-4999-8999-9999999999f6';

 const cleanupFb=async()=>{
  await h.prisma.autoPostFacebookPage.deleteMany();
  await h.prisma.autoPostFacebookConnection.deleteMany();
  await h.prisma.authSession.deleteMany();
  await h.prisma.subscription.deleteMany();
  await h.prisma.subscriptionPlan.deleteMany();
  await h.prisma.user.deleteMany();
  await h.prisma.role.deleteMany();
  await h.prisma.organization.update({where:{id:h.ORG_A},data:{lpSpaExperienceEnabled:false}});
  await h.prisma.organization.update({where:{id:h.ORG_B},data:{lpSpaExperienceEnabled:false}});
 };

 const seedReviewerConnected=async()=>{
  await cleanupFb();
  await h.prisma.role.create({data:{id:roleBId,organizationId:h.ORG_B,code:'OWNER',name:'Reviewer Owner'}});
  await h.prisma.user.create({data:{id:h.USER_B,organizationId:h.ORG_B,roleId:roleBId,name:'Reviewer QA',email:'reviewer-g2-fr06@example.test',passwordHash:passHash,emailVerifiedAt:new Date()}});
  await h.prisma.subscriptionPlan.create({data:{id:planId,code:'QA_G2_FR06',name:'QA Active',priceMonthly:0}});
  await h.prisma.subscription.create({data:{organizationId:h.ORG_B,planId,status:'ACTIVE',currentPeriodStart:new Date(Date.now()-86400000),currentPeriodEnd:new Date(Date.now()+86400000)}});
  const conn=await h.prisma.autoPostFacebookConnection.create({
   data:{
    userId:h.USER_B,
    organizationId:h.ORG_B,
    encryptedAccessToken:enc(SECRET_FIXTURE_USER),
    facebookUserId:'990000000000001',
    facebookUserName:'Reviewer QA',
    status:'CONNECTED',
    scopes:['public_profile','pages_show_list','pages_read_engagement','pages_manage_posts'],
    tokenExpiresAt:new Date(Date.now()+86400000*30)
   }
  });
  const p1=await h.prisma.autoPostFacebookPage.create({
   data:{userId:h.USER_B,connectionId:conn.id,pageId:'100000000000001',pageName:'QA Beauty Clinic P1',pagePictureUrl:'https://cdn.qa.invalid/p1.png',encryptedPageAccessToken:enc(SECRET_FIXTURE_P1)}
  });
  const p2=await h.prisma.autoPostFacebookPage.create({
   data:{userId:h.USER_B,connectionId:conn.id,pageId:'100000000000002',pageName:'QA Derm Studio P2',pagePictureUrl:'https://cdn.qa.invalid/p2.png',encryptedPageAccessToken:enc(SECRET_FIXTURE_P2)}
  });
  const login=await oauthReq('POST','/auth/login',{email:'reviewer-g2-fr06@example.test',password:'FixtureReviewG0!123'});
  assert.equal(login.status,201,'Reviewer login failed: '+JSON.stringify(login.body));
  const tokenB=login.body.accessToken;
  return{conn,p1,p2,tokenB};
 };

 try{
  await run('SP1-FR06-01','Tách biệt Reviewer-QA (ORG_B) và Spa-QA (ORG_A): bật Spa ở A không làm đổi cờ/status của Reviewer',{reviewerOrg:h.ORG_B,spaOrg:h.ORG_A},async()=>{
   try{
    externalCalls.length=0;
    const{tokenB}=await seedReviewerConnected();
    const revExpBefore=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_B_OWNER'});
    const fbBefore=await oauthReq('GET','/auto-post/facebook/status',undefined,tokenB);
    const optInA=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
    const revExpAfter=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_B_OWNER'});
    const fbAfter=await oauthReq('GET','/auto-post/facebook/status',undefined,tokenB);

    await step('Reviewer-QA giữ lpSpaExperienceEnabled=false & OAuth P1/P2 CONNECTED; 0 external call',{spaOptInA:optInA.body.spaExperienceEnabled},{aEnabled:true,revOffBefore:true,revOffAfter:true,revCreateAi:true,fbHttp:200,fbConnected:true,pageIds:['100000000000001','100000000000002'],fbIdentical:true,externalCalls:0},()=>({
     aEnabled:optInA.status===200&&optInA.body.spaExperienceEnabled===true&&optInA.body.defaultTemplateCategory==='spa',
     revOffBefore:revExpBefore.body.spaExperienceEnabled===false,
     revOffAfter:revExpAfter.body.spaExperienceEnabled===false&&revExpAfter.body.defaultTemplateCategory==='',
     revCreateAi:revExpAfter.body.defaultCreateMode==='ai',
     fbHttp:fbAfter.status,
     fbConnected:fbAfter.body?.connected===true&&fbAfter.body?.status==='CONNECTED',
     pageIds:(fbAfter.body?.pages||[]).map(p=>p.pageId).sort(),
     fbIdentical:eq(fbBefore.body,fbAfter.body),
     externalCalls:externalCalls.length
    }));
   }finally{await cleanupFb();}
  });

  await run('SP1-FR06-02','Thao tác tạo/publish/lead Spa ở ORG_A không ảnh hưởng kết nối Page P1/P2 của Reviewer-QA',{spaOrg:h.ORG_A,reviewerOrg:h.ORG_B},async()=>{
   try{
    externalCalls.length=0;
    const{tokenB}=await seedReviewerConnected();
    await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
    const dbConnBefore=await h.prisma.autoPostFacebookConnection.findMany({orderBy:{id:'asc'}});
    const dbPagesBefore=await h.prisma.autoPostFacebookPage.findMany({orderBy:{pageId:'asc'}});
    const fbBefore=await oauthReq('GET','/auto-post/facebook/status',undefined,tokenB);

    const spaPage=await h.createAndSave('ORG_A_OWNER','Spa Experience LP',false,'spa-qa-fr06');
    const pub=await h.httpReq('POST',`/landing-pages/${spaPage.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:1}});
    assert.equal(pub.status,201);
    const pubRead=await h.httpReq('GET',`/landing-pages/public/${spaPage.slug}?organizationId=${h.ORG_A}`);
    const leadRes=await h.httpReq('POST',`/landing-pages/public/${spaPage.slug}/lead?organizationId=${h.ORG_A}`,{body:{blockId:'p0_form',formVersion:pubRead.body.formVersions.p0_form,fields:{name:'Khách Spa FR06',phone:'0900000602'}}});

    const dbConnAfter=await h.prisma.autoPostFacebookConnection.findMany({orderBy:{id:'asc'}});
    const dbPagesAfter=await h.prisma.autoPostFacebookPage.findMany({orderBy:{pageId:'asc'}});
    const fbAfter=await oauthReq('GET','/auto-post/facebook/status',undefined,tokenB);

    await step('Reviewer P1/P2 DB + status giữ nguyên 100% sau publish/lead Spa ở ORG_A',{spaPageId:spaPage.id,leadStatus:leadRes.status},{leadCreatedA:201,leadsInA:1,leadsInB:0,dbConnIdentical:true,dbPagesIdentical:true,fbStatusIdentical:true,externalCalls:0},async()=>({
     leadCreatedA:leadRes.status,
     leadsInA:await h.prisma.lead.count({where:{organizationId:h.ORG_A}}),
     leadsInB:await h.prisma.lead.count({where:{organizationId:h.ORG_B}}),
     dbConnIdentical:eq(dbConnBefore,dbConnAfter),
     dbPagesIdentical:eq(dbPagesBefore,dbPagesAfter),
     fbStatusIdentical:eq(fbBefore.body,fbAfter.body),
     externalCalls:externalCalls.length
    }));
   }finally{await cleanupFb();}
  });

  await run('SP1-FR06-03','Rollback tắt trải nghiệm Spa ở ORG_A giữ nguyên LP & lead vừa tạo và không chạm Reviewer-QA',{spaOrg:h.ORG_A,reviewerOrg:h.ORG_B},async()=>{
   try{
    externalCalls.length=0;
    const{tokenB}=await seedReviewerConnected();
    await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
    const spaPage=await h.createAndSave('ORG_A_OWNER','Spa Before Rollback',false,'spa-rollback-fr06');
    const pub=await h.httpReq('POST',`/landing-pages/${spaPage.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:1}});
    assert.equal(pub.status,201);
    const pubRead=await h.httpReq('GET',`/landing-pages/public/${spaPage.slug}?organizationId=${h.ORG_A}`);
    const leadRes=await h.httpReq('POST',`/landing-pages/public/${spaPage.slug}/lead?organizationId=${h.ORG_A}`,{body:{blockId:'p0_form',formVersion:pubRead.body.formVersions.p0_form,fields:{name:'Lead Trước Rollback',phone:'0900000603'}}});
    assert.equal(leadRes.status,201);
    const fbBeforeRollback=await oauthReq('GET','/auto-post/facebook/status',undefined,tokenB);

    const rollback=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:false}});
    const expAfter=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_A_OWNER'});
    const ownerRead=await h.httpReq('GET',`/landing-pages/${spaPage.id}`,{actor:'ORG_A_OWNER'});
    const pubAfter=await h.httpReq('GET',`/landing-pages/public/${spaPage.slug}?organizationId=${h.ORG_A}`);
    const fbAfterRollback=await oauthReq('GET','/auto-post/facebook/status',undefined,tokenB);

    await step('Tắt Spa ở A trả về default AI; LP/public/lead của A còn nguyên & Reviewer P1/P2 untouched',{rollbackHttp:rollback.status},{rollbackOff:true,createModeAi:true,lpPreserved:true,pubPreserved:true,leadPreserved:1,fbStatusIdentical:true,revFlagFalse:true,externalCalls:0},async()=>({
     rollbackOff:rollback.status===200&&rollback.body.spaExperienceEnabled===false&&expAfter.body.spaExperienceEnabled===false,
     createModeAi:expAfter.body.defaultCreateMode==='ai'&&expAfter.body.defaultTemplateCategory==='',
     lpPreserved:ownerRead.status===200&&ownerRead.body.id===spaPage.id&&ownerRead.body.name===spaPage.name&&ownerRead.body.status==='PUBLISHED',
     pubPreserved:pubAfter.status===200&&pubAfter.body.slug===spaPage.slug,
     leadPreserved:await h.prisma.lead.count({where:{organizationId:h.ORG_A}}),
     fbStatusIdentical:eq(fbBeforeRollback.body,fbAfterRollback.body),
     revFlagFalse:(await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_B_OWNER'})).body.spaExperienceEnabled===false,
     externalCalls:externalCalls.length
    }));
   }finally{await cleanupFb();}
  });
 }finally{
  globalThis.fetch=realFetch;
  try{await oauthApp.close();}catch{}
 }
};
