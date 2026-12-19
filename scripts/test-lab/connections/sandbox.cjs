const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {root}=require('../performance/source.cjs');
const {emit}=require('../events.cjs');
function docker(args,allowFailure=false){return new Promise((resolve,reject)=>{const p=spawn('docker',args,{windowsHide:true,stdio:['ignore','pipe','pipe']});let out='',err='';const timer=setTimeout(()=>{p.kill();reject(Error('Docker timeout'));},30000);p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);p.on('error',e=>{clearTimeout(timer);reject(e);});p.on('close',code=>{clearTimeout(timer);code&&!allowFailure?reject(Error('Docker '+args[0]+': '+err)):resolve({code,out:out.trim()});});});}
async function sandbox(runId){
  const name='aibeego-conn-'+runId,label='aibeego.connections.run='+runId,network=name+'-net',pg=name+'-pg',redisName=name+'-redis';
  const resources={network:false,pg:false,redis:false};let db,redis,connected=false,oldEngine=process.env.PRISMA_QUERY_ENGINE_LIBRARY;
  async function close(){const errors=[];try{if(redis)await redis.quit();}catch(e){errors.push(e.message);}try{if(db&&connected)await db.$disconnect();}catch(e){errors.push(e.message);}if(oldEngine===undefined)delete process.env.PRISMA_QUERY_ENGINE_LIBRARY;else process.env.PRISMA_QUERY_ENGINE_LIBRARY=oldEngine;
    for(const target of [pg,redisName]){try{const info=await docker(['inspect','--format','{{json .Config.Labels}}',target],true);if(info.code===0){assert.equal(JSON.parse(info.out)['aibeego.connections.run'],runId);await docker(['rm','-f',target]);}}catch(e){errors.push(e.message);}}
    try{const info=await docker(['network','inspect','--format','{{json .Labels}}',network],true);if(info.code===0){assert.equal(JSON.parse(info.out)['aibeego.connections.run'],runId);await docker(['network','rm',network]);}assert.equal((await docker(['ps','-aq','--filter','label='+label])).out,'');assert.equal((await docker(['network','ls','-q','--filter','label='+label])).out,'');}catch(e){errors.push(e.message);}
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
module.exports={sandbox,docker};
