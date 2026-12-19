const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),{spawnSync}=require('child_process'),{context,emit}=require('./events.cjs');
const root=path.resolve(__dirname,'../..'),id=process.argv[2];assert.match(id,/^[a-f0-9]{12}$/);let failed=false;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function test(n,title,input,expected,fn){await context.run('MAZ-RELEASE-'+n,async()=>{emit({type:'case-start',id:context.getStore(),title,input,expected,layer:'Release artifact; no application or website writes'});let actual,error;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'});}catch(e){failed=true;error=e;emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});}emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.message});});}
(async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'tmp/maz-seo-release/1.5.1/manifest.json')));
 emit({type:'setup',status:'PASS',input:{manifest:'1.5.1',sha256:manifest.sha256},expected:{websiteWrites:false},actual:{websiteWrites:false}});
 await test(1,'Hai ZIP download khớp artifact đã đóng gói',{copies:['maz-seo.zip','apps/api/assets/maz-seo.zip']},{same:true,manifestMatches:true},()=>{
  const a=fs.readFileSync(path.join(root,'maz-seo.zip')),b=fs.readFileSync(path.join(root,'apps/api/assets/maz-seo.zip'));
  return {same:a.equals(b),manifestMatches:sha(a)===manifest.sha256&&a.length===manifest.bytes};});
 await test(2,'ZIP đủ 102 file và khớp source cuối',{version:'1.5.1',root:'maz-seo/'},{files:102,phpFiles:96,unsafePaths:[],sourceMismatches:[]},()=>{
  const python="import zipfile,hashlib,json;from pathlib import Path;z=zipfile.ZipFile('maz-seo.zip');n=[i for i in z.namelist() if not i.endswith('/')];bad=[i for i in n if not i.startswith('maz-seo/') or '..' in Path(i).parts or ':' in i or '\\\\' in i];m=[i for i in n if not (Path('packages/wp-plugin')/i).is_file() or z.read(i)!=(Path('packages/wp-plugin')/i).read_bytes()];print(json.dumps({'files':len(n),'phpFiles':sum(i.endswith('.php') for i in n),'unsafePaths':bad,'sourceMismatches':m}))";
  const r=spawnSync('python',['-c',python],{cwd:root,encoding:'utf8',windowsHide:true});if(r.status)throw Error(r.stderr);return JSON.parse(r.stdout);});
 await test(3,'Version main/readme/backend đồng nhất',{required:'1.5.1'},{main:true,readme:true,backend:true},()=>({
  main:/Version:\s+1\.5\.1/.test(fs.readFileSync(path.join(root,'packages/wp-plugin/maz-seo/maz-seo.php'),'utf8')),
  readme:fs.readFileSync(path.join(root,'packages/wp-plugin/maz-seo/readme.txt'),'utf8').includes('Stable tag: 1.5.1'),
  backend:fs.readFileSync(path.join(root,'apps/api/src/seo-settings/seo-settings.constants.ts'),'utf8').includes("WP_PLUGIN_VERSION = '1.5.1'")}));
 await test(4,'Đủ API pair/entitlement/update/intent/AI/disconnect',{inventory:'WordpressPluginController'},{missingOperations:[]},()=>{
  const code=fs.readFileSync(path.join(root,'apps/api/src/seo-settings/wordpress-plugin.controller.ts'),'utf8');
  const found=[...code.matchAll(/@(Get|Post)\('([^']+)'\)/g)].map(m=>m[1].toUpperCase()+' '+m[2].replace(/:[A-Za-z]+/g,':id'));
  const required=['POST pair','POST pairing-code','GET entitlement','POST updates/check','POST publish-guard/intent-checks','GET publish-guard/intent-checks/:id','POST ai-seo/suggestions','GET ai-seo/suggestions/:id','POST disconnect','POST connections/:id/revoke'];
  return {missingOperations:required.filter(p=>!found.includes(p))};});
})().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(()=>{emit({type:'cleanup',status:'PASS',expected:{resourcesCreated:0,websiteWrites:false},actual:{resourcesCreated:0,websiteWrites:false}});process.exitCode=failed?1:0;});
