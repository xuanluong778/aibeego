"""Run integration acceptance on the final QA image, resetting only QA Redis."""
from pathlib import Path
import json
import subprocess

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/security-release-20261210'
qa=json.loads((OUT/'qa-state.json').read_text())
def run(args): return subprocess.check_output(args)
for service in ['api','redis']:
    obj=json.loads(run(['docker','inspect',qa['containers'][service]]))[0]
    assert obj['Config']['Labels'].get('codex.task')=='security-20261210'
    assert qa['network'] in obj['NetworkSettings']['Networks']
api=qa['containers']['api']
run(['docker','exec',qa['containers']['redis'],'redis-cli','FLUSHDB'])
run(['docker','cp',str(Path(__file__).with_name('acceptance.cjs')),api+':/app/security-acceptance.cjs'])
subprocess.run(['docker','exec',api,'node','/app/security-acceptance.cjs'],check=True)
report_path=OUT/'qa-integration-report.json'
run(['docker','cp',api+':/app/qa-integration-report.json',str(report_path)])
report=json.loads(report_path.read_text())
report['apiImageId']=json.loads(run(['docker','inspect',api]))[0]['Image']
report_path.write_text(json.dumps(report,indent=2),encoding='utf-8')
