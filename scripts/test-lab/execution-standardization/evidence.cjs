const assert=require('node:assert/strict');
const {load}=require('./fixture.cjs');
const {engineFixture}=require('./contract.cjs');
const {messagingFixture}=require('./messaging-fixture.cjs');
const cases=[];
function add(title,input,expected,run){cases.push({title,input,expected,run});}
const outcome=()=>load('apps/api/src/marketing-autopilot/orchestrator/execution-outcome.ts');
add('Biên nhận hoàn tất có đúng nguồn và mã thao tác', {module:'AUTOMATION'}, {state:'COMPLETED',source:'LOCAL_STATE',recordId:'entity-a',operation:true,time:true,providerId:false},async()=>{
  const f=engineFixture('AUTOMATION'),r=await f.engine.executeApprovedMission(f.input),p=r.actions[0].receipt;
  return {state:p.executionState,source:p.source,recordId:p.recordId,operation:/^[a-f0-9]{64}$/.test(p.operationId),time:Number.isFinite(Date.parse(p.startedAt))&&Date.parse(p.observedAt)>=Date.parse(p.startedAt),providerId:'providerId' in p};
});
add('Hoãn Facebook có biên nhận không gọi provider',{module:'CONTENT'},{state:'DEFERRED',source:'NONE',executed:0},async()=>{const f=engineFixture('CONTENT'),r=await f.engine.executeApprovedMission(f.input);return {state:r.actions[0].receipt.executionState,source:r.actions[0].receipt.source,executed:r.executed};});
add('Biên nhận lịch gửi không phải biên nhận đã gửi',{module:'CAMPAIGN'},{source:'SCHEDULE',queued:1,executed:0},async()=>{const f=engineFixture('CAMPAIGN'),r=await f.engine.executeApprovedMission(f.input);return {source:r.actions[0].receipt.source,queued:r.queued,executed:r.executed};});
add('Chạy lại cùng thao tác không lặp side effect',{repeats:2},{calls:1,sameReceipt:true},async()=>{const f=engineFixture('AUTOMATION'),a=await f.engine.executeApprovedMission(f.input),b=await f.engine.executeApprovedMission(f.input);return {calls:f.records.calls.length,sameReceipt:JSON.stringify(a.actions[0].receipt)===JSON.stringify(b.actions[0].receipt)};});
add('Hai lần chạy đồng thời chỉ nhận một claim',{concurrency:2},{calls:1,operations:1,receipts:2},async()=>{const f=engineFixture('AUTOMATION'),r=await Promise.all([f.engine.executeApprovedMission(f.input),f.engine.executeApprovedMission(f.input)]);return {calls:f.records.calls.length,operations:new Set(r.map(x=>x.actions[0].receipt.operationId)).size,receipts:r.filter(x=>x.actions[0].receipt).length};});
add('Timeout cần đối soát, không tự thử lại',{error:'ETIMEDOUT',repeats:2},{calls:1,states:['UNKNOWN','UNKNOWN']},async()=>{const f=engineFixture('AUTOMATION',{throw:Error('ETIMEDOUT access_token=fixture-secret')});const a=await f.engine.executeApprovedMission(f.input),b=await f.engine.executeApprovedMission(f.input);return {calls:f.records.calls.length,states:[a,b].map(r=>r.actions[0].executionState)};});
add('Mất lưu kết quả sau hành động không chạy lại',{persistFailure:true},{calls:1,states:['UNKNOWN','UNKNOWN'],durable:'PROCESSING'},async()=>{const f=engineFixture('AUTOMATION',{persistFailure:true}),a=await f.engine.executeApprovedMission(f.input),b=await f.engine.executeApprovedMission(f.input);return {calls:f.records.calls.length,states:[a,b].map(r=>r.actions[0].executionState),durable:f.records.asset.metadataJson.lastExecution.executionState};});
add('After-log lỗi không ghi đếm hai kết quả',{logFailure:true},{executed:1,failed:0,actions:1,calls:1,receiptSaved:true},async()=>{const f=engineFixture('AUTOMATION',{logFailure:true}),r=await f.engine.executeApprovedMission(f.input);await f.engine.executeApprovedMission(f.input);return {executed:r.executed,failed:r.failed,actions:r.actions.length,calls:f.records.calls.length,receiptSaved:f.records.asset.metadataJson.lastExecution.receipt.executionState==='COMPLETED'};});
add('EXECUTED lịch sử thiếu receipt không được tự chạy lại',{legacyStatus:'EXECUTED'},{state:'UNKNOWN',calls:0},async()=>{const f=engineFixture('AUTOMATION');f.records.asset.status='EXECUTED';const r=await f.engine.executeApprovedMission(f.input);return {state:r.actions[0].executionState,calls:f.records.calls.length};});
add('Approval rỗng không cho phép tất cả asset',{assets:[]},{blocked:1,calls:0},async()=>{const f=engineFixture('AUTOMATION');f.prisma.marketingMissionApproval.findFirst=async()=>({snapshotJson:{assets:[]}});const r=await f.engine.executeApprovedMission(f.input);return {blocked:r.blocked,calls:f.records.calls.length};});
add('Receipt bị thay đổi định danh không được replay',{tamper:'organizationId'},{state:'UNKNOWN',calls:1},async()=>{const f=engineFixture('AUTOMATION');await f.engine.executeApprovedMission(f.input);f.records.asset.metadataJson.lastExecution.receipt.organizationId='org-b';const r=await f.engine.executeApprovedMission(f.input);return {state:r.actions[0].executionState,calls:f.records.calls.length};});
add('Che credential/contact trong cả key và nội dung lỗi', {input:'fixture credential, contact, URL'}, {leaked:false,operationId:'operation-a'},()=>{
  const original={operationId:'operation-a',accessToken:'token-fixture',nested:{email:'fixture@example.invalid',phone:'0912345678'},message:'access_token=raw-fixture Bearer bearer-fixture https://provider.invalid?secret=raw-url fixture@example.invalid 0912345678'};
  const clean=outcome().safeExecutionData(original),json=JSON.stringify(clean);
  return {leaked:['token-fixture','fixture@example.invalid','0912345678','raw-fixture','bearer-fixture','raw-url'].some(x=>json.includes(x)),operationId:clean.operationId};
});
add('Log BEFORE/AFTER có cùng mã đối chiếu',{module:'AUTOMATION'},{linked:true,afterState:'COMPLETED'},async()=>{const f=engineFixture('AUTOMATION'),r=await f.engine.executeApprovedMission(f.input),before=f.records.logs.find(x=>x.phase==='BEFORE'),after=f.records.logs.find(x=>x.phase==='AFTER');return {linked:before.beforeJson.operationId===r.actions[0].receipt.operationId&&after.afterJson.receipt.operationId===before.beforeJson.operationId,afterState:after.afterJson.executionState};});
for(const [kind,options] of [['timeout',{throw:Error('ETIMEDOUT')}],['missing-id',{result:{success:true}}],['5xx',{result:{success:false,httpStatus:503,retryable:true,message:'fixture'}}]]) {
  add('Messaging '+kind+' không ghi SENT và không gửi lại',{kind},{calls:1,status:'FAILED',reason:'RECONCILIATION_REQUIRED',sentAt:false,errors:1},async()=>{
    const f=messagingFixture(true,options);let errors=0;try{await f.run();}catch{errors++;}await f.run();
    return {calls:f.r.providerCalls,status:f.r.recipient.status,reason:f.r.recipient.exclusionReason,sentAt:!!f.r.recipient.sentAt,errors};
  });
}
add('Dry-run chạy lại không tăng gửi/cooldown',{repeats:2},{providerCalls:0,identityWrites:0,status:'SKIPPED'},async()=>{const f=messagingFixture();await f.run();await f.run();return {providerCalls:f.r.providerCalls,identityWrites:f.r.identityWrites,status:f.r.recipient.status};});
add('Giữ nguyên UI/schema sau chuẩn hóa',{}, {uiUnchanged:true,schemaUnchanged:true},()=>require('./inventory.cjs')[5].run());
module.exports=cases;
const {emailFixture}=require('./email-fixture.cjs');
for(const [kind,options]of [['timeout',{throw:Error('ETIMEDOUT')}],['missing-id',{result:{provider:'smtp',messageId:''}}],['persist-failure',{persistFailure:true}]]) {
  add('Email '+kind+' cần đối soát trước khi gửi lại',{kind},{calls:1,status:'FAILED',paused:true,reconciliation:true,sentEvents:0},async()=>{
    const f=emailFixture(options);await f.run();await f.run();return {calls:f.r.calls,status:f.r.row.status,paused:f.r.campaign.status==='PAUSED',reconciliation:f.r.row.lastError.startsWith('RECONCILIATION_REQUIRED'),sentEvents:f.r.events.filter(x=>x.type==='SENT').length};
  });
}
add('Email có receipt vẫn SENT khi follow-up lỗi',{followupFailure:true},{calls:1,status:'SENT',receipt:'email-receipt-a',sentEvents:1},async()=>{const f=emailFixture({followupFailure:true});await f.run();await f.run();return {calls:f.r.calls,status:f.r.row.status,receipt:f.r.row.providerMessageId,sentEvents:f.r.events.filter(x=>x.type==='SENT').length};});
add('Email hai worker đồng thời không gửi trùng',{concurrency:2},{calls:1,sentEvents:1},async()=>{const f=emailFixture();await Promise.all([f.run(),f.run()]);return {calls:f.r.calls,sentEvents:f.r.events.filter(x=>x.type==='SENT').length};});
add('Email bị provider từ chối rõ ràng không giữ cả chiến dịch để đối soát',{permanent:true},{calls:1,status:'FAILED',paused:false,failed:1},async()=>{const f=emailFixture({throw:Error('MessageRejected'),permanent:true}),r=await f.run();return {calls:f.r.calls,status:f.r.row.status,paused:f.r.campaign.status==='PAUSED',failed:r.failed};});
const {autoPostFixture}=require('./auto-post-fixture.cjs');
for(const immediate of [false,true]) {
  add('Facebook '+(immediate?'đăng ngay':'lên lịch')+' timeout không cho đăng lại',{immediate},{calls:1,status:'PUBLISHING',reconciliation:true},async()=>{const f=autoPostFixture({immediate,throw:Error('ETIMEDOUT')});for(let i=0;i<2;i++){try{await f.run();}catch{}}return {calls:f.r.calls,status:f.r.row.status,reconciliation:f.r.row.errorMessage.startsWith('RECONCILIATION_REQUIRED')};});
  add('Facebook '+(immediate?'đăng ngay':'lên lịch')+' giữ receipt khi log lỗi',{immediate},{calls:1,status:'PUBLISHED',receipt:'graph-post-a'},async()=>{const f=autoPostFixture({immediate,logFailure:true});await f.run();await f.run();return {calls:f.r.calls,status:f.r.row.status,receipt:f.r.row.facebookPostId};});
}
const {autoPostWorkerFixture}=require('./auto-post-fixture.cjs');
add('Worker Facebook timeout giữ claim để đối soát',{worker:true},{calls:1,status:'PUBLISHING',reconciliation:true},async()=>{const f=autoPostWorkerFixture({throw:Error('ETIMEDOUT')});for(let i=0;i<2;i++){try{await f.run();}catch{}}return {calls:f.r.calls,status:f.r.row.status,reconciliation:f.r.row.errorMessage.startsWith('RECONCILIATION_REQUIRED')};});
add('Worker Facebook không mất receipt khi log lỗi',{worker:true},{calls:1,status:'PUBLISHED',receipt:'graph-post-a'},async()=>{const f=autoPostWorkerFixture({logFailure:true});await f.run();await f.run();return {calls:f.r.calls,status:f.r.row.status,receipt:f.r.row.facebookPostId};});
