const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{isDeepStrictEqual:eq}=require('node:util');
module.exports=async h=>{
 h.layer='Actual LandingPagesController/Service/TemplatePackService/Guards + PG16 tmpfs + Redis7; G3 SP1-TPL01-API, SP1-TPL03, SP1-TPL06.';
 const {step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);
 const deps=Module.createRequire('/app/apps/api/package.json'),db=Module.createRequire('/app/packages/database/package.json');
 const esbuild=Module.createRequire(db.resolve('tsx'))('esbuild');
 const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

 await esbuild.build({
  stdin:{contents:"export {LandingPageTemplatePackService} from '/workspace/apps/api/src/landing-pages/landing-page-template-pack.service';",resolveDir:'/workspace'},
  outfile:'/tmp/g3-tpl-pack-bundle.cjs',
  bundle:true,platform:'node',format:'cjs',target:'node22',packages:'external',
  tsconfigRaw:{compilerOptions:{experimentalDecorators:true}},
  plugins:[{name:'pack-prisma-stub',setup(b){b.onResolve({filter:/prisma\.service$/},a=>({path:a.path,namespace:'pack-prisma-stub'}));b.onLoad({filter:/.*/,namespace:'pack-prisma-stub'},()=>({contents:'export class PrismaService {}',loader:'ts'}));}}],
  logLevel:'silent'
 });
 const packMod=require('/tmp/g3-tpl-pack-bundle.cjs');
 const packService=new packMod.LandingPageTemplatePackService(h.prisma);
 const adminActor={id:h.USER_A,organizationId:h.ORG_A,role:'SUPER_ADMIN',permissions:['lead.read','lead.write','settings.manage']};

 const FLAGSHIPS=['spa-wellness-booking-first','spa-wellness-offer-conversion','spa-wellness-local-business'];
 const T_OTHER='course-online';

 await run('SP1-TPL01-API','Hai entry & catalog Spa V1 khớp manifest 3 mẫu ưu tiên và ẩn bản nháp template',{orgA:h.ORG_A,flagships:FLAGSHIPS},async()=>{
  await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
  const exp=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_A_OWNER'});
  const list=await h.httpReq('GET','/landing-pages/templates?category=spa',{actor:'ORG_A_OWNER'});
  assert.equal(list.status,200);
  const items=list.body.items||[];
  const top3Slugs=items.slice(0,3).map(t=>t.slug);
  const top3Versions=items.slice(0,3).map(t=>t.version);

  const tplExports={spa:[],other:null};
  for(const s of FLAGSHIPS){
   const g=await h.httpReq('GET',`/landing-pages/templates/${encodeURIComponent(s)}`,{actor:'ORG_A_OWNER'});
   assert.equal(g.status,200);
   tplExports.spa.push({...(items.find(i=>i.slug===s)),version:g.body.version,definition:g.body.definition});
  }
  const allList=await h.httpReq('GET','/landing-pages/templates',{actor:'ORG_A_OWNER'});
  const otherMeta=(allList.body.items||[]).find(t=>t.category==='course')||(allList.body.items||[]).find(t=>t.category!=='spa');
  assert(otherMeta,'Expected non-spa template T-OTHER');
  const otherGet=await h.httpReq('GET',`/landing-pages/templates/${encodeURIComponent(otherMeta.slug)}`,{actor:'ORG_A_OWNER'});
  tplExports.other={...otherMeta,version:otherGet.body.version,definition:otherGet.body.definition};
  fs.writeFileSync('/tmp/g3-tpl-definitions.json',JSON.stringify(tplExports,null,2));

  await step('Catalog Spa đưa 3 mẫu ưu tiên lên đầu với version=1, chỉ mẫu published',{top3Slugs,top3Versions},{optInSpa:true,defaultMode:'template',defaultCategory:'spa',top3Exact:FLAGSHIPS,top3Versions:[1,1,1],noDraftLeaked:true,pagesZeroBeforeConfirm:0},async()=>({
   optInSpa:exp.body.spaExperienceEnabled===true,
   defaultMode:exp.body.defaultCreateMode,
   defaultCategory:exp.body.defaultTemplateCategory,
   top3Exact:top3Slugs,
   top3Versions,
   noDraftLeaked:items.every(t=>!t.publishStatus||t.publishStatus==='PUBLISHED'),
   pagesZeroBeforeConfirm:await h.prisma.landingPage.count({where:{organizationId:h.ORG_A}})
  }));
 });

 await run('SP1-TPL03','Tạo nháp từ 3 mẫu Spa đã duyệt giữ đúng nội dung & tách biệt tenant/CRM',{templates:FLAGSHIPS,orgA:h.ORG_A},async()=>{
  await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
  const beforeTplHashes={};
  for(const s of FLAGSHIPS){
   const r=await h.prisma.landingPageTemplate.findFirst({where:{slug:s,isSystem:true}});
   beforeTplHashes[s]=hash(r.definition);
  }
  const results=[];
  for(const [idx,slug] of FLAGSHIPS.entries()){
   const title=`SP1_${h.ORG_A.slice(0,4)}_T${idx+1}`;
   const created=await h.httpReq('POST','/landing-pages',{actor:'ORG_A_OWNER',body:{name:title,templateSlug:slug}});
   assert.equal(created.status,201,JSON.stringify(created.body));
   const loaded=await h.httpReq('GET',`/landing-pages/${created.body.id}`,{actor:'ORG_A_OWNER'});
   const integrity=h.shared.validateLandingPageLayoutIntegrity(loaded.body.draftSpec);
   const form=loaded.body.draftSpec.blocks.find(b=>b.type==='LeadForm');
   const hero=loaded.body.draftSpec.blocks.find(b=>b.type==='Hero');
   const tplRow=await h.prisma.landingPageTemplate.findFirst({where:{slug,isSystem:true}});
   results.push({
    slug,
    id:created.body.id,
    orgOk:loaded.body.organizationId===h.ORG_A,
    draftOnly:loaded.body.status==='DRAFT'&&loaded.body.publishedSpec===null,
    integrityOk:integrity.ok,
    hasForm:Boolean(form&&Array.isArray(form.fields)&&form.fields.length>=2),
    hasHeroImg:Boolean(hero&&hero.imageUrl&&hero.ctaUrl==='#lead-form'),
    metaMatch:loaded.body.draftSpec.meta?.templateSlug===slug&&loaded.body.draftSpec.meta?.templateVersion===1,
    tplUnmutated:hash(tplRow.definition)===beforeTplHashes[slug],
    noForeignCrm:!(JSON.stringify(loaded.body.draftSpec).includes(h.ORG_B))
   });
  }
  const uniqueIds=new Set(results.map(r=>r.id)).size;
  await step('Lặp tạo nháp cho cả 3 mẫu T-A/T-B/T-C đều hợp lệ, độc lập và không chạm mẫu gốc',{count:3},{uniqueIds:3,allOk:true,orgBCount:0},async()=>({
   uniqueIds,
   allOk:results.every(r=>r.orgOk&&r.draftOnly&&r.integrityOk&&r.hasForm&&r.hasHeroImg&&r.metaMatch&&r.tplUnmutated&&r.noForeignCrm),
   orgBCount:await h.prisma.landingPage.count({where:{organizationId:h.ORG_B}})
  }));
 });

 await run('SP1-TPL06','Mẫu thay phiên bản V1→V2 không ghi đè trang A1 đã tạo và phân biệt metadata A2',{templateSlug:FLAGSHIPS[0]},async()=>{
  const tplBefore=await h.prisma.landingPageTemplate.findFirst({where:{slug:FLAGSHIPS[0],isSystem:true}});
  assert(tplBefore);
  try{
   const a1=await h.httpReq('POST','/landing-pages',{actor:'ORG_A_OWNER',body:{name:'Page A1 V1',templateSlug:FLAGSHIPS[0]}});
   assert.equal(a1.status,201);
   const specA1=structuredClone(a1.body.draftSpec);
   const featBlock=specA1.blocks.find(b=>b.type==='Features');
   if(featBlock&&featBlock.items?.[0])featBlock.items[0].description='Giá ưu đãi tự sửa 399000đ';
   const heroA1=specA1.blocks.find(b=>b.type==='Hero');
   if(heroA1)heroA1.headline='An Nhiên Spa A1 — 399000';
   specA1.meta={...(specA1.meta||{}),clientRevision:1};
   const saveA1=await h.httpReq('POST',`/landing-pages/${a1.body.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:specA1,baseRevision:0,clientRevision:1,requestId:'tpl06-a1-1'}});
   assert.equal(saveA1.status,201);
   const pubA1=await h.httpReq('POST',`/landing-pages/${a1.body.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:1}});
   assert.equal(pubA1.status,201);
   const rowA1Before=await h.prisma.landingPage.findUnique({where:{id:a1.body.id}});
   const a1DraftHash=hash(rowA1Before.draftSpec),a1PubHash=hash(rowA1Before.publishedSpec);

   // Admin opens edit session, edits headline to V2, and publishes T-A -> V2
   const editSess=await packService.openEditSession(adminActor,FLAGSHIPS[0]);
   const editPage=await h.prisma.landingPage.findUnique({where:{id:editSess.pageId}});
   const editSpec=structuredClone(editPage.draftSpec);
   const editHero=editSpec.blocks.find(b=>b.type==='Hero');
   if(editHero)editHero.headline='Spa & Wellness Booking V2';
   await h.prisma.landingPage.update({where:{id:editSess.pageId},data:{draftSpec:editSpec}});
   const pubV2=await packService.saveFromSession(adminActor,FLAGSHIPS[0],{publish:true});

   const rowA1After=await h.prisma.landingPage.findUnique({where:{id:a1.body.id}});
   const tplV2Get=await h.httpReq('GET',`/landing-pages/templates/${encodeURIComponent(FLAGSHIPS[0])}`,{actor:'ORG_A_OWNER'});
   const a2=await h.httpReq('POST','/landing-pages',{actor:'ORG_A_OWNER',body:{name:'Page A2 V2',templateSlug:FLAGSHIPS[0]}});
   assert.equal(a2.status,201);
   const a2Get=await h.httpReq('GET',`/landing-pages/${a2.body.id}`,{actor:'ORG_A_OWNER'});

   await step('Publish V2 giữ nguyên A1 (399000, V1); A2 tạo mới nhận nội dung V2 & templateVersion=2',{v2PublishVer:pubV2.version},{pubV2Version:2,tplGetVersion:2,a1DraftUnchanged:true,a1PubUnchanged:true,a1Version:1,a2Version:2,a2HasV2Headline:true,a1Keeps399000:true},()=>({
    pubV2Version:pubV2.version,
    tplGetVersion:tplV2Get.body.version,
    a1DraftUnchanged:hash(rowA1After.draftSpec)===a1DraftHash,
    a1PubUnchanged:hash(rowA1After.publishedSpec)===a1PubHash,
    a1Version:rowA1After.draftSpec?.meta?.templateVersion,
    a2Version:a2Get.body.draftSpec?.meta?.templateVersion,
    a2HasV2Headline:a2Get.body.draftSpec?.blocks?.find(b=>b.type==='Hero')?.headline==='Spa & Wellness Booking V2',
    a1Keeps399000:rowA1After.publishedSpec?.blocks?.find(b=>b.type==='Hero')?.headline==='An Nhiên Spa A1 — 399000'
   }));
  }finally{
   await h.prisma.landingPageTemplateVersion.deleteMany({where:{templateId:tplBefore.id}});
   await h.prisma.landingPageTemplate.update({where:{id:tplBefore.id},data:{name:tplBefore.name,category:tplBefore.category,theme:tplBefore.theme,description:tplBefore.description,tags:tplBefore.tags,thumbnailUrl:tplBefore.thumbnailUrl,definition:tplBefore.definition,publishedDefinition:tplBefore.publishedDefinition,publishStatus:tplBefore.publishStatus,assetKey:tplBefore.assetKey,updatedAt:tplBefore.updatedAt}});
  }
 });
};
