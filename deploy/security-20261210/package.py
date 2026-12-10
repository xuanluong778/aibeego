"""Package verified images and the sparse source overlay, without env files."""
from pathlib import Path
import gzip
import hashlib
import json
import subprocess
import tarfile
import sys

sys.stdout.reconfigure(encoding='utf-8',errors='replace')
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/security-release-20261210'
m=json.loads((OUT/'release.json').read_text())
qa=json.loads((OUT/'qa-state.json').read_text())
report=json.loads((OUT/'qa-integration-report.json').read_text())
browser_report=json.loads((OUT/'qa-browser-report.json').read_text())
assert report['passed']>=16
assert browser_report['passed']>=4
images={}
for service in ['api','web']:
    image=m[service+'Image']
    obj=json.loads(subprocess.check_output(['docker','image','inspect',image]))[0]
    running=json.loads(subprocess.check_output(['docker','inspect',qa['containers'][service]]))[0]
    assert running['Image']==obj['Id'], f'QA {service} does not run the final image'
    if service=='api': assert report['apiImageId']==obj['Id'], 'Integration report is from another API image'
    if service=='web': assert browser_report['webImageId']==obj['Id'], 'Browser report is from another web image'
    images[service]={'tag':image,'id':obj['Id'],'size':obj['Size']}
archive=OUT/'images.tar.gz'
with archive.open('wb') as raw:
    with gzip.GzipFile(filename='',mode='wb',fileobj=raw,compresslevel=3,mtime=0) as zipped:
        process=subprocess.Popen(['docker','image','save',m['apiImage'],m['webImage']],stdout=subprocess.PIPE)
        while chunk:=process.stdout.read(8*1024*1024): zipped.write(chunk)
        assert process.wait()==0,'docker save failed'
source=OUT/'source-overlay.tar.gz'
with tarfile.open(source,'w:gz') as bundle:
    for entry in m['files']:
        assert hashlib.sha256((ROOT/entry['file']).read_bytes()).hexdigest()==entry['sha256']
        bundle.add(ROOT/entry['file'],arcname=entry['file'],recursive=False)
def digest(file):
    with file.open('rb') as stream: return hashlib.file_digest(stream,'sha256').hexdigest()
receipt={'release':m['release'],'baseCommit':m['baseCommit'],'patchSha256':m['patchSha256'],'images':images,'files':m['files'],'imagesSha256':digest(archive),'sourceSha256':digest(source),'qaIntegrationPassed':report['passed'],'qaBrowserPassed':browser_report['passed']}
(OUT/'receipt.json').write_text(json.dumps(receipt,indent=2),encoding='utf-8')
print(json.dumps({'release':m['release'],'archiveBytes':archive.stat().st_size,'images':images,'qaIntegrationPassed':report['passed']}))
