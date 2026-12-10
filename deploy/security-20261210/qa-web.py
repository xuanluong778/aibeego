"""Run the exact release web image behind a private disposable QA proxy."""
from pathlib import Path
import json
import subprocess
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tmp/security-release-20261210'
m = json.loads((OUT/'release.json').read_text())
qa = json.loads((OUT/'qa-state.json').read_text())
names, network = qa['containers'], qa['network']
browser_network = network + '-browser'

def run(args):
    return subprocess.check_output(args)

def owned(name):
    result = subprocess.run(['docker','inspect',name],capture_output=True)
    if result.returncode: return False
    obj = json.loads(result.stdout)[0]
    assert obj['Config']['Labels'].get('codex.task') == 'security-20261210'
    assert network in obj['NetworkSettings']['Networks']
    return True

assert json.loads(run(['docker','network','inspect',network]))[0]['Internal'] is True
if subprocess.run(['docker','network','inspect',browser_network],capture_output=True).returncode:
    run(['docker','network','create','--label','codex.task=security-20261210',browser_network])
config = OUT/'qa-nginx.conf'
config.write_text('''events { worker_connections 128; }
http {
  access_log off;
  map $http_upgrade $connection_upgrade { default upgrade; '' close; }
  server {
    listen 80;
    client_max_body_size 10m;
    location /api/ { proxy_pass http://api:4000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; }
    location /uploads/ { proxy_pass http://api:4000; proxy_set_header Host $host; }
    location /socket.io/ { proxy_pass http://api:4000; proxy_http_version 1.1; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection $connection_upgrade; }
    location / { proxy_pass http://web:3000; proxy_set_header Host $http_host; proxy_set_header X-Forwarded-Host $http_host; proxy_set_header X-Forwarded-Proto $scheme; }
  }
}
''',encoding='utf-8')
if not owned(names['web']):
    run(['docker','run','-d','--name',names['web'],'--label','codex.task=security-20261210',
         '--network',network,'--network-alias','web','-e','NODE_ENV=production',
         '-e','API_INTERNAL_URL=http://api:4000','-e','LANDING_PAGE_API_INTERNAL_URL=http://api:4000',m['webImage']])
assert json.loads(run(['docker','inspect',names['web']]))[0]['Image'] == json.loads(run(['docker','image','inspect',m['webImage']]))[0]['Id']
if owned(names['nginx']):
    current = json.loads(run(['docker','inspect',names['nginx']]))[0]
    if browser_network not in current['NetworkSettings']['Networks']:
        run(['docker','rm','-f',names['nginx']])
if not owned(names['nginx']):
    run(['docker','create','--name',names['nginx'],'--label','codex.task=security-20261210',
         '--network',browser_network,'-p',f'127.0.0.1:{qa["webPort"]}:80','--mount',
         f'type=bind,source={config},target=/etc/nginx/nginx.conf,readonly','nginx:alpine'])
    run(['docker','network','connect',network,names['nginx']])
    run(['docker','start',names['nginx']])
run(['docker','exec',names['nginx'],'nginx','-t'])
run(['docker','exec',names['nginx'],'nginx','-s','reload'])
url=f'http://localhost:{qa["webPort"]}/login'
for attempt in range(40):
    try:
        with urllib.request.urlopen(url,timeout=3) as response:
            if response.status == 200: break
    except Exception: pass
    time.sleep(1)
else: raise RuntimeError('QA web not ready')
print(json.dumps({'webReady':True,'url':url,'productionCredentialsUsed':False}))
