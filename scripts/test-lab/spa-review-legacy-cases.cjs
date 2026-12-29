const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {isDeepStrictEqual:eq}=require('node:util');
module.exports=async h=>{
 const {step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);
 const gate=process.env.LPB2_GATE,html=gate==='legacy-html',kind=html?'HTML':'NATIVE';
 const image='/landing-page-assets/g0-fixture.svg';
 const read=id=>h.prisma.landingPage.findUnique({where:{id}});
 const save=async(page,spec,rev)=>{const r=await h.httpReq('POST',`/landing-pages/${page.id}/autosave`,{actor:'ORG_A_OWNER',body:{draftSpec:spec,baseRevision:rev-1,clientRevision:rev,requestId:`g0-${page.id}-${rev}`}});assert.equal(r.status,201,JSON.stringify(r.body));assert.equal(r.body.rejected,false,JSON.stringify(r.body));};
 const get=page=>h.httpReq('GET',`/landing-pages/public/${page.slug}?organizationId=${h.ORG_A}`);
 const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
 await run(`G0-LEGACY-${kind}`,'Baseline cũ: draft/public, assets, Form và CRM giữ độc lập',{mode:kind,publication:'P1',draft:'D2',image,domain:'legacy-g0.example.test',phone:html?'0900000702':'0900000701',limitations:'Fixture asset/domain binding, auth and CRM boundary; not external DNS/TLS, real login or CRM assignment engine'},async()=>{
  const page=await h.createAndSave('ORG_A_OWNER',`Legacy ${kind} P1`,false,'g0-legacy-'+kind.toLowerCase());
  let spec;
  if(html){
   spec=h.makeSpec('Legacy HTML P1');spec.blocks.pop();
   spec.meta.htmlSource=`<!doctype html><html><head><style>.g0-card{color:#123456;background:#f0f4f8;padding:24px}img{max-width:100%}</style></head><body><section class="g0-card"><h1>Legacy HTML P1</h1><img src="${image}" alt="G0 legacy image"><a href="#old-form">Đăng ký</a><form id="old-form"><label>Số điện thoại<input name="phone" type="tel" required></label><button type="submit">Gửi</button></form></section></body></html>`;
  }else{
   spec=require('./landing-page-phase2-data-ui-cases.cjs').fixture();
   spec.meta.clientRevision=1;spec.seo.title='Legacy Native P1';
   spec.blocks[1].headline='Legacy Native P1';
   spec.blocks.unshift({...h.makeSpec('Legacy Native P1').blocks[0],id:'legacy_hero',imageUrl:image,ctaUrl:'#form',ctaLabel:'Đăng ký'});
   spec.blocks.find(b=>b.id==='form').crm={tags:['g0-native-route'],webhookUrl:'https://provider.example.invalid/g0',webhookSecret:'fixture-only-private'};
  }
  await save(page,spec,2);
  const published=await h.httpReq('POST',`/landing-pages/${page.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:2}});
  assert.equal(published.status,201,JSON.stringify(published.body));
  const p1=await read(page.id),opened=await get(page),formId=html?'html-document':'form';
  await step('P1 đúng cấu trúc, ảnh và receipt Form; private CRM chỉ ở server',{mode:kind,image},{http:200,correctId:true,structure:true,asset:true,receipt:true,privateCrmAbsent:true,crmRetained:true},()=>({http:opened.status,correctId:opened.body.id===page.id,structure:html?opened.body.spec.meta.htmlSource===spec.meta.htmlSource:h.shared.validateLandingPageLayoutIntegrity(opened.body.spec).ok&&opened.body.spec.blocks.find(b=>b.id==='host').style.lpRows.length===3&&opened.body.spec.blocks.find(b=>b.id==='button').ctaUrl==='#form',asset:JSON.stringify(opened.body.spec).includes(image),receipt:typeof opened.body.formVersions?.[formId]==='string',privateCrmAbsent:!JSON.stringify(opened.body).includes('fixture-only-private')&&!opened.body.spec.blocks.some(b=>b.crm),crmRetained:html||p1.publishedSpec.blocks.find(b=>b.id==='form').crm.tags[0]==='g0-native-route'}));
  const d2=structuredClone(p1.draftSpec);
  if(html)d2.meta.htmlSource=d2.meta.htmlSource.replace('Legacy HTML P1','Legacy HTML D2');
  else{d2.blocks.find(b=>b.id==='left').headline='Legacy Native D2';d2.blocks.find(b=>b.id==='legacy_hero').headline='Legacy Native D2';}
  await save(page,d2,3);
  const owner=await h.httpReq('GET','/landing-pages/'+page.id,{actor:'ORG_A_OWNER'}),after=await read(page.id),publicAfter=await get(page);
  await step('Reload owner thấy D2; public, layout/CSS và Form vẫn là P1',{draftRevision:3,publishedRevision:2},{ownerHttp:200,draftD2:true,publicP1:true,publishedUnchanged:true,receiptStable:true,rowsOrCssUnchanged:true},()=>({ownerHttp:owner.status,draftD2:html?owner.body.draftSpec.meta.htmlSource.includes('Legacy HTML D2'):owner.body.draftSpec.blocks.find(b=>b.id==='left').headline==='Legacy Native D2',publicP1:eq(publicAfter.body.spec,opened.body.spec),publishedUnchanged:eq(after.publishedSpec,p1.publishedSpec),receiptStable:opened.body.formVersions[formId]===publicAfter.body.formVersions[formId],rowsOrCssUnchanged:html?after.draftSpec.meta.htmlSource.includes('.g0-card{color:#123456;background:#f0f4f8;padding:24px}'):eq(after.draftSpec.blocks.find(b=>b.id==='host').style,p1.draftSpec.blocks.find(b=>b.id==='host').style)}));
  const binding=crypto.randomUUID(),host=html?'legacy-html.example.test':'legacy-native.example.test';
  await h.prisma.landingPageDomainConnection.create({data:{landingPageId:page.id,bindingId:binding,hostname:host,verificationToken:'fixture-only-domain',ownershipVerifiedAt:new Date(),verifiedAt:new Date(),tlsStatus:'READY'}});
  await step('Binding verified fixture resolve đúng P1; host chưa gắn bị chặn',{host,unknown:'unbound.example.test',verification:'Seeded sandbox binding; DNS/TLS NOT_RUN'},{resolve:200,correctPage:true,domainPublic:200,canonical:true,samePublic:true,unbound:403},async()=>{const r=await h.httpReq('GET','/landing-pages/public/domains/resolve?host='+host);const domain=await h.httpReq('GET','/landing-pages/public/'+r.body.publicKey);const missing=await h.httpReq('GET','/landing-pages/public/domains/resolve?host=unbound.example.test');return{resolve:r.status,correctPage:r.body.pageId===page.id,domainPublic:domain.status,canonical:domain.body.seo?.canonical===`https://${host}/`,samePublic:eq(domain.body.spec,opened.body.spec),unbound:missing.status}});
  h.leadsBoundaryCalls.length=0;
  await step('Form P1 còn mở gửi đúng page/Form/tenant sau autosave D2',{phone:html?'0900000702':'0900000701',formId,attribution:{utmSource:'g0-baseline',utmCampaign:kind}},{http:201,ok:true,leads:1,correctDestination:true,correctTags:true,attribution:true,publicUnchanged:true},async()=>{const r=await h.httpReq('POST',`/landing-pages/public/${page.slug}/lead?organizationId=${h.ORG_A}`,{body:{blockId:formId,formVersion:opened.body.formVersions[formId],fields:{phone:html?'0900000702':'0900000701'},attribution:{utmSource:'g0-baseline',utmCampaign:kind}}});const lead=await h.prisma.lead.findFirst(),call=h.leadsBoundaryCalls[0];return{http:r.status,ok:r.body.ok===true,leads:await h.prisma.lead.count(),correctDestination:h.leadsBoundaryCalls.length===1&&call[0]===h.ORG_A&&lead?.organizationId===h.ORG_A&&lead.landingPageId===page.id&&lead.landingPageBlockId===formId,correctTags:html||call?.[1]?.tags?.includes('g0-native-route')===true,attribution:call?.[1]?.attribution?.utmSource==='g0-baseline'&&call?.[1]?.attribution?.utmCampaign===kind,publicUnchanged:eq((await read(page.id)).publishedSpec,p1.publishedSpec)}});
  // Only fixture data. Strip private CRM before exporting snapshots for renderer tests.
  const safeDraft=structuredClone(owner.body.draftSpec);for(const b of safeDraft.blocks)delete b.crm;
  fs.writeFileSync(`/tmp/g0-${gate}.json`,JSON.stringify({kind,page:{id:page.id,slug:page.slug},public:opened.body.spec,draft:safeDraft,publicSha:hash(opened.body.spec),draftSha:hash(safeDraft),formId,image,domain:host,source:'Actual API/SQL; fixture auth, domain verification and CRM boundary'},null,2));
 });
};
