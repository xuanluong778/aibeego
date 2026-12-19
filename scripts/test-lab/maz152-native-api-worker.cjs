const {spawnSync}=require('child_process'),assert=require('assert/strict'),{emit}=require('./events.cjs');const id=process.argv[2];assert.match(id,/^[a-f0-9]{12}$/);let failed=false;
const script=String.raw`import subprocess,json,os
from pathlib import Path
id=RUN_ID
name='maz-native-'+id;label='aibeego.maz-native='+id
def docker(args):return subprocess.check_output(['docker']+args).decode().strip()
result=1
try:
 docker(['run','-d','--name',name,'--label',label,'--tmpfs','/data','-p','127.0.0.1::6379','redis:7-alpine','redis-server','--save','','--appendonly','no'])
 info=json.loads(docker(['inspect',name]))[0];port=info['NetworkSettings']['Ports']['6379/tcp'][0]['HostPort']
 env={**os.environ,'NODE_ENV':'production','DATABASE_URL':'postgresql://fixture:fixture@127.0.0.1:9/fixture','QA_REDIS_URL':'redis://127.0.0.1:'+port+'/0','REDIS_URL':'redis://127.0.0.1:'+port+'/0'}
 run=subprocess.run(['/var/www/marketingaut_usr/data/.nvm/versions/node/v22.22.3/bin/node','/tmp/maz-seo-152-native/maz152-native-api-artifact.cjs'],cwd='/tmp/maz-seo-152-native/candidate/api',env=env,capture_output=True,text=True)
 print(run.stdout,flush=True);result=run.returncode
 if result:print('LAB_EVENT '+json.dumps({'type':'error','status':'FAILED','actual':run.stderr[-2000:]}),flush=True)
finally:
 errors=[]
 try:
  ids=docker(['ps','-aq','--filter','label='+label]).split()
  if ids:docker(['rm','-f']+ids)
  remaining=docker(['ps','-aq','--filter','label='+label])
 except Exception as e:remaining='UNKNOWN';errors.append(type(e).__name__)
 clean=not remaining and not errors
 print('LAB_EVENT '+json.dumps({'type':'cleanup','status':'PASS' if clean else 'FAILED','expected':{'containers':'','websiteWrites':False},'actual':{'containers':remaining,'websiteWrites':False,'errors':errors}}),flush=True)
 if not clean:result=1
raise SystemExit(result)
`.replace('RUN_ID',JSON.stringify(id));
const r=spawnSync('ssh',['-T','-o','BatchMode=yes','Marketingautoaz-vds','python3 -'],{input:script,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:5*1024*1024});
for(const line of (r.stdout||'').split(/\r?\n/))if(line.startsWith('LAB_EVENT '))process.stdout.write(line+'\n');
if(r.error||r.status){failed=true;emit({type:'error',status:'FAILED',actual:r.error?.message||r.stderr?.slice(-1000)||'Candidate native checks failed; original result retained.'})}process.exitCode=failed?1:0;
