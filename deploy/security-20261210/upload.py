"""Transfer private release artifacts to the authorized VPS, without promoting."""
from pathlib import Path
import json
import subprocess

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/security-release-20261210'
receipt=json.loads((OUT/'receipt.json').read_text())
release=receipt['release']
assert release.startswith('security-20261210-') and release.replace('-','').isalnum()
remote='/opt/marketingaz/releases/'+release
ssh=['ssh','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=8','webauto-vps']
script=f"import pathlib,shutil; p=pathlib.Path({remote!r});p.mkdir(parents=True,exist_ok=True);p.chmod(0o700);assert shutil.disk_usage(p).free>{sum(row['size'] for row in receipt['images'].values()) + (OUT/'images.tar.gz').stat().st_size + 2*1024**3};print('artifact-directory-ready')"
subprocess.run(ssh+['python3','-'],input=script.encode(),check=True)
state=json.loads((OUT/'preflight.json').read_text())
(OUT/'expected-runtime.json').write_text(json.dumps({'containers':state['containers']}),encoding='utf-8')
for filename in ['images.tar.gz','source-overlay.tar.gz','receipt.json','expected-runtime.json']:
    subprocess.run(['scp','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes',str(OUT/filename),'webauto-vps:'+remote+'/'+filename],check=True)
subprocess.run(['scp','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes',str(Path(__file__).with_name('promote-remote.py')),'webauto-vps:'+remote+'/promote.py'],check=True)
print(json.dumps({'uploaded':True,'release':release,'remote':remote}))
