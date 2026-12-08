const assert=require('node:assert/strict'),fs=require('fs');
require('/qa/apps/api/node_modules/reflect-metadata');
const {PrismaClient}=require('/qa/generated-client');
const {WorkWorkspaceService}=require('/qa/apps/api/dist/work-management/work-workspace.service');
const db=new PrismaClient(),service=new WorkWorkspaceService(db),results=[];
async function test(name,fn){await fn();results.push({name,status:'PASS'});console.log('PASS '+name)}
async function rejects(fn){await assert.rejects(fn)}
module.exports = (async()=>{
assert.ok(process.env.DATABASE_URL.includes('aibeego-work-qa-db-20261128'));
await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
const a=await db.organization.create({data:{name:'QA sender',slug:'qa-sender'}}),b=await db.organization.create({data:{name:'QA recipient',slug:'qa-recipient'}});
const ra=await db.role.create({data:{organizationId:a.id,code:'OWNER',name:'Owner'}}),rb=await db.role.create({data:{organizationId:b.id,code:'OWNER',name:'Owner'}});
const ea=await db.employee.create({data:{organizationId:a.id,name:'Sender',email:'sender@workqa.invalid'}}),eb=await db.employee.create({data:{organizationId:a.id,name:'Bao QA',email:'recipient@workqa.invalid'}});
const u=await db.user.create({data:{organizationId:a.id,roleId:ra.id,employeeId:ea.id,email:'sender@workqa.invalid',name:'Sender',emailVerifiedAt:new Date()}}),v=await db.user.create({data:{organizationId:b.id,roleId:rb.id,email:'recipient@workqa.invalid',name:'Recipient',emailVerifiedAt:new Date()}});
const actor=x=>({...x,role:'OWNER',permissions:[]});
const p=await db.workProject.create({data:{organizationId:a.id,name:'Private QA',createdById:ea.id,ownerUserId:u.id,columns:{create:{key:'NEW',name:'New',sortOrder:0}}},include:{columns:true}});
const t=await db.workTask.create({data:{organizationId:a.id,projectId:p.id,columnId:p.columns[0].id,title:'Secret task QA',createdById:ea.id,ownerUserId:u.id,assignees:{create:{employeeId:eb.id}}}});
await test('Cross-org context denied before consent',()=>rejects(()=>service.resolveContext(actor(v),a.id)));
const i=await service.invite(actor(u),{taskId:t.id,email:v.email,employeeId:eb.id,accessLevel:'EDIT'});
await test('Invitation duplicate is idempotent',async()=>assert.equal((await service.invite(actor(u),{taskId:t.id,email:v.email,employeeId:eb.id})).id,i.id));
await test('Pending invitation hides task title and ID',async()=>{const rows=await service.invitations(actor(v));assert.equal(rows.length,1);assert.ok(!JSON.stringify(rows).includes(t.title));assert.ok(!JSON.stringify(rows).includes(t.id));});
await test('Wrong recipient cannot accept',()=>rejects(()=>service.accept(actor(u),i.id)));
await test('Concurrent acceptance creates one membership and one grant',async()=>{await Promise.all([service.accept(actor(v),i.id),service.accept(actor(v),i.id)]);assert.equal(await db.organizationMembership.count({where:{userId:v.id,organizationId:a.id}}),1);assert.equal(await db.workTaskAccess.count({where:{userId:v.id,taskId:t.id}}),1);});
await test('Guest OWNER never inherits OWNER in sender workspace',async()=>{const c=await service.resolveContext(actor(v),a.id);assert.equal(c.role,'WORK_MEMBER');assert.equal(c.employeeId,eb.id);assert.ok(!c.permissions.includes('work.project.write'));});
await test('Primary account org role employee preserved',async()=>{const after=await db.user.findUnique({where:{id:v.id}});assert.equal(after.organizationId,b.id);assert.equal(after.roleId,rb.id);assert.equal(after.employeeId,null);});
await test('Guest cannot invite self to unrelated task',()=>rejects(async()=>service.invite(await service.resolveContext(actor(v),a.id),{projectId:p.id,email:v.email})));
await test('Same-org employee mismatch rejected',()=>rejects(()=>service.invite(actor(u),{taskId:t.id,email:v.email,employeeId:ea.id})));
await test('Revocation is immediately effective despite cached auth',async()=>{await db.organizationMembership.update({where:{userId_organizationId:{userId:v.id,organizationId:a.id}},data:{status:'REVOKED'}});await rejects(()=>service.resolveContext(actor(v),a.id));await db.organizationMembership.update({where:{userId_organizationId:{userId:v.id,organizationId:a.id}},data:{status:'ACTIVE'}});});
const exp=await service.invite(actor(u),{taskId:t.id,email:v.email});await db.workWorkspaceInvitation.update({where:{id:exp.id},data:{expiresAt:new Date(0)}});
await test('Expired invitation rejected',()=>rejects(()=>service.accept(actor(v),exp.id)));
await test('Unverified email cannot accept',async()=>{await db.workWorkspaceInvitation.update({where:{id:exp.id},data:{expiresAt:new Date(Date.now()+100000)}});await db.user.update({where:{id:v.id},data:{emailVerifiedAt:null}});await rejects(()=>service.accept(actor(v),exp.id));await db.user.update({where:{id:v.id},data:{emailVerifiedAt:new Date()}});});
fs.writeFileSync('/results/qa-fixture.json',JSON.stringify({organizationA:a.id,organizationB:b.id,sender:u.id,recipient:v.id,senderEmployee:ea.id,recipientEmployee:eb.id,project:p.id,task:t.id,roleA:ra.id,roleB:rb.id}));
fs.writeFileSync('/results/stage-2-tests.json',JSON.stringify({status:'PASS',results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
