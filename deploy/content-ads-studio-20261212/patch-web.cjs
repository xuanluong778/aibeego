const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const root='/app/apps/web/.next',dir='/tmp/cas-release',m=JSON.parse(fs.readFileSync(dir+'/release-manifest.json','utf8')),sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?list(path.join(p,d.name)):[path.join(p,d.name)]);
function once(s,from,to){assert.equal(s.split(from).length-1,1,'Unique boundary '+from.slice(0,60));return s.replace(from,()=>to);}
function component(entry,requireName,isAds){
 const file='web-'+entry+'.cjs',cssFile='web-'+entry+'.css';let code=fs.readFileSync(dir+'/'+file,'utf8'),css=fs.readFileSync(dir+'/'+cssFile,'utf8');assert.equal(sha(code),m.artifacts[file]);assert.equal(sha(css),m.artifacts[cssFile]);
 const cssName='content-ads-'+entry+'-'+sha(css).slice(0,16)+'.css';fs.writeFileSync(root+'/static/css/'+cssName,css);
 const req=id=>requireName+'('+id+')';
 const imports={react:req(94993),'react/jsx-runtime':req(76853),'next/navigation':req(15046),'@/lib/api-client':isAds?'({apiClient:(...args)=>'+requireName+'.e(8460).then(()=>'+req(28460)+'.uE(...args)),apiUpload:(...args)=>'+requireName+'.e(8460).then(()=>'+req(28460)+'.yX(...args))})':'({apiClient:'+req(28460)+'.uE,apiUpload:'+req(28460)+'.yX})','@/lib/format-mutation-error':'({formatMutationError:'+req(13466)+'.n})','@/lib/auto-post-ai-marketing-bridge':'({buildLiveAiPayload:eX,sendToAutoPost:eQ})'};
 code=code.replace(/require\("([^\"]+)"\)/g,(_,name)=>{assert.ok(imports[name],'Mapped retained dependency '+name);return imports[name];});assert.ok(!code.includes('require('));
 return{code,cssName,exportName:entry==='studio'?'ContentAdsStudio':'StudioDraftInbox'};
}
const studio=component('studio','n',false),inbox=component('inbox','r',true),replacements=[];
for(const [descriptor,built]of [[m.shell,studio],[m.ads,inbox]]){
 const file=root+'/'+descriptor.file,before=fs.readFileSync(file,'utf8');assert.equal(sha(before),m.webStatic[descriptor.file]);
 const bound=descriptor.boundary.text,jsx=descriptor===m.shell?'i':'n';
 let replacement;
 if(descriptor===m.shell)replacement='var __CASStudio=(function(){var module={exports:{}},exports=module.exports;'+built.code+';return module.exports.'+built.exportName+'})();function '+descriptor.boundary.name+'(){return '+jsx+'.jsxs(a.Fragment,{children:['+jsx+'.jsx("link",{rel:"stylesheet",href:"/_next/static/css/'+built.cssName+'",precedence:"content-ads-studio"}),'+jsx+'.jsx(__CASStudio,{})]})}';
 else replacement='var __CASInbox=(function(){var module={exports:{}},exports=module.exports;'+built.code+';return module.exports.'+built.exportName+'})(),__CASReact=r(94993);function '+descriptor.boundary.name+'(){var state=__CASReact.useState(false);__CASReact.useEffect(function(){state[1](true)},[]);return state[0]?n.jsxs(__CASReact.Fragment,{children:[n.jsx("link",{rel:"stylesheet",href:"/_next/static/css/'+built.cssName+'",precedence:"content-ads-inbox"}),n.jsx(__CASReact.Suspense,{fallback:null,children:n.jsx(__CASInbox,{})}),n.jsx(d,{})]}):n.jsx(d,{})}';
 const after=once(before,bound,replacement);new vm.Script(after);
 const oldHash=path.basename(file).match(/[.-]([a-f0-9]{16})\.js$/)?.[1];assert.ok(oldHash,'Hashed file');const newHash=sha(after).slice(0,16),nextFile=file.replace(oldHash,newHash);fs.writeFileSync(nextFile,after);replacements.push({oldHash,newHash,old:file,next:nextFile});
}
const runtimes=new Map(list(root+'/static/chunks').filter(f=>/\/webpack-[^/]+\.js$/.test(f)).map(f=>[f,fs.readFileSync(f,'utf8')]));
const skip=new Set(replacements.flatMap(r=>[r.old,r.next]));
function rewrite(from,to,excluded=skip){for(const file of list(root)){if(excluded.has(file)||! /\.(js|json|html|rsc|txt|meta)$/.test(file))continue;const before=fs.readFileSync(file,'utf8');if(!before.includes(from))continue;const after=before.split(from).join(to);if(file.endsWith('.js'))new vm.Script(after);fs.writeFileSync(file,after);}}
for(const r of replacements)rewrite(r.oldHash,r.newHash);
for(const [file,before]of runtimes){const after=fs.readFileSync(file,'utf8');if(after===before)continue;const next=file.replace(/webpack-[^.]+\.js$/,'webpack-'+sha(after).slice(0,16)+'.js');fs.writeFileSync(next,after);fs.writeFileSync(file,before);rewrite(path.basename(file),path.basename(next),new Set([...skip,file,next]));}
for(const [file,hash]of Object.entries(m.webStatic))assert.equal(sha(fs.readFileSync(root+'/'+file)),hash,'Existing static unchanged '+file);
const report={...m,webExistingStaticRetained:Object.keys(m.webStatic).length,webFeatureEntries:replacements.map(r=>path.relative(root,r.next)),css:['static/css/'+studio.cssName,'static/css/'+inbox.cssName]};fs.writeFileSync('/app/content-ads-studio-release.json',JSON.stringify(report,null,2));console.log(JSON.stringify({release:m.release,entries:report.webFeatureEntries,retainedStatic:report.webExistingStaticRetained}));
