"""Compare candidate/runtime environment without disclosing application values."""
from pathlib import Path
import json
import subprocess

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/security-release-20261210'
m=json.loads((OUT/'release.json').read_text())
candidate={}
for s in ['api','web']:
    image=json.loads(subprocess.check_output(['docker','image','inspect',m[s+'Image']]))[0]
    candidate[s]=dict(e.split('=',1) for e in image['Config']['Env'])
remote=r'''
import json,subprocess
command=['docker','compose','-p','marketingaz','--project-directory','/opt/marketingaz']
for name in ['docker-compose.yml','docker-compose.vps.yml','docker-compose.limits.yml','docker-compose.release.yml']:command+=['-f','/opt/marketingaz/'+name]
merged=json.loads(subprocess.check_output(command+['config','--format','json']))
report={}
for service in ['api','web']:
    obj=json.loads(subprocess.check_output(['docker','inspect','marketingspa-'+service]))[0]
    before=dict(e.split('=',1) for e in obj['Config']['Env'])
    after={**CANDIDATE[service],**{k:str(v) for k,v in merged['services'][service].get('environment',{}).items()},'NODE_ENV':'production'}
    differences=[]
    for key in before.keys()|after.keys():
        if before.get(key)!=after.get(key):
            row={'key':key,'beforePresent':key in before,'afterPresent':key in after}
            if key in ['NODE_ENV','NODE_VERSION','YARN_VERSION','NEXT_TELEMETRY_DISABLED','HOST','HOSTNAME','PORT']:row.update(before=before.get(key),after=after.get(key))
            differences.append(row)
    report[service]=differences
print(json.dumps(report))
'''
script='CANDIDATE='+repr(candidate)+'\n'+remote
result=subprocess.run(['ssh','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=8','webauto-vps','python3','-'],input=script.encode(),capture_output=True,check=True)
print(result.stdout.decode())
