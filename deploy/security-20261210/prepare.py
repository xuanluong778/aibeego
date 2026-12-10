"""Create an isolated Linux build context for the reviewed security changes."""
from pathlib import Path
import hashlib
import io
import json
import shutil
import subprocess
import tarfile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tmp/security-release-20261210'
OUT.mkdir(parents=True, exist_ok=True)

def git(*args):
    return subprocess.check_output(['git', '-c', 'core.autocrlf=false', *args], cwd=ROOT)

base = git('rev-parse', 'HEAD').decode().strip()
files = git('diff', '--name-only', '--', 'apps/api/src', 'apps/web/src', 'packages/shared/src').decode().splitlines()
files += git('ls-files', '--others', '--exclude-standard', '--', 'apps/api/src', 'apps/web/src', 'packages/shared/src').decode().splitlines()
files = sorted(set(files))
entries = []
for name in files:
    data = (ROOT / name).read_bytes()
    previous = subprocess.run(['git', 'show', f'HEAD:{name}'], cwd=ROOT, capture_output=True)
    entries.append({'file': name, 'sha256': hashlib.sha256(data).hexdigest(), 'baseSha256': hashlib.sha256(previous.stdout).hexdigest() if previous.returncode == 0 else None})
digest = hashlib.sha256(json.dumps({'base': base, 'files': entries}, sort_keys=True).encode()).hexdigest()
release = 'security-20261210-' + digest[:10]
context = OUT / release / 'context'
if not context.exists():
    context.mkdir(parents=True)
    archive = git('archive', '--format=tar', 'HEAD')
    with tarfile.open(fileobj=io.BytesIO(archive)) as source:
        for member in source:
            parts = Path(member.name).parts
            if not parts or any(p.startswith('.env') for p in parts):
                continue
            if parts[0] in ('apps', 'packages', 'scripts', 'tests') or (len(parts) == 1 and member.isfile()):
                source.extract(member, context, filter='data')
for name in files + ['scripts/helpers/security-regression-harness.cjs', 'scripts/test-security-priority-1-4.cjs', 'scripts/test-security-priority-5-9.cjs']:
    target = context / name
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(ROOT / name, target)
shutil.copyfile(Path(__file__).with_name('Dockerfile'), context / 'Dockerfile')
(context / '.dockerignore').write_text('node_modules\n**/node_modules\n**/.next*\n**/dist\n**/*.tsbuildinfo\n.env*\n.git\ntmp\n.tmp\nbackups\n', encoding='utf-8')
manifest = {'release': release, 'baseCommit': base, 'patchSha256': digest, 'files': entries, 'apiImage': f'aibeego-api:{release}', 'webImage': f'aibeego-web:{release}', 'context': str(context)}
(OUT / 'release.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
(context / 'security-release.json').write_text(json.dumps({k: v for k,v in manifest.items() if k != 'context'}, indent=2), encoding='utf-8')
print(json.dumps({'release': release, 'base': base, 'sourceFiles': len(files), 'context': str(context)}))
