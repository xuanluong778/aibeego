const { load }=require('./fixture.cjs');
const enums=names=>Object.fromEntries(names.split(' ').map(x=>[x,x]));
function messagingFixture(live=false, options={}) {
  const recipient={id:'recipient-a',status:'QUEUED',identityId:'identity-a',idempotencyKey:'key-a',renderedContent:'fixture',identity:{externalUserId:'fixture-user',phoneNormalized:null}};
  const connection={id:'connection-a',organizationId:'org-a',accountRef:'page-a',channel:'MESSENGER',providerKind:'MESSENGER',status:'ACTIVE',isPaused:false,tokenExpiresAt:null,metadata:{}};
  const campaign={id:'campaign-a',status:'RUNNING',channelConnectionId:'connection-a',channel:'MESSENGER',variables:{}};
  recipient.attemptCount=0;
  const r={recipient,connection,campaign,identityWrites:0,providerCalls:0,events:[],delays:[]};
  const db={
    PlanPolicy:class{async assertFeature(){}},
    MessageChannel:enums('MESSENGER ZALO EMAIL'),MessagingProviderKind:enums('MESSENGER ZALO_OA ZBS_TEMPLATE'),
    MessagingCampaignRecipientStatus:enums('PENDING QUEUED SENT DELIVERED READ REPLIED FAILED SKIPPED OPTED_OUT'),
    MessagingCampaignStatus:enums('RUNNING CANCELLED PAUSED'),
    MessagingChannelAccountStatus:enums('ACTIVE PAUSED EXPIRED REAUTH_REQUIRED DISCONNECTED REFRESH_FAILED'),
    prisma:{
      messagingCampaignRecipient:{findFirst:async()=>structuredClone(recipient),findUnique:async()=>structuredClone(recipient),updateMany:async({where,data})=>{if(where.status!==recipient.status)return {count:0};const attempt=data.attemptCount;Object.assign(recipient,{...data,...(attempt?{attemptCount:recipient.attemptCount+attempt.increment}:{})});return {count:1};},update:async({data})=>{Object.assign(recipient,data);return recipient;}},
      messagingCampaign:{findFirst:async()=>campaign,findUnique:async()=>({status:campaign.status})},
      messagingChannelConnection:{findFirst:async()=>connection},
      messagingContactIdentity:{update:async()=>{r.identityWrites++;}},
    },
  };
  const helpers={buildRecipientRenderContext:async()=>({}),emitCampaignRealtime:async()=>{},emitRecipientRealtime:async(_redis,_org,_camp,_rec,status)=>r.events.push(status),maybeCompleteCampaign:async()=>{},refreshCampaignAggregates:async()=>{}};
  const shared={isPermanentMessagingError:()=>false,MESSAGING_RESCHEDULE_REASON_CODES:new Set(),renderTemplateWithFallbacks:()=>({rendered:'fixture'}),sendMessengerHttp:async()=>{r.providerCalls++;if(options.throw)throw options.throw;return (typeof options.result==='function'?options.result(r):options.result)??{success:true,messageId:'provider-receipt-a'};}};
  const module=load('apps/worker/src/processors/messaging-send.ts',{
    '@marketingspa/database':db,'@marketingspa/shared':shared,bullmq:{UnrecoverableError:Error,DelayedError:Error},
    '../lib/messaging-campaign-eligibility':{getOrgMessagingPolicy:async()=>({channelRateLimits:{}}),checkCampaignRecipientEligibility:async()=>({eligible:true,providerMode:'MESSENGER_RESPONSE'})},
    '../lib/messaging-campaign-helpers':helpers,'../lib/encryption':{parseConnectionCredentials:()=>({})},'../lib/messaging-rate-limit':{acquireMessagingRateLimit:async()=>{options.afterRateLimit?.(r);}},'../lib/zalo-token-refresh':{ensureFreshZaloAccessToken:async()=>({accessToken:'fixture-zalo',refreshed:false})},
  },{MESSAGING_LIVE_SEND:String(live)});
  return {r,run:()=>module.processMessagingSend({data:{organizationId:'org-a',campaignId:'campaign-a',recipientId:'recipient-a'},opts:{attempts:options.attempts??1},attemptsMade:0,moveToDelayed:async time=>r.delays.push(time)},{})};
}
module.exports={messagingFixture};
