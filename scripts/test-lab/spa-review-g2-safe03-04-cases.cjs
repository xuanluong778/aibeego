const assert=require('node:assert/strict'),crypto=require('node:crypto'),{isDeepStrictEqual:eq}=require('node:util');
module.exports=async h=>{
 h.layer='Actual LandingPagesController/Service/TenantGuard/PermissionsGuard + PG16 tmpfs + Redis7; G2 SP1-SAFE03 & SP1-SAFE04 using real /landing-pages/spa-experience toggle.';
 const{step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);
 const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const save=async(actor,pageId,spec,rev)=>{
  const r=await h.httpReq('POST',`/landing-pages/${pageId}/autosave`,{actor,body:{draftSpec:spec,baseRevision:rev-1,clientRevision:rev,requestId:`g2-${pageId}-${rev}`}});
  assert.equal(r.status,201,JSON.stringify(r.body));
  assert.equal(r.body.rejected,false,JSON.stringify(r.body));
 };

 await run('SP1-SAFE03','Giữ trang native cũ và bản public sau khi bật trải nghiệm Spa',{fixture:'LP-A-OLD',org:h.ORG_A},async()=>{
  const page=await h.createAndSave('ORG_A_OWNER','LP-A-OLD P1',false,'lp-a-old-safe03');
  const image='/landing-page-assets/g0-fixture.svg';
  const p1Spec=require('./landing-page-phase2-data-ui-cases.cjs').fixture();
  p1Spec.meta.clientRevision=1;
  p1Spec.seo.title='LP-A-OLD Public P1';
  p1Spec.blocks[1].headline='LP-A-OLD Public P1';
  p1Spec.blocks.unshift({...h.makeSpec('LP-A-OLD Public P1').blocks[0],id:'legacy_hero',imageUrl:image,ctaUrl:'#form',ctaLabel:'Đăng ký P1'});
  p1Spec.blocks.find(b=>b.id==='form').crm={tags:['safe03-native'],webhookUrl:'https://provider.example.invalid/safe03',webhookSecret:'fixture-only-secret'};
  await save('ORG_A_OWNER',page.id,p1Spec,2);
  const pub=await h.httpReq('POST',`/landing-pages/${page.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:2}});
  assert.equal(pub.status,201);

  const d1Spec=structuredClone(p1Spec);
  d1Spec.blocks.find(b=>b.id==='left').headline='LP-A-OLD Draft D1';
  d1Spec.blocks.find(b=>b.id==='legacy_hero').headline='LP-A-OLD Draft D1';
  await save('ORG_A_OWNER',page.id,d1Spec,3);

  const dbBefore=await h.prisma.landingPage.findUnique({where:{id:page.id}});
  const ownerBefore=await h.httpReq('GET',`/landing-pages/${page.id}`,{actor:'ORG_A_OWNER'});
  const pubBefore=await h.httpReq('GET',`/landing-pages/public/${page.slug}?organizationId=${h.ORG_A}`);
  const p1Hash=hash(dbBefore.publishedSpec),d1Hash=hash(dbBefore.draftSpec),formVersion=pubBefore.body.formVersions?.form;

  await step('Chụp baseline D1 và P1 tách biệt, Grid12/Form/CRM/asset hợp lệ',{pageId:page.id,slug:page.slug},{draftDistinctFromPub:true,gridValid:true,hasAsset:true,hasFormReceipt:true,crmTag:'safe03-native'},()=>({
   draftDistinctFromPub:p1Hash!==d1Hash&&ownerBefore.body.draftSpec.blocks.find(b=>b.id==='left').headline==='LP-A-OLD Draft D1',
   gridValid:h.shared.validateLandingPageLayoutIntegrity(pubBefore.body.spec).ok&&pubBefore.body.spec.blocks.find(b=>b.id==='host').style.lpRows.length===3,
   hasAsset:JSON.stringify(pubBefore.body.spec).includes(image),
   hasFormReceipt:typeof formVersion==='string'&&formVersion.length>0,
   crmTag:dbBefore.publishedSpec.blocks.find(b=>b.id==='form').crm.tags[0]
  }));

  const optIn=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
  const ownerAfter=await h.httpReq('GET',`/landing-pages/${page.id}`,{actor:'ORG_A_OWNER'});
  const pubAfter=await h.httpReq('GET',`/landing-pages/public/${page.slug}?organizationId=${h.ORG_A}`);
  const dbAfter=await h.prisma.landingPage.findUnique({where:{id:page.id}});
  h.leadsBoundaryCalls.length=0;
  const leadRes=await h.httpReq('POST',`/landing-pages/public/${page.slug}/lead?organizationId=${h.ORG_A}`,{body:{blockId:'form',formVersion,fields:{name:'Khách SAFE03',phone:'0900000303'}}});

  await step('Bật Spa xong tải lại LP-A-OLD: D1/P1/Form/Grid12/CTA/CRM/URL giữ nguyên 100%',{spaOptInHttp:optIn.status,spaEnabled:optIn.body.spaExperienceEnabled},{optInOk:true,d1Preserved:true,p1Preserved:true,publicIdentical:true,receiptUnchanged:true,crmPreserved:true,slugUnchanged:true,leadSubmitOk:201,leadOrgAOnly:true},async()=>({
   optInOk:optIn.status===200&&optIn.body.spaExperienceEnabled===true,
   d1Preserved:hash(dbAfter.draftSpec)===d1Hash&&hash(ownerAfter.body.draftSpec)===hash(ownerBefore.body.draftSpec),
   p1Preserved:hash(dbAfter.publishedSpec)===p1Hash,
   publicIdentical:eq(pubAfter.body.spec,pubBefore.body.spec),
   receiptUnchanged:pubAfter.body.formVersions?.form===formVersion,
   crmPreserved:eq(dbAfter.publishedSpec.blocks.find(b=>b.id==='form').crm,dbBefore.publishedSpec.blocks.find(b=>b.id==='form').crm),
   slugUnchanged:dbAfter.slug===dbBefore.slug,
   leadSubmitOk:leadRes.status,
   leadOrgAOnly:(await h.prisma.lead.count({where:{organizationId:h.ORG_A}}))===1&&(await h.prisma.lead.count({where:{organizationId:h.ORG_B}}))===0&&h.leadsBoundaryCalls[0]?.[1]?.tags?.includes('safe03-native')===true
  }));
 });

 await run('SP1-SAFE04','Giữ HTML nhập và domain cũ của tổ chức B khi tổ chức A bật Spa',{fixture:'LP-B-HTML',orgB:h.ORG_B,orgA:h.ORG_A},async()=>{
  await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:false}});
  const image='/landing-page-assets/g0-fixture.svg';
  const host='html-b-safe04.example.test';
  const pageB=await h.createAndSave('ORG_B_OWNER','LP-B-HTML',false,'lp-b-html-safe04');
  const htmlSpec=h.makeSpec('LP-B-HTML');
  htmlSpec.blocks.pop();
  htmlSpec.meta.htmlSource=`<!doctype html><html><head><style>.b-hero{color:#123456;background:#f8fafc;border:2px solid #0ea5e9;padding:20px}</style></head><body><section class="b-hero"><h1>LP-B-HTML Custom</h1><img src="${image}" alt="HTML B img"><form id="old-form"><input name="phone" type="tel" required><button type="submit">Đăng ký B</button></form></section></body></html>`;
  await save('ORG_B_OWNER',pageB.id,htmlSpec,2);
  const pubB=await h.httpReq('POST',`/landing-pages/${pageB.id}/publish`,{actor:'ORG_B_OWNER',body:{clientRevision:2}});
  assert.equal(pubB.status,201);
  await h.prisma.landingPageDomainConnection.create({data:{landingPageId:pageB.id,bindingId:crypto.randomUUID(),hostname:host,verificationToken:'safe04-token',ownershipVerifiedAt:new Date(),verifiedAt:new Date(),tlsStatus:'READY'}});

  const pubBefore=await h.httpReq('GET',`/landing-pages/public/${pageB.slug}?organizationId=${h.ORG_B}`);
  const domResolveBefore=await h.httpReq('GET',`/landing-pages/public/domains/resolve?host=${host}`);
  const domPublicBefore=await h.httpReq('GET',`/landing-pages/public/${domResolveBefore.body.publicKey}`);
  const dbBeforeB=await h.prisma.landingPage.findUnique({where:{id:pageB.id}});

  await step('Baseline LP-B-HTML + custom domain đọc hợp lệ',{slug:pageB.slug,domain:host},{slugHttp:200,resolveHttp:200,domainHttp:200,canonical:`https://${host}/`,cssIntact:true,hasAsset:true,receiptPresent:true},()=>({
   slugHttp:pubBefore.status,
   resolveHttp:domResolveBefore.status,
   domainHttp:domPublicBefore.status,
   canonical:domPublicBefore.body.seo?.canonical,
   cssIntact:domPublicBefore.body.spec?.meta?.htmlSource?.includes('.b-hero{color:#123456;background:#f8fafc;border:2px solid #0ea5e9;padding:20px}'),
   hasAsset:JSON.stringify(domPublicBefore.body.spec).includes(image),
   receiptPresent:typeof domPublicBefore.body.formVersions?.['html-document']==='string'
  }));

  // Turn Spa ON for ORG_A, then re-open ORG_B page + custom domain + Form
  const optA=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
  const expB=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_B_OWNER'});
  const ownerAfterB=await h.httpReq('GET',`/landing-pages/${pageB.id}`,{actor:'ORG_B_OWNER'});
  const domResolveAfter=await h.httpReq('GET',`/landing-pages/public/domains/resolve?host=${host}`);
  const domPublicAfter=await h.httpReq('GET',`/landing-pages/public/${domResolveAfter.body.publicKey}`);
  const leadB=await h.httpReq('POST',`/landing-pages/public/${pageB.slug}/lead?organizationId=${h.ORG_B}`,{body:{blockId:'html-document',formVersion:domPublicAfter.body.formVersions['html-document'],fields:{phone:'0900000404'}}});

  await step('Bật Spa ở A không làm đổi HTML/CSS/domain/Form của B',{aSpa:optA.body.spaExperienceEnabled},{bSpaRemainsOff:true,ownerSpecIdentical:true,domainSpecIdentical:true,cssUnchanged:true,receiptStable:true,leadBHttp:201,leadBCount:1,leadACount:0},async()=>({
   bSpaRemainsOff:expB.body.spaExperienceEnabled===false&&expB.body.defaultCreateMode==='ai',
   ownerSpecIdentical:eq(ownerAfterB.body.draftSpec,dbBeforeB.draftSpec)&&eq(ownerAfterB.body.publishedSpec,dbBeforeB.publishedSpec),
   domainSpecIdentical:eq(domPublicAfter.body.spec,domPublicBefore.body.spec),
   cssUnchanged:domPublicAfter.body.spec?.meta?.htmlSource===htmlSpec.meta.htmlSource,
   receiptStable:domPublicAfter.body.formVersions?.['html-document']===domPublicBefore.body.formVersions?.['html-document'],
   leadBHttp:leadB.status,
   leadBCount:await h.prisma.lead.count({where:{organizationId:h.ORG_B}}),
   leadACount:await h.prisma.lead.count({where:{organizationId:h.ORG_A}})
  }));
 });
};
