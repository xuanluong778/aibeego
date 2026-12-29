module.exports=async({S,spec,brief,run,step})=>{
 const form=spec.blocks.find(b=>b.type==='LeadForm');const fresh=()=>structuredClone(spec);
 await run('CRO-FORM01','Dịch vụ và thời gian đúng nghĩa',{fields:['name','phone','service','preferred_date']},async()=>{
  const before=JSON.stringify(spec),slots=S.collectTemplateContentSlots(spec),p=S.fallbackTemplateContent(slots,brief,S.buildTemplateContentManifest(spec));
  const label=name=>p.find(x=>x.slotId===slots.find(s=>s.collection==='fields'&&s.inputName===name&&s.field==='label').id)?.text;
  await step('Nhãn ngắn, phân biệt theo key',{},['Họ và tên','Số điện thoại','Dịch vụ quan tâm','Thời gian mong muốn'],()=>['name','phone','service','preferred_date'].map(label));
  const ids=p.filter(x=>x.status==='ready').map(x=>x.slotId),ap=S.applyTemplateContent(spec,spec,p,ids,[]);
  await step('Giữ nguyên contract Form',{}, {fields:form.fields.map(({id,name,required,fieldType})=>({id,name,required,fieldType})),snapshotUnchanged:true},()=>({fields:ap.spec.blocks.find(b=>b.type==='LeadForm').fields.map(({id,name,required,fieldType})=>({id,name,required,fieldType})),snapshotUnchanged:before===JSON.stringify(spec)}));
 });
 await run('CRO-FORM02','Field lạ/field khóa không bị đoán sai',{name:'custom_name_of_interest',label:'Mã giới thiệu'},async()=>{
  const copy=fresh(),f=copy.blocks.find(b=>b.type==='LeadForm');f.fields.push({id:'custom-code',name:'custom_name_of_interest',label:'Mã giới thiệu',placeholder:'Nhập mã nếu có',fieldType:'text',required:false});
  const slots=S.collectTemplateContentSlots(copy),p=S.fallbackTemplateContent(slots,brief);const custom=slots.filter(s=>s.itemId==='custom-code');
  await step('Giữ nguyên nhãn/placeholder chưa hiểu',{},['Mã giới thiệu','Nhập mã nếu có'],()=>custom.map(s=>p.find(x=>x.slotId===s.id)?.text));
  const label=slots.find(s=>s.inputName==='service'&&s.field==='label');copy.meta={...copy.meta,elementLocked:{...copy.meta?.elementLocked,[label.id]:true}};
  const ap=S.applyTemplateContent(copy,copy,[{slotId:label.id,status:'ready',text:'Thay trái phép'}],[label.id],[]);
  await step('Khóa chặn thay nhãn',{},0,()=>ap.applied.length);
 });
 await run('CRO-FORM03','Review phát hiện Form trùng và sai nghĩa',{serviceLabel:'Mong muốn riêng của bạn',dateLabel:'Mong muốn riêng của bạn'},async()=>{
  const copy=fresh(),f=copy.blocks.find(b=>b.type==='LeadForm');f.fields.filter(x=>['service','preferred_date'].includes(x.name)).forEach(x=>x.label='Mong muốn riêng của bạn');
  const slots=S.collectTemplateContentSlots(copy),issues=S.reviewTemplateContent(copy,slots,[],{brief});
  await step('Có cảnh báo chỉ đúng Form',{},true,()=>issues.some(x=>x.blockId===form.id&&['duplicate-form-label','form-field-role'].includes(x.kind)&&x.slotIds.length>0));
 });
};
