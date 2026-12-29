const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{isDeepStrictEqual:eq}=require('node:util');
module.exports=async h=>{
 h.layer='Actual LandingPagesController/Service/Guards + @marketingspa/shared simple-edit + PG16 tmpfs + Redis7; G3 SP1-EDIT01/02/03/06/07 API+PG.';
 const {step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);

 const T_OFFER='spa-wellness-offer-conversion';
 // Valid 1x1 transparent PNG & minimal 1x1 JPEG bytes for real multipart upload validation
 const VALID_PNG=Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360606060000000050001a5f645400000000049454e44ae426082','hex');
 const CORRUPT_JPG=Buffer.from('ffd8ffe0not-a-valid-jpeg-payload','utf8');

 async function uploadMultipart(pageId,actor,fileBuf,filename,mime){
  const form=new FormData();
  form.append('file',new Blob([fileBuf],{type:mime}),filename);
  const res=await fetch(h.origin+`/api/v1/landing-pages/${pageId}/upload-image`,{
   method:'POST',
   headers:{Accept:'application/json','x-qa-actor':actor},
   body:form
  });
  const txt=await res.text();
  let body=txt;try{body=txt?JSON.parse(txt):null}catch{}
  return{status:res.status,body};
 }

 await run('SP1-EDIT01-02-API','Simple price slot validation (599k/399k, 0, 599k; reject -1/abc/599001) & CRM/Form preservation',{template:T_OFFER,orgA:h.ORG_A},async()=>{
  const created=await h.httpReq('POST','/landing-pages',{actor:'ORG_A_OWNER',body:{name:'Edit Pricing QA',templateSlug:T_OFFER}});
  assert.equal(created.status,201);
  const base=created.body;
  const pricingBlock=base.draftSpec.blocks.find(b=>b.type==='Pricing');
  const formBlock=base.draftSpec.blocks.find(b=>b.type==='LeadForm');
  assert(pricingBlock&&pricingBlock.plans?.length>=1&&formBlock);
  const targetPlan=pricingBlock.plans[0];
  formBlock.crm={tags:['qa-spa-crm'],webhookUrl:'https://provider.example.invalid/edit01',webhookSecret:'qa-sec'};
  base.draftSpec.meta={...(base.draftSpec.meta||{}),rowLayoutDisabled:true,clientRevision:1};
  const initSave=await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:base.draftSpec,baseRevision:0,clientRevision:1,requestId:'ed01-init'}});
  assert.equal(initSave.status,201);
  const initPub=await h.httpReq('POST',`/landing-pages/${base.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:1}});
  assert.equal(initPub.status,201);

  // Invalid price iterations (-1, abc, 599001 > 599000) must reject synchronously before saving
  const invalidCases=['-1','abc','599001'];
  const invalidRejected=invalidCases.map(badSale=>{
   const res=h.shared.applySimpleEditPatch(base.draftSpec,{plans:[{blockId:pricingBlock.id,planId:targetPlan.id,locked:false,name:'Chăm sóc da QA',originalPrice:'599000',price:badSale}]});
   return!res.ok;
  });

  // Valid 599000 / 399000 save + publish + diff check
  const patched=h.shared.applySimpleEditPatch(base.draftSpec,{plans:[{blockId:pricingBlock.id,planId:targetPlan.id,locked:false,name:'Chăm sóc da QA',originalPrice:'599000',price:'399000'}]});
  assert(patched.ok);
  patched.spec.meta={...(patched.spec.meta||{}),clientRevision:2};
  const save1=await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:patched.spec,baseRevision:1,clientRevision:2,requestId:'ed01-599-399'}});
  assert.equal(save1.status,201);
  const pub1=await h.httpReq('POST',`/landing-pages/${base.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:2}});
  assert.equal(pub1.status,201);
  const readAfter=await h.httpReq('GET',`/landing-pages/${base.id}`,{actor:'ORG_A_OWNER'});
  const pubAfter=await h.httpReq('GET',`/landing-pages/public/${readAfter.body.slug}?organizationId=${h.ORG_A}`);

  // Boundary 0 and 599000 equal
  const pZero=h.shared.applySimpleEditPatch(readAfter.body.draftSpec,{plans:[{blockId:pricingBlock.id,planId:targetPlan.id,locked:false,name:'Chăm sóc da QA',originalPrice:'599000',price:'0'}]});
  assert(pZero.ok);
  pZero.spec.meta={...(pZero.spec.meta||{}),clientRevision:3};
  await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:pZero.spec,baseRevision:2,clientRevision:3,requestId:'ed02-zero'}});
  const afterZero=await h.httpReq('GET',`/landing-pages/${base.id}`,{actor:'ORG_A_OWNER'});

  const pEqual=h.shared.applySimpleEditPatch(afterZero.body.draftSpec,{plans:[{blockId:pricingBlock.id,planId:targetPlan.id,locked:false,name:'Chăm sóc da QA',originalPrice:'599000',price:'599000'}]});
  assert(pEqual.ok);
  pEqual.spec.meta={...(pEqual.spec.meta||{}),clientRevision:4};
  await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:pEqual.spec,baseRevision:3,clientRevision:4,requestId:'ed02-eq'}});
  const afterEqual=await h.httpReq('GET',`/landing-pages/${base.id}`,{actor:'ORG_A_OWNER'});

  const savedPlan1=pubAfter.body.spec.blocks.find(b=>b.id===pricingBlock.id).plans[0];
  const savedForm1=readAfter.body.publishedSpec.blocks.find(b=>b.id===formBlock.id);
  const zeroPlan=afterZero.body.draftSpec.blocks.find(b=>b.id===pricingBlock.id).plans[0];
  const eqPlan=afterEqual.body.draftSpec.blocks.find(b=>b.id===pricingBlock.id).plans[0];

  await step('Giá 599.000đ/399.000đ, biên 0đ & 599.000đ lưu chính xác; -1/abc/599001 bị chặn; Form/CRM giữ nguyên',{planId:targetPlan.id},{allInvalidRejected:true,name:'Chăm sóc da QA',originalPrice:'599.000đ',salePrice:'399.000đ',crmPreserved:true,formIdPreserved:true,rowFlagPreserved:true,zeroPreserved:'0đ',equalPreserved:'599.000đ'},()=>({
   allInvalidRejected:invalidRejected.every(Boolean),
   name:savedPlan1.name,
   originalPrice:savedPlan1.originalPrice,
   salePrice:savedPlan1.price,
   crmPreserved:eq(savedForm1.crm,formBlock.crm),
   formIdPreserved:savedForm1.id===formBlock.id,
   rowFlagPreserved:readAfter.body.draftSpec.meta?.rowLayoutDisabled===true,
   zeroPreserved:zeroPlan.price,
   equalPreserved:eqPlan.price
  }));
 });

 await run('SP1-EDIT03-API','Upload ảnh hợp lệ đúng tenant A, từ chối file jpg hỏng & cross-tenant B/C, bảo toàn quyền',{orgA:h.ORG_A,orgB:h.ORG_B},async()=>{
  const pageA=await h.createAndSave('ORG_A_OWNER','Image Tenant A',false,'edit03-a');
  const pageAFresh=(await h.httpReq('GET',`/landing-pages/${pageA.id}`,{actor:'ORG_A_OWNER'})).body;
  const uploadedPaths=[];
  try{
   const upOk=await uploadMultipart(pageA.id,'ORG_A_OWNER',VALID_PNG,'service-qa.png','image/png');
   assert.equal(upOk.status,201,JSON.stringify(upOk.body));
   uploadedPaths.push(upOk.body.url);
   const baseRev=pageAFresh.draftSpec?.meta?.clientRevision??0;
   const nextRev=baseRev+1;
   const specWithImg=h.shared.applySimpleEditPatch(pageAFresh.draftSpec,{heroBlockId:pageAFresh.draftSpec.blocks[0].id,heroImageUrl:upOk.body.url,heroImageAlt:'Ảnh dịch vụ QA'});
   assert(specWithImg.ok);
   specWithImg.spec.meta={...(specWithImg.spec.meta||{}),clientRevision:nextRev};
   const saveImg=await h.httpReq('POST',`/landing-pages/${pageA.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:specWithImg.spec,baseRevision:baseRev,clientRevision:nextRev,requestId:'ed03-img'}});
   assert.equal(saveImg.status,201);
   assert.equal(saveImg.body.rejected,false,JSON.stringify(saveImg.body));

   const upCorrupt=await uploadMultipart(pageA.id,'ORG_A_OWNER',CORRUPT_JPG,'broken.jpg','image/jpeg');
   const upCrossTenant=await uploadMultipart(pageA.id,'ORG_B_OWNER',VALID_PNG,'hack.png','image/png');
   const upViewer=await uploadMultipart(pageA.id,'ORG_A_VIEWER',VALID_PNG,'viewer.png','image/png');
   const afterA=await h.httpReq('GET',`/landing-pages/${pageA.id}`,{actor:'ORG_A_OWNER'});

   await step('Upload PNG hợp lệ tạo asset trong tenant A; jpg hỏng (400), cross-tenant (404), viewer (403) giữ ảnh cũ',{url:upOk.body.url},{upOk:201,scopedToOrgA:true,altSaved:'Ảnh dịch vụ QA',corruptRejected:400,crossTenantRejected:404,viewerForbidden:403,imgPreserved:true},()=>({
    upOk:upOk.status,
    scopedToOrgA:String(upOk.body.url).includes(`/landing-pages/${h.ORG_A}/${pageA.id}/`),
    altSaved:afterA.body.draftSpec.blocks[0].imageStyle?.alt,
    corruptRejected:upCorrupt.status,
    crossTenantRejected:upCrossTenant.status,
    viewerForbidden:upViewer.status,
    imgPreserved:afterA.body.draftSpec.blocks[0].imageUrl===upOk.body.url
   }));
  }finally{
   for(const u of uploadedPaths){
    const abs=path.join(process.cwd(),u.replace(/^\//,''));
    if(fs.existsSync(abs))fs.rmSync(abs,{force:true});
   }
  }
 });

 await run('SP1-EDIT06-07-API','Kiểm tra khóa ancestor + rowLayoutDisabled + stale conflict + quyền API Viewer 403',{orgA:h.ORG_A},async()=>{
  const created=await h.httpReq('POST','/landing-pages',{actor:'ORG_A_OWNER',body:{name:'Lock & Stale QA',templateSlug:T_OFFER}});
  assert.equal(created.status,201);
  const base=created.body;
  const hero=base.draftSpec.blocks.find(b=>b.type==='Hero');
  const pricing=base.draftSpec.blocks.find(b=>b.type==='Pricing');
  hero.locked=true;
  base.draftSpec.meta={...(base.draftSpec.meta||{}),rowLayoutDisabled:true,clientRevision:1};
  await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:base.draftSpec,baseRevision:0,clientRevision:1,requestId:'ed07-init'}});
  await h.httpReq('POST',`/landing-pages/${base.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:1}});

  // Locked block mutation rejected by simple-edit helper
  const lockedAttempt=h.shared.applySimpleEditPatch(base.draftSpec,{heroBlockId:hero.id,heroHeadline:'Bị bypass'});
  // Tab2 advances revision to 2
  const unlockedPatch=h.shared.applySimpleEditPatch(base.draftSpec,{plans:[{blockId:pricing.id,planId:pricing.plans[0].id,locked:false,name:'Gói Tab2',originalPrice:'599000',price:'399000'}]});
  assert(unlockedPatch.ok);
  unlockedPatch.spec.meta={...(unlockedPatch.spec.meta||{}),clientRevision:2};
  const tab2Save=await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:unlockedPatch.spec,baseRevision:1,clientRevision:2,requestId:'ed06-tab2'}});
  assert.equal(tab2Save.status,201);

  // Tab1 stale autosave (baseRevision 1 vs server 2) rejected; Viewer write 403
  const tab1Stale=await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:unlockedPatch.spec,baseRevision:1,clientRevision:2,requestId:'ed06-tab1-stale'}});
  const viewerSave=await h.httpReq('POST',`/landing-pages/${base.id}/autosave`,{actor:'ORG_A_VIEWER',body:{draftSpec:unlockedPatch.spec,baseRevision:2,clientRevision:3,requestId:'ed07-viewer'}});
  const viewerPub=await h.httpReq('POST',`/landing-pages/${base.id}/publish`,{actor:'ORG_A_VIEWER',body:{clientRevision:2}});

  await step('Locked block bị chặn, Tab1 stale bị từ chối STALE_REVISION, Viewer 403 ở cả autosave & publish',{pageId:base.id},{lockedBlocked:true,tab1Rejected:true,tab1Reason:'STALE_REVISION',viewerSaveHttp:403,viewerPubHttp:403},()=>({
   lockedBlocked:!lockedAttempt.ok,
   tab1Rejected:tab1Stale.body?.rejected===true,
   tab1Reason:tab1Stale.body?.reason,
   viewerSaveHttp:viewerSave.status,
   viewerPubHttp:viewerPub.status
  }));
 });
};
