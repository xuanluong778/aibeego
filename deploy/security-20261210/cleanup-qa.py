"""Remove only the disposable QA containers/networks belonging to this release."""
from pathlib import Path
import json
import subprocess

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/security-release-20261210'
qa=json.loads((OUT/'qa-state.json').read_text())
deployment=json.loads((OUT/'deployment-status.json').read_text())
assert deployment['phase']=='complete'
assert json.loads((OUT/'live-browser-report.json').read_text())['hydratedLoginForm']
names=[qa['containers'][s] for s in ['nginx','web','api','redis','postgres']]
existing=[]
for name in names:
    result=subprocess.run(['docker','inspect',name],capture_output=True)
    if result.returncode:continue
    obj=json.loads(result.stdout)[0]
    assert name.startswith('aibeego-security-qa-')
    assert obj['Config']['Labels'].get('codex.task')=='security-20261210'
    assert qa['network'] in obj['NetworkSettings']['Networks']
    existing.append(name)
if existing:subprocess.run(['docker','rm','-f',*existing],check=True,capture_output=True)
for network in [qa['network'],qa['network']+'-browser']:
    result=subprocess.run(['docker','network','inspect',network],capture_output=True)
    if result.returncode:continue
    obj=json.loads(result.stdout)[0]
    assert obj['Labels'].get('codex.task')=='security-20261210' and not obj.get('Containers')
    subprocess.run(['docker','network','rm',network],check=True,capture_output=True)
(OUT/'qa-cleanup.json').write_text(json.dumps({'removedContainers':existing,'qaCredentialsDiscarded':True},indent=2),encoding='utf-8')
(OUT/'qa-state.json').unlink()
print(json.dumps({'removedQaContainers':len(existing),'otherContainersChanged':False}))
