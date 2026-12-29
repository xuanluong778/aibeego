const path=require('node:path');
module.exports=async({withPage,runCase,step,out,gate})=>{
 const fill=async p=>{for(const[id,value]of Object.entries({'ab-brand':'Sương Spa','ab-service':'Điêu khắc chân mày','ab-description':'Dịch vụ điêu khắc chân mày tại Sương Spa.','ab-audience':'Người mong muốn dáng mày hài hòa.'}))await p.locator('#'+id).fill(value)};
 const generate=async p=>{await p.locator('[data-content-scope="whole-page"]').check();await p.locator('[data-view="info"] [data-action="generate"]').click();await p.locator('[data-view="review"]').waitFor()};
 const show=async(p,id)=>{const section=p.locator('[data-template-content-block="'+id+'"]');if(!(await section.evaluate(el=>el.open)))await section.locator('summary').first().click();return section};
 if(gate==='p0-ui'){
 await runCase('P0UI01','Lịch hết hạn giữ nguyên; calendar VN và offer Apply',{},()=>withPage(async(p,env)=>{
 await fill(p);await generate(p);
 await step('Preview chưa tự gia hạn',{},'2020-01-15T13:00:00.000Z',()=>p.evaluate(()=>window.__QA_SPEC.blocks.find(b=>b.id==='cd-1').endsAt));
 const section=await show(p,'cd-1'),row=section.locator('[data-slot-row="cd-1::endsAt"]');await row.locator('.lp-template-ai-date-trigger').click();const cal=row.locator('.lp-template-ai-calendar');
 await cal.locator('select').nth(1).selectOption('2040');await cal.locator('select').nth(0).selectOption('0');
 await cal.locator('button[data-day="2040-01-15"], [data-day="2040-01-15"] button').first().click();await cal.locator('input[type="time"]').fill('20:00');await cal.getByRole('button',{name:'Xong',exact:true}).click();
 await step('Đã chọn calendar đúng giờ VN',{},'2040-01-15T13:00:00.000Z',()=>row.locator('[data-template-schedule]').getAttribute('data-template-schedule'));
 const mode=section.locator('[data-slot-row="cd-1::clockMode"] select');await mode.selectOption('offer');
 p.on('dialog',d=>d.accept());await p.locator('[data-action="approve-whole-page"]').click();await p.locator('[data-action="apply"]').click();await p.locator('[data-view="applied"]').waitFor();
 await step('Apply đúng lựa chọn; public giữ nguyên',{}, {endsAt:'2040-01-15T13:00:00.000Z',mode:'offer',publicOld:true,conflicts:0,errors:[],external:[]},async()=>({...await p.evaluate(()=>({endsAt:window.__QA_SPEC.blocks.find(b=>b.id==='cd-1').endsAt,mode:window.__QA_SPEC.blocks.find(b=>b.id==='cd-1').clockMode,publicOld:window.__QA_PUBLISHED.blocks.find(b=>b.id==='cd-1').endsAt==='2020-01-15T13:00:00.000Z',conflicts:window.__QA_APPLIED.conflicts.length})),...env}));await p.screenshot({path:path.join(out,'p0-calendar-applied.png'),fullPage:true});
 }));
 await runCase('P0UI02','Chỉ quyền lợi xác nhận được dùng; dirty bảo vệ',{},()=>withPage(async(p,env)=>{
 await fill(p);await step('Chips không tự điền cam kết',{},'',()=>p.locator('#ab-offer').inputValue());await generate(p);
 const preview=p.locator('[data-template-content-preview]');await step('Không cam kết ngầm trong preview mới',{},false,async()=>/tư vấn 1:1|phản hồi nhanh|không phát sinh phụ phí|bảo mật thông tin/i.test(await preview.innerText()));
 await p.locator('[data-action="step-info"]').click();await p.locator('#ab-offer').fill('Tư vấn 1:1 qua Zalo, không phát sinh phụ phí ẩn.');await generate(p);
 await step('Offer xác nhận xuất hiện',{},true,async()=>(await preview.innerText()).includes('Tư vấn 1:1 qua Zalo'));
 await step('Chưa áp dụng thì draft/public không đổi, JS/mạng sạch',{}, {draftOld:true,applied:false,errors:[],external:[]},async()=>({...await p.evaluate(()=>({draftOld:window.__QA_SPEC.blocks.find(b=>b.id==='hero-1').headline.includes('SEO'),applied:!!window.__QA_APPLIED})),...env}));
 }));
 }else if(gate==='viewport-ui')await withPage(async(p,env)=>require('../lp-ai-preview-viewport/ui.cjs')({page:p,out,run:(id,title,fn)=>runCase(id,title,{},fn),step,errors:env.errors,writes:env.external,local:false}));
 else await require('./outline-ui.cjs')({withPage,runCase,step,out,gate,fill,generate,show});
};
