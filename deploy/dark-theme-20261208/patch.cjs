const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const root='/app/apps/web/.next',dir='/tmp/unified-dark-release';
const source=JSON.parse(fs.readFileSync(dir+'/source-manifest.json','utf8'));
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const list=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?list(path.join(dir,item.name)):[path.join(dir,item.name)]);
const manifest=JSON.parse(fs.readFileSync(root+'/app-build-manifest.json','utf8'));
const original=manifest.pages['/layout'].filter(file=>file.endsWith('.css')).map(file=>path.join(root,file)).find(file=>sha(fs.readFileSync(file))===source.baseCssHash);
assert.ok(original,'Expected current global stylesheet');
const css=fs.readFileSync(dir+'/unified-dark.css','utf8'),cssName=sha(css).slice(0,16)+'.css';
fs.writeFileSync(root+'/static/css/'+cssName,css);
const changes=[];
function rewrite(from,to,excluded=new Set()){
 for(const file of list(root)){
  if(excluded.has(file)||!/\.(js|json|html|rsc|txt|meta)$/.test(file))continue;
  const before=fs.readFileSync(file,'utf8');if(!before.includes(from))continue;
  const after=before.split(from).join(to);if(file.endsWith('.js'))new vm.Script(after,{filename:file});
  fs.writeFileSync(file,after);changes.push({file:path.relative(root,file),before:sha(before),after:sha(after)});
 }
}
const runtimes=new Map(list(root+'/static/chunks').filter(file=>/\/webpack-[^/]+\.js$/.test(file)).map(file=>[file,fs.readFileSync(file,'utf8')]));
rewrite(path.basename(original),cssName);
// Async CSS maps contain only the hash, rather than a complete filename.
rewrite(path.basename(original,'.css'),cssName.slice(0,-4));
let googleButton=null;
for(const file of list(root+'/static/chunks').filter(file=>file.endsWith('.js'))){
 const before=fs.readFileSync(file,'utf8');
 const pattern=/(\.renderButton\([^;]{0,150}?theme:)"outline"/g;
 if(!pattern.test(before))continue;
 assert.equal(googleButton,null,'Exactly one shared Google button module');
 pattern.lastIndex=0;const after=before.replace(pattern,'$1"filled_black"');new vm.Script(after);
 const oldHash=path.basename(file).match(/-([a-f0-9]+)\.js$/)[1],newHash=sha(after).slice(0,16),next=file.replace(oldHash,newHash);
 fs.writeFileSync(next,after);rewrite(oldHash,newHash,new Set([file,next]));
 googleButton={before:path.relative(root+'/static',file),after:path.relative(root+'/static',next),change:'Google renderButton theme only: outline -> filled_black'};
}
assert.ok(googleButton,'Shared Google button theme updated');
for(const [file,before] of runtimes){const after=fs.readFileSync(file,'utf8');if(after===before)continue;const next=file.replace(/webpack-[^.]+\.js$/,'webpack-'+sha(after).slice(0,16)+'.js');fs.writeFileSync(next,after);fs.writeFileSync(file,before);rewrite(path.basename(file),path.basename(next),new Set([file,next]));}
assert.ok(changes.length,'Stylesheet references updated');
fs.writeFileSync('/app/unified-dark-release.json',JSON.stringify({...source,css:cssName,googleButton,changes},null,2));
console.log(JSON.stringify({release:source.release,css:cssName,referenceChanges:changes.length}));
