const assert=require('node:assert/strict');
const {verifyOriginals}=require('./source.cjs');
const p=require('./profiles.cjs');
module.exports=[
 {title:'Xác minh snapshot trước sửa và contract fixture',input:{snapshots:4,bots:1000,active:600,recipients:900,chunk:50,events:100},expected:{snapshots:4},run(){verifyOriginals();return {snapshots:4};}},
 {title:'Đo overview qua HTTP component + Prisma/PostgreSQL thật',input:{organizationId:'org-a',samples:9,warmup:2,bots:1000,mainServicesBytes:4000},expected:{result:p.overviewOracle,reads:1,rows:1000},async run(ctx){const r=await p.overview(ctx,true);p.record(ctx,'overview',r);return {result:r.result,reads:r.reads,rows:r.rows};}},
 {title:'Đo tổng hợp chiến dịch trên PostgreSQL thật',input:{campaignId:'campaign-a',recipients:900,costEach:'0.10',statuses:9},expected:{result:p.aggregateOracle,reads:11},async run(ctx){const r=await p.aggregate(ctx,true);p.record(ctx,'aggregate',r);return {result:r.result,reads:r.reads};}},
 {title:'Đo dispatch 50 job bằng BullMQ/Redis thật, không worker gửi',input:{organizationId:'org-a',campaignId:'campaign-a',recipients:50},expected:{add:50,bulk:0,next:1,jobs:50,valid:true},async run(ctx){const r=await p.dispatch(ctx,true);assert.ok(r.jobs.every((j,i)=>j.data.organizationId==='org-a'&&j.data.campaignId==='campaign-a'&&j.attempts===4&&j.backoff.type==='exponential'&&j.backoff.delay===2000));p.record(ctx,'dispatch',r);return {...r.calls,jobs:r.count,valid:true};}},
 {title:'Đo burst realtime: React Query thật, socket/auth fixture',input:{event:'MESSAGING_CAMPAIGN_RECIPIENT',events:100,activeQuery:['automation','fixture']},expected:{invalidations:100,fetches:100,data:{value:'same-data'}},async run(ctx){const r=await p.realtime(true);p.record(ctx,'realtime',r);return {invalidations:r.invalidations,fetches:r.fetches,data:r.data};}},
];
