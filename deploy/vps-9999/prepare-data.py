"""One-time export of the database used by the running local application."""
import hashlib
import json
import secrets
import subprocess
import tarfile
from pathlib import Path
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[2]
RELEASE = '20261203-92e05e9'
OUT = ROOT / 'tmp/vps-9999' / RELEASE
OUT.mkdir(parents=True, exist_ok=True)
info = json.loads(subprocess.check_output(['docker', 'inspect', 'marketingspa-api']))[0]
env = dict(item.split('=', 1) for item in info['Config']['Env'] if '=' in item)
source = urlsplit(env['DATABASE_URL'])
if source.hostname != '116.118.45.72' or source.path != '/marketingspa':
    raise SystemExit('Source database changed; inspect before exporting.')
manifest = OUT / 'data-export.json'
if manifest.exists():
    raise SystemExit('This release already has a completed database export; refusing to export again.')
dump_env = OUT / 'dump.env'
dump_env.write_text('PGPASSWORD=' + unquote(source.password or '') + '\n', encoding='utf-8')
try:
    command = ['docker', 'run', '--rm', '--name', 'aibeego9999-export', '--env-file', str(dump_env), '-v', str(OUT) + ':/backup', 'postgres:16-alpine', 'pg_dump', '--host', source.hostname, '--port', str(source.port or 5432), '--username', unquote(source.username or ''), '--dbname', source.path.lstrip('/'), '--format=custom', '--no-owner', '--no-acl', '--file=/backup/database.dump']
    subprocess.run(command, check=True)
finally:
    dump_env.unlink(missing_ok=True)
password = secrets.token_hex(32)
(OUT / '.env').write_text(f'RELEASE={RELEASE}\nPOSTGRES_PASSWORD={password}\n', encoding='utf-8')
for key in ['PATH', 'NODE_VERSION', 'YARN_VERSION', 'PNPM_HOME', 'GPG_KEYS', 'HOME', 'HOSTNAME']:
    env.pop(key, None)
app_url = 'http://160.22.122.33:9999'
env.update({
    'NODE_ENV': 'production', 'HOST': '0.0.0.0', 'PORT': '4000',
    'DATABASE_URL': f'postgresql://aibeego:{password}@postgres:5432/aibeego9999?schema=public',
    'DIRECT_URL': f'postgresql://aibeego:{password}@postgres:5432/aibeego9999?schema=public',
    'REDIS_URL': 'redis://redis:6379', 'APP_URL': app_url, 'API_URL': app_url,
    'NEXT_PUBLIC_APP_URL': app_url, 'NEXT_PUBLIC_API_URL': app_url,
    'NEXT_PUBLIC_WS_URL': 'ws://160.22.122.33:9999',
    'API_INTERNAL_URL': 'http://api:4000', 'CORS_ORIGINS': app_url,
    'COOKIE_DOMAIN': '', 'TRUST_PROXY': '1',
})
def quote(value):
    return "'" + value.replace('\\', '\\\\').replace("'", "\\'") + "'"
(OUT / 'runtime.env').write_text(''.join(key + '=' + quote(value) + '\n' for key, value in sorted(env.items())), encoding='utf-8')
uploads = ROOT / 'apps/api/uploads'
files = [p for p in uploads.rglob('*') if p.is_file()] if uploads.exists() else []
with tarfile.open(OUT / 'uploads.tar.gz', 'w:gz') as archive:
    for path in files:
        archive.add(path, arcname=path.relative_to(uploads).as_posix(), recursive=False)
metadata = {'release': RELEASE, 'sourceHost': source.hostname, 'sourceDatabase': source.path, 'dumpBytes': (OUT / 'database.dump').stat().st_size, 'dumpSHA256': hashlib.file_digest((OUT / 'database.dump').open('rb'), 'sha256').hexdigest(), 'uploadFiles': len(files), 'uploadBytes': sum(p.stat().st_size for p in files)}
manifest.write_text(json.dumps(metadata, indent=2), encoding='utf-8')
print(json.dumps(metadata), flush=True)
