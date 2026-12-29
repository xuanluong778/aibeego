const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { spawnSync, spawn } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('./events.cjs');
const B = require('./spa-review-g0/baseline.cjs');
const id = process.argv.find(x => /^[a-f0-9]{12}$/.test(x));
const captureOnly = process.argv.includes('--capture-only');
if (!id) throw Error('Missing run ID');
const root = B.root, out = path.join(root, 'tmp/test-lab', id), origin = 'http://127.0.0.1:8080';
const releaseDir = path.join(root, 'tmp/lp-ai-p0-local-release');
fs.mkdirSync(out, { recursive: true });
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const release = JSON.parse(fs.readFileSync(path.join(releaseDir, 'deployed.json'), 'utf8'));
const initial = JSON.parse(fs.readFileSync(path.join(releaseDir, 'baseline.json'), 'utf8'));
let baseline, browser, ctx, original, copy, saved, response, lockInfo, failed = false;
const requests = [], forwardedWrites = [], errors = [];
const brief = require('./lp-ai-p0/fixture.cjs').brief;
function docker(args, input) {
  const r = spawnSync('docker', args, { input, encoding: 'utf8', windowsHide: true, timeout: 30000, maxBuffer: 12e6 });
  if (r.status !== 0) throw Error('Docker operation failed: ' + args[0]); return r.stdout.trim();
}
function pageData() {
  const sql = `BEGIN READ ONLY; SET LOCAL statement_timeout='5s'; SELECT json_build_object('draft',p.draft_spec,'published',p.published_spec,'templateId',p.template_id,'template',coalesce(t.published_definition,t.definition),'updatedAt',p.updated_at) FROM landing_pages p LEFT JOIN landing_page_templates t ON p.template_id=t.id WHERE p.id='2a68892a-e811-4647-a29c-600827b46cc8'; ROLLBACK;`;
  const data = JSON.parse(docker(['exec','-i','marketingspa-postgres','sh','-c','exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -X -qAt'], sql));
  return { data, draftHash: sha(JSON.stringify(data.draft)), publishedHash: sha(JSON.stringify(data.published)) };
}
async function step(title, input, expected, fn) {
  let actual;
  try { actual = await fn(); require('node:assert/strict').deepEqual(actual, expected); emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' }); }
  catch (e) { emit({ type: 'assertion', title, input, expected, actual: actual ?? e.message, status: 'FAILED' }); throw e; }
}
async function test(caseId, title, fn) {
  return context.run(caseId, async () => {
    emit({ type: 'case-start', id: caseId, title, input: { origin, copyOnly: true }, layer: 'Deployed Next production + actual service/provider; auth/autosave/credit fixture' });
    try { await fn(); emit({ type: 'case-end', status: 'PASS' }); }
    catch (e) { await ctx?.pages()[0]?.screenshot({ path: path.join(out, 'failure-'+caseId+'.png'), fullPage: true }).catch(()=>{}); emit({ type: 'case-end', status: 'FAILED', error: e.stack }); throw e; }
  });
}
async function liveGeneration(snapshot) {
  const script = fs.readFileSync(path.join(__dirname, 'lp-ai-p0/live-ai.cjs'), 'utf8');
  const child = spawn('docker', ['exec', '-i', 'marketingspa-api', 'node', '-e', script], { windowsHide: true, stdio: ['pipe','pipe','pipe'] });
  let stdout = '', stderr = '';
  child.stdout.on('data', d => { stdout += d; }); child.stderr.on('data', d => { stderr += d; });
  const timeout = setTimeout(() => child.kill(), 140000);
  child.stdin.end(JSON.stringify({ brief, snapshot, template: original.data.template }));
  const code = await new Promise((res, rej) => { child.on('error',rej); child.on('close',res); }); clearTimeout(timeout);
  const line = stdout.split(/\r?\n/).find(x => x.startsWith('P0_LIVE_RESULT '));
  if (code !== 0 || !line) throw Error('AI service child did not return a valid response: '+stderr.slice(-500));
  const data = JSON.parse(line.slice(15));
  fs.writeFileSync(path.join(out, 'real-ai-response.json'), JSON.stringify(data, null, 2));
  return data;
}
async function cleanup() {
  const problems = [];
  try { await ctx?.close(); await browser?.close(); } catch (e) { problems.push(e.message); }
  let unchanged = false, source = false, runtime = false;
  try { const after = pageData(); unchanged = after.draftHash === original.draftHash && after.publishedHash === original.publishedHash; source = eq(baseline.source, B.source()); runtime = eq(baseline.runtime, B.runtime()); } catch (e) { problems.push(e.message); }
  copy = null; saved = null;
  const actual = { browserClosed: !browser?.isConnected(), originalPageUnchanged: unchanged, sourceUnchanged: source, deployedRuntimeRetained: runtime, forwardedWrites, copyReleased: copy === null && saved === null, errors: problems };
  const expected = { browserClosed: true, originalPageUnchanged: true, sourceUnchanged: true, deployedRuntimeRetained: true, forwardedWrites: [], copyReleased: true, errors: [] };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual },null,2)); emit({ type: 'cleanup', status, expected, actual }); return status === 'PASS';
}
if (process.argv.includes('--cleanup-only')) { throw Error('Cleanup requires original in-memory state; inspect preserved baseline manually.'); }
else (async () => {
  try {
    baseline = { source: B.source(), runtime: B.runtime() };
    original = pageData();
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify({ ...baseline, draftHash: original.draftHash, publishedHash: original.publishedHash }, null, 2));
    if (!captureOnly) await test('LOCAL-01', 'Runtime web mới và baseline vùng bảo vệ', async () => {
      await step('Health và routes', { paths: ['/login','/landing-pages','/api/v1/health','/api/v1/ready'] }, [200,200,200,200], () => Promise.all(['/login','/landing-pages','/api/v1/health','/api/v1/ready'].map(async p => (await fetch(origin+p,{signal:AbortSignal.timeout(20000)})).status)));
      await step('Image/build ID và các container khác', {}, { image: true, buildId: true, othersKept: true, envKept: true, apiPinned: true }, () => {
        const c = JSON.parse(docker(['inspect','marketingspa-web']))[0]; const now = B.runtime();
        const api=now.find(n=>n.name==='marketingspa-api');
        const expectedApi=initial.runtime.find(n=>n.name==='marketingspa-api');
        return { image: c.Image === release.imageId, buildId: docker(['exec','marketingspa-web','cat','/app/apps/web/.next/BUILD_ID']) === release.buildId, othersKept: initial.runtime.filter(x=>x.name!=='marketingspa-web'&&!(release.apiImageId&&x.name==='marketingspa-api')).every(b=>now.some(n=>eq(n,b))), envKept: sha(JSON.stringify(c.Config.Env.slice().sort())) === initial.envDigest, apiPinned: api.image===(release.apiImageId||expectedApi.image)&&api.envDigest===(release.apiEnvDigest||expectedApi.envDigest) };
      });
    });
    await test(captureOnly ? 'EVD-CAP01' : 'LOCAL-02', 'AI thật trên copy trang Sương Spa', async () => {
      copy = structuredClone(original.data.draft);
      for (const b of copy.blocks) if (b.type === 'LeadForm') b.crm = { pipelineId: 'isolated-test-only', autoAssign: false };
      const boxBlock = copy.blocks.find(b=>b.type==='Benefits'&&!b.hidden&&b.items?.length>=3);
      lockInfo = { blockId: boxBlock.id, itemId: boxBlock.items[2].id, title: boxBlock.items[2].title };
      copy.meta ||= {}; copy.meta.elementLocked = { ...copy.meta.elementLocked, [`${boxBlock.id}::item:${lockInfo.itemId}`]: true };
      saved = structuredClone(copy);
      response = await liveGeneration(copy);
      const hero = copy.blocks.find(b=>b.type==='Hero');
      const p = response.proposals.find(p=>p.slotId===`${hero.id}::headline`);
      if (captureOnly) {
        await step('Ghi được response/evidence để điều tra, không phải nghiệm thu AI', { brand: brief.brandName, service: brief.productName }, { providerSucceeded: true, capturesSaved: true }, () => ({ providerSucceeded: response.telemetry.successfulCalls > 0, capturesSaved: response.captures?.some(c => c.proposals?.length > 0) === true }));
        return;
      }
      await step('Provider thành công và có đề xuất H1 đúng ngành', { brand: brief.brandName, service: brief.productName, copyBlocks: copy.blocks.length }, { configured: true, providerSucceeded: true, hasAiSlots: true, h1Spa: true, h1NotCourse: true, protected: true }, () => ({ configured: response.telemetry.configured, providerSucceeded: response.telemetry.successfulCalls > 0, hasAiSlots: response.telemetry.aiSlots > 0, h1Spa: /mày|may|Spa/i.test(p?.text||''), h1NotCourse: !/\bSEO\b|khóa học/i.test(p?.text||''), protected: response.protectedSlotIds.includes(`${hero.id}::headline`) }));
      fs.writeFileSync(path.join(out,'provider-summary.json'), JSON.stringify(response.telemetry,null,2));
    });
    if (captureOnly) return;
    await test('LOCAL-03', 'Builder8080: Cancel/Apply, Undo/Redo, save/reload copy', async () => {
      const { chromium } = require(path.join(root,'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'));
      browser = await chromium.launch({ executablePath: path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium-1217/chrome-win64/chrome.exe'), headless: true });
      ctx = await browser.newContext({ viewport:{width:1500,height:1000}, serviceWorkers:'block' });
      await ctx.addInitScript(() => { localStorage.setItem('ms_access_token','fixture.'+btoa(JSON.stringify({sub:'p0-copy-user',exp:Math.floor(Date.now()/1000)+3600}))+'.fixture'); localStorage.setItem('maz.uiLocale','vi'); });
      process.env.BG_PLAYWRIGHT_MODULE = path.join(root,'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core');
      const legacy = require('../audit-dark-theme-ui.cjs');
      await ctx.route('**/*', async route => {
        const req=route.request(),u=new URL(req.url()),p=u.pathname.replace(/^\/api\/v1/,'');
        if (u.hostname === 'fonts.googleapis.com') return route.fulfill({contentType:'text/css',body:'/* local fixture */'});
        if (u.pathname.startsWith('/api/v1/')) {
          requests.push({method:req.method(),path:p});
          const json = data=>route.fulfill({json:data});
          if(p==='/auth/me'||p==='/auth/locale') return json(legacy.user);
          if(p==='/landing-pages/p0-local-copy') return json({id:'p0-local-copy',templateId:original.data.templateId,name:'P0 · bản sao Sương Spa',slug:'p0-isolated-copy',status:'DRAFT',draftSpec:saved,publishedSpec:null,updatedAt:new Date().toISOString()});
          if(p==='/landing-pages/p0-local-copy/autosave') { const body=req.postDataJSON();saved=body.draftSpec;return json({ok:true,clientRevision:body.clientRevision,requestId:body.requestId,updatedAt:new Date().toISOString()}); }
          if(p.endsWith('/ai-template-content')) return json(response);
          if(p.endsWith('/validate-images')) return json({images:[]});
          if(p.endsWith('/business-profile')) return json({...brief,industry:'spa',productService:brief.productName});
          if(p.endsWith('/template-services')) return json({items:[]});
          if(p.endsWith('/media')) return json({items:[]});
          if(p.endsWith('/versions')) return json({versions:[]});
          if(p.endsWith('/forms')) return json([]);
          return legacy.fixture(route);
        }
        if(!['127.0.0.1','localhost'].includes(u.hostname)||u.port!=='8080'||!['GET','HEAD'].includes(req.method())||u.pathname.startsWith('/socket.io/')) { if(!['GET','HEAD'].includes(req.method()))forwardedWrites.push(req.method()+' '+u.pathname);return route.abort(); }
        return route.continue();
      });
      const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
      await page.goto(origin+'/landing-pages/builder/p0-local-copy',{waitUntil:'domcontentloaded'});
      await page.locator('[data-lp-canvas-root]').waitFor();
      await page.getByRole('button',{name:'Tạo nội dung cho mẫu bằng AI',exact:true}).click();
      await page.locator('#ab-brand').fill(brief.brandName);await page.locator('#ab-service').fill(brief.productName);await page.locator('#ab-description').fill(brief.description);await page.locator('#ab-audience').fill(brief.targetCustomer);
      await page.locator('[data-content-scope="whole-page"]').check();await page.locator('[data-view="info"] [data-action="generate"]').click();await page.locator('[data-view="review"]').waitFor();
      page.once('dialog',d=>d.dismiss());await page.locator('[data-action="approve-whole-page"]').click();
      await step('Cancel không mở Apply hoặc đổi copy', {action:'Cancel'}, {applyDisabled:true,originalHeroKept:true},async()=>({applyDisabled:await page.locator('[data-action="apply"]').isDisabled(),originalHeroKept:saved.blocks.find(b=>b.type==='Hero').headline===copy.blocks.find(b=>b.type==='Hero').headline}));
      page.on('dialog',d=>d.accept());await page.locator('[data-action="approve-whole-page"]').click();await page.locator('[data-action="apply"]').click();await page.locator('[data-view="applied"]').waitFor();await page.locator('[data-action="close-applied"]').click();
      await page.waitForFunction(()=>document.querySelector('[data-lp-canvas-root]')!=null);await page.waitForTimeout(2200);
      const heroId=copy.blocks.find(b=>b.type==='Hero').id, expectedHero=response.proposals.find(p=>p.slotId===`${heroId}::headline`).text;
      await step('Autosave copy nhận bản thay đổi, giữ box khóa', {}, {heroChanged:true,lockedKept:true,hasCopySave:true},()=>({heroChanged:saved.blocks.find(b=>b.id===heroId).headline===expectedHero,lockedKept:saved.blocks.find(b=>b.id===lockInfo.blockId).items.find(i=>i.id===lockInfo.itemId).title===lockInfo.title,hasCopySave:requests.some(r=>r.path==='/landing-pages/p0-local-copy/autosave')}));
      await page.keyboard.press('Control+z');await page.waitForTimeout(1800);
      await step('Undo source Builder khôi phục H1 cũ',{},copy.blocks.find(b=>b.id===heroId).headline,()=>saved.blocks.find(b=>b.id===heroId).headline);
      await page.keyboard.press('Control+Shift+z');await page.waitForTimeout(1800);
      await step('Redo giữ H1 mới',{},expectedHero,()=>saved.blocks.find(b=>b.id===heroId).headline);
      await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-lp-canvas-root]').waitFor();
      await step('Reload copy giữ nội dung mới và trang gốc không đổi',{}, {saved:true,originalUnchanged:true},()=>{const now=pageData();return{saved:saved.blocks.find(b=>b.id===heroId).headline===expectedHero,originalUnchanged:now.draftHash===original.draftHash&&now.publishedHash===original.publishedHash};});
      await page.screenshot({path:path.join(out,'local-copy-after-reload.png'),fullPage:true});
    });
    await test('LOCAL-04','Mobile và vùng Facebook App Review giữ nguyên',async()=>{
      const page=ctx.pages()[0];await page.getByRole('button',{name:'Tạo nội dung cho mẫu bằng AI',exact:true}).click();
      const overflow=[];for(const width of [390,320]){await page.setViewportSize({width,height:900});await page.waitForTimeout(150);overflow.push(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1));await page.locator('[data-content-scope="whole-page"]').check();await page.locator('[data-content-scope="preserve"]').check();}
      await step('Mobile phạm vi bấm được, không JS error/tràn', {widths:[390,320]}, {overflow:[false,false],errors:[],writes:[]},()=>({overflow,errors,writes:forwardedWrites}));
      await page.screenshot({path:path.join(out,'local-mobile320.png'),fullPage:true});
      await step('Routes login/content/chính sách còn HTTP200',{},[200,200,200],()=>Promise.all(['/login','/content?tab=channels','/privacy'].map(async p=>(await fetch(origin+p,{signal:AbortSignal.timeout(10000)})).status)));
    });
  } catch(e){failed=true;emit({type:'error',status:'FAILED',actual:e.stack});}
  finally{const clean=await cleanup();process.exitCode=failed||!clean?1:0;}
})();
