"""Release the planner's readable UI, preserving environment and all other services."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'tmp/business-goals-readable-20261208'
IMAGE = 'aibeego-web:local-goals-dark-20261208'
ROLLBACK = 'aibeego-web:before-goals-dark-20261208'
FILES = [
    'docker-compose.yml', 'docker-compose.local.yml',
    'deploy/local-members-avatars-topbar.yml', 'deploy/local-my-work-layout.yml',
    'deploy/local-pricing-redesign.yml', 'deploy/local-business-goals.yml',
    'deploy/local-business-goals-readable.yml',
]


def run(args, **kwargs):
    return subprocess.run(args, check=True, capture_output=True, **kwargs)


def inspect(name):
    return json.loads(run(['docker', 'inspect', name]).stdout)[0]


def main():
    rollback = '--rollback' in sys.argv
    desired_image = ROLLBACK if rollback else IMAGE
    run(['docker', 'image', 'inspect', desired_image])
    current = inspect('marketingspa-web')
    untouched = {service: inspect('marketingspa-' + service)['Id']
                 for service in ['api', 'worker', 'postgres', 'redis', 'nginx']}
    if not rollback and current['Config']['Image'] != IMAGE:
        run(['docker', 'tag', current['Image'], ROLLBACK])
    environment = os.environ.copy()
    lines = ['services:', '  web:', '    image: ' + json.dumps(desired_image),
             '    env_file: !reset []', '    environment: !override']
    for index, item in enumerate(current['Config']['Env']):
        key, value = item.split('=', 1)
        variable = 'BG_READABLE_WEB_' + str(index)
        environment[variable] = value
        lines.append('      ' + json.dumps(key) + ': "${' + variable + '}"')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    override = OUTPUT / 'runtime-environment.yml'
    override.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    command = ['docker', 'compose', '--project-name', 'aibeego']
    for file in FILES:
        command.extend(['-f', str(ROOT / file)])
    command.extend(['-f', str(override)])
    configured = json.loads(run(command + ['config', '--format', 'json'], env=environment, cwd=ROOT).stdout)
    original = dict(item.split('=', 1) for item in current['Config']['Env'])
    if configured['services']['web']['environment'] != original:
        raise RuntimeError('Web environment would change; refusing release.')
    result = run(command + ['up', '-d', '--no-deps', '--no-build', '--pull', 'never', 'web'], env=environment, cwd=ROOT)
    after = inspect('marketingspa-web')
    if dict(item.split('=', 1) for item in after['Config']['Env']) != original:
        raise RuntimeError('Runtime environment verification failed.')
    for service, container_id in untouched.items():
        if inspect('marketingspa-' + service)['Id'] != container_id:
            raise RuntimeError(service + ' unexpectedly recreated.')
    report = {
        'beforeImage': current['Config']['Image'], 'afterImage': after['Config']['Image'],
        'environmentHash': hashlib.sha256('\n'.join(sorted(current['Config']['Env'])).encode()).hexdigest(),
        'environmentPreserved': True, 'servicesRecreated': ['web'],
        'otherServiceContainersUnchanged': True, 'databaseChanged': False,
    }
    (OUTPUT / ('rollback.json' if rollback else 'rollout.json')).write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(result.stderr.decode(errors='replace'))
    print(json.dumps(report))


if __name__ == '__main__':
    try:
        main()
    except subprocess.CalledProcessError as error:
        print(error.stderr.decode(errors='replace'), file=sys.stderr)
        raise SystemExit(error.returncode)
