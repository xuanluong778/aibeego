"""Promote only reviewed web/API images, retaining runtime environment and services."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import urlopen, Request
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tmp/content-ads-studio/deploy-base'
BASE = json.loads((OUT / 'runtime-private.json').read_text())
RELEASE = 'content-ads-studio-20261212'

def run(args, **kwargs):
    result = subprocess.run(args, capture_output=True, **kwargs)
    if result.returncode:
        # Do not print compose config or container environment on failure.
        raise RuntimeError('Command failed: ' + ' '.join(args[:3]) + ' (exit ' + str(result.returncode) + ')')
    return result.stdout

def inspect(service):
    return json.loads(run(['docker', 'inspect', 'marketingspa-' + service]))[0]

def environment(container):
    return dict(item.split('=', 1) for item in container['Config']['Env'])

def status(path, method='GET'):
    try:
        with urlopen(Request('http://127.0.0.1:8080' + path, method=method), timeout=5) as response:
            return response.status
    except HTTPError as error:
        return error.code

def deploy(rollback=False):
    before = {service: inspect(service) for service in BASE}
    if not rollback:
        for service in ['web', 'api']:
            if before[service]['Id'] != BASE[service]['Id']:
                raise RuntimeError(service + ' changed since the captured baseline; refusing promotion.')
        manifest = json.loads((ROOT / 'deploy' / RELEASE / 'release-manifest.json').read_text())
        for file, expected in manifest['sources'].items():
            if hashlib.sha256((ROOT / file).read_bytes()).hexdigest() != expected:
                raise RuntimeError('Reviewed source changed: ' + file)
    untouched = {s: before[s]['Id'] for s in ['worker', 'nginx', 'postgres', 'redis']}
    files = BASE['web']['Config']['Labels']['com.docker.compose.project.config_files'].split(',')
    if files != BASE['api']['Config']['Labels']['com.docker.compose.project.config_files'].split(','):
        raise RuntimeError('Compose baseline mismatch.')
    private = (ROOT / 'apps/api/uploads-private/content-ads-studio').resolve()
    if not private.is_relative_to(ROOT.resolve()):
        raise RuntimeError('Invalid private media path.')
    if not rollback:
        private.mkdir(parents=True, exist_ok=True)
    lines = ['services:']
    env = os.environ.copy()
    images = {}
    for service in ['api', 'web']:
        image = 'aibeego-' + service + (':before-' if rollback else ':local-') + RELEASE
        images[service] = json.loads(run(['docker', 'image', 'inspect', image]))[0]['Id']
        current = BASE[service]
        lines.extend(['  ' + service + ':', '    image: ' + json.dumps(image),
                      '    env_file: !reset []', '    environment: !override'])
        for index, (key, value) in enumerate(environment(current).items()):
            variable = 'CAS_LOCAL_' + service.upper() + '_' + str(index)
            env[variable] = value
            lines.append('      ' + json.dumps(key) + ': "${' + variable + '}"')
        lines.extend(['    working_dir: ' + json.dumps(current['Config']['WorkingDir']),
                      '    command: ' + json.dumps(current['Config']['Cmd']),
                      '    entrypoint: ' + json.dumps(current['Config']['Entrypoint']),
                      '    user: ' + json.dumps(current['Config']['User']),
                      '    volumes: !override'])
        mounts = list(current['Mounts'])
        if service == 'api' and not rollback:
            mounts.append({'Type': 'bind', 'Source': str(private),
                           'Destination': '/app/uploads-private/content-ads-studio', 'RW': True})
        for mount in mounts:
            if mount['Type'] != 'bind':
                raise RuntimeError('Unexpected mount type; review explicitly.')
            lines.extend(['      - type: bind', '        source: ' + json.dumps(mount['Source']),
                          '        target: ' + json.dumps(mount['Destination']),
                          '        read_only: ' + ('false' if mount['RW'] else 'true')])
    override = OUT / ('rollback-runtime.yml' if rollback else 'local-runtime.yml')
    override.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    command = ['docker', 'compose', '--project-name', 'aibeego']
    for file in files + [str(override)]:
        command.extend(['-f', file])
    configured = json.loads(run(command + ['config', '--format', 'json'], env=env, cwd=ROOT))
    for service in ['web', 'api']:
        if configured['services'][service]['environment'] != environment(BASE[service]):
            raise RuntimeError(service + ' environment would change.')
    if '--prepare-only' in sys.argv:
        print(json.dumps({'prepared': True, 'environmentPreserved': True, 'servicesToRecreate': ['api', 'web']}))
        return
    started = False
    try:
        started = True
        run(command + ['up', '-d', '--no-deps', '--no-build', '--pull', 'never', 'api', 'web'], env=env, cwd=ROOT)
        after = {s: inspect(s) for s in BASE}
        for service in ['api', 'web']:
            if after[service]['Image'] != images[service] or environment(after[service]) != environment(BASE[service]):
                raise RuntimeError('Runtime image/environment mismatch: ' + service)
            if after[service]['HostConfig']['PortBindings'] != BASE[service]['HostConfig']['PortBindings']:
                raise RuntimeError('Ports changed: ' + service)
        for service, original_id in untouched.items():
            if after[service]['Id'] != original_id:
                raise RuntimeError('Unexpected service recreation: ' + service)
        checks = {'/login': 200, '/api/v1/health': 200, '/api/v1/ready': 200}
        if not rollback:
            checks['/api/v1/content-marketing/content-ads-studio/capabilities'] = 401
        actual = {}
        for _ in range(60):
            try:
                actual = {path: status(path) for path in checks}
                if actual == checks:
                    break
            except (TimeoutError, OSError):
                pass
            if inspect('api')['RestartCount'] > 2:
                raise RuntimeError('API is restarting.')
            time.sleep(1)
        if actual != checks:
            raise RuntimeError('Local health/readiness mismatch: ' + json.dumps(actual))
        report = {'release': RELEASE, 'rollback': rollback, 'imageIds': images,
                  'environmentPreserved': True, 'portsPreserved': True,
                  'environmentHashes': {s: hashlib.sha256('\n'.join(sorted(BASE[s]['Config']['Env'])).encode()).hexdigest() for s in ['api', 'web']},
                  'otherServiceContainersUnchanged': True, 'databaseMigrationRun': False,
                  'privateMediaMount': not rollback, 'httpExpected': checks, 'httpActual': actual}
        (OUT / ('rollback.json' if rollback else 'rollout.json')).write_text(json.dumps(report, indent=2))
        print(json.dumps(report))
    except Exception:
        if started and not rollback:
            deploy(True)
        raise

if __name__ == '__main__':
    try:
        deploy('--rollback' in sys.argv)
    except Exception as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
