const {fixture,open,menu}=require('./landing-page-phase2-data-ui-cases.cjs');
const KEY='mkspa.lpSavedBlocks.v2:lpb2-ui-org-A';
const TEXT='Văn bản tiếng Việt cần giữ đầy đủ khi lưu tài sản.\nDòng thứ hai không được cắt còn tên thư viện.';
const model=ctx=>[...ctx.requests].reverse().find(r=>r.path?.endsWith('/autosave'))?.body?.draftSpec;
async function until(page,read,message){const at=Date.now();while(Date.now()-at<18000){if(await read())return;await page.waitForTimeout(100);}throw Error('Timeout: '+message);}
module.exports=async h=>{
 const{step,openHarness}=h;
 async function run(id,title,input,fn){let error;await h.runCase(id,title,input,async()=>{try{await fn();}catch(e){error=e;throw e;}});if(error)throw error;}
 await run('LPB2-G08-LUI01','Save Text asset and reuse in selected Column with stable Undo/Redo',{source:'left::headline',target:'host/root/root_b',font:24},async()=>{
   const spec=fixture();spec.blocks.find(b=>b.id==='left').headline=TEXT;
   const ctx=await open(openHarness,spec),{page}=ctx;
   await page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').click();await page.locator('[data-lp-inspector-rail-btn="design"]').click();await page.locator('[data-lp="save-asset"]').click();
   const entry=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'[]')[0],KEY);
   await step('Real Save Assets action retains content and style in scoped reusable record',{}, {text:TEXT,font:24,kind:'text'},()=>{const b=entry?.spec?.blocks?.[0];return{text:b?.headline,font:entry?.spec?.meta?.inlineTextStyles?.[b?.id+'::headline']?.fontSize,kind:entry?.kind};});
   await page.locator('[data-lp-col-add-btn="root_b"]').click();
   if(!(await page.locator('[data-lp-quick-card="section"]').isVisible()))await page.locator('[data-lp-add-tab="add"]').click();
   await page.locator('[data-lp-quick-card="section"]').click();await page.locator('[data-lp-saved-blocks] summary').click();await page.locator('[data-lp-saved-block-insert="'+entry.id+'"]').click();
   await until(page,()=>model(ctx)?.blocks.length===6,'reused text ACK');const inserted=model(ctx).blocks.find(b=>!spec.blocks.some(old=>old.id===b.id));
   await step('Text is inserted into the chosen Column instead of a new page Section',{}, {text:TEXT,host:'host',row:'root',col:'root_b',font:24,paint:true},async()=>({text:inserted.headline,host:inserted.sectionPlacement?.sectionId,row:inserted.sectionPlacement?.row?.id,col:inserted.sectionPlacement?.row?.colId,font:model(ctx).meta.inlineTextStyles[inserted.id+'::headline']?.fontSize,paint:await page.locator('[data-lp-col-id="root_b"] [data-lp-element-id="'+inserted.id+'::headline"]').isVisible()}));
   await page.locator('[data-lp-toolbar-btn="undo"]').click();await until(page,()=>model(ctx)?.blocks.length===5,'reuse Undo');await page.locator('[data-lp-toolbar-btn="redo"]').click();await until(page,()=>model(ctx)?.blocks.length===6,'reuse Redo');
   await step('Redo retains the reused identity and original text',{}, {id:inserted.id,text:TEXT,original:TEXT},()=>({id:model(ctx).blocks.find(b=>!spec.blocks.some(old=>old.id===b.id)).id,text:model(ctx).blocks.find(b=>b.id===inserted.id).headline,original:model(ctx).blocks.find(b=>b.id==='left').headline}));
   await step('No browser runtime errors',{},[],()=>ctx.errors.filter(e=>e.startsWith('pageerror:')));
 });
 await run('LPB2-G08-LUI02','Edit HTML Section2, Undo/Redo/save/reload and block unsupported local HTML reuse',{sections:['host','other'],edit:'HTML B edited'},async()=>{
   const spec=fixture();spec.blocks=[{id:'host',type:'Benefits',enabled:true,headline:'HTML A',items:[]},{id:'other',type:'Benefits',enabled:true,headline:'HTML B',items:[]}];
   spec.meta={htmlSource:'<html><head><style>p{color:#123456}</style></head><body><section><p>HTML A original</p></section><section><p>HTML B original</p></section></body></html>',htmlSections:[{blockId:'host',html:'<section><p>HTML A original</p></section>'},{blockId:'other',html:'<section><p>HTML B original</p></section>'}]};
   const ctx=await open(openHarness,spec),{page}=ctx;await until(page,()=>model(ctx)?.meta?.htmlSections?.length===2,'initial node stamp ACK');await page.waitForTimeout(1200);const first=model(ctx).meta.htmlSections.find(s=>s.blockId==='host').html;
   const node=page.getByText('HTML B original',{exact:true});await node.fill('HTML B edited');await page.keyboard.press('Tab');await until(page,()=>model(ctx)?.meta?.htmlSections?.some(s=>s.blockId==='other'&&s.html.includes('HTML B edited')),'HTML edit ACK');
   await step('Only the selected HTML Section changes and source stays consistent',{}, {firstUnchanged:true,b:true,source:true},()=>({firstUnchanged:model(ctx).meta.htmlSections.find(s=>s.blockId==='host').html===first,b:model(ctx).meta.htmlSections.find(s=>s.blockId==='other').html.includes('HTML B edited'),source:model(ctx).meta.htmlSource.includes('HTML B edited')&&model(ctx).meta.htmlSource.includes('HTML A original')}));
   await page.locator('[data-lp-toolbar-btn="undo"]').click();await until(page,()=>model(ctx)?.meta?.htmlSource?.includes('HTML B original'),'HTML Undo');await page.locator('[data-lp-toolbar-btn="redo"]').click();await until(page,()=>model(ctx)?.meta?.htmlSource?.includes('HTML B edited'),'HTML Redo');
   ctx.setCreamParitySpec(model(ctx));await page.reload();await page.getByRole('button',{name:'View Builder Cream Parity',exact:true}).click();await page.getByText('HTML B edited',{exact:true}).waitFor();
   await menu(page,'host','save');await step('HTML local save is explicitly unsupported and does not report a false reusable record',{}, {records:0,notice:true,kept:true},async()=>({records:await page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'[]').length,KEY),notice:/HTML.*chưa hỗ trợ/.test(await page.locator('[data-lp-status-toast]').innerText()),kept:await page.getByText('HTML B edited',{exact:true}).isVisible()}));
   await step('No browser runtime errors',{},[],()=>ctx.errors.filter(e=>e.startsWith('pageerror:')));
 });
};
