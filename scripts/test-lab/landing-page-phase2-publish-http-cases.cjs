const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
module.exports = async (h) => {
  const { step, run } = await require('./landing-page-phase2-http-utils.cjs')(h);
  const read = (id) => h.prisma.landingPage.findUnique({ where: { id } });
  const pub = async (page, rev) => {
    const r = await h.httpReq('POST', `/landing-pages/${page.id}/publish`, {actor:'ORG_A_OWNER',body:{clientRevision:rev}});
    assert(r.status < 300, JSON.stringify(r.body));
    return (await h.httpReq('GET', `/landing-pages/public/${page.slug}?organizationId=${h.ORG_A}`)).body;
  };
  const save = async (page, spec, rev) => {
    const r=await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {actor:'ORG_A_OWNER',body:{draftSpec:spec,baseRevision:rev-1,clientRevision:rev,requestId:`g06-${page.id}-${rev}`}});
    assert.equal(r.body.rejected,false,JSON.stringify(r.body));
  };
  const send = (page, version, blockId='p0_form', phone='0900000601') => h.httpReq('POST', `/landing-pages/public/${page.slug}/lead?organizationId=${h.ORG_A}`, {body:{fields:{name:'QA D05',phone},blockId,formVersion:version,website:''}});
  const clearCalls=()=>Object.values(h.providerCalls).forEach(a=>a.length=0);
  const effects=async()=>({leads:await h.prisma.lead.count(),sources:await h.prisma.leadSource.count(),events:await h.prisma.landingPageEvent.count(),providerLeads:h.providerCalls.leads.length,automation:h.providerCalls.automation.length,webhooks:h.providerCalls.webhooks.length});
  const noEffects={leads:0,sources:0,events:0,providerLeads:0,automation:0,webhooks:0};
  const conflict=async(page,version,id,phone)=>{
    clearCalls(); const before=await effects(),r=await send(page,version,id,phone);
    await step('Old/unknown Form is rejected before any CRM, analytics or provider side effect', {blockId:id ?? 'p0_form',tokenPresent:!!version}, {status:409,code:'LANDING_PAGE_FORM_CHANGED',reload:true,unchanged:true},async()=>({status:r.status,code:r.body.code,reload:/tải lại/i.test(r.body.message||''),unchanged:isDeepStrictEqual(await effects(),before)}));
  };
  await run('LPB2-G06-FORM01','D05: old Form and old CRM must never submit against a new publication',{changes:['field label','CRM tags','webhook configuration']},async()=>{
    const page=await h.createAndSave('ORG_A_OWNER','G06-D05');
    let old=await pub(page,1);
    for(const [i,change] of ['field','crm','secret'].entries()) {
      const spec=(await read(page.id)).draftSpec,form=spec.blocks.find(b=>b.id==='p0_form');
      if(change==='field') form.fields[0].label='Họ tên mới';
      else form.crm={tags:['new-route'],webhookUrl:'https://lpb2-webhook.example.invalid/route',...(change==='secret'?{webhookSecret:'fixture-only-secret-new'}:{})};
      await save(page,spec,i+2); const current=await pub(page,i+2);
      await conflict(page,old.formVersions?.p0_form,'p0_form',`090000060${i}`);
      await step('GET binds a new opaque version to the changed Form',{}, {present:true,changed:true},()=>({present:typeof current.formVersions?.p0_form==='string',changed:current.formVersions?.p0_form!==old.formVersions?.p0_form}));
      old=current;
    }
    await step('Rejected submissions leave the isolated DB empty',{},noEffects,effects);
  });
  await run('LPB2-G06-PUB01','Draft edits, publish snapshots and restore remain independent',{versions:['V1','V2'],restore:'V1 into draft only'},async()=>{
    const page=await h.createAndSave('ORG_A_OWNER','V1'); await pub(page,1);
    await save(page,h.makeSpec('V2'),2);
    await step('Draft V2 is not visible before publish',{},'V1',async()=>(await h.httpReq('GET',`/landing-pages/public/${page.slug}`)).body.spec.blocks[0].headline);
    const v2=await pub(page,2),before=await read(page.id);
    const versions=await h.prisma.landingPageVersion.findMany({where:{landingPageId:page.id}}),v1=versions.find(v=>v.snapshot.blocks[0].headline==='V1'); assert(v1);
    const restored=await h.httpReq('POST',`/landing-pages/${page.id}/versions/${v1.version}/restore`,{actor:'ORG_A_OWNER',body:{}});
    await step('Restore guards current draft and does not republish',{}, {status:201,draft:'V1',public:'V2',monotonic:true,publishedUnchanged:true,guard:true},async()=>{const after=await read(page.id),guard=await h.prisma.landingPageVersion.findFirst({where:{landingPageId:page.id,version:restored.body.guardVersion}});return {status:restored.status,draft:after.draftSpec.blocks[0].headline,public:v2.spec.blocks[0].headline,monotonic:after.draftSpec.meta.clientRevision>2,publishedUnchanged:isDeepStrictEqual(after.publishedSpec,before.publishedSpec),guard:guard?.snapshot.blocks[0].headline==='V2'};});
    const stale=await h.httpReq('POST',`/landing-pages/${page.id}/publish`,{actor:'ORG_A_OWNER',body:{clientRevision:2}});
    await step('Stale publish cannot publish a restored draft',{}, {rejected:true,public:'V2'},async()=>({rejected:stale.status===409,public:(await h.httpReq('GET',`/landing-pages/public/${page.slug}`)).body.spec.blocks[0].headline}));
  });
  await run('LPB2-G06-FORM02','Unchanged Form still works, two Forms keep independent CRM routing',{forms:['p0_form','form_b'],changed:'form_b only'},async()=>{
    const page=await h.createAndSave('ORG_A_OWNER','TWO-FORMS'),spec=h.makeSpec('TWO-FORMS');
    spec.blocks[1].crm={tags:['route-A']}; const b=structuredClone(spec.blocks[1]);b.id='form_b';b.fields.forEach(f=>f.id+='b');b.crm={tags:['route-B']};spec.blocks.push(b);
    await save(page,spec,2);const old=await pub(page,2);
    spec.blocks[0].headline='Unrelated edit';b.crm.tags=['route-B-new'];await save(page,spec,3);const current=await pub(page,3);
    await step('Only the changed Form version is invalidated',{}, {aStable:true,bChanged:true},()=>({aStable:!!old.formVersions?.p0_form&&old.formVersions.p0_form===current.formVersions?.p0_form,bChanged:!!old.formVersions?.form_b&&old.formVersions.form_b!==current.formVersions?.form_b}));
    await conflict(page,old.formVersions?.form_b,'form_b');clearCalls();
    const a=await send(page,old.formVersions.p0_form,'p0_form','0900000611'),br=await send(page,current.formVersions.form_b,'form_b','0900000612');
    await step('Each accepted Form reaches the expected CRM boundary and block',{}, {a:true,b:true,blocks:['p0_form','form_b'],tags:['route-A','route-B-new'],rows:2},async()=>({a:a.body.ok===true,b:br.body.ok===true,blocks:h.providerCalls.leads.map(c=>c[1].landingPageBlockId),tags:h.providerCalls.leads.map(c=>c[1].tags.find(t=>t.startsWith('route-'))),rows:await h.prisma.lead.count()}));
  });
  await run('LPB2-G06-FORM03','Removed, disabled, hidden, unknown or unversioned Form cannot fall back to another Form',{invalid:['removed','disabled','hidden','wrong ID','missing version','different page token']},async()=>{
    const page=await h.createAndSave('ORG_A_OWNER','INVALID-TARGET'),other=await h.createAndSave('ORG_A_OWNER','OTHER-PAGE');
    const old=await pub(page,1),otherPublic=await pub(other,1);
    await conflict(page,old.formVersions?.p0_form,'does_not_exist');
    await conflict(page,undefined,'p0_form');
    await conflict(page,otherPublic.formVersions?.p0_form,'p0_form');
    for(const [i,kind] of ['disabled','hidden','removed'].entries()) {
      const spec=h.makeSpec('INVALID-TARGET');
      if(kind==='disabled')spec.blocks[1].enabled=false;else if(kind==='hidden')spec.blocks[1].hidden=true;else spec.blocks.pop();
      await save(page,spec,i+2);await pub(page,i+2);await conflict(page,old.formVersions?.p0_form,'p0_form');
    }
    await step('No invalid-target request creates a lead or success event',{},noEffects,effects);
  });
  await run('LPB2-G06-FORM04','Public payload exposes rendered fields without private CRM secrets',{privateSecret:'fixture-only-not-production'},async()=>{
    const page=await h.createAndSave('ORG_A_OWNER','PUBLIC-REDACTION'),spec=h.makeSpec('PUBLIC-REDACTION');
    spec.blocks[1].crm={tags:['private-routing'],webhookUrl:'https://lpb2-webhook.example.invalid/private',webhookSecret:'fixture-only-not-production'};
    await save(page,spec,2);const response=await pub(page,2);
    await step('Public JSON contains the Form contract but no private CRM object',{}, {fields:true,crm:false,secret:false,version:true},()=>({fields:response.spec.blocks[1].fields.length===3,crm:Object.hasOwn(response.spec.blocks[1],'crm'),secret:JSON.stringify(response).includes('fixture-only-not-production'),version:typeof response.formVersions?.p0_form==='string'}));
    await step('SQL retains CRM for server-side delivery',{},true,async()=>(await read(page.id)).publishedSpec.blocks[1].crm.webhookSecret==='fixture-only-not-production');
  });
  await run('LPB2-G06-HTML01','Existing imported HTML Forms retain submission support and obey D05',{modes:['whole document','editable HTML section']},async()=>{
    for(const mode of ['document','section']){
      const page=await h.createAndSave('ORG_A_OWNER','HTML-'+mode),spec=h.makeSpec('HTML-'+mode);spec.blocks.pop();
      const form='<form><label>Phone<input name="phone" type="tel" required></label><button>Send</button></form>';
      spec.meta.htmlSource='<html><body><h1>Outside form</h1>'+form+'</body></html>';
      if(mode==='section')spec.meta.htmlSections=[{blockId:'p0_hero',html:'<section>'+form+'</section>',label:'HTML form'}];
      const id=mode==='document'?'html-document':'p0_hero';
      await save(page,spec,2);const opened=await pub(page,2);clearCalls();
      const accepted=await send(page,opened.formVersions?.[id],id,mode==='document'?'0900000631':'0900000632');
      await step('Current imported HTML Form still creates a lead',{mode},{status:201,ok:true,version:true,block:id},()=>({status:accepted.status,ok:accepted.body.ok===true,version:typeof opened.formVersions?.[id]==='string',block:h.providerCalls.leads.at(-1)?.[1].landingPageBlockId}));
      spec.meta.htmlSource=spec.meta.htmlSource.replace('Outside form','Unrelated page text');await save(page,spec,3);const unrelated=await pub(page,3);
      await step('Unchanged HTML Form survives edits outside its markup',{mode},true,()=>opened.formVersions[id]===unrelated.formVersions[id]);
      if(mode==='document')spec.meta.htmlSource=spec.meta.htmlSource.replace('name="phone"','name="phone" placeholder="new"');
      else spec.meta.htmlSections[0].html=spec.meta.htmlSections[0].html.replace('name="phone"','name="phone" placeholder="new"');
      await save(page,spec,4);await pub(page,4);await conflict(page,opened.formVersions[id],id,'0900000639');
    }
  });
};
