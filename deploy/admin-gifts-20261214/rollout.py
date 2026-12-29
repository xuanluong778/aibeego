"""Local-only coordinated API/worker/web rollout. Additive migration; image rollback, no DB restore."""
from pathlib import Path
import json,os,subprocess,sys,time,hashlib,uuid
from urllib.request import urlopen,Request
from urllib.error import HTTPError
ROOT=Path(__file__).resolve().parents[2];STATE=ROOT/'tmp/admin-gifts/runtime'
BASE=json.loads((STATE/'runtime-private.json').read_text());ORIGIN='http://127.0.0.1:8080'
SERVICES=['api','worker','web'];MIGRATION='20261213120000_admin_gifts'
def run(args,**kw):
 r=subprocess.run(args,capture_output=True,**kw)
 if r.returncode:
  private=STATE/'rollout-failure-private.log';private.write_bytes(r.stdout+r.stderr);os.chmod(private,0o600)
  raise RuntimeError('Local rollout command failed; private diagnostics retained')
 return r.stdout
def inspect(s):return json.loads(run(['docker','inspect',BASE[s]['Name'].lstrip('/')]))[0]
def env(c):return dict(x.split('=',1) for x in c['Config']['Env'])
def mounts(c):return sorted((m['Type'],m['Source'],m['Destination'],m['RW']) for m in c['Mounts'])
def psql(sql):
 return run(['docker','exec','-i',BASE['postgres']['Name'].lstrip('/'),'sh','-c','exec psql -X -A -t -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1'],input=sql.encode()).decode().strip()
def migrate():
 migration_file=ROOT/'packages/database/prisma/migrations'/MIGRATION/'migration.sql'
 sql=migration_file.read_text();checksum=hashlib.sha256(migration_file.read_bytes()).hexdigest()
 installed=psql("SELECT checksum FROM _prisma_migrations WHERE migration_name='"+MIGRATION+"' AND finished_at IS NOT NULL AND rolled_back_at IS NULL")
 if installed:
  assert installed==checksum,'Migration checksum mismatch';return {'applied':False,'alreadyInstalled':True}
 assert psql("SELECT COUNT(*) FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'organization_gift_%'")=='0','Partial gift schema requires review'
 baseline=psql("SELECT json_build_object('organizations',(SELECT COUNT(*) FROM organizations),'users',(SELECT COUNT(*) FROM users),'subscriptions',(SELECT COUNT(*) FROM subscriptions),'wallets',(SELECT COUNT(*) FROM credit_wallets))")
 sql="BEGIN;\n"+sql+"\nINSERT INTO _prisma_migrations(id,checksum,finished_at,migration_name,logs,rolled_back_at,started_at,applied_steps_count) VALUES ('"+str(uuid.uuid4())+"','"+checksum+"',now(),'"+MIGRATION+"',NULL,NULL,now(),1);\nCOMMIT;"
 psql(sql)
 after=psql("SELECT json_build_object('organizations',(SELECT COUNT(*) FROM organizations),'users',(SELECT COUNT(*) FROM users),'subscriptions',(SELECT COUNT(*) FROM subscriptions),'wallets',(SELECT COUNT(*) FROM credit_wallets))")
 assert json.loads(baseline)==json.loads(after),'Business row-count baseline changed during migration'
 assert psql("SELECT COUNT(*) FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'organization_gift_%'")=='6'
 report={'applied':True,'checksum':checksum,'tables':6,'baselineCountsPreserved':True,'businessRows':json.loads(after),'destructiveStatements':False}
 (STATE/'migration.json').write_text(json.dumps(report,indent=2));return report
def health(gift=True):
 expected={'/login':200,'/pricing':200,'/api/v1/health':200,'/api/v1/ready':200}
 if gift:expected['/api/v1/admin/organizations/qa-no-login/gifts']=401
 actual={}
 for i in range(40):
  for p in expected:
   try:actual[p]=urlopen(Request(ORIGIN+p,headers={'Cache-Control':'no-cache'}),timeout=4).status
   except HTTPError as e:actual[p]=e.code
   except OSError:actual[p]=0
  if actual==expected:return actual
  if i in [3,10]:run(['docker','exec',BASE['nginx']['Name'].lstrip('/'),'nginx','-s','reload'])
  time.sleep(1)
 raise RuntimeError('Local health mismatch '+json.dumps(actual))
def deploy(rollback=False):
 before={s:inspect(s) for s in BASE}
 if not rollback:
  if '--update' in sys.argv:
   previous=json.loads((STATE/'rollout.json').read_text())
   for s in SERVICES:
    assert before[s]['Image']==previous['images'][s] and env(before[s])==env(BASE[s]) and mounts(before[s])==mounts(BASE[s]) and before[s]['HostConfig']['PortBindings']==BASE[s]['HostConfig']['PortBindings'],'Deployed local runtime changed; rebase required'
   assert all(before[s]['Id']==BASE[s]['Id'] for s in BASE if s not in SERVICES),'Unrelated runtime changed'
  else:assert all(before[s]['Id']==BASE[s]['Id'] for s in BASE),'Runtime changed after capture; rebase required'
 c=BASE['api'];labels=c['Config']['Labels'];directory=Path(labels['com.docker.compose.project.working_dir']);files=labels['com.docker.compose.project.config_files'].split(',')
 lines=['services:'];images={}
 for service in SERVICES:
  c=BASE[service];tag='aibeego-'+service+':'+('before-admin-gifts-20261214' if rollback else 'admin-gifts-20261214-local');images[service]=json.loads(run(['docker','image','inspect',tag]))[0]['Id']
  lines+=['  '+service+':','    image: '+json.dumps(tag),'    env_file: !reset []','    environment: !override']
  for k,v in sorted(env(c).items()):lines.append('      '+json.dumps(k)+': '+json.dumps(v))
  lines+=['    working_dir: '+json.dumps(c['Config']['WorkingDir']),'    command: '+json.dumps(c['Config']['Cmd']),'    entrypoint: '+json.dumps(c['Config']['Entrypoint']),'    user: '+json.dumps(c['Config']['User']),'    volumes: !override'+('' if c['Mounts'] else ' []')]
  for mount in c['Mounts']:
   assert mount['Type']=='bind' and not mount['Destination'].rstrip('/') in ['/app','/app/dist','/app/apps/web','/app/apps/web/.next'],'Unexpected mount masking code'
   lines+=['      - type: bind','        source: '+json.dumps(mount['Source']),'        target: '+json.dumps(mount['Destination']),'        read_only: '+('false' if mount['RW'] else 'true')]
 override=STATE/('rollback-runtime.private.yml' if rollback else 'runtime.private.yml');override.write_text('\n'.join(lines)+'\n');os.chmod(override,0o600)
 command=['docker','compose','--project-name',labels['com.docker.compose.project']]
 for f in files+[str(override)]:command+=['-f',f]
 configured=json.loads(run(command+['config','--format','json'],cwd=directory))
 for s in SERVICES:assert configured['services'][s]['environment']==env(BASE[s]),'Environment mismatch '+s
 if '--prepare-only' in sys.argv:print(json.dumps({'prepared':True,'localOnly':True,'services':SERVICES}));return
 migration={'keptAdditiveSchema':True} if rollback else migrate()
 try:
  run(command+['up','-d','--no-deps','--no-build','--pull','never',*SERVICES],cwd=directory)
  run(['docker','exec',BASE['nginx']['Name'].lstrip('/'),'nginx','-s','reload'])
  after={s:inspect(s) for s in BASE}
  for s in SERVICES:
   a=after[s];b=BASE[s];assert a['Image']==images[s] and env(a)==env(b) and mounts(a)==mounts(b) and a['HostConfig']['PortBindings']==b['HostConfig']['PortBindings'],'Configuration mismatch '+s
  assert all(after[s]['Id']==before[s]['Id'] for s in BASE if s not in SERVICES),'Unrelated service changed'
  result={'localOnly':True,'images':images,'rollback':rollback,'environmentChanged':False,'otherServicesUnchanged':True,'migration':migration,'http':health(not rollback)}
  (STATE/('rollback.json' if rollback else 'rollout.json')).write_text(json.dumps(result,indent=2));print(json.dumps(result))
 except Exception:
  if not rollback:deploy(True)
  raise
if __name__=='__main__':deploy('--rollback' in sys.argv)
