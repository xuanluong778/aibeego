const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const dir=process.env.PRICING_RELEASE_DIR||'/tmp/pricing-release',m=JSON.parse(fs.readFileSync(dir+'/release-manifest.json')),root=process.env.PRICING_WEB_ROOT||'/app/apps/web/.next';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),list=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?list(path.join(p,d.name)):[path.join(p,d.name)]);
for(const[f,h]of Object.entries(m.artifacts))assert.equal(sha(fs.readFileSync(dir+'/'+f)),h,'Artifact '+f);
const file=root+'/'+m.webFile,before=fs.readFileSync(file,'utf8');assert.equal(sha(before),m.webStatic[m.webFile]);
const loader='__pricingRuntimeRequire',imports={react:`${loader}(${m.uiModules.react})`,'react/jsx-runtime':`${loader}(${m.uiModules.jsx})`};
const bundled=fs.readFileSync(dir+'/pricing.cjs','utf8').replace(/require\("([^\"]+)"\)/g,(_,name)=>{assert.ok(imports[name],name);return imports[name]});assert.ok(!bundled.includes('require('));
const implementation=`var __ContentSeoPricing=(function(${loader}){var module={exports:{}},exports=module.exports;${bundled};return module.exports.PricingPlanOverview})(${m.loader});function ${m.functionName}(e){return(0,${m.jsx}.jsxs)("div",{"data-content-seo-pricing":"1",children:[(0,${m.jsx}.jsx)("style",{children:${JSON.stringify(fs.readFileSync(dir+'/pricing.css','utf8'))}}),(0,${m.jsx}.jsx)(__ContentSeoPricing,e)]})}`;
assert.equal(before.split(m.before).length,2);const after=before.replace(m.before,()=>implementation);new vm.Script(after);
const oldHash=path.basename(file).match(/-([a-f0-9]{16})\.js$/)[1],newHash=sha(after).slice(0,16),next=file.replace(oldHash,newHash);fs.writeFileSync(next,after);
const runtimes=new Map(list(root+'/static/chunks').filter(f=>/\/webpack-[^/]+\.js$/.test(f)).map(f=>[f,fs.readFileSync(f,'utf8')]));
function rewrite(from,to,skip){for(const f of list(root)){if(skip.has(f)||! /\.(js|json|html|rsc|txt|meta)$/.test(f))continue;const b=fs.readFileSync(f,'utf8');if(!b.includes(from))continue;const a=b.split(from).join(to);if(f.endsWith('.js'))new vm.Script(a);fs.writeFileSync(f,a)}}
const skip=new Set([file,next]);rewrite(oldHash,newHash,skip);
for(const[f,b]of runtimes){const a=fs.readFileSync(f,'utf8');if(a===b)continue;const nf=f.replace(/webpack-[^.]+\.js$/,'webpack-'+sha(a).slice(0,16)+'.js');fs.writeFileSync(nf,a);fs.writeFileSync(f,b);rewrite(path.basename(f),path.basename(nf),new Set([...skip,f,nf]))}
for(const[f,h]of Object.entries(m.webStatic))assert.equal(sha(fs.readFileSync(root+'/'+f)),h,'Retained '+f);
console.log(JSON.stringify({newPricingChunk:path.relative(root,next),retainedStatic:Object.keys(m.webStatic).length}));
