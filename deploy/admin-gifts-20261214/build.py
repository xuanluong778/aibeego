"""Build narrow gift artifacts from the captured local runtime, never from unrelated dirty source."""
from pathlib import Path
import json,subprocess
ROOT=Path(__file__).resolve().parents[2];FOLDER=Path(__file__).resolve().parent
BASE=json.loads((ROOT/'tmp/admin-gifts/runtime/runtime-private.json').read_text())
def run(args):
 r=subprocess.run(args,cwd=ROOT,capture_output=True)
 if r.returncode:
  (FOLDER/'build-failure.log').write_bytes(r.stdout+r.stderr)
  raise RuntimeError('Build failed; see deploy/admin-gifts-20261214/build-failure.log')
 return r.stdout.decode(errors='replace')
for mode in ['api','worker','web']:
 tag='aibeego-'+mode+':admin-gifts-20261214-local'
 base_tag='aibeego-'+mode+':before-admin-gifts-20261214'
 assert json.loads(run(['docker','image','inspect',base_tag]))[0]['Id']==BASE[mode]['Image'],'Baseline image moved'
 dockerfile=FOLDER/('Dockerfile.'+mode)
 dockerfile.write_text('FROM '+base_tag+'\nUSER root\nCOPY . /tmp/admin-gifts-release\nRUN node /tmp/admin-gifts-release/patch.cjs '+mode+'\nUSER '+(BASE[mode]['Config']['User'] or 'root')+'\n')
 log=run(['docker','build','--network','none','--pull=false','-f',str(dockerfile),'-t',tag,str(FOLDER)])
 (FOLDER/('build-'+mode+'.log')).write_text(log)
 print(json.dumps({'built':mode,'image':tag,'id':json.loads(run(['docker','image','inspect',tag]))[0]['Id']}),flush=True)
