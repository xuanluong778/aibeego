module.exports=async({S,spec,brief,run,step})=>{
 const slots=S.collectTemplateContentSlots(spec),manifest=S.buildTemplateContentManifest(spec);
 await run('CRO-OUT01','Phân vai Benefits và hai Features',{boxes:21,service:brief.productName},async()=>{
  const plan=S.planTemplateContent(slots,brief,manifest),a=plan.find(p=>p.blockType==='Benefits'),features=plan.filter(p=>p.blockType==='Features');
  await step('Ba nhóm không dùng chung bộ ý',{}, {boxes:21,shared:[],distinctPurposes:3},()=>({boxes:plan.reduce((n,p)=>n+(p.boxes?.length||0),0),shared:a.boxes.map(b=>b.idea).filter(i=>features.flatMap(p=>p.boxes.map(b=>b.idea)).includes(i)),distinctPurposes:new Set([a,...features].map(p=>p.purpose)).size}));
  await step('Process nêu đúng loại quy trình',{},true,()=>/gửi yêu cầu|tiếp nhận/i.test(plan.find(p=>p.blockType==='Process').purpose));
 });
 await run('CRO-OUT02','Provider nhận kế hoạch toàn trang',{provider:'deterministic fixture',externalNetwork:false},async()=>{
  const {LandingPageAiService}=require('/output/lp-ai-service.cjs');const calls=[];const provider={isConfigured:()=>true,chatCompletion:async req=>{const d=JSON.parse(req.messages.find(m=>m.role==='user').content);calls.push(d);return JSON.stringify({heading:d.heading,ideas:(d.pagePlan?.find(x=>x.blockId===d.blockId)?.ideas||[]).slice(0,d.boxCount)});}};
  await new LandingPageAiService(provider).generateTemplateOutline(slots,brief,manifest);
  await step('Mỗi request thấy mục tiêu và vai trò các Section',{},true,()=>calls.length>0&&calls.every(d=>d.conversionGoal==='consult'&&d.pagePlan.length===15&&d.pagePlan.some(p=>p.blockType==='Benefits')&&d.pagePlan.filter(p=>p.blockType==='Features').length===2));
 });
 await run('CRO-OUT03','Giữ Outline duyệt và review đoạn lặp',{approved:'Benefits heading + first idea'},async()=>{
  const approved=S.planTemplateContent(slots,brief,manifest);approved.find(p=>p.blockType==='Benefits').question='Bạn mong muốn dáng mày thế nào?';const first=approved.find(p=>p.blockType==='Benefits').boxes[0];first.idea='Phong cách tôi đã chọn';const result=S.planTemplateContent(slots,{...brief,approvedOutline:approved},manifest);
  await step('Giữ ID và ý đã duyệt',{}, {valid:true,same:true},()=>({valid:S.validateApprovedOutline(result,manifest).ok,same:JSON.stringify(result.map(p=>[p.blockId,p.boxes?.map(b=>[b.boxId,b.idea])]))===JSON.stringify(approved.map(p=>[p.blockId,p.boxes?.map(b=>[b.boxId,b.idea])]))}));
  const copy=structuredClone(spec),paragraph='Chia sẻ những điều bạn quan tâm về dịch vụ và các câu hỏi muốn trao đổi với Spa trước khi lựa chọn. Nội dung tư vấn cần dựa trên thông tin của dịch vụ đang chọn và mong muốn thực tế của bạn.';copy.blocks.find(b=>b.type==='Benefits').items[0].description=paragraph;copy.blocks.find(b=>b.type==='Features').items[0].description=paragraph;const before=JSON.stringify(copy);
  await step('Báo đoạn lặp, không tự sửa trang',{}, {flagged:true,unchanged:true},()=>({flagged:S.reviewTemplateContent(copy,S.collectTemplateContentSlots(copy),[],{brief}).some(x=>x.kind==='repeated-content'),unchanged:before===JSON.stringify(copy)}));
 });
};
