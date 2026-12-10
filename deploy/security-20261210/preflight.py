"""Read deployment metadata and source hashes. Never print/copy private env values."""
from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tmp/security-release-20261210'
manifest = json.loads((OUT / 'release.json').read_text())
REMOTE = r'''
import hashlib,json,pathlib,subprocess
root=pathlib.Path('/var/www/aibeego_com_usr/aibeego-github')
result={'baseCommit':subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip(),'sourceFiles':[],'containers':{}}
for name in FILES:
 p=root/name
 result['sourceFiles'].append({'file':name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None})
for name in ['marketingspa-api','marketingspa-web','marketingspa-postgres','marketingspa-redis','marketingspa-nginx']:
 obj=json.loads(subprocess.check_output(['docker','inspect',name],text=True))[0]
 env=dict(item.split('=',1) for item in obj['Config'].get('Env',[]) if '=' in item)
 row={'id':obj['Id'],'imageId':obj['Image'],'image':obj['Config']['Image'],'status':obj['State']['Status'],'envSha256':hashlib.sha256(json.dumps(sorted(env.items())).encode()).hexdigest()}
 if name=='marketingspa-api':
  row['smtpConfigured']=all(bool(env.get(k,'').strip()) for k in ['SMTP_HOST','SMTP_USER','SMTP_PASS'])
  row['jwtSecretStrong']=len(env.get('JWT_SECRET',''))>=32
  row['redisConfigured']=bool(env.get('REDIS_URL'))
  row['nodeEnv']=env.get('NODE_ENV')
  result['publicGoogleClientId']=env.get('NEXT_PUBLIC_GOOGLE_CLIENT_ID','')
 result['containers'][name]=row
schema=subprocess.check_output(['docker','exec','marketingspa-api','sh','-c',"find /app/node_modules -path '*/.prisma/client/schema.prisma' -exec sha256sum {} +"],text=True)
result['runtimeSchemaHashes']=[line.split()[0] for line in schema.splitlines()]
result['runtimeSchema']=subprocess.check_output(['docker','exec','marketingspa-api','sh','-c',"find /app/node_modules -path '*/.prisma/client/schema.prisma' -print -quit | xargs -r cat"],text=True)
print(json.dumps(result))
'''
script = 'FILES=' + repr([row['file'] for row in manifest['files']]) + '\n' + REMOTE
run = subprocess.run(['ssh','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=8','webauto-vps','python3','-'], input=script.encode(), capture_output=True, check=True)
state = json.loads(run.stdout)
assert state['baseCommit'] == manifest['baseCommit'], 'Production source revision changed'
actual = {row['file']:row['sha256'] for row in state['sourceFiles']}
for row in manifest['files']:
    assert actual[row['file']] == row['baseSha256'], 'Production source has independent changes: ' + row['file']
assert state['containers']['marketingspa-api']['smtpConfigured'], 'Production SMTP missing; need configuration before switching NODE_ENV'
assert state['containers']['marketingspa-api']['redisConfigured'], 'Production Redis missing'
assert state['publicGoogleClientId'], 'Existing public Google client ID missing'
schema_hash = hashlib.sha256((ROOT/'packages/database/prisma/schema.prisma').read_bytes().replace(b'\r\n',b'\n')).hexdigest()
(OUT / 'runtime-schema.prisma').write_text(state.pop('runtimeSchema'),encoding='utf-8')
def schema_tokens(text):
    return [match.group() for match in re.finditer(r'"(?:\\.|[^"\\])*"|//[^\n]*|/\*[\s\S]*?\*/|[^\s]', text) if not match.group().startswith(('//','/*'))]
def schema_structure(text):
    text = re.sub(r'/\*[\s\S]*?\*/', '', text)
    def normalize_row(tokens):
        if not tokens or tokens[0] == '@' or '@' not in tokens:
            return tokens
        first = tokens.index('@')
        chunks, chunk, depth = [], [], 0
        for token in tokens[first:]:
            if token == '@' and depth == 0 and chunk:
                chunks.append(chunk)
                chunk = []
            chunk.append(token)
            if token in ('(', '['): depth += 1
            elif token in (')', ']'): depth -= 1
        if chunk: chunks.append(chunk)
        return tokens[:first] + [token for part in sorted(chunks) for token in part]
    blocks = {}
    for kind, name, body in re.findall(r'(?m)^(model|enum|generator|datasource)\s+(\w+)\s*\{\n([\s\S]*?)^\}', text):
        rows = [normalize_row(schema_tokens(line)) for line in body.splitlines() if line.strip() and not line.strip().startswith('//')]
        rows = [row for row in rows if row]
        blocks[kind+':'+name] = sorted(rows) if kind != 'enum' else rows
    assert blocks, 'No Prisma definitions parsed'
    return blocks
state['schemaStructureMatch'] = schema_structure((ROOT/'packages/database/prisma/schema.prisma').read_text(encoding='utf-8')) == schema_structure((OUT/'runtime-schema.prisma').read_text(encoding='utf-8'))
assert state['schemaStructureMatch'], 'Runtime Prisma schema has structural differences'
(OUT / 'preflight.json').write_text(json.dumps(state, indent=2), encoding='utf-8')
print(json.dumps({'sourceMatchesProduction':True,'files':len(actual),'schemaExactMatch':schema_hash in state['runtimeSchemaHashes'],'schemaCopies':len(state['runtimeSchemaHashes']),'smtpConfigured':True,'redisConfigured':True,'nodeEnv':state['containers']['marketingspa-api']['nodeEnv'],'apiImage':state['containers']['marketingspa-api']['image'],'webImage':state['containers']['marketingspa-web']['image']}))
