const {load}=require('./fixture.cjs');
const enums=names=>Object.fromEntries(names.split(' ').map(x=>[x,x]));
function emailFixture(options={}) {
  const row={id:'recipient-a',email:'fixture@example.invalid',contactId:'contact-a',status:'QUEUED',lastError:null,attemptCount:0,idempotencyKey:'key-a',contact:{name:'Fixture',email:'fixture@example.invalid',status:'SUBSCRIBED'}};
  const campaign={id:'campaign-a',status:'RUNNING',template:{subject:'Fixture',htmlBody:'Fixture',textBody:'Fixture'},senderDomain:null};
  const r={row,campaign,calls:0,events:[]};
  const apply=data=>{for(const [k,v]of Object.entries(data))row[k]=v&&typeof v==='object'&&'increment'in v?(row[k]||0)+v.increment:v;return row;};
  const lazy=fn=>({run:fn,then(resolve,reject){return Promise.resolve().then(fn).then(resolve,reject);}});
  const prisma={
    emailCampaign:{findFirst:async()=>campaign,updateMany:async({where,data})=>{if(where.status&&campaign.status!==where.status)return {count:0};Object.assign(campaign,data);return {count:1};},update:({data})=>lazy(()=>{Object.assign(campaign,data);return campaign;})},
    emailCampaignRecipient:{findFirst:async()=>structuredClone(row),count:async()=>['QUEUED','PENDING'].includes(row.status)?1:0,updateMany:async({where,data})=>{
      if(where.attemptCount!==undefined&&where.attemptCount!==row.attemptCount)return {count:0};
      if(Object.hasOwn(where,'lastError')&&typeof where.lastError!=='object'&&where.lastError!==row.lastError)return {count:0};
      if(typeof where.lastError==='object'&&where.lastError?.startsWith&&!row.lastError?.startsWith(where.lastError.startsWith))return {count:0};
      if(where.status?.in&&!where.status.in.includes(row.status))return {count:0};apply(data);return {count:1};
    },update:({data})=>lazy(()=>apply(data))},
    emailSuppression:{findFirst:async()=>null},emailEvent:{create:({data})=>lazy(()=>{r.events.push(data);return data;})},
    emailAutomation:{findMany:async()=>{if(options.followupFailure)throw Error('fixture followup failure');return [];}},
    $transaction:async ops=>{if(options.persistFailure)throw Error('fixture persistence failure');return ops.map(x=>x.run());},
  };
  class CreditError extends Error{};class PlanPolicyError extends Error{};
  const db={prisma,PlanPolicy:class{async assertFeature(){} async consume(){}},PlanPolicyError,CreditError,
    CreditLedger:class{async runPaidFeature({fn}){return fn({markProviderStarted(){}});}},
    EmailAutomationAction:enums('SEND_EMAIL'),EmailAutomationStatus:enums('ACTIVE'),EmailAutomationTrigger:enums('EMAIL_NOT_OPENED'),EmailCampaignStatus:enums('RUNNING PAUSED CANCELLED COMPLETED'),EmailContactStatus:enums('SUBSCRIBED'),EmailDomainStatus:enums('VERIFIED'),EmailEventType:enums('SENT FAILED'),EmailRecipientStatus:enums('PENDING QUEUED SENT DELIVERED OPENED CLICKED BOUNCED FAILED UNSUBSCRIBED SKIPPED'),
  };
  const provider={name:'smtp',isConfigured:()=>true,send:async()=>{r.calls++;if(options.throw)throw options.throw;return options.result??{provider:'smtp',messageId:'email-receipt-a'};}};
  const module=load('apps/worker/src/processors/email-campaign-send.ts',{
    '@marketingspa/database':db,bullmq:{UnrecoverableError:Error,Queue:class{}},
    '@marketingspa/shared':{EMAIL_SEND_ATTEMPTS:8,EMAIL_SEND_BACKOFF_MS:2500,QUEUE_NAMES:{},isPermanentEmailError:()=>!!options.permanent,resolveEmailProviderName:()=> 'smtp',rewriteEmailTrackedLinks:html=>html},
    '@marketingspa/shared/dist/email-providers/create':{createEmailProvider:()=>provider},
    '../lib/email-rate-limit':{acquireEmailSendRateLimit:async()=>{options.afterRateLimit?.(r);}},'../config':{bullConnection:{},queuePrefix:'fixture'},
  },{SMTP_FROM:'sender@example.invalid'});
  return {r,run:()=>module.processEmailCampaignSend({data:{organizationId:'org-a',campaignId:'campaign-a',recipientIds:['recipient-a']},attemptsMade:0,opts:{attempts:8}},{})};
}
module.exports={emailFixture};
