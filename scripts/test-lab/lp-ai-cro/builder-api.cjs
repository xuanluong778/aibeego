const fs=require('node:fs'),path=require('node:path');
module.exports=(S)=>{
 const original=JSON.parse(fs.readFileSync(path.join(__dirname,'spa-fixture.json')));let saved=structuredClone(original),saves=0;const unexpectedWrites=[],requests=[];
 const brief={brandName:'Sương Spa',productName:'Điêu khắc chân mày 5D',description:'Dịch vụ điêu khắc chân mày tại Sương Spa.',targetCustomer:'Người quan tâm dịch vụ chân mày.',goal:'consult',imageIds:[]};
 const user={id:'cro-builder-user',organizationId:'cro-builder-org',email:'fixture@example.invalid',name:'CRO fixture',role:'SUPER_ADMIN',roleName:'Super Admin',permissions:['*'],uiLocale:'vi',organization:{id:'cro-builder-org',name:'CRO fixture',slug:'cro-fixture'},employee:null};
 const api={original,get saved(){return saved;},get saves(){return saves;},unexpectedWrites,requests,brief};
 api.handle=async(req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname.replace(/^\/api\/v1/,'');requests.push(req.method+' '+p);let raw='';for await(const chunk of req)raw+=chunk;const input=raw?JSON.parse(raw):{};let data;
  if(p.startsWith('/landing-pages/public/template-assets/')){res.setHeader('Content-Type','image/svg+xml');res.end('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="80"><text y="40">Fixture</text></svg>');return;}
  if(p==='/auth/me'||p==='/auth/locale')data=user;
  else if(p==='/landing-pages/cro-isolated-copy')data={id:'cro-isolated-copy',templateId:'cro-fixture-template',name:'Bản sao kiểm thử CRO',slug:'cro-copy',status:'DRAFT',draftSpec:saved,publishedSpec:null,updatedAt:'2026-12-27T00:00:00Z'};
  else if(p.endsWith('/autosave')){saved=input.draftSpec;saves++;data={ok:true,clientRevision:input.clientRevision,requestId:input.requestId,updatedAt:new Date().toISOString()};}
  else if(p.endsWith('/ai-template-content/outline')){const b=S.normalizeTemplateContentBrief(input.brief,true),slots=S.collectTemplateContentSlots(input.snapshot),manifest=S.buildTemplateContentManifest(input.snapshot);data={outline:S.planTemplateContent(slots,b,manifest),manifest,structureFingerprint:manifest.structureFingerprint,boxCount:manifest.primaryBoxCount,source:'fallback'};}
  else if(p.endsWith('/ai-template-content')){const b=S.normalizeTemplateContentBrief(input.brief),snapshot=input.snapshot,slots=S.collectTemplateContentSlots(snapshot),manifest=S.buildTemplateContentManifest(snapshot),outline=S.planTemplateContent(slots,b,manifest),r=S.stabilizeTemplateVisualAndCountdownProposals(snapshot,slots,S.fallbackTemplateContent(slots,b,manifest),b);data={slots,proposals:r.proposals,images:r.extraImages,source:'fallback',outline,structureFingerprint:manifest.structureFingerprint,protectedSlotIds:S.protectedTemplateSlotIds(snapshot,original,true,b),boxCoverage:S.summarizeTemplateBoxCoverage(slots,r.proposals,manifest,outline)};}
  else if(p.endsWith('/validate-images'))data={images:(input.imageIds||[]).map(id=>S.resolveTemplateCatalogImage(id)).filter(Boolean)};
  else if(p.endsWith('/business-profile'))data={...brief,industry:'spa',productService:brief.productName};
  else if(p.endsWith('/template-services')||p.endsWith('/media'))data={items:[]};
  else if(p.endsWith('/versions'))data={versions:[]};
  else if(p.endsWith('/forms'))data=[];
  else {if(!['GET','HEAD'].includes(req.method))unexpectedWrites.push(req.method+' '+p);data={};}
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));
 };
 return api;
};
