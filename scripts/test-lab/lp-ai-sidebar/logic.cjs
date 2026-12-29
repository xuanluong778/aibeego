const assert=require('node:assert/strict'),{makeSpec}=require('./fixture.cjs');
module.exports=(S)=>{
 function emit(e){console.log('P0_EVENT '+JSON.stringify(e))}
 function run(id,title,input,fn){emit({type:'case-start',id,caseId:id,title,input,layer:'Actual shared source in network-none isolated container'});try{fn((title,expected,fn)=>{let actual;try{actual=fn();assert.deepEqual(actual,expected);emit({type:'assertion',caseId:id,title,input,expected,actual,status:'PASS'})}catch(e){emit({type:'assertion',caseId:id,title,input,expected,actual:actual??e.message,status:'FAILED'});throw e}});emit({type:'case-end',caseId:id,status:'PASS'})}catch(e){emit({type:'case-end',caseId:id,status:'FAILED',error:e.stack});throw e}}
 run('SB-05-L','Chặn lịch sai trước Apply và giữ lịch cũ',{invalid:['khuyến mãi từ 26/12 tới ngày 29/12','','2030-02-30T13:00:00Z','2000-01-01T13:00:00Z'],legacy:'2000-01-01T13:00:00Z'},step=>{
  const spec=makeSpec(),slot=S.collectTemplateContentSlots(spec).find(s=>s.id==='offer::endsAt');
  for(const text of ['khuyến mãi từ 26/12 tới ngày 29/12','','2030-02-30T13:00:00Z','2000-01-01T13:00:00Z'])step('Không ghi lịch sai: '+text,{applied:[],conflicts:['offer::endsAt'],unchanged:true},()=>{const o=S.applyTemplateContent(spec,spec,[{slotId:slot.id,text,status:'ready',source:'user'}],[slot.id],[]);return{applied:o.applied,conflicts:o.conflicts,unchanged:JSON.stringify(o.spec)===JSON.stringify(spec)}});
  const legacy=makeSpec();legacy.blocks.find(b=>b.id==='offer').endsAt='2000-01-01T13:00:00Z';step('Lịch cũ hết hạn không tự gia hạn',{date:'2000-01-01T13:00:00Z',conflicts:[]},()=>{const o=S.applyTemplateContent(legacy,legacy,[{slotId:'offer::endsAt',text:'2000-01-01T13:00:00Z',status:'ready',source:'user'}],['offer::endsAt'],[]);return{date:o.spec.blocks.find(b=>b.id==='offer').endsAt,conflicts:o.conflicts}});
 });
 run('SB-06-L','Chuyển giờ Spa độc lập múi giờ trình duyệt',{local:'2040-01-15T20:00',timezones:['UTC','Asia/Ho_Chi_Minh']},step=>{
  for(const timezone of ['UTC','Asia/Ho_Chi_Minh']){const old=process.env.TZ;try{process.env.TZ=timezone;step('Cùng giờ Spa ở máy '+timezone,{iso:'2040-01-15T13:00:00.000Z',local:'2040-01-15T20:00'},()=>{const iso=S.templateScheduleToIso('2040-01-15T20:00');return{iso,local:S.templateScheduleLocal(iso)}})}finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old}}
  step('Không chấp nhận datetime thiếu offset hoặc ngày không tồn tại',{missingOffset:false,badDay:false},()=>({missingOffset:S.isTemplateScheduleIso('2040-01-15T20:00'),badDay:S.isTemplateScheduleIso('2040-02-30T20:00:00+07:00')}));
 });
 run('SB-07-L','Giá và enum không vượt contract',{original:'1.800.000',sale:'900.000',invalid:['-1','abc','2000000'],mode:'random'},step=>{
  step('Tính đúng giá và mức giảm',{original:1800000,sale:900000,discount:'50%'},()=>{const p=S.templatePriceOffer({originalPrice:'1.800.000',salePrice:'900.000'});return{original:p.original,sale:p.sale,discount:p.percentLabel}});
  const spec=makeSpec();for(const [field,text]of[['price','-1'],['price','abc'],['price','2000000'],['clockMode','random']])step('Chặn '+field+'='+text,{unchanged:true,applied:0,conflict:true},()=>{const id='offer::'+field;const r=S.applyTemplateContent(spec,spec,[{slotId:id,text,status:'ready',source:'user'}],[id],[]);return{unchanged:JSON.stringify(r.spec)===JSON.stringify(spec),applied:r.applied.length,conflict:r.conflicts.includes(id)}});
 });
};
