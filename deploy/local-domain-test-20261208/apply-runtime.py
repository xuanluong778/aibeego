"""Update only local runtime URLs; preserve images, credentials and data."""
from pathlib import Path
import json
import os
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
STATE = ROOT / 'tmp/local-domain-test-20261208'
ORIGIN = 'https://test.aibeego.com'
SERVICES = ['api', 'web', 'worker']


def run(args, **kwargs):
    return subprocess.run(args, capture_output=True, check=True, **kwargs)


def inspect(name):
    return json.loads(run(['docker', 'inspect', 'marketingspa-' + name]).stdout)[0]


def main():
    STATE.mkdir(parents=True, exist_ok=True)
    backup = STATE / 'before-containers.json'
    current = {name: inspect(name) for name in SERVICES}
    if not backup.exists():
        backup.write_text(json.dumps(current), encoding='utf-8')
    originals = json.loads(backup.read_text(encoding='utf-8'))
    rollback = '--rollback' in sys.argv
    environment = os.environ.copy()
    lines = ['services:']
    expected = {}
    public_changes = {}
    for service in SERVICES:
        original = dict(item.split('=', 1) for item in originals[service]['Config']['Env'])
        desired = original.copy()
        if not rollback:
            desired.update({
                'APP_URL': ORIGIN, 'API_URL': ORIGIN,
                'NEXT_PUBLIC_APP_URL': ORIGIN, 'NEXT_PUBLIC_API_URL': ORIGIN,
                'META_AUTO_POST_REDIRECT_URI': ORIGIN + '/api/v1/auto-post/facebook/oauth/callback',
                'META_EXPECTED_OAUTH_REDIRECT_URI': ORIGIN + '/api/v1/auto-post/facebook/oauth/callback',
                'META_ADS_REDIRECT_URI': ORIGIN + '/api/v1/ad-performance/facebook/oauth/callback',
                'META_ADS_EXPECTED_REDIRECT_URI': ORIGIN + '/api/v1/ad-performance/facebook/oauth/callback',
                'META_REDIRECT_URI': ORIGIN + '/api/v1/ad-performance/facebook/oauth/callback',
                'NEXT_PUBLIC_WS_URL': 'wss://test.aibeego.com',
            })
            origins = [value.strip() for value in original.get('CORS_ORIGIN', '').split(',') if value.strip()]
            desired['CORS_ORIGIN'] = ','.join(dict.fromkeys(origins + [ORIGIN]))
        expected[service] = desired
        public_changes[service] = {key: value for key, value in desired.items() if value != original.get(key)}
        lines.extend(['  ' + service + ':', '    image: ' + json.dumps(originals[service]['Config']['Image']),
                      '    env_file: !reset []', '    environment: !override'])
        for index, (key, value) in enumerate(sorted(desired.items())):
            variable = 'LOCAL_DOMAIN_' + service.upper() + '_' + str(index)
            environment[variable] = value
            lines.append('      ' + json.dumps(key) + ': "${' + variable + '}"')
    override = STATE / 'runtime-environment.yml'
    override.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    source_files = originals['web']['Config']['Labels']['com.docker.compose.project.config_files'].split(',')
    source_files = [path for path in source_files if Path(path).parent.name != 'autopilot-tabs-20261208']
    source_files = [path for path in source_files if 'tmp' not in Path(path).parts]
    command = ['docker', 'compose', '--project-name', 'aibeego']
    for path in source_files:
        command.extend(['-f', path])
    command.extend(['-f', str(override)])
    config = json.loads(run(command + ['config', '--format', 'json'], env=environment, cwd=ROOT).stdout)
    for service in SERVICES:
        if config['services'][service]['environment'] != expected[service]:
            raise RuntimeError('Unexpected environment for ' + service)
        if config['services'][service]['image'] != originals[service]['Config']['Image']:
            raise RuntimeError('Unexpected image for ' + service)
    untouched = {name: inspect(name)['Id'] for name in ['postgres', 'redis', 'nginx']}
    if '--check' not in sys.argv:
        result = run(command + ['up', '-d', '--no-deps', '--no-build', '--pull', 'never'] + SERVICES,
                     env=environment, cwd=ROOT)
        for service in SERVICES:
            after = inspect(service)
            if dict(item.split('=', 1) for item in after['Config']['Env']) != expected[service]:
                raise RuntimeError('Runtime verification failed for ' + service)
        for name, container_id in untouched.items():
            if inspect(name)['Id'] != container_id:
                raise RuntimeError('Unexpected container change: ' + name)
    report = {'rollback': rollback, 'checkOnly': '--check' in sys.argv,
              'changes': public_changes, 'imagesPreserved': True,
              'databaseChanged': False, 'otherServicesUnchanged': True}
    (STATE / ('rollback.json' if rollback else 'runtime-report.json')).write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report))


if __name__ == '__main__':
    try:
        main()
    except subprocess.CalledProcessError as error:
        print(error.stderr.decode(errors='replace'), file=sys.stderr)
        raise SystemExit(error.returncode)
