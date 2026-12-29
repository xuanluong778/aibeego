const path=require('node:path');
module.exports=async({browser,origin,out,runCase,step})=>{
 async function open(fn){const ctx=await browser.newContext({viewport:{width:1280,height:900}}),errors=[];
  const jwt=[Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url'),Buffer.from(JSON.stringify({sub:'p0-fixture-user',organizationId:'p0-fixture-org',exp:2200000000})).toString('base64url'),'fixture'].join('.');
  await ctx.addInitScript(jwt=>{localStorage.setItem('ms_access_token',jwt);localStorage.setItem('maz.uiLocale','vi');},jwt);
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='fonts.googleapis.com')return r.fulfill({contentType:'text/css',body:''});return u.origin===origin?r.continue():r.abort();});
  const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));try{await p.goto(origin);await p.locator('#ab-service-select').waitFor();await p.locator('#ab-service-select').selectOption('brow');await p.locator('[data-details="advanced"] > summary').click();await fn(p,errors);}finally{await ctx.close();}}
 await runCase('CRO-FACT-UI01','Một nút dùng dữ kiện trong danh mục',()=>open(async(p,errors)=>{
  await step('Chưa tự dùng giá khi chưa chọn',{},'',()=>p.locator('#ab-original-price').inputValue());await p.locator('[data-use-service-facts]').click();
  await step('Giá/thời lượng được đưa đúng ô',{}, {price:'900.000',sale:'',duration:true,errors:[]},async()=>({price:await p.locator('#ab-original-price').inputValue(),sale:await p.locator('#ab-sale-price').inputValue(),duration:(await p.locator('#ab-description').inputValue()).includes('60 phút'),errors}));
 }));
 await runCase('CRO-FACT-UI02','Đổi dịch vụ rồi quay lại không mất phần đã chỉnh',()=>open(async(p)=>{
  await p.locator('[data-use-service-facts]').click();await p.locator('#ab-description').fill('Nội dung do chủ Spa chỉnh riêng cho chân mày.');await p.locator('#ab-offer').fill('Lời mời riêng dịch vụ chân mày');await p.locator('#ab-service-select').selectOption('skin');
  await step('Dịch vụ mới không có giá/lời mời cũ',{}, {price:'',offer:'',description:'Dịch vụ chăm sóc da trong danh mục.'},async()=>({price:await p.locator('#ab-original-price').inputValue(),offer:await p.locator('#ab-offer').inputValue(),description:await p.locator('#ab-description').inputValue()}));
  await p.locator('#ab-service-select').selectOption('brow');await step('Quay lại giữ bản riêng',{}, {price:'900.000',offer:'Lời mời riêng dịch vụ chân mày',description:'Nội dung do chủ Spa chỉnh riêng cho chân mày.'},async()=>({price:await p.locator('#ab-original-price').inputValue(),offer:await p.locator('#ab-offer').inputValue(),description:await p.locator('#ab-description').inputValue()}));
  await p.locator('#ab-service-select').selectOption('__custom__');await p.locator('#ab-service').fill('Massage riêng');await p.locator('#ab-description').fill('Mô tả dịch vụ tự nhập đã chỉnh.');await p.locator('#ab-service-select').selectOption('skin');await p.locator('#ab-service-select').selectOption('__custom__');await step('Giữ cả bản dịch vụ tự nhập',{}, {name:'Massage riêng',description:'Mô tả dịch vụ tự nhập đã chỉnh.'},async()=>({name:await p.locator('#ab-service').inputValue(),description:await p.locator('#ab-description').inputValue()}));
 }));
 await runCase('CRO-FACT-UI03','Không tự tạo miễn phí, dùng được trên mobile',()=>open(async(p,errors)=>{
  await p.locator('#ab-service-select').selectOption('unknown');await step('Không có giá/thời lượng thì không có nút tự điền',{},0,()=>p.locator('[data-use-service-facts]').count());
  await p.locator('#ab-service-select').selectOption('duration-only');await p.locator('#ab-original-price').fill('abc');await p.locator('[data-use-service-facts]').click();await step('Chỉ có thời lượng không gây lỗi hoặc ghi đè giá thủ công',{}, {price:'abc',duration:true,errors:[]},async()=>({price:await p.locator('#ab-original-price').inputValue(),duration:(await p.locator('#ab-description').inputValue()).includes('45 phút'),errors}));
  await p.locator('#ab-service-select').selectOption('skin');await p.setViewportSize({width:390,height:900});await p.locator('[data-use-service-facts]').click();await step('Không tràn viewport/lỗi JS',{}, {overflow:false,price:'500.000',errors:[]},async()=>({overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),price:await p.locator('#ab-original-price').inputValue(),errors}));await p.screenshot({path:path.join(out,'service-facts-mobile.png'),fullPage:true});
 }));
};
