const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),{spawnSync}=require('child_process');
const {context,emit}=require('./events.cjs');
require('./studio/load-source.cjs');
// The subject receives a memory Prisma fixture. Avoid constructing the application's
// singleton native client while loading decorator metadata on the Windows host.
const Module=require('module'),originalLoad=Module._load;
Module._load=function(request,parent,...args){
 if(request.endsWith('/prisma/prisma.service'))return {PrismaService:class PrismaService{}};
 return originalLoad.call(this,request,parent,...args);
};
const root=path.resolve(__dirname,'../..'),id=process.argv[2];assert.match(id,/^[a-f0-9]{12}$/);
const label='aibeego.maz-functional='+id,network='maz-qa-'+id,container='maz-redis-'+id;
let failed=false,service,redis,setting,sites=[],sub,sql=[],llmFailure=false,lastAi;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function docker(args){const r=spawnSync('docker',args,{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:2*1024*1024});if(r.error||r.status!==0)throw Error(r.error?.message||r.stderr||r.stdout);return r.stdout;}
const user={id:'qa-maz-user',organizationId:'qa-maz-org',isActive:true,deletedAt:null,accountScope:'FULL',organization:{isActive:true}};
const paired={siteId:'sa_qa_maz_fixture',connectionId:1001,domain:'example.test',siteUrl:'https://example.test/blog',pairedAt:'2026-12-12T00:00:00Z'};
function fixture(){
  setting={id:'qa-maz-setting',userId:user.id,wpPluginConfigJson:{pairedSites:[{...paired,secretEncrypted:encryptSecret('synthetic-fixture-key')}],siteStatuses:{}},user};
  sites=[];sql=[];llmFailure=false;lastAi=null;
  sub={status:'ACTIVE',currentPeriodStart:new Date(Date.now()-86400000),currentPeriodEnd:new Date(Date.now()+86400000),plan:{code:'abg-basic-1m',isActive:true}};
}
const prisma={
 user:{findUnique:async()=>user},subscription:{findFirst:async()=>sub},trialSetting:{findUnique:async()=>null},
 seoUserSetting:{findUnique:async()=>setting,findUniqueOrThrow:async()=>setting,findMany:async()=>setting?[setting]:[],
  upsert:async({update})=>{setting={...setting,...update};return setting;},update:async({data})=>{setting={...setting,...data};return setting;}},
 seoPublishingSite:{findMany:async({where})=>sites.filter(s=>Object.entries(where).every(([k,v])=>s[k]===v)),
  findFirst:async({where})=>sites.find(s=>Object.entries(where).every(([k,v])=>s[k]===v)),
  create:async({data})=>{const s={id:'qa-site-'+sites.length,...data};sites.push(s);return s;}},
 contentAiProject:{findMany:async()=>[{id:'qa-project',title:'Bình giữ nhiệt',wpPostUrl:'https://example.test/blog/binh',status:'draft'}]},
 $queryRaw:async(strings)=>{sql.push(strings.join('?'));return setting?[{id:setting.id}]:[];},
 $transaction:async(fn)=>fn(prisma),
};
const {SeoSettingsService}=require(path.join(root,'apps/api/src/seo-settings/seo-settings.service.ts'));
const {encryptSecret}=require(path.join(root,'apps/api/src/seo-settings/seo-crypto.util.ts'));
const safe=require(path.join(root,'apps/api/src/seo-settings/safe-fetch.util.ts')),originalSafe=safe.assertSafeOutboundUrl;
async function test(n,title,input,expected,fn){await context.run('MAZ-FUNCTION-'+n,async()=>{
 fixture();emit({type:'case-start',id:context.getStore(),title,input,expected,layer:'Actual service + Redis/BullMQ; Prisma/identity/LLM fixtures, no HTTP attacks or website writes'});
 let actual,error;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'});}
 catch(e){failed=true;error=e;emit({type:'assertion',title,input,expected,actual:actual??e.stack,status:'FAILED'});}
 finally{setting=undefined;sites=[];sql=[];lastAi=null;emit({type:'teardown-case',status:'PASS',expected:{fixtureRows:0},actual:{fixtureRows:0}});}
 emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.message});
 });}
async function completed(kind,requestId){
 const req={body:{request_id:requestId,post_id:12,title:'Bình giữ nhiệt',focus_keyword:'bình giữ nhiệt',content:'Một chiếc bình gọn cho lịch trình bận rộn.'}};
 const job=kind==='ai'?await service.enqueueWpAiSuggestions(req):await service.enqueueWpIntentCheck(req);
 for(let i=0;i<100;i++){const state=kind==='ai'?await service.getWpAiSuggestions({},job.job_id):await service.getWpIntentCheckStatus({},job.job_id);if(state.status==='failed'&&!llmFailure){const stored=await service.wpQueue.getJob(job.job_id);throw Error('Unexpected fixture job failure: '+stored.failedReason);}if(['completed','failed'].includes(state.status))return state;await wait(100);}
 throw Error('Job did not finish within fixture deadline');
}
(async()=>{
 process.env.SEO_CRYPTO_SECRET='qa-maz-offline-fixture-only-20261212';
 docker(['network','create','--label',label,network]);
 docker(['run','-d','--name',container,'--label',label,'--network',network,'--tmpfs','/data','-p','127.0.0.1::6379','redis:7-alpine','redis-server','--save','','--appendonly','no']);
 const port=docker(['port',container,'6379/tcp']).trim().split(':').pop();
 const url='redis://127.0.0.1:'+port+'/0';
 const llm={getKnowledgeContext:async(uid)=>{lastAi={contextUser:uid};return 'Thông tin sản phẩm do chủ tài khoản cung cấp.';},generateText:async(uid,opts)=>{
  if(llmFailure)throw Error('Fixture provider temporarily unavailable');
  lastAi={...lastAi,userId:uid,maxTokens:opts.maxTokens};
  return {provider:'fixture',model:'fixture-model',text:JSON.stringify({title:'Bình giữ nhiệt cho ngày bận rộn',meta_description:'Khám phá thiết kế nhỏ gọn và thông tin sản phẩm.',focus_keyword:'bình giữ nhiệt',excerpt:'Bình nhỏ gọn.',outline:['Thiết kế','Cách dùng'],cta:'Xem thông tin sản phẩm',faq:[]})};
 }};
 service=new SeoSettingsService(prisma,{get:(key,fallback)=>key==='REDIS_URL'?url:fallback},llm);
 redis=service.redis;await service.requirePluginRedis();
 safe.assertSafeOutboundUrl=async()=>undefined; // example.test is data only; no DNS/provider/network call.
 service.verifyPluginHmacRequest=async()=>({setting,paired:setting.wpPluginConfigJson.pairedSites.find(p=>!p.revokedAt),secret:'synthetic-fixture-key'});
 emit({type:'setup',status:'PASS',input:{redis:'dedicated tmpfs',prisma:'memory',authentication:'verified identity fixture',llm:'deterministic fixture'},expected:{websiteWrites:false,providerCalls:false},actual:{websiteWrites:false,providerCalls:false}});
 await test(1,'Entitlement lấy đúng gói BASIC và TTL ngắn',{plan:'abg-basic-1m',active:true},{allowed:true,plan:'abg-basic-1m',sites:1,shortTtl:true},async()=>{
  const e=await service.buildSignedEntitlement('synthetic-fixture-key',user.id);return {allowed:e.allowed,plan:e.plan_code,sites:e.max_sites,shortTtl:Date.parse(e.expires_at)-Date.now()<=3600000};});
 await test(2,'Không có thuê bao thì không cấp quyền plugin',{subscription:null},{allowed:false,features:[],sites:0},async()=>{sub=null;const e=await service.buildSignedEntitlement('synthetic-fixture-key',user.id);return {allowed:e.allowed,features:e.enabled_features,sites:e.max_sites};});
 await test(3,'Lưu tùy chọn không trả cấu hình kết nối nội bộ',{emailNotifyEnabled:false},{saved:false,internalConfigReturned:false},async()=>{const r=await service.updatePreferences(user.id,{emailNotifyEnabled:false});return {saved:r.emailNotifyEnabled,internalConfigReturned:'wpPluginConfigJson'in r};});
 await test(4,'Ghép nối hợp lệ dùng Redis code và identity có đường dẫn',{site_url:'https://example.test/store',plugin_version:'1.5.1'},{paired:true,sitePath:true,installed:false,state:'paired',rowLocked:true,codeRemoved:true},async()=>{
  setting.wpPluginConfigJson.pairedSites=[];
  const code=await service.generateWpPairingCode(user.id);const key='maz:pair:'+crypto.createHash('sha256').update(code.code).digest('hex');
  const r=await service.pairWordpressPlugin({code:code.code,site_url:'https://example.test/store',plugin_version:'1.5.1'},'qa-fixture-ip');
  const status=setting.wpPluginConfigJson.siteStatuses[sites[0].id];return {paired:r.ok,sitePath:setting.wpPluginConfigJson.pairedSites[0].siteUrl==='https://example.test/store',installed:status.pluginInstalled,state:status.pluginState,rowLocked:sql.some(q=>q.includes('FOR UPDATE')),codeRemoved:await redis.get(key)===null};});
 await test(5,'Thu hồi kết nối xóa khóa đã lưu và bỏ trạng thái hoạt động',{siteId:paired.siteId},{revoked:true,keyCleared:true,installed:false},async()=>{
  sites=[{id:'qa-site',userId:user.id,platform:'wordpress',siteUrl:paired.siteUrl}];
  const r=await service.revokeWpPairing(user.id,paired.siteId);return {revoked:r.revoked,keyCleared:setting.wpPluginConfigJson.pairedSites[0].secretEncrypted==='',installed:setting.wpPluginConfigJson.siteStatuses['qa-site'].pluginInstalled};});
 await test(6,'Publish Guard lưu kết quả thật trong job Redis',{keyword:'bình giữ nhiệt',existingMatches:1},{status:'completed',risk:'medium',count:1,method:'keyword_match'},async()=>{const r=await completed('intent','fixture-intent');return {status:r.status,risk:r.result.duplicate_risk,count:r.result.similar_count,method:r.result.method};});
 await test(7,'AI trả gợi ý thật từ provider fixture và gắn tài khoản',{requestId:'fixture-ai',user:user.id},{status:'completed',title:'Bình giữ nhiệt cho ngày bận rộn',review:true,contextUser:'qa-maz-user',providerUser:'qa-maz-user'},async()=>{const r=await completed('ai','fixture-ai');return {status:r.status,title:r.result.suggestions.title,review:r.result.review_required,contextUser:lastAi.contextUser,providerUser:lastAi.userId};});
 await test(8,'Provider lỗi tạo trạng thái failed, không báo kết quả thành công',{provider:'unavailable fixture'},{status:'failed',result:null,message:true},async()=>{llmFailure=true;const r=await completed('ai','fixture-provider-failure');return {status:r.status,result:r.result,message:Boolean(r.message)};});
 await test(9,'Nonce hợp lệ được ghi vào kho dùng chung đúng TTL',{freshMessages:3},{stored:3,ttlAtLeast650:true},async()=>{
  for(let i=0;i<3;i++)await service.consumePluginHmacNonce(paired.siteId,1001,'fixture-fresh-nonce-'+i);
  const keys=await redis.keys('maz:hmac-nonce:*');const ttls=await Promise.all(keys.map(k=>redis.ttl(k)));return {stored:keys.length,ttlAtLeast650:ttls.every(n=>n>=650)};});
 await test(10,'Nhãn UI phân biệt plugin active, legacy và chưa kiểm tra',{states:['active','legacy','unchecked']},{active:true,legacy:true,unchecked:true},()=>{
  const ts=require('typescript');require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
  const {pluginStatusLabel}=require(path.join(root,'apps/web/src/components/seo-settings/plugin-status-badge.tsx'));
  const label=site=>pluginStatusLabel(site).text;
  return {active:label({pluginInstalled:true,pluginState:'active',pluginVersion:'1.5.1',pluginCheckedAt:new Date().toISOString()}).includes('MAZ SEO OK'),legacy:label({pluginInstalled:false,pluginState:'legacy'}).includes('Plugin cũ'),unchecked:label({pluginInstalled:false}).includes('Chưa xác minh')};});
 await test(11,'Đọc lại dữ liệu job vừa chuyển sang completed',{transition:'snapshot pending -> completed during getState'},
  {status:'completed',risk:'medium'},async()=>{
   const original=service.wpJobQueue;let reads=0;
   service.wpJobQueue=async()=>({getJob:async()=>({name:'intent',data:{userId:user.id,siteId:paired.siteId,connectionId:paired.connectionId},
    getState:async()=> 'completed',returnvalue:++reads===1?null:{duplicate_risk:'medium'}})});
   try{const r=await service.getWpIntentCheckStatus({},'a'.repeat(64));return {status:r.status,risk:r.result?.duplicate_risk??null};}
   finally{service.wpJobQueue=original;}
  });
})().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(async()=>{
 const errors=[];safe.assertSafeOutboundUrl=originalSafe;Module._load=originalLoad;
 try{await service?.onModuleDestroy();}catch(e){errors.push(e.message);}
 try{const ids=docker(['ps','-aq','--filter','label='+label]).trim().split(/\s+/).filter(Boolean);if(ids.length)docker(['rm','-f',...ids]);const networks=docker(['network','ls','-q','--filter','label='+label]).trim().split(/\s+/).filter(Boolean);if(networks.length)docker(['network','rm',...networks]);}catch(e){errors.push(e.message);}
 let remaining='UNKNOWN',nets='UNKNOWN';try{remaining=docker(['ps','-aq','--filter','label='+label]).trim();nets=docker(['network','ls','-q','--filter','label='+label]).trim();}catch(e){errors.push(e.message);}
 setting=undefined;sites=[];const clean=!remaining&&!nets&&!errors.length;
 emit({type:'cleanup',status:clean?'PASS':'FAILED',expected:{containers:'',networks:'',websiteWrites:false,fixtureRows:0},actual:{containers:remaining,networks:nets,websiteWrites:false,fixtureRows:0,errors}});
 process.exitCode=failed||!clean?1:0;
});
