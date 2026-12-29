"""Capture release inputs without printing environment values or credentials."""
from pathlib import Path
import subprocess, json, hashlib
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tmp/content-ads-studio/deploy-base'
OUT.mkdir(parents=True,exist_ok=True)
def run(args):
    return subprocess.run(args,capture_output=True,check=True).stdout
services=['web','api','worker','nginx','postgres','redis']
snapshot={s:json.loads(run(['docker','inspect','marketingspa-'+s]))[0] for s in services}
(OUT/'runtime-private.json').write_text(json.dumps(snapshot))
for s in ['web','api']:
    run(['docker','tag',snapshot[s]['Image'],'aibeego-'+s+':before-content-ads-studio-20261212'])
code="""const fs=require('fs'),path=require('path'),c=require('crypto');const root='/app/dist';const list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?list(path.join(p,d.name)):[path.join(p,d.name)]);console.log(JSON.stringify(Object.fromEntries(list(root).map(f=>[path.relative(root,f),c.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]))));"""
(OUT/'api-inventory.json').write_bytes(run(['docker','exec','marketingspa-api','node','-e',code]))
for name,source in [('web',snapshot['web']),('api',snapshot['api'])]:
    (OUT/(name+'-image-id.txt')).write_text(source['Image'])
manifest=json.loads((ROOT/'tmp/content-ads-studio/build/source-manifest.json').read_text())
for file,expected in manifest['sourceHashes'].items():
    if hashlib.sha256((ROOT/file).read_bytes()).hexdigest()!=expected: raise RuntimeError('Source changed since reviewed build: '+file)
print(json.dumps({'capturedServices':services,'webBase':snapshot['web']['Image'],'apiBase':snapshot['api']['Image'],'sourceHashesMatch':True}))
