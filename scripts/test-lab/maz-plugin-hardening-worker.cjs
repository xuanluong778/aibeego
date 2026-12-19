require('./studio/load-source.cjs');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {context,emit} = require('./events.cjs');
const id = process.argv[2]; assert.match(id,/^[a-f0-9]{12}$/);
const root = path.resolve(__dirname,'../..'), label = 'aibeego.maz-hardening='+id;
let failed=false;
function cmd(binary,args) {
  const r=spawnSync(binary,args,{cwd:root,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:4*1024*1024});
  if(r.error||r.status!==0) throw Error(r.error?.message||r.stderr||r.stdout); return r.stdout;
}
function php(mode) {
  return JSON.parse(cmd('docker',['run','--network','none','--name',`maz-hardening-${id}-${mode}`,'--label',label,
    '--mount',`type=bind,source=${path.join(root,'packages/wp-plugin')},target=/package,readonly`,
    '--mount',`type=bind,source=${__dirname},target=/qa,readonly`,'--entrypoint','php','php:8.2-cli-alpine',
    '/qa/maz-plugin-artifact-check.php',mode]));
}
async function test(n,title,input,expected,fn) {
  await context.run('MAZ-FIX-'+n,async()=>{
    emit({type:'case-start',id:context.getStore(),title,input,expected,layer:'Source/offline contract; no WP boot, remote probes or website writes'});
    let actual,error; try {actual=await fn();assert.deepEqual(actual,expected);
      emit({type:'assertion',title,input,expected,actual,status:'PASS'});
    } catch(e) {failed=true;error=e;emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});}
    emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.message});
  });
}
(async()=>{
  emit({type:'setup',status:'PASS',input:{source:'current workspace',network:'none'},expected:{websiteWrites:false},actual:{websiteWrites:false}});
  const status=require(path.join(root,'apps/api/src/seo-settings/wp-plugin-status.ts'));
  await test(1,'Nhận diện MAZ từ response đúng contract',
    {ok:true,plugin:'maz-seo',version:'1.5.1',seo_adapter:'rankmath',capabilities:{seo_meta_sync:true}},
    {installed:true,identity:'maz-seo',state:'active',version:'1.5.1'},()=>{
      const p=status.parsePluginIdentity({ok:true,plugin:'maz-seo',version:'1.5.1',seo_adapter:'rankmath',capabilities:{seo_meta_sync:true}},'authenticated_info');
      return {installed:p.pluginInstalled,identity:p.pluginIdentity,state:p.pluginState,version:p.pluginVersion};
    });
  await test(2,'Kết quả có TTL và gắn đúng URL website',
    {site:'https://example.com/blog',ttlMinutes:15,agesMinutes:[0,16]},
    {fresh:true,expired:false,differentSite:false},()=>{
      const p={pluginInstalled:true,pluginIdentity:'maz-seo',pluginState:'active',detectionSource:'hmac_status',checkedAt:new Date().toISOString(),verifiedSiteUrl:'https://example.com/blog'};
      return {fresh:status.publicPluginStatus(p,p.verifiedSiteUrl).pluginInstalled,
        expired:status.publicPluginStatus({...p,checkedAt:new Date(Date.now()-16*60000).toISOString()},p.verifiedSiteUrl).pluginInstalled,
        differentSite:status.publicPluginStatus(p,'https://example.com/shop').pluginInstalled};
    });
  await test(3,'Cache legacy không thành MAZ đang hoạt động',
    {pluginInstalled:true,pluginVersion:'1.4.0',seoAdapter:'rankmath'},
    {installed:false,state:'legacy',emptyIdentity:null},()=>{
      const p=status.publicPluginStatus({pluginInstalled:true,pluginVersion:'1.4.0',seoAdapter:'rankmath'});
      return {installed:p.pluginInstalled,state:p.pluginState,emptyIdentity:status.parsePluginIdentity({},'info')};
    });
  await test(4,'Lint toàn bộ PHP source sau sửa',{runtime:'PHP 8.2',files:96},{phpFiles:96,syntaxErrors:[]},()=>php('lint'));
  await test(5,'Bridge gọi sanitizer có thật',{operation:'offline method inventory'},{missingMethods:[]},()=>php('methods'));
})().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(()=>{
  const errors=[]; let remaining='UNKNOWN';
  try{const ids=cmd('docker',['ps','-aq','--filter','label='+label]).trim().split(/\s+/).filter(Boolean);if(ids.length)cmd('docker',['rm','-f',...ids]);remaining=cmd('docker',['ps','-aq','--filter','label='+label]).trim();}catch(e){errors.push(e.message);}
  const clean=!remaining&&!errors.length;
  emit({type:'cleanup',status:clean?'PASS':'FAILED',expected:{ownedContainers:'',websiteWrites:false},actual:{ownedContainers:remaining,websiteWrites:false,errors}});
  process.exitCode=failed||!clean?1:0;
});
