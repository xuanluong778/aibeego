const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const program = `const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root='/app/apps/web/.next/static';
const files=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(p,e.name)):[path.join(p,e.name)]);
const output={};
for(const file of files(root)){
 const name=path.relative(root,file);
 if(name.includes('/business-goals/')||name.startsWith('css/business-goals-')||/webpack-[^/]+\\.js$/.test(name))continue;
 output[name]=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
console.log(JSON.stringify(output));`;
const before = JSON.parse(execFileSync('docker', ['exec', 'marketingspa-web', 'node', '-e', program], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }));
const after = JSON.parse(execFileSync('docker', ['exec', 'aibeego-goals-readable-candidate', 'node', '-e', program], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }));
assert.deepEqual(after, before, 'Other application static assets must remain byte-for-byte unchanged');
const report = { unrelatedStaticAssetsChecked: Object.keys(before).length, unchanged: true };
fs.mkdirSync('tmp/business-goals-readable-20261208', { recursive: true });
fs.writeFileSync('tmp/business-goals-readable-20261208/static-audit.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
