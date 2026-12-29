module.exports=async({S,spec,brief,run,step})=>{
 const slots=S.collectTemplateContentSlots(spec),base=S.fallbackTemplateContent(slots,brief),hero=slots.find(s=>s.blockType==='Hero'&&s.kind==='image');
 await run('CRO-MEDIA01','Ảnh mẫu Spa tổng quát không thành ảnh chân mày',{original:'spa-01.webp + spa-02.webp + spa-03.webp'},async()=>{
  const before=JSON.stringify(spec),r=S.stabilizeTemplateVisualAndCountdownProposals(spec,slots,base,brief);
  await step('Có đề xuất đúng chủ đề, không ghi trang gốc',{}, {brow:true,unchanged:true,illustration:true},()=>({brow:r.proposals.find(p=>p.slotId===hero.id).imageId==='catalog:spa:brow-hero',unchanged:before===JSON.stringify(spec),illustration:r.proposals.filter(p=>slots.find(s=>s.id===p.slotId)?.role==='alt'&&p.status==='ready').some(p=>p.text==='Hình minh họa chủ đề chân mày')}));
 });
 await run('CRO-MEDIA02','Ưu tiên ảnh phù hợp đã chọn và giữ khóa',{images:['yoga','brow'],locked:hero.id},async()=>{
  const images=[{id:'yoga',name:'Yoga thư giãn',url:'/uploads/yoga.jpg'},{id:'brow',name:'Chân mày - ảnh được Spa cung cấp',url:'/uploads/brow.jpg'}],b={...brief,imageIds:['yoga','brow']};
  const r=S.stabilizeTemplateVisualAndCountdownProposals(spec,slots,S.fallbackTemplateContent(slots,b),b,Date.now(),images);
  await step('Không chọn yoga khi có ảnh chân mày',{},'brow',()=>r.proposals.find(p=>p.slotId===hero.id).imageId);
  const locked=structuredClone(spec);locked.meta={...locked.meta,elementLocked:{...locked.meta?.elementLocked,[hero.elementId]:true}};const sl=S.collectTemplateContentSlots(locked),p=S.fallbackTemplateContent(sl,b),q=S.stabilizeTemplateVisualAndCountdownProposals(locked,sl,p,b,Date.now(),images);
  await step('Không ghi đè ảnh khóa',{},true,()=>q.proposals.find(x=>x.slotId===hero.id).status==='missing'&&!q.proposals.find(x=>x.slotId===hero.id).imageId);
 });
 await run('CRO-MEDIA03','Review ảnh lệch chủ đề và ảnh không biết',{selected:'yoga / unknown'},async()=>{
  for(const [name,url,kind]of[['Yoga thư giãn','/uploads/yoga.jpg','service-image-mismatch'],['Ảnh mới','/uploads/unknown.jpg','unverified-image']]){
   const copy=structuredClone(spec);copy.blocks.find(b=>b.id===hero.blockId).imageUrl=url;const image={id:'selected',name,url},p={slotId:hero.id,status:'ready',source:'fallback',imageId:image.id};
   await step('Không tự chứng nhận '+name,{},true,()=>S.reviewTemplateContent(copy,S.collectTemplateContentSlots(copy),[p],{brief,images:[image]}).some(x=>x.blockId===hero.blockId&&x.kind===kind));
   if(kind==='unverified-image')await step('Không nhân đôi cùng một cảnh báo ảnh', {url,name},1,()=>S.reviewTemplateContent(copy,S.collectTemplateContentSlots(copy),[p],{brief,images:[image]}).filter(x=>x.kind===kind&&x.slotIds.includes(hero.id)).length);
  }
 });
};
