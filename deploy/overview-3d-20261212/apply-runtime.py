"""Recreate the web service with the reviewed Overview release and a retained rollback."""
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = importlib.util.spec_from_file_location('web_only_release', HERE.parent / 'business-goals-20261208/apply-readable.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)
release.IMAGE = 'aibeego-web:local-overview-3d-20261212'
release.ROLLBACK = 'aibeego-web:before-overview-3d-20261212'
release.OUTPUT = ROOT / 'tmp/overview-release-20261212'
release.FILES.extend(['deploy/local-unified-dark.yml', 'deploy/local-autopilot-tabs.yml', 'deploy/local-overview-3d.yml'])

if __name__ == '__main__':
    try:
        if '--rollback' not in sys.argv:
            manifest = json.loads((HERE / 'source-manifest.json').read_text())
            current = release.inspect('marketingspa-web')
            if current['Config']['Image'] != release.IMAGE and current['Image'] != manifest['baseImageId']:
                raise RuntimeError('Web base changed during preparation; rebuild from the new base.')
            for relative, expected in manifest['sources'].items():
                if hashlib.sha256((ROOT / relative).read_bytes()).hexdigest() != expected:
                    raise RuntimeError('Source changed after build: ' + relative)
        release.main()
    except subprocess.CalledProcessError as error:
        print(error.stderr.decode(errors='replace'), file=sys.stderr)
        raise SystemExit(error.returncode)
