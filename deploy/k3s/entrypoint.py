#!/usr/bin/python3 -I
"""Root-owned entry point. CI supplies data; deployment Python stays root-owned."""
import os
from pathlib import Path
import re
import sys


def validate_release_path(value, releases):
    base = Path(releases).resolve(strict=True)
    supplied = Path(value)
    resolved = supplied.resolve(strict=True)
    if supplied.is_symlink() or resolved.parent.parent != base:
        raise ValueError('Release must be a regular file directly inside an approved release directory')
    if not re.fullmatch(r'[0-9a-f]{40}-[1-9][0-9]*-[1-9][0-9]*', resolved.parent.name):
        raise ValueError('Invalid release directory')
    if resolved.name != 'release.json' or not resolved.is_file() or not 0 < resolved.stat().st_size <= 16384:
        raise ValueError('Invalid release manifest')
    return resolved


def main():
    if os.geteuid() != 0 or len(sys.argv) != 2:
        raise ValueError('Expected one release manifest argument, executed through sudo')
    manifest = validate_release_path(sys.argv[1], '/opt/aibeego-k3s/dev/releases')
    kit = Path('/opt/aibeego-k3s/dev/kit')
    for name in ('render.py', 'release.py', 'capacity.py', 'environments.json'):
        source = kit / name
        stat = source.stat()
        if source.is_symlink() or stat.st_uid != 0 or stat.st_mode & 0o022:
            raise ValueError('Deployment helper ownership or permissions are invalid')
    os.environ.clear()
    os.environ.update(PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
                      HOME='/root', KUBECONFIG='/etc/rancher/k3s/k3s.yaml')
    sys.path.insert(0, str(kit))
    import release
    sys.argv = ['aibeego-release', '--config', '/etc/aibeego-k3s/dev.json', '--release', str(manifest)]
    release.main()


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # Never echo payloads or cluster command output to CI.
        print('Deployment stopped: ' + type(error).__name__, file=sys.stderr)
        sys.exit(1)
