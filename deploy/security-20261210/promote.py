"""Launch or observe the durable remote rollout, without printing private env."""
from pathlib import Path
import json
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/security-release-20261210'
m=json.loads((OUT/'receipt.json').read_text())
release=m['release']
assert release.startswith('security-20261210-') and release.replace('-','').isalnum()
remote='/opt/marketingaz/releases/'+release
ssh=['ssh','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=8','webauto-vps','python3','-']
script='REMOTE='+repr(remote)+'\n'
if '--launch' in sys.argv:
    script+=r'''
from pathlib import Path
import json,subprocess,os
p=Path(REMOTE)
assert (p/'promote.py').is_file() and (p/'receipt.json').is_file()
state=json.loads((p/'status.json').read_text()) if (p/'status.json').exists() else {}
if state.get('phase')=='complete':print(json.dumps(state))
else:
    old_pid=int((p/'pid').read_text()) if (p/'pid').exists() else 0
    cmd=Path('/proc')/str(old_pid)/'cmdline'
    if old_pid and cmd.exists() and str(p/'promote.py').encode() in cmd.read_bytes():
        print(json.dumps({'running':True,'pid':old_pid,'phase':state.get('phase')}))
    else:
        log=open(p/'promote.log','ab');os.chmod(p/'promote.log',0o600)
        process=subprocess.Popen(['python3',str(p/'promote.py')],cwd=p,stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,start_new_session=True,close_fds=True)
        (p/'pid').write_text(str(process.pid));log.close()
        print(json.dumps({'launched':True,'pid':process.pid}))
'''
else:
    script+=r'''
from pathlib import Path
import json
p=Path(REMOTE)
state=json.loads((p/'status.json').read_text()) if (p/'status.json').exists() else {'phase':'not-started'}
print(json.dumps(state))
'''
result=subprocess.run(ssh,input=script.encode(),capture_output=True,check=True)
state=json.loads(result.stdout)
if 'phase' in state:(OUT/'deployment-status.json').write_text(json.dumps(state,indent=2),encoding='utf-8')
print(json.dumps(state))
