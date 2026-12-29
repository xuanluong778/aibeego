const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{createRequire}=require('node:module');
const deps=createRequire('/app/packages/database/package.json'),esbuild=createRequire(deps.resolve('tsx'))('esbuild'),ts=require('/app/node_modules/typescript');
const root='/workspace',out='/release',base=root+'/tmp/content-ads-studio/deploy-base',sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const json=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const reviewed=json(root+'/tmp/content-ads-studio/build/source-manifest.json');
for(const [file,hash]of Object.entries(reviewed.sourceHashes))assert.equal(sha(fs.readFileSync(root+'/'+file)),hash,'Reviewed source '+file);
const external=['react','react/jsx-runtime','next/navigation','@/lib/api-client','@/lib/format-mutation-error','@/lib/auto-post-ai-marketing-bridge'];
function declaration(source,predicate){const sf=ts.createSourceFile('chunk.js','const __module='+source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),found=[];function walk(n){if(ts.isFunctionDeclaration(n)&&predicate(n.getText(sf)))found.push(n);ts.forEachChild(n,walk);}walk(sf);assert.equal(found.length,1,'One reviewed function');return{name:found[0].name.text,text:found[0].getText(sf)};}
async function main(){
 const web=json(base+'/web.json');const shell=web.modules[65471],ads=web.modules[66323];
 assert.ok(shell.includes('ContentAutoPostShell'));assert.ok(shell.includes('e7=n(28460)'));assert.ok(shell.includes('var tD=n(13466)'));
 const boundary=declaration(shell,text=>text.includes('kh\\xf4ng khẳng định chắc chắn Facebook / Meta sẽ duyệt'));
 assert.equal(boundary.name,'nm');assert.ok(boundary.text.length<1000);
 const buildOptions={absWorkingDir:root,bundle:true,format:'cjs',platform:'browser',jsx:'automatic',target:'es2020',minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:false,charset:'utf8',metafile:true,tsconfigRaw:{},loader:{'.css':'local-css'},nodePaths:['/app/node_modules','/app/apps/web/node_modules'],external,plugins:[{name:'feature-alias',setup(b){b.onResolve({filter:/^@\//},a=>{if(external.includes(a.path))return{path:a.path,external:true};const p=path.join(root,'apps/web/src',a.path.slice(2));const found=['','.tsx','.ts','.js','/index.tsx','/index.ts'].map(s=>p+s).find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());assert.ok(found,'Feature import '+a.path);return{path:found};});}}]};
 const sources={...reviewed.sourceHashes};
 for(const [entry,source]of [['studio','content-ads-studio.tsx'],['inbox','studio-draft-inbox.tsx']]){
  const built=await esbuild.build({...buildOptions,entryPoints:[root+'/apps/web/src/components/content-marketing/content-ads-studio/'+source],outfile:out+'/web-'+entry+'.cjs'});
  for(const file of Object.keys(built.metafile.inputs).filter(f=>f.startsWith('apps/web/src/')))sources[file]=sha(fs.readFileSync(root+'/'+file));
  const css=fs.readFileSync(out+'/web-'+entry+'.css','utf8');assert.ok(css.includes('content_ads_studio_'),'CSS names retain a unique feature prefix');
 }
 const apiDir=out+'/api';fs.mkdirSync(apiDir,{recursive:true});
 const compiled=root+'/tmp/content-ads-studio/build/api/content-marketing/content-ads-studio';
 for(const file of fs.readdirSync(compiled).filter(f=>/\.js(?:\.map)?$/.test(f)))fs.copyFileSync(compiled+'/'+file,apiDir+'/'+file);
 const manifest={release:'content-ads-studio-20261212',webBase:fs.readFileSync(base+'/web-image-id.txt','utf8').trim(),apiBase:fs.readFileSync(base+'/api-image-id.txt','utf8').trim(),sources,webStatic:web.static,apiFiles:json(base+'/api-inventory.json'),shell:{id:65471,file:web.owners[65471][0],hash:sha(shell),boundary},ads:{id:66323,file:web.owners[66323][0],hash:sha(ads),boundary:declaration(ads,t=>t.startsWith('function i()'))},apiModuleHash:sha(fs.readFileSync(base+'/content-marketing.module.js')),artifacts:Object.fromEntries(['web-studio.cjs','web-studio.css','web-inbox.cjs','web-inbox.css',...fs.readdirSync(apiDir).map(f=>'api/'+f)].map(f=>[f,sha(fs.readFileSync(out+'/'+f))]))};
 fs.writeFileSync(out+'/release-manifest.json',JSON.stringify(manifest,null,2));
 console.log(JSON.stringify({release:manifest.release,sources:Object.keys(sources).length,apiFiles:fs.readdirSync(apiDir).length,studioBytes:fs.statSync(out+'/web-studio.cjs').size,cssBytes:fs.statSync(out+'/web-studio.css').size,boundary:boundary.name}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
