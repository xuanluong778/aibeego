"""Start disposable PostgreSQL/Redis/API containers on an isolated network."""
from pathlib import Path
import json
import secrets
import subprocess
import time
import sys
sys.stdout.reconfigure(encoding='utf-8',errors='replace')

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tmp/security-release-20261210'
manifest = json.loads((OUT/'release.json').read_text())
suffix = manifest['patchSha256'][:8]
network = 'aibeego-security-qa-' + suffix
names = {key: network+'-'+key for key in ['postgres','redis','api','web','nginx']}

def run(args, **kwargs):
    return subprocess.run(args, check=True, capture_output=True, **kwargs)

def exists(kind, name):
    return subprocess.run(['docker',kind,'inspect',name],capture_output=True).returncode == 0

if not exists('network',network):
    run(['docker','network','create','--internal','--label','codex.task=security-20261210',network])
if (OUT/'qa-state.json').exists():
    state = json.loads((OUT/'qa-state.json').read_text())
else:
    state = {'network':network,'containers':names,'password':secrets.token_urlsafe(24),'jwtSecret':secrets.token_hex(32),'refreshSecret':secrets.token_hex(32),'webPort':18041}
    (OUT/'qa-state.json').write_text(json.dumps(state,indent=2),encoding='utf-8')
if not exists('container',names['postgres']):
    run(['docker','run','-d','--name',names['postgres'],'--label','codex.task=security-20261210','--network',network,'--network-alias','postgres','--tmpfs','/var/lib/postgresql/data','-e','POSTGRES_USER=qa','-e','POSTGRES_DB=security_qa','-e','POSTGRES_PASSWORD='+state['password'],'postgres:16-alpine'])
if not exists('container',names['redis']):
    run(['docker','run','-d','--name',names['redis'],'--label','codex.task=security-20261210','--network',network,'--network-alias','redis','--read-only','--tmpfs','/data','redis:7-alpine','redis-server','--save','','--appendonly','no'])
for attempt in range(30):
    if subprocess.run(['docker','exec',names['postgres'],'pg_isready','-U','qa','-d','security_qa'],capture_output=True).returncode == 0: break
    time.sleep(1)
else: raise RuntimeError('QA PostgreSQL not ready')
if not state.get('schemaApplied'):
    build_image = 'aibeego9999-build:20261203-92e05e9'
    schema = str(ROOT/'packages/database/prisma')
    generated = run(['docker','run','--rm','--entrypoint','sh','--mount',f'type=bind,source={schema},target=/schema,readonly',build_image,'-c','cd /app && pnpm exec prisma migrate diff --from-empty --to-schema-datamodel /schema/schema.prisma --script']).stdout
    (OUT/'qa-schema.sql').write_bytes(generated)
    run(['docker','exec','-i',names['postgres'],'psql','-U','qa','-d','security_qa','-v','ON_ERROR_STOP=1'],input=generated)
    state['schemaApplied'] = True
    (OUT/'qa-state.json').write_text(json.dumps(state,indent=2),encoding='utf-8')
if '--recreate-api' in sys.argv and exists('container',names['api']):
    current=json.loads(run(['docker','inspect',names['api']]).stdout)[0]
    assert current['Config']['Labels'].get('codex.task')=='security-20261210' and network in current['NetworkSettings']['Networks']
    run(['docker','rm','-f',names['api']])
if not exists('container',names['api']):
    env = {'DATABASE_URL':f'postgresql://qa:{state["password"]}@postgres:5432/security_qa?schema=public','REDIS_URL':'redis://redis:6379','NODE_ENV':'production','JWT_SECRET':state['jwtSecret'],'JWT_REFRESH_SECRET':state['refreshSecret'],'ENCRYPTION_KEY':secrets.token_hex(32),'UPLOAD_SIGNING_SECRET':secrets.token_hex(32),'APP_URL':'http://localhost:18041','NEXT_PUBLIC_APP_URL':'http://localhost:18041','AUTH_OTP_DEV_FALLBACK':'false','SECURITY_RELEASE_QA':'1','PORT':'4000'}
    env['OAUTH_CONNECTION']='false'
    command = ['docker','run','-d','--name',names['api'],'--label','codex.task=security-20261210','--network',network,'--network-alias','api','--tmpfs','/app/uploads']
    for key,value in env.items(): command += ['-e',key+'='+value]
    command.append(manifest['apiImage'])
    run(command)
print(json.dumps({'network':network,'containers':names,'schemaApplied':True,'productionCredentialsUsed':False}))
