"""Keep the existing test hostname connected to the local Docker gateway."""
from pathlib import Path
import datetime
import os
import subprocess
import time

ROOT = Path(__file__).resolve().parents[2]
STATE = ROOT / 'tmp/local-domain-test-20261208'
STATE.mkdir(parents=True, exist_ok=True)
STOP = STATE / 'tunnel.stop'
COMMAND = [
    'ssh', '-NT', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
    '-o', 'ConnectTimeout=10', '-o', 'ExitOnForwardFailure=yes',
    '-o', 'ServerAliveInterval=20', '-o', 'ServerAliveCountMax=3',
    '-R', '127.0.0.1:18080:127.0.0.1:8080', 'webauto-vps',
]


def log(message):
    print(datetime.datetime.now().isoformat(timespec='seconds'), message, flush=True)


if __name__ == '__main__':
    (STATE / 'tunnel.pid').write_text(str(os.getpid()), encoding='ascii')
    while not STOP.exists():
        log('Connecting HTTPS test gateway to localhost:8080.')
        child = subprocess.Popen(COMMAND, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        (STATE / 'ssh.pid').write_text(str(child.pid), encoding='ascii')
        try:
            while child.poll() is None and not STOP.exists():
                time.sleep(2)
        finally:
            if child.poll() is None:
                child.terminate()
                child.wait(timeout=10)
        if not STOP.exists():
            log('SSH disconnected; retrying in 5 seconds.')
            time.sleep(5)
    log('Tunnel stopped.')
