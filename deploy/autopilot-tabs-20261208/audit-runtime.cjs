const fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const program=`const fs=require('fs'),path=require('path'),crypto=require('crypto');const root='/app/apps/web/.next/static';const list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(item=>item.isDirectory()?list(path.join(p,item.name)):[path.join(p,item.name)]);const report={};for(const file of list(root)){const name=path.relative(root,file);if(name.includes('/marketing-autopilot/')||/webpack-[^/]+\\.js$/.test(name))continue;report[name]=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}console.log(JSON.stringify(report));`;
const read=container=>JSON.parse(execFileSync('docker',['exec',container,'node','-e',program],{encoding:'utf8',maxBuffer:20*1024*1024}));
const before=read('marketingspa-web'),after=read('aibeego-autopilot-tabs-candidate');
assert.deepEqual(after,before,'Other app assets and global styles remain byte-for-byte unchanged');
const report={unrelatedStaticAssets:Object.keys(before).length,unchanged:true};
fs.writeFileSync('tmp/autopilot-tabs-20261208/runtime-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
