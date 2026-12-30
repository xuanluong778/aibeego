const path=require('node:path');
const make=blocks=>({version:1,theme:'MINIMAL',seo:{title:'Audit fixture',metaDescription:'Audit'},themeTokens:{primary:'#0284c7',background:'#fff',surface:'#fff',text:'#172b26'},blocks,meta:{clientRevision:1}});
const row=n=>({id:'r',mode:'grid12',nativeFlow:'custom',columns:Array.from({length:n},(_,i)=>({id:'c'+i,spanDesktop:12/n}))});
const host=r=>({id:'h',type:'Benefits',enabled:true,headline:'',subheadline:'',items:[],spacing:'md',style:{lpRows:[r]}});
const child=(id,c=0)=>({id,type:'Benefits',enabled:true,headline:id.toUpperCase(),items:[],spacing:'none',sectionPlacement:{sectionId:'h',anchor:{kind:'end'},edge:'after',row:{id:'r',c,colId:'c'+c}}});
async function open(openHarness,data){const c=await openHarness({width:1720,height:1050});c.page.setDefaultTimeout(7000);c.setCreamParitySpec(data);await c.page.getByRole('button',{name:'View Builder Cream Parity',exact:true}).click();await c.page.locator('[data-lp-canvas-root]').waitFor();return c;}
const latest=c=>c.requests.filter(r=>r.method!=='GET'&&r.body?.draftSpec).at(-1)?.body.draftSpec;
const visibleOrder=p=>p.locator('[data-lp-col-id="c0"]').first().evaluate(col=>Array.from(col.children).filter(e=>e.hasAttribute('data-lp-section-element')).map(e=>e.getAttribute('data-lp-block-id')));
module.exports=async({runCase,step,openHarness,outDir})=>{
await runCase('AUD-UI01','Mouse drag reorder phải thắng thứ tự flowOrder cũ',{initial:['a','b'],gesture:'real mouse on Move handle; b before a'},async()=>{
 const r=row(1);r.columns[0].flowOrder=['element:a','element:b'];const c=await open(openHarness,make([host(r),child('a'),child('b')])),p=c.page;
 await p.evaluate(()=>{window.__auditMoves=[];window.addEventListener('lp-section-row-move',e=>window.__auditMoves.push(e.detail));});
 const a=p.locator('[data-lp-section-element][data-lp-block-id="a"]');await p.locator('[data-lp-tree-element="b"]').click();await p.waitForTimeout(700);
 const move=p.locator('[data-lp-toolbar-for="b"] [data-lp-vertical-tool="move"]');await move.waitFor();const start=await move.boundingBox(),target=await a.boundingBox();
 await p.mouse.move(start.x+start.width/2,start.y+start.height/2);await p.mouse.down();await p.mouse.move(target.x+target.width*.35,target.y+3,{steps:18});await p.mouse.up();await p.waitForTimeout(2300);
 await p.screenshot({path:path.join(outDir,'audit-drag-order.png')});
 await step('Actual mouse gesture emitted Row move',{},true,()=>p.evaluate(()=>window.__auditMoves.length>0));
 await step('Autosave stores reordered block list',{},['b','a'],()=>latest(c)?.blocks.filter(b=>b.sectionPlacement).map(b=>b.id));
 await step('Canvas renders the requested order',{},['b','a'],()=>visibleOrder(p));
});
await runCase('AUD-UI02','D03 custom merge giữ nội dung cột2 trước phần gộp',{layout:'4-4-4 -> 6-6',column2:'Mô tả cột2',column3:'X'},async()=>{
 const r=row(3);r.columns[0].nativeSlots=['headline'];r.columns[1].nativeSlots=['subheadline'];r.columns[2].flowOrder=['element:x'];const h={id:'h',type:'Hero',enabled:true,headline:'Tiêu đề',subheadline:'Mô tả cột2',style:{lpRows:[r]}};
 const c=await open(openHarness,make([h,child('x',2)])),p=c.page;await p.locator('[data-lp-tree-row-add-col="r"]').click();await p.locator('[data-lp-custom-ratios]').fill('6-6');await p.locator('[data-lp-custom-apply]').click();await p.locator('[data-lp-preset-reduce-preview]').waitFor();await p.locator('[data-lp-preset-reduce-confirm]').click();await p.waitForTimeout(400);
 await p.screenshot({path:path.join(outDir,'audit-merge-order.png')});
 await step('Canvas order in surviving column',{},['native:subheadline','element:x'],()=>p.locator('[data-lp-col-id="c1"]').first().evaluate(col=>Array.from(col.children).filter(e=>e.hasAttribute('data-lp-section-element')||e.hasAttribute('data-lp-native-slot')).map(e=>e.hasAttribute('data-lp-native-slot')?'native:'+e.getAttribute('data-lp-native-slot'):'element:'+e.getAttribute('data-lp-block-id'))));
});
await runCase('AUD-UI03','Preset card không được thay span cột đã khóa',{locked:'c0',before:[6,6],preset:'large-left'},async()=>{
 const r=row(2);r.columns[0].locked=true;const c=await open(openHarness,make([host(r),child('a'),child('b',1)])),p=c.page;await p.locator('[data-lp-tree-row-add-col="r"]').click();const preset=p.locator('[data-lp-preset-card="large-left"]');await preset.waitFor();if(!await preset.isDisabled())await preset.click();await p.waitForTimeout(450);await p.screenshot({path:path.join(outDir,'audit-locked-column.png')});
 await step('Locked column and sibling spans unchanged',{},['6','6'],()=>p.locator('[data-lp-section-row="r"] > [data-lp-col-config]').evaluateAll(es=>es.map(e=>e.getAttribute('data-lp-col-span'))));
});
await runCase('AUD-UI04','Ẩn rồi hiện lại Row native không được đổi layout của trang',{fixture:'Hero split-left native preserve',actions:['hide-all','hide-all']},async()=>{
 const c=await open(openHarness,make([{id:'h',type:'Hero',enabled:true,variant:'split-left',headline:'Dịch vụ chân mày',subheadline:'Nội dung kiểm tra',body:'Thương hiệu thử',ctaLabel:'Nhận tư vấn',ctaUrl:'#lead',imageUrl:null}])),p=c.page;await p.emulateMedia({reducedMotion:'reduce'});await p.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'});await p.waitForTimeout(600);
 const geometry=()=>p.locator('[data-lp-canvas-root]').evaluate(root=>{const list=Array.from(root.querySelectorAll('[data-lp-inline-field]')).filter(e=>e.getBoundingClientRect().height);return list.map(e=>{const r=e.getBoundingClientRect();return[e.getAttribute('data-lp-inline-field'),Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)];});});const before=await geometry();const id=await p.locator('[data-lp-tree-row]').first().getAttribute('data-lp-tree-row');
 for(let i=0;i<2;i++){await p.locator(`[data-lp-tree-menu-btn="${id}"]`).click();await p.locator(`[data-lp-tree-menu-for="${id}"] [data-lp-tree-menu-action="hide-all"]`).click();await p.waitForTimeout(350);}
 await p.screenshot({path:path.join(outDir,'audit-native-hide-show.png')});await step('Geometry restored after hide/show',{},before,geometry);
});
};
