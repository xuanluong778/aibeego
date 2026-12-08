"""Export production Linux images as a transferable binary archive."""
import gzip
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

release = '20261203-92e05e9'
kind = sys.argv[1]
targets = ['api', 'worker', 'migration'] if kind == 'backend' else [kind]
root = Path(__file__).resolve().parents[2]
output = root / 'tmp/vps-9999' / release
archive = output / f'aibeego9999-{kind}-{release}.tar.gz'
images = [f'aibeego9999-{target}:{release}' for target in targets]
with gzip.open(archive, 'wb', compresslevel=1) as handle:
    process = subprocess.Popen(['docker', 'save', *images], stdout=subprocess.PIPE)
    try:
        shutil.copyfileobj(process.stdout, handle, length=1024 * 1024)
    finally:
        process.stdout.close()
    if process.wait() != 0:
        raise SystemExit('Image export failed')
metadata = {'file': archive.name, 'bytes': archive.stat().st_size, 'sha256': hashlib.file_digest(archive.open('rb'), 'sha256').hexdigest(), 'images': images}
(output / f'{kind}-images.json').write_text(json.dumps(metadata, indent=2))
print(json.dumps(metadata), flush=True)
