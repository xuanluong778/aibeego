const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict'),{isDeepStrictEqual:eq}=require('node:util');
const B=require('../spa-review-g0/baseline.cjs');
const dir=path.join(B.root,'tmp/lp-ai-cro-local-20261227'),ctx=path.join(dir,'context');fs.mkdirSync(ctx,{recursive:true});
const accepted=JSON.parse(fs.readFileSync(path.join(B.root,'docs/test case/landing-page-ai-cro-upgrade/CURRENT-RESULTS.json')));
assert(accepted.status==='PASS'&&accepted.acceptedCases===73,'Source acceptance required');
const original=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-ai-cro-implementation-20261227T055413Z/baseline.json'))).source;
const implementation=JSON.parse(fs.readFileSync(path.join(B.root,'docs/reports/landing-page-ai-cro-content-audit/IMPLEMENTATION-VERIFICATION.json')));
const source=B.source(),resume=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-ai-cro-implementation-20261227T055413Z/resume-baseline.json')));
const fixPath=path.join(dir,'build-fix-source.json'),fix=fs.existsSync(fixPath)?JSON.parse(fs.readFileSync(fixPath)):null;
if(fix){assert(eq(fix.before,resume.source),'Build fix must start from accepted source');assert(fix.changed.every(f=>implementation.applicationFiles.some(x=>x.file===f)),'Build fix outside CRO scope');}
assert(eq(source,fix?fix.after:resume.source),'Workspace source changed after acceptance/build fix');
const skipDir=(n,full)=>['node_modules','dist','.git','.turbo','tmp','backups','test-results','playwright-report'].includes(n)||n.startsWith('.next')||(n==='uploads'&&path.relative(B.root,full).replace(/\\/g,'/')==='apps/api/uploads');
function copy(src,dst){const stat=fs.lstatSync(src);if(stat.isSymbolicLink())return;if(stat.isDirectory()){fs.mkdirSync(dst,{recursive:true});for(const e of fs.readdirSync(src))if(!skipDir(e,path.join(src,e)))copy(path.join(src,e),path.join(dst,e));}else if(stat.isFile()&&!path.basename(src).startsWith('.env')&&!/\.tsbuildinfo$/.test(src)){fs.copyFileSync(src,dst);}}
for(const folder of ['apps','packages','scripts','patches'])if(fs.existsSync(path.join(B.root,folder)))copy(path.join(B.root,folder),path.join(ctx,folder));
for(const file of fs.readdirSync(B.root,{withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.name))if(!file.startsWith('.env')&&(/\.(json|js|cjs|mjs|yaml|yml)$/.test(file)||['.dockerignore','.npmrc','.prettierrc','.prettierignore','.eslintignore'].includes(file)))copy(path.join(B.root,file),path.join(ctx,file));
const reconstructed=[];
for(const item of implementation.externalEdits){
 const file=item.file,target=path.join(ctx,file),expected=original[file];
 if(!expected){if(fs.existsSync(target))fs.unlinkSync(target);reconstructed.push({file,method:'absent-in-live-baseline',omitted:true});continue;}
 let candidate,method;
 const accept=(buffer,label)=>{if(!buffer)return false;const s=buffer.toString('utf8');for(const text of [s,s.replace(/\r?\n/g,'\r\n'),s.replace(/\r\n/g,'\n')])if(B.sha(text)===expected){candidate=text;method=label;return true;}return false;};
 if(file.startsWith('apps/api/')){const p=spawnSync('docker',['exec','marketingspa-api','cat','/app/'+file.slice(9)],{windowsHide:true,maxBuffer:15e6});if(p.status===0)accept(p.stdout,'running-api-source');}
 if(!candidate){const p=spawnSync('git',['show','HEAD:'+file],{windowsHide:true,maxBuffer:15e6});if(p.status===0)accept(p.stdout,'git-HEAD-verified-hash');}
 if(!candidate){const commits=spawnSync('git',['log','--all','--format=%H','--',file],{encoding:'utf8',windowsHide:true}).stdout.trim().split(/\s+/);for(const commit of commits){const p=spawnSync('git',['show',commit+':'+file],{windowsHide:true,maxBuffer:15e6});if(p.status===0&&accept(p.stdout,'git-'+commit+'-verified-hash'))break;}}
 assert(candidate,'Cannot reconstruct exact live baseline '+file);fs.writeFileSync(target,candidate);reconstructed.push({file,method,sha256:B.sha(candidate)});
}
const staged={};function walk(rel){for(const e of fs.readdirSync(path.join(ctx,rel),{withFileTypes:true})){const f=rel+'/'+e.name;if(e.isDirectory())walk(f);else if(e.isFile())staged[f]=B.sha(fs.readFileSync(path.join(ctx,f)));}}
for(const rel of ['apps/web/src','apps/api/src','packages/shared/src'])walk(rel);
const changed=Object.keys({...original,...staged}).filter(f=>/^(apps\/(web|api)\/src|packages\/shared\/src)\//.test(f)&&original[f]!==staged[f]).sort();
const own=implementation.applicationFiles.map(f=>f.file).sort();assert(eq(changed,own),'Staged application source must differ only in the10 CRO files');
const manifest={createdAt:new Date().toISOString(),context:path.relative(B.root,ctx).replace(/\\/g,'/'),source,staged,changedFiles:changed,reconstructed,excludedForeignEdits:reconstructed.length,workspaceUntouched:eq(source,B.source())};assert(manifest.workspaceUntouched);
fs.writeFileSync(path.join(dir,'context-manifest.json'),JSON.stringify(manifest,null,2));
const runtime=B.runtime();assert(eq(runtime,resume.runtime),'Runtime changed or a transient test container remains; recapture only after it has finished');fs.writeFileSync(path.join(dir,'baseline.json'),JSON.stringify({source,runtime,createdAt:new Date().toISOString()},null,2));
fs.copyFileSync(path.join(B.root,'apps/web/public/landing-page-builder-version.json'),path.join(dir,'public-version-before.json'));
console.log(JSON.stringify({context:manifest.context,stagedSourceFiles:Object.keys(staged).length,changedFiles:changed.length,excludedForeignEdits:reconstructed.length,workspaceUntouched:true,runtime:runtime.length}));
