// Publish only the two PersonalOpinionForm AI button text classes over the current local image.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const root='/app/apps/web/.next',hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const changes=[];
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
function patch(s){let count=0;const after=s.replace(/className:"h-7 text-xs",disabled:([^,]{1,120})/g,(match,disabled)=>{if(!/"(?:summary|debateIssue)"/.test(disabled))return match;count++;return match.replace('h-7 text-xs','h-7 text-xs text-white');});assert.equal(count,2,'Exactly two opinion suggestion buttons must change');new vm.Script(after);return after;}
function rewrite(oldValue,newValue,skip=new Set()){
 const updated=[];for(const f of files(root)){if(skip.has(f)||!/\.(js|json|html|rsc|txt|meta)$/.test(f))continue;const before=fs.readFileSync(f,'utf8');if(!before.includes(oldValue))continue;const after=before.split(oldValue).join(newValue);if(f.endsWith('.js'))new vm.Script(after);fs.writeFileSync(f,after);changes.push({file:path.relative(root,f),before:hash(before),after:hash(after),referenceOnly:true});updated.push(f);}return updated;
}
const client=root+'/static/chunks/6269.52063a19423ad22c.js';
const before=fs.readFileSync(client,'utf8');assert.ok(before.includes('opinionDebateIssue'));
const after=patch(before),newHash=hash(after).slice(0,16),newClient=client.replace('52063a19423ad22c',newHash);
fs.writeFileSync(newClient,after);changes.push({file:path.relative(root,newClient),before:hash(before),after:hash(after),buttonClassChanges:2});
for(const f of files(root+'/server')){if(!f.endsWith('.js'))continue;const s=fs.readFileSync(f,'utf8');if(s.includes('opinionDebateIssue')&&s.includes('className:"h-7 text-xs",disabled:')){const updated=patch(s);fs.writeFileSync(f,updated);changes.push({file:path.relative(root,f),before:hash(s),after:hash(updated),buttonClassChanges:2});}}
const runtimeFiles=files(root+'/static/chunks').filter(f=>/\/webpack-[^/]+\.js$/.test(f));
const runtimeBefore=new Map(runtimeFiles.map(f=>[f,fs.readFileSync(f,'utf8')]));
assert.ok(rewrite('52063a19423ad22c',newHash,new Set([client,newClient])).length>0);
for(const [f,s] of runtimeBefore){const updated=fs.readFileSync(f,'utf8');if(updated===s)continue;const next=f.replace(/webpack-[^.]+\.js$/,'webpack-'+hash(updated).slice(0,16)+'.js');fs.writeFileSync(next,updated);fs.writeFileSync(f,s);assert.ok(rewrite(path.basename(f),path.basename(next),new Set([f,next,client])).length>0);}
const result={release:'opinion-ai-color-20261130',baseImage:'aibeego-web:local-my-work-width-links-20261130',newClient:path.basename(newClient),changes};
fs.writeFileSync('/app/opinion-ai-color-release.json',JSON.stringify(result,null,2));console.log(JSON.stringify({release:result.release,newClient:result.newClient,files:changes.length}));
