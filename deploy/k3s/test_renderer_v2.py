"""Offline media-layout/CI contracts. No cluster, DB, provider or customer-data writes."""
import ast,base64,copy,fnmatch,json,os,shutil,subprocess,sys,tempfile
from pathlib import Path
from unittest.mock import patch
import render,release

ROOT=Path(__file__).resolve().parents[2]
RUN=sys.argv[1] if len(sys.argv)>1 else 'renderer-v2-ci'
folder=Path(tempfile.mkdtemp(prefix='aibeego-renderer-v2-'+RUN+'-')).resolve()
failures=0;current=None
def emit(kind,**values):print('LAB_EVENT '+json.dumps({'type':kind,**({'caseId':current} if current else {}),**values}),flush=True)
def case(number,title,input,expected,fn):
 global current,failures
 current='RV2-%02d'%number;emit('case-start',id=current,title=title,input=input,layer='Offline Python/Node/YAML fixtures')
 try:
  actual=fn();ok=actual==expected;emit('assertion',title=title,input=input,expected=expected,actual=actual,status='PASS' if ok else 'FAILED')
  if not ok:raise AssertionError(title)
  emit('case-end',status='PASS')
 except Exception as error:failures+=1;emit('case-end',status='FAILED',error=str(error))
def rejected(fn):
 try:fn();return False
 except (ValueError,release.ReleaseError):return True
def v2():
 c=json.loads((ROOT/'deploy/k3s/dev.example.json').read_text());c.update(node_name='fixture-node',uploads_path='/fixture/public',private_uploads_path='/fixture/private',private_media_layout_version=2,private_media_pv_name='aibeego-dev-private-media-v2',private_media_claim_name='aibeego-private-media-v2',private_legacy_subpaths=sorted(render.PRIVATE_MEDIA_SUBPATHS),cutover_complete=True)
 return c
c=v2();r={'sha':'a'*40,'ref':'refs/heads/dev','images':{n:c['image_prefix']+'-'+n+'@sha256:'+'a'*64 for n in render.COMPONENTS}}
def pod(name):return render.pod(c,r,name)['spec']
class Kube:
 def __init__(self,wrong=False):self.calls=[];self.wrong=wrong
 def get(self,kind,name):
  self.calls.append((kind,name))
  if kind=='node':return {'status':{'conditions':[{'type':'Ready','status':'True'}]}}
  if kind=='apiservice':return {'status':{'conditions':[{'type':'Available','status':'True'}]}}
  if kind=='pvc':return {'status':{'phase':'Bound'},'spec':{'volumeName':name.replace('aibeego-','aibeego-dev-',1)}}
  if kind=='pv':return {'spec':{'local':{'path':('/fixture/wrong' if self.wrong else '/fixture/private') if 'private-media' in name else '/fixture/public'}}}
  if kind=='secret':return {'data':{k:base64.b64encode(v.encode()).decode() for k,v in {'DATABASE_URL':'postgresql://fixture@10.0.0.2/db','MIGRATION_DATABASE_URL':'postgresql://fixture@10.0.0.2/db','REDIS_URL':'redis://10.0.0.3:6379','JWT_SECRET':'fixture-only-value','ENCRYPTION_KEY':'fixture-only-value'}.items()}}
  return copy.deepcopy(next(v for v in render.resources(c,r) if v['kind']==kind and v['metadata']['name']==name))
def preflight(wrong=False,alias=False):
 k=Kube(wrong);resolver=Path.resolve
 def resolve_path(p,*a,**kw):return Path('/fixture/same') if alias and p.as_posix() in ['/fixture/public','/fixture/private'] else resolver(p,*a,**kw)
 with patch.object(Path,'is_dir',return_value=True),patch.object(Path,'resolve',resolve_path),patch.object(release.shutil,'disk_usage',return_value=shutil._ntuple_diskusage(100*1024**3,50*1024**3,50*1024**3)):
  failed=rejected(lambda:release.preflight(k,c,r))
 return failed,k.calls
try:
 emit('setup',status='PASS',input={'fixture':str(folder)},actual={'clusterCalls':0,'websiteWrites':0})
 def mounts():
  render.validate(c,r);a,w=pod('api'),pod('worker')
  return {'apiMounts':len(a['containers'][0]['volumeMounts']),'workerMounts':len(w['containers'][0]['volumeMounts']),'privateClaim':next(v['persistentVolumeClaim']['claimName'] for v in a['volumes'] if v['name']=='private-media'),'legacy':sorted(m['subPath'] for m in a['containers'][0]['volumeMounts'] if 'subPath' in m)}
 case(1,'Dedicated v2 claim and eight legacy submounts',{'layout':2}, {'apiMounts':10,'workerMounts':11,'privateClaim':'aibeego-private-media-v2','legacy':sorted(render.PRIVATE_MEDIA_SUBPATHS)},mounts)
 def invalid():
  patches=[{'private_uploads_path':c['uploads_path']},{'private_uploads_path':c['uploads_path']+'/private'},{'uploads_path':c['private_uploads_path']+'/public'},{'private_legacy_subpaths':['public']},{'private_legacy_subpaths':['../outside']},{'private_media_claim_name':'../../outside'},{'private_media_layout_version':3}]
  return [rejected(lambda p=p:render.validate({**c,**p},r)) for p in patches]
 case(2,'Reject alias, nested, unclassified and unsafe layout',{'invalidInputs':7},[True]*7,invalid)
 case(3,'Keep DEV origin and namespace guards',{'origins':['https://marketingautoaz.com','http://localhost:8080'],'namespace':'production'},[True]*3,lambda:[rejected(lambda:render.validate({**c,'public_url':u},r)) for u in ['https://marketingautoaz.com','http://localhost:8080']]+[rejected(lambda:render.validate({**c,'namespace':'production'},r))])
 def preserved():
  a,w,web=pod('api'),pod('worker'),pod('web');env=lambda p:{e['name']:e.get('value') for e in p['containers'][0]['env']}
  return {'trustProxy':env(a)['TRUST_PROXY'],'apiCapabilities':a['containers'][0]['securityContext']['capabilities'],'workerCapabilities':w['containers'][0]['securityContext']['capabilities'],'webCapabilities':web['containers'][0]['securityContext']['capabilities'],'backupMount':next(m['mountPath'] for m in w['containers'][0]['volumeMounts'] if m['name']=='worker-backups'),'backupEnv':{k:env(w)[k] for k in ['NODE_BIN','BACKUP_DIR','BACKUP_ENCRYPTION_KEY_FILE']}}
 case(4,'Preserve live security, trust proxy and worker backup settings',{}, {'trustProxy':'2','apiCapabilities':{'drop':['ALL'],'add':['DAC_OVERRIDE']},'workerCapabilities':{'drop':['ALL'],'add':['DAC_OVERRIDE']},'webCapabilities':{'drop':['ALL']},'backupMount':'/app/backups','backupEnv':{'NODE_BIN':'/usr/local/bin/node','BACKUP_DIR':'/app/backups/postgres','BACKUP_ENCRYPTION_KEY_FILE':'/app/backups/encryption.key'}},preserved)
 def storage():
  pvs=[v for v in render.storage(c) if v['kind']=='PersistentVolume'];return {'pvCount':len(pvs),'allRetain':all(v['spec']['persistentVolumeReclaimPolicy']=='Retain' for v in pvs),'private':next(v['spec']['local']['path'] for v in pvs if v['metadata']['name']=='aibeego-dev-private-media-v2'),'backupKept':any(v['metadata']['name']=='aibeego-dev-worker-backups' for v in pvs)}
 case(5,'Storage v2 retains separate backing and backup PV',{}, {'pvCount':3,'allRetain':True,'private':'/fixture/private','backupKept':True},storage)
 def active_claim():
  failed,calls=preflight();return {'validAccepted':not failed,'newClaimChecked':('pvc','aibeego-private-media-v2') in calls,'oldPrivateClaimUsed':('pvc','aibeego-private-media') in calls,'badBackingRejected':preflight(wrong=True)[0],'realpathAliasRejected':preflight(alias=True)[0]}
 case(6,'Preflight checks active claim and backing before mutation',{'claims':'fixture Bound','network':'none'},{'validAccepted':True,'newClaimChecked':True,'oldPrivateClaimUsed':False,'badBackingRejected':True,'realpathAliasRejected':True},active_claim)
 def workflow():
  import yaml
  app=yaml.load((ROOT/'.github/workflows/deploy-dev-k3s.yml').read_text(),Loader=yaml.BaseLoader);infra=yaml.load((ROOT/'.github/workflows/renderer-v2-check.yml').read_text(),Loader=yaml.BaseLoader)
  ignored=app['on']['push']['paths-ignore'];selected=infra['on']['push']['paths']
  samples=[['deploy/k3s/render.py'],['deploy/k3s/release.py','.github/workflows/deploy-dev-k3s.yml'],['apps/api/src/main.ts'],['deploy/k3s/render.py','apps/api/src/main.ts'],['deploy/k3s/Dockerfile.migrate'],['packages/database/prisma/migrations/example/migration.sql']]
  classify=lambda files:[not all(any(fnmatch.fnmatchcase(f,p) for p in ignored) for f in files),any(any(fnmatch.fnmatchcase(f,p) for p in selected) for f in files)]
  text=(ROOT/'.github/workflows/deploy-dev-k3s.yml').read_text()
  return {'matrix':[classify(s) for s in samples],'devBranches':app['on']['push']['branches'],'dispatch': 'workflow_dispatch' in app['on'],'environment':app['jobs']['deploy']['environment'],'trustedWrapper':'sudo -n /usr/local/sbin/aibeego-k3s-release' in text,'uploadedPythonAsRoot':"sudo -n python3 '$REMOTE_DIR" in text,'infraDeployJobs':any('environment' in j or 'VPS_SSH_KEY' in json.dumps(j) for j in infra['jobs'].values())}
 case(7,'Renderer-only CI never deploys images; app/DB changes retain app CI',{'samples':'infra, app, mixed, Dockerfile, migration'}, {'matrix':[[False,True],[False,True],[True,False],[True,True],[True,False],[True,False]],'devBranches':['dev'],'dispatch':True,'environment':'dev','trustedWrapper':True,'uploadedPythonAsRoot':False,'infraDeployJobs':False},workflow)
 def bundle():
  flat=folder/'kit';flat.mkdir()
  for f in ['render.py','release.py','capacity.py']:(flat/f).write_bytes((ROOT/'deploy/k3s'/f).read_bytes())
  (flat/'environments.json').write_bytes((ROOT/'deploy/environments.json').read_bytes())
  script="import sys,json;sys.path.insert(0,sys.argv[1]);import render;print(json.dumps({'version':render.MEDIA_LAYOUT_VERSION,'dev':render.DEV['app_url']}))"
  p=subprocess.run([sys.executable,'-I','-B','-c',script,str(flat)],capture_output=True,text=True,check=True)
  tree=ast.parse((ROOT/'deploy/k3s/entrypoint.py').read_text());guards=next(ast.literal_eval(n.iter) for n in ast.walk(tree) if isinstance(n,ast.For) and isinstance(n.iter,ast.Tuple) and any(isinstance(v,ast.Constant) and v.value=='render.py' for v in n.iter.elts))
  return {**json.loads(p.stdout),'manifestOwnershipChecked':'environments.json' in guards}
 case(8,'Flat root-owned kit loads its own checked manifest',{}, {'version':2,'dev':'https://aibeego.com','manifestOwnershipChecked':True},bundle)
except Exception as e:failures+=1;emit('error',status='FAILED',actual=str(e))
finally:
 current=None;safe=folder.parent==Path(tempfile.gettempdir()).resolve() and folder.name.startswith('aibeego-renderer-v2-'+RUN+'-')
 if safe:shutil.rmtree(folder)
 clean=safe and not folder.exists();emit('cleanup',status='PASS' if clean else 'FAILED',expected={'fixtureExists':False},actual={'fixtureExists':folder.exists(),'websiteWrites':0})
 sys.exit(1 if failures or not clean else 0)
