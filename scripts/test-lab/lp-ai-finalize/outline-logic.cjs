module.exports=async({S,M,LandingPageAiService,gen,brief,briefInput,step,run})=>{
 const spec=M.makeCrossIndustrySeoTemplate();
 const items=(prefix,n)=>Array.from({length:n},(_,i)=>({id:prefix+i,title:'Nội dung mẫu',description:'Mô tả mẫu'}));
 spec.blocks.push({id:'features-extra',type:'Features',enabled:true,headline:'Đặc điểm',items:items('f',2)},{id:'process-extra',type:'Process',enabled:true,headline:'Quy trình',items:items('p',4)});
 const slots=S.collectTemplateContentSlots(spec),manifest=S.buildTemplateContentManifest(spec),base=S.planTemplateContent(slots,brief,manifest);
 const eligible=base.filter(s=>{const m=manifest.sections.find(m=>m.blockId===s.blockId);return m&&!m.hidden&&!m.locked&&!['SEO','Header','Footer'].includes(s.blockType)&&slots.some(x=>x.blockId===s.blockId&&!x.locked&&x.kind==='text')});
 const ideas=['Phong cách bạn yêu thích','Đường nét bạn mong muốn','Màu sắc bạn quan tâm','Câu hỏi của riêng bạn','Mong muốn về trải nghiệm'];
 let calls=[],active=0,maxActive=0;
 const provider=(mode='valid')=>({isConfigured:()=>true,chatCompletion:async req=>{const data=JSON.parse(req.messages.find(m=>m.role==='user').content);calls.push({data,timeout:req.timeoutMs});active++;maxActive=Math.max(maxActive,active);await new Promise(r=>setTimeout(r,5));active--;if(mode==='failure'&&data.blockId==='process-extra')throw Error('fixture timeout');const out={heading:`Tìm hiểu ${data.facts.productName}`,ideas:ideas.slice(0,data.boxCount)};if(mode==='duplicate'&&data.blockId==='benefits-1')out.ideas=Array(data.boxCount).fill(ideas[0]);if(mode==='extra'&&data.blockId==='benefits-1')out.ideas.push('Ý không thuộc hộp');return JSON.stringify(out)}});
 await run('OUT01','AI nhận mọi Section phù hợp, IDs và số hộp ổn định',{eligible:eligible.map(s=>s.blockId)},async()=>{
 calls=[];maxActive=0;const r=await new LandingPageAiService(provider()).generateTemplateOutline(slots,brief,manifest);
 await step('Mọi phần được gọi đúng boxCount, không fanout quá hai',{}, {all:true,counts:true,bounded:true,ids:true,primaryRefined:true,secondaryRefined:true},()=>({all:JSON.stringify(calls.map(c=>c.data.blockId).sort())===JSON.stringify(eligible.map(s=>s.blockId).sort()),counts:calls.every(c=>c.data.boxCount===(manifest.sections.find(s=>s.blockId===c.data.blockId)?.writableBoxes||0)),bounded:maxActive<=2&&calls.every(c=>c.timeout<=20000),ids:JSON.stringify(r.outline.map(s=>[s.blockId,s.boxes?.map(b=>b.boxId)]))===JSON.stringify(base.map(s=>[s.blockId,s.boxes?.map(b=>b.boxId)])),primaryRefined:r.outline.find(s=>s.blockId==='benefits-1').question.startsWith('Tìm hiểu'),secondaryRefined:r.outline.find(s=>s.blockId==='features-extra').question.startsWith('Tìm hiểu')}));
 });
 await run('OUT02','Sai count/trùng/timeout chỉ fallback phần lỗi',{modes:['failure','extra','duplicate']},async()=>{
 for(const mode of ['failure','extra','duplicate']){calls=[];const r=await new LandingPageAiService(provider(mode)).generateTemplateOutline(slots,brief,manifest),bad=mode==='failure'?'process-extra':'benefits-1';await step('Fallback đúng phần '+mode,{bad}, {complete:true,fallback:true,mixed:true,warning:true},()=>({complete:r.outline.length===base.length,fallback:JSON.stringify(r.outline.find(s=>s.blockId===bad))===JSON.stringify(base.find(s=>s.blockId===bad)),mixed:r.source==='mixed',warning:!!r.warning}));}
 });
 await run('OUT03','Outline duyệt kiểm chặt ID/count/flags/stale',{secondary:'features-extra'},async()=>{
 const checks=[];const mutate=fn=>{const x=structuredClone(base);fn(x);return S.validateApprovedOutline(x,manifest).ok};
 checks.push(mutate(x=>x.find(s=>s.blockId==='features-extra').boxes[0].boxId='foreign'));
 checks.push(mutate(x=>x.find(s=>s.blockId==='features-extra').boxes[1].boxId=x.find(s=>s.blockId==='features-extra').boxes[0].boxId));
 checks.push(mutate(x=>x.find(s=>s.blockId==='features-extra').question=''));
 checks.push(mutate(x=>x.find(s=>s.blockId==='features-extra').boxes.pop()));
 checks.push(mutate(x=>x.find(s=>s.blockId==='features-extra').boxes[0].locked=true));
 checks.push(mutate(x=>x.find(s=>s.blockId==='features-extra').structureFingerprint='stale'));
 checks.push(mutate(x=>x.push(structuredClone(x[1]))));
 await step('Từ chối ID lạ/trùng/thiếu/flag giả/stale',{},[false,false,false,false,false,false,false],()=>checks);
 await step('Baseline đúng được duyệt',{},true,()=>S.validateApprovedOutline(base,manifest).ok);
 });
 await run('OUT04','Ý của Section phụ được dùng vào nội dung, giữ khóa/ẩn',{provider:'unavailable'},async()=>{
 const approved=structuredClone(base),s=approved.find(s=>s.blockId==='features-extra');s.question='Phong cách hài hòa cùng Sương Spa';s.boxes[0].idea='Đường nét bạn yêu thích';
 const b={...briefInput,approvedOutline:approved},r=await gen(spec,b);await step('Heading/ý phụ không bị Outline chính ghi đè',{}, {heading:s.question,idea:s.boxes[0].idea,all:true},()=>({heading:r.outline.find(x=>x.blockId===s.blockId).question,idea:r.outline.find(x=>x.blockId===s.blockId).boxes[0].idea,all:r.outline.length===base.length}));
 const protectedSpec=structuredClone(spec);protectedSpec.blocks.find(b=>b.id==='features-extra').locked=true;protectedSpec.blocks.find(b=>b.id==='process-extra').hidden=true;const sl=S.collectTemplateContentSlots(protectedSpec),mf=S.buildTemplateContentManifest(protectedSpec);calls=[];const p=await new LandingPageAiService(provider()).generateTemplateOutline(sl,brief,mf);await step('Không gọi provider/viết vào khóa ẩn',{}, {called:false,locked:true},()=>({called:calls.some(c=>['features-extra','process-extra'].includes(c.data.blockId)),locked:p.outline.filter(s=>s.blockId==='features-extra').every(s=>s.boxes.every(b=>b.locked&&!b.idea))}));
 });
};
