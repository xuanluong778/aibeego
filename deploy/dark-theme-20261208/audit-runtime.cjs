const fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const program=`const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root='/app/apps/web/.next';const list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(path.join(p,e.name)):[path.join(p,e.name)]);
const manifest=JSON.parse(fs.readFileSync(root+'/app-build-manifest.json'));
const css=manifest.pages['/layout'].find(p=>p.endsWith('.css')&&fs.readFileSync(root+'/'+p,'utf8').includes('content-create-tab'));
const hash=path.basename(css,'.css');const result={};const release=fs.existsSync('/app/unified-dark-release.json')?JSON.parse(fs.readFileSync('/app/unified-dark-release.json')):null;
for(const file of list(root+'/static')){const name=path.relative(root+'/static',file);if(!file.endsWith('.js')||/webpack-[^/]+\\.js$/.test(name))continue;
if(name===release?.googleButton?.before)continue;
let content=fs.readFileSync(file,'utf8').split(hash).join('__GLOBAL_CSS__');let key=name;
if(content.includes('.renderButton(')){key='chunks/google-sign-in-button.js';content=content.replace(/(\\.renderButton\\([^;]{0,150}?theme:)"(?:outline|filled_black)"/g,'$1"__GOOGLE_THEME__"');}
result[key]=crypto.createHash('sha256').update(content).digest('hex');}
console.log(JSON.stringify(result));`;
const get=container=>JSON.parse(execFileSync('docker',['exec',container,'node','-e',program],{encoding:'utf8',maxBuffer:20*1024*1024}));
const before=get('marketingspa-web'),after=get('aibeego-unified-dark-candidate');
assert.deepEqual(after,before,'All application JavaScript must remain unchanged apart from the global stylesheet URL');
const report={applicationJavaScriptFiles:Object.keys(before).length,applicationLogicUnchanged:true,allowedPresentationChanges:['Global stylesheet URL','Google button theme: filled_black']};
fs.writeFileSync('tmp/dark-theme-20261208/runtime-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
