// Correct two invalid assumptions in the first test draft. Preserve historical
// failures: a north edge is bounded by its parent, and widening with larger type
// does not promise a single line. Expected geometry is computed BEFORE dragging.
const fs=require('fs'),path=require('path');
const file=path.join(__dirname,'ui-cases.cjs');let t=fs.readFileSync(file,'utf8');
t=t.replace("const undo=async",`const northRoom=w=>w.evaluate(n=>{const p=n.closest('[data-lp-item-id]')||n.closest('[data-lp-col-config="1"]')||n.closest('[data-lp-section-chrome="1"]')||n.closest('[data-lp-block-slot]')||n.closest('[data-lp-canvas-root]');return p?n.getBoundingClientRect().top-p.getBoundingClientRect().top:Infinity;});
const undo=async`);
t=t.replace("dy=corner.includes('n')?-delta:delta,after=await drag", "dy=corner.includes('n')?-delta:delta,room=await northRoom(w),expectedDelta=corner.includes('n')&&delta>0?Math.min(delta,room):delta,after=await drag");
t=t.replace("{before,after,dy}","{before,after,dy,room,expectedDelta}").replace("after.height-before.height-delta","after.height-before.height-expectedDelta");
t=t.replace("dy=corner.includes('n')?-40:40,after=await drag", "dy=corner.includes('n')?-40:40,room=await northRoom(w),expectedHeight=corner.includes('n')?Math.min(40,room):40,after=await drag");
t=t.replace("{before,after,dx,dy}","{before,after,dx,dy,room,expectedHeight}").replace("after.height-before.height-40","after.height-before.height-expectedHeight");fs.writeFileSync(file,t);
const f=path.join(__dirname,'other-cases.cjs');t=fs.readFileSync(f,'utf8');t=t.replace("'Mở rộng khung: chữ lớn hơn và về một dòng'","'Mở rộng khung theo hướng kéo, chữ lớn hơn; xuống dòng tự nhiên'").replace("{oneLine:true,fontGrew:true,text:true}","{width:true,heightStable:true,fontGrew:true,text:true}").replace("oneLine:await lines(t)===1,","width:Math.abs((await w.boundingBox()).width-before.width-140)<=4,heightStable:Math.abs((await w.boundingBox()).height-before.height)<=4,");fs.writeFileSync(f,t);
