const path=require('node:path'),fs=require('node:fs');
module.exports=async({browser,origin,out,runCase,step,api,configureContext})=>{
 await runCase('CRO-LOCAL03','Builder thật: Apply, Undo/Redo, autosave và reload copy',async()=>{
  const ctx=await browser.newContext({viewport:{width:1500,height:1000},serviceWorkers:'block'}),errors=[],external=[],dialogs=[];
  const jwt='fixture.'+Buffer.from(JSON.stringify({sub:'cro-builder-user',organizationId:'cro-builder-org',exp:2200000000})).toString('base64url')+'.fixture';
  await ctx.addInitScript(jwt=>{localStorage.setItem('ms_access_token',jwt);localStorage.setItem('maz.uiLocale','vi');},jwt);
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='fonts.googleapis.com')return r.fulfill({contentType:'text/css',body:''});if(u.origin!==origin){external.push(u.origin);return r.abort();}return r.continue();});
  await configureContext(ctx);
  const p=await ctx.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));
  const hero=api.original.blocks.find(b=>b.type==='Hero'),old=hero.headline,next='Nét mày bạn yêu thích cùng Sương Spa',originalHash=JSON.stringify(api.original);
  async function waitSaved(text){
   let received=false;for(let i=0;i<60;i++){if(api.saved.blocks.find(b=>b.id===hero.id).headline===text){received=true;break;}await p.waitForTimeout(100);}if(!received)throw Error('Autosave did not receive '+text);
   // Server receipt alone is not a client ACK. Wait for the real Builder clean-save
   // state before the next action; do not race its beforeunload protection.
   await p.waitForFunction(()=>!localStorage.getItem('lp-draft-recovery:cro-isolated-copy')&&/^Đã lưu /.test(document.querySelector('[data-lp-status-toast]')?.textContent||'')&&!document.querySelector('[data-lp-status-toast]')?.textContent?.includes('đồng bộ tiếp'));
  }
  try{
   await p.goto(origin+'/landing-pages/builder/cro-isolated-copy',{waitUntil:'domcontentloaded'});await p.locator('[data-lp-canvas-root]').waitFor();
   const countdown=api.original.blocks.find(b=>b.type==='Countdown');
   await step('Canvas không lộ nhãn múi giờ kỹ thuật, đồng hồ vẫn hiển thị',{timezone:countdown.timezone,endsAt:countdown.endsAt},{technicalLabel:false,timer:true},async()=>{const text=await p.locator('[data-lp-canvas-root] [data-lp-block-id="'+countdown.id+'"]').first().innerText();return {technicalLabel:text.includes('Timezone:'),timer:/\b\d{2}\b/.test(text)};});
   await p.getByRole('button',{name:'Tạo nội dung cho mẫu bằng AI',exact:true}).click();
   for(const [id,value]of Object.entries({'ab-brand':api.brief.brandName,'ab-service':api.brief.productName,'ab-description':api.brief.description,'ab-audience':api.brief.targetCustomer}))await p.locator('#'+id).fill(value);
   await p.locator('[data-action="generate-outline"]').click();await p.locator('[data-outline-status][data-status="ready"]').waitFor();const section=p.locator('[data-outline-block="'+hero.id+'"]');if(!(await section.evaluate(el=>el.open)))await section.locator('summary').click();await section.locator('[data-outline-heading]').fill(next);await p.locator('[data-action="approve-outline"]').click();await p.locator('[data-content-scope="whole-page"]').check();await p.locator('[data-view="info"] [data-action="generate"]').click();await p.locator('[data-view="review"]').waitFor();
   await step('Chưa Apply không đổi copy/public',{heroId:hero.id,outlineHeading:next},old,()=>api.saved.blocks.find(b=>b.id===hero.id).headline);
   p.on('dialog',d=>{dialogs.push({type:d.type(),message:d.message()});return d.accept();});await p.locator('[data-action="approve-whole-page"]').click();await p.locator('[data-action="apply"]').click();await p.locator('[data-view="applied"]').waitFor();await p.locator('[data-action="close-applied"]').click();await waitSaved(next);
   await step('Apply đi qua autosave thật của Builder',{expectedHeading:next}, {heading:next,saved:true},()=>({heading:api.saved.blocks.find(b=>b.id===hero.id).headline,saved:api.saves>0}));
   const fields=spec=>spec.blocks.find(b=>b.type==='LeadForm').fields.map(({id,name,label,placeholder,fieldType,required})=>({id,name,label,placeholder,fieldType,required}));
   await p.keyboard.press('Control+z');await waitSaved(old);await step('Undo khôi phục nội dung và contract Form',{key:'Control+z'},fields(api.original),()=>fields(api.saved));
   await p.keyboard.press('Control+Shift+z');await waitSaved(next);
   await step('Client xác nhận autosave hoàn tất trước reload',{pageId:'cro-isolated-copy'}, {localRecoveryCleared:true,savedToast:true},async()=>p.evaluate(()=>({localRecoveryCleared:!localStorage.getItem('lp-draft-recovery:cro-isolated-copy'),savedToast:/^Đã lưu /.test(document.querySelector('[data-lp-status-toast]')?.textContent||'')})));
   fs.writeFileSync(path.join(out,'builder-before-reload.json'),JSON.stringify({saved:api.saved,requests:api.requests,dialogs,page:await p.evaluate(()=>({height:document.documentElement.scrollHeight,elements:document.querySelectorAll('*').length,heap:performance.memory?.usedJSHeapSize}))},null,2));
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-lp-canvas-root]').waitFor();
   await p.getByText(next,{exact:true}).first().waitFor();
   await step('Nội dung mới thực sự hiển thị sau reload',{heading:next},true,()=>p.getByText(next,{exact:true}).first().isVisible());
   await step('Reload sau ACK không gặp cảnh báo nháp chưa lưu',{},[],()=>dialogs.filter(d=>d.type==='beforeunload'));
   await step('Redo/reload không đổi contract, public hoặc gọi dịch vụ ngoài',{key:'Control+Shift+z',reload:true},{heading:next,fieldKeys:api.original.blocks.find(b=>b.type==='LeadForm').fields.map(f=>f.name),dates:api.original.blocks.filter(b=>b.type==='Countdown').map(b=>b.endsAt),original:true,errors:[],external:[],unexpectedWrites:[]},()=>({heading:api.saved.blocks.find(b=>b.id===hero.id).headline,fieldKeys:api.saved.blocks.find(b=>b.type==='LeadForm').fields.map(f=>f.name),dates:api.saved.blocks.filter(b=>b.type==='Countdown').map(b=>b.endsAt),original:JSON.stringify(api.original)===originalHash,errors,external,unexpectedWrites:api.unexpectedWrites}));
   await p.screenshot({path:path.join(out,'builder-cro-reload.png'),fullPage:true});
  }catch(error){
   await p.screenshot({path:path.join(out,'builder-cro-failure.png'),fullPage:true}).catch(()=>{});
   fs.writeFileSync(path.join(out,'builder-cro-diagnostics.json'),JSON.stringify({requests:api.requests,unexpectedWrites:api.unexpectedWrites,errors,external,dialogs,visibleText:(await p.locator('body').innerText().catch(()=>'' )).slice(-20000)},null,2));
   throw error;
  }finally{await ctx.close();}
 });
};
