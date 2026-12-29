const path=require('node:path');
module.exports=async({withPage,runCase,step,out,fill,generate})=>{
 const outline=async p=>{await p.locator('[data-action="generate-outline"]').click();await p.locator('[data-outline-status][data-status="ready"]').waitFor()};
 const expand=async(p,id)=>{const s=p.locator('[data-outline-block="'+id+'"]');if(!(await s.evaluate(e=>e.open)))await s.locator('summary').click();return s};
 await runCase('OUTUI01','Sửa Outline Section phụ và tạo nội dung theo ý đã duyệt',{},()=>withPage(async(p,env)=>{
 await fill(p);await outline(p);const section=await expand(p,'gallery-1');
 await step('Outline giữ mọi Section và đúng hộp',{}, {sections:10,boxes:3},async()=>({sections:await p.locator('[data-outline-block]').count(),boxes:await section.locator('[data-outline-box]').count()}));
 await section.locator('[data-outline-heading]').fill('Phong cách dáng mày tại Sương Spa');await section.locator('[data-outline-box]').first().fill('Đường nét bạn yêu thích');await section.locator('summary').click();await section.locator('summary').click();
 await step('Đóng mở không mất nội dung',{},'Đường nét bạn yêu thích',()=>section.locator('[data-outline-box]').first().inputValue());
 const request=p.waitForRequest(r=>r.url().endsWith('/ai-template-content'));await p.locator('[data-action="approve-outline"]').click();await generate(p);const payload=(await request).postDataJSON();
 await step('Gửi đúng Outline Section phụ, bản nháp chưa thay đổi',{}, {heading:'Phong cách dáng mày tại Sương Spa',idea:'Đường nét bạn yêu thích',draftOld:true,unapplied:true,errors:[],external:[]},async()=>({heading:payload.brief.approvedOutline.find(s=>s.blockId==='gallery-1').question,idea:payload.brief.approvedOutline.find(s=>s.blockId==='gallery-1').boxes[0].idea,...await p.evaluate(()=>({draftOld:window.__QA_SPEC.blocks.find(b=>b.id==='hero-1').headline.includes('SEO'),unapplied:window.__QA_APPLIED===null})),...env}));
 await p.screenshot({path:path.join(out,'outline-secondary-review.png'),fullPage:true});
 }));
 await runCase('OUTUI02','Validation, stale/cancel và responsive bàn phím',{},()=>withPage(async(p,env)=>{
 await fill(p);await outline(p);const section=await expand(p,'gallery-1'),box=section.locator('[data-outline-box]').first();await box.fill('');await p.locator('[data-action="approve-outline"]').click();await step('Ý thiếu có lỗi rõ',{},true,async()=>(await p.locator('[data-outline-error]').innerText()).includes('chưa có ý'));
 await box.fill('Đường nét bạn yêu thích');await section.locator('[data-outline-box]').nth(1).fill('Đường nét bạn yêu thích');await p.locator('[data-action="approve-outline"]').click();await step('Ý trùng bị chặn',{},true,async()=>(await p.locator('[data-outline-error]').innerText()).includes('trùng'));
 await p.locator('#ab-service').fill('Chăm sóc da');await step('Đổi dịch vụ làm Outline cũ stale',{},true,async()=>(await p.locator('[data-outline-status]').getAttribute('data-status'))==='stale');
 let release;await p.route('**/ai-template-content/outline',async r=>{await new Promise(res=>release=res);await r.fulfill({contentType:'application/json',body:JSON.stringify({outline:[],source:'fallback'})}).catch(()=>{})});await p.locator('[data-action="generate-outline"]').click();await p.locator('[data-action="cancel-outline"]').click();release();await p.waitForTimeout(100);
 await step('Hủy không áp dụng kết quả muộn',{},true,async()=>(await p.locator('[data-outline-block]').count())>0);
 await p.setViewportSize({width:320,height:900});await box.press('Tab').catch(()=>{});await step('Mobile không tràn; không có lỗi JS/mạng ngoài',{}, {overflow:false,errors:[],external:[]},async()=>({overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),...env}));await p.screenshot({path:path.join(out,'outline-mobile320.png'),fullPage:true});
 }));
};
