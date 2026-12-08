"""Build Linux production images from a committed source snapshot, without env files."""
import argparse
import json
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
parser = argparse.ArgumentParser()
parser.add_argument('--release', default='20261203-92e05e9')
parser.add_argument('--target', default='build', choices=['build', 'api', 'worker', 'web', 'migration'])
args = parser.parse_args()
output = ROOT / 'tmp' / 'vps-9999' / args.release
context = output / 'context'
output.mkdir(parents=True, exist_ok=True)
if not context.exists():
    archive = output / 'source.tar'
    with archive.open('wb') as handle:
        subprocess.run(['git', 'archive', '--format=tar', 'HEAD'], cwd=ROOT, stdout=handle, check=True)
    context.mkdir()
    with tarfile.open(archive) as source:
        for member in source:
            parts = Path(member.name).parts
            if not parts or any(part.startswith('.env') for part in parts):
                continue
            if parts[0] in ['apps', 'packages', 'scripts', 'tests'] or (len(parts) == 1 and member.isfile()):
                source.extract(member, context, filter='data')
    (context / '.dockerignore').write_text('node_modules\n**/node_modules\n**/.next*\n**/dist\n**/*.tsbuildinfo\n.env*\n', encoding='utf-8')
shutil.copyfile(ROOT / 'deploy/vps-9999/Dockerfile', context / 'Dockerfile')
image = f'aibeego9999-{args.target}:{args.release}'
log = output / f'build-{args.target}.log'
print(json.dumps({'image': image, 'log': str(log)}), flush=True)
with log.open('w', encoding='utf-8') as handle:
    command = ['docker', 'build', '--progress=plain', '--target', args.target, '--build-arg', f'SOURCE_IMAGE=aibeego9999-build:{args.release}']
    if args.target == 'web':
        current = json.loads(subprocess.check_output(['docker', 'inspect', 'marketingspa-api']))[0]
        env = dict(item.split('=', 1) for item in current['Config']['Env'] if '=' in item)
        client_id = env.get('NEXT_PUBLIC_GOOGLE_CLIENT_ID', '')
        command += ['--build-arg', 'NEXT_PUBLIC_GOOGLE_CLIENT_ID=' + client_id]
    command += ['-t', image, '-f', str(context / 'Dockerfile'), str(context)]
    result = subprocess.run(command, cwd=ROOT, stdout=handle, stderr=subprocess.STDOUT)
print(log.read_text(encoding='utf-8', errors='replace')[-14000:])
raise SystemExit(result.returncode)
