const path=require('node:path');
const {fixture,open}=require('./landing-page-phase2-data-ui-cases.cjs');
function responsiveFixture(){const spec=fixture(),row=spec.blocks[0].style.lpRows[0];row.padding={top:12,left:8,right:8,bottom:12};row.responsive={tablet:{gapX:0,padding:{top:0}},mobile:{bgType:'transparent',gapY:0}};spec.meta.inlineTextStyles['middle::headline']={fontSize:26};spec.meta.responsiveInlineTextStyles={'left::headline':{tablet:{fontSize:20},mobile:{fontSize:16}},'middle::headline':{tablet:{fontSize:19}}};return spec;}
async function mountPublic(ctx,spec){const {page}=ctx;await page.getByRole('button',{name:'View Draft Preview',exact:true}).click();await page.evaluate(spec=>{window.__lpPublicPayload={spec,chatbotConfig:null,formVersions:{}};},spec);await page.getByRole('button',{name:'View Public',exact:true}).click();await page.locator('[data-lp-public-root]').waitFor();await page.waitForTimeout(150);}
async function paint(page,scope='[data-lp-public-root]'){return page.locator(scope).evaluate(root=>{const row=root.querySelector('[data-lp-section-row="root"]'),left=root.querySelector('[data-lp-element-id="left::headline"]'),middle=root.querySelector('[data-lp-element-id="middle::headline"]'),a=root.querySelector('[data-lp-col-id="root_a"]'),b=root.querySelector('[data-lp-col-id="root_b"]'),rc=getComputedStyle(row),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();return {font:parseFloat(getComputedStyle(left).fontSize),inheritedFont:parseFloat(getComputedStyle(middle).fontSize),gap:parseFloat(rc.columnGap),top:parseFloat(rc.paddingTop),spans:[a,b].map(n=>getComputedStyle(n).gridColumnStart),stacked:br.y>ar.y+2,overflow:root.scrollWidth>root.clientWidth+1};});}
module.exports=async h=>{
  const{step,openHarness,outDir}=h;
  async function run(id,title,input,fn){let error;await h.runCase(id,title,input,async()=>{try{await fn();}catch(e){error=e;throw e;}});if(error)throw error;}
  await run('LPB2-G07-RUI01','Native rows and inline overrides use exact public breakpoints',{widths:[1024,1023,768,767,390,360],desktopFont:24,tabletFont:20,mobileFont:16},async()=>{
    const ctx=await openHarness(),{page}=ctx;await mountPublic(ctx,responsiveFixture());
    for(const width of [1024,1023,768,767,390,360]){
      await page.setViewportSize({width,height:1000});await page.waitForTimeout(150);const mobile=width<768,tablet=width>=768&&width<1024;
      if(width===1023)require('./events.cjs').emit({type:'observation',title:'G07 public paint diagnosis',actual:await page.locator('[data-lp-public-root]').evaluate(root=>({viewport:root.querySelector('[data-lp-mode]')?.getAttribute('data-lp-viewport'),nodes:[...root.querySelectorAll('[data-lp-element-id="left::headline"],[data-lp-element-id="middle::headline"]')].map(n=>({tag:n.tagName,inline:n.style.fontSize,computed:getComputedStyle(n).fontSize,field:n.getAttribute('data-lp-inline-field'),html:n.outerHTML.slice(0,350)}))}))});
      await step('Public native layout/style at '+width+'px',{width},{font:mobile?16:tablet?20:24,inheritedFont:mobile||tablet?19:26,gap:mobile||tablet?0:24,top:mobile||tablet?0:12,spans:mobile?['span 12','span 12']:['span 6','span 6'],stacked:mobile,overflow:false},()=>paint(page));
    }
    await step('No browser runtime errors',{},[],()=>ctx.errors.filter(e=>e.startsWith('pageerror:')));await page.screenshot({path:path.join(outDir,'g07-public-mobile.png'),fullPage:true});
  });
  await run('LPB2-G07-RUI02','Device switcher and preview/public keep native styles at matching effective viewport',{devices:['tablet','mobile','desktop'],mutations:0},async()=>{
    const spec=responsiveFixture(),ctx=await open(openHarness,spec),{page}=ctx,before=ctx.requests.filter(r=>r.path?.endsWith('/autosave')).length;
    for(const [device,font,gap] of [['tablet',20,0],['mobile',16,0],['desktop',24,24]]){
      await page.locator('[data-lp-toolbar-btn="'+device+'"]').click();await page.waitForTimeout(150);
      await step('Builder device '+device+' applies only the selected responsive presentation',{device},{font,gap},async()=>{const r=await paint(page,'[data-lp-canvas-root]');return {font:r.font,gap:r.gap};});
      await page.locator('[data-lp-preview-switch]').click();await page.locator('[data-lp-preview-full-canvas]').waitFor();
      await step('Preview '+device+' has matching style',{device},{font,gap},async()=>{const r=await paint(page,'[data-lp-preview-full-canvas]');return {font:r.font,gap:r.gap};});
      await page.locator('[data-lp-preview-switch]').click();await page.locator('[data-lp-canvas-root]').waitFor();
    }
    await page.waitForTimeout(1000);await step('Switching devices/preview never creates a content edit',{},before,()=>ctx.requests.filter(r=>r.path?.endsWith('/autosave')).length);
  });
  await run('LPB2-G07-RUI03','Imported HTML CSS stays isolated and follows effective container width',{font:{desktop:40,mobile:20},cssScope:'shadow DOM'},async()=>{
    const spec=fixture();spec.blocks=[];spec.meta={htmlSource:'<html><head><style>body{background:#abcdef}h1{color:#123456;font-size:40px}@media(max-width:767px){h1{font-size:20px}}</style></head><body><h1>HTML parity heading</h1><script>window.__lpHtmlScriptRan=true</script></body></html>'};
    const ctx=await openHarness(),{page}=ctx,bg=await page.locator('body').evaluate(n=>getComputedStyle(n).backgroundColor);await mountPublic(ctx,spec);
    for(const width of [1024,767,390]){await page.setViewportSize({width,height:900});await page.waitForTimeout(150);await step('HTML CSS container breakpoint '+width,{width},{font:width<768?20:40,color:'rgb(18, 52, 86)',outerBackground:bg,script:false},async()=>({font:await page.getByRole('heading',{name:'HTML parity heading',exact:true}).evaluate(n=>parseFloat(getComputedStyle(n).fontSize)),color:await page.getByRole('heading',{name:'HTML parity heading',exact:true}).evaluate(n=>getComputedStyle(n).color),outerBackground:await page.locator('body').evaluate(n=>getComputedStyle(n).backgroundColor),script:await page.evaluate(()=>window.__lpHtmlScriptRan===true)}));}
    await step('HTML has no browser runtime error',{},[],()=>ctx.errors.filter(e=>e.startsWith('pageerror:')));
  });
  await run('LPB2-G07-RUI04','Inspector shell boundary does not change the selected editing device or lose the panel',{shellWidths:[1279,1280],chosenDevice:'desktop'},async()=>{
    const ctx=await open(openHarness,fixture()),{page}=ctx;await page.locator('[data-lp-toolbar-btn="desktop"]').click();
    await page.setViewportSize({width:1279,height:1000});await page.waitForTimeout(150);await page.locator('[data-lp-toolbar-btn="inspector"]').click();await page.locator('[data-lp-inspector-drawer]').waitFor();
    await step('Narrow shell provides one visible drawer and preserves Desktop canvas',{}, {drawers:1,desktop:true},async()=>({drawers:await page.locator('[data-lp-inspector-drawer]:visible').count(),desktop:await page.locator('[data-lp-viewport-min="360"]').getAttribute('data-lp-viewport')==='desktop'}));
    await page.keyboard.press('Escape');await page.setViewportSize({width:1280,height:1000});await page.waitForTimeout(150);
    await step('Desktop shell restores the docked panel without a duplicate drawer',{}, {drawers:0,panel:true,desktop:true},async()=>({drawers:await page.locator('[data-lp-inspector-drawer]:visible').count(),panel:await page.locator('[data-lp-inspector-panel-open="1"]').isVisible(),desktop:await page.locator('[data-lp-viewport-min="360"]').getAttribute('data-lp-viewport')==='desktop'}));
  });
  await run('LPB2-G07-RUI05','Two renderers with the same block IDs keep independent viewport CSS',{instances:['desktop','tablet'],sameSpec:true},async()=>{
    const ctx=await openHarness(),{page}=ctx;await page.evaluate(spec=>{window.__lpPublicPayload={spec,chatbotConfig:null};},responsiveFixture());await page.getByRole('button',{name:'View Dual Responsive',exact:true}).click();await page.locator('[data-qa-dual-tablet] [data-lp-col-id="root_a"]').waitFor();
    await step('The Tablet CSS never overrides Desktop in another renderer',{}, {desktop:{font:24,middle:26},tablet:{font:20,middle:19}},async()=>{const read=scope=>page.locator(scope).evaluate(root=>({font:parseFloat(getComputedStyle(root.querySelector('[data-lp-element-id="left::headline"]')).fontSize),middle:parseFloat(getComputedStyle(root.querySelector('[data-lp-element-id="middle::headline"]')).fontSize)}));return {desktop:await read('[data-qa-dual-desktop]'),tablet:await read('[data-qa-dual-tablet]')};});
  });
};
module.exports.fixture=responsiveFixture;
module.exports.mountPublic=mountPublic;
