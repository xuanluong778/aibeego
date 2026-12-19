const {harness,HttpError,load}=require('./fixture.cjs');
function autoPostFixture(options={}) {
  const AutoPostStatus=Object.fromEntries('DRAFT PENDING SCHEDULED PUBLISHING PUBLISHED FAILED CANCELLED'.split(' ').map(x=>[x,x]));
  const row={id:'post-a',userId:'user-a',organizationId:'org-a',status:'SCHEDULED',approvedAt:new Date(),fanpageId:'page-a',caption:'fixture',facebookPostId:null};
  const r={row,calls:0};
  const globals={AutoPostStatus,BadRequestException:HttpError,randomUUID:()=> 'fixture',CLAIMABLE_FOR_PUBLISH:['DRAFT','PENDING','SCHEDULED','FAILED'],sanitizePublishErrorMessage:s=>s,friendlyPublishError:s=>s,isPermanentPublishError:s=>s?.includes('MISSING_PERMISSION')};
  const m=harness.methods('apps/api/src/auto-post/auto-post.service.ts',['publishSinglePost','publishScheduledPost'],globals);
  m.prisma={autoPost:{findFirst:async()=>structuredClone(row),updateMany:async({where,data})=>{if(where.status?.in?!where.status.in.includes(row.status):where.status!==row.status)return {count:0};Object.assign(row,data);return {count:1};},update:async({data})=>{Object.assign(row,data);return structuredClone(row);}},autoPostPublishLog:{create:async()=>{if(options.logFailure)throw Error('fixture log failure');}}};
  m.requireOwnedPost=async()=>structuredClone(row);m.serializePost=x=>x;m.assertPublishable=x=>{if(x.status==='PUBLISHING')throw new HttpError('Publishing');};
  m.metrics={duplicatePublishPrevented(){}};m.facebook={logApiError:async()=>{}};m.autoPostQueue={getJob:async()=>null};m.logger={warn(){}};
  m.executePublish=async()=>{r.calls++;if(options.throw)throw options.throw;return {id:'graph-post-a',permalinkUrl:null};};
  return {r,run:()=>options.immediate?m.publishSinglePost('user-a','org-a','post-a'):m.publishScheduledPost('post-a','user-a','org-a')};
}
module.exports={autoPostFixture};
module.exports.autoPostWorkerFixture=function autoPostWorkerFixture(options={}) {
  const AutoPostStatus=Object.fromEntries('DRAFT PENDING SCHEDULED PUBLISHING PUBLISHED FAILED CANCELLED'.split(' ').map(x=>[x,x]));
  const row={id:'post-a',status:'SCHEDULED',approvedAt:new Date(),fanpageId:'page-a',caption:'fixture',facebookPostId:null};
  const r={row,calls:0};
  const prisma={autoPost:{findFirst:async()=>structuredClone(row),updateMany:async({where,data})=>{if(row.status!==where.status)return {count:0};Object.assign(row,data);return {count:1};},update:async({data})=>Object.assign(row,data)},autoPostFacebookPage:{findFirst:async()=>({id:'page-a',pageId:'fixture-page',connection:{status:'CONNECTED',scopes:['env_page_token']}})},autoPostPublishLog:{create:async()=>{if(options.logFailure)throw Error('fixture log failure');}},autoPostApiLog:{create:async()=>{}}};
  const module=load('apps/worker/src/processors/auto-post.ts',{
    '@marketingspa/database':{prisma,AutoPostStatus,AutoPostFacebookConnectionStatus:{},assertGiftProductFeature:async()=>{}},
    '../lib/auto-post-publish':{decryptSecret:()=> 'fixture',publishToFacebookPage:async()=>{r.calls++;if(options.throw)throw options.throw;return {id:'graph-post-a',permalinkUrl:null};}},
    '../lib/auto-post-publish-errors':{sanitizePublishErrorMessage:s=>s,friendlyPublishError:s=>s,isPermanentPublishError:()=>false},
    '../lib/auto-post-publish-lock':{},'../lib/meta-enforcement-gate':{DEFAULT_RESTRICTION_FILE:'fixture',loadRestrictionState:()=>({}),assertStoredFacebookTokenAllowed(){}},
  });
  return {r,run:()=>module.processAutoPostPublish({id:'job-a',data:{postId:'post-a',userId:'user-a',organizationId:'org-a'}})};
};
