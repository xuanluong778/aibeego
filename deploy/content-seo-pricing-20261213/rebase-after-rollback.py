"""Accept only this release's verified rollback, preserving the original snapshot."""
from pathlib import Path
import json,subprocess,shutil,os
p=Path('/tmp/content-seo-pricing-test');f=p/'runtime-private.json';b=json.loads(f.read_text());a={s:json.loads(subprocess.check_output(['docker','inspect',v['Name'].lstrip('/')]))[0] for s,v in b.items()}
def mounts(c):return sorted([(m['Type'],m['Source'],m['Destination'],m['RW'],m.get('Propagation','')) for m in c['Mounts']])
old=b['web'];new=a['web'];checks={'rollbackRecorded':json.loads((p/'rollback.json').read_text())['rollback'],'imageEqual':old['Image']==new['Image'],'environmentEqual':set(old['Config']['Env'])==set(new['Config']['Env']),'mountsEqual':mounts(old)==mounts(new),'portsEqual':old['HostConfig']['PortBindings']==new['HostConfig']['PortBindings'],'otherServicesUnchanged':all(a[s]['Id']==v['Id'] for s,v in b.items() if s!='web')}
print(json.dumps({'checks':checks,'rawMountsEqual':old['Mounts']==new['Mounts'],'mountMetadataBefore':[{k:m.get(k) for k in ['Type','Destination','Mode','RW','Propagation']} for m in old['Mounts']],'mountMetadataAfter':[{k:m.get(k) for k in ['Type','Destination','Mode','RW','Propagation']} for m in new['Mounts']]}))
if not all(checks.values()):raise RuntimeError('Rollback does not match the captured baseline.')
original=p/'runtime-original-private.json'
if original.exists():raise RuntimeError('Rollback baseline already recorded.')
shutil.copy2(f,original);os.chmod(original,0o600);f.write_text(json.dumps(a));os.chmod(f,0o600)
