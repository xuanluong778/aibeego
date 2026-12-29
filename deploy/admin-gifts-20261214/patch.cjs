const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),vm=require('vm');
const dir='/tmp/admin-gifts-release',m=JSON.parse(fs.readFileSync(dir+'/release-manifest.json')),mode=process.argv[2];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?list(path.join(p,d.name)):[path.join(p,d.name)]);
for(const[f,h]of Object.entries(m.artifacts))assert.equal(sha(fs.readFileSync(dir+'/'+f)),h,'Release artifact '+f);
if(mode==='api'||mode==='worker'){
 const inv=m[mode+'Inventory'],changes=[];
 for(const[kind,hashes]of Object.entries(inv.hashes))for(const[f,h]of Object.entries(hashes))assert.equal(sha(fs.readFileSync(path.join(inv.paths[kind],f))),h,'Baseline '+kind+'/'+f);
 for(const kind of ['api','database','shared']){
  const folder=dir+'/'+mode+'/'+kind;if(!fs.existsSync(folder))continue;
  for(const file of list(folder)){const rel=path.relative(folder,file),dest=path.join(inv.paths[kind],rel),content=fs.readFileSync(file);new vm.Script(content.toString());fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content);changes.push(kind+'/'+rel)}
 }
 for(const[kind,hashes]of Object.entries(inv.hashes))for(const[f,h]of Object.entries(hashes))if(!changes.includes(kind+'/'+f))assert.equal(sha(fs.readFileSync(path.join(inv.paths[kind],f))),h,'Preserved '+kind+'/'+f);
 fs.writeFileSync('/app/admin-gifts-release.json',JSON.stringify({release:m.release,changes,sources:m.sources}));console.log(JSON.stringify({runtime:mode,changes,preserved:true}));
}else if(mode==='web'){
 const root='/app/apps/web/.next',file=root+'/'+m.webFile,before=fs.readFileSync(file,'utf8');assert.equal(sha(before),m.webStatic[m.webFile]);
 const load='__giftRequire',imports=Object.fromEntries(Object.entries(m.imports).map(([key,value])=>[key,value.id?`${load}(${value.id})`:'{'+Object.entries(value).map(([name,v])=>JSON.stringify(name)+':'+load+'('+v.id+').'+v.key).join(',')+'}']));
 const bundle=fs.readFileSync(dir+'/dialog.cjs','utf8').replace(/require\("([^\"]+)"\)/g,(_,name)=>{assert.ok(imports[name],'External '+name);return imports[name]});assert.ok(!bundle.includes('require('));
 const impl=`var __AdminGiftRuntime=(function(${load}){var module={exports:{}},exports=module.exports;${bundle};return module.exports.RuntimeGiftDialog})(${m.loader});function ${m.functionName}(e){return(0,${m.jsx}.jsxs)("div",{children:[(0,${m.jsx}.jsx)("style",{children:${JSON.stringify(fs.readFileSync(dir+'/dialog.css','utf8'))}}),(0,${m.jsx}.jsx)(__AdminGiftRuntime,e)]})}`;
 assert.equal(before.split(m.before).length,2);const after=before.replace(m.before,()=>impl);new vm.Script(after);
 const oldHash=path.basename(file).match(/-([a-f0-9]{16})\.js$/)[1],newHash=sha(after).slice(0,16),next=file.replace(oldHash,newHash);fs.writeFileSync(next,after);
 const runtimes=new Map(list(root+'/static/chunks').filter(f=>/\/webpack-[^/]+\.js$/.test(f)).map(f=>[f,fs.readFileSync(f,'utf8')]));
 function rewrite(from,to,skip){for(const f of list(root)){if(skip.has(f)||!/\.(js|json|html|rsc|txt|meta)$/.test(f))continue;const b=fs.readFileSync(f,'utf8');if(!b.includes(from))continue;const a=b.split(from).join(to);if(f.endsWith('.js'))new vm.Script(a);fs.writeFileSync(f,a)}}
 const skip=new Set([file,next]);rewrite(oldHash,newHash,skip);
 for(const[f,b]of runtimes){const a=fs.readFileSync(f,'utf8');if(a===b)continue;const nf=f.replace(/webpack-[^.]+\.js$/,'webpack-'+sha(a).slice(0,16)+'.js');fs.writeFileSync(nf,a);fs.writeFileSync(f,b);rewrite(path.basename(f),path.basename(nf),new Set([...skip,f,nf]))}
 for(const[f,h]of Object.entries(m.webStatic))assert.equal(sha(fs.readFileSync(root+'/'+f)),h,'Preserved static '+f);
 fs.writeFileSync('/app/admin-gifts-release.json',JSON.stringify({release:m.release,newChunk:path.relative(root,next),preservedStatic:Object.keys(m.webStatic).length,sources:m.sources}));console.log(JSON.stringify({runtime:mode,newChunk:path.relative(root,next),preservedStatic:Object.keys(m.webStatic).length}));
}else throw Error('Unsupported runtime');
