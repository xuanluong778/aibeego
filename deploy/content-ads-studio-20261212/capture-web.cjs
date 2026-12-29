const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root='/app/apps/web/.next',sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const list=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?list(path.join(dir,d.name)):[path.join(dir,d.name)]);
const modules={},owners={};
const files=list(root+'/static/chunks').filter(f=>f.endsWith('.js')&&!/webpack-[^/]+\.js$/.test(f));
for(const file of files){const chunks=[];try{vm.runInNewContext(fs.readFileSync(file,'utf8'),{self:{webpackChunk_N_E:chunks}},{timeout:2000});}catch{continue;}for(const chunk of chunks){if(!chunk[1])continue;for(const [id,fn]of Object.entries(chunk[1])){modules[id]=fn.toString();(owners[id]||=[]).push(path.relative(root,file));}}}
const manifest=JSON.parse(fs.readFileSync(root+'/app-build-manifest.json','utf8'));
const data={modules,owners,manifest,static:Object.fromEntries(list(root+'/static').map(f=>[path.relative(root,f),sha(fs.readFileSync(f))]))};
fs.writeFileSync('/tmp/cas-web-baseline.json',JSON.stringify(data));
console.log(JSON.stringify({moduleCount:Object.keys(modules).length,content:manifest.pages['/(app)/content/page'],ads:manifest.pages['/(app)/ads/page'],matches:Object.entries(modules).filter(([id,s])=>s.includes('Check Content Ads')&&s.includes('Sửa lỗi đã chọn')).map(([id,s])=>({id,owners:owners[id],length:s.length,start:s.slice(0,500)}))}));
