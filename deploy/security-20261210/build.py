"""Build release artifacts locally. Secrets are not build arguments."""
from pathlib import Path
import json
import subprocess
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tmp/security-release-20261210'
manifest = json.loads((OUT/'release.json').read_text())
state = json.loads((OUT/'preflight.json').read_text())
assert state.get('schemaStructureMatch') is True, 'Preflight schema/source gate has not passed'
target = sys.argv[1] if len(sys.argv)>1 else 'api'
assert target in ['api','web','build']
image = manifest[target+'Image'] if target!='build' else 'aibeego-build:'+manifest['release']
log = OUT / f'build-{target}.log'
command = ['docker','build','--progress=plain','--target',target,'--build-arg','NEXT_PUBLIC_GOOGLE_CLIENT_ID='+state['publicGoogleClientId'],'-t',image,manifest['context']]
print(json.dumps({'target':target,'image':image,'log':str(log)}),flush=True)
with log.open('w',encoding='utf-8') as handle:
    result = subprocess.run(command,cwd=ROOT,stdout=handle,stderr=subprocess.STDOUT)
print(log.read_text(encoding='utf-8',errors='replace')[-10000:])
raise SystemExit(result.returncode)
