const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const dir='/tmp/cas-release',root='/app/dist',manifest=JSON.parse(fs.readFileSync(dir+'/release-manifest.json','utf8')),sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const modulePath=root+'/content-marketing/content-marketing.module.js',before=fs.readFileSync(modulePath,'utf8');assert.equal(sha(before),manifest.apiModuleHash);
const importBoundary='imports: [prisma_module_1.PrismaModule]';assert.equal(before.split(importBoundary).length-1,1);
const after=before.replace(importBoundary,'imports: [prisma_module_1.PrismaModule, require("./content-ads-studio/studio.module").ContentAdsStudioModule]');new vm.Script(after);fs.writeFileSync(modulePath,after);
fs.mkdirSync(root+'/content-marketing/content-ads-studio',{recursive:true});
for(const [file,hash]of Object.entries(manifest.artifacts).filter(([file])=>file.startsWith('api/'))){const data=fs.readFileSync(dir+'/'+file);assert.equal(sha(data),hash);if(file.endsWith('.js'))new vm.Script(data.toString());fs.writeFileSync(root+'/content-marketing/content-ads-studio/'+path.basename(file),data);}
let retained=0;for(const [file,hash]of Object.entries(manifest.apiFiles)){if(file==='content-marketing/content-marketing.module.js')continue;assert.equal(sha(fs.readFileSync(root+'/'+file)),hash,'Retained API artifact '+file);retained++;}
const report={...manifest,apiExistingFilesRetained:retained,apiModuleRegistrationOnly:true};fs.writeFileSync('/app/content-ads-studio-release.json',JSON.stringify(report,null,2));console.log(JSON.stringify({release:manifest.release,retainedApiFiles:retained,registrationOnly:true}));
