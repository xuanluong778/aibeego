const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),{createRequire}=require('module');
const deps=createRequire('/app/packages/database/package.json'),esbuild=createRequire(deps.resolve('tsx'))('esbuild'),ts=require('/app/node_modules/typescript');
const root='/workspace',out='/release',base=root+'/tmp/publishing-websites-20261212',sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function nodes(text,predicate){const sf=ts.createSourceFile('file.js',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),found=[];function walk(n){if(predicate(n,sf))found.push({text:n.getText(sf),start:n.getStart(sf),end:n.end});ts.forEachChild(n,walk);}walk(sf);return found;}
function one(text,predicate){const found=nodes(text,predicate);assert.equal(found.length,1);return found[0];}
const apiFiles=['seo-settings.service','seo-settings.constants','dto/seo-settings.dto'];
async function main(){
 fs.mkdirSync(out+'/api',{recursive:true});const sources={};
 for(const file of apiFiles){const source='apps/api/src/seo-settings/'+file+'.ts',original=fs.readFileSync(base+'/api-baseline/'+file+'.js','utf8'),input=fs.readFileSync(root+'/'+source,'utf8');sources[source]=sha(input);
  const compiled=ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,experimentalDecorators:true,emitDecoratorMetadata:true}}).outputText;
  let result=original;
  if(file==='seo-settings.service')for(const name of ['testPublishingConnection','createPublishingSite','updatePublishingSite','verifySavedPublishingSite']){
   const pred=(n,sf)=>ts.isMethodDeclaration(n)&&n.name.getText(sf)===name;
   const from=one(result,pred),to=one(compiled,pred);result=result.slice(0,from.start)+to.text+result.slice(from.end);
  }
  else if(file==='seo-settings.constants'){
   const pred=(n,sf)=>ts.isBinaryExpression(n)&&n.left.getText(sf)==='exports.PUBLISHING_PLATFORM_IDS'&&ts.isArrayLiteralExpression(n.right);
   const from=one(result,pred),to=one(compiled,pred);result=result.slice(0,from.start)+to.text+result.slice(from.end);
  } else {
   const pred=(n,sf)=>ts.isCallExpression(n)&&n.expression.getText(sf)==='__decorate'&&n.arguments[1]?.getText(sf)==='CreatePublishingSiteDto.prototype'&&n.arguments[2]?.text==='credential';
   const from=one(result,pred),to=one(compiled,pred);result=result.slice(0,from.start)+to.text+result.slice(from.end);
  }
  fs.mkdirSync(path.dirname(out+'/api/'+file+'.js'),{recursive:true});fs.writeFileSync(out+'/api/'+file+'.js',result);
 }
 const source='apps/web/src/components/seo-settings/publishing-section.tsx';sources[source]=sha(fs.readFileSync(root+'/'+source));
 await esbuild.build({absWorkingDir:root,entryPoints:[root+'/'+source],outfile:out+'/publishing.cjs',bundle:true,platform:'browser',format:'cjs',jsx:'automatic',target:'es2020',minify:true,charset:'utf8',external:['react','react/jsx-runtime','@/lib/content-seo-api']});
 const web=JSON.parse(fs.readFileSync(base+'/web.json')),module=web.modules[65258];
 const boundary=one(module,(n,sf)=>ts.isFunctionDeclaration(n)&&n.name.text==='eb'&&n.getText(sf).includes('Publishing platforms'));
 const files=Object.fromEntries(['publishing.cjs',...apiFiles.map(f=>'api/'+f+'.js')].map(f=>[f,sha(fs.readFileSync(out+'/'+f))]));
 const manifest={release:'publishing-websites-20261212',sources,artifacts:files,webFile:web.owners[65258][0],boundary:boundary.text,webStatic:web.static,apiFiles:JSON.parse(fs.readFileSync(base+'/api-inventory.json')),baseImages:Object.fromEntries(['api','web'].map(s=>[s,fs.readFileSync(base+'/'+s+'-image-id.txt','utf8').trim()]))};
 fs.writeFileSync(out+'/release-manifest.json',JSON.stringify(manifest,null,2));console.log(JSON.stringify({release:manifest.release,apiChanges:apiFiles,webBoundary:'PublishingSection only',webBytes:fs.statSync(out+'/publishing.cjs').size}));
}main().catch(e=>{console.error(e);process.exitCode=1;});
