const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const root='/app/apps/web/.next',dir='/tmp/autopilot-tab-layout';
const report=JSON.parse(fs.readFileSync(dir+'/source-manifest.json','utf8'));
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const list=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?list(path.join(dir,item.name)):[path.join(dir,item.name)]);
const manifest=JSON.parse(fs.readFileSync(root+'/app-build-manifest.json','utf8'));
const client=path.join(root,manifest.pages['/(app)/marketing-autopilot/page'].find(file=>file.includes('marketing-autopilot/page-')));
const server=root+'/server/app/(app)/marketing-autopilot/page.js';
assert.equal(sha(fs.readFileSync(client)),report.client.beforeHash);assert.equal(sha(fs.readFileSync(server)),report.server.beforeHash);
const afterClient=fs.readFileSync(dir+'/client.js','utf8'),afterServer=fs.readFileSync(dir+'/server.js','utf8');
assert.equal(sha(afterClient),report.client.afterHash);assert.equal(sha(afterServer),report.server.afterHash);
const oldHash=path.basename(client).match(/page-([a-f0-9]+)\.js$/)[1],newHash=sha(afterClient).slice(0,16),next=client.replace(oldHash,newHash);
fs.writeFileSync(next,afterClient);fs.writeFileSync(server,afterServer);
const changes=[];
function rewrite(from,to,excluded=new Set()){
 for(const file of list(root)){if(excluded.has(file)||!/\.(js|json|html|rsc|txt|meta)$/.test(file))continue;const before=fs.readFileSync(file,'utf8');if(!before.includes(from))continue;const after=before.split(from).join(to);if(file.endsWith('.js'))new vm.Script(after);fs.writeFileSync(file,after);changes.push(path.relative(root,file));}
}
const runtimes=new Map(list(root+'/static/chunks').filter(file=>/\/webpack-[^/]+\.js$/.test(file)).map(file=>[file,fs.readFileSync(file,'utf8')]));
rewrite(oldHash,newHash,new Set([client,next]));
for(const [file,before] of runtimes){const now=fs.readFileSync(file,'utf8');if(now===before)continue;const target=file.replace(/webpack-[^.]+\.js$/,'webpack-'+sha(now).slice(0,16)+'.js');fs.writeFileSync(target,now);fs.writeFileSync(file,before);rewrite(path.basename(file),path.basename(target),new Set([file,target,client,next]));}
fs.writeFileSync('/app/autopilot-tabs-release.json',JSON.stringify({...report,client:path.relative(root,next),changes},null,2));
console.log(JSON.stringify({release:report.release,client:path.basename(next),referenceChanges:changes.length}));
