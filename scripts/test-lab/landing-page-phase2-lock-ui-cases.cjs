const path = require('node:path');
const { fixture, open } = require('./landing-page-phase2-data-ui-cases.cjs');
module.exports = async ({ runCase, step, openHarness, outDir }) => {
  let error;
  async function run(id, title, input, fn) {
    await runCase(id, title, input, async () => { try { await fn(); } catch(e) { error = e; throw e; } });
    if (error) throw error;
  }
  async function expand(page) {
    if (!(await page.locator('[data-lp-tree-row="root"]').isVisible()))
      await page.locator('[data-lp-tree-toggle="sec:host"]').click();
  }
  await run('LPB2-G02-LOCKUI01', 'D01 disables all Row and Column inspector edits', { flag: 'rowLayoutDisabled=true', decision: 'D01' }, async () => {
    const s = fixture(); s.meta.rowLayoutDisabled = true;
    const ctx = await open(openHarness, s), page = ctx.page;
    await expand(page);
    await page.locator('[data-lp-tree-row-label="root"]').dblclick();
    await step('Double click cannot start a Row rename in disabled mode', {}, 0, () => page.locator('[data-lp-tree-rename-input]').count());
    await page.locator('[data-lp-tree-row-label="root"]').click();
    await page.locator('[data-lp-inspector-rail-btn="design"]').click();
    await page.locator('[data-lp-row-disabled-notice]').waitFor();
    await step('Row inspector has no enabled editing controls and explains read-only mode', {}, { controls: true, enabled: 0, notice: true }, async () => ({
      controls: await page.locator('[data-lp-row-edit-fields] input,[data-lp-row-edit-fields] button,[data-lp-row-edit-fields] select').count() > 10,
      enabled: await page.locator('[data-lp-row-edit-fields]').evaluate((el) => [...el.querySelectorAll('input,button,select')].filter((c) => !c.matches(':disabled')).length),
      notice: (await page.locator('[data-lp-row-disabled-notice]').textContent()).includes('chỉ xem'),
    }));
    // Select through the Inspector breadcrumb, keeping the tree destination explicit.
    await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
    await page.locator('[data-lp-add-tab="layers"]').click();
    await expand(page);
    await page.locator('[data-lp-tree-col-label="root_a"]').dblclick();
    await step('Double click cannot start a Column rename in disabled mode', {}, 0, () => page.locator('[data-lp-tree-rename-input]').count());
    await page.locator('[data-lp-tree-col-label="root_a"]').click();
    await page.locator('[data-lp-inspector-rail-btn="design"]').click();
    await page.locator('[data-lp-column-inspector="root_a"]').waitFor();
    await step('Column inspector design, padding, span, visibility and lock controls are disabled', {}, 0, () => page.locator('[data-lp-row-edit-fields]').evaluate((el) => [...el.querySelectorAll('input,button,select')].filter((c) => !c.matches(':disabled')).length));
    await step('No autosave mutation and no runtime error', {}, { saves: 0, errors: [] }, () => ({ saves: ctx.requests.filter((r) => r.path?.endsWith('/autosave')).length, errors: ctx.errors }));
    await page.screenshot({ path: path.join(outDir, 'row-column-readonly.png') });
  });
  await run('LPB2-G02-LOCKUI02', 'D01 prevents tree menus bypassing disabled layout editing', { tree: 'Row/Column context menus' }, async () => {
    const s = fixture(); s.meta.rowLayoutDisabled = true;
    const ctx = await open(openHarness, s), page = ctx.page;
    await expand(page);
    for (const node of ['root', 'root_a']) {
      await page.locator(`[data-lp-tree-menu-btn="${node}"]`).click();
      await step('Every visible mutation action is disabled: ' + node, { node, readOnlyNavigation: 'edit opens the inspector, not a mutation' }, [], () => page.locator(`[data-lp-tree-menu-for="${node}"]`).evaluate((el) => [...el.querySelectorAll('[data-lp-tree-menu-action]')].filter((button) => button.getAttribute('data-lp-tree-menu-action') !== 'edit' && !button.matches(':disabled')).map((button) => button.getAttribute('data-lp-tree-menu-action'))));
      await step('Read-only Inspector navigation remains available: ' + node, {}, true, () => page.locator(`[data-lp-tree-menu-for="${node}"] [data-lp-tree-menu-action="edit"]`).isEnabled());
      await page.keyboard.press('Escape');
    }
    await step('Opening menus never rewrites Row/Column data', {}, 0, () => ctx.requests.filter((r) => r.path?.endsWith('/autosave')).length);
  });
  await run('LPB2-G02-LOCKUI03', 'Deep descendants inherit ancestor Column lock in tree actions', { ancestor: 'root_b', descendants: ['middle','form','button'] }, async () => {
    const s = fixture(); s.blocks[0].style.lpRows[0].columns[1].locked = true;
    const ctx = await open(openHarness, s), page = ctx.page;
    await expand(page);
    await page.locator('[data-lp-tree-menu-btn="form"]').click();
    await step('Delete and duplicate deep Form are disabled by the ancestor lock', {}, { delete: true, duplicate: true }, async () => ({
      delete: await page.locator('[data-lp-tree-menu-for="form"] [data-lp-tree-menu-action="delete"]').isDisabled(),
      duplicate: await page.locator('[data-lp-tree-menu-for="form"] [data-lp-tree-menu-action="duplicate"]').isDisabled(),
    }));
    await page.keyboard.press('Escape');
    await page.locator('[data-lp-tree-menu-btn="left"]').click();
    await step('Unlocked sibling remains editable', {}, { delete: false, duplicate: false }, async () => ({
      delete: await page.locator('[data-lp-tree-menu-for="left"] [data-lp-tree-menu-action="delete"]').isDisabled(),
      duplicate: await page.locator('[data-lp-tree-menu-for="left"] [data-lp-tree-menu-action="duplicate"]').isDisabled(),
    }));
    await step('No accidental save or runtime error', {}, { saves: 0, errors: [] }, () => ({ saves: ctx.requests.filter((r) => r.path?.endsWith('/autosave')).length, errors: ctx.errors }));
  });
};
