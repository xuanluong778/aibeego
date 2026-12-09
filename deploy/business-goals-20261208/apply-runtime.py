"""Recreate only web/API, preserving their actual running environment and every other service."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[2]
OUTPUT=ROOT/'tmp/business-goals-release-20261208'
FILES=['docker-compose.yml','docker-compose.local.yml','deploy/local-members-avatars-topbar.yml','deploy/local-my-work-layout.yml','deploy/local-pricing-redesign.yml','deploy/local-business-goals.yml']

def execute(args,**kwargs):
    return subprocess.run(args,check=True,capture_output=True,**kwargs)

def main():
    rollback='--rollback' in sys.argv
    environment=os.environ.copy()
    lines=['services:']
    before={}
    for service in ['api','web']:
        current=json.loads(execute(['docker','inspect','marketingspa-'+service]).stdout)[0]
        before[service]={'image':current['Config']['Image'],'imageId':current['Image'],'environmentHash':hashlib.sha256('\n'.join(sorted(current['Config']['Env'])).encode()).hexdigest()}
        image=f"aibeego-{service}:{'before-business-goals-20261208' if rollback else 'local-business-goals-20261208'}"
        execute(['docker','image','inspect',image])
        lines.extend([f'  {service}:',f'    image: {json.dumps(image)}','    env_file: !reset []','    environment: !override'])
        for index,item in enumerate(current['Config']['Env']):
            key,value=item.split('=',1)
            variable=f'BG_RELEASE_{service.upper()}_{index}'
            environment[variable]=value
            lines.append(f'      {json.dumps(key)}: "${{{variable}}}"')
    OUTPUT.mkdir(parents=True,exist_ok=True)
    override=OUTPUT/'runtime-environment.yml'
    override.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    command=['docker','compose','--project-name','aibeego']
    for file in FILES: command.extend(['-f',str(ROOT/file)])
    command.extend(['-f',str(override)])
    desired=json.loads(execute(command+['config','--format','json'],env=environment,cwd=ROOT).stdout)
    for service in ['api','web']:
        current=json.loads(execute(['docker','inspect','marketingspa-'+service]).stdout)[0]
        original=dict(item.split('=',1) for item in current['Config']['Env'])
        if desired['services'][service]['environment']!=original:
            raise RuntimeError('Runtime environment would change; refusing rollout.')
    result=execute(command+['up','-d','--no-deps','--no-build','--pull','never','api','web'],env=environment,cwd=ROOT)
    after={service:json.loads(execute(['docker','inspect','marketingspa-'+service]).stdout)[0]['Config']['Image'] for service in ['api','web']}
    (OUTPUT/('rollback.json' if rollback else 'rollout.json')).write_text(json.dumps({'before':before,'after':after,'environment':'preserved byte-for-byte','servicesRecreated':['api','web']},indent=2),encoding='utf-8')
    print(result.stdout.decode(errors='replace'))
    print(result.stderr.decode(errors='replace'))
    print(json.dumps({'images':after,'environment':'unchanged','otherServices':'not recreated'}))

if __name__=='__main__':
    try: main()
    except subprocess.CalledProcessError as error:
        print(error.stderr.decode(errors='replace'),file=sys.stderr)
        raise SystemExit(error.returncode)
