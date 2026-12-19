const assert=require('node:assert/strict'),http=require('node:http');
const {performance}=require('node:perf_hooks');
const {file,harness,load}=require('./source.cjs');
const {emit}=require('../events.cjs');
const samples=9,warmup=2;
const overviewOracle={botsTotal:1000,botsActive:600,sourcesTotal:7,channelsTotal:2,conversationsTotal:3,leadsToday:4,monthlyRepliesUsed:5,monthlyReplyLimit:10,repliesRemaining:5};
const aggregateOracle={totalRecipients:900,eligibleCount:600,excludedCount:300,queuedCount:100,sentCount:400,deliveredCount:100,readCount:100,repliedCount:100,failedCount:100,optOutCount:100,actualCost:'90'};
function timing(values){const v=[...values].sort((a,b)=>a-b);return {samples:v.length,p50Ms:+v[Math.floor(v.length*.5)].toFixed(3),p95Ms:+v[Math.min(v.length-1,Math.ceil(v.length*.95)-1)].toFixed(3)};}
function instrument(delegate,stats){
  // Fixture data is immutable during each profile. Capture serialized size during warm-up only:
  // repeatedly stringifying a multi-MB bot list would distort the latency we are measuring.
  const sizes=new Map();
  return new Proxy(delegate,{get(target,key){const method=target[key];if(typeof method!=='function')return method;return async(...args)=>{
    stats.reads++;const value=await method.apply(target,args);stats.rows+=Array.isArray(value)?value.length:1;
    const queryKey=JSON.stringify([key,args]);if(!sizes.has(queryKey))sizes.set(queryKey,Buffer.byteLength(JSON.stringify(value)));
    stats.bytes+=sizes.get(queryKey);return value;
  };}});
}
async function overview(ctx,before=false,organizationId='org-a'){
  const stats={reads:0,rows:0,bytes:0};
  const service=harness.methods(file('overview',before),['getOverview'],{ChatbotBotStatus:ctx.generated.ChatbotBotStatus});
  service.prisma={chatbotBot:instrument(ctx.db.chatbotBot,stats),ragKbDocument:{count:async()=>7},chatbotChannel:{count:async()=>2},chatbotConversation:{count:async()=>3},chatbotLead:{count:async()=>4}};
  service.getUsageSnapshot=async()=>({used:5,limit:10,remaining:5});
  // This HTTP harness executes the service method; authentication/other counts are fixtures, not full Nest API.
  const server=http.createServer(async(req,res)=>{try{const value=await service.getOverview(organizationId);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(value));}catch(e){res.writeHead(500);res.end(JSON.stringify({error:e.message}));}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/fixture/overview',values=[];let result;
  try{for(let i=0;i<samples+warmup;i++){const t=performance.now();const response=await fetch(url);assert.equal(response.status,200);result=await response.json();if(i>=warmup)values.push(performance.now()-t);}}
  finally{await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));assert.equal(server.listening,false);}
  return {...timing(values),reads:stats.reads/(samples+warmup),rows:stats.rows/(samples+warmup),bytes:stats.bytes/(samples+warmup),result};
}
async function aggregate(ctx,before=false,campaignId='campaign-a'){
  const stats={reads:0,rows:0,bytes:0};let result;
  const prisma={messagingCampaignRecipient:instrument(ctx.db.messagingCampaignRecipient,stats),messagingCampaign:{update:async({data})=>{result={...data,actualCost:String(data.actualCost)};return data;}}};
  const method=harness.functions(file('aggregate',before),['refreshCampaignAggregates'],{prisma,MessagingCampaignRecipientStatus:ctx.generated.MessagingCampaignRecipientStatus,Prisma:ctx.generated.Prisma});
  const values=[];for(let i=0;i<samples+warmup;i++){const t=performance.now();await method.refreshCampaignAggregates(campaignId);if(i>=warmup)values.push(performance.now()-t);}
  return {...timing(values),reads:stats.reads/(samples+warmup),rows:stats.rows/(samples+warmup),bytes:stats.bytes/(samples+warmup),result};
}
async function dispatch(ctx,before=false,options={}){
  const {Queue}=require('bullmq');const prefix='perf-'+ctx.runId;
  const send=new Queue('send',{connection:{host:'127.0.0.1',port:ctx.redisPort},prefix}),next=new Queue('dispatch',{connection:{host:'127.0.0.1',port:ctx.redisPort},prefix});
  const constants=load('packages/shared/src/messaging-queue.ts',{}),n=options.count??constants.MESSAGING_DISPATCH_CHUNK_SIZE;
  const recipients=Array.from({length:n},(_,i)=>({id:'recipient-'+String(i).padStart(3,'0'),idempotencyKey:'recipient-job-'+i}));
  const calls={add:0,bulk:0,next:0};
  let firstFailure=false;
  const queue={add:(...args)=>{calls.add++;return send.add(...args);},addBulk:async(jobs)=>{calls.bulk++;if(options.partialFailure&&!firstFailure){firstFailure=true;await send.addBulk(jobs.slice(0,10));throw Error('fixture partial bulk failure');}return send.addBulk(jobs);}};
  const mod=load(file('dispatch',before),{'@marketingspa/database':{prisma:{messagingCampaign:{findFirst:async()=>({status:options.status||'RUNNING'})},messagingCampaignRecipient:{findMany:async()=>recipients}},MessagingCampaignRecipientStatus:ctx.generated.MessagingCampaignRecipientStatus,MessagingCampaignStatus:ctx.generated.MessagingCampaignStatus},'@marketingspa/shared':constants,'../lib/messaging-campaign-helpers':{isCampaignDispatchable:status=>status==='RUNNING',emitCampaignRealtime:async()=>{}},'../lib/messaging-queues':{sendQueue:()=>queue,dispatchQueue:()=>({add:(...args)=>{calls.next++;return next.add(...args);}})}});
  try{
    await send.obliterate({force:true});await next.obliterate({force:true});
    const t=performance.now();let result;
    try{result=await mod.processMessagingCampaignDispatch({data:{organizationId:'org-a',campaignId:'campaign-a'}},ctx.redis);}catch(e){if(!options.partialFailure||e.message!=='fixture partial bulk failure')throw e;result=await mod.processMessagingCampaignDispatch({data:{organizationId:'org-a',campaignId:'campaign-a'}},ctx.redis);}
    const ms=performance.now()-t;const jobs=(await send.getJobs(['waiting'],0,-1,true)).map(j=>({id:j.id,name:j.name,data:j.data,attempts:j.opts.attempts,backoff:j.opts.backoff}));
    if(options.replay)await mod.processMessagingCampaignDispatch({data:{organizationId:'org-a',campaignId:'campaign-a'}},ctx.redis);
    const count=await send.getWaitingCount();
    return {elapsedMs:+ms.toFixed(3),calls,jobs,count,result,firstFailure};
  }finally{await send.obliterate({force:true});await next.obliterate({force:true});await send.close();await next.close();}
}
async function realtime(before=false,options={}){
  const {QueryClient,QueryObserver}=require('@tanstack/query-core');
  const qc=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:Infinity}}});let fetches=0,invalidations=0,effect,cleanup,closed=0,redirect=null;
  const original=qc.invalidateQueries.bind(qc);qc.invalidateQueries=(...args)=>{invalidations++;return original(...args);};
  const key=['automation','fixture'];const queryFn=async()=>{fetches++;return {value:'same-data'};};await qc.fetchQuery({queryKey:key,queryFn});
  const observer=new QueryObserver(qc,{queryKey:key,queryFn,staleTime:Infinity});const unsubscribe=observer.subscribe(()=>{});
  const handlers={};const socket={on:(name,fn)=>{handlers[name]=fn;return socket;},connect:()=>socket,disconnect:()=>socket};
  const events=harness.constants('packages/shared/src/constants.ts',['WS_EVENTS']).WS_EVENTS;
  const bindings={'react':{createContext:()=>({Provider:'provider'}),useContext:()=>null,useEffect:fn=>{effect=fn;},useRef:()=>({current:null}),useState:()=>[false,()=>{}]},'react/jsx-runtime':{jsx:(type,props)=>({type,props})},'socket.io-client':{io:()=>socket},'@tanstack/react-query':{useQueryClient:()=>qc},'@marketingspa/shared':{WS_EVENTS:events},'@/lib/api-client':{apiClient:async()=>({})},'@/lib/auth-storage':{authStorage:{isAuthenticated:()=>true,getAccessToken:()=> 'fixture',clear(){}}},'@/lib/lead-query-sync':{invalidateLeadWorkspace(){}},'@/hooks/use-auth':{useCurrentUser:()=>({data:{id:'user-a',organizationId:'org-a'}})}};
  if(!before)bindings['@/lib/realtime-query-invalidator']=load('apps/web/src/lib/realtime-query-invalidator.ts',{});
  const module=load(file('realtime',before),bindings,{window:{location:{origin:'http://localhost:8080',hostname:'localhost',replace:p=>{redirect=p;}},addEventListener(){},removeEventListener(){}},BroadcastChannel:class{close(){closed++;}}});
  const tree=module.RealtimeProvider({children:'unchanged-child'});cleanup=effect();fetches=0;invalidations=0;
  try{const t=performance.now();for(let i=0;i<(options.events??100);i++)handlers[events.MESSAGING_CAMPAIGN_RECIPIENT]({});if(options.revoke)handlers['auth:session-revoked']();if(options.dispose){cleanup();cleanup=null;}
    await new Promise(r=>setTimeout(r,10));
    return {elapsedMs:+(performance.now()-t).toFixed(3),invalidations,fetches,tree,redirect,data:qc.getQueryData(key)};
  }finally{if(cleanup)cleanup();unsubscribe();qc.clear();assert.equal(closed,1);}
}
function record(ctx,name,data){ctx.metrics[name]=data;emit({type:'measurement',title:name,input:{samples:data.samples??data.before?.samples??1,warmup:data.samples||data.before?.samples?warmup:0,environment:'isolated component/DB/Redis; providers fixture'},actual:data});}
module.exports={overview,aggregate,dispatch,realtime,record,overviewOracle,aggregateOracle,timing};
