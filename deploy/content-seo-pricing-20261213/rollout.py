"""Web-only Docker promotion with configuration checks and automatic rollback."""
from pathlib import Path
import json,os,subprocess,sys,time
from urllib.request import urlopen,Request
MODE=sys.argv[1];REMOTE=MODE=='test';ROOT=Path(__file__).resolve().parents[2]
STATE=Path('/tmp/content-seo-pricing-test') if REMOTE else ROOT/'tmp/content-seo-pricing/local'
BASE=json.loads((STATE/'runtime-private.json').read_text(encoding='utf-8'))
ORIGIN='https://aibeego.com' if REMOTE else 'http://127.0.0.1:8080'
def run(args,**kw):
 r=subprocess.run(args,capture_output=True,**kw)
 if r.returncode:
  p=STATE/'failure-private.log';p.write_bytes(r.stdout+r.stderr);os.chmod(p,0o600)
  raise RuntimeError('Command failed; private diagnostics retained: '+args[0])
 return r.stdout
def inspect(s):return json.loads(run(['docker','inspect',BASE[s]['Name'].lstrip('/')]))[0]
def env(c):return dict(x.split('=',1) for x in c['Config']['Env'])
def mounts(c):return sorted((m['Type'],m['Source'],m['Destination'],m['RW'],m.get('Propagation','')) for m in c['Mounts'])
def health():
 expected={'/pricing':200,'/login':200,'/api/v1/health':200,'/api/v1/ready':200};actual={}
 for i in range(35):
  try:actual={p:urlopen(Request(ORIGIN+p,headers={'Cache-Control':'no-cache'}),timeout=6).status for p in expected}
  except OSError:pass
  if actual==expected:return actual
  if i==8:run(['docker','exec',BASE['nginx']['Name'].lstrip('/'),'nginx','-s','reload'])
  time.sleep(1)
 raise RuntimeError('Health mismatch '+json.dumps(actual))
def deploy(rollback=False):
 before={s:inspect(s) for s in BASE}
 if not rollback and any(before[s]['Id']!=BASE[s]['Id'] for s in BASE):raise RuntimeError('Runtime changed after capture; rebase required.')
 c=BASE['web'];labels=c['Config']['Labels'];directory=Path(labels['com.docker.compose.project.working_dir']);files=labels['com.docker.compose.project.config_files'].split(',')
 image='aibeego-web:'+('before-' if rollback else '')+'content-seo-pricing-'+MODE
 image_id=json.loads(run(['docker','image','inspect',image]))[0]['Id']
 folder=directory/'.codex-releases/content-seo-pricing-20261213' if REMOTE else STATE
 folder.mkdir(parents=True,exist_ok=True)
 private=folder/'baseline-private.json';private.write_text(json.dumps(BASE),encoding='utf-8');os.chmod(private,0o600)
 lines=['services:','  web:','    image: '+json.dumps(image),'    env_file: !reset []','    environment: !override']
 for k,v in sorted(env(c).items()):lines.append('      '+json.dumps(k)+': '+json.dumps(v))
 lines+=['    working_dir: '+json.dumps(c['Config']['WorkingDir']),'    command: '+json.dumps(c['Config']['Cmd']),'    entrypoint: '+json.dumps(c['Config']['Entrypoint']),'    user: '+json.dumps(c['Config']['User']),'    volumes: !override'+('' if c['Mounts'] else ' []')]
 for m in c['Mounts']:
  if m['Type']!='bind' or m['Destination'].rstrip('/') in ['/app','/app/apps/web','/app/apps/web/.next']:raise RuntimeError('Unexpected code-masking mount.')
  lines+=['      - type: bind','        source: '+json.dumps(m['Source']),'        target: '+json.dumps(m['Destination']),'        read_only: '+('false' if m['RW'] else 'true')]
 override=folder/('rollback-runtime.private.yml' if rollback else 'runtime.private.yml');override.write_text('\n'.join(lines)+'\n',encoding='utf-8');os.chmod(override,0o600)
 command=['docker','compose','--project-name',labels['com.docker.compose.project']]
 for f in files+[str(override)]:command+=['-f',f]
 configured=json.loads(run(command+['config','--format','json'],cwd=directory))
 if configured['services']['web']['environment']!=env(c):raise RuntimeError('Unexpected environment change.')
 if '--prepare-only' in sys.argv:print(json.dumps({'prepared':MODE,'service':'web','databaseMigration':False}));return
 try:
  run(command+['up','-d','--no-deps','--no-build','--pull','never','web'],cwd=directory)
  after={s:inspect(s) for s in BASE};a=after['web']
  if a['Image']!=image_id or env(a)!=env(c) or mounts(a)!=mounts(c) or a['HostConfig']['PortBindings']!=c['HostConfig']['PortBindings']:raise RuntimeError('Runtime configuration mismatch.')
  if any(after[s]['Id']!=before[s]['Id'] for s in BASE if s!='web'):raise RuntimeError('Unrelated service changed.')
  report={'mode':MODE,'webImage':image_id,'rollback':rollback,'webOnly':True,'otherServicesUnchanged':True,'environmentChanged':False,'databaseMigration':False,'http':health()}
  (STATE/('rollback.json' if rollback else 'rollout.json')).write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report))
 except Exception:
  if not rollback:deploy(True)
  raise
if __name__=='__main__':deploy('--rollback' in sys.argv)
