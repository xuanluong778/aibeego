"""Switch only the test virtual host after the loopback tunnel passes checks."""
from pathlib import Path
import base64
import json
import subprocess
import sys

HERE = Path(__file__).resolve().parent
STATE = HERE.parents[1] / 'tmp/local-domain-test-20261208'
STATE.mkdir(parents=True, exist_ok=True)

REMOTE = r'''
from pathlib import Path
import base64,hashlib,json,subprocess,urllib.request
target=Path('/etc/nginx/conf.d/test.aibeego.com.conf')
backup=Path('/root/aibeego-test-local-20261208/test.aibeego.com.conf.before')
desired=base64.b64decode(CONFIG)
rollback=ROLLBACK
check_only=CHECK_ONLY
def digest(data): return hashlib.sha256(data).hexdigest()
before={str(f):digest(f.read_bytes()) for f in Path('/etc/nginx').rglob('*.conf') if f.is_file()}
original=target.read_bytes()
if rollback:
    if not backup.exists(): raise RuntimeError('No backup exists')
    desired=backup.read_bytes()
else:
    req=urllib.request.Request('http://127.0.0.1:18080/api/v1/health',headers={'Host':'test.aibeego.com'})
    with urllib.request.urlopen(req,timeout=12) as response:
        if response.status!=200: raise RuntimeError('Tunnel API health check failed')
    req=urllib.request.Request('http://127.0.0.1:18080/login',headers={'Host':'test.aibeego.com'})
    with urllib.request.urlopen(req,timeout=12) as response:
        body=response.read(500000)
        if response.status!=200 or b'_next/' not in body: raise RuntimeError('Tunnel login check failed')
if not check_only and original!=desired:
    if not backup.exists():
        backup.parent.mkdir(parents=True,exist_ok=True)
        backup.write_bytes(original)
        backup.chmod(0o600)
    try:
        target.write_bytes(desired)
        subprocess.run(['nginx','-t'],capture_output=True,check=True)
        subprocess.run(['nginx','-s','reload'],capture_output=True,check=True)
    except Exception:
        target.write_bytes(original)
        subprocess.run(['nginx','-t'],capture_output=True,check=True)
        subprocess.run(['nginx','-s','reload'],capture_output=True,check=True)
        raise
after={str(f):digest(f.read_bytes()) for f in Path('/etc/nginx').rglob('*.conf') if f.is_file()}
changed=[path for path in before if before[path]!=after.get(path)]
if any(path!=str(target) for path in changed): raise RuntimeError('Another nginx configuration changed')
print(json.dumps({'checkOnly':check_only,'rollback':rollback,'changedFiles':changed,
                 'beforeSha256':digest(original),'afterSha256':digest(target.read_bytes()),
                 'otherVirtualHostsUnchanged':True,'backup':str(backup)}))
'''

if __name__ == '__main__':
    config = base64.b64encode((HERE / 'test.aibeego.com.conf').read_bytes()).decode('ascii')
    script = 'CONFIG=' + repr(config) + '\nROLLBACK=' + repr('--rollback' in sys.argv) + '\nCHECK_ONLY=' + repr('--check' in sys.argv) + '\n' + REMOTE
    result = subprocess.run(['ssh', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
                             '-o', 'ConnectTimeout=8', 'webauto-vps', 'python3', '-'],
                            input=script.encode(), capture_output=True)
    if result.returncode:
        print(result.stderr.decode(errors='replace'), file=sys.stderr)
        raise SystemExit(result.returncode)
    report = json.loads(result.stdout)
    (STATE / ('vps-rollback.json' if '--rollback' in sys.argv else 'vps-report.json')).write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report))
