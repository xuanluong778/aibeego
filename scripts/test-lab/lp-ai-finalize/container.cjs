const fs=require('node:fs'),assert=require('node:assert/strict');
const M=require('../lp-ai-sidebar/mc-container.cjs');
const gate=process.argv.at(-1);
const briefInput={brandName:'Sương Spa',productName:'Điêu khắc chân mày',description:'Dịch vụ điêu khắc chân mày tại Sương Spa.',targetCustomer:'Người mong muốn dáng mày hài hòa.',goal:'consult',imageIds:[]};
async function main(){
 await M.compileBackendBundles();
 if(gate.endsWith('ui')){const spec=gate==='viewport-ui'?JSON.parse(fs.readFileSync('/output/website-copy.json')).draft:M.makeCrossIndustrySeoTemplate('2020-01-15T13:00:00.000Z');await M.buildUi(spec);return;}
 const S=require('/output/shared.cjs'),{LandingPageAiService}=require('/output/lp-ai-service.cjs'),{LandingPagesService}=require('/output/lp-service.cjs');
 const brief=S.normalizeTemplateContentBrief(briefInput);let cid;
 const emit=e=>console.log('FINAL_EVENT '+JSON.stringify({caseId:cid,...e}));
 const step=async(title,input,expected,fn)=>{let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}};
 const run=async(id,title,input,fn)=>{cid=id;emit({type:'case-start',id,title,input,layer:'Actual shared + LandingPageAiService + LandingPagesService; isolated network=none; fixture Prisma/provider'});try{await fn();emit({type:'case-end',status:'PASS'})}catch(e){emit({type:'case-end',status:'FAILED',error:e.stack});throw e}};
 const service=(spec,provider={isConfigured:()=>false})=>{const ai=new LandingPageAiService(provider),p={landingPage:{findFirst:async()=>({id:'pg-spa',organizationId:'org-spa',status:'DRAFT',templateId:'tpl-seo'})},landingPageTemplate:{findFirst:async()=>({id:'tpl-seo',isSystem:true,organizationId:null,definition:spec})},landingPageMedia:{findMany:async()=>[]}};const svc=new LandingPagesService(p,{assertWithinLimit:async()=>{}},{},{},ai,{});svc.listMedia=async()=>({items:[]});return svc};
 const gen=(spec,b=briefInput)=>service(spec).generateTemplateContent({id:'u1',organizationId:'org-spa'},'pg-spa',{snapshot:spec,brief:b,idempotencyKey:'final-'+Math.random()});
 const stabilise=(spec,b=brief)=>{const slots=S.collectTemplateContentSlots(spec),manifest=S.buildTemplateContentManifest(spec);return {slots,...S.stabilizeTemplateVisualAndCountdownProposals(spec,slots,S.fallbackTemplateContent(slots,b,manifest),b)}};
 if(gate==='p0'){
 await run('DATE01','Giữ lịch active/expired/empty; không gia hạn hoặc ẩn',{dates:['2040-01-15T13:00:00.000Z','2020-01-15T13:00:00.000Z','']},async()=>{
 for(const date of ['2040-01-15T13:00:00.000Z','2020-01-15T13:00:00.000Z','']){const spec=M.makeCrossIndustrySeoTemplate(date),r=stabilise(spec),slot=r.slots.find(s=>s.blockId==='cd-1'&&s.field==='endsAt'),p=r.proposals.find(p=>p.slotId===slot.id);await step('Lịch không bị tự thay',{date},{date,status:date?'unchanged':'missing',hidden:false},()=>({date:p.text,status:p.status,hidden:r.proposals.some(p=>p.slotId.startsWith('cd-1')&&p.action==='hide'&&p.status==='ready')}));}
 });
 await run('DATE02','Sanitizer và Apply atomic, calendar VN',{invalid:['','khuyến mãi 3 ngày','2040-02-30T13:00:00Z']},async()=>{
 for(const date of ['','khuyến mãi 3 ngày','2040-02-30T13:00:00Z'])await step('Không tạo deadline thay thế',{date},'',()=>S.sanitizeLandingPageSpec(M.makeCrossIndustrySeoTemplate(date)).blocks.find(b=>b.id==='cd-1').endsAt);
 const spec=M.makeCrossIndustrySeoTemplate(),slots=S.collectTemplateContentSlots(spec),ends=slots.find(s=>s.blockId==='cd-1'&&s.field==='endsAt'),head=slots.find(s=>s.blockId==='hero-1'&&s.field==='headline');
 const result=S.applyTemplateContent(spec,spec,[{slotId:head.id,status:'ready',text:'Đã thay'},{slotId:ends.id,status:'ready',text:'2040-02-30T13:00:00Z'}],[head.id,ends.id],[]);
 await step('Sai lịch không ghi một phần',{ids:[head.id,ends.id]},{unchanged:true,applied:0,conflict:true},()=>({unchanged:JSON.stringify(result.spec)===JSON.stringify(spec),applied:result.applied.length,conflict:result.conflicts.includes(ends.id)}));
 const iso=S.templateScheduleToIso('2040-01-15T20:00');await step('20h VN lưu UTC',{},'2040-01-15T13:00:00.000Z',()=>iso);
 const offer=M.makeCrossIndustrySeoTemplate('2020-01-15T13:00:00Z');offer.blocks.find(b=>b.id==='cd-1').clockMode='offer';const r=stabilise(offer);await step('Offer giữ lịch cũ',{},true,()=>r.proposals.find(p=>p.slotId===ends.id).text==='2020-01-15T13:00:00Z');
 });
 await run('DATE03','API service không tự gia hạn; lịch xác nhận được dùng',{old:'2020-01-15T13:00:00.000Z',new:'2040-01-15T13:00:00.000Z'},async()=>{
 const spec=M.makeCrossIndustrySeoTemplate('2020-01-15T13:00:00.000Z'),hash=JSON.stringify(spec);const old=await gen(spec),fresh=await gen(spec,{...briefInput,schedule:'2040-01-15T13:00:00.000Z'});const id=old.slots.find(s=>s.blockId==='cd-1'&&s.field==='endsAt').id;
 await step('Không đổi snapshot hoặc lịch cũ',{}, {old:'2020-01-15T13:00:00.000Z',new:'2040-01-15T13:00:00.000Z',preserved:true},()=>({old:old.proposals.find(p=>p.slotId===id).text,new:fresh.proposals.find(p=>p.slotId===id).text,preserved:JSON.stringify(spec)===hash}));
 });
 await run('CRO01','Fallback Spa không tự thêm cam kết',{brief:briefInput},async()=>{
 const spec=M.makeCrossIndustrySeoTemplate(),r=await gen(spec),outline=S.planTemplateContent(r.slots,brief,S.buildTemplateContentManifest(spec));
 const forbidden=/1\s*[: -]\s*1|phác thảo|phản hồi nhanh|liên hệ sớm|bảo mật|không làm phiền|không phát sinh phụ phí|qua Zalo|giữ khung giờ|quy trình chu đáo/i;
 await step('Đề xuất và Outline không mang lời hứa ngầm',{}, {bad:[],ready:true},()=>({bad:[...r.proposals.filter(p=>p.status==='ready').map(p=>p.text||''),...outline.flatMap(p=>[p.question,...(p.boxes||[]).map(b=>b.idea)])].filter(t=>forbidden.test(t)),ready:r.proposals.filter(p=>p.status==='ready'&&p.text).length>12}));
 for(const field of ['description','targetCustomer']){const input={field,businessType:'spa',brandName:'Sương Spa',productService:briefInput.productName,targetCustomer:briefInput.targetCustomer,uspBenefits:'',painPoint:''};const opts=S.fallbackLandingPageBriefSuggestions(input);await step('Gợi ý brief không tự tạo chứng cứ',{field},true,()=>{S.validateLandingPageBriefSuggestions({options:opts},input);return true});}
 });
 await run('CRO02','Cam kết xác nhận và phủ định',{positive:'Tư vấn 1:1 qua Zalo, không phát sinh phụ phí ẩn.'},async()=>{
 const spec=M.makeCrossIndustrySeoTemplate(),slot=S.collectTemplateContentSlots(spec).find(s=>s.blockId==='hero-1'&&s.field==='subheadline');const text='Tư vấn 1:1 qua Zalo, không phát sinh phụ phí ẩn.';
 await step('Chỉ dữ kiện xác nhận được dùng',{}, {unconfirmed:false,confirmed:true,negated:false},()=>({unconfirmed:S.isGroundedTemplateText(text,brief,slot),confirmed:S.isGroundedTemplateText(text,{...brief,offer:text},slot),negated:S.isGroundedTemplateText('Tư vấn 1:1 qua Zalo',{...brief,description:'Không tư vấn 1:1 qua Zalo.'},slot)}));
 const r=await gen(spec,{...briefInput,offer:text});await step('Offer thật còn trong nội dung',{},true,()=>r.proposals.some(p=>p.status==='ready'&&p.text?.includes(text)));
 });
 await run('CRO03','Giữ guard số/claim/CTA và khóa',{claims:['Hiệu quả 100%','Chỉ 10 suất','Chứng nhận FDA','Không đau 100%','Phác thảo dáng mày']},async()=>{
 const spec=M.makeCrossIndustrySeoTemplate(),slots=S.collectTemplateContentSlots(spec),slot=slots.find(s=>s.blockId==='hero-1'&&s.field==='subheadline');
 await step('Claim chưa xác nhận bị chặn',{},[false,false,false,false,false],()=>['Hiệu quả 100%','Chỉ 10 suất','Chứng nhận FDA','Không đau 100%','Phác thảo dáng mày'].map(t=>S.isGroundedTemplateText(t,brief,slot)));
 const cta=slots.find(s=>s.role==='cta');await step('CTA khớp action',{}, {canonical:true,invented:false},()=>({canonical:S.isGroundedTemplateText(S.templateContentActionLabel(cta,brief),brief,cta),invented:S.isGroundedTemplateText('Mua ngay nhận quà',brief,cta)}));
 const locked=structuredClone(spec);locked.blocks.find(b=>b.id==='hero-1').locked=true;const apply=S.applyTemplateContent(locked,spec,[{slotId:slot.id,status:'ready',text:'Thay đổi'}],[slot.id],[]);await step('Không ghi khối khóa',{},true,()=>apply.applied.length===0&&JSON.stringify(apply.spec)===JSON.stringify(locked));
 });
 }else if(gate==='copy')await require('./copy-logic.cjs')({S,service,briefInput,step,run});
 else await require('./outline-logic.cjs')({S,M,LandingPageAiService,LandingPagesService,service,gen,brief,briefInput,step,run});
}
main().catch(e=>{console.error(e.stack);process.exitCode=1});
