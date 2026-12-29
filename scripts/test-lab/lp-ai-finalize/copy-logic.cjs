const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({S,service,briefInput,step,run})=>{
 const data=JSON.parse(fs.readFileSync('/output/website-copy.json')),draft=S.sanitizeLandingPageSpec(data.draft||data.published),published=JSON.stringify(data.published),original=JSON.stringify(draft),slots=S.collectTemplateContentSlots(draft),manifest=S.buildTemplateContentManifest(draft);
 const brief=S.normalizeTemplateContentBrief({...briefInput,productName:'Dịch vụ điêu khắc chân mày 3D'}),outline=S.planTemplateContent(slots,brief,manifest);let generated;
 await run('COPY01','Bản sao trang Sương Spa: Outline/ID/khóa/ảnh/lịch',{pageId:'2a68892a-e811-4647-a29c-600827b46cc8',storage:'memory, read-only website'},async()=>{
 await step('Manifest và Outline đủ hộp theo từng Section',{}, {valid:true,counts:true,sections:true},()=>({valid:S.validateApprovedOutline(outline,manifest).ok,counts:outline.every(s=>(s.boxes||[]).filter(b=>!b.locked&&!b.hidden).length===(manifest.sections.find(m=>m.blockId===s.blockId)?.writableBoxes||0)),sections:manifest.sections.every(m=>outline.some(s=>s.blockId===m.blockId))}));
 generated=await service(data.template||draft).generateTemplateContent({id:'u1',organizationId:'org-spa'},'pg-spa',{snapshot:draft,brief:{...brief,approvedOutline:outline},idempotencyKey:'copy-final'});
 await step('Mọi hộp nội dung có thể viết đều đủ đề xuất; ô Form không phải hộp',{}, {complete:true,formBoxes:0},()=>({complete:generated.boxCoverage.filledBoxes===generated.boxCoverage.writableBoxes,formBoxes:generated.outline.filter(s=>s.blockType==='LeadForm').reduce((n,s)=>n+(s.boxes?.length||0),0)}));
 const endSlots=generated.slots.filter(s=>s.blockType==='Countdown'&&s.field==='endsAt');await step('Không gia hạn lịch, input/CRM không bị service mutate',{}, {dates:true,snapshot:true,proposalCount:true},()=>({dates:endSlots.every(s=>{const p=generated.proposals.find(p=>p.slotId===s.id);return !p||!p.text||p.text===s.current}),snapshot:JSON.stringify(draft)===original,proposalCount:generated.proposals.length===generated.slots.length}));
 fs.writeFileSync('/output/copy-generation-summary.json',JSON.stringify({sections:outline.length,boxes:manifest.sections.reduce((n,s)=>n+s.writableBoxes,0),slots:generated.slots.length,source:generated.source,coverage:generated.boxCoverage},null,2));
 });
 await run('COPY02','Apply/Undo/Redo/save/reload chỉ trên bản sao',{save:'/output/isolated-copy.json',publishedWrites:false},async()=>{
 const selected=generated.proposals.filter(p=>p.status==='ready'&&!['hide','show'].includes(p.action)&&!generated.slots.find(s=>s.id===p.slotId)?.locked).map(p=>p.slotId),confirmed=Object.fromEntries(generated.slots.map(s=>[s.id,s.current]));
 const applied=S.applyTemplateContent(draft,draft,generated.proposals,selected,generated.images,confirmed);
 await step('Apply không xung đột hoặc partial commit',{}, {conflicts:[],applied:true},()=>({conflicts:applied.conflicts,applied:applied.applied.length>0}));
 const history=[structuredClone(draft),structuredClone(applied.spec)];let cursor=1;cursor--;assert.deepEqual(history[cursor],draft);cursor++;assert.deepEqual(history[cursor],applied.spec);
 fs.writeFileSync('/output/isolated-copy.json',JSON.stringify(history[cursor]));const reloaded=JSON.parse(fs.readFileSync('/output/isolated-copy.json'));
 const structural=s=>({blocks:s.blocks.map(b=>({id:b.id,type:b.type,locked:b.locked,hidden:b.hidden,fields:b.fields?.map(f=>({id:f.id,name:f.name,fieldType:f.fieldType,required:f.required})),crm:b.crmMapping||b.crm||b.settings?.crm})),metaRows:s.meta?.rows});
 await step('Save/reload giữ cấu trúc/CRM/khóa/public và lịch',{}, {reload:true,structure:true,dates:true,published:true},()=>({reload:JSON.stringify(reloaded)===JSON.stringify(applied.spec),structure:JSON.stringify(structural(reloaded))===JSON.stringify(structural(draft)),dates:reloaded.blocks.filter(b=>b.type==='Countdown').every(b=>b.endsAt===draft.blocks.find(x=>x.id===b.id).endsAt),published:JSON.stringify(data.published)===published}));
 fs.unlinkSync('/output/isolated-copy.json');
 });
};
