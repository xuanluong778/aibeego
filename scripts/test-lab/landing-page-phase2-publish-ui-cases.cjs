const path=require('node:path');
module.exports=async h=>{
  const{step,openHarness,outDir}=h;
  async function run(id,title,input,fn){let error;await h.runCase(id,title,input,async()=>{try{await fn();}catch(e){error=e;throw e;}});if(error)throw error;}
  async function fill(page){await page.locator('input[placeholder="Nguyễn Văn A"]').first().fill('QA D05 Chromium');await page.locator('input[placeholder="0901234567"]').first().fill('0900000621');}
  const submits=calls=>calls.filter(c=>c.path.endsWith('/lead'));
  const successEvents=calls=>calls.filter(c=>c.body?.eventType==='FORM_SUBMIT');
  async function controlled(openHarness){
    const ctx=await openHarness(),calls=[];let response={status:409,body:{code:'LANDING_PAGE_FORM_CHANGED',message:'Trang đã thay đổi. Vui lòng tải lại trang trước khi gửi thông tin.'}};
    await ctx.page.route('**/api/v1/landing-pages/public/qa-landing-page/**',async route=>{
      const req=route.request(),pathname=new URL(req.url()).pathname,body=req.postDataJSON();calls.push({path:pathname,body});
      if(pathname.endsWith('/lead'))return route.fulfill({status:response.status,json:response.body});
      return route.fulfill({json:{ok:true}});
    });
    return {...ctx,calls,setResponse:r=>response=r};
  }
  await run('LPB2-G06-PUI01','Old open Form sends its original receipt and displays reload on HTTP409',{openedVersion:'a'.repeat(64),serverVersion:'b'.repeat(64)},async()=>{
    const ctx=await controlled(openHarness),{page,calls,errors}=ctx;await fill(page);await page.getByRole('button',{name:'Gửi thông tin',exact:true}).click();
    await page.locator('[data-lp-form-error]').first().waitFor();
    await step('Receipt belongs to this open page; stale response preserves input and never reports success',{}, {requests:1,block:'p0_form',version:'a'.repeat(64),reload:true,input:'0900000621',successEvents:0,success:false,pageErrors:[]},async()=>({requests:submits(calls).length,block:submits(calls)[0]?.body.blockId,version:submits(calls)[0]?.body.formVersion,reload:/tải lại/i.test(await page.locator('[data-lp-form-error]').first().innerText()),input:await page.locator('input[placeholder="0901234567"]').first().inputValue(),successEvents:successEvents(calls).length,success:await page.getByText('Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.').isVisible(),pageErrors:errors.filter(e=>e.startsWith('pageerror:'))}));
    await page.screenshot({path:path.join(outDir,'g06-stale-form.png'),fullPage:true});
  });
  await run('LPB2-G06-PUI02','Failures remain retryable and only matching positive ACK shows success',{responses:[500,{ok:false},{ok:true}]},async()=>{
    const ctx=await controlled(openHarness),{page,calls}=ctx;await fill(page);
    for(const response of [{status:500,body:{message:'QA provider error'}},{status:200,body:{ok:false,message:'QA not accepted'}}]){
      ctx.setResponse(response);await page.getByRole('button',{name:'Gửi thông tin',exact:true}).click();await page.locator('[data-lp-form-error]').first().waitFor();
      await step('Non-ACK never sends a success event and leaves retry enabled',{status:response.status},{successEvents:0,retry:true},async()=>({successEvents:successEvents(calls).length,retry:await page.getByRole('button',{name:'Gửi thông tin',exact:true}).isEnabled()}));
    }
    ctx.setResponse({status:201,body:{ok:true,message:'Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.'}});
    await page.getByRole('button',{name:'Gửi thông tin',exact:true}).click();await page.getByText('Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.').waitFor();
    await step('Positive ACK uses the same opened receipt and emits one success event',{}, {requests:3,versions:true,successEvents:1,error:false},async()=>({requests:submits(calls).length,versions:submits(calls).every(c=>c.body.formVersion==='a'.repeat(64)),successEvents:successEvents(calls).length,error:await page.locator('[data-lp-form-error]').isVisible()}));
  });
  await run('LPB2-G06-PUI03','Draft preview does not write leads or analytics',{action:'enter preview; fill; submit; click CTA'},async()=>{
    const ctx=await controlled(openHarness),{page,calls,errors}=ctx;await page.getByRole('button',{name:'View Draft Preview',exact:true}).click();await page.locator('[data-lp-preview-banner]').waitFor();calls.length=0;
    await fill(page);await page.getByRole('button',{name:'Gửi thông tin',exact:true}).click();await page.getByText('Preview: form không gửi lead thật.').waitFor();await page.getByText('Đăng ký ngay',{exact:true}).first().click();await page.waitForTimeout(150);
    await step('Preview shows the explicit simulation notice and produces no writes',{}, {apiWrites:0,preview:'1',pageErrors:[]},async()=>({apiWrites:calls.length,preview:await page.locator('[data-lp-public-root]').getAttribute('data-lp-preview'),pageErrors:errors.filter(e=>e.startsWith('pageerror:'))}));
  });
  await run('LPB2-G06-PUI04','Imported HTML Form obeys stale rejection without unhandled errors',{mode:'HTML document shadow DOM',response:409},async()=>{
    const ctx=await controlled(openHarness),{page,calls,errors}=ctx;await page.getByRole('button',{name:'View Draft Preview',exact:true}).click();
    await page.evaluate(()=>{window.__lpPublicPayload={spec:{version:1,theme:'MODERN',themeTokens:{primary:'#2563eb',background:'#fff',text:'#000'},seo:{title:'HTML Form'},blocks:[],meta:{htmlSource:'<html><body><h1>HTML form QA</h1><form><input name="phone" placeholder="HTML phone"><button type="submit">HTML Send</button></form></body></html>'}},chatbotConfig:null,formVersions:{'html-document':'c'.repeat(64)}};});
    await page.getByRole('button',{name:'View Public',exact:true}).click();await page.getByPlaceholder('HTML phone').fill('0900000622');await page.getByRole('button',{name:'HTML Send',exact:true}).click();await page.locator('[data-lp-form-error]').first().waitFor();await page.waitForTimeout(150);
    await step('HTML submission uses its own receipt and contains the rejected promise',{}, {block:'html-document',version:'c'.repeat(64),reload:true,successEvents:0,pageErrors:[]},async()=>({block:submits(calls).at(-1)?.body.blockId,version:submits(calls).at(-1)?.body.formVersion,reload:/tải lại/i.test(await page.locator('[data-lp-form-error]').first().innerText()),successEvents:successEvents(calls).length,pageErrors:errors.filter(e=>e.startsWith('pageerror:'))}));
  });
};
