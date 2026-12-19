const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const dir='/tmp/publishing-release',m=JSON.parse(fs.readFileSync(dir+'/release-manifest.json')),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),mode=process.argv[2];
const list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?list(path.join(p,d.name)):[path.join(p,d.name)]);
function once(s,from,to){assert.equal(s.split(from).length-1,1);return s.replace(from,()=>to);}
if(mode==='api'){
 const changed=[];for(const [file,hash]of Object.entries(m.artifacts).filter(([f])=>f.startsWith('api/'))){const relative='seo-settings/'+file.slice(4),data=fs.readFileSync(dir+'/'+file);assert.equal(sha(data),hash);assert.equal(sha(fs.readFileSync('/app/dist/'+relative)),m.apiFiles[relative]);new vm.Script(data.toString());fs.writeFileSync('/app/dist/'+relative,data);changed.push(relative);}
 for(const [file,hash]of Object.entries(m.apiFiles))if(!changed.includes(file))assert.equal(sha(fs.readFileSync('/app/dist/'+file)),hash,'Retained '+file);
 console.log(JSON.stringify({changed,retained:Object.keys(m.apiFiles).length-changed.length}));
}else{
 const root='/app/apps/web/.next',file=root+'/'+m.webFile,before=fs.readFileSync(file,'utf8');assert.equal(sha(before),m.webStatic[m.webFile]);
 let code=fs.readFileSync(dir+'/publishing.cjs','utf8');assert.equal(sha(code),m.artifacts['publishing.cjs']);const imports={react:'s(94993)','react/jsx-runtime':'s(76853)','@/lib/content-seo-api':'({api:s(28460).uE})'};
 code=code.replace(/require\("([^\"]+)"\)/g,(_,name)=>{assert.ok(imports[name],name);return imports[name];});assert.ok(!code.includes('require('));
 const after=once(before,m.boundary,'var __PublishingWebsites=(function(){var module={exports:{}},exports=module.exports;'+code+';return module.exports.PublishingSection})();function eb(e){return n.jsx(__PublishingWebsites,e)}');new vm.Script(after);
 const oldHash=path.basename(file).match(/-([a-f0-9]{16})\.js$/)[1],newHash=sha(after).slice(0,16),next=file.replace(oldHash,newHash);fs.writeFileSync(next,after);
 const runtimes=new Map(list(root+'/static/chunks').filter(f=>/\/webpack-[^/]+\.js$/.test(f)).map(f=>[f,fs.readFileSync(f,'utf8')]));
 function rewrite(from,to,skip){for(const f of list(root)){if(skip.has(f)||! /\.(js|json|html|rsc|txt|meta)$/.test(f))continue;const b=fs.readFileSync(f,'utf8');if(!b.includes(from))continue;const a=b.split(from).join(to);if(f.endsWith('.js'))new vm.Script(a);fs.writeFileSync(f,a);}}
 const skip=new Set([file,next]);rewrite(oldHash,newHash,skip);
 for(const [f,b]of runtimes){const a=fs.readFileSync(f,'utf8');if(a===b)continue;const nf=f.replace(/webpack-[^.]+\.js$/,'webpack-'+sha(a).slice(0,16)+'.js');fs.writeFileSync(nf,a);fs.writeFileSync(f,b);rewrite(path.basename(f),path.basename(nf),new Set([...skip,f,nf]));}
 for(const [f,h]of Object.entries(m.webStatic))assert.equal(sha(fs.readFileSync(root+'/'+f)),h,'Retained '+f);
 console.log(JSON.stringify({webEntry:path.relative(root,next),retained:Object.keys(m.webStatic).length}));
}
fs.writeFileSync('/app/publishing-websites-release.json',JSON.stringify(m,null,2));
