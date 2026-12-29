module.exports=async({S,spec,brief,run,step})=>{
 const slots=S.collectTemplateContentSlots(spec);
 await run('CRO-CTA01','Consult Spa cùng kỳ vọng hành động',{goal:'consult',target:'#lead-form'},async()=>{
  const targets=slots.filter(s=>s.role==='cta'&&['form','submit'].includes(s.actionType));
  await step('Tất cả nút Form/submit gửi yêu cầu',{},true,()=>targets.length>=5&&targets.every(s=>S.templateContentActionLabel(s,brief)==='Gửi yêu cầu tư vấn'));
  const p=S.fallbackTemplateContent(slots,brief),ap=S.applyTemplateContent(spec,spec,p,p.filter(x=>x.status==='ready').map(x=>x.slotId),[]);
  await step('URL và schema không bị đổi',{},spec.blocks.filter(b=>b.ctaUrl!==undefined).map(b=>[b.id,b.ctaUrl]),()=>ap.spec.blocks.filter(b=>b.ctaUrl!==undefined).map(b=>[b.id,b.ctaUrl]));
 });
 await run('CRO-CTA02','Booking là yêu cầu, kênh khác giữ action',{goals:['booking','consult'],actions:['phone','email','zalo','checkout']},async()=>{
  const slot=slots.find(s=>s.role==='cta'&&s.actionType==='form');
  await step('Booking không nói đã xác nhận',{},'Gửi nhu cầu đặt lịch',()=>S.templateContentActionLabel(slot,{...brief,goal:'booking'}));
  await step('Các kênh giữ nhãn hợp đồng',{},['Gọi để trao đổi','Gửi email','Trao đổi qua Zalo','Tiếp tục thanh toán'],()=>['phone','email','zalo','checkout'].map(actionType=>S.templateContentActionLabel({...slot,actionType},brief)));
  await step('Course kế thừa',{},'Nhận tư vấn khóa học',()=>S.templateContentActionLabel(slot,{...brief,productName:'Khóa học SEO',description:'Đào tạo SEO'}));
 });
 await run('CRO-CTA03','Guard và review giữ chỗ sai kỳ vọng',{label:'Giữ lịch tư vấn riêng'},async()=>{
  const slot=slots.find(s=>s.role==='cta'&&s.actionType==='form');
  await step('Không cho canonical sai kỳ vọng',{},false,()=>S.isGroundedTemplateText('Giữ lịch tư vấn riêng',brief,slot));
  const p=S.fallbackTemplateContent(slots,brief),success=p.find(p=>p.slotId===slots.find(s=>s.blockType==='LeadForm'&&s.field==='successMessage').id);
  await step('Success chỉ xác nhận tiếp nhận',{},true,()=>!!success?.text&&!/đã giữ|đã xác nhận lịch|chắc chắn|ngay lập tức/i.test(success.text));
  const issues=S.reviewTemplateContent(spec,slots,[],{brief});
  await step('Review nhận diện CTA cần sửa',{},true,()=>issues.some(x=>x.kind==='cta-expectation'));
 });
};
