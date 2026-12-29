const path = require('node:path');
const { fixture } = require('./landing-page-phase2-data-ui-cases.cjs');
const PAGE = 'qa-page-cream-parity';
const KEY = 'lp-draft-recovery:' + PAGE;
const controls = new Set();
async function until(page, read, message, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) { if (await read()) return; await page.waitForTimeout(100); }
  throw Error('Timeout: ' + message);
}
const value = (body) => body?.draftSpec?.blocks.find((b) => b.id === 'left')?.headline;
async function edit(page, text) {
  const node = page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]');
  if (await node.getAttribute('contenteditable') !== 'true') await node.dblclick();
  await node.fill(text);
  await page.keyboard.press('Tab');
}
async function make(openHarness, options = {}) {
  const ctx = await openHarness({ width: 1720, height: 1050 }), page = ctx.page;
  const ctl = { requests: [], pending: [], stopped: false, handler: null, get: null, lastAck: null };
  ctl.hold = () => new Promise((resolve) => ctl.pending.push(resolve));
  ctl.release = () => { for (const resolve of ctl.pending.splice(0)) resolve(); };
  ctl.stop = () => { ctl.stopped = true; ctl.release(); };
  ctl.ack = async (route, body) => {
    if (ctl.stopped) return;
    ctl.lastAck = body;
    await route.fulfill({ status: 201, json: { rejected: false, clientRevision: body.clientRevision, requestId: body.requestId, updatedAt: new Date().toISOString() } }).catch(() => {});
  };
  controls.add(ctl);
  const spec = options.spec || fixture();
  ctx.setCreamParitySpec(spec);
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ json: { id: 'qa-user', organizationId: 'lpb2-save-org', role: 'OWNER', permissions: ['lead.read','lead.write'] } }));
  await page.route('**/api/v1/landing-pages/' + PAGE, (route) => ctl.get ? ctl.get(route) : route.fallback());
  await page.route('**/api/v1/landing-pages/' + PAGE + '/autosave', async (route) => {
    const raw = route.request().postData(), body = JSON.parse(raw);
    ctl.requests.push({ raw, body });
    if (ctl.handler) await ctl.handler(route, body, ctl.requests.length);
    else await ctl.ack(route, body);
  });
  await options.before?.(page, ctl);
  await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  if (!options.delayedLoad) await page.locator('[data-lp-canvas-root]').waitFor();
  return { ...ctx, ctl };
}
module.exports = async ({ runCase, step, openHarness, outDir }) => {
  let error;
  async function run(id, title, input, fn) {
    const extra = Number(id.slice(-2)) > 7;
    if (extra !== process.argv.includes('--gate=save-extra')) return;
    await runCase(id, title, { ...input, layer: 'Chromium + actual Builder, controlled API/proxy fixtures; no HTTP/DB credit' }, async () => {
      try { await fn(); } catch(e) { error=e; throw e; }
      finally { for (const ctl of controls) ctl.stop(); controls.clear(); }
    });
    if (error) throw error;
  }
  await run('LPB2-G03-SAVEUI01', 'Rapid edits and manual save preserve the complete latest draft', { edits: ['A1','A2','A3'], intervalMs: 100 }, async () => {
    const { page, ctl, errors } = await make(openHarness);
    for (const text of ['A1','A2','A3']) { await edit(page, text); await page.waitForTimeout(100); }
    await until(page, () => value(ctl.lastAck) === 'A3', 'Latest A3 acknowledged');
    await page.locator('[data-lp-toolbar-btn="save"]').click();
    await until(page, () => ctl.requests.length >= 2, 'Manual save request');
    await until(page, () => page.locator('[data-lp-toolbar-btn="save"]').isEnabled(), 'Manual save ACK completed');
    await step('Last request includes final text and the original complete graph', {}, { text: 'A3', blocks: 5, rows: 3, form: true, style: 24, errors: [] }, () => {
      const s = ctl.requests.at(-1).body.draftSpec;
      return { text: value(ctl.requests.at(-1).body), blocks: s.blocks.length, rows: s.blocks[0].style.lpRows.length, form: s.blocks.some((b) => b.id === 'form'), style: s.meta.inlineTextStyles['left::headline'].fontSize, errors };
    });
    await step('Save is no longer busy after matching ACK', {}, true, () => page.locator('[data-lp-toolbar-btn="save"]').isEnabled());
  });
  await run('LPB2-G03-SAVEUI02', 'Two HTTP500 responses keep the draft until a real ACK', { firstResponses: [500,500] }, async () => {
    const { page, ctl } = await make(openHarness, { before: async (_page, ctl) => { ctl.handler = (route) => route.fulfill({ status: 500, json: { message: 'LPB2 fixture save failed' } }); } });
    await edit(page, 'OFFLINE-DRAFT');
    await until(page, () => ctl.requests.length >= 2, 'Both failed attempts');
    await until(page, () => page.locator('[data-lp-status-toast]').isVisible(), 'Error status');
    await step('Failure is not presented as saved; local unacknowledged content stays', {}, { saved: false, local: 'OFFLINE-DRAFT' }, async () => ({
      saved: /Đã lưu/.test(await page.locator('[data-lp-status-toast]').textContent()),
      local: await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).spec.blocks.find((b) => b.id === 'left').headline, KEY),
    }));
    ctl.handler = null;
    await page.locator('[data-lp-toolbar-btn="save"]').click();
    await until(page, () => value(ctl.lastAck) === 'OFFLINE-DRAFT', 'Recovered save ACK');
    await step('Server success is only shown after the matching receipt', {}, true, async () => /Đã lưu/.test(await page.locator('[data-lp-status-toast]').textContent()));
  });
  await run('LPB2-G03-SAVEUI03', 'Lost ACK retries stay byte-identical and newer edits wait for that receipt', { firstAck: 'lost', retryAck: 'held', newerEdit: 'A2' }, async () => {
    const { page, ctl } = await make(openHarness, { before: async (_page, ctl) => { ctl.handler = async (route, body, n) => {
      if (n === 1) return route.abort('connectionreset');
      if (n === 2) await ctl.hold();
      await ctl.ack(route, body);
    }; } });
    await edit(page, 'A1');
    await until(page, () => ctl.requests.length === 2, 'Uncertain request retry');
    await edit(page, 'A2'); await page.waitForTimeout(1500);
    await step('New edit never bypasses the unresolved receipt', {}, { requests: 2, identical: true, canvas: 'A2' }, async () => ({ requests: ctl.requests.length, identical: ctl.requests[0].raw === ctl.requests[1].raw, canvas: await page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').textContent() }));
    ctl.release();
    await until(page, () => value(ctl.lastAck) === 'A2', 'New edit saved after old ACK');
    await step('A2 uses the newly acknowledged base and final state stays A2', {}, { base: true, final: 'A2' }, () => ({ base: ctl.requests.at(-1).body.baseRevision === ctl.requests[0].body.clientRevision, final: value(ctl.lastAck) }));
  });
  await run('LPB2-G03-SAVEUI04', '20-second save timeout preserves unsaved content for retry', { delayMs: 21000 }, async () => {
    const { page, ctl } = await make(openHarness, { before: async (_page, ctl) => { ctl.handler = async (route, body) => { await ctl.hold(); await ctl.ack(route, body); }; } });
    await edit(page, 'TIMEOUT-DRAFT');
    await until(page, () => ctl.requests.length > 0, 'Held request sent');
    await page.waitForTimeout(21000);
    await step('Timeout retains draft and does not claim save success', {}, { saved: false, local: 'TIMEOUT-DRAFT', usable: true }, async () => ({ saved: /Đã lưu/.test(await page.locator('[data-lp-status-toast]').textContent().catch(() => '')), local: await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).spec.blocks.find((b) => b.id === 'left').headline, KEY), usable: await page.locator('[data-lp-toolbar-btn="save"]').isEnabled() }));
    ctl.handler = null; ctl.release();
    await page.locator('[data-lp-toolbar-btn="save"]').click();
    await until(page, () => value(ctl.lastAck) === 'TIMEOUT-DRAFT', 'Timeout draft retried');
    await page.screenshot({ path: path.join(outDir, 'timeout-retry.png') });
  });
  await run('LPB2-G03-SAVEUI05', 'Rejected HTTP200 pauses saving; failed latest GET retains conflict and local data', { staleResponse: 200, latestGet: [500,200] }, async () => {
    const { page, ctl } = await make(openHarness, { before: async (_page, ctl) => { ctl.handler = (route, body) => route.fulfill({ status: 200, json: { rejected: true, reason: 'STALE_REVISION', clientRevision: body.clientRevision, requestId: body.requestId } }); } });
    await edit(page, 'LOCAL-CONFLICT');
    await page.locator('[data-lp-save-conflict-toast]').waitFor();
    const count = ctl.requests.length;
    ctl.get = (route) => route.fulfill({ status: 500, json: { message: 'LPB2 latest unavailable' } });
    await page.getByRole('button', { name: 'Dùng bản trên máy chủ', exact: true }).click();
    await page.waitForTimeout(1500);
    await step('GET failure neither discards local draft nor resumes writes', {}, { conflict: true, local: 'LOCAL-CONFLICT', writes: count }, async () => ({ conflict: await page.locator('[data-lp-save-conflict-toast]').isVisible(), local: await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).spec.blocks.find((b) => b.id === 'left').headline, KEY), writes: ctl.requests.length }));
    const server = fixture(); server.blocks[1].headline = 'SERVER-11'; server.meta.clientRevision = 11;
    ctl.get = (route) => route.fulfill({ json: { id: PAGE, name: 'QA server', status: 'DRAFT', draftSpec: server } });
    ctl.handler = null;
    await page.getByRole('button', { name: 'Dùng bản trên máy chủ', exact: true }).click();
    await page.locator('[data-lp-save-conflict-toast]').waitFor({ state: 'hidden' });
    await step('Explicit reload adopts the server draft after GET succeeds', {}, 'SERVER-11', () => page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').textContent());
    await edit(page, 'AFTER-CONFLICT');
    await until(page, () => value(ctl.lastAck) === 'AFTER-CONFLICT', 'Post-conflict edit saved');
    await step('Post-conflict save uses the actual server base', {}, 11, () => ctl.requests.at(-1).body.baseRevision);
  });
  await run('LPB2-G03-SAVEUI06', 'Reload recovery distinguishes local newer, already committed, conflicting and invalid records', { variants: ['newer-local','same-content-lost-ack','different-server','corrupt-json','wrong-page'] }, async () => {
    for (const variant of ['newer-local','same-content-lost-ack','different-server','corrupt-json','wrong-page']) {
      const server = fixture(), local = fixture(); local.blocks[1].headline = 'LOCAL-11';
      if (variant === 'same-content-lost-ack') { server.blocks[1].headline = 'LOCAL-11'; server.meta.clientRevision = 11; }
      if (variant === 'different-server') { server.blocks[1].headline = 'SERVER-11'; server.meta.clientRevision = 11; }
      const { page, ctl } = await make(openHarness, { spec: server, before: async (page) => page.evaluate(({ key, variant, local }) => {
        localStorage.setItem(key, variant === 'corrupt-json' ? '{broken' : JSON.stringify({ pageId: variant === 'wrong-page' ? 'another-page' : 'qa-page-cream-parity', spec: local, baseRevision: 10, clientRevision: variant === 'different-server' ? 12 : 11, savedAt: new Date().toISOString() }));
      }, { key: KEY, variant, local }) });
      const expected = variant === 'different-server' ? 'SERVER-11' : ['newer-local','same-content-lost-ack'].includes(variant) ? 'LOCAL-11' : 'left';
      await step('Reload chooses the correct visible content: ' + variant, { variant }, expected, () => page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').textContent());
      if (variant === 'newer-local') await until(page, () => value(ctl.lastAck) === 'LOCAL-11', 'Local recovery autosave');
      else { await page.waitForTimeout(1400); await step('No unintended rewrite on reload: ' + variant, {}, { writes: 0, conflict: variant === 'different-server' }, async () => ({ writes: ctl.requests.length, conflict: await page.locator('[data-lp-save-conflict-toast]').isVisible() })); }
    }
  });
  await run('LPB2-G03-SAVEUI07', 'Pending or failed initial page GET never autosaves the empty initial model', { load: 'delayed then failed', observationMs: 2200 }, async () => {
    const { page, ctl } = await make(openHarness, { delayedLoad: true, before: async (_page, ctl) => { ctl.get = async (route) => { await ctl.hold(); if (!ctl.stopped) await route.fulfill({ status: 500, json: { message: 'LPB2 initial load failed' } }); }; } });
    await page.waitForTimeout(2200);
    await step('No mutation before GET completion', {}, 0, () => ctl.requests.length);
    ctl.release();
    await page.getByText('LPB2 initial load failed', { exact: true }).waitFor();
    await page.waitForTimeout(1400);
    await step('No empty autosave after GET failure', {}, 0, () => ctl.requests.length);
  });
  await run('LPB2-G03-SAVEUI08', 'Mismatched ACK requestId or revision never acknowledges the current edit', { variants: ['old-requestId','old-revision'] }, async () => {
    for (const variant of ['old-requestId','old-revision']) {
      const { page, ctl } = await make(openHarness, { before: async (_page, ctl) => { ctl.handler = (route, body) => route.fulfill({ status: 200, json: { rejected: false, clientRevision: variant === 'old-revision' ? body.clientRevision - 1 : body.clientRevision, requestId: variant === 'old-requestId' ? 'old-response-request' : body.requestId, updatedAt: new Date().toISOString() } }); } });
      await edit(page, 'KEEP-MISMATCHED-' + variant);
      await page.locator('[data-lp-save-conflict-toast]').waitFor();
      await page.waitForTimeout(1400);
      await step('Mismatched receipt pauses writes and retains unacknowledged content: ' + variant, { variant }, { writes: 1, local: 'KEEP-MISMATCHED-' + variant, conflict: true }, async () => ({ writes: ctl.requests.length, local: await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).spec.blocks.find((b) => b.id === 'left').headline, KEY), conflict: await page.locator('[data-lp-save-conflict-toast]').isVisible() }));
    }
  });
  await run('LPB2-G03-SAVEUI09', 'Storage quota does not block server save; offline edits survive page reload', { storage: 'quota exceeded then restored', reload: 'with unsaved local edit' }, async () => {
    const { page, ctl, setCreamParitySpec, errors } = await make(openHarness, { before: async (page) => page.evaluate(() => {
      window.__lpb2OriginalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) { if (key.startsWith('lp-draft-recovery:')) throw new DOMException('Fixture quota exceeded','QuotaExceededError'); return window.__lpb2OriginalSetItem.call(this,key,value); };
    }) });
    await edit(page, 'QUOTA-DRAFT');
    await until(page, () => value(ctl.lastAck) === 'QUOTA-DRAFT', 'Save despite storage quota');
    await step('Server ACK works with unavailable local storage', {}, { content: 'QUOTA-DRAFT', errors: [] }, () => ({ content: value(ctl.lastAck), errors }));
    await page.evaluate(() => { Storage.prototype.setItem = window.__lpb2OriginalSetItem; });
    setCreamParitySpec(ctl.lastAck.draftSpec);
    ctl.handler = (route) => route.abort('internetdisconnected');
    await edit(page, 'OFFLINE-BEFORE-RELOAD');
    await until(page, () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null')?.spec.blocks.find((b) => b.id === 'left').headline === 'OFFLINE-BEFORE-RELOAD', KEY), 'Local draft written before reload');
    ctl.handler = null;
    page.once('dialog', (dialog) => dialog.accept());
    await page.reload();
    await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
    await page.locator('[data-lp-canvas-root]').waitFor();
    await until(page, () => value(ctl.lastAck) === 'OFFLINE-BEFORE-RELOAD', 'Restored local draft ACK');
    await step('Reload retains offline content and complete nested structure', {}, { text: 'OFFLINE-BEFORE-RELOAD', blocks: 5, rows: 3 }, () => ({ text: value(ctl.lastAck), blocks: ctl.lastAck.draftSpec.blocks.length, rows: ctl.lastAck.draftSpec.blocks[0].style.lpRows.length }));
  });
  await run('LPB2-G03-SAVEUI10', 'Editing text and Column padding survives manual save and hard reload with empty nested column', { paddingTop: 42, emptyColumn: 'deep_c' }, async () => {
    const spec = fixture();
    const deep = spec.blocks[0].style.lpRows[2]; deep.columns.forEach((col) => { col.spanDesktop = 4; }); deep.columns.push({ id: 'deep_c', spanDesktop: 4 });
    const { page, ctl, setCreamParitySpec } = await make(openHarness, { spec });
    await edit(page, 'TEXT-AND-LAYOUT');
    await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
    await page.locator('[data-lp-add-tab="layers"]').click();
    if (!(await page.locator('[data-lp-tree-col-label="root_a"]').isVisible())) await page.locator('[data-lp-tree-toggle="sec:host"]').click();
    await page.locator('[data-lp-tree-col-label="root_a"]').click();
    await page.locator('[data-lp-inspector-rail-btn="design"]').click();
    await page.locator('[data-lp-col-padding="top"]').fill('42');
    await page.keyboard.press('Tab');
    await page.locator('[data-lp-toolbar-btn="save"]').click();
    await until(page, () => ctl.lastAck?.draftSpec.blocks[0].style.lpRows[0].columns[0].padding?.top === 42, 'Whole draft ACK with padding');
    const before = ctl.lastAck.draftSpec;
    setCreamParitySpec(before);
    await page.reload();
    await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
    await page.locator('[data-lp-canvas-root]').waitFor();
    await step('Text, IDs, empty Column and three-level owner graph survive hard reload', {}, { text: 'TEXT-AND-LAYOUT', empty: 1, rows: ['deep','nested','root'], padding: true }, async () => ({ text: await page.locator('[data-lp-element-id="left::headline"][data-lp-inline-field="headline"]').textContent(), empty: await page.locator('[data-lp-col-id="deep_c"]').count(), rows: (await page.locator('[data-lp-section-row]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-lp-section-row')).sort())), padding: await page.locator('[data-lp-col-id="root_a"]').evaluate((el) => Math.abs(parseFloat(getComputedStyle(el).paddingTop) - 42) < 0.1) }));
    await page.screenshot({ path: path.join(outDir, 'hard-reload-native-empty-column.png') });
  });
};
