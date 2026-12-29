const path=require('node:path');
module.exports=async({browser,origin,out,runCase,step,gate})=>{
 if(gate==='cro-facts-ui')return require('./facts-ui.cjs')({browser,origin,out,runCase,step});
 async function open(fn){const ctx=await browser.newContext({viewport:{width:1280,height:900}}),errors=[];
  const fixtureJwt=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub:'p0-fixture-user',organizationId:'p0-fixture-org',exp:2200000000})).toString('base64url'),'fixture'].join('.');
  await ctx.addInitScript(jwt=>{localStorage.setItem('ms_access_token',jwt);localStorage.setItem('maz.uiLocale','vi');},fixtureJwt);
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='fonts.googleapis.com')return r.fulfill({contentType:'text/css',body:''});return u.origin===origin?r.continue():r.abort();});
  const page=await ctx.newPage();page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  try{await page.clock.install({time:new Date('2030-01-10T01:00:00Z')});await page.goto(origin);await page.locator('[data-details="advanced"] > summary').click();await fn(page,errors);}finally{await ctx.close();}
 }
 async function date(p){const s=p.locator('#ab-schedule');await s.locator('.lp-template-ai-date-trigger').click();await s.locator('[data-day="2030-01-15"] button').click();await s.getByLabel('Giờ kết thúc ưu đãi',{exact:true}).fill('20:00');await s.getByRole('button',{name:'Xong',exact:true}).click();}
 await runCase('CRO-DATE-UI01','Chọn lịch rồi xác nhận sự kiện thật',()=>open(async(p,errors)=>{
  const check=p.locator('[data-countdown-confirmed]');await step('Chưa có dữ kiện không tự xác nhận',{}, {checked:false,disabled:true},async()=>({checked:await check.isChecked(),disabled:await check.isDisabled()}));
  await p.locator('#ab-countdown-purpose').fill('Hạn nhận yêu cầu đợt tư vấn tháng này');await date(p);await check.check();
  await step('Calendar và consent dùng được',{}, {iso:'2030-01-15T13:00:00.000Z',checked:true,errors:[]},async()=>({iso:await p.locator('#ab-schedule [data-template-schedule]').getAttribute('data-template-schedule'),checked:await check.isChecked(),errors}));
 }));
 await runCase('CRO-DATE-UI02','Đổi dữ kiện hủy xác nhận cũ và lưu đúng nháp',()=>open(async(p)=>{
  await p.locator('#ab-countdown-purpose').fill('Đợt tư vấn A');await date(p);const check=p.locator('[data-countdown-confirmed]');await check.check();
  await p.locator('#ab-countdown-purpose').fill('Đợt tư vấn B');await step('Đổi mục đích cần duyệt lại',{},false,()=>check.isChecked());await check.check();
  await p.reload();await p.locator('[data-details="advanced"] > summary').click();await step('Reload giữ mục đích, ngày và trạng thái đã duyệt',{}, {purpose:'Đợt tư vấn B',checked:true,iso:'2030-01-15T13:00:00.000Z'},async()=>({purpose:await p.locator('#ab-countdown-purpose').inputValue(),checked:await p.locator('[data-countdown-confirmed]').isChecked(),iso:await p.locator('#ab-schedule [data-template-schedule]').getAttribute('data-template-schedule')}));
 }));
 await runCase('CRO-DATE-UI03','Điện thoại và bàn phím không mất control',()=>open(async(p,errors)=>{
  await p.setViewportSize({width:390,height:900});const input=p.locator('#ab-countdown-purpose');await input.fill('Hạn nhận yêu cầu');await input.focus();await input.press('End');await input.pressSequentially(' tháng này');
  await step('Input dễ dùng, không tràn viewport',{}, {value:'Hạn nhận yêu cầu tháng này',overflow:false,errors:[]},async()=>({value:await input.inputValue(),overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),errors}));await p.screenshot({path:path.join(out,'countdown-mobile.png'),fullPage:true});
 }));
};
