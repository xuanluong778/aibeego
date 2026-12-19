const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {root}=require('./source.cjs');
const {emit}=require('../events.cjs');
function docker(args,allowFailure=false){return new Promise((resolve,reject)=>{const p=spawn('docker',args,{windowsHide:true,stdio:['ignore','pipe','pipe']});let out='',err='';const timer=setTimeout(()=>{p.kill();reject(Error('Docker timeout'));},30000);p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);p.on('error',e=>{clearTimeout(timer);reject(e);});p.on('close',code=>{clearTimeout(timer);code&&!allowFailure?reject(Error('Docker '+args[0]+': '+err)):resolve({code,out:out.trim()});});});}
async function sandbox(runId){
  const name='aibeego-perf-'+runId,label='aibeego.performance.run='+runId,network=name+'-net',pg=name+'-pg',redisName=name+'-redis';
  const resources={network:false,pg:false,redis:false};let db,redis,connected=false,oldEngine=process.env.PRISMA_QUERY_ENGINE_LIBRARY;
  async function close(){const errors=[];try{if(redis)await redis.quit();}catch(e){errors.push(e.message);}try{if(db&&connected)await db.$disconnect();}catch(e){errors.push(e.message);}if(oldEngine===undefined)delete process.env.PRISMA_QUERY_ENGINE_LIBRARY;else process.env.PRISMA_QUERY_ENGINE_LIBRARY=oldEngine;
    for(const target of [pg,redisName]){try{const info=await docker(['inspect','--format','{{json .Config.Labels}}',target],true);if(info.code===0){assert.equal(JSON.parse(info.out)['aibeego.performance.run'],runId);await docker(['rm','-f',target]);}}catch(e){errors.push(e.message);}}
    try{const info=await docker(['network','inspect','--format','{{json .Labels}}',network],true);if(info.code===0){assert.equal(JSON.parse(info.out)['aibeego.performance.run'],runId);await docker(['network','rm',network]);}assert.equal((await docker(['ps','-aq','--filter','label='+label])).out,'');assert.equal((await docker(['network','ls','-q','--filter','label='+label])).out,'');}catch(e){errors.push(e.message);}
    emit({type:'cleanup-resource',status:errors.length?'FAILED':'PASS',expected:{containers:0,networks:0,websiteWrites:false},actual:{containers:errors.length?'UNKNOWN':0,networks:errors.length?'UNKNOWN':0,websiteWrites:false,errors}});if(errors.length){const e=Error(errors.join('\n'));e.cleanupFailed=true;throw e;}}
  try{
    assert.equal((await docker(['ps','-aq','--filter','label='+label])).out,'');assert.equal((await docker(['network','ls','-q','--filter','label='+label])).out,'');
    await docker(['network','create','--label',label,'--opt','com.docker.network.bridge.host_binding_ipv4=127.0.0.1',network]);resources.network=true;
    await docker(['run','-d','--pull=never','--name',pg,'--label',label,'--network',network,'--tmpfs','/var/lib/postgresql/data:rw','-p','127.0.0.1::5432','-e','POSTGRES_HOST_AUTH_METHOD=trust','postgres:16-alpine']);resources.pg=true;
    await docker(['run','-d','--pull=never','--name',redisName,'--label',label,'--network',network,'--tmpfs','/data:rw','-p','127.0.0.1::6379','redis:7-alpine','redis-server','--save','','--appendonly','no']);resources.redis=true;
    let ready=false;for(let i=0;i<50;i++){if((await docker(['exec',pg,'pg_isready','-U','postgres'],true)).code===0){ready=true;break;}await new Promise(r=>setTimeout(r,200));}assert.ok(ready);
    const pgPort=(await docker(['port',pg,'5432/tcp'])).out.match(/^127\.0\.0\.1:(\d+)$/)?.[1],redisPort=(await docker(['port',redisName,'6379/tcp'])).out.match(/^127\.0\.0\.1:(\d+)$/)?.[1];assert.ok(pgPort&&redisPort);
    const store=path.join(root,'node_modules/.pnpm'),entry=fs.readdirSync(store).find(x=>x.startsWith('@prisma+client@'));assert.ok(entry);
    const generated=require(path.join(store,entry,'node_modules/.prisma/client/index.js'));
    if(process.platform==='win32'){const directory=path.join(root,'tmp/execution-standardization/engines',generated.Prisma.prismaVersion.engine);fs.mkdirSync(directory,{recursive:true});const {download}=require(path.join(store,'@prisma+fetch-engine@6.19.3/node_modules/@prisma/fetch-engine/dist/index.js'));const binaries=await download({binaries:{'libquery-engine':directory},binaryTargets:['windows'],version:generated.Prisma.prismaVersion.engine,showProgress:false});process.env.PRISMA_QUERY_ENGINE_LIBRARY=binaries['libquery-engine'].windows;}
    db=new generated.PrismaClient({datasources:{db:{url:'postgresql://postgres@127.0.0.1:'+pgPort+'/postgres?connection_limit=8'}}});await db.$connect();connected=true;
    const Redis=require('ioredis');redis=new Redis({host:'127.0.0.1',port:Number(redisPort),maxRetriesPerRequest:null});await redis.ping();
    emit({type:'setup-resource',status:'PASS',input:{pg,redis:redisName,network,pgPort:Number(pgPort),redisPort:Number(redisPort)},expected:{websiteWrites:false,tmpfs:true},actual:{websiteWrites:false,tmpfs:true}});
    return {db,redis,generated,redisPort:Number(redisPort),close};
  }catch(e){try{await close();}catch(cleanup){cleanup.cause=e;throw cleanup;}throw e;}
}
async function seed(ctx){
  const {db,generated}=ctx;
  for(const name of ['ChatbotBotStatus','MessagingCampaignRecipientStatus']){
    const definition=generated.Prisma.dmmf.datamodel.enums.find(e=>e.name===name);assert.ok(definition);
    await db.$executeRawUnsafe('CREATE TYPE "'+name+'" AS ENUM ('+definition.values.map(v=>"'"+(typeof v==='string'?v:v.name)+"'").join(',')+')');
  }
  for(const modelName of ['ChatbotBot','MessagingCampaignRecipient']){
    const model=generated.Prisma.dmmf.datamodel.models.find(x=>x.name===modelName);assert.ok(model);
    const columns=model.fields.filter(f=>f.kind!=='object').map(f=>{
      const q='"'+(f.dbName||f.name)+'"';let type;
      if(f.isList)type='TEXT[]';else type=f.kind==='enum'?'"'+f.type+'"':({Int:'INTEGER',BigInt:'BIGINT',Float:'DOUBLE PRECISION',Decimal:'DECIMAL(18,2)',Boolean:'BOOLEAN',DateTime:'TIMESTAMP(3)',Json:'JSONB',Bytes:'BYTEA'})[f.type]||'TEXT';
      let def=f.isList?"'{}'":f.type==='Json'?"'{}'":f.type==='DateTime'?'CURRENT_TIMESTAMP':f.type==='Boolean'?'false':['Int','BigInt','Float','Decimal'].includes(f.type)?'0':"''";
      if(f.kind==='enum'){const value=generated.Prisma.dmmf.datamodel.enums.find(e=>e.name===f.type).values[0];def="'"+(typeof value==='string'?value:value.name)+"'";}
      return q+' '+type+(f.name==='id'?' PRIMARY KEY':'')+(f.isRequired?' NOT NULL':'')+' DEFAULT '+def;
    });
    await db.$executeRawUnsafe('CREATE TABLE "'+(model.dbName||model.name)+'" ('+columns.join(',')+')');
  }
  await db.$executeRawUnsafe("CREATE INDEX bot_org_status ON chatbot_bots(organization_id,status)");
  await db.$executeRawUnsafe("CREATE INDEX recipient_campaign_status ON messaging_campaign_recipients(campaign_id,status)");
  await db.$executeRawUnsafe("INSERT INTO chatbot_bots (id,organization_id,bot_name,status,main_services) SELECT 'bot-'||i,'org-a','Fixture '||i,(CASE WHEN i<=600 THEN 'ACTIVE' ELSE 'DRAFT' END)::\"ChatbotBotStatus\",repeat('fixture ',500) FROM generate_series(1,1000) i");
  await db.$executeRawUnsafe("INSERT INTO chatbot_bots (id,organization_id,bot_name,status) SELECT 'other-'||i,'org-b','Other', 'ACTIVE' FROM generate_series(1,50) i");
  await db.$executeRawUnsafe("INSERT INTO messaging_campaign_recipients (id,organization_id,campaign_id,identity_id,idempotency_key,status,eligible,cost) SELECT 'recipient-'||lpad(i::text,4,'0'),'org-a','campaign-a','identity-'||i,'job-'||i,((ARRAY['PENDING','QUEUED','SENT','DELIVERED','READ','REPLIED','FAILED','SKIPPED','OPTED_OUT'])[1+((i-1)%9)])::\"MessagingCampaignRecipientStatus\",(i%3<>0),0.10 FROM generate_series(1,900) i");
  await db.$executeRawUnsafe("INSERT INTO messaging_campaign_recipients (id,organization_id,campaign_id,identity_id,idempotency_key,status,eligible,cost) SELECT 'other-'||i,'org-b','campaign-b','other-'||i,'other-job-'||i,'SENT',true,9 FROM generate_series(1,20) i");
  await db.$executeRawUnsafe('ANALYZE chatbot_bots');await db.$executeRawUnsafe('ANALYZE messaging_campaign_recipients');
}
module.exports={sandbox,seed,docker};
