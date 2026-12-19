const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {context,emit}=require('./events.cjs');
const runId=process.argv[2],stage=process.argv.find(x=>['baseline','api','queue','frontend','final'].includes(x));assert.match(runId||'',/^[a-f0-9]{12}$/);
if(process.argv.includes('--cleanup-only')) {
  const {spawnSync}=require('node:child_process');
  const docker=args=>{const p=spawnSync('docker',args,{windowsHide:true,encoding:'utf8',timeout:30000});if(p.status!==0)throw Error(p.stderr||p.error?.message||'Docker failed');return p.stdout.trim();};
  try{const label='aibeego.performance.run='+runId,prefix='aibeego-perf-'+runId;
    for(const id of docker(['ps','-aq','--filter','label='+label]).split(/\s+/).filter(Boolean)){const info=JSON.parse(docker(['inspect',id]))[0];assert.equal(info.Config.Labels['aibeego.performance.run'],runId);assert.ok([prefix+'-pg',prefix+'-redis'].includes(info.Name.slice(1)));docker(['rm','-f',id]);}
    for(const id of docker(['network','ls','-q','--filter','label='+label]).split(/\s+/).filter(Boolean)){const info=JSON.parse(docker(['network','inspect',id]))[0];assert.equal(info.Labels['aibeego.performance.run'],runId);assert.equal(info.Name,prefix+'-net');docker(['network','rm',id]);}
    const temp=fs.realpathSync(os.tmpdir());for(const name of fs.readdirSync(temp)){if(!name.startsWith(prefix+'-'))continue;const target=path.resolve(temp,name);assert.equal(path.dirname(target),temp);assert.equal(fs.lstatSync(target).isSymbolicLink(),false);fs.rmSync(target,{recursive:true,force:true});assert.equal(fs.existsSync(target),false);}
    assert.equal(docker(['ps','-aq','--filter','label='+label]),'');assert.equal(docker(['network','ls','-q','--filter','label='+label]),'');emit({type:'cleanup',status:'PASS',expected:{containers:0,networks:0,websiteWrites:false},actual:{containers:0,networks:0,websiteWrites:false},note:'Cleanup-only; original test status unchanged'});
  }catch(e){emit({type:'cleanup',status:'FAILED',actual:e.stack});process.exitCode=1;}
}else{
  assert.ok(stage);const root=path.resolve(__dirname,'../..'),output=path.join(root,'tmp/test-lab',runId),temp=fs.realpathSync(os.tmpdir()),owned=fs.mkdtempSync(path.join(temp,'aibeego-perf-'+runId+'-'));
  let failed=false,cleanupFailed=false,resources;const ctx={root,runId,stage,owned,metrics:{}};
  (async()=>{fs.mkdirSync(output,{recursive:true});emit({type:'setup',status:'PASS',input:{stage,owned},expected:{websiteWrites:false},actual:{websiteWrites:false}});
    if(stage!=='frontend'){resources=await require('./performance/sandbox.cjs').sandbox(runId);Object.assign(ctx,resources);await require('./performance/sandbox.cjs').seed(ctx);}
    const cases=require('./performance/'+stage+'.cjs');
    for(const [i,c]of cases.entries())await context.run('PERF-'+stage+'-'+String(i+1).padStart(2,'0'),async()=>{let actual,error;const directory=path.join(owned,String(i));fs.mkdirSync(directory);
      emit({type:'case-start',id:context.getStore(),title:c.title,input:c.input,expected:c.expected,layer:'Source hiện tại/snapshot; PG/Redis cô lập thật, provider/socket/auth fixture; không production'});
      try{actual=await c.run({...ctx,directory});assert.deepEqual(JSON.parse(JSON.stringify(actual)),JSON.parse(JSON.stringify(c.expected)));emit({type:'assertion',status:'PASS',input:c.input,expected:c.expected,actual});}
      catch(e){failed=true;error=e;emit({type:'assertion',status:'FAILED',input:c.input,expected:c.expected,actual:actual??e.stack});}
      finally{try{assert.equal(path.dirname(directory),owned);fs.rmSync(directory,{recursive:true,force:true});assert.equal(fs.existsSync(directory),false);emit({type:'teardown-case',status:'PASS',expected:{directory:false},actual:{directory:fs.existsSync(directory)}});}catch(e){cleanupFailed=true;emit({type:'teardown-case',status:'FAILED',actual:e.stack});}}
      emit({type:'case-end',status:error?'FAILED':'PASS'});
    });
  })().catch(e=>{failed=true;if(e.cleanupFailed)cleanupFailed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(async()=>{
    if(resources)try{await resources.close();}catch(e){cleanupFailed=true;emit({type:'error',status:'FAILED',actual:e.stack});}
    try{assert.equal(path.dirname(owned),temp);assert.ok(path.basename(owned).startsWith('aibeego-perf-'+runId+'-'));fs.rmSync(owned,{recursive:true,force:true});assert.equal(fs.existsSync(owned),false);}catch(e){cleanupFailed=true;emit({type:'error',status:'FAILED',actual:e.stack});}
    fs.writeFileSync(path.join(output,'performance-metrics.json'),JSON.stringify({runId,stage,measurementVersion:2,byteMetric:'serialized JSON returned by ORM, captured in warm-up; not network wire bytes',node:process.version,platform:process.platform,metrics:ctx.metrics},null,2));
    emit({type:'cleanup',status:cleanupFailed?'FAILED':'PASS',expected:{fixtureDirectory:false,websiteWrites:false},actual:{fixtureDirectory:fs.existsSync(owned),websiteWrites:false}});process.exitCode=failed||cleanupFailed?1:0;
  });
}
