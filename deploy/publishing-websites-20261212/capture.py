import json, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/publishing-websites-20261212'
OUT.mkdir(parents=True,exist_ok=True)
def run(args): return subprocess.check_output(args)
snapshot={s:json.loads(run(['docker','inspect','marketingspa-'+s]))[0] for s in ['web','api','worker','nginx','postgres','redis']}
if (OUT/'runtime-private.json').exists(): raise RuntimeError('Baseline already captured; review before replacing it.')
(OUT/'runtime-private.json').write_text(json.dumps(snapshot))
for s in ['web','api']:
 run(['docker','tag',snapshot[s]['Image'],'aibeego-'+s+':before-publishing-websites-20261212'])
 (OUT/(s+'-image-id.txt')).write_text(snapshot[s]['Image'])
code="const fs=require('fs'),path=require('path'),c=require('crypto');const root='/app/dist';const list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?list(path.join(p,d.name)):[path.join(p,d.name)]);console.log(JSON.stringify(Object.fromEntries(list(root).map(f=>[path.relative(root,f),c.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]))));"
(OUT/'api-inventory.json').write_bytes(run(['docker','exec','marketingspa-api','node','-e',code]))
print(json.dumps({'captured':True,'images':{s:snapshot[s]['Image'] for s in ['api','web']}}))
