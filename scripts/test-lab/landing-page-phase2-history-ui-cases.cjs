const { isDeepStrictEqual } = require('node:util');
const { fixture, open, menu } = require('./landing-page-phase2-data-ui-cases.cjs');
const model=ctx=>[...ctx.requests].reverse().find(r=>r.path?.endsWith('/autosave')&&r.body?.draftSpec)?.body.draftSpec;
async function until(page,read,title){for(let i=0;i<120;i++){if(await read())return;await page.waitForTimeout(100);}throw Error('Timeout: '+title);}
const spans=page=>page.locator('[data-lp-section-row="root"] > [data-lp-col-config="1"]').evaluateAll(nodes=>nodes.map(n=>Number(n.getAttribute('data-lp-col-span'))));
async function edit(page,id,text,blur=true){const node=page.locator(`[data-lp-element-id="${id}::headline"][data-lp-inline-field="headline"]`);await node.dblclick();await node.fill(text);if(blur)await page.keyboard.press('Tab');}
async function baseline(ctx){await ctx.page.locator('[data-lp-toolbar-btn="save"]').click();await until(ctx.page,()=>!!model(ctx),'baseline ACK');return structuredClone(model(ctx));}
async function expand(page){if(!(await page.locator('[data-lp-tree-row="root"]').isVisible()))await page.locator('[data-lp-tree-toggle="sec:host"]').click();}
async function beginSplitter(page,tracks=2){const splitter=page.locator('[data-lp-row-splitter="root:0"]');await splitter.scrollIntoViewIfNeeded();const row=page.locator('[data-lp-section-row="root"]'),rect=await splitter.boundingBox(),step=await row.evaluate(el=>{const b=el.getBoundingClientRect(),s=b.width/el.offsetWidth;return(b.width+parseFloat(getComputedStyle(el).columnGap)*s)/12;});const x=rect.x+rect.width/2,y=rect.y+rect.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+step*tracks,y,{steps:16});await page.waitForTimeout(150);}
module.exports=async h=>{
  const{step,openHarness}=h;
  async function run(id,title,input,fn){let error;await h.runCase(id,title,input,async()=>{try{await fn();}catch(e){error=e;throw e;}});if(error)throw error;}
  await run('LPB2-G05-HUI01','Whole Section duplicate Undo/Redo restores stable copied IDs and original links',{action:'tree duplicate; toolbar Undo/Redo'},async()=>{
    const ctx=await open(openHarness,fixture()),page=ctx.page,before=await baseline(ctx);
    await menu(page,'host','duplicate');await until(page,()=>model(ctx)?.blocks.length===10,'clone ACK');const cloned=structuredClone(model(ctx).blocks);
    await page.locator('[data-lp-toolbar-btn="undo"]').click();await until(page,()=>model(ctx)?.blocks.length===5,'Undo ACK');
    await step('One Undo restores the original graph exactly',{},true,()=>isDeepStrictEqual(model(ctx).blocks,before.blocks));
    await page.locator('[data-lp-toolbar-btn="redo"]').click();await until(page,()=>model(ctx)?.blocks.length===10,'Redo ACK');
    await step('Redo uses the same copied IDs and complete structure',{},true,()=>isDeepStrictEqual(model(ctx).blocks,cloned));
  });
  await run('LPB2-G05-HUI02','Deleting parent Column is a single reversible subtree transaction',{column:'root_b',descendantRows:2},async()=>{
    const ctx=await open(openHarness,fixture()),page=ctx.page,before=await baseline(ctx);await expand(page);
    await menu(page,'root_b','delete');await until(page,()=>model(ctx)?.blocks.length===2,'delete ACK');
    await step('Delete removes only the selected branch',{}, {ids:['host','left'],rows:1},()=>({ids:model(ctx).blocks.map(b=>b.id),rows:model(ctx).blocks[0].style.lpRows.length}));
    await page.locator('[data-lp-toolbar-btn="undo"]').click();await until(page,()=>model(ctx)?.blocks.length===5,'restore ACK');
    await step('One Undo restores all original IDs, styles and nested placements',{}, {graph:true,styles:true,rows:3},()=>({graph:isDeepStrictEqual(model(ctx).blocks,before.blocks),styles:isDeepStrictEqual(model(ctx).meta.inlineTextStyles,before.meta.inlineTextStyles),rows:model(ctx).blocks[0].style.lpRows.length}));
    await page.locator('[data-lp-toolbar-btn="redo"]').click();await until(page,()=>model(ctx)?.blocks.length===2,'delete Redo ACK');
    await step('Redo never resurrects another branch',{},['host','left'],()=>model(ctx).blocks.map(b=>b.id));
  });
  await run('LPB2-G05-HUI03','Undo while splitter is held cancels its preview and late pointerup cannot reapply it',{preview:'6/6 -> 8/4',shortcut:'Control+z before pointerup'},async()=>{
    const ctx=await open(openHarness,fixture()),page=ctx.page;
    try{
      await beginSplitter(page);await step('Gesture preview changed only the expected pair',{},[8,4],()=>spans(page));
      await page.keyboard.press('Control+z');await page.waitForTimeout(150);
      await step('Undo cancels active splitter before restoring history',{},[6,6],()=>spans(page));
      await page.mouse.up();await page.waitForTimeout(1400);
      await step('Late pointerup cannot recreate the canceled preview',{}, {spans:[6,6],savedPreview:false},async()=>({spans:await spans(page),savedPreview:!!model(ctx)&&model(ctx).blocks[0].style.lpRows[0].columns[0].spanDesktop!==6}));
    }finally{await page.mouse.up().catch(()=>{});}
  });
  await run('LPB2-G05-HUI04','Many splitter frames make one history transaction; Escape preserves Redo',{frames:16,pair:'6/6 -> 8/4'},async()=>{
    const ctx=await open(openHarness,fixture()),page=ctx.page;
    await beginSplitter(page);await page.mouse.up();await until(page,()=>model(ctx)?.blocks[0].style.lpRows[0].columns[0].spanDesktop===8,'splitter ACK');
    await page.locator('[data-lp-toolbar-btn="undo"]').click();await until(page,async()=>isDeepStrictEqual(await spans(page),[6,6]),'one Undo');
    await step('One Undo restores all splitter frames',{},[6,6],()=>spans(page));
    await beginSplitter(page);await page.keyboard.press('Escape');await page.mouse.up();
    await step('Cancel restores geometry and keeps the existing Redo branch',{}, {spans:[6,6],redo:true},async()=>({spans:await spans(page),redo:await page.locator('[data-lp-toolbar-btn="redo"]').isEnabled()}));
    await page.locator('[data-lp-toolbar-btn="redo"]').click();await until(page,async()=>isDeepStrictEqual(await spans(page),[8,4]),'redo pair');
    await step('Redo restores the committed pair rather than a live frame',{},[8,4],()=>spans(page));
  });
  await run('LPB2-G05-HUI05','Inline Ctrl+Z flushes live text; a new edit invalidates the old Redo branch',{editing:'before blur',newBranch:'middle'},async()=>{
    const ctx=await open(openHarness,fixture()),page=ctx.page;
    await edit(page,'left','EDIT-A2',false);await page.keyboard.press('Control+z');
    await page.waitForTimeout(100);
    console.log('INLINE_UNDO_DIAGNOSTIC '+JSON.stringify({dom:await page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').evaluate(el=>({text:el.textContent,editing:el.getAttribute('data-lp-inline-editing'),active:document.activeElement===el})),saved:model(ctx)?.blocks.find(b=>b.id==='left')?.headline}));
    await step('Undo restores the canvas text without a stale blur commit',{},'left',()=>page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').textContent());
    await page.keyboard.press('Control+Shift+z');
    await step('Redo restores the same inline edit',{},'EDIT-A2',()=>page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').textContent());
    await page.keyboard.press('Control+z');await edit(page,'middle','NEW-BRANCH');
    await step('A new edit disables stale Redo',{},false,()=>page.locator('[data-lp-toolbar-btn="redo"]').isEnabled());
    await until(page,()=>model(ctx)?.blocks.find(b=>b.id==='middle')?.headline==='NEW-BRANCH','branch ACK');
    await step('New branch preserves the restored original text',{},'left',()=>model(ctx).blocks.find(b=>b.id==='left').headline);
  });
  await run('LPB2-G05-HUI06','Duplicate Row retains per-field styles, offsets and independent groups before Undo/Redo',{row:'root',group:'two fields on left'},async()=>{
    const spec=fixture();spec.blocks[1].subheadline='Second field';spec.blocks[0].style.lpElementGroups=JSON.stringify([{id:'group-original',boxKey:'host/0.1',members:['left::field:headline','left::field:subheadline']}]);
    const ctx=await open(openHarness,spec),page=ctx.page;await expand(page);await menu(page,'root','duplicate');await until(page,()=>model(ctx)?.blocks.length===9,'row duplicate ACK');
    const duplicated=structuredClone(model(ctx));
    await step('Duplicated Row subtree retains styles and owns its group references',{}, {rows:6,style:24,offset:24,groups:2,distinctGroups:true,membersNew:true},()=>{
      const s=model(ctx),left=s.blocks.find(b=>b.id!=='left'&&b.headline==='left'),groups=JSON.parse(s.blocks[0].style.lpElementGroups),copied=groups.find(g=>g.id!=='group-original');
      return{rows:s.blocks[0].style.lpRows.length,style:s.meta.inlineTextStyles[left.id+'::headline']?.fontSize??null,offset:s.meta.elementFreeLayouts[left.id+'::headline']?.x??null,groups:groups.length,distinctGroups:new Set(groups.map(g=>g.id)).size===2,membersNew:!!copied&&copied.members.every(key=>key.startsWith(left.id+'::'))};
    });
    await page.locator('[data-lp-toolbar-btn="undo"]').click();await until(page,()=>model(ctx)?.blocks.length===5,'row Undo ACK');
    await page.locator('[data-lp-toolbar-btn="redo"]').click();await until(page,()=>model(ctx)?.blocks.length===9,'row Redo ACK');
    await step('Redo preserves copied Row/Column/group identities',{},true,()=>isDeepStrictEqual(model(ctx).blocks,duplicated.blocks));
  });
};
