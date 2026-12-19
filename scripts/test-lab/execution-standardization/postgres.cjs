const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process');
const {root}=require('./fixture.cjs');
const {engineFixture}=require('./contract.cjs');
const {emit}=require('../events.cjs');
async function docker(args,allowFailure=false) {
  return new Promise((resolve,reject)=>{
    const child=spawn('docker',args,{windowsHide:true,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';
    const timer=setTimeout(()=>{child.kill();reject(Error('Docker command timed out'));},30000);
    child.stdout.on('data',x=>stdout+=x);child.stderr.on('data',x=>stderr+=x);
    child.on('error',e=>{clearTimeout(timer);reject(e);});
    child.on('close',code=>{clearTimeout(timer);if(code&&!allowFailure)reject(Error('Docker '+args[0]+' failed: '+stderr));else resolve({code,stdout:stdout.trim()});});
  });
}
module.exports=[{
  title:'Claim/replay Autopilot trên PostgreSQL thật, provider fixture và DB riêng',
  layer:'Engine TS thật + Prisma/PostgreSQL 16 mới trên tmpfs; provider/mission fixture, không DB website',
  input:{concurrency:2,replay:1,crashedClaim:1,postgres:'postgres:16-alpine'},
  expected:{sideEffects:1,receiptPersisted:true,replaySameOperation:true,crashedClaim:'UNKNOWN',rows:1},
  async run({runId}) {
    const name='aibeego-execution-'+runId,network=name+'-net',label='aibeego.execution.run='+runId;
    let db,connected=false,created=false,networkCreated=false,actual,error;const cleanupErrors=[];
    const previousEngine=process.env.PRISMA_QUERY_ENGINE_LIBRARY;
    const beforeContainers=await docker(['ps','-aq','--filter','label='+label]);
    const beforeNetworks=await docker(['network','ls','-q','--filter','label='+label]);
    assert.equal(beforeContainers.stdout,'');assert.equal(beforeNetworks.stdout,'');
    try {
      // A dedicated bridge is needed for the Windows Prisma client; bind PostgreSQL only to loopback.
      await docker(['network','create','--label',label,'--opt','com.docker.network.bridge.host_binding_ipv4=127.0.0.1',network]);networkCreated=true;
      await docker(['run','-d','--pull=never','--name',name,'--label',label,'--network',network,'--tmpfs','/var/lib/postgresql/data:rw','-p','127.0.0.1::5432','-e','POSTGRES_HOST_AUTH_METHOD=trust','postgres:16-alpine']);created=true;
      let ready=false;
      for(let i=0;i<50;i++){const r=await docker(['exec',name,'pg_isready','-U','postgres'],true);if(r.code===0){ready=true;break;}await new Promise(r=>setTimeout(r,200));}
      assert.ok(ready,'Isolated PostgreSQL must become ready');
      const port=(await docker(['port',name,'5432/tcp'])).stdout.match(/^127\.0\.0\.1:(\d+)$/)?.[1];assert.ok(port);
      const store=path.join(root,'node_modules/.pnpm');
      const clientEntry=fs.readdirSync(store).find(x=>x.startsWith('@prisma+client@'));
      assert.ok(clientEntry,'Generated Prisma client must exist');
      const clientFile=path.join(store,clientEntry,'node_modules/.prisma/client/index.js');
      const {PrismaClient,Prisma}=require(clientFile);
      if(process.platform==='win32') {
        // Tooling cache, not database fixture: retain the checksum-verified native engine for later runs.
        const engineDirectory=path.join(root,'tmp/execution-standardization/engines',Prisma.prismaVersion.engine);
        fs.mkdirSync(engineDirectory,{recursive:true});
        const {download}=require(path.join(store,'@prisma+fetch-engine@6.19.3/node_modules/@prisma/fetch-engine/dist/index.js'));
        const binaries=await download({binaries:{'libquery-engine':engineDirectory},binaryTargets:['windows'],version:Prisma.prismaVersion.engine,showProgress:false});
        const engine=binaries['libquery-engine']?.windows;assert.ok(engine&&fs.existsSync(engine));
        process.env.PRISMA_QUERY_ENGINE_LIBRARY=engine;
      }
      db=new PrismaClient({datasources:{db:{url:'postgresql://postgres@127.0.0.1:'+port+'/postgres?connection_limit=4'}}});
      await db.$connect();connected=true;
      await db.$executeRawUnsafe(`CREATE TABLE marketing_mission_assets (
        id TEXT PRIMARY KEY, organization_id TEXT NOT NULL, mission_id TEXT NOT NULL, module TEXT NOT NULL,
        asset_type TEXT, recommendation_id TEXT, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL,
        edit_url TEXT, status TEXT NOT NULL DEFAULT 'DRAFT', adapter TEXT NOT NULL DEFAULT '',
        metadata_json JSONB NOT NULL DEFAULT '{}', created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (organization_id, entity_type, entity_id)
      )`);
      const f=engineFixture('AUTOMATION');
      await db.marketingMissionAsset.create({data:f.records.asset});
      f.prisma.marketingMissionAsset=db.marketingMissionAsset;
      f.prisma.marketingMission.findFirst=async({where})=>where.organizationId==='org-a'?{id:'mission-a',organizationId:'org-a',assets:await db.marketingMissionAsset.findMany({where:{organizationId:'org-a',missionId:'mission-a'}})}:null;
      emit({type:'setup-resource',status:'PASS',expected:{isolatedPostgres:true,websiteDatabase:false},actual:{isolatedPostgres:true,websiteDatabase:false,container:name,label,storage:'tmpfs',port:Number(port)}});
      const results=await Promise.all([f.engine.executeApprovedMission(f.input),f.engine.executeApprovedMission(f.input)]);
      assert.ok(results.some(r=>r.actions[0].executionState==='COMPLETED'));
      const saved=await db.marketingMissionAsset.findFirst({where:{id:'asset-a'}}),receipt=saved.metadataJson.lastExecution.receipt;
      const replay=await f.engine.executeApprovedMission(f.input);
      await db.marketingMissionAsset.update({where:{id:'asset-a'},data:{status:'RUNNING',metadataJson:{lastExecution:{operationId:receipt.operationId,executionState:'PROCESSING'}}}});
      const crash=await f.engine.executeApprovedMission(f.input);
      actual={sideEffects:f.records.calls.length,receiptPersisted:receipt.executionState==='COMPLETED'&&receipt.recordId==='entity-a',replaySameOperation:replay.actions[0].receipt.operationId===receipt.operationId,crashedClaim:crash.actions[0].executionState,rows:await db.marketingMissionAsset.count()};
    }catch(e){error=e;}
    finally {
      try{if(db&&connected)await db.$disconnect();}catch(e){cleanupErrors.push('Prisma disconnect: '+e.message);}
      if(previousEngine===undefined)delete process.env.PRISMA_QUERY_ENGINE_LIBRARY;else process.env.PRISMA_QUERY_ENGINE_LIBRARY=previousEngine;
      try{
        if(created){const labels=JSON.parse((await docker(['inspect','--format','{{json .Config.Labels}}',name])).stdout);assert.equal(labels['aibeego.execution.run'],runId);await docker(['rm','-f',name]);}
        if(networkCreated){const labels=JSON.parse((await docker(['network','inspect','--format','{{json .Labels}}',network])).stdout);assert.equal(labels['aibeego.execution.run'],runId);await docker(['network','rm',network]);}
        assert.equal((await docker(['ps','-aq','--filter','label='+label])).stdout,'');
        assert.equal((await docker(['network','ls','-q','--filter','label='+label])).stdout,'');
      }catch(e){cleanupErrors.push(e.message);}
      emit({type:'teardown-resource',status:cleanupErrors.length?'FAILED':'PASS',expected:{ownedContainers:0,ownedNetworks:0,websiteDatabase:false},actual:{ownedContainers:cleanupErrors.length?'UNKNOWN':0,ownedNetworks:cleanupErrors.length?'UNKNOWN':0,websiteDatabase:false,errors:cleanupErrors}});
    }
    if(cleanupErrors.length){const e=error||Error('Isolated PostgreSQL cleanup not confirmed');e.cleanupFailed=true;throw e;}
    if(error)throw error;
    return actual;
  },
}];
