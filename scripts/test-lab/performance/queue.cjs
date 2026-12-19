const assert=require('node:assert/strict');
const p=require('./profiles.cjs');
module.exports=[
 {title:'Trước/sau Redis thật: giữ nguyên 50 payload/opts/thứ tự, giảm vòng enqueue',input:{recipients:50,samples:9,warmup:2},expected:{count:50,add:0,bulk:1,next:1,identical:true},async run(ctx){let before,after;const bt=[],at=[];for(let i=0;i<11;i++){before=await p.dispatch(ctx,true);after=await p.dispatch(ctx);assert.deepEqual(after.jobs,before.jobs);if(i>=2){bt.push(before.elapsedMs);at.push(after.elapsedMs);}}p.record(ctx,'dispatch',{before:{...p.timing(bt),calls:before.calls,count:before.count},after:{...p.timing(at),calls:after.calls,count:after.count}});return {count:after.count,...after.calls,identical:true};}},
 {title:'Chunk dưới 50 giữ cursor và không tạo continuation',input:{recipients:17},expected:{count:17,next:0,cursor:'recipient-016'},async run(ctx){const r=await p.dispatch(ctx,false,{count:17});return {count:r.count,next:r.calls.next,cursor:r.result.cursor};}},
 {title:'Chunk rỗng không enqueue',input:{recipients:0},expected:{count:0,bulk:0,next:0},async run(ctx){const r=await p.dispatch(ctx,false,{count:0});return {count:r.count,bulk:r.calls.bulk,next:r.calls.next};}},
 {title:'Chiến dịch PAUSED không tạo job',input:{status:'PAUSED',recipients:50},expected:{count:0,bulk:0,next:0},async run(ctx){const r=await p.dispatch(ctx,false,{status:'PAUSED'});return {count:r.count,bulk:r.calls.bulk,next:r.calls.next};}},
 {title:'Replay cùng jobId không tăng số job',input:{recipients:50,replay:true},expected:{count:50,unique:50},async run(ctx){const r=await p.dispatch(ctx,false,{replay:true});return {count:r.count,unique:new Set(r.jobs.map(j=>j.id)).size};}},
 {title:'Lỗi sau khi enqueue một phần, retry không trùng job/cursor',input:{firstAttempt:10,retry:50},expected:{firstFailure:true,count:50,bulk:2,next:1},async run(ctx){const r=await p.dispatch(ctx,false,{partialFailure:true});return {firstFailure:r.firstFailure,count:r.count,bulk:r.calls.bulk,next:r.calls.next};}},
 {title:'Typecheck entry queue/API/aggregate và dependency',input:{emit:false},expected:{diagnostics:0,emit:false},run:({directory})=>require('./typecheck.cjs')(directory)},
];
