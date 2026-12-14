// Runs inside the candidate API image with only test scripts mounted read-only.
const Module=require('node:module'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const runtime=Module.createRequire('/app/package.json'),resolve=Module._resolveFilename;
Module._resolveFilename=function(request,parent,...args){
  if(request.includes('apps/api/src/')&&request.endsWith('.ts'))return resolve.call(this,'/app/dist/'+request.split('apps/api/src/')[1].replace(/\.ts$/,'.js'),parent,...args);
  try{return resolve.call(this,request,parent,...args);}catch(e){if(!request.startsWith('.')&&!request.startsWith('/'))return runtime.resolve(request);throw e;}
};
const {context,emit}=require('../events.cjs');
const cases=require('./stage-10.cjs').filter((_,i)=>![1,13,14].includes(i));
cases.unshift({title:'Module production đăng ký đúng, ffmpeg/ffprobe và file legacy giữ nguyên',input:{artifact:'/app/dist',release:'content-ads-studio-20261212'},expected:{registered:true,binaries:true,legacyChanged:[]},run:()=>{
  const m=JSON.parse(fs.readFileSync('/app/content-ads-studio-release.json'));
  const {ContentMarketingModule}=require('/app/dist/content-marketing/content-marketing.module.js');
  const {ContentAdsStudioModule}=require('/app/dist/content-marketing/content-ads-studio/studio.module.js');
  return{registered:Reflect.getMetadata('imports',ContentMarketingModule).includes(ContentAdsStudioModule),binaries:['ffmpeg','ffprobe'].every(bin=>spawnSync(bin,['-version']).status===0),legacyChanged:Object.entries(m.apiFiles).filter(([file,hash])=>file!=='content-marketing/content-marketing.module.js'&&crypto.createHash('sha256').update(fs.readFileSync('/app/dist/'+file)).digest('hex')!==hash).map(([file])=>file)};
}});
let failed=false;
(async()=>{for(const [i,c]of cases.entries())await context.run('CAS-ART-'+String(i+1).padStart(2,'0'),async()=>{
  emit({type:'case-start',id:context.getStore(),title:c.title,input:c.input,expected:c.expected,layer:'Compiled production image + Nest/Redis/BullMQ/ffmpeg; provider fixture'});
  const directory='/qa-storage/'+context.getStore();fs.mkdirSync(directory,{recursive:true});let actual,error;
  try{actual=await c.run({root:'/qa-root',directory},structuredClone(c.input));assert.deepEqual(actual,c.expected);emit({type:'assertion',title:c.title,input:c.input,expected:c.expected,actual,status:'PASS'});}catch(e){failed=true;error=e;emit({type:'assertion',title:c.title,input:c.input,expected:c.expected,actual:actual??e.stack,status:'FAILED'});}
  finally{try{assert.ok(directory.startsWith('/qa-storage/'));fs.rmSync(directory,{recursive:true,force:true});assert.equal(fs.existsSync(directory),false);emit({type:'teardown-case',status:'PASS',expected:{directoryExists:false},actual:{directoryExists:fs.existsSync(directory)}});}catch(e){failed=true;error||=e;emit({type:'teardown-case',status:'FAILED',actual:e.message});}}
  emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.message});
});})().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}).finally(()=>{process.exitCode=failed?1:0;});
