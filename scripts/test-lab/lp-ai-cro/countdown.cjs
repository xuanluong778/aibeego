module.exports=async({S,spec,brief,run,step})=>{
 const cd=spec.blocks.find(b=>b.type==='Countdown'),slots=S.collectTemplateContentSlots(spec),date=slots.find(s=>s.blockId===cd.id&&s.field==='endsAt');
 const copy=()=>{const s=structuredClone(spec);s.blocks.find(b=>b.id===cd.id).endsAt='2040-01-01T00:00:00+07:00';return s;};
 await run('CRO-DATE01','Ngày hợp lệ chưa đủ xác nhận mục đích',{endsAt:'2040-01-01T00:00:00+07:00',purpose:''},async()=>{
  const s=copy();await step('Có review mục đích',{},true,()=>S.reviewTemplateContent(s,S.collectTemplateContentSlots(s),[],{brief}).some(x=>x.kind==='countdown-purpose'&&x.blockId===cd.id));
  const b=S.normalizeTemplateContentBrief({...brief,countdownPurpose:'Đợt nhận yêu cầu tư vấn tháng này',countdownConfirmed:true,schedule:'2040-01-01T00:00:00+07:00'});
  await step('Đủ mục đích, xác nhận và lịch khớp',{},false,()=>S.reviewTemplateContent(s,S.collectTemplateContentSlots(s),[],{brief:b}).some(x=>x.kind==='countdown-purpose'));
 });
 await run('CRO-DATE02','Không gia hạn và không tự xác nhận',{dates:['2020-01-01T00:00:00Z','', '2040-01-01T00:00:00Z']},async()=>{
  for(const endsAt of ['2020-01-01T00:00:00Z','','2040-01-01T00:00:00Z']){const s=copy();s.blocks.find(b=>b.id===cd.id).endsAt=endsAt;const ss=S.collectTemplateContentSlots(s),p=S.fallbackTemplateContent(ss,brief),r=S.stabilizeTemplateVisualAndCountdownProposals(s,ss,p,brief);await step('Lịch gốc được giữ',{endsAt},endsAt,()=>r.proposals.find(p=>p.slotId===date.id)?.text);}
  const b=S.normalizeTemplateContentBrief({...brief,countdownPurpose:'Có hạn',countdownConfirmed:false});await step('Không nâng xác nhận false thành true',{},false,()=>b.countdownConfirmed);
 });
 await run('CRO-DATE03','Offer/ẩn không bị buộc xác nhận timer và dữ liệu lỗi bị chặn',{clockMode:'offer',invalid:'2040-02-30T00:00:00Z'},async()=>{
  const s=copy();s.blocks.find(b=>b.id===cd.id).clockMode='offer';await step('Chỉ hiện offer không có review timer',{},false,()=>S.reviewTemplateContent(s,S.collectTemplateContentSlots(s),[],{brief}).some(x=>x.kind==='countdown-purpose'));
  const hidden=copy();hidden.blocks.find(b=>b.id===cd.id).hidden=true;await step('Khối ẩn không báo timer',{},false,()=>S.reviewTemplateContent(hidden,S.collectTemplateContentSlots(hidden),[],{brief}).some(x=>x.kind==='countdown-purpose'));
  await step('Ngày không tồn tại không thành lịch thật',{},false,()=>S.isTemplateScheduleIso('2040-02-30T00:00:00Z'));
 });
};
