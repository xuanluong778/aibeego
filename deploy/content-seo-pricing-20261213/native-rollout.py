"""Promote only .next changes and reload the single native web process."""
from pathlib import Path
import json,os,shutil,hashlib,subprocess,sys,time
from urllib.request import urlopen,Request
LIVE=Path('/var/www/marketingaut_usr/data/releases/aibeego-merge-20261208');STATE=Path('/tmp/content-seo-pricing-native');CANDIDATE=STATE/'candidate/web/.next';BACKUP=LIVE/'.codex-releases/content-seo-pricing-20261213'
NODE='/var/www/marketingaut_usr/data/.nvm/versions/node/v22.22.3/bin/node';PM2=str(Path(NODE).parent/'pm2');ENV={**os.environ,'PM2_HOME':'/var/www/marketingaut_usr/data/.pm2','PATH':str(Path(NODE).parent)+':'+os.environ['PATH']}
MANIFEST=json.loads((STATE/'artifacts/release-manifest.json').read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
def run(args):
 r=subprocess.run(args,env=ENV,capture_output=True)
 if r.returncode:raise RuntimeError('Command failed: '+Path(args[0]).name)
 return r.stdout
def apps():return json.loads(run([NODE,PM2,'jlist']))
def web(a):
 selected=[p for p in a if p['name']=='web' and p['pm2_env'].get('pm_cwd')==str(LIVE/'apps/web')]
 if len(selected)!=1:raise RuntimeError('Expected exactly one web process.')
 return selected[0]
def atomic(p,data):
 p.parent.mkdir(parents=True,exist_ok=True);meta=p.stat() if p.exists() else p.parent.stat();t=p.with_name(p.name+'.seo-pricing-tmp');t.write_bytes(data);os.chmod(t,meta.st_mode&0o777 if p.exists() else 0o644);os.chown(t,meta.st_uid,meta.st_gid);os.replace(t,p)
def health():
 expected={'/pricing':200,'/login':200,'/api/v1/health':200,'/api/v1/ready':200};actual={}
 for _ in range(35):
  try:actual={p:urlopen(Request('https://marketingautoaz.com'+p,headers={'Cache-Control':'no-cache'}),timeout=6).status for p in expected}
  except OSError:pass
  if actual==expected:return actual
  time.sleep(1)
 raise RuntimeError('Native health mismatch '+json.dumps(actual))
def reload():run([NODE,PM2,'reload',str(web(apps())['pm_id'])])
def rollback():
 for item in json.loads((BACKUP/'restore.json').read_text()):
  dest=LIVE/'apps/web/.next'/item['path']
  if item['existed']:atomic(dest,(BACKUP/'files'/item['path']).read_bytes())
  elif dest.exists():dest.unlink()
 reload();print(json.dumps({'rollback':True,'http':health()}))
def deploy():
 if json.loads((LIVE/'apps/web/.next/app-build-manifest.json').read_text())!=json.loads((STATE/'web-baseline.json').read_text()):raise RuntimeError('Active frontend changed after capture; rebase required.')
 for f,h in MANIFEST['webStatic'].items():
  if sha((LIVE/'apps/web/.next'/f).read_bytes())!=h:raise RuntimeError('Static baseline changed: '+f)
 selected=[]
 for f in CANDIDATE.rglob('*'):
  if not f.is_file() or f.is_symlink() or 'cache' in f.relative_to(CANDIDATE).parts:continue
  relative=f.relative_to(CANDIDATE);dest=LIVE/'apps/web/.next'/relative
  if not dest.exists() or dest.read_bytes()!=f.read_bytes():selected.append((relative,f,dest))
 if not any('/pricing/' in '/'+str(f[0]) for f in selected):raise RuntimeError('No pricing chunk changes.')
 before=apps();w=web(before);other={p['pm_id']:p['pid'] for p in before if p!=w}
 if '--prepare-only' in sys.argv:print(json.dumps({'prepared':True,'webProcess':w['pm_id'],'files':len(selected),'databaseMigration':False}));return
 if BACKUP.exists():raise RuntimeError('Backup already exists.')
 BACKUP.mkdir(parents=True);os.chmod(BACKUP,0o700);restore=[]
 for relative,f,dest in selected:
  if dest.exists():target=BACKUP/'files'/relative;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dest,target)
  restore.append({'path':relative.as_posix(),'existed':dest.exists()})
 (BACKUP/'restore.json').write_text(json.dumps(restore))
 try:
  for relative,f,dest in selected:atomic(dest,f.read_bytes())
  reload();http=health();after=apps()
  if any(next((p['pid'] for p in after if p['pm_id']==i),None)!=pid for i,pid in other.items()):raise RuntimeError('Unrelated PM2 process changed.')
  if any(dest.read_bytes()!=f.read_bytes() for _,f,dest in selected):raise RuntimeError('Deployed artifact mismatch.')
  report={'mode':'native','webOnly':True,'webProcess':w['pm_id'],'otherProcessIdsUnchanged':True,'databaseMigration':False,'http':http,'changedFiles':len(selected)};(STATE/'rollout.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
 except Exception:rollback();raise
if __name__=='__main__':
 if '--rollback' in sys.argv:rollback()
 else:deploy()
