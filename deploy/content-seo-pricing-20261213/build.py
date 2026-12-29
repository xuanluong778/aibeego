from pathlib import Path
import json,subprocess,sys,zipfile,shlex
ROOT=Path(__file__).resolve().parents[2];MODE=sys.argv[1];FOLDER=ROOT/'deploy/content-seo-pricing-20261213'/MODE
HOST={'test':'webauto-vps','native':'Marketingautoaz-vds'}.get(MODE)
FOLDER.mkdir(parents=True,exist_ok=True)
def run(args,**kw):
 r=subprocess.run(args,capture_output=True,**kw)
 if r.returncode:raise RuntimeError((r.stdout+r.stderr).decode(errors='replace')[-1600:])
 return r.stdout
run(['docker','run','--rm','--network','none','--mount','type=bind,source='+str(ROOT)+',target=/workspace,readonly','--mount','type=bind,source='+str(FOLDER)+',target=/release','aibeego9999-build:20261203-92e05e9','node','/workspace/deploy/content-seo-pricing-20261213/prepare.cjs',MODE])
for f in ['patch.cjs','Dockerfile.web']:(FOLDER/f).write_bytes((FOLDER.parent/f).read_bytes())
if HOST:
 archive=ROOT/'tmp/content-seo-pricing'/MODE/'artifacts.zip'
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
  for f in FOLDER.iterdir():
   if f.is_file():z.write(f,f.name)
 run(['scp','-q',str(archive),HOST+':/tmp/content-seo-pricing-'+MODE+'/artifacts.zip'])
 script="from pathlib import Path;import zipfile,subprocess,json,os,shutil\np=Path('/tmp/content-seo-pricing-"+MODE+"');a=p/'artifacts';a.mkdir(exist_ok=True)\nwith zipfile.ZipFile(p/'artifacts.zip') as z:\n for f in z.namelist():\n  t=(a/f).resolve();assert t.is_relative_to(a.resolve());t.write_bytes(z.read(f))\n"
 if MODE=='native':
  script+="live=Path('/var/www/marketingaut_usr/data/releases/aibeego-merge-20261208');c=p/'candidate/web';assert not c.exists();c.mkdir(parents=True);shutil.copytree(live/'apps/web/.next',c/'.next',symlinks=True);shutil.copy2(live/'apps/web/package.json',c/'package.json');(c/'node_modules').symlink_to(live/'apps/web/node_modules',target_is_directory=True);r=subprocess.run(['/var/www/marketingaut_usr/data/.nvm/versions/node/v22.22.3/bin/node',str(a/'patch.cjs')],env={**os.environ,'PRICING_RELEASE_DIR':str(a),'PRICING_WEB_ROOT':str(c/'.next')},capture_output=True);(p/'build.log').write_bytes(r.stdout+r.stderr);print(r.stdout.decode());raise SystemExit(r.returncode)"
 else:
  script+="b=json.loads((p/'runtime-private.json').read_text());r=subprocess.run(['docker','build','--network','none','--build-arg','BASE_IMAGE=aibeego-web:before-content-seo-pricing-test','--build-arg','RUNTIME_USER='+str(b['web']['Config']['User'] or '0'),'-f',str(a/'Dockerfile.web'),'-t','aibeego-web:content-seo-pricing-test',str(a)],capture_output=True);(p/'build.log').write_bytes(r.stdout+r.stderr);print((r.stdout+r.stderr).decode()[-600:]);raise SystemExit(r.returncode)"
 result=run(['ssh','-T','-o','BatchMode=yes',HOST,'python3 -'],input=script.encode())
 print(result.decode()[-700:])
else:
 r=subprocess.run(['docker','build','--network','none','--build-arg','BASE_IMAGE=aibeego-web:before-content-seo-pricing-local','--build-arg','RUNTIME_USER=0','-f',str(FOLDER/'Dockerfile.web'),'-t','aibeego-web:content-seo-pricing-local',str(FOLDER)],capture_output=True)
 (ROOT/'tmp/content-seo-pricing/local/build.log').write_bytes(r.stdout+r.stderr)
 if r.returncode:raise RuntimeError((r.stdout+r.stderr).decode()[-1500:])
print(json.dumps({'built':MODE,'webOnly':True}))
