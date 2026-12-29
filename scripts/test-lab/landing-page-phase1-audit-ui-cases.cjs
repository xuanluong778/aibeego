const fs=require('node:fs'),path=require('node:path');
const block=(id)=>({id,type:'Benefits',enabled:true,spacing:'none',background:'#ffffff',variant:'list',headline:id,items:[]});
const row=(id='audit_row',mode='grid12',count=2)=>({id,mode,...(mode==='equal'?{equalCount:count}:{}),gapX:24,gapY:16,columns:Array.from({length:count},(_,i)=>({id:'audit_c'+i,spanDesktop:12/count}))});
const spec=(r,extra={},children=[])=>({version:1,theme:'MODERN',themeTokens:{primary:'#0A3D30',background:'#fff',surface:'#fff',text:'#0F172A',fontFamily:'Arial',radius:'8px'},seo:{title:'Audit fixture',metaDescription:'Test only'},blocks:[{...block('audit_host'),style:{lpRows:[r]}},...children],meta:{clientRevision:1,...extra}});
async function open(openHarness,s){const ctx=await openHarness({width:1720,height:1000});ctx.setCreamParitySpec(s);await ctx.page.getByRole('button',{name:'View Builder Cream Parity',exact:true}).click();await ctx.page.locator('[data-lp-row-config="1"]').first().waitFor();await ctx.page.waitForTimeout(400);return ctx;}
module.exports=async({runCase,step,openHarness,outDir})=>{
await runCase('LPB1-AUD-UI01','Browser: locked right Column cannot resize',{rightLocked:true},async()=>{
 const r=row();r.columns[1].locked=true;const {page}=await open(openHarness,spec(r));
 const handle=page.locator('[data-lp-row-splitter="audit_row:0"]');
 if(await handle.count()){await handle.focus();await page.keyboard.press('ArrowRight');await page.waitForTimeout(200);}
 await page.screenshot({path:path.join(outDir,'audit-locked-splitter.png')});
 await step('Locked neighbor retains both spans',{before:[6,6],key:'ArrowRight'},['6','6'],()=>page.locator('[data-lp-row-config="1"]>[data-lp-col-config="1"]').evaluateAll(els=>els.map(e=>e.dataset.lpColSpan)));
});
await runCase('LPB1-AUD-UI02','Browser: Equal Column deletion rebalances tracks',{mode:'equal',columns:3},async()=>{
 const {page}=await open(openHarness,spec(row('audit_row','equal',3)));
 await page.locator('[data-lp-col-id="audit_c1"]').click({position:{x:10,y:20}});
 await page.locator('[data-lp-inspector-col-delete="1"]').click();await page.waitForTimeout(200);
 await page.screenshot({path:path.join(outDir,'audit-equal-delete.png')});
 await step('Two columns fill two equal tracks',{deleteColumn:'audit_c1'},{columns:2,tracks:2},()=>page.evaluate(()=>{const r=document.querySelector('[data-lp-row-config="1"]');return {columns:r.querySelectorAll(':scope>[data-lp-col-config="1"]').length,tracks:getComputedStyle(r).gridTemplateColumns.trim().split(/\s+/).length};}));
});
await runCase('LPB1-AUD-UI03','Browser: Mobile inherits Tablet gap',{tabletGap:0},async()=>{
 const r={...row(),responsive:{tablet:{gapX:0}}};const {page}=await open(openHarness,spec(r));
 await page.locator('[data-lp-toolbar-btn="tablet"]').click();await page.waitForTimeout(200);
 const tablet=await page.locator('[data-lp-row-config="1"]').evaluate(e=>getComputedStyle(e).columnGap);
 await page.locator('[data-lp-toolbar-btn="mobile"]').click();await page.waitForTimeout(200);
 const mobile=await page.locator('[data-lp-row-config="1"]').evaluate(e=>getComputedStyle(e).columnGap);
 await page.screenshot({path:path.join(outDir,'audit-inheritance.png')});
 await step('No Mobile override means inherit Tablet',{tabletGap:0,mobileOverride:false},{tablet:'0px',mobile:'0px'},()=>({tablet,mobile}));
});
await runCase('LPB1-AUD-UI04','Browser: layout disable covers gap Inspector',{rowLayoutDisabled:true},async()=>{
 const {page}=await open(openHarness,spec(row(),{rowLayoutDisabled:true}));
 await page.locator('[data-lp-row-select-btn="audit_row"]').click();
 await page.locator('[data-lp-row-gap="gapX"]').waitFor();
 await page.screenshot({path:path.join(outDir,'audit-disabled-inspector.png')});
 await step('Gap edit disabled while layout editor disabled',{rowLayoutDisabled:true},{gapDisabled:true},async()=>({gapDisabled:await page.locator('[data-lp-row-gap="gapX"]').isDisabled()}));
});
await runCase('LPB1-AUD-UI05','Browser: adding Text at 80 blocks never deletes existing content',{blocks:80},async()=>{
 const r=row('audit_row','grid12',1);
 const children=Array.from({length:79},(_,i)=>({...block('original_'+i),headline:'Original '+i,sectionPlacement:{sectionId:'audit_host',anchor:{kind:'end'},edge:'after',row:{id:r.id,c:0,colId:r.columns[0].id}}}));
 const {page}=await open(openHarness,spec(r,{},children));
 const originalIds=children.map(e=>e.id);
 await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
 await page.locator('[data-lp-add-tab="layers"]').click();
 await page.locator('[data-lp-tree-col-add="audit_c0"]').click();
 await page.locator('[data-lp-quick-card="text"]').click();
 await page.locator('[data-lp-title-preset]').first().click();await page.waitForTimeout(300);
 const actual=await page.locator('[data-lp-section-element]').evaluateAll(els=>els.map(e=>e.dataset.lpBlockId));
 const missing=originalIds.filter(id=>!actual.includes(id)),added=actual.filter(id=>!originalIds.includes(id));
 fs.writeFileSync(path.join(outDir,'audit-text-limit-actual.json'),JSON.stringify({originalIds,actual,missing,added},null,2));
 await page.screenshot({path:path.join(outDir,'audit-text-limit.png')});
 await step('Original 79 children remain and no new child is accepted',{blocks:80,action:'click title preset'},{missing:[],added:[]},()=>({missing,added}));
});
};
