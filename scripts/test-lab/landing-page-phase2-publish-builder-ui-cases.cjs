const {open,fixture}=require('./landing-page-phase2-data-ui-cases.cjs');
const PAGE='qa-page-cream-parity';
async function until(page,read,message,timeout=20000){const at=Date.now();while(Date.now()-at<timeout){if(await read())return;await page.waitForTimeout(75);}throw Error('Timeout: '+message);}
module.exports=async h=>{
  const {step,openHarness}=h;
  async function run(id,title,input,fn){let error;await h.runCase(id,title,input,async()=>{try{await fn();}catch(e){error=e;throw e;}});if(error)throw error;}
  async function make(fail=false){
    const ctx=await open(openHarness,fixture()),{page}=ctx,ctl={saves:[],publishes:[],acks:[],waiters:[],release(){for(const r of this.waiters.splice(0))r();},hold:!fail,stopped:false};
    await page.route('**/api/v1/landing-pages/'+PAGE+'/publication-options',r=>r.fulfill({json:{enabled:false,baseDomain:'qa.invalid',current:null,suggestedLabel:'qa',pathUrl:'/p/g06-publish'}}));
    await page.route('**/api/v1/landing-pages/'+PAGE+'/autosave',async r=>{
      const body=r.request().postDataJSON();ctl.saves.push(body);
      if(ctl.hold)await new Promise(resolve=>ctl.waiters.push(resolve));
      if(ctl.stopped)return r.abort().catch(()=>{});
      if(fail)return r.fulfill({status:500,json:{message:'QA save unavailable'}});
      ctl.acks.push(body);await r.fulfill({status:201,json:{rejected:false,clientRevision:body.clientRevision,requestId:body.requestId,updatedAt:new Date().toISOString()}});
    });
    await page.route('**/api/v1/landing-pages/'+PAGE+'/publish',r=>{
      ctl.publishes.push(r.request().postDataJSON());return r.fulfill({status:201,json:{id:PAGE,name:'QA publish',slug:'g06-publish',status:'PUBLISHED',draftSpec:ctl.acks.at(-1)?.draftSpec,publicPath:'/p/g06-publish',publicCacheRefresh:{ok:false}}});
    });
    await page.route('**/api/v1/landing-pages/'+PAGE+'/refresh-public-cache',r=>r.fulfill({status:503,json:{message:'QA cache unavailable'}}));
    return {...ctx,ctl};
  }
  async function start(page,text){const field=page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]');await field.dblclick();await field.fill(text);await page.locator('[data-lp-publish-btn]').click();await page.locator('[data-lp-confirm-publish]').click();}
  await run('LPB2-G06-BPUB01','Publish flushes inline editing and waits for ACK; cache warning reflects a committed publication',{saveACK:'held',cache:'503'},async()=>{
    const ctx=await make(),{page,ctl}=ctx;
    try{
      await start(page,'INLINE-BEFORE-PUBLISH');await until(page,()=>ctl.saves.length>0,'save started');await page.waitForTimeout(250);
      await step('No publish request bypasses the unresolved save',{}, {publishes:0,editingCommitted:true},()=>({publishes:ctl.publishes.length,editingCommitted:ctl.saves.at(-1).draftSpec.blocks.find(b=>b.id==='left').headline==='INLINE-BEFORE-PUBLISH'}));
      ctl.hold=false;ctl.release();await until(page,()=>ctl.publishes.length===1,'publish after ACK');await until(page,async()=>/Cache trang công khai chưa làm mới/.test(await page.locator('[data-lp-status-toast]').innerText().catch(()=>'')),'explicit cache status');
      await step('Only acknowledged revision is published and cache failure has a separate truthful warning',{}, {publishes:1,revision:true,committed:true,error:false},async()=>{const msg=await page.locator('[data-lp-status-toast]').innerText();return {publishes:ctl.publishes.length,revision:ctl.publishes[0].clientRevision===ctl.acks.at(-1).clientRevision,committed:/Đã xuất bản\./.test(msg),error:/Publish thất bại|bản công khai chưa đổi/.test(msg)};});
    }finally{ctl.stopped=true;ctl.release();}
  });
  await run('LPB2-G06-BPUB02','Save failure blocks publication and retains the local edit',{autosave:500},async()=>{
    const ctx=await make(true),{page,ctl}=ctx;
    try{
      await start(page,'KEEP-UNSAVED-PUBLISH');await page.getByText('Chưa lưu xong bản nháp. Kiểm tra thông báo lưu và thử xuất bản lại.',{exact:true}).waitFor({timeout:25000});
      await step('Failed save never publishes and unacknowledged data stays in local recovery',{}, {publishes:0,local:'KEEP-UNSAVED-PUBLISH',retry:true},async()=>({publishes:ctl.publishes.length,local:await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).spec.blocks.find(b=>b.id==='left').headline,'lp-draft-recovery:'+PAGE),retry:await page.locator('[data-lp-confirm-publish]').isEnabled()}));
    }finally{ctl.stopped=true;ctl.release();}
  });
};
