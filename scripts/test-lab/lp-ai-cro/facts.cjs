module.exports=async({S,spec,brief,run,step})=>{
 const a={id:'brow',name:'Điêu khắc chân mày 5D',description:'Dịch vụ chân mày tại Sương Spa.',price:900000,durationMinutes:60},b={id:'skin',name:'Chăm sóc da',description:'Dịch vụ chăm sóc da tại Sương Spa.',price:500000,durationMinutes:40};
 await run('CRO-FACT01','Đổi dịch vụ không mang dữ kiện cũ',{from:a.id,to:b.id,oldPrice:'900000',oldOffer:'Ưu đãi cũ'},async()=>{
  const old={...brief,serviceId:a.id,price:'900000',originalPrice:'900000',offer:'Ưu đãi cũ',reviews:'Review chân mày',schedule:'2040-01-01T00:00:00Z',countdownPurpose:'Đợt cũ',countdownConfirmed:true,imageIds:['brow-photo']};
  const next=S.switchTemplateServiceBrief(old,b);
  await step('Dịch vụ mới chỉ nhận đúng dữ liệu mô tả',{}, {serviceId:'skin',description:b.description,price:'',offer:'',reviews:'',schedule:'',confirmed:false,images:[]},()=>({serviceId:next.serviceId,description:next.description,price:next.price,offer:next.offer,reviews:next.reviews,schedule:next.schedule,confirmed:next.countdownConfirmed,images:next.imageIds}));
 });
 await run('CRO-FACT02','Giữ bản đã chỉnh theo từng dịch vụ',{savedPrice:'750000',savedDescription:'Mô tả do chủ Spa đã chỉnh'},async()=>{
  const saved={...brief,serviceId:a.id,description:'Mô tả do chủ Spa đã chỉnh',price:'750000',imageIds:['approved-photo']},current={...brief,serviceId:b.id,productName:b.name};
  const restored=S.switchTemplateServiceBrief(current,a,saved);
  await step('Quay lại đúng nháp đã chỉnh',{}, {description:saved.description,price:'750000',images:['approved-photo']},()=>({description:restored.description,price:restored.price,images:restored.imageIds}));
  await step('Không tự nhận dữ kiện dịch vụ khác',{},saved,()=>S.useTemplateServiceFacts(saved,b));
  const custom={...brief,productName:'Massage riêng',description:'Mô tả dịch vụ tự nhập đã chỉnh.',serviceId:undefined};
  await step('Dịch vụ tự nhập không có ID vẫn khôi phục đúng nháp',{}, {name:'Massage riêng',description:custom.description},()=>{const back=S.switchTemplateServiceBrief(current,{id:'',name:'',description:''},custom);return {name:back.productName,description:back.description};});
 });
 await run('CRO-FACT03','Chủ Spa chọn dùng giá/thời lượng và FAQ trả lời dữ kiện',{price:900000,duration:60},async()=>{
  const chosen=S.switchTemplateServiceBrief(brief,a),confirmed=S.normalizeTemplateContentBrief(S.useTemplateServiceFacts(chosen,a)),sl=S.collectTemplateContentSlots(spec),p=S.fallbackTemplateContent(sl,confirmed);
  await step('Dữ kiện được dùng rõ ràng, không tạo giảm giá',{}, {price:900000,sale:'',duration:true},()=>({price:S.parseTemplateVnd(confirmed.price),sale:confirmed.salePrice||'',duration:confirmed.description.includes('Thời lượng dịch vụ theo danh mục: 60 phút.')}));
  await step('FAQ giá/thời gian dùng dữ kiện thay vì chỉ mời liên hệ',{},true,()=>p.some(q=>sl.find(s=>s.id===q.slotId)?.field==='answer'&&q.status==='ready'&&q.text?.includes('900.000')&&q.text.includes('60 phút')));
  const zero=S.useTemplateServiceFacts(chosen,{...a,price:0,durationMinutes:0});await step('Không biến giá 0 chưa rõ thành miễn phí',{}, {price:'',same:true},()=>({price:zero.price,same:zero.description===chosen.description}));
  const full={...chosen,description:'x'.repeat(2400)};
  await step('Không cắt mô tả thủ công khi không đủ chỗ thêm dữ kiện',{descriptionLength:2400},{rejected:true,unchanged:true},()=>{let rejected=false;try{S.useTemplateServiceFacts(full,a);}catch(e){rejected=/mô tả/i.test(e.message);}return {rejected,unchanged:full.description.length===2400};});
 });
};
