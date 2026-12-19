// Integration acceptance for the disposable QA containers only.
const assert = require('node:assert/strict');
const { randomUUID, createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
assert.equal(process.env.SECURITY_RELEASE_QA, '1');
const dbUrl = new URL(process.env.DATABASE_URL);
assert.equal(dbUrl.hostname, 'postgres');
assert.equal(dbUrl.pathname, '/security_qa');
assert.equal(process.env.REDIS_URL, 'redis://redis:6379');
const { prisma: db } = require('@marketingspa/database');
const shared = require('@marketingspa/shared');
const bcrypt = require('bcryptjs');
const { ConfigService } = require('@nestjs/config');
const Redis = require('ioredis');
const { RateLimitService } = require('./dist/common/services/rate-limit.service');
const { signUploadPath } = require('./dist/common/uploads/upload-signed-url');
const base = 'http://127.0.0.1:4000';
const result = [];
const lab = process.env.LAB_REPORT === '1' ? require('./test-lab/events.cjs') : null;
const runId = process.env.LAB_FIXTURE_ID || randomUUID().slice(0,8);
let labCaseIndex = 0;
const labTarget = Number(process.env.LAB_ONLY_CASE || 0);
const password = 'Fixture-only-password-7!';
async function check(name, fn) {
  const number = ++labCaseIndex;
  const preparing = labTarget && number < labTarget;
  const execute = async () => {
    lab?.emit({type:preparing?'setup-progress':'case-start',status:'RUNNING',id:lab.context.getStore(),title:(preparing?'Chuẩn bị điều kiện: ':'')+name,layer:'HTTP API + PostgreSQL/Redis thật trong sandbox',input:{fixtureId:runId,fixtureCode:fn.toString()}});
    try { await fn(); result.push({name,status:'PASS'}); console.log('PASS '+name); lab?.emit({type:preparing?'setup-progress':'case-end',title:preparing?'Đã chuẩn bị điều kiện trước test':undefined,status:'PASS'}); }
    catch(error) { lab?.emit({type:preparing?'error':'case-end',status:'FAILED',error:error.message}); throw error; }
  };
  if (lab) {
    await lab.context.run((preparing?'PREP-':'API-')+String(number).padStart(3,'0'),execute);
    if(labTarget===number){const done=new Error('Selected test finished');done.code='LAB_SELECTED_DONE';throw done;}
    return;
  }
  return execute();
}
async function request(route, token, body, method = 'GET') {
  const headers = token ? { Authorization: 'Bearer '+token } : {};
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(base+route, { method, headers, body: body ? body instanceof FormData ? body : JSON.stringify(body) : undefined });
  const text = await response.text();
  let data; try { data=JSON.parse(text); } catch { data=text; }
  lab?.emit({type:'request',title:method+' '+route.split('?')[0],status:'OBSERVED',input:{method,path:route,authenticated:Boolean(token),body:body instanceof FormData?Object.fromEntries([...body.entries()].map(([k,v])=>[k,typeof v==='string'?v:{filename:v.name,bytes:v.size,type:v.type}])):body},actual:{status:response.status,body:data},expected:'Đối chiếu bằng các assertion tiếp theo; nhận HTTP thành công chưa có nghĩa test đạt'});
  return { status: response.status, data, headers: response.headers, method, route };
}
function ok(response) { assert.equal(response.status,response.method==='POST'?201:200,JSON.stringify({path:response.route,method:response.method,message:response.data?.message})); }
async function login(email, secret = password) {
  const response = await request('/api/v1/auth/login', null, { email, password: secret }, 'POST'); ok(response);
  const cookie = response.headers.get('set-cookie') || '';
  assert.ok(cookie.includes('HttpOnly')); assert.ok(cookie.includes('Secure'));
  const refresh = /ms_refresh_token=([^;]+)/.exec(cookie)?.[1];
  assert.ok(refresh); assert.ok(response.data.accessToken);
  return { access:response.data.accessToken, refresh:decodeURIComponent(refresh), user:response.data.user };
}
async function main() {
  await check('API ready with real disposable PostgreSQL and Redis', async () => { const r=await request('/api/v1/ready'); assert.equal(r.status,200); assert.equal(r.data.checks.postgres,true); assert.equal(r.data.checks.redis,true); });
  const hash = await bcrypt.hash(password,12);
  const a=await db.organization.create({ data:{ name:'QA Security A', slug:'qa-security-a-'+runId } });
  const b=await db.organization.create({ data:{ name:'QA Security B', slug:'qa-security-b-'+runId } });
  const plan=await db.subscriptionPlan.create({ data:{ code:'QA_LEGACY_'+runId, name:'QA only', priceMonthly:0 } });
  for (const organizationId of [a.id,b.id]) await db.subscription.create({ data:{ organizationId, planId:plan.id, status:'ACTIVE', currentPeriodStart:new Date(Date.now()-60000), currentPeriodEnd:new Date(Date.now()+86400000) } });
  const role = async (organizationId, code, permissions=[]) => {
    const r=await db.role.create({data:{organizationId,code,name:code}});
    for(const code of permissions){const p=await db.permission.upsert({where:{code},create:{code,name:code,module:'qa'},update:{}});await db.rolePermission.create({data:{roleId:r.id,permissionId:p.id}});}
    return r;
  };
  const ownerRole=await role(a.id,'OWNER');
  const hrRole=await role(a.id,'HR',['hrm.employee.read','hrm.employee.write','hrm.account.manage','hrm.document.read','hrm.document.write']);
  const readRole=await role(a.id,'TECHNICIAN',['hrm.employee.read','hrm.document.read']);
  const adminRole=await role(b.id,'SUPER_ADMIN');
  const employee=await db.employee.create({data:{organizationId:a.id,name:'QA Employee',status:'ACTIVE'}});
  const account=async(organizationId,r,name,employeeId)=>db.user.create({data:{organizationId,roleId:r.id,email:`qa-${name}-${runId}@example.invalid`,name:'QA '+name,passwordHash:hash,emailVerifiedAt:new Date(),...(employeeId?{employeeId}:{})}});
  const owner=await account(a.id,ownerRole,'owner');
  const hr=await account(a.id,hrRole,'hr');
  const viewer=await account(a.id,readRole,'viewer');
  const target=await account(a.id,readRole,'target',employee.id);
  const admin=await account(b.id,adminRole,'admin');
  const auth={};
  for (const [name,user] of Object.entries({owner,hr,viewer,target,admin})) auth[name]=await login(user.email);
  await check('Production-mode login issues Secure/HttpOnly refresh cookies',async()=>assert.ok(auth.owner.access));
  await check('Legacy registration is denied without creating a user',async()=>{
    const email=`qa-legacy-${runId}@example.invalid`;
    const r=await request('/api/v1/auth/register',null,{email,password,name:'QA Legacy',organizationName:'QA Legacy'},'POST');
    assert.equal(r.status,403);assert.equal(r.data.code,'REGISTRATION_OTP_REQUIRED');assert.equal(await db.user.count({where:{email}}),0);assert.equal(r.headers.get('set-cookie'),null);
  });
  await check('Employee detail never returns credential fields or embedded contracts',async()=>{
    const r=await request('/api/v1/hrm/employees/'+employee.id,auth.viewer.access);ok(r);
    assert.ok(r.data.user.email);assert.equal(r.data.user.passwordHash,undefined);assert.equal(r.data.user.googleSub,undefined);assert.equal(r.data.contracts,undefined);
  });
  await check('Branch RBAC denies staff and allows owner within its organization',async()=>{
    const denied=await request('/api/v1/organizations/branches',auth.viewer.access,{name:'Denied fixture'},'POST');assert.equal(denied.status,403);
    const allowed=await request('/api/v1/organizations/branches',auth.owner.access,{name:'QA Branch'},'POST');ok(allowed);assert.equal(allowed.data.organizationId,a.id);
    const foreign=await db.branch.create({data:{organizationId:b.id,name:'Other fixture'}});
    const other=await request('/api/v1/organizations/branches/'+foreign.id,auth.owner.access,{name:'Not allowed'},'PATCH');assert.equal(other.status,404);
  });
  let document;
  await check('HR upload and authenticated download preserve exact file bytes',async()=>{
    const form=new FormData();form.set('title','QA private document');form.set('type','OTHER');form.set('file',new Blob(['private QA fixture'],{type:'text/plain'}),'fixture.txt');
    const uploaded=await request(`/api/v1/hrm/employees/${employee.id}/documents/upload`,auth.hr.access,form,'POST');ok(uploaded);document=uploaded.data;
    assert.equal(document.fileUrl,`/api/v1/hrm/documents/${document.id}/download`);
    const file=await request(document.fileUrl,auth.viewer.access);ok(file);assert.equal(file.data,'private QA fixture');assert.ok(file.headers.get('content-disposition').startsWith('attachment;'));assert.equal(file.headers.get('x-content-type-options'),'nosniff');
  });
  await check('Raw HR file URL remains denied with a valid legacy signature',async()=>{
    const signature=signUploadPath(document.fileKey);
    const r=await request(`/uploads/${document.fileKey}?exp=${signature.exp}&sig=${signature.sig}`,auth.owner.access);assert.equal(r.status,403);
  });
  await check('HR document download rechecks revoked permission despite cached JWT user',async()=>{
    const permission=await db.permission.findUniqueOrThrow({where:{code:'hrm.document.read'}});
    await db.rolePermission.deleteMany({where:{roleId:readRole.id,permissionId:permission.id}});
    const r=await request(document.fileUrl,auth.viewer.access);assert.equal(r.status,403);
  });
  await check('HR document rejects another organization path and archived downloads',async()=>{
    const bad=await request(`/api/v1/hrm/employees/${employee.id}/documents`,auth.hr.access,{title:'Wrong file',type:'OTHER',fileUrl:`/uploads/hrm/${b.id}/fixture.txt`},'POST');assert.equal(bad.status,400);
    ok(await request('/api/v1/hrm/documents/'+document.id,auth.hr.access,null,'DELETE'));
    assert.equal((await request(document.fileUrl,auth.owner.access)).status,404);
  });
  await check('HR reset password invalidates current access and refresh tokens',async()=>{
    ok(await request(`/api/v1/hrm/employees/${employee.id}/account/reset-password`,auth.hr.access,{password:'New-fixture-password-8!'},'POST'));
    assert.equal((await request('/api/v1/auth/me',auth.target.access)).status,401);
    assert.equal((await request('/api/v1/auth/refresh',null,{refreshToken:auth.target.refresh},'POST')).status,401);
    auth.target=await login(target.email,'New-fixture-password-8!');
  });
  await check('HR termination atomically disables account and its new session',async()=>{
    ok(await request('/api/v1/hrm/employees/'+employee.id,auth.hr.access,{status:'TERMINATED'},'PATCH'));
    const row=await db.user.findUniqueOrThrow({where:{id:target.id}});assert.equal(row.isActive,false);
    assert.equal((await request('/api/v1/auth/me',auth.target.access)).status,401);
    assert.equal((await db.employee.findUniqueOrThrow({where:{id:employee.id}})).isActive,false);
  });
  await check('Concurrent reset and refresh cannot leave a usable old session',async()=>{
    const e=await db.employee.create({data:{organizationId:a.id,name:'QA race employee'}});
    const u=await account(a.id,readRole,'reset-race',e.id),session=await login(u.email);
    const [reset,refresh]=await Promise.all([
      request(`/api/v1/hrm/employees/${e.id}/account/reset-password`,auth.hr.access,{password:'Race-fixture-password-9!'},'POST'),
      request('/api/v1/auth/refresh',null,{refreshToken:session.refresh},'POST'),
    ]);
    ok(reset);assert.ok([201,401].includes(refresh.status));
    assert.equal(await db.authSession.count({where:{userId:u.id,revokedAt:null}}),0);
    assert.equal((await request('/api/v1/auth/me',session.access)).status,401);
    if(refresh.data.accessToken)assert.equal((await request('/api/v1/auth/me',refresh.data.accessToken)).status,401);
  });
  await check('Concurrent organization lock and refresh leave no active sessions',async()=>{
    const [locked,refresh]=await Promise.all([
      request(`/api/v1/admin/organizations/${a.id}/status`,auth.admin.access,{isActive:false,reason:'QA race only'},'PATCH'),
      request('/api/v1/auth/refresh',null,{refreshToken:auth.owner.refresh},'POST'),
    ]);
    ok(locked);assert.ok([201,401].includes(refresh.status));
    assert.equal(await db.authSession.count({where:{organizationId:a.id,revokedAt:null}}),0);
    if(refresh.data.accessToken)assert.equal((await request('/api/v1/auth/me',refresh.data.accessToken)).status,401);
    ok(await request(`/api/v1/admin/organizations/${a.id}/status`,auth.admin.access,{isActive:true,reason:'QA race cleanup'},'PATCH'));
  });
  await check('Organization lock/unlock never resurrects previous access/refresh',async()=>{
    ok(await request(`/api/v1/admin/organizations/${a.id}/status`,auth.admin.access,{isActive:false,reason:'QA fixture only'},'PATCH'));
    assert.equal((await request('/api/v1/auth/me',auth.owner.access)).status,401);
    assert.equal((await request('/api/v1/auth/refresh',null,{refreshToken:auth.owner.refresh},'POST')).status,401);
    ok(await request(`/api/v1/admin/organizations/${a.id}/status`,auth.admin.access,{isActive:true,reason:'QA fixture only'},'PATCH'));
    assert.equal((await request('/api/v1/auth/me',auth.owner.access)).status,401);
    assert.equal((await request('/api/v1/auth/refresh',null,{refreshToken:auth.owner.refresh},'POST')).status,401);
    auth.owner=await login(owner.email);
  });
  const spec=shared.createEmptyLandingPageSpec();spec.seo.title='QA public page';spec.blocks=[{id:'hero',type:'Hero',enabled:true,headline:'Security release fixture',ctaLabel:'QA'}];
  const slug='qa-security-'+runId;
  const pages=[];for(const organizationId of [a.id,b.id]) pages.push(await db.landingPage.create({data:{organizationId,name:'QA Landing',slug,status:'PUBLISHED',draftSpec:spec,publishedSpec:spec,publishedAt:new Date()}}));
  await check('Ambiguous public slug rejects page, scope, tracking and lead; explicit scope stays correct',async()=>{
    for(const suffix of ['', '/cache-scope'])assert.equal((await request('/api/v1/landing-pages/public/'+slug+suffix)).status,404);
    assert.equal((await request('/api/v1/landing-pages/public/'+slug+'/events',null,{eventType:'PAGE_VIEW'},'POST')).status,404);
    assert.equal((await request('/api/v1/landing-pages/public/'+slug+'/lead',null,{fields:{name:'QA fixture'}},'POST')).status,404);
    const scoped=await request('/api/v1/landing-pages/public/'+slug+'?organizationId='+a.id);ok(scoped);assert.equal(scoped.data.cacheScope.pageId,pages[0].id);
  });
  await db.landingPage.update({where:{id:pages[1].id},data:{status:'DRAFT'}});
  await check('Real Redis Lua enforces shared limits between two service instances',async()=>{
    const redis=new Redis(process.env.REDIS_URL);await new Promise((resolve,reject)=>{redis.once('ready',resolve);redis.once('error',reject);});
    const config=new ConfigService({RATE_LIMIT_GLOBAL_CHECKS_PER_MINUTE:60000});
    const first=new RateLimitService(redis,config),second=new RateLimitService(redis,config),key='qa-real-'+runId;
    try { await first.assertWithinLimit(key,2,1000);await second.assertWithinLimit(key,2,1000);await assert.rejects(first.assertWithinLimit(key,2,1000),e=>e.getStatus()===429); }
    finally {first.onModuleDestroy();second.onModuleDestroy();redis.disconnect();}
  });
  const browserForm=new FormData();browserForm.set('title','QA browser document');browserForm.set('type','OTHER');browserForm.set('file',new Blob(['private browser fixture'],{type:'text/plain'}),'browser-fixture.txt');
  const browserDocument=await request(`/api/v1/hrm/employees/${employee.id}/documents/upload`,auth.owner.access,browserForm,'POST');ok(browserDocument);
  fs.writeFileSync('/app/qa-integration-report.json',JSON.stringify({passed:result.length,results:result,fixtures:{slug,employeeId:employee.id,ownerEmail:owner.email,hrEmail:hr.email,browserDocumentId:browserDocument.data.id}},null,2));
  console.log(JSON.stringify({passed:result.length,failed:0,productionDataUsed:false}));
}
main().catch(error=>{if(error.code!=='LAB_SELECTED_DONE'){console.error(error.stack);process.exitCode=1;}}).finally(()=>db.$disconnect());
