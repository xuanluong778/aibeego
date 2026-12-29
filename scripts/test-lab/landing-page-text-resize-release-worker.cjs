const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..');
const id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);
const deployed = process.argv.includes('--deployed');
const alignment = process.argv.includes('--alignment');
const sidebar = process.argv.includes('--sidebar');
const sectionHeight = process.argv.includes('--section-height');
const equalColumns = process.argv.includes('--equal-columns');
const releaseDir = path.join(root, equalColumns ? 'tmp/landing-equal-columns-release-20261219' : sectionHeight ? 'tmp/landing-section-height-release-20261219' : sidebar ? 'tmp/landing-sidebar-release-20261218' : alignment ? 'tmp/landing-text-align-release-20261218' : 'tmp/landing-text-resize-release-20261218');
const reportRoot = path.join(root, equalColumns ? 'tmp/landing-equal-columns-test-lab' : sectionHeight ? 'tmp/landing-section-height-test-lab' : sidebar ? 'tmp/landing-sidebar-test-lab' : 'tmp/test-lab');
const outDir = path.join(reportRoot, id);
const image = alignment || sidebar || sectionHeight || equalColumns ? JSON.parse(fs.readFileSync(path.join(releaseDir, 'release.json'), 'utf8').replace(/^\uFEFF/, '')).candidateImage : 'aibeego-web:text-resize-20261218';
const name = 'lp-text-release-' + id, network = name + '-net';
const label = 'aibeego.text-resize-release=' + id;
const origin = deployed ? 'http://127.0.0.1:8080' : 'http://127.0.0.1:4327';
const pause = ms => new Promise(r => setTimeout(r, ms));
const docker = args => execFileSync('docker', args, { encoding: 'utf8', windowsHide: true, timeout: 60000 }).trim();
let browser, pw, legacy, failed = false, liveBefore;
const contexts = new Set();
const runtime = () => JSON.parse(docker(['inspect', 'marketingspa-web']))[0];
const snapshot = () => {
  const c = runtime();
  return { id: c.Id, image: c.Image, mounts: c.Mounts.sort((a, b) => a.Destination.localeCompare(b.Destination)) };
};
async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({ type: 'assertion', title, input, expected, actual: actual ?? e.message, status: 'FAILED' });
    throw e;
  }
}
async function runCase(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({ type: 'case-start', id: caseId, title, input, layer: 'Next.js production image + Chromium + isolated API fixtures' });
    let error;
    try { await fn(); } catch (e) {
      failed = true; error = e;
      for (const c of contexts) for (const p of c.pages()) {
        await p.screenshot({ path: path.join(outDir, 'failure-' + caseId + '.png'), fullPage: true }).catch(() => {});
        fs.writeFileSync(path.join(outDir, 'failure-dom.html'), await p.content().catch(() => ''));
      }
    } finally {
      for (const c of contexts) await c.close();
      contexts.clear();
      const remaining = browser?.contexts().length || 0;
      if (remaining) { failed = true; error ||= new Error('Browser context cleanup failed'); }
      emit({ type: 'teardown-case', status: remaining ? 'FAILED' : 'PASS', expected: 0, actual: remaining });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.stack });
  });
}
async function openHarness() {
  const c = await browser.newContext({ viewport: sectionHeight || equalColumns ? { width: 1440, height: 1200 } : { width: 1680, height: 1000 }, locale: 'vi-VN', serviceWorkers: 'block' });
  contexts.add(c);
  await c.addInitScript(() => {
    localStorage.setItem('ms_access_token', 'fixture.' + btoa(JSON.stringify({ sub: 'qa-resize', exp: Math.floor(Date.now() / 1000) + 3600 })) + '.fixture');
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  let spec;
  const requests = [];
  await c.route('**/*', async route => {
    const req = route.request(), u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      const p = u.pathname.slice('/api/v1'.length);
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method()) ? req.postDataJSON() : null;
      requests.push({ method: req.method(), path: p, body });
      if (p === '/auth/me' || p === '/auth/locale') return route.fulfill({ json: { ...legacy.user, role: 'SUPER_ADMIN' } });
      if (p === '/landing-pages/qa-resize-page') return route.fulfill({ json: { id: 'qa-resize-page', name: 'Resize QA', slug: 'resize-qa', status: 'DRAFT', draftSpec: spec, spec: null, versions: [] } });
      if (p === '/landing-pages/qa-resize-page/autosave') {
        const body = req.postDataJSON();
        return route.fulfill({ json: { ok: true, clientRevision: body?.clientRevision ?? 1, requestId: body?.requestId ?? null, updatedAt: new Date().toISOString() } });
      }
      if (p.endsWith('/versions')) return route.fulfill({ json: { versions: [] } });
      if (p.endsWith('/forms')) return route.fulfill({ json: [] });
      if (equalColumns && p.endsWith('/media')) return route.fulfill({ json: { items: [{ id: 'equal-columns-image', url: '/qa-thumb.svg', name: 'equal-column-image.png' }] } });
      return legacy.fixture(route);
    }
    if (equalColumns && u.origin === origin && u.pathname === '/qa-thumb.svg') return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#cbd5e1"/></svg>' });
    if (u.origin !== origin || u.pathname.startsWith('/socket.io/') || !['GET', 'HEAD'].includes(req.method())) return route.abort('blockedbyclient');
    return route.continue();
  });
  const page = await c.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  return { page, errors, requests, setCreamParitySpec: value => { spec = value; } };
}
async function dispatchSidebarDrag(source, point) {
  return source.evaluate(async (src, point) => {
    const data = new DataTransfer();
    const r = src.getBoundingClientRect();
    src.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: data, clientX: r.left+r.width/2, clientY: r.top+r.height/2 }));
    await new Promise(requestAnimationFrame);
    let target = document.elementFromPoint(point.x, point.y);
    if (!target) throw new Error('No canvas drop target');
    for (const type of ['dragenter','dragover']) target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data, clientX: point.x, clientY: point.y }));
    await new Promise(requestAnimationFrame);
    const marker = document.querySelector('[data-lp-sidebar-drop-indicator]')?.outerHTML.slice(0,800);
    if (!marker) throw new Error('No drop indicator from production resolver');
    target = document.elementFromPoint(point.x, point.y);
    target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data, clientX: point.x, clientY: point.y }));
    src.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: data, clientX: point.x, clientY: point.y }));
    return marker;
  }, point);
}
async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  liveBefore = snapshot();
  if (process.argv.includes('--cleanup-only')) {
    const report = JSON.parse(fs.readFileSync(path.join(reportRoot, id + '.json'), 'utf8'));
    // Require evidence that no browser launched or it was already closed.
    // Interrupted browser runs without that evidence remain unconfirmed.
    const importFailed = !report.events.some(e => e.type === 'setup' || e.type === 'case-start') && report.events.some(e => e.type === 'error' && String(e.actual).includes("Cannot find module 'playwright'"));
    const closed = report.events.some(e => e.type === 'cleanup' && e.actual?.browserClosed === true);
    let terminatedBrowserVerified = false;
    const processEvidence = path.join(outDir, 'browser-stall-processes.json');
    if (equalColumns && fs.existsSync(processEvidence)) {
      const owned = JSON.parse(fs.readFileSync(processEvidence, 'utf8'));
      assert(owned.length > 0 && owned.every(p => p.Name === 'chrome.exe' && Number.isInteger(p.ProcessId) && p.ProcessId > 0));
      const pids = [...new Set(owned.flatMap(p => [p.ProcessId, p.ParentProcessId]))];
      assert(pids.every(p => Number.isInteger(p) && p > 0));
      const remaining = execFileSync('powershell', ['-NoProfile', '-Command', `$qaIds=@(${pids.join(',')}); Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -in $qaIds } | Select-Object -ExpandProperty ProcessId`], { encoding: 'utf8', windowsHide: true, timeout: 15000 }).trim();
      assert.equal(remaining, '', 'Owned interrupted browser/worker processes still exist');
      terminatedBrowserVerified = true;
    }
    assert(importFailed || closed || terminatedBrowserVerified, 'Cannot confirm interrupted browser cleanup without evidence');
    if (!importFailed) {
      const baseline = JSON.parse(fs.readFileSync(path.join(releaseDir, 'container-baseline.json'), 'utf8').replace(/^\uFEFF/, '')).find(c => c.name === 'marketingspa-web');
      const now = runtime();
      assert.equal(now.Id, baseline.id); assert.equal(now.Image, baseline.image);
      const mounts = list => list.map(m => ({ Type: m.Type, Source: m.Source, Destination: m.Destination, RW: m.RW })).sort((a,b) => a.Destination.localeCompare(b.Destination));
      assert.deepEqual(mounts(now.Mounts), mounts(baseline.mounts));
    }
    emit({ type: 'observation', title: 'Recovery: resource baseline verified', actual: { browserNotLaunched: importFailed, browserPreviouslyClosed: closed, terminatedBrowserVerified, mountSetVerified: !importFailed } });
    return;
  }
  const pwPath = path.join(root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core');
  pw = require(pwPath);
  process.env.BG_PLAYWRIGHT_MODULE = pwPath;
  legacy = require('../audit-dark-theme-ui.cjs');
  const release = JSON.parse(fs.readFileSync(path.join(releaseDir, 'release.json'), 'utf8').replace(/^\uFEFF/, ''));
  const imageId = JSON.parse(docker(['image', 'inspect', image]))[0].Id;
  assert.equal(imageId, release.candidateImageId, 'Candidate image differs from pinned release');
  assert.equal(docker(['ps', '-aq', '--filter', 'label=' + label]), '');
  assert.equal(docker(['network', 'ls', '-q', '--filter', 'label=' + label]), '');
  if (!deployed) {
    let occupied = false;
    try { await fetch(origin, { signal: AbortSignal.timeout(700) }); occupied = true; } catch {}
    assert.equal(occupied, false, 'Candidate port already occupied');
    docker(['network', 'create', '--label', label, network]);
    docker(['run', '-d', '--name', name, '--label', label, '--network', network, '-p', '127.0.0.1:4327:3000', image]);
  }
  const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const chrome = fs.readdirSync(cache).filter(s => /^chromium-\d+$/.test(s)).sort((a,b) => Number(b.split('-')[1]) - Number(a.split('-')[1])).map(s => path.join(cache, s, 'chrome-win64/chrome.exe')).find(fs.existsSync);
  browser = await pw.chromium.launch({ headless: true, executablePath: chrome });
  emit({ type: 'setup', status: 'PASS', input: { origin, imageId }, expected: { websiteWrites: false }, actual: { websiteWrites: false } });
  await runCase('LP-RELEASE-01', 'Đúng production image, HTTP và build ID', { origin, imageId }, async () => {
    for (let i = 0; i < 40; i++) {
      try { if ((await fetch(origin + '/login', { signal: AbortSignal.timeout(2000) })).status === 200) break; } catch {}
      await pause(500);
    }
    await step('Login trả HTTP 200', { url: origin + '/login' }, 200, async () => (await fetch(origin + '/login')).status);
    const container = deployed ? 'marketingspa-web' : name;
    await step('Runtime image khớp release', { container }, imageId, async () => JSON.parse(docker(['inspect', container]))[0].Image);
    await step('Public build ID đồng bộ standalone', { container }, release.buildId, async () => {
      const res = await fetch(origin + '/landing-page-builder-version.json', { cache: 'no-store' });
      assert.equal(res.status, 200);
      return (await res.json()).buildId;
    });
    if (sectionHeight || equalColumns) await step('Source manifest trong image khớp source đã build', { container }, release.sourceHashes, async () =>
      JSON.parse(docker(['exec', container, 'cat', '/app/release-source-manifest.json'])).sourceHashes);
    if (deployed) await step('API và các container khác giữ baseline', { baseline: 'container-baseline.json' }, [], async () => {
      const before = JSON.parse(fs.readFileSync(path.join(releaseDir, 'container-baseline.json'), 'utf8').replace(/^\uFEFF/, ''));
      return before.filter(c => c.name !== 'marketingspa-web').flatMap(c => {
        const now = JSON.parse(docker(['inspect', c.name]))[0];
        return now.Id === c.id && now.Image === c.image ? [] : [c.name];
      });
    });
  });
  const helpers = { runCase, step, openHarness, outDir,
    openBuilder: page => page.goto(origin + '/landing-pages/builder/qa-resize-page', { waitUntil: 'domcontentloaded' }),
  };
  if (sidebar) await require('./landing-page-sidebar-cases.cjs')(helpers);
  if (equalColumns) await require('./landing-page-equal-columns-cases.cjs')({ ...helpers,
    loadFixture: () => JSON.parse(fs.readFileSync(path.join(releaseDir, 'columns-fixture.json'), 'utf8')),
    performDrag: dispatchSidebarDrag,
    getDragSource: async (page, host) => {
      const quick = page.locator('[data-lp-add-component-card="image"]').first();
      if (!(await quick.isVisible())) await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await quick.waitFor();
      await page.waitForTimeout(700);
      const r = await host.boundingBox();
      await dispatchSidebarDrag(quick, { x:r.x+r.width/2, y:r.y+45 });
      const image = page.locator('[data-lp-media-item="equal-columns-image"]');
      await image.waitFor();
      await page.waitForTimeout(200);
      return image;
    },
  });
  if (sectionHeight || equalColumns) await require('./landing-page-section-height-cases.cjs')(helpers);
  await require(alignment || sidebar ? './landing-page-text-align-cases.cjs' : './landing-page-text-resize-cases.cjs')(helpers);
  if (alignment || sidebar) await require('./landing-page-text-resize-cases.cjs')(helpers);
}
main().catch(e => { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }).finally(async () => {
  const errors = [];
  try {
    for (const c of contexts) await c.close();
    await browser?.close();
    const ids = docker(['ps', '-aq', '--filter', 'label=' + label]).split(/\s+/).filter(Boolean);
    if (ids.length) docker(['rm', '-f', ...ids]);
    const nets = docker(['network', 'ls', '-q', '--filter', 'label=' + label]).split(/\s+/).filter(Boolean);
    for (const n of nets) docker(['network', 'rm', n]);
    assert.equal(docker(['ps', '-aq', '--filter', 'label=' + label]), '');
    assert.equal(docker(['network', 'ls', '-q', '--filter', 'label=' + label]), '');
    assert.deepEqual(snapshot(), liveBefore);
    if (!deployed) {
      let open = false;
      try { await fetch(origin, { signal: AbortSignal.timeout(700) }); open = true; } catch {}
      assert.equal(open, false);
    }
  } catch (e) { errors.push(e.message); }
  const actual = { browserClosed: !browser || !browser.isConnected(), sandboxRemoved: !errors.length, liveContainerUnchanged: !errors.length, websiteWrites: false, errors };
  const clean = actual.browserClosed && !errors.length;
  emit({ type: 'cleanup', status: clean ? 'PASS' : 'FAILED', expected: { browserClosed: true, sandboxRemoved: true, liveContainerUnchanged: true, websiteWrites: false, errors: [] }, actual });
  process.exitCode = failed || !clean ? 1 : 0;
});
