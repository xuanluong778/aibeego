const assert=require('node:assert/strict');
const {load,guard,harness,HttpError}=require('./fixture.cjs');
const helper='apps/api/src/marketing-autopilot/orchestrator/execution-outcome.ts';
const engineFile='apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts';
function outcome(){return load(helper);}
function engineFixture(module='CONTENT',options={}) {
  const g=guard(),o=outcome(),a=load('packages/shared/src/marketing-autopilot-approval.ts');
  const shared={...g,...a};
  const approvalUtil=load('apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts',{'@marketingspa/shared':shared});
  const now=new Date(),asset={id:'asset-a',module,entityType:({CONTENT:'auto_post',EMAIL:'email_campaign',ADS:'ad_draft',FUNNEL:'funnel_recommendation',AUTOMATION:'automation_flow',CHATBOT:'chatbot_bot',CAMPAIGN:'messaging_campaign'})[module]||'unknown',entityId:'entity-a',status:'APPROVED',metadataJson:{},organizationId:'org-a',missionId:'mission-a'};
  const records={asset,logs:[],audit:[],calls:[],updates:[]};
  const liveRow=(extra={})=>options.missing?[]:[{id:'entity-a',updatedAt:now,...extra}];
  const prisma={
    user:{findFirst:async({where})=>where?.id==='user-a'&&where?.organizationId==='org-a'?{id:'user-a',email:'owner@example.invalid',name:'Owner A',isActive:true,role:{code:'OWNER',permissions:[]}}:null},
    marketingMission:{findFirst:async({where})=>where.organizationId==='org-a'?{id:'mission-a',organizationId:'org-a',blueprintJson:{},project:{monthlyBudget:null},assets:[structuredClone(asset)]}:null},
    marketingMissionApproval:{
      findFirst:async({where})=>where.organizationId==='org-a'&&!options.noApproval?{id:'approval-a',version:1,approvedById:'user-a',approvedAt:now,runStatus:'APPROVED',snapshotJson:{version:1,approver:{id:'user-a',email:'owner@example.invalid',name:'Owner A',role:'OWNER',permissions:[]},validity:{ttlHours:72,approvedAt:now.toISOString(),expiresAt:new Date(now.getTime()+72*3600_000).toISOString(),revokedAt:null},assets:[{module,entityType:asset.entityType,entityId:'entity-a'}]}}:null,
      update:async()=>({}),
    },
    marketingAutopilotGuardrail:{findUnique:async()=>({...g.DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL,allowFacebookPublish:true,allowEmailSend:true,allowZaloSend:true})},
    marketingMissionAsset:{
      update:async({data})=>{records.updates.push(structuredClone(data));Object.assign(asset,data);return asset;},
      updateMany:async({where,data})=>{
        if(where.id!==asset.id||where.organizationId!==asset.organizationId||where.missionId!==asset.missionId)return {count:0};
        if(where.metadataJson?.path){if(asset.metadataJson.lastExecution?.operationId!==where.metadataJson.equals)return {count:0};}
        else if(JSON.stringify(where.metadataJson?.equals)!==JSON.stringify(asset.metadataJson))return {count:0};
        if(options.persistFailure&&data.metadataJson?.lastExecution?.executionState!=='PROCESSING')throw Error('fixture persistence failure');
        records.updates.push(structuredClone(data));Object.assign(asset,structuredClone(data));return {count:1};
      },
      findFirst:async()=>structuredClone(asset),
    },
    marketingAutopilotExecutionLog:{create:async({data})=>{if(options.logFailure&&data.phase==='AFTER')throw Error('fixture after-log failure');records.logs.push(structuredClone(data));return data;}},
    messagingChannelConnection:{findFirst:async()=>({id:'conn-a'})},adConnection:{findFirst:async()=>({id:'conn-a'})},
    autoPostFacebookPage:{findFirst:async()=>({id:'fb-page-a'})},
    autoPost:{findMany:async()=>liveRow({topic:'Topic A',caption:'Caption A',fanpageId:null,fanpagePageId:null,scheduledAt:null,targetAudience:null,promotion:null,cta:null,hashtags:[],imageUrl:null,linkUrl:null})},
    automationFlow:{findFirst:async()=>options.missing?null:{id:'entity-a'},findMany:async()=>liveRow({name:'Flow A',triggerType:'MANUAL',channel:'ZALO',delayMinutes:0,triggerConfig:{},actions:[],quietHoursStart:null,quietHoursEnd:null,maxSendsPerDay:null,cooldownMinutes:null})},
    chatbotBot:{findFirst:async()=>options.missing?null:{id:'entity-a'},findMany:async()=>liveRow({botName:'Bot A',greeting:'Hi',consultationTone:'FRIENDLY',mainServices:[],websiteUrl:null,allowedDomains:[]})},
    marketingAutopilotFunnelSpec:{findFirst:async()=>({id:'entity-a',status:'DRAFT',completeSpec:{}}),findMany:async()=>liveRow({prompt:'P',selectedSlug:'slug-a',completeSpec:{},chatbotBotId:null})},
    funnelRecommendation:{findMany:async()=>[]},
    marketingAutopilotEmailDraft:{findFirst:async()=>({id:'entity-a',status:'DRAFT'}),findMany:async()=>liveRow({name:'Email A',subject:'Sub A'})},
    messagingCampaign:{findFirst:async()=>({id:'entity-a',status:'DRAFT'}),findMany:async()=>liveRow({name:'Camp A',channel:'ZALO',channelConnectionId:'conn-a',integrationId:null,messageTemplateId:null,scheduledAt:null,segmentConfig:null,variables:null})},
    adDraft:{findFirst:async()=>({id:'entity-a',status:'DRAFT'}),findMany:async()=>liveRow({platform:'META',objective:'LEADS',budget:100000,audience:{},headline:'H',content:'C',cta:'CTA',landingPage:null,creative:null}),update:async()=>{records.calls.push('ad-write');return {status:'PUBLISHED'};}},
  };
  const bindings={'@marketingspa/shared':shared,'@marketingspa/database':{ChatbotBotStatus:{ACTIVE:'ACTIVE'},Prisma:{DbNull:null,JsonNull:null}},'./execution-outcome':o,'./approval-snapshot-state.util':approvalUtil};
  for(const [p,names] of Object.entries({'../../prisma/prisma.service':['PrismaService'],'../../audit/audit.service':['AuditService'],'../../automation/automation.service':['AutomationService'],'../../messaging-campaign/messaging-campaign.service':['MessagingCampaignService'],'../compat/domain-stubs':['EmailMarketingService','FunnelLifecycleService'],'../../chatbot-cskh/chatbot-cskh.service':['ChatbotCskhService'],'../../ai-ads-manager/ai-ads-manager.service':['AiAdsManagerService'],'../../auto-post/auto-post.service':['AutoPostService']})) bindings[p]=Object.fromEntries(names.map(n=>[n,class{}]));
  const C=load(engineFile,bindings).MarketingAutopilotExecutionEngineService;
  const services={
    automation:{approveFlow:async()=>{records.calls.push('activate');if(options.throw)throw options.throw;return {id:'entity-a',isActive:!options.inactive};}},
    messaging:{schedule:async(_org,_id,dto)=>{records.calls.push('schedule');if(options.throw)throw options.throw;return {id:'entity-a',status:'SCHEDULED',scheduledAt:dto.scheduledAt};},start:async()=>({id:'entity-a',status:'PLANNING'})},
    email:{supportsLiveSend:false},chatbot:{updateBot:async()=>({id:'entity-a',status:'ACTIVE'})},
    ads:{publishDraft:async()=>{records.calls.push('ad-publish');return {id:'entity-a',status:'PUBLISHED'};}},
    funnel:{supportsLivePublish:false},
  };
  const engine=new C(prisma,{log:async x=>records.audit.push(structuredClone(x))},services.automation,services.messaging,services.email,services.chatbot,services.ads,services.funnel);
  return {engine,records,prisma,services,input:{user:{id:'user-a',organizationId:'org-a'},missionId:'mission-a',approvalId:'approval-a'}};
}
const cases=[];
function add(title,input,expected,run){cases.push({title,input,expected,run});}
add('Contract ánh xạ trạng thái không dùng enum client mới',{},
  ['SKIPPED','BLOCKED_APPROVAL','PASSED','PASSED','PASSED','EXECUTED','FAILED','BLOCKED_INTEGRATION','SKIPPED','SKIPPED','FAILED'],
  ()=>['DRAFT','AWAITING_APPROVAL','QUEUED','PROCESSING','ACCEPTED','COMPLETED','FAILED','BLOCKED','DEFERRED','UNSUPPORTED','UNKNOWN'].map(s=>outcome().legacyExecutionResult(s)));
for(const [module,state,result,executed,queued] of [['CONTENT','DEFERRED','SKIPPED',0,0],['EMAIL','DRAFT','SKIPPED',0,0],['ADS','UNSUPPORTED','SKIPPED',0,0],['FUNNEL','UNSUPPORTED','SKIPPED',0,0],['CAMPAIGN','QUEUED','PASSED',0,1],['AUTOMATION','COMPLETED','EXECUTED',1,0],['CHATBOT','COMPLETED','EXECUTED',1,0]]) {
  add(module+' ghi đúng kết quả thực thi',{module},{state,result,executed,queued},async()=>{
    const f=engineFixture(module),r=await f.engine.executeApprovedMission(f.input);
    assert.equal(f.records.calls.includes('ad-publish'),false);assert.equal(f.records.calls.includes('ad-write'),false);
    return {state:r.actions[0].executionState,result:r.actions[0].result,executed:r.executed,queued:r.queued};
  });
}
add('Không kích hoạt khi thiếu tài nguyên',{missing:true},{executed:0,blocked:1},async()=>{const f=engineFixture('AUTOMATION',{missing:true}),r=await f.engine.executeApprovedMission(f.input);return {executed:r.executed,blocked:r.blocked};});
add('Không hoàn tất khi dịch vụ không xác nhận active',{inactive:true},{executed:0,state:'UNKNOWN'},async()=>{const f=engineFixture('AUTOMATION',{inactive:true}),r=await f.engine.executeApprovedMission(f.input);return {executed:r.executed,state:r.actions[0].executionState};});
add('Thiếu approval không gây hành động',{approval:false},{blocked:1,calls:0},async()=>{const f=engineFixture('AUTOMATION',{noApproval:true}),r=await f.engine.executeApprovedMission(f.input);return {blocked:r.blocked,calls:f.records.calls.length};});
add('Khác tenant không đọc/ghi tài nguyên',{organizationId:'org-b'},{blocked:1,calls:0,updates:0},async()=>{const f=engineFixture('AUTOMATION');f.input.user.organizationId='org-b';const r=await f.engine.executeApprovedMission(f.input);return {blocked:r.blocked,calls:f.records.calls.length,updates:f.records.updates.length};});
add('Approval tổng không hoàn tất khi lỗi, blocked hoặc unsupported',{},['FAILED','FAILED','FAILED','QUEUED','APPROVED','COMPLETED','FAILED'],()=>{
  const b={executed:0,failed:0,blocked:0,skipped:0,queued:0,unsupported:0,unknown:0,actions:[]};
  return [{...b,failed:1},{...b,blocked:1},{...b,unsupported:1,skipped:1},{...b,queued:1},{...b,skipped:1},{...b,executed:1},null].map(r=>outcome().executionApprovalRunStatus(r));
});
add('Ads publish không ghi PUBLISHED khi chưa có provider',{}, {status:400,writes:0},async()=>{
  let writes=0;
  const m=harness.methods('apps/api/src/ai-ads-manager/ai-ads-manager.service.ts',['publishDraft'],{BadRequestException:HttpError,NotFoundException:HttpError});
  m.prisma={adDraft:{findFirst:async()=>({id:'draft-a'}),update:async()=>{writes++;}}};
  let status;try{await m.publishDraft({organizationId:'org-a'},'draft-a');}catch(e){status=e.getStatus();}
  return {status,writes};
});
add('Email report không giả enqueue hoặc lastSentAt',{}, {status:400,writes:0},async()=>{
  let writes=0;
  const m=harness.methods('apps/api/src/ai-ads-manager/ai-ads-manager.service.ts',['sendReport'],{BadRequestException:HttpError});
  m.prisma={adEmailReport:{findFirst:async()=>({id:'report-a',recipientEmail:'fixture@example.invalid'}),update:async()=>{writes++;}},adAutomationLog:{create:async()=>{writes++;}}};
  m.getDashboard=async()=>({});m.getCampaigns=async()=>({items:[]});m.listLogs=async()=>({items:[]});m.buildEmailBody=()=>'';m.logger={log(){}};
  let status;try{await m.sendReport({organizationId:'org-a'},'2026-12-01','2026-12-15');}catch(e){status=e.getStatus();}
  return {status,writes};
});
module.exports=cases;
module.exports.engineFixture=engineFixture;
const {messagingFixture}=require('./messaging-fixture.cjs');
add('Dry-run không được ghi SENT hay cooldown',{live:false},{status:'SKIPPED',reason:'DRY_RUN',sentAt:null,providerId:null,identityWrites:0,providerCalls:0,dryRun:true,simulationId:'dryrun:key-a'},async()=>{
  const f=messagingFixture(),r=await f.run();
  return {status:f.r.recipient.status,reason:f.r.recipient.exclusionReason,sentAt:f.r.recipient.sentAt,providerId:f.r.recipient.providerMessageId,identityWrites:f.r.identityWrites,providerCalls:f.r.providerCalls,dryRun:r.dryRun,simulationId:r.simulationId};
});
add('Đường live giữ SENT khi provider xác nhận',{live:true},{status:'SENT',providerId:'provider-receipt-a',providerCalls:1,identityWrites:1,delivered:false},async()=>{
  const f=messagingFixture(true);await f.run();return {status:f.r.recipient.status,providerId:f.r.recipient.providerMessageId,providerCalls:f.r.providerCalls,identityWrites:f.r.identityWrites,delivered:f.r.recipient.status==='DELIVERED'};
});
for(const [mode,expected] of [['throw',{runStatus:'FAILED',missionStatus:'FAILED',loops:0}],['draft',{runStatus:'APPROVED',missionStatus:'APPROVED',loops:0}],['queue',{runStatus:'QUEUED',missionStatus:'RUNNING',loops:1}]]) {
  add('Orchestrator phản ánh đúng engine '+mode,{mode},expected,async()=>{
    const o=outcome(),shared={...guard(),...load('packages/shared/src/marketing-autopilot-approval.ts')},approvalUtil=load('apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts',{'@marketingspa/shared':shared}),state={};let loops=0;
    const m=harness.methods('apps/api/src/marketing-autopilot/orchestrator/marketing-mission-orchestrator.service.ts',['runApprovedMission'],{executionApprovalRunStatus:o.executionApprovalRunStatus,safeExecutionText:o.safeExecutionText,loadApproverAuthority:approvalUtil.loadApproverAuthority});
    m.prisma={user:{findFirst:async()=>({id:'user-a',email:'owner@example.invalid',name:'Owner A',isActive:true,role:{code:'OWNER',permissions:[]}})},marketingMission:{findFirst:async()=>({id:'mission-a',projectId:'project-a',createdById:'user-a',organizationId:'org-a'}),update:async({data})=>{state.missionStatus=data.status;}},marketingMissionApproval:{findFirst:async()=>({id:'approval-a',missionId:'mission-a',approvedById:'user-a',runStatus:'APPROVED',snapshotJson:{}}),updateMany:async()=>({count:1}),update:async({data})=>{state.runStatus=data.runStatus;}},marketingAutopilotProject:{update:async()=>{}},marketingMissionAsset:{updateMany:async()=>({count:0})}};
    m.executionEngine={executeApprovedMission:async()=>{if(mode==='throw')throw Error('fixture failure');return {executed:0,blocked:0,failed:0,skipped:mode==='draft'?1:0,queued:mode==='queue'?1:0,unsupported:0,unknown:0,actions:[]};}};
    m.outcomeLoop={startMissionLoop:async()=>{loops++;}};m.logger={log(){},warn(){}};
    await m.runApprovedMission('mission-a','approval-a');return {...state,loops};
  });
}
add('Typecheck API/worker thay đổi và dependency; không emit', {scope:'execution engine, orchestrator, ads, messaging worker'}, {diagnostics:0,emit:false},({directory})=>require('./typecheck.cjs')(directory));
