const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('./events.cjs');
const B = require('./spa-review-g0/baseline.cjs');
const { brief } = require('./lp-ai-sidebar/fixture.cjs');
const scenarioInputs = require('./lp-ai-cro/ui-inputs.cjs');
// Keep native Chromium diagnostics when a renderer crashes. No retry or assertion suppression.
process.env.DEBUG = [process.env.DEBUG, 'pw:browser'].filter(Boolean).join(',');
const id = process.argv.find(x => /^[a-f0-9]{12}$/.test(x));
const gate = 'cro-builder-ui';
if (!id || !gate) throw Error('Missing run ID/gate');
const out = path.join(B.root, 'tmp/test-lab', id), bundle = path.join(out, 'bundle'), name = `lp-ai-cro-builder-${id}`;
fs.mkdirSync(bundle, { recursive: true });
let before, browser, server;
async function cleanup() {
  const errors = [];
  try { await browser?.close(); } catch (e) { errors.push(e.message); }
  try { if (server?.listening) await new Promise((res, rej) => server.close(e => e ? rej(e) : res())); } catch (e) { errors.push(e.message); }
  spawnSync('docker', ['rm', '-f', name], { encoding: 'utf8', windowsHide: true });
  const ps = spawnSync('docker', ['ps', '-a', '--filter', `name=^/${name}$`, '--format', '{{.Names}}'], { encoding: 'utf8', windowsHide: true });
  let sourceUnchanged = false, runtimeUnchanged = false;
  try { before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8')); sourceUnchanged = eq(before.source, B.source()); runtimeUnchanged = eq(before.runtime, B.runtime()); } catch (e) { errors.push(e.message); }
  const actual = { browserClosed: !browser?.isConnected(), serverClosed: !server?.listening, containers: ps.stdout?.trim(), dockerChecked: ps.status === 0, sourceUnchanged, runtimeUnchanged, websiteDBUsed: false, errors };
  const expected = { browserClosed: true, serverClosed: true, containers: '', dockerChecked: true, sourceUnchanged: true, runtimeUnchanged: true, websiteDBUsed: false, errors: [] };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}
async function runCase(caseId, title, fn) {
  return context.run(caseId, async () => {
    emit({ type: 'case-start', id: caseId, title, input: { fixture: 'scripts/test-lab/lp-ai-cro/spa-fixture.json', scenario: scenarioInputs[caseId] }, layer: gate.endsWith('ui') ? 'Actual LandingPageBuilder/dialog/renderer/CSS, loopback API and autosave fixtures' : 'Actual shared source in network-none container, deterministic proposals' });
    try { await fn(); emit({ type: 'case-end', status: 'PASS' }); }
    catch (e) { emit({ type: 'case-end', status: 'FAILED', error: e.stack }); throw e; }
  });
}
async function step(title, input, expected, fn) {
  input = { scenario: scenarioInputs[context.getStore()], actionInput: input };
  let actual;
  try { actual = await fn(); require('node:assert/strict').deepEqual(actual, expected); emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' }); }
  catch (e) { emit({ type: 'assertion', title, input, expected, actual: actual ?? e.message, status: 'FAILED' }); throw e; }
}
if (process.argv.includes('--cleanup-only')) cleanup().then(ok => { process.exitCode = ok ? 0 : 1; });
else (async () => {
  let failed = false;
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    const args = ['run', '--rm', '--name', name, '--network', 'none', '-v', `${B.root}:/workspace:ro`, '-v', `${bundle}:/output`, 'aibeego9999-build:20261203-92e05e9', 'node', '/workspace/scripts/test-lab/lp-ai-cro/builder-build.cjs', ...(gate.endsWith('logic') ? ['--logic', gate] : [])];
    const built = spawnSync('docker', args, { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 180000 });
    fs.writeFileSync(path.join(out, 'build.stdout.log'), built.stdout || '');
    fs.writeFileSync(path.join(out, 'build.stderr.log'), built.stderr || '');
    if (gate.endsWith('logic')) {
      const rows = (built.stdout || '').split(/\r?\n/).filter(x => x.startsWith('P0_EVENT ')).map(x => JSON.parse(x.slice(9)));
      for (const row of rows) emit(row);
    }
    if (built.status !== 0) throw Error(`Build/test exited ${built.status}: ${(built.stderr || '').slice(-1600)}`);
    if (gate.endsWith('ui')) {
      const response = JSON.parse(fs.readFileSync(path.join(bundle, 'response.json'), 'utf8'));
      const shared = require(path.join(bundle, 'shared.cjs'));
      const calls = [];
      const api = require('./lp-ai-cro/builder-api.cjs')(shared);
      server = http.createServer((req, res) => {
        const u = new URL(req.url, 'http://127.0.0.1');
        if (u.pathname.startsWith('/api/v1/')) return api.handle(req,res).catch(e=>{res.statusCode=500;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:e.message}));});
        if (u.pathname.startsWith('/landing-page-assets/')) {const base=path.resolve(B.root,'apps/web/public'),file=path.resolve(base,u.pathname.slice(1));if(file.startsWith(base+path.sep)&&fs.existsSync(file)){res.setHeader('Content-Type',file.endsWith('.svg')?'image/svg+xml':file.endsWith('.woff2')?'font/woff2':file.endsWith('.ttf')?'font/ttf':'image/webp');return res.end(fs.readFileSync(file));}res.statusCode=404;return res.end();}
        if (u.pathname === '/ui.js' || u.pathname === '/ui.css') { res.setHeader('Content-Type', u.pathname.endsWith('js') ? 'application/javascript' : 'text/css'); return res.end(fs.readFileSync(path.join(bundle, u.pathname.slice(1)))); }
        if (u.pathname.startsWith('/uploads/')) { res.setHeader('Content-Type', 'image/svg+xml'); return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><text y="40">SEO DEMO</text></svg>'); }
        if (u.pathname.startsWith('/api/v1/')) {
          calls.push(req.method + ' ' + u.pathname);
          let body = ''; req.on('data', (chunk) => { body += chunk; }); req.on('end', () => {
            res.setHeader('Content-Type', 'application/json');
            let data;
            if (u.pathname.endsWith('/auth/me')) data = { id: 'p0-fixture-user', organizationId: 'p0-fixture-org', permissions: ['lead.read', 'lead.write'] };
            else if (u.pathname.endsWith('/media')) data = { items: [] };
            else if (u.pathname.endsWith('/business-profile')) data = { ...brief, industry: 'spa', productService: brief.productName };
            else if (u.pathname.endsWith('/template-services')) data = { items: gate === 'cro-facts-ui' ? [
              {id:'brow',name:brief.productName,description:'Dịch vụ chân mày trong danh mục.',price:900000,durationMinutes:60},
              {id:'skin',name:'Chăm sóc da',description:'Dịch vụ chăm sóc da trong danh mục.',price:500000,durationMinutes:40},
              {id:'unknown',name:'Dịch vụ chưa báo giá',description:'Cần trao đổi phạm vi.',price:0,durationMinutes:0},
              {id:'duration-only',name:'Dịch vụ chỉ có thời lượng',description:'Cần trao đổi báo giá.',price:0,durationMinutes:45},
            ] : [] };
            else if (u.pathname.endsWith('/ai-template-content')) { const input = JSON.parse(body || '{}'); data = require('./lp-ai-sidebar/fixture.cjs').makeResponse(shared, input.snapshot, input.brief || brief); }
            else if (u.pathname.endsWith('/ai-suggest-field')) data = { options: ['Trao đổi dáng mày mong muốn', 'Tìm hiểu lựa chọn phù hợp', 'Chia sẻ điều bạn quan tâm'], source: 'ai' };
            else if (u.pathname.endsWith('/validate-images')) data = { images: [] };
            else { res.statusCode = 404; data = { error: 'Unrecognized fixture route' }; }
            res.end(JSON.stringify(data));
          }); return;
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/ui.css"></head><body style="margin:0"><div id="root"></div><script src="/ui.js"></script></body></html>');
      });
      await new Promise(r => server.listen(0, '127.0.0.1', r));
      const origin = `http://127.0.0.1:${server.address().port}`;
      const { chromium } = require(path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'));
      // Use the browser revision declared by this Playwright package. The former
      // hardcoded1217 was Chromium147 while Playwright1.63 requires revision1243/153.
      browser = await chromium.launch({ headless: true, args:['--enable-logging=stderr'] });
      fs.writeFileSync(path.join(out,'browser-runtime.json'),JSON.stringify({playwright:'1.63.0',browser:browser.version(),launch:'package-default headless',expectedRevision:1243,expectedBrowserMajor:153},null,2));
      const nativeEvents=[];
      const browserCdp=await browser.newBrowserCDPSession();
      await browserCdp.send('Target.setDiscoverTargets',{discover:true});
      browserCdp.on('Target.targetCrashed',event=>{nativeEvents.push({at:new Date().toISOString(),...event});fs.writeFileSync(path.join(out,'chromium-target-crashes.json'),JSON.stringify(nativeEvents,null,2));});
      await require('./lp-ai-cro/builder-ui.cjs')({ browser, origin, response, calls, out, runCase, step, gate, api });
    }
  } catch (e) { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }
  finally { const clean = await cleanup(); process.exitCode = failed || !clean ? 1 : 0; }
})();
