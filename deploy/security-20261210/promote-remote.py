"""Runs only on the known VPS; validates, snapshots and rolls back on failure."""
from pathlib import Path
import hashlib
import json
import os
import signal
import subprocess
import tarfile
import time
import urllib.request
import urllib.error

HERE=Path(__file__).resolve().parent
receipt=json.loads((HERE/'receipt.json').read_text())
assert HERE.name==receipt['release'] and HERE.parent==Path('/opt/marketingaz/releases')
ROOT=Path('/var/www/aibeego_com_usr/aibeego-github')
DOCKER=Path('/opt/marketingaz')
override=DOCKER/'docker-compose.release.yml'
base_files=[DOCKER/'docker-compose.yml',DOCKER/'docker-compose.vps.yml',DOCKER/'docker-compose.limits.yml']
status_file=HERE/'status.json'
def status(phase,**kwargs):
    content={'phase':phase,'release':receipt['release'],**kwargs}
    temp=HERE/'status.tmp'
    temp.write_text(json.dumps(content,indent=2));temp.replace(status_file)
    print(json.dumps(content),flush=True)
def run(command,**kwargs):
    result=subprocess.run(command,capture_output=True,**kwargs)
    if result.returncode:
        raise RuntimeError('Command failed: '+command[0]+' '+(' '.join(command[1:3]))+'; exit='+str(result.returncode))
    return result.stdout
def inspect(name):return json.loads(run(['docker','inspect',name]))[0]
def env(obj):return dict(item.split('=',1) for item in obj['Config'].get('Env',[]) if '=' in item)
def digest(path):
    with path.open('rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()
def compose(last):
    command=['docker','compose','-p','marketingaz','--project-directory',str(DOCKER)]
    for file in [*base_files,last]:command+=['-f',str(file)]
    return command
def check_sources():
    assert run(['git','-C',str(ROOT),'rev-parse','HEAD']).decode().strip()==receipt['baseCommit']
    for row in receipt['files']:
        file=ROOT/row['file'];assert file.resolve().is_relative_to(ROOT)
        actual=hashlib.sha256(file.read_bytes()).hexdigest() if file.exists() else None
        assert actual==row['baseSha256'],'Source changed during preparation: '+row['file']
def health():
    for name,path in [('marketingspa-api','/api/v1/ready'),('marketingspa-web','/login')]:
        script="fetch('http://127.0.0.1:"+('4000' if name.endswith('api') else '3000')+path+"').then(async r=>{if(r.status!==200)process.exit(2);const s=await r.text();if(!s)process.exit(3)}).catch(()=>process.exit(4))"
        run(['docker','exec',name,'node','-e',script])
def wait_health():
    for attempt in range(40):
        try:health();return
        except Exception:time.sleep(2)
    raise RuntimeError('New API/web did not become ready')
def reload_proxy():
    run(['docker','exec','marketingspa-nginx','nginx','-t'])
    run(['docker','exec','marketingspa-nginx','nginx','-s','reload'])
def public_checks():
    checks=[]
    for path,expected in [('/login',200),('/api/v1/health',200),('/api/v1/ready',200),('/api/v1/auth/me',401),('/uploads/hrm/security-probe/nonexistent.txt',403),('/api/v1/hrm/documents/00000000-0000-4000-8000-000000000000/download',401)]:
        request=urllib.request.Request('https://aibeego.com'+path,headers={'User-Agent':'AiBeego-release-health-check'})
        try:
            with urllib.request.urlopen(request,timeout=15) as response: code=response.status;response.read(500000)
        except urllib.error.HTTPError as error:code=error.code
        assert code==expected,'Unexpected live HTTP status for '+path+': '+str(code)
        checks.append({'path':path,'status':code})
    return checks
def source_write(path,data,metadata):
    parent=path.parent
    if not parent.exists():
        parent.mkdir(parents=True)
        os.chown(parent,metadata['uid'],metadata['gid'])
    temporary=parent/(path.name+'.security-new')
    temporary.write_bytes(data);os.chmod(temporary,metadata['mode']);os.chown(temporary,metadata['uid'],metadata['gid']);temporary.replace(path)
before=None;switched=False;source_applied=False
try:
    status('validating')
    assert digest(HERE/'images.tar.gz')==receipt['imagesSha256']
    assert digest(HERE/'source-overlay.tar.gz')==receipt['sourceSha256']
    check_sources()
    before={name:inspect(name) for name in ['marketingspa-api','marketingspa-web','marketingspa-postgres','marketingspa-redis','marketingspa-nginx']}
    expected=json.loads((HERE/'expected-runtime.json').read_text())
    for name in ['marketingspa-api','marketingspa-web']:
        assert before[name]['Image']==expected['containers'][name]['imageId'],'Live image changed during preparation'
        assert hashlib.sha256(json.dumps(sorted(env(before[name]).items())).encode()).hexdigest()==expected['containers'][name]['envSha256'],'Live environment changed'
    status('loading-images')
    run(['docker','load','-i',str(HERE/'images.tar.gz')])
    for row in receipt['images'].values():assert json.loads(run(['docker','image','inspect',row['tag']]))[0]['Id']==row['id']
    original=override.read_bytes();(HERE/'docker-compose.release.before.yml').write_bytes(original)
    snapshot={name:{'id':obj['Id'],'image':obj['Config']['Image'],'imageId':obj['Image']} for name,obj in before.items()}
    (HERE/'runtime-before.json').write_text(json.dumps(snapshot,indent=2))
    for service in ['api','web']:run(['docker','tag',before['marketingspa-'+service]['Image'],'aibeego-'+service+':before-'+receipt['release']])
    candidate=HERE/'docker-compose.candidate.yml'
    candidate.write_text('services:\n'+''.join('  '+s+':\n    image: '+receipt['images'][s]['tag']+'\n    environment:\n      NODE_ENV: production\n' for s in ['api','web']))
    merged=json.loads(run(compose(candidate)+['config','--format','json']))
    for service in ['api','web']:
        image=json.loads(run(['docker','image','inspect',receipt['images'][service]['tag']]))[0]
        predicted={**env(image),**{k:str(v) for k,v in merged['services'][service].get('environment',{}).items()}}
        previous=env(before['marketingspa-'+service])
        changed=[key for key in previous.keys()|predicted.keys() if previous.get(key)!=predicted.get(key) and key!='NODE_ENV']
        assert not changed,'Unexpected environment differences: '+','.join(changed)
    meta={}
    with tarfile.open(HERE/'source-before.tar','w') as backup:
        for row in receipt['files']:
            path=ROOT/row['file'];info=path.stat() if path.exists() else path.parent.stat() if path.parent.exists() else ROOT.stat()
            meta[row['file']]={'uid':info.st_uid,'gid':info.st_gid,'mode':(info.st_mode&0o777) if path.exists() else 0o644,'existed':path.exists()}
            if path.exists():backup.add(path,arcname=row['file'],recursive=False)
    (HERE/'source-metadata.json').write_text(json.dumps(meta))
    status('backed-up')
    source_applied=True
    with tarfile.open(HERE/'source-overlay.tar.gz') as bundle:
        for row in receipt['files']:
            data=bundle.extractfile(row['file']).read();assert hashlib.sha256(data).hexdigest()==row['sha256']
            source_write(ROOT/row['file'],data,meta[row['file']])
    override.write_bytes(candidate.read_bytes());os.chmod(override,0o600)
    switched=True
    status('restarting-api-web')
    run(compose(override)+['up','-d','--no-deps','--no-build','--pull','never','api','web'])
    wait_health();reload_proxy()
    status('checking-live')
    checks=public_checks()
    for name in ['marketingspa-postgres','marketingspa-redis','marketingspa-nginx']:assert inspect(name)['Id']==before[name]['Id'],'Infrastructure container changed'
    for service in ['api','web']:
        current=inspect('marketingspa-'+service);assert current['Image']==receipt['images'][service]['id'];assert env(current)['NODE_ENV']=='production'
    for row in receipt['files']:assert digest(ROOT/row['file'])==row['sha256']
    status('complete',checks=checks,environmentChanges=['NODE_ENV'],databaseMigrationRun=False,sourceFiles=len(receipt['files']),images=receipt['images'])
except BaseException as error:
    rollback_error=None
    try:
        if switched:
            override.write_bytes((HERE/'docker-compose.release.before.yml').read_bytes())
            run(compose(override)+['up','-d','--no-deps','--no-build','--pull','never','api','web']);wait_health();reload_proxy()
        if source_applied:
            meta=json.loads((HERE/'source-metadata.json').read_text())
            with tarfile.open(HERE/'source-before.tar') as backup:
                for row in receipt['files']:
                    path=ROOT/row['file']
                    if meta[row['file']]['existed']:source_write(path,backup.extractfile(row['file']).read(),meta[row['file']])
                    elif path.exists():path.unlink()
    except Exception as rollback:rollback_error=str(rollback)
    status('failed',reason=str(error),rolledBack=switched and rollback_error is None,rollbackError=rollback_error)
    raise SystemExit(1)
