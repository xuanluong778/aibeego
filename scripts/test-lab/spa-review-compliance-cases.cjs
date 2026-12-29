const Module=require('node:module'),assert=require('node:assert/strict');
module.exports=async h=>{
 h.layer='Actual AutoPostController/AutoPostMetaComplianceService/AutoPostMetaService/signed_request + PG16 tmpfs + Redis7; zero real network/DB writes.';
 const {step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);
 const deps=Module.createRequire('/app/apps/api/package.json'),db=Module.createRequire('/app/packages/database/package.json');
 const esbuild=Module.createRequire(db.resolve('tsx'))('esbuild');
 const stubClasses=['PrismaService','AuditService','AutoPostService','AutoPostFacebookService','AutoPostFacebookPageDetailsService','ChannelConnectionsService'];
 await esbuild.build({
  stdin:{
   contents:[
    "export {AutoPostController} from '/workspace/apps/api/src/auto-post/auto-post.controller';",
    "export {AutoPostMetaComplianceService} from '/workspace/apps/api/src/auto-post/auto-post-meta-compliance.service';",
    "export {AutoPostMetaService} from '/workspace/apps/api/src/auto-post/auto-post-meta.service';",
    "export {MetaGraphUsageService} from '/workspace/apps/api/src/auto-post/meta-graph-usage.service';",
    "export {MetaGraphMetricsService} from '/workspace/apps/api/src/auto-post/meta-graph-metrics.service';",
    "export {buildSignedRequestForTest,buildDataDeletionConfirmationCode,maskFacebookUserId} from '/workspace/apps/api/src/auto-post/auto-post-signed-request';"
   ].join('\n'),
   resolveDir:'/workspace'
  },
  outfile:'/tmp/g0-compliance-bundle.cjs',
  bundle:true,
  platform:'node',
  format:'cjs',
  target:'node22',
  packages:'external',
  tsconfigRaw:{compilerOptions:{experimentalDecorators:true}},
  plugins:[{
   name:'compliance-stubs',
   setup(b){
    b.onResolve({filter:/(prisma\.service|audit\.service|auto-post\.service|auto-post-facebook\.service|auto-post-facebook-page-details\.service|channel-connections\.service)$/},a=>({path:a.path,namespace:'g0-comp-stub'}));
    b.onLoad({filter:/.*/,namespace:'g0-comp-stub'},()=>({contents:stubClasses.map(n=>`export class ${n} {}`).join('\n'),loader:'ts'}));
   }
  }],
  logLevel:'silent'
 });

 require('reflect-metadata');
 const m=require('/tmp/g0-compliance-bundle.cjs');
 const {ConfigService}=deps('@nestjs/config'),{NestFactory}=deps('@nestjs/core'),{Module:NestModule}=deps('@nestjs/common');

 const SECRET_FIXTURE_APP='qa-fixture-app-secret-only-not-real';
 const envMap={
  NODE_ENV:'production',
  APP_URL:'https://marketingautoaz.com',
  API_URL:'https://marketingautoaz.com',
  META_APP_ID:'1045516051171576',
  META_APP_SECRET:SECRET_FIXTURE_APP,
  META_FANPAGE_LOGIN_CONFIG_ID:'2006772376877449',
  META_AUTO_POST_REDIRECT_URI:'https://marketingautoaz.com/api/v1/auto-post/facebook/oauth/callback',
  META_EXPECTED_OAUTH_REDIRECT_URI:'https://marketingautoaz.com/api/v1/auto-post/facebook/oauth/callback'
 };
 Object.assign(process.env,envMap);
 const config=new ConfigService(envMap);

 const realFetch=globalThis.fetch;
 const externalCalls=[];
 globalThis.fetch=async(input,init)=>{
  const rawUrl=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  const u=new URL(rawUrl);
  if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return realFetch(input,init);
  externalCalls.push(u.href);
  throw Error('External network call forbidden in data-deletion sandbox: '+u.hostname);
 };

 const audits=[],disabledPages=[],removedJobs=[];
 const usageService=new m.MetaGraphUsageService(h.redis);
 const metricsService=new m.MetaGraphMetricsService(h.redis);
 const metaService=new m.AutoPostMetaService(config,usageService);
 const complianceService=new m.AutoPostMetaComplianceService(
  h.prisma,
  config,
  metaService,
  {log:async payload=>audits.push(payload)},
  {disableMessengerPageAccess:async(pageId,info)=>disabledPages.push({pageId,...info})},
  {getJob:async id=>({remove:async()=>removedJobs.push(id)})}
 );

 Reflect.defineMetadata('design:paramtypes',[Object,Object,m.AutoPostMetaComplianceService,Object,m.MetaGraphMetricsService],m.AutoPostController);
 class FixtureModule{}
 NestModule({
  controllers:[m.AutoPostController],
  providers:[
   {provide:Object,useValue:{}},
   {provide:m.AutoPostMetaComplianceService,useValue:complianceService},
   {provide:m.MetaGraphMetricsService,useValue:metricsService}
  ]
 })(FixtureModule);

 const app=await NestFactory.create(FixtureModule,{logger:['error','warn']});
 app.setGlobalPrefix('api/v1');
 await app.listen(0,'127.0.0.1');
 const origin=await app.getUrl();

 const ORG_C='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
 const userAId='77777777-7777-4777-8777-7777777777d1',roleAId='88888888-8888-4888-8888-8888888888d1';
 const userCId='77777777-7777-4777-8777-7777777777d2',roleCId='88888888-8888-4888-8888-8888888888d2';
 const connAId='aaaaaaaa-1111-4111-8111-1111111111d1',pageAId='aaaaaaaa-2222-4222-8222-1111111111d1';
 const connCId='cccccccc-1111-4111-8111-1111111111d2',pageCId='cccccccc-2222-4222-8222-1111111111d2';
 const QA_FB_USER='990000000000077',FOREIGN_FB_USER='990000000000088';

 const dbCounts=async()=>({
  orgs:await h.prisma.organization.count(),
  users:await h.prisma.user.count(),
  roles:await h.prisma.role.count(),
  conns:await h.prisma.autoPostFacebookConnection.count(),
  pages:await h.prisma.autoPostFacebookPage.count(),
  posts:await h.prisma.autoPost.count(),
  deletionReqs:await h.prisma.autoPostMetaDataDeletionRequest.count()
 });
 const before=await dbCounts();

 try{
  const passHash=await deps('bcryptjs').hash('FixtureDelG0!123',4);
  await h.prisma.organization.create({data:{id:ORG_C,name:'Org C Protected',slug:'org-c-prot-'+h.ORG_A.slice(0,6)}});
  await h.prisma.role.create({data:{id:roleAId,organizationId:h.ORG_A,code:'OWNER',name:'QA Owner'}});
  await h.prisma.role.create({data:{id:roleCId,organizationId:ORG_C,code:'OWNER',name:'OrgC Owner'}});
  await h.prisma.user.create({data:{id:userAId,organizationId:h.ORG_A,roleId:roleAId,name:'QA User A',email:'qa-del-a@example.test',passwordHash:passHash,emailVerifiedAt:new Date()}});
  await h.prisma.user.create({data:{id:userCId,organizationId:ORG_C,roleId:roleCId,name:'Foreign C',email:'qa-del-c@example.test',passwordHash:passHash,emailVerifiedAt:new Date()}});
  await h.prisma.autoPostFacebookConnection.create({data:{id:connAId,userId:userAId,organizationId:h.ORG_A,encryptedAccessToken:'enc-qa-a',facebookUserId:QA_FB_USER,facebookUserName:'QA Deletion User',status:'CONNECTED',scopes:['pages_manage_posts']}});
  await h.prisma.autoPostFacebookPage.create({data:{id:pageAId,userId:userAId,connectionId:connAId,pageId:'100000000000077',pageName:'QA Deletion Page',encryptedPageAccessToken:'enc-qa-pa'}});
  await h.prisma.autoPostFacebookConnection.create({data:{id:connCId,userId:userCId,organizationId:ORG_C,encryptedAccessToken:'enc-qa-c',facebookUserId:FOREIGN_FB_USER,facebookUserName:'Foreign User C',status:'CONNECTED',scopes:['pages_manage_posts']}});
  await h.prisma.autoPostFacebookPage.create({data:{id:pageCId,userId:userCId,connectionId:connCId,pageId:'900000000000088',pageName:'FOREIGN_UNTOUCHED_PAGE',encryptedPageAccessToken:'enc-qa-pc'}});
  const qaScheduled=await h.prisma.autoPost.create({data:{organizationId:h.ORG_A,userId:userAId,fanpageId:pageAId,fanpagePageId:'100000000000077',fanpageName:'QA Deletion Page',postType:'BRAND_BUILDING',topic:'QA Secret Topic',caption:'QA Caption',status:'SCHEDULED',scheduledAt:new Date(Date.now()+3600000)}});
  const qaPublished=await h.prisma.autoPost.create({data:{organizationId:h.ORG_A,userId:userAId,fanpageId:pageAId,fanpagePageId:'100000000000077',fanpageName:'QA Deletion Page',facebookPostId:'100000000000077_999',postType:'BRAND_BUILDING',topic:'QA Old Topic',caption:'QA Old Caption',status:'PUBLISHED',publishedAt:new Date()}});
  const foreignPost=await h.prisma.autoPost.create({data:{organizationId:ORG_C,userId:userCId,fanpageId:pageCId,fanpagePageId:'900000000000088',fanpageName:'FOREIGN_UNTOUCHED_PAGE',postType:'BRAND_BUILDING',topic:'Foreign Topic',caption:'Foreign Caption',status:'SCHEDULED',scheduledAt:new Date(Date.now()+3600000)}});

  await run('SP1-FR05-02-API','Data deletion callback & status API cô lập trong sandbox PG16',{fbUser:QA_FB_USER,foreignOrg:ORG_C},async()=>{
   const badRes=await realFetch(origin+'/api/v1/auto-post/facebook/data-deletion',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','x-forwarded-proto':'https'},body:'signed_request=invalid.payload'});
   const signed=m.buildSignedRequestForTest({user_id:QA_FB_USER,issued_at:Math.floor(Date.now()/1000)},SECRET_FIXTURE_APP);
   const delRes=await realFetch(origin+'/api/v1/auto-post/facebook/data-deletion',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','x-forwarded-proto':'https'},body:'signed_request='+encodeURIComponent(signed)});
   const delBody=await delRes.json();
   const code=delBody.confirmation_code;
   const statusRes=await realFetch(origin+'/api/v1/auto-post/facebook/data-deletion/status/'+encodeURIComponent(code));
   const statusBody=await statusRes.json();
   const notFoundRes=await realFetch(origin+'/api/v1/auto-post/facebook/data-deletion/status/QA-unknown-code');
   const notFoundBody=await notFoundRes.json();
   const qaSchedRow=await h.prisma.autoPost.findUnique({where:{id:qaScheduled.id}});
   const qaPubRow=await h.prisma.autoPost.findUnique({where:{id:qaPublished.id}});
   const foreignPostRow=await h.prisma.autoPost.findUnique({where:{id:foreignPost.id}});
   await step('Signed request deletion chỉ xóa/ẩn danh QA user A, không đụng Org C hay gọi Meta thật',{confirmationCode:code},{invalidHttp:401,delHttp:201,urlPrefix:'https://marketingautoaz.com/facebook/data-deletion/status/',statusHttp:200,statusValue:'COMPLETED',pagesRemoved:1,postsAnonymized:2,rawFbIdLeaked:false,qaSchedStatus:'CANCELLED',qaPubAnonymized:true,connARemaining:0,pageARemaining:0,foreignConnRemaining:1,foreignPageRemaining:1,foreignPostIntact:true,notFoundStatus:'NOT_FOUND',disabledPages:['100000000000077'],externalCalls:[]},async()=>({
    invalidHttp:badRes.status,
    delHttp:delRes.status,
    urlPrefix:String(delBody.url||'').slice(0,58),
    statusHttp:statusRes.status,
    statusValue:statusBody.status,
    pagesRemoved:statusBody.pages_removed,
    postsAnonymized:statusBody.posts_anonymized,
    rawFbIdLeaked:JSON.stringify(statusBody).includes(QA_FB_USER),
    qaSchedStatus:qaSchedRow?.status,
    qaPubAnonymized:qaPubRow?.topic==='[deleted]'&&qaPubRow?.facebookPostId===null&&qaPubRow?.fanpageId===null,
    connARemaining:await h.prisma.autoPostFacebookConnection.count({where:{organizationId:h.ORG_A}}),
    pageARemaining:await h.prisma.autoPostFacebookPage.count({where:{userId:userAId}}),
    foreignConnRemaining:await h.prisma.autoPostFacebookConnection.count({where:{organizationId:ORG_C}}),
    foreignPageRemaining:await h.prisma.autoPostFacebookPage.count({where:{id:pageCId,pageId:'900000000000088'}}),
    foreignPostIntact:foreignPostRow?.status==='SCHEDULED'&&foreignPostRow?.topic==='Foreign Topic'&&foreignPostRow?.fanpageId===pageCId,
    notFoundStatus:notFoundBody.status,
    disabledPages:disabledPages.map(d=>d.pageId),
    externalCalls:[...externalCalls]
   }));
  });
 }finally{
  globalThis.fetch=realFetch;
  await app.close();
  await h.prisma.autoPostMetaDataDeletionRequest.deleteMany({where:{facebookUserId:QA_FB_USER}});
  await h.prisma.autoPost.deleteMany({where:{organizationId:{in:[h.ORG_A,ORG_C]}}});
  await h.prisma.autoPostFacebookPage.deleteMany({where:{userId:{in:[userAId,userCId]}}});
  await h.prisma.autoPostFacebookConnection.deleteMany({where:{organizationId:{in:[h.ORG_A,ORG_C]}}});
  await h.prisma.user.deleteMany({where:{id:{in:[userAId,userCId]}}});
  await h.prisma.role.deleteMany({where:{id:{in:[roleAId,roleCId]}}});
  await h.prisma.organization.deleteMany({where:{id:ORG_C}});
  await h.redis.flushdb();
  await step('Cleanup data-deletion sandbox về baseline DB, không đụng website DB',{scope:'Owned QA deletion/page rows'},before,dbCounts);
 }
};
