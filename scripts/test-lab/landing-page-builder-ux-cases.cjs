const fs = require('node:fs'),
  path = require('node:path');
const block = (id) => ({
  id,
  type: 'Benefits',
  enabled: true,
  spacing: 'none',
  background: '#fff',
  variant: 'list',
  headline: id,
  items: [],
});
const row = (id, parentColId) => ({
  id,
  mode: 'grid12',
  gapX: 24,
  columns: [
    { id: id + '_a', spanDesktop: 6 },
    { id: id + '_b', spanDesktop: 6 },
  ],
  ...(parentColId ? { parentColId } : {}),
});
function fixture(nested = false, locked = false) {
  const rows = [row('root')];
  if (nested) {
    const child = row('nested', 'root_b');
    if (locked) child.columns[1].locked = true;
    rows.push(child);
  }
  return {
    version: 1,
    theme: 'MODERN',
    themeTokens: {
      primary: '#0A3D30',
      background: '#fff',
      surface: '#fff',
      text: '#0F172A',
      fontFamily: 'Arial',
      radius: '8px',
    },
    seo: { title: 'Nested QA', metaDescription: 'Isolated' },
    meta: { clientRevision: 1 },
    blocks: [
      { ...block('host'), style: { lpRows: rows } },
      {
        ...block('keep'),
        sectionPlacement: {
          sectionId: 'host',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'root', c: 0, colId: 'root_a' },
        },
      },
    ],
  };
}
async function open(openHarness, s) {
  const ctx = await openHarness({ width: 1720, height: 1050 });
  ctx.setCreamParitySpec(s);
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-canvas-root]').waitFor();
  await ctx.page.waitForTimeout(400);
  return ctx;
}
const model = (ctx) =>
  [...ctx.requests].reverse().find((r) => r.path?.endsWith('/autosave') && r.body?.draftSpec)?.body
    .draftSpec;
async function saved(ctx) {
  for (let i = 0; i < 30 && !model(ctx); i++) await ctx.page.waitForTimeout(200);
  return model(ctx);
}
async function palette(page) {
  await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
  await page.locator('[data-lp-add-tab="add"]').click();
}
async function dropText(ctx, colId, edge) {
  const page = ctx.page;
  await palette(page);
  const source = page.locator('[data-lp-quick-card="text"]'),
    target = page.locator(`[data-lp-col-id="${colId}"]`);
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  await source.dragTo(target, {
    targetPosition: { x: Math.max(10, box.width / 2), y: edge ? box.height - 3 : box.height / 2 },
  });
}
module.exports = async ({ runCase, step, openHarness, outDir }) => {
  await runCase(
    'LPB-UX-01',
    'Builder opens the Section tree by default',
    { viewport: 'desktop' },
    async () => {
      const { page } = await open(openHarness, fixture());
      await step(
        'Section list is visible immediately without pressing Add',
        { sections: 1 },
        { panel: true, sectionVisible: true, addCards: false },
        async () => ({
          panel: await page.locator('[data-lp-add-components-root]').isVisible(),
          sectionVisible: await page.locator('[data-lp-tree-section="host"]').isVisible(),
          addCards: await page.locator('[data-lp-quick-card="text"]').isVisible(),
        }),
      );
      await page.screenshot({ path: path.join(outDir, 'default-section-tree.png') });
    },
  );
  await runCase(
    'LPB-UX-02',
    'Create child columns in selected parent and preserve hierarchy',
    { parent: 'root_b', childPreset: 'two-col' },
    async () => {
      const ctx = await open(openHarness, fixture()),
        page = ctx.page;
      await page.locator('[data-lp-col-add-btn="root_b"]').click();
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-preset-card="two-col"]').click();
      await page.waitForTimeout(250);
      const nested = page.locator('[data-lp-row-parent-col="root_b"]');
      await nested.waitFor();
      await step(
        'Child Row stays inside Column 2; parent retains exactly two columns',
        {},
        { rootColumns: 2, childColumns: 2, inside: true, originalKept: 1 },
        async () => ({
          rootColumns: await page
            .locator('[data-lp-section-row="root"] > [data-lp-col-config="1"]')
            .count(),
          childColumns: await nested.locator(':scope > [data-lp-col-config="1"]').count(),
          inside: await nested.evaluate(
            (el) => el.closest('[data-lp-col-id]')?.getAttribute('data-lp-col-id') === 'root_b',
          ),
          originalKept: await page
            .locator('[data-lp-col-id="root_a"] [data-lp-block-id="keep"]')
            .count(),
        }),
      );
      await step(
        'Nested columns share available parent width without horizontal overflow',
        {},
        true,
        () =>
          nested.evaluate((el) => {
            const cols = [...el.querySelectorAll(':scope > [data-lp-col-config="1"]')],
              p = el.parentElement.getBoundingClientRect(),
              r = el.getBoundingClientRect(),
              a = cols.map((c) => c.getBoundingClientRect());
            return (
              a.length === 2 &&
              Math.abs(a[0].width - a[1].width) <= 1 &&
              r.left >= p.left - 1 &&
              r.right <= p.right + 1 &&
              a.every((c) => c.right <= r.right + 1)
            );
          }),
      );
      const s = await saved(ctx);
      await step(
        'Autosave preserves new parent linkage and original block IDs',
        {},
        true,
        () =>
          !!s?.blocks[0].style.lpRows.some((r) => r.parentColId === 'root_b') &&
          s.blocks.some((b) => b.id === 'keep'),
      );
      await page.locator('[data-lp-toolbar-btn="undo"]').click();
      await page.waitForTimeout(150);
      await step('One Undo removes child row and keeps parent layout', {}, 0, () =>
        page.locator('[data-lp-row-parent-col="root_b"]').count(),
      );
      await page.locator('[data-lp-toolbar-btn="redo"]').click();
      await nested.waitFor();
      await page.screenshot({ path: path.join(outDir, 'nested-columns.png') });
    },
  );
  await runCase(
    'LPB-UX-03',
    'Sidebar Text drop on empty nested Column edge uses innermost target',
    { target: 'nested_b', edge: 'bottom-3px' },
    async () => {
      const ctx = await open(openHarness, fixture(true)),
        page = ctx.page;
      await dropText(ctx, 'nested_b', true);
      const preset = page.locator('[data-lp-title-preset]').first();
      await preset.waitFor();
      await preset.click();
      await page.waitForTimeout(400);
      await step(
        'Exactly one Text attaches to nested Column; no new root block or parent column',
        {},
        { nestedText: 1, rootColumns: 2, totalInserted: 2 },
        async () => ({
          nestedText: await page
            .locator('[data-lp-col-id="nested_b"] [data-lp-section-element]')
            .count(),
          rootColumns: await page
            .locator('[data-lp-section-row="root"] > [data-lp-col-config="1"]')
            .count(),
          totalInserted: await page.locator('[data-lp-section-element]').count(),
        }),
      );
      const s = await saved(ctx);
      await step(
        'Autosave references nested Row and stable Column ID',
        {},
        true,
        () =>
          !!s?.blocks.some(
            (b) =>
              b.id !== 'keep' &&
              b.sectionPlacement?.row?.id === 'nested' &&
              b.sectionPlacement.row.colId === 'nested_b',
          ),
      );
      await page.screenshot({ path: path.join(outDir, 'nested-drop-edge.png') });
    },
  );
  await runCase(
    'LPB-UX-04',
    'Locked nested Column rejects drag without falling back to Section',
    { target: 'nested_b', locked: true },
    async () => {
      const ctx = await open(openHarness, fixture(true, true)),
        page = ctx.page;
      await dropText(ctx, 'nested_b', false);
      await page.waitForTimeout(250);
      await step(
        'No picker opens for locked target and existing content remains',
        {},
        { picker: 0, inserted: 1 },
        async () => ({
          picker: await page.locator('[data-lp-title-preset]').count(),
          inserted: await page.locator('[data-lp-section-element]').count(),
        }),
      );
      await page.screenshot({ path: path.join(outDir, 'locked-nested-drop.png') });
    },
  );
};
