"""Deploy only the reviewed Marketing Autopilot page layout."""
import importlib.util
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = importlib.util.spec_from_file_location('web_only_release', HERE.parent / 'business-goals-20261208/apply-readable.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)
release.IMAGE = 'aibeego-web:local-autopilot-tabs-20261208'
release.ROLLBACK = 'aibeego-web:before-autopilot-tabs-20261208'
release.OUTPUT = ROOT / 'tmp/autopilot-tabs-20261208'
release.FILES.extend(['deploy/local-unified-dark.yml', 'deploy/local-autopilot-tabs.yml'])

if __name__ == '__main__':
    try:
        release.main()
    except subprocess.CalledProcessError as error:
        print(error.stderr.decode(errors='replace'), file=sys.stderr)
        raise SystemExit(error.returncode)
