"""Use the verified web-only rollout with the unified theme image and its own rollback."""
import importlib.util
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = importlib.util.spec_from_file_location('web_only_release', HERE.parent / 'business-goals-20261208/apply-readable.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)
release.IMAGE = 'aibeego-web:local-unified-dark-20261208'
release.ROLLBACK = 'aibeego-web:before-unified-dark-20261208'
release.OUTPUT = ROOT / 'tmp/dark-theme-20261208'
release.FILES.append('deploy/local-unified-dark.yml')

if __name__ == '__main__':
    try:
        release.main()
    except subprocess.CalledProcessError as error:
        print(error.stderr.decode(errors='replace'), file=sys.stderr)
        raise SystemExit(error.returncode)
