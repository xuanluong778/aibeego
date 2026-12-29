// Executed by node -e in the deployed API. Only pure services + in-memory fixtures.
const S=require('@marketingspa/shared');
const {LandingPageAiService}=require('./dist/landing-pages/landing-page-ai.service');
const {LandingPagesService}=require('./dist/landing-pages/landing-pages.service');
let raw='';process.stdin.on('data',d=>raw+=d);process.stdin.on('end',async()=>{try{
 const x=JSON.parse(raw),spec=x.spec,request=x.request||{},brief=S.normalizeTemplateContentBrief(request.brief||x.brief,true),slots=S.collectTemplateContentSlots(request.snapshot||spec),manifest=S.buildTemplateContentManifest(request.snapshot||spec),calls=[];
 const provider={isConfigured:()=>true,chatCompletion:async req=>{const d=JSON.parse(req.messages.find(m=>m.role==='user').content);calls.push({goal:d.conversionGoal,sections:d.pagePlan?.length});return JSON.stringify({heading:d.heading,ideas:(d.pagePlan?.find(p=>p.blockId===d.blockId)?.ideas||[]).slice(0,d.boxCount)});}};
 let result;
 if(x.mode==='outline')result={...await new LandingPageAiService(provider).generateTemplateOutline(slots,brief,manifest),telemetry:{calls}};
 else if(x.mode==='content'){
  const p={landingPage:{findFirst:async()=>({id:'cro-isolated-copy',organizationId:'cro-builder-org',templateId:'cro-template',status:'DRAFT'})},landingPageTemplate:{findFirst:async()=>({id:'cro-template',organizationId:null,isSystem:true,definition:spec})},landingPageMedia:{findMany:async()=>[]}};
  const svc=new LandingPagesService(p,{assertWithinLimit:async()=>{}},{},{},new LandingPageAiService({isConfigured:()=>false}),{});svc.listMedia=async()=>({items:[]});
  result=await svc.generateTemplateContent({id:'cro-builder-user',organizationId:'cro-builder-org'},'cro-isolated-copy',{...request,idempotencyKey:'cro-local-isolated'});
 }else if(x.mode==='images')result={images:(request.imageIds||[]).map(S.resolveTemplateCatalogImage).filter(Boolean)};
 else{
  const proposals=S.fallbackTemplateContent(slots,brief,manifest),plan=S.planTemplateContent(slots,brief,manifest),form=spec.blocks.find(b=>b.type==='LeadForm');
  const labels=['service','preferred_date'].map(name=>{const field=form.fields.find(f=>f.name===name),slot=slots.find(s=>s.blockId===form.id&&s.itemId===field.id&&s.field==='label');return proposals.find(p=>p.slotId===slot.id)?.text;});
  const ctas=slots.filter(s=>s.role==='cta'&&['form','submit'].includes(s.actionType)).map(s=>proposals.find(p=>p.slotId===s.id)?.text);
  const cd=spec.blocks.find(b=>b.type==='Countdown'),date=slots.find(s=>s.blockId===cd.id&&s.field==='endsAt'),stabilized=S.stabilizeTemplateVisualAndCountdownProposals(spec,slots,proposals,brief);
  const hero=slots.find(s=>s.blockType==='Hero'&&s.kind==='image'),copy=structuredClone(spec);copy.blocks.find(b=>b.id===hero.blockId).imageUrl='/uploads/yoga.jpg';
  const a={id:'brow',name:brief.productName,description:brief.description,price:900000,durationMinutes:60},b={id:'skin',name:'Chăm sóc da',description:'Chăm sóc da.'},facts=S.useTemplateServiceFacts(S.switchTemplateServiceBrief(brief,a),a);
  await new LandingPageAiService(provider).generateTemplateOutline(slots,brief,manifest);
  result={factsAliasCompatible:S.applyTemplateServiceFacts===S.useTemplateServiceFacts,labels,formKeys:form.fields.map(f=>f.name),ctas:[...new Set(ctas)],countdownNeedsPurpose:S.reviewTemplateContent(spec,slots,proposals,{brief}).some(i=>i.kind==='countdown-purpose'),datePreserved:stabilized.proposals.find(p=>p.slotId===date.id)?.text===cd.endsAt,boxes:plan.reduce((n,s)=>n+(s.boxes?.length||0),0),distinctRoles:new Set(plan.filter(p=>['Benefits','Features'].includes(p.blockType)).map(p=>p.purpose)).size,yogaMismatch:S.reviewTemplateContent(copy,S.collectTemplateContentSlots(copy),[{slotId:hero.id,status:'ready',source:'fallback',imageId:'yoga'}],{brief,images:[{id:'yoga',name:'Yoga thư giãn',url:'/uploads/yoga.jpg'}]}).some(i=>i.kind==='service-image-mismatch'),price:S.parseTemplateVnd(facts.price),duration:facts.description.includes('60 phút'),nextServicePrice:S.switchTemplateServiceBrief(facts,b).price,fullPageContext:calls.length>0&&calls.every(c=>c.goal==='consult'&&c.sections===15),multipleOutlineCalls:calls.length>1};
 }
 console.log('CRO_LOCAL_RESULT '+JSON.stringify(result));
}catch(e){console.error(e.stack);process.exitCode=1;}});
