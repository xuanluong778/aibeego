const old=require('../lp-ai-p0/fixture.cjs');
const brief={...old.brief};
function makeSpec(){const spec=old.makeSpec();spec.blocks.push(
 {id:'offer',type:'Countdown',enabled:true,headline:'Ưu đãi dịch vụ',body:'Thông tin ưu đãi đã xác nhận',endsAt:'2040-01-15T13:00:00.000Z',timezone:'Asia/Ho_Chi_Minh',clockMode:'timer',price:'900000',originalPrice:'1800000',ctaLabel:'Nhận tư vấn',ctaUrl:'#lead-form'},
 {id:'prices',type:'Pricing',enabled:true,headline:'Chi phí dịch vụ',plans:[{id:'plan1',title:'Gói tư vấn',price:'900000',originalPrice:'1800000',description:'Thông tin đã xác nhận',features:[],ctaLabel:'Nhận tư vấn',ctaUrl:'#lead-form'}]},
 {id:'extra-1',type:'CTA',enabled:true,headline:'Trao đổi cùng Spa',body:'Nội dung minh họa',ctaLabel:'Nhận tư vấn',ctaUrl:'#lead-form'},
 {id:'extra-2',type:'Pricing',enabled:true,headline:'Bảng giá chưa có gói',plans:[]}
 );return spec;}
function makeResponse(shared,spec=makeSpec(),input=brief){const result=old.makeResponse(shared,spec);const fallback=shared.fallbackTemplateContent(result.slots,input,shared.buildTemplateContentManifest(spec));result.proposals=result.proposals.map(p=>{const slot=result.slots.find(s=>s.id===p.slotId);return ['offer','prices'].includes(slot.blockId)?fallback.find(f=>f.slotId===p.slotId)||p:p});return result;}
module.exports={brief,makeSpec,makeResponse};
