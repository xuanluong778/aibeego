const fs=require('fs'),assert=require('node:assert/strict'),{randomUUID}=require('crypto'),{spawnSync}=require('child_process');
const {PrismaClient}=require('/qa/generated-client');
const out='/results/members-sessions-20261129',root='/workspace/docs/reports/work-members-sessions-2026-11-29',results=[];
const admin=new PrismaClient();let db;
const test=async(name,fn)=>{await fn();results.push({name,status:'PASS'});console.log('PASS '+name)};
const cli=fs.readFileSync('/qa/prisma-cli','utf8').trim();
function command(args,url){const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:180000,env:{...process.env,DATABASE_URL:url}});if(r.status!==0)throw Error('Prisma migration command failed: '+(r.stderr||r.stdout).slice(-1200));}
(async()=>{
assert.ok(process.env.DATABASE_URL.includes('aibeego-work-qa-db-20261128'));
const name='aibeego_legacy_migration_'+Date.now();await admin.$executeRawUnsafe('CREATE DATABASE '+name);
const url=new URL(process.env.DATABASE_URL);url.pathname='/'+name;db=new PrismaClient({datasourceUrl:url.toString()});
await test('Original committed schema can populate an isolated legacy database',async()=>command(['db','push','--schema',root+'/schema-baseline.prisma','--skip-generate'],url.toString()));
const org=randomUUID(),role=randomUUID(),user=randomUUID(),session=randomUUID(),project=randomUUID();
await db.$executeRawUnsafe('INSERT INTO organizations(id,name,slug,updated_at) VALUES ($1,$2,$3,NOW())',org,'Legacy organization','legacy-'+org);
await db.$executeRawUnsafe('INSERT INTO roles(id,organization_id,code,name,updated_at) VALUES ($1,$2,$3,$4,NOW())',role,org,'OWNER','Owner');
await db.$executeRawUnsafe('INSERT INTO users(id,email,name,organization_id,role_id,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,NOW()-INTERVAL \'1 day\',NOW())',user,user+'@qa.invalid','Legacy owner',org,role);
await db.$executeRawUnsafe('INSERT INTO auth_sessions(id,user_id,organization_id,token_hash,expires_at) VALUES ($1,$2,$3,$4,NOW()+INTERVAL \'1 day\')',session,user,org,'legacy-hash-'+session);
await db.$executeRawUnsafe('INSERT INTO work_projects(id,organization_id,name,owner_user_id,updated_at) VALUES ($1,$2,$3,$4,NOW())',project,org,'Legacy project',user);
await test('All four actual additive SQL migrations apply to populated legacy tables',async()=>{for(const name of ['20261129090000_work_member_scope','20261129100000_work_invitation_delivery','20261129110000_auth_session_admission','20261129120000_account_resource_leases'])command(['db','execute','--schema','/qa/packages/database/prisma/schema.prisma','--file','/workspace/packages/database/prisma/migrations/'+name+'/migration.sql'],url.toString());});
await test('Legacy organization, owner, project and refresh session are preserved',async()=>{assert.equal((await db.user.findUnique({where:{id:user}})).accountScope,'FULL');assert.equal((await db.organization.findUnique({where:{id:org}})).name,'Legacy organization');assert.equal((await db.workProject.findUnique({where:{id:project}})).ownerUserId,user);assert.equal((await db.authSession.findUnique({where:{id:session}})).tokenHash,'legacy-hash-'+session);});
await test('New account scope constraint and invitation foreign key reject invalid data',async()=>{await assert.rejects(()=>db.$executeRawUnsafe('UPDATE users SET account_scope=\'INVALID\' WHERE id=$1',user));await assert.rejects(()=>db.$executeRawUnsafe('INSERT INTO registration_otps(id,email,code_hash,password_hash,name,expires_at,work_invitation_id) VALUES ($1,$2,$3,$4,$5,NOW(),$6)',randomUUID(),'invalid@qa.invalid','code','password','Invalid',randomUUID()));});
await test('New challenge and lease tables support valid isolated records',async()=>{const c=await db.authLoginChallenge.create({data:{userId:user,tokenHash:randomUUID(),expiresAt:new Date(Date.now()+60000)}});const lease=await db.accountResourceLease.create({data:{userId:user,organizationId:org,action:'qa',expiresAt:new Date(Date.now()+60000)}});assert.ok(c.id&&lease.id);assert.equal(await db.authLoginChallenge.count(),1);assert.equal(await db.accountResourceLease.count(),1);});
fs.writeFileSync(out+'/stage-8-migration.json',JSON.stringify({status:'PASS',database:name,results},null,2));
})().catch(e=>{console.error(e);fs.writeFileSync(out+'/stage-8-migration.json',JSON.stringify({status:'FAIL',results,error:e.stack},null,2));process.exitCode=1}).finally(async()=>{await db?.$disconnect();await admin.$disconnect()});
