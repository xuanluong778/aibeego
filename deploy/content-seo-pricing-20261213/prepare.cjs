const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),{createRequire}=require('module');
const ts=require('/app/node_modules/typescript'),deps=createRequire('/app/packages/database/package.json'),esbuild=createRequire(deps.resolve('tsx'))('esbuild');
const root='/workspace',mode=process.argv[2],out='/release',base=root+'/tmp/content-seo-pricing/'+mode;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const write=(f,s)=>fs.writeFileSync(out+'/'+f,s);
function find(code,test){const sf=ts.createSourceFile('runtime.js',code,99,true,ts.ScriptKind.JS),found=[];function walk(n){if(test(n))found.push(n);ts.forEachChild(n,walk)}walk(sf);assert.equal(found.length,1,'Unique pricing boundary');return found[0].getText(sf)}
(async()=>{
 const web=JSON.parse(fs.readFileSync(base+'/web.json')),active=web.manifest.pages['/(app)/pricing/page'];
 const ids=Object.keys(web.modules).filter(id=>web.modules[id].includes('data-plan-tier')&&web.owners[id].some(f=>active.includes(f)));assert.equal(ids.length,1);
 const id=ids[0],code=web.modules[id],owners=web.owners[id].filter(f=>active.includes(f));assert.equal(owners.length,1);
 const before=find(code,n=>ts.isFunctionDeclaration(n)&&n.getText().includes('data-plan-tier')&&n.getText().includes('pricing-comparison'));
 const loader=code.match(/^\([^,]+,[^,]+,([^\)]+)\)=>/)[1],jsx=code.match(/var (\w+)=[a-z]+\((?:76853|51023)\)/)[1];
 const source='apps/web/src/components/billing/pricing-plan-overview.tsx';
 const shim=out+'/shared.ts';write('shared.ts',`export * from '${root}/packages/shared/src/subscription-catalog';export * from '${root}/packages/shared/src/work-collaboration-policy';`);
 await esbuild.build({absWorkingDir:root,entryPoints:[root+'/'+source],outfile:out+'/pricing.cjs',bundle:true,platform:'browser',format:'cjs',jsx:'automatic',target:'es2020',minify:true,charset:'utf8',alias:{'@':root+'/apps/web/src','@marketingspa/shared':shim},external:['react','react/jsx-runtime']});
 const webDeps=createRequire('/app/apps/web/package.json');
 write('pricing.css',(await webDeps('postcss')([webDeps('tailwindcss')({content:[root+'/'+source,root+'/apps/web/src/components/ui/button.tsx'],important:'[data-content-seo-pricing]',corePlugins:{preflight:false},theme:{extend:{}}})]).process('@tailwind utilities;',{from:undefined})).css);
 const uiModules=mode==='native'?{react:70983,jsx:51023}:{react:94993,jsx:76853};
 for(const v of Object.values(uiModules))assert.ok(code.includes(loader+'('+v+')'));
 const manifest={release:'content-seo-pricing-20261213',mode,sources:{[source]:sha(fs.readFileSync(root+'/'+source))},artifacts:Object.fromEntries(['pricing.cjs','pricing.css'].map(f=>[f,sha(fs.readFileSync(out+'/'+f))])),moduleId:id,webFile:owners[0],before,functionName:/function\s+(\w+)/.exec(before)[1],loader,jsx,uiModules,webStatic:web.static};
 write('release-manifest.json',JSON.stringify(manifest,null,2));console.log(JSON.stringify({mode,module:id,chunk:owners[0],componentBytes:fs.statSync(out+'/pricing.cjs').size}));
})().catch(e=>{console.error(e);process.exitCode=1});
