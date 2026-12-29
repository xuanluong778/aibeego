const path = require('node:path');
const block = (id) => ({ id, type: 'Benefits', enabled: true, spacing: 'none', headline: id, items: [], variant: 'minimal-list' });
const row = (id, parentColId) => ({ id, mode: 'grid12', gapX: 24,
  columns: [{ id: id + '_a', spanDesktop: 6 }, { id: id + '_b', spanDesktop: 6 }],
  ...(parentColId ? { parentColId } : {}) });
const place = (b, r, c) => ({ ...b, sectionPlacement: { sectionId: 'host', anchor: { kind: 'end' }, edge: 'after', row: { id: r, colId: c, c: c.endsWith('_b') ? 1 : 0 } } });
function fixture() {
  return { version: 1, theme: 'MODERN', seo: { title: 'LPB2 isolated UI' },
    themeTokens: { primary: '#0A3D30', background: '#fff', text: '#0f172a', fontFamily: 'Arial' },
    blocks: [
      { ...block('host'), style: { lpRows: [row('root'), row('nested', 'root_b'), row('deep', 'nested_b')] } },
      place(block('left'), 'root', 'root_a'), place(block('middle'), 'nested', 'nested_a'),
      place({ id: 'form', type: 'LeadForm', enabled: true, headline: 'QA Form', submitLabel: 'Gửi', fields: [{ id: 'field_phone', name: 'phone', label: 'Phone', fieldType: 'tel', required: true }] }, 'deep', 'deep_a'),
      place({ id: 'button', type: 'CTA', enabled: true, headline: '', ctaLabel: 'QA Submit', ctaUrl: '#form' }, 'deep', 'deep_b'),
    ], meta: { clientRevision: 10, inlineTextStyles: { 'left::headline': { fontSize: 24 }, 'form::headline': { color: '#123456' } }, elementFreeLayouts: { 'left::headline': { x: 24, y: 16 } } } };
}
async function open(openHarness, spec = fixture()) {
  const ctx = await openHarness({ width: 1720, height: 1050 });
  await ctx.page.route('**/api/v1/auth/me', (route) => route.fulfill({ json: { id: 'qa-user', email: 'qa@aibeego.invalid', role: 'OWNER', organizationId: 'lpb2-ui-org-A', permissions: ['lead.read', 'lead.write', 'landing_page.write'] } }));
  ctx.setCreamParitySpec(spec);
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-canvas-root]').waitFor();
  await ctx.page.locator('[data-lp-tree-section="host"]').waitFor();
  return ctx;
}
const model = (ctx) => [...ctx.requests].reverse().find((r) => r.path?.endsWith('/autosave') && r.body?.draftSpec)?.body.draftSpec;
async function saved(ctx, predicate) {
  for (let i = 0; i < 60; i++) {
    const spec = model(ctx);
    if (spec && predicate(spec)) return spec;
    await ctx.page.waitForTimeout(200);
  }
  throw Error('Autosave predicate not reached; latest block count=' + model(ctx)?.blocks.length);
}
async function menu(page, nodeId, action) {
  await page.locator(`[data-lp-tree-menu-btn="${nodeId}"]`).click();
  await page.locator(`[data-lp-tree-menu-for="${nodeId}"] [data-lp-tree-menu-action="${action}"]`).click();
}
async function library(page) {
  if (!(await page.locator('[data-lp-quick-card="section"]').isVisible()))
    await page.locator('[data-lp-add-tab="add"]').click();
  await page.locator('[data-lp-quick-card="section"]').click();
  await page.locator('[data-lp-saved-blocks] summary').click();
}
function integrity(s) {
  const roots = s.blocks.filter((b) => !b.sectionPlacement);
  return roots.every((host) => {
    const children = s.blocks.filter((b) => b.sectionPlacement?.sectionId === host.id);
    const rows = host.style?.lpRows || [];
    const form = children.find((b) => b.type === 'LeadForm'), cta = children.find((b) => b.type === 'CTA');
    return rows.length === 3 && children.length === 4 && cta?.ctaUrl === '#' + form?.id &&
      children.every((b) => rows.some((r) => r.id === b.sectionPlacement.row?.id && r.columns.some((c) => c.id === b.sectionPlacement.row.colId))) &&
      rows.filter((r) => r.parentColId).every((r) => rows.some((p) => p.columns.some((c) => c.id === r.parentColId)));
  });
}
module.exports = async ({ runCase, step, openHarness, outDir }) => {
  let error;
  async function run(id, title, input, fn) {
    await runCase(id, title, input, async () => { try { await fn(); } catch (e) { error = e; throw e; } });
    if (error) throw error; // Do not advance to the next item after a failure.
  }
  await run('LPB2-G02-UI01', 'Save and reuse a complete nested Section twice', { blocks: 5, nestedRows: 3, tenants: 'isolated A/B', layer: 'Chromium + actual React + API fixture, no HTTP DB credit' }, async () => {
    const ctx = await open(openHarness), page = ctx.page;
    await menu(page, 'host', 'save-block');
    await step('Local record is scoped and retains the complete subtree', {}, { scoped: true, blocks: 5, rows: 3 }, async () => page.evaluate(() => {
      const record = JSON.parse(localStorage.getItem('mkspa.lpSavedBlocks.v2:lpb2-ui-org-A') || '[]')[0];
      return { scoped: localStorage.getItem('mkspa.lpSavedBlocks.v2:lpb2-ui-org-B') === null, blocks: record?.spec?.blocks.length, rows: record?.spec?.blocks[0]?.style?.lpRows.length };
    }));
    for (let i = 0; i < 2; i++) {
      await library(page);
      await page.locator('[data-lp-saved-block-insert]').first().click();
      await page.locator('[data-lp-section-library-close]').waitFor({ state: 'hidden' });
      await saved(ctx, (s) => s.blocks.length === 10 + i * 5);
    }
    const s = model(ctx);
    await step('Each instance owns its rows, columns, Form fields and CTA; all identifiers are unique', {}, { blocks: 15, roots: 3, integrity: true, unique: true, styles: true }, () => {
      const ids = s.blocks.flatMap((b) => [b.id, ...(b.fields || []).map((f) => f.id), ...(b.style?.lpRows || []).flatMap((r) => [r.id, ...r.columns.map((c) => c.id)])]);
      const left = s.blocks.filter((b) => b.headline === 'left');
      return { blocks: s.blocks.length, roots: s.blocks.filter((b) => !b.sectionPlacement).length, integrity: integrity(s), unique: new Set(ids).size === ids.length, styles: left.length === 3 && left.every((b) => s.meta?.elementFreeLayouts?.[b.id + '::headline']?.x === 24 && s.meta?.inlineTextStyles?.[b.id + '::headline']?.fontSize === 24) };
    });
    await step('Rendered copies retain three nested rows per root', {}, 9, () => page.locator('[data-lp-section-row]').count());
    await step('No React runtime error', {}, [], () => ctx.errors);
    await page.screenshot({ path: path.join(outDir, 'saved-subtree-reused.png') });
  });
  await run('LPB2-G02-UI02', 'Duplicate Section preserves nested content and local links', { action: 'tree duplicate' }, async () => {
    const ctx = await open(openHarness), page = ctx.page;
    await menu(page, 'host', 'duplicate');
    const s = await saved(ctx, (s) => s.blocks.length === 10);
    await step('Original and copy retain five blocks and valid independent references', {}, { integrity: true, original: true, roots: 2 }, () => ({ integrity: integrity(s), original: s.blocks.some((b) => b.id === 'form' && b.fields[0].id === 'field_phone') && s.blocks.some((b) => b.id === 'button' && b.ctaUrl === '#form'), roots: s.blocks.filter((b) => !b.sectionPlacement).length }));
    await step('Both nested structures render', {}, 6, () => page.locator('[data-lp-section-row]').count());
    await step('No React runtime error', {}, [], () => ctx.errors);
  });
  await run('LPB2-G02-UI03', 'Delete nested row removes only its descendants and owned metadata', { row: 'nested' }, async () => {
    const ctx = await open(openHarness), page = ctx.page;
    if (!(await page.locator('[data-lp-tree-menu-btn="nested"]').isVisible()))
      await page.locator('[data-lp-tree-toggle="sec:host"]').click();
    // The hierarchy initializes Rows/Columns expanded; locate the actual nested node.
    await menu(page, 'nested', 'delete');
    const s = await saved(ctx, (s) => s.blocks.length === 2);
    await step('Sibling stays; nested row, deeper row and removed metadata disappear', {}, { ids: ['host', 'left'], rows: ['root'], staleStyle: false, keptStyle: 24 }, () => ({ ids: s.blocks.map((b) => b.id), rows: s.blocks[0].style.lpRows.map((r) => r.id), staleStyle: !!s.meta?.inlineTextStyles?.['form::headline'], keptStyle: s.meta?.inlineTextStyles?.['left::headline']?.fontSize }));
    await step('Rendered form is removed and sibling remains', {}, { forms: 0, left: 1 }, async () => ({ forms: await page.locator('[data-lp-block-id="form"]').count(), left: await page.locator('[data-lp-col-id="root_a"] [data-lp-block-id="left"]').count() }));
    await step('No React runtime error', {}, [], () => ctx.errors);
  });
};
module.exports.fixture = fixture;
module.exports.open = open;
module.exports.menu = menu;
