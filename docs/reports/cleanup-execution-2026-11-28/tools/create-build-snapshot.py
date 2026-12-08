"""Prepare a disposable source snapshot for isolated validation; excludes secrets and data."""
import subprocess
import tarfile
from pathlib import Path

root = Path(__file__).resolve().parents[4]
destination = root / '.tmp/cleanup-validation/source-before.tar.gz'
destination.parent.mkdir(parents=True, exist_ok=True)
files = subprocess.check_output(['git', '-C', str(root), 'ls-files', '-z']).decode('utf-8').split('\0')
excluded = ('tmp-credit-economy-build/', 'chatbot_cskh_bundle_', 'backups/', 'review-code/', 'docs/')
with tarfile.open(destination, 'w:gz', compresslevel=3) as archive:
    for relative in files:
        source = root / relative
        if relative and not relative.startswith(excluded) and source.is_file():
            archive.add(source, arcname=relative, recursive=False)
print(destination)
