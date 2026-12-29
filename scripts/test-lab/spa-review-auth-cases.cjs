const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict');
module.exports=async h=>{
 h.layer='Actual source login/controller/JWT/session/Tenant/Permissions and isolated PostgreSQL/Redis; mail/audit/channel status fixtures. Not live reviewer proof.';
 const {step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);
 const deps=Module.createRequire('/app/apps/api/package.json'),db=Module.createRequire('/app/packages/database/package.json');
 const esbuild=Module.createRequire(db.resolve('tsx'))('esbuild');
 const stubNames=['PrismaService','AuditService','RateLimitService','AuthMailService','GoogleTokenVerifier','AffiliateService','EventsGateway','AutoPostService','AutoPostFacebookService','AutoPostMetaComplianceService','AutoPostFacebookPageDetailsService','MetaGraphMetricsService'];
 await esbuild.build({stdin:{contents:[
 "export {AuthService} from '/workspace/apps/api/src/auth/auth.service';",
 "export {AuthController} from '/workspace/apps/api/src/auth/auth.controller';",
 "export {JwtStrategy} from '/workspace/apps/api/src/auth/jwt.strategy';",
 "export {AutoPostController} from '/workspace/apps/api/src/auto-post/auto-post.controller';",
 "export {PermissionsGuard} from '/workspace/apps/api/src/common/guards/permissions.guard';"
 ].join('\n'),resolveDir:'/workspace'},outfile:'/tmp/g0-auth-bundle.cjs',bundle:true,platform:'node',format:'cjs',target:'node22',packages:'external',tsconfigRaw:{compilerOptions:{experimentalDecorators:true}},plugins:[{name:'unrelated-provider-fixtures',setup(b){b.onResolve({filter:/(prisma\.service|audit\.service|rate-limit\.service|auth-mail\.service|google-token\.verifier|affiliate\.service|events\.gateway|auto-post\.service|auto-post-facebook\.service|auto-post-meta-compliance\.service|auto-post-facebook-page-details\.service|meta-graph-metrics\.service)$/},a=>({path:a.path,namespace:'g0-fixture'}));b.onLoad({filter:/.*/,namespace:'g0-fixture'},()=>({contents:stubNames.map(n=>`export class ${n} {}`).join('\n'),loader:'ts'}));}}],logLevel:'silent'});
 require('reflect-metadata');const m=require('/tmp/g0-auth-bundle.cjs'),{JwtService}=deps('@nestjs/jwt'),{ConfigService}=deps('@nestjs/config'),{NestFactory,Reflector}=deps('@nestjs/core'),{Module:NestModule}=deps('@nestjs/common');
 const config=new ConfigService({JWT_SECRET:'fixture-auth-access-only',JWT_REFRESH_SECRET:'fixture-auth-refresh-only',JWT_EXPIRES_IN:'15m',JWT_REFRESH_EXPIRES_IN:'7d',NODE_ENV:'test',HRM_PERMISSIONS_ENFORCE:'true'});
 const effects={otp:0,alert:0,audit:0,providerWrites:0,channels:[]};const mail=new Proxy({sendLoginAlert:async()=>{effects.alert++}},{get:(t,k)=>t[k]||(async()=>{effects.otp++})});
 const service=new m.AuthService(h.prisma,new JwtService(),config,{log:async()=>{effects.audit++}},{assertWithinLimit:async()=>{}},mail,{}, {},h.redis);
 const strategy=new m.JwtStrategy(config,service);const permissions=new m.PermissionsGuard(new Reflector());
 Reflect.defineMetadata('design:paramtypes',[Reflector],m.PermissionsGuard);
 Reflect.defineMetadata('design:paramtypes',[m.AuthService,ConfigService],m.AuthController);
 // Services below only supply the status payload. Controller + JWT/Tenant/Permissions guards are actual source.
 const channelStatus={connected:false,pages:[],oauthUserConnected:false,facebookConnectAvailable:true};
 const channelBoundary={getConnectionStatus:async(userId,organizationId)=>{effects.channels.push({userId,organizationId});return channelStatus}};
 const types=[class PlatformStatus{},class FacebookStatus{},class Compliance{},class PageDetails{},class Metrics{}];Reflect.defineMetadata('design:paramtypes',types,m.AutoPostController);
 class FixtureModule{}NestModule({controllers:[m.AuthController,m.AutoPostController],providers:[{provide:m.AuthService,useValue:service},{provide:ConfigService,useValue:config},{provide:m.JwtStrategy,useValue:strategy},{provide:m.PermissionsGuard,useValue:permissions},...types.map((type,i)=>({provide:type,useValue:i===0?{status:async()=>({facebookConnectAvailable:true,metaConfigured:true})}:i===1?channelBoundary:{}}))]})(FixtureModule);
 const app=await NestFactory.create(FixtureModule,{logger:['error','warn']});app.setGlobalPrefix('api/v1');await app.listen(0,'127.0.0.1');const origin=await app.getUrl();
 const request=async(method,url,body,access)=>{const r=await fetch(origin+'/api/v1'+url,{method,headers:{'Content-Type':'application/json',...(access?{Authorization:'Bearer '+access}:{})},body:body?JSON.stringify(body):undefined});return{status:r.status,body:await r.json(),headers:r.headers}};
 const userId='77777777-7777-4777-8777-777777777777',roleId='88888888-8888-4888-8888-888888888888',planId='99999999-9999-4999-8999-999999999999';
 const before={users:await h.prisma.user.count(),roles:await h.prisma.role.count(),plans:await h.prisma.subscriptionPlan.count(),subscriptions:await h.prisma.subscription.count(),sessions:await h.prisma.authSession.count(),attempts:await h.prisma.loginAttempt.count()};
 try{await run('G0-REVIEW-AUTH','FR02-01 API slice: reviewer fixture login/session/Channels guards',{actor:'Reviewer-QA OWNER',subscription:'ACTIVE in own PG tmpfs',credentials:'Fixture-only known account; never production identity',providers:'Mail/audit/channel status fixtures; real auth/session/JWT/Tenant/Permissions source'},async()=>{
  await h.prisma.role.create({data:{id:roleId,organizationId:h.ORG_A,code:'OWNER',name:'QA Owner'}});
  await h.prisma.user.create({data:{id:userId,organizationId:h.ORG_A,roleId,name:'Reviewer QA',email:'reviewer-g0@example.test',passwordHash:await deps('bcryptjs').hash('FixtureReviewG0!123',4),emailVerifiedAt:new Date()}});
  await h.prisma.subscriptionPlan.create({data:{id:planId,code:'QA_G0_REVIEW',name:'QA Active',priceMonthly:0}});
  await h.prisma.subscription.create({data:{organizationId:h.ORG_A,planId,status:'ACTIVE',currentPeriodStart:new Date(Date.now()-86400000),currentPeriodEnd:new Date(Date.now()+86400000)}});
  const login=await request('POST','/auth/login',{email:'reviewer-g0@example.test',password:'FixtureReviewG0!123'}),access=login.body.accessToken;
  await step('Login source thật phát hành session cho OWNER, không OTP/payment',{email:'reviewer-g0@example.test',password:'[fixture-only omitted]'},{http:201,owner:true,organization:true,accessPresent:true,refreshInBody:false,sessionRows:1,refreshCookieHttpOnly:true,otp:0,audit:1},async()=>({http:login.status,owner:login.body.user?.role==='OWNER',organization:login.body.user?.organizationId===h.ORG_A,accessPresent:typeof access==='string',refreshInBody:Object.hasOwn(login.body,'refreshToken'),sessionRows:await h.prisma.authSession.count({where:{userId,organizationId:h.ORG_A}}),refreshCookieHttpOnly:/HttpOnly/i.test(login.headers.get('set-cookie')||''),otp:effects.otp,audit:effects.audit}));
  const me=await request('GET','/auth/me',undefined,access),channels=await request('GET','/auto-post/facebook/status',undefined,access),anon=await request('GET','/auto-post/facebook/status'),foreign=await request('GET','/auto-post/facebook/status?organizationId='+h.ORG_B,undefined,access);
  await step('JWT source thật giữ tenant và quyền Channels; anonymous/foreign bị chặn',{requests:['auth/me','auto-post/facebook/status','anonymous status','foreign organization']},{me:200,owner:true,correctTenant:true,channels:200,anon:401,foreign:403,boundaryCalls:1,channelTenant:true,otp:0,providerWrites:0},()=>({me:me.status,owner:me.body.role==='OWNER',correctTenant:me.body.organizationId===h.ORG_A,channels:channels.status,anon:anon.status,foreign:foreign.status,boundaryCalls:effects.channels.length,channelTenant:effects.channels[0]?.organizationId===h.ORG_A&&effects.channels[0]?.userId===userId,otp:effects.otp,providerWrites:effects.providerWrites}));
  fs.writeFileSync('/tmp/g0-review-auth.json',JSON.stringify({user:me.body,loginUiResponse:{user:me.body,accessToken:'qa-ui-fixture-session'},channelStatus,source:'Actual login/controller/session/JWT/PG; mail/status providers fixture. No production login.'},null,2));
 });}finally{
  await app.close();await h.prisma.authSession.deleteMany({where:{userId}});await h.prisma.loginAttempt.deleteMany({where:{email:'reviewer-g0@example.test'}});await h.prisma.user.deleteMany({where:{id:userId}});await h.prisma.role.deleteMany({where:{id:roleId}});await h.prisma.subscription.deleteMany({where:{planId}});await h.prisma.subscriptionPlan.deleteMany({where:{id:planId}});await h.redis.flushdb();
  await step('Cleanup reviewer fixture về baseline, không restore DB website',{scope:'Owned IDs in isolated QA DB'},before,async()=>({users:await h.prisma.user.count(),roles:await h.prisma.role.count(),plans:await h.prisma.subscriptionPlan.count(),subscriptions:await h.prisma.subscription.count(),sessions:await h.prisma.authSession.count(),attempts:await h.prisma.loginAttempt.count()}));
 }
};
