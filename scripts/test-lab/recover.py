"""Recover only containers/networks belonging to one recorded test-lab run."""
import json,subprocess,sys
rid=sys.argv[1]
assert len(rid)==12 and all(c in '0123456789abcdef' for c in rid)
network='aibeego-testlab-'+rid
def inspect(kind,name):
    p=subprocess.run(['docker',kind,'inspect',name],capture_output=True)
    if p.returncode==0:return json.loads(p.stdout)[0]
    message=p.stderr.decode(errors='replace').lower()
    if 'no such' in message or ('network' in message and 'not found' in message):return None
    raise RuntimeError('Cannot verify Docker resource state')
try:
    subprocess.run(['docker','info'],check=True,capture_output=True)
    for service in ['api','redis','postgres']:
        name=network+'-'+service;o=inspect('container',name)
        if o:
            assert o['Config']['Labels'].get('testlab.run')==rid and network in o['NetworkSettings']['Networks']
            subprocess.run(['docker','rm','-f',name],check=True,capture_output=True)
        assert inspect('container',name) is None
    o=inspect('network',network)
    if o:
        assert o['Labels'].get('testlab.run')==rid and not o.get('Containers')
        subprocess.run(['docker','network','rm',network],check=True,capture_output=True)
    assert inspect('network',network) is None
    print('LAB_EVENT '+json.dumps({'type':'cleanup','status':'PASS','expected':'No owned containers or network','actual':{'containersAbsent':True,'networkAbsent':True,'runId':rid}}))
except Exception as e:
    print('LAB_EVENT '+json.dumps({'type':'cleanup','status':'FAILED','actual':str(e)}));sys.exit(1)
