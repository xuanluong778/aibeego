const path = require('node:path');
const { fixture, open } = require('./landing-page-phase2-data-ui-cases.cjs');
const latest = (ctx) => [...ctx.requests].reverse().find((r) => r.path?.endsWith('/autosave') && r.body?.draftSpec)?.body.draftSpec;
async function until(page, read, label) { for(let n=0;n<100;n++) { if(await read())return; await page.waitForTimeout(100); } throw Error('Timeout: '+label); }
function emptySpec() { const s=fixture(), row=s.blocks[0].style.lpRows[2];row.columns.forEach(c=>c.spanDesktop=4);row.columns.push({id:'deep_c',spanDesktop:4});return s; }
async function palette(page) { if(!(await page.locator('[data-lp-add-tab="add"]').isVisible())) await page.locator('[data-lp-inspector-rail-btn="add-components"]').click(); await page.locator('[data-lp-add-tab="add"]').click(); }
async function dragText(ctx) { const page=ctx.page;await palette(page);const target=page.locator('[data-lp-col-id="deep_c"]');await target.scrollIntoViewIfNeeded();await page.locator('[data-lp-quick-card="text"]').dragTo(target);await page.locator('[data-lp-element-library-modal="text"]').waitFor(); }
module.exports=async(h)=>{
  const {step,openHarness,outDir}=h;
  async function runCase(id,title,input,fn) { let error;await h.runCase(id,title,input,async()=>{try{await fn();}catch(e){error=e;throw e;}});if(error)throw error; }
  await runCase('LPB2-G04-UI01','Malformed sidebar DataTransfer is ignored without insert, picker or runtime error',{ payload:{kind:'title'},target:'deep_c',inputType:'synthetic HTML5 DataTransfer for malformed-input boundary' },async()=>{
    const ctx=await open(openHarness,emptySpec()),page=ctx.page;
    await page.locator('[data-lp-col-id="deep_c"]').evaluate(el=>{const dt=new DataTransfer();dt.setData('application/x-lp-sidebar-preset',JSON.stringify({kind:'title'}));const b=el.getBoundingClientRect(),o={bubbles:true,cancelable:true,dataTransfer:dt,clientX:b.left+b.width/2,clientY:b.top+b.height/2};for(const type of ['dragenter','dragover','drop'])el.dispatchEvent(new DragEvent(type,o));});
    await page.waitForTimeout(1500);
    await step('Invalid drop never reaches an insertion handler',{}, {inserted:4,pickers:0,saves:0,errors:[]},async()=>({inserted:await page.locator('[data-lp-section-element]').count(),pickers:await page.locator('[data-lp-element-library-modal]').count(),saves:ctx.requests.filter(r=>r.path?.endsWith('/autosave')).length,errors:ctx.errors}));
  });
  await runCase('LPB2-G04-UI02','Native sidebar drag opens one picker; Escape cancels and a later choice inserts once',{gesture:'mouse HTML5 dragTo',target:'deep_c'},async()=>{
    const ctx=await open(openHarness,emptySpec()),page=ctx.page;
    await dragText(ctx);
    await step('Exactly one picker opens after drop',{},1,()=>page.locator('[data-lp-element-library-modal]').count());
    await page.keyboard.press('Escape');await page.locator('[data-lp-element-library-modal]').waitFor({state:'hidden'});
    await step('Cancel keeps the empty target unchanged',{},0,()=>page.locator('[data-lp-col-id="deep_c"] [data-lp-section-element]').count());
    await dragText(ctx);await page.locator('[data-lp-title-preset]').first().click();
    await page.locator('[data-lp-element-library-modal]').waitFor({state:'hidden'});
    await until(page,()=>latest(ctx)?.blocks.length===6,'one inserted title saved');
    await step('Choice inserts exactly one child in the intended deepest column without ghost click',{}, {targetCount:1,blocks:6,rows:3,errors:[]},async()=>({targetCount:await page.locator('[data-lp-col-id="deep_c"] [data-lp-section-element]').count(),blocks:latest(ctx).blocks.length,rows:latest(ctx).blocks[0].style.lpRows.length,errors:ctx.errors}));
    await page.screenshot({path:path.join(outDir,'native-drag-picker.png')});
  });
  await runCase('LPB2-G04-UI03','Caret movement and Vietnamese composition do not start free dragging',{pointerMove:3,text:'Tiếng Việt có dấu',composition:'DOM composition events plus native text input; not an OS IME certification'},async()=>{
    const ctx=await open(openHarness,fixture()),page=ctx.page;
    const text=page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]');
    await text.dblclick();const box=await text.boundingBox();await page.mouse.move(box.x+8,box.y+8);await page.mouse.down();await page.mouse.move(box.x+11,box.y+8,{steps:3});await page.mouse.up();
    await text.dispatchEvent('compositionstart',{data:''});await text.fill('Tiếng Việt có dấu');await text.dispatchEvent('compositionend',{data:'Tiếng Việt có dấu'});await page.keyboard.press('Tab');
    await until(page,()=>latest(ctx)?.blocks.find(b=>b.id==='left')?.headline==='Tiếng Việt có dấu','composition text saved');
    await step('Text edit preserves free offsets, columns and other content',{}, {text:'Tiếng Việt có dấu',x:24,y:16,spans:[6,6],blocks:5,errors:[]},()=>{const s=latest(ctx);return{text:s.blocks.find(b=>b.id==='left').headline,x:s.meta.elementFreeLayouts['left::headline'].x,y:s.meta.elementFreeLayouts['left::headline'].y,spans:s.blocks[0].style.lpRows[0].columns.map(c=>c.spanDesktop),blocks:s.blocks.length,errors:ctx.errors};});
  });
  await runCase('LPB2-G04-UI04','Splitter and element move handles commit independent properties',{splitter:'root 6/6 -> 7/5',freeMove:{dx:50,dy:25}},async()=>{
    const ctx=await open(openHarness,fixture()),page=ctx.page;
    const splitter=page.locator('[data-lp-row-splitter="root:0"]');await splitter.focus();await page.keyboard.press('ArrowRight');
    await until(page,()=>latest(ctx)?.blocks[0].style.lpRows[0].columns[0].spanDesktop===7,'splitter saved');
    await step('Splitter leaves element offsets unchanged',{}, {spans:[7,5],x:24,y:16},()=>{const s=latest(ctx);return{spans:s.blocks[0].style.lpRows[0].columns.map(c=>c.spanDesktop),x:s.meta.elementFreeLayouts['left::headline'].x,y:s.meta.elementFreeLayouts['left::headline'].y};});
    const text=page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]');await text.click();await page.keyboard.press('Tab');
    const move=page.locator('[data-lp-toolbar-for="left"] [data-lp-vertical-tool="move"]');await move.waitFor();await page.waitForTimeout(600);
    const shell=page.locator('[data-lp-free-id="left::headline"]'),beforeMove=await shell.boundingBox();
    const scale=await page.locator('[data-lp-canvas-root]').evaluate(el=>el.getBoundingClientRect().width/el.offsetWidth),rect=await move.boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+50*scale,y+25*scale,{steps:10});await page.mouse.up();
    await page.waitForTimeout(2200);
    const afterMove=await shell.boundingBox(),painted=await shell.evaluate(el=>{const m=new DOMMatrixReadOnly(getComputedStyle(el).transform);return{x:m.e,y:m.f};});
    const measured={dx:(afterMove.x-beforeMove.x)/scale,dy:(afterMove.y-beforeMove.y)/scale,widthDelta:(afterMove.width-beforeMove.width)/scale};
    await step('Free movement matches the painted baseline with established snap/nudge tolerance and leaves row spans untouched',{cssDelta:{dx:50,dy:25},tolerance:8,measured}, {spans:[7,5],x:true,y:true,savedMatchesPaint:true,width:true,blocks:5,errors:[]},()=>{const s=latest(ctx),p=s.meta.elementFreeLayouts['left::headline'];return{spans:s.blocks[0].style.lpRows[0].columns.map(c=>c.spanDesktop),x:Math.abs(measured.dx-50)<=8,y:Math.abs(measured.dy-25)<=8,savedMatchesPaint:Math.abs(p.x-painted.x)<=1&&Math.abs(p.y-painted.y)<=1,width:Math.abs(measured.widthDelta)<=1,blocks:s.blocks.length,errors:ctx.errors};});
  });
  // Existing functional oracles are retained; only this adapter controls ordering.
  const strict={...h,runCase};
  await require('./landing-page-section-height-cases.cjs')(strict);
  await require('./landing-page-text-resize-cases.cjs')(strict);
  await require('./landing-page-builder-ux-cases.cjs')(strict);
};
