const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{isDeepStrictEqual:eq}=require('node:util');
const B=require('../content-ads-rewrite-repair/baseline.cjs');
const dir=path.join(B.root,'tmp/lp-free-axis-resize-deploy');
const tag='aibeego-web:free-axis-resize-20261231-local',rollbackTag='aibeego-web:before-free-axis-storage-20261231';
const files=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-free-axis-resize/baseline.json'))).files;
const compose=['compose','-p','aibeego','-f','docker-compose.yml','-f','docker-compose.local-db.yml'];
const inspect=n=>JSON.parse(B.docker(['inspect',n]))[0];
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
const save=(f,v)=>{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,f),JSON.stringify(v,null,2));};
const envMap=c=>Object.fromEntries(c.Config.Env.map(s=>{const i=s.indexOf('=');return[s.slice(0,i),s.slice(i+1)];}));
const ownHashes=()=>Object.fromEntries(files.map(f=>[f,B.sha(fs.readFileSync(path.join(B.root,f)))]));
function command(args,label,timeout=120000,log=true){
 const direct=args[0]==='compose'&&process.platform==='win32';
 const bin=direct?'C:/Program Files/Docker/cli-plugins/docker-compose.exe':'docker';
 let r,result;
 if(log){fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,label+'.log'),fd=fs.openSync(file,'w');try{r=spawnSync(bin,direct?args.slice(1):args,{cwd:B.root,windowsHide:true,timeout,stdio:['ignore',fd,fd]});}finally{fs.closeSync(fd);}result=fs.readFileSync(file,'utf8');}
 else{r=spawnSync(bin,direct?args.slice(1):args,{cwd:B.root,windowsHide:true,encoding:'utf8',timeout,maxBuffer:24e6});result=r.stdout||'';}
 assert.equal(r.status,0,label+' failed; inspect its scoped log (no environment values printed)');
 return result.trim();
}
function inventory(root){const out={};function walk(rel){if(!fs.existsSync(path.join(root,rel)))return;for(const f of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){const p=rel+'/'+f.name;if(f.isDirectory())walk(p);else if(f.isFile())out[p]=B.sha(fs.readFileSync(path.join(root,p)));}}for(const p of ['apps/web/src','apps/api/src','packages/shared/src'])walk(p);return out;}
function protect(before){const after=B.runtime();assert.equal(after.length,before.length);for(const old of before){const now=after.find(c=>c.name===old.name);assert(now,'Missing '+old.name);if(old.name==='marketingspa-web')assert.equal(now.envDigest,old.envDigest,'Web environment changed');else assert.deepEqual(now,old,'Protected service changed: '+old.name);}return after;}
async function healthy(){for(let i=0;i<45;i++){try{const status=await Promise.all(['/login','/api/v1/health','/api/v1/ready'].map(p=>fetch('http://127.0.0.1:8080'+p,{signal:AbortSignal.timeout(3000)}).then(r=>r.status)));if(status.every(s=>s===200))return status;}catch{}await new Promise(r=>setTimeout(r,1000));}throw Error('local8080 health failed');}
async function gate(suite){const state=await fetch('http://127.0.0.1:4448/api/state').then(r=>r.json()),r=state.runs.find(r=>r.suite===suite);assert(r&&r.status==='PASS'&&r.cleanup==='PASS','Required gate not PASS: '+suite);return r.id;}
function build(id){
 assert(!fs.existsSync(path.join(dir,'candidate.json')),'Candidate already exists; preserve build history');
 const integrationFile=path.join(dir,'integration.json'),integration=fs.existsSync(integrationFile)?read('integration.json'):null;
 const task=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-free-axis-resize/baseline.json'))),verified=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-free-axis-resize/source-verified.json'))),parent=integration?.header||JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-corner-text-wrap-deploy/candidate.json'))),web=inspect('marketingspa-web'),old={web:parent};assert.equal(web.Image,parent.id,'Running Web changed outside this release');
 const state=JSON.parse(command(['version','--format','json'],'docker-version',120000,false));assert(state.Client,'Docker unavailable');
 for(const f of files){if(!integration)assert.equal(B.sha(fs.readFileSync(path.join(parent.context,f))),task.source[f],'Base source differs '+f);assert.equal(B.sha(fs.readFileSync(path.join(B.root,f))),verified.find(v=>v.path===f)?.after,'Verified source changed '+f);}
 if(fs.existsSync(path.join(dir,'baseline.json')))fs.copyFileSync(path.join(dir,'baseline.json'),path.join(dir,'baseline-before-'+id+'.json'));
 const baseline={runtime:B.runtime(),sourceHashes:ownHashes(),webImage:web.Image,baseContext:old.web.context,webMounts:web.Mounts.map(m=>({type:m.Type,source:m.Source,destination:m.Destination,rw:m.RW})),webPorts:web.HostConfig.PortBindings,webNetworks:Object.keys(web.NetworkSettings.Networks).sort(),version:fs.readFileSync(path.join(B.root,'apps/web/public/landing-page-builder-version.json'),'utf8')};save('baseline.json',baseline);
 const ctx=path.join(dir,'web-ctx-'+id);assert(!fs.existsSync(ctx));fs.cpSync(old.web.context,ctx,{recursive:true});
 const baseInventory=inventory(old.web.context);for(const f of files)fs.copyFileSync(path.join(B.root,f),path.join(ctx,f));
 if(integration){for(const f of integration.restoration){assert.equal(B.sha(fs.readFileSync(f.source)),f.hash,'Accepted restoration artifact changed');fs.copyFileSync(f.source,path.join(ctx,f.path));}for(const [f,hash]of Object.entries(integration.header.sourceHashes))assert.equal(B.sha(fs.readFileSync(path.join(ctx,f))),hash,'Do not overwrite Header Dock source '+f);}
 const candidateInventory=inventory(ctx),changed=[...new Set([...Object.keys(baseInventory),...Object.keys(candidateInventory)])].filter(f=>baseInventory[f]!==candidateInventory[f]);assert.deepEqual(changed.slice().sort(),(integration?.expectedChanges||files).slice().sort(),'Only approved new/prior Builder fixes may differ');
 const config=envMap(web),env={NEXT_TELEMETRY_DISABLED:'1',DOCKER_BUILD:'true',NODE_ENV:'production',LP_RELEASE_BUILD:'1',...Object.fromEntries(['NEXT_PUBLIC_APP_URL','NEXT_PUBLIC_API_URL','NEXT_PUBLIC_WS_URL','NEXT_PUBLIC_GOOGLE_CLIENT_ID','API_INTERNAL_URL'].map(k=>[k,config[k]||'']))};
 for(const v of Object.values(env))assert(!/[\r\n"$\\]/.test(v),'Unsupported public build configuration');
 const original=fs.readFileSync(path.join(ctx,'apps/web/Dockerfile'),'utf8'),runner=original.slice(original.indexOf('FROM node:20-alpine AS runner'));assert(runner.startsWith('FROM'));
 const dockerfile=[`FROM aibeego-content-ads-landing-route-builddeps:20261229 AS builder`,`LABEL aibeego.free-axis.run="${id}"`,'RUN rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/scripts','COPY . .','ENV '+Object.entries(env).map(([k,v])=>`${k}=${JSON.stringify(v)}`).join(' '),"RUN find apps/web/src apps/api/src packages/shared/src scripts -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} + && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/web build",runner,`LABEL aibeego.free-axis.run="${id}"`].join('\n');
 fs.writeFileSync(path.join(ctx,'Repair123.Dockerfile'),dockerfile);
 save('prepared.json',{id,context:ctx,baseImage:web.Image,baseContext:old.web.context,changedProductFiles:changed,sourceHashes:ownHashes()});
 command(['build','--rm','--force-rm','--network=none','-f',path.join(ctx,'Repair123.Dockerfile'),'-t',tag,ctx],'build-web-'+id,1800000);
 const buildId=command(['run','--rm','--network','none','--entrypoint','cat',tag,'/app/apps/web/.next/BUILD_ID'],'build-id-'+id);
 const candidate={tag,id:inspect(tag).Id,buildId,context:ctx,sourceHashes:ownHashes(),baseImage:web.Image,changedProductFiles:changed,buildRun:id};save('candidate.json',candidate);
 assert(eq(baseline.runtime,B.runtime()),'Website runtime changed during build');return candidate;
}
async function rollback(){
 const b=read('baseline.json'),file=path.join(dir,'rollback.yml');assert(fs.existsSync(file),'Missing rollback configuration');
 const current=B.docker(['ps','-aq','--filter','name=^/marketingspa-web$']);if(current){const image=inspect('marketingspa-web').Image;assert(image===b.webImage||image===read('candidate.json').id,'Another Web deployment is running; do not overwrite it during rollback');}
 command([...compose,'-f',file,'up','-d','--no-deps','--no-build','web'],'rollback-web',240000);
 command(['exec','marketingspa-nginx','nginx','-s','reload'],'rollback-nginx');
 fs.writeFileSync(path.join(B.root,'apps/web/public/landing-page-builder-version.json'),b.version);
 await healthy();assert.equal(inspect('marketingspa-web').Image,b.webImage);protect(b.runtime);save('rollback.json',{at:new Date().toISOString(),databaseRestore:false});
}
async function deploy(){
 const buildRun=await gate('lp-axis-build'),candidateRun=await gate('lp-axis-candidate'),c=read('candidate.json'),b=read('baseline.json');assert.equal(buildRun,c.buildRun);assert.equal(inspect(tag).Id,c.id);assert.equal(inspect('marketingspa-web').Image,c.baseImage,'Another deployment changed Web; stop');assert(eq(ownHashes(),c.sourceHashes),'Approved source changed');const expectedRuntime=fs.existsSync(path.join(dir,'redeploy-baseline.json'))?read('redeploy-baseline.json').runtime:b.runtime;assert(eq(B.runtime(),expectedRuntime),'Runtime changed since verified build/rollback');
 const deployFile=path.join(dir,'deploy.yml'),rollbackFile=path.join(dir,'rollback.yml');fs.writeFileSync(deployFile,`services:\n  web:\n    image: ${tag}\n`);fs.writeFileSync(rollbackFile,`services:\n  web:\n    image: ${rollbackTag}\n`);
 command(['tag',b.webImage,rollbackTag],'tag-rollback');
 let planned;try{planned=JSON.parse(command([...compose,'-f',deployFile,'config','--format','json'],'compose-preflight',120000,false));}catch{throw Error('Cannot read compose preflight configuration');}
 const currentEnv=envMap(inspect('marketingspa-web'));
 for(const [key,value]of Object.entries(planned.services.web.environment))assert(String(value??'')===(currentEnv[key]??''),'Compose would change Web environment key '+key);
 let attempted=false;try{attempted=true;command([...compose,'-f',deployFile,'up','-d','--no-deps','--no-build','web'],'deploy-web',240000);command(['exec','marketingspa-nginx','nginx','-s','reload'],'reload-nginx');const health=await healthy(),web=inspect('marketingspa-web');assert.equal(web.Image,c.id);assert.deepEqual(web.Mounts.map(m=>({type:m.Type,source:m.Source,destination:m.Destination,rw:m.RW})).sort((a,b)=>a.destination.localeCompare(b.destination)),b.webMounts.slice().sort((a,b)=>a.destination.localeCompare(b.destination)));assert.deepEqual(web.HostConfig.PortBindings,b.webPorts);assert.deepEqual(Object.keys(web.NetworkSettings.Networks).sort(),b.webNetworks);const after=protect(b.runtime);fs.writeFileSync(path.join(B.root,'apps/web/public/landing-page-builder-version.json'),JSON.stringify({buildId:c.buildId}));const marker=await fetch('http://127.0.0.1:8080/landing-page-builder-version.json').then(r=>r.json());assert.equal(marker.buildId,c.buildId);save('deployed.json',{at:new Date().toISOString(),candidate:c,buildRun,candidateRun,runtime:after,health,marker,databaseRestore:false});return{image:c.id,buildId:c.buildId,health,protectedServices:after.length-1};}catch(e){if(attempted)await rollback();throw e;}
}
module.exports={dir,tag,files,read,save,inspect,command,ownHashes,build,deploy,rollback,protect,healthy};
