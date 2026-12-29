"""Read-only runtime capture; credentials remain in ignored private files."""
from pathlib import Path
import json,subprocess,sys,shlex
ROOT=Path(__file__).resolve().parents[2]
MODE=sys.argv[1];HOST={'test':'webauto-vps','native':'Marketingautoaz-vds'}.get(MODE)
OUT=ROOT/'tmp/content-seo-pricing'/MODE;OUT.mkdir(parents=True,exist_ok=True)
LIVE='/var/www/marketingaut_usr/data/releases/aibeego-merge-20261208'
NODE='/var/www/marketingaut_usr/data/.nvm/versions/node/v22.22.3/bin/node'
def cmd(args,input=None):
 if HOST:args=['ssh','-T','-o','BatchMode=yes',HOST,shlex.join(args)]
 return subprocess.check_output(args,input=input)
inventory=(ROOT/'deploy/maz-seo-151-20261212/inventory.cjs').read_text()
# Prefer the active pricing chunk over retained immutable chunks with the same module ID.
inventory=inventory.replace("files.filter(f=>f.endsWith('.js'))","files.filter(f=>f.endsWith('.js')).sort((a,b)=>Number(JSON.parse(fs.readFileSync(root+'/app-build-manifest.json')).pages['/(app)/pricing/page'].includes(path.relative(root,a)))-Number(JSON.parse(fs.readFileSync(root+'/app-build-manifest.json')).pages['/(app)/pricing/page'].includes(path.relative(root,b))))")
if MODE=='native':
 inventory=inventory.replace("'/app/apps/web/.next'",repr(LIVE+'/apps/web/.next'))
 (OUT/'web.json').write_bytes(cmd([NODE,'-'],inventory.encode()))
 code="import json,subprocess,os;from pathlib import Path;p=Path('/tmp/content-seo-pricing-native');p.mkdir(exist_ok=True);e={**os.environ,'PM2_HOME':'/var/www/marketingaut_usr/data/.pm2'};a=json.loads(subprocess.check_output(["+repr(NODE)+","+repr(NODE.rsplit('/',1)[0]+'/pm2')+",'jlist'],env=e));b=[{'id':x['pm_id'],'pid':x['pid'],'name':x['name'],'cwd':x['pm2_env'].get('pm_cwd')} for x in a];(p/'baseline.json').write_text(json.dumps(b));print(json.dumps(b))"
 (OUT/'runtime.json').write_bytes(cmd(['python3','-c',code]))
else:
 names={s:'marketingspa-'+s for s in ['api','web','nginx','postgres','redis']}
 if MODE=='local':names['worker']='marketingspa-worker'
 baseline={s:json.loads(cmd(['docker','inspect',n]))[0] for s,n in names.items()}
 (OUT/'runtime-private.json').write_text(json.dumps(baseline))
 cmd(['docker','tag',baseline['web']['Image'],'aibeego-web:before-content-seo-pricing-'+MODE])
 (OUT/'web.json').write_bytes(cmd(['docker','exec','-i',names['web'],'node','-','web'],inventory.encode()))
 (OUT/'web-image-id.txt').write_text(baseline['web']['Image'])
 if HOST:
  code="from pathlib import Path;import json,subprocess,os;p=Path('/tmp/content-seo-pricing-test');p.mkdir(exist_ok=True);f=p/'runtime-private.json';f.write_text(json.dumps({s:json.loads(subprocess.check_output(['docker','inspect',n]))[0] for s,n in "+repr(names)+".items()}));os.chmod(f,0o600)"
  cmd(['python3','-c',code])
print(json.dumps({'captured':MODE,'privateValuesPrinted':False}))
if MODE=='native':
 manifest=json.loads((OUT/'web.json').read_text(encoding='utf-8'))['manifest']
 cmd(['python3','-c',"from pathlib import Path;import sys;Path('/tmp/content-seo-pricing-native/web-baseline.json').write_bytes(sys.stdin.buffer.read())"],json.dumps(manifest).encode())
