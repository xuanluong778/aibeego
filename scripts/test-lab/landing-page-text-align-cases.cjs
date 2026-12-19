const path = require('node:path');
module.exports = async ({ runCase, step, openHarness, outDir, openBuilder }) => {
  await runCase('LP-UI-17', 'Text Box: căn chữ theo khung, lưu lựa chọn và Undo',
    { fixture: 'Dark Direct, resize then align', resizeDx: -16, tolerance: 2, alignments: ['center', 'right', 'left'] }, async () => {
      const { page, errors, setCreamParitySpec } = await openHarness();
      const spec = JSON.parse(require('node:fs').readFileSync(path.join(__dirname, '../fixtures/landing-page-text-align-dark-direct.json'), 'utf8').replace(/^\uFEFF/, ''));
      setCreamParitySpec(spec);
      if (openBuilder) await openBuilder(page);
      else await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
      const text = page.locator('[data-lp-block-id="align_benefits"] [data-lp-inline-field="headline"]').first();
      await text.waitFor();
      await text.click();
      const controls = page.locator('[data-lp-inspector-segmented="text-align"]');
      await controls.waitFor();
      await page.waitForTimeout(700);
      const east = await text.locator('xpath=..').locator('[data-lp-resize-handle="e"]').boundingBox();
      const hx = east.x + east.width / 2, hy = east.y + east.height / 2;
      await page.mouse.move(hx, hy);
      await page.mouse.down();
      await page.mouse.move(hx - 16, hy, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(200);
      const geometry = (target = text) => target.evaluate(el => {
        const wrap = el.closest('[data-lp-inline-wrap],[data-lp-text-box]');
        const r = el.getBoundingClientRect(), box = wrap.getBoundingClientRect();
        const range = document.createRange(); range.selectNodeContents(el);
        const glyph = range.getBoundingClientRect();
        return { text: r.toJSON(), box: box.toJSON(), glyph: glyph.toJSON(), align: getComputedStyle(el).textAlign,
          width: getComputedStyle(el).width, maxWidth: getComputedStyle(el).maxWidth, inline: el.style.cssText };
      });
      for (const [value, label] of [['center', 'Giữa'], ['right', 'Phải'], ['left', 'Trái']]) {
        await controls.getByRole('tab', { name: label, exact: true }).click();
        await page.waitForTimeout(180);
        const actual = await geometry();
        await page.screenshot({ path: path.join(outDir, 'text-align-' + value + '.png') });
        await step('Chọn ' + label + ': chữ căn theo toàn bộ khung cam', { value, actual },
          { selected: true, css: value, fillsBox: true, glyphAligned: true, errors: [] }, async () => ({
            selected: await controls.getByRole('tab', { name: label, exact: true }).getAttribute('aria-selected') === 'true',
            css: actual.align,
            fillsBox: Math.abs(actual.text.width - actual.box.width) <= 2,
            glyphAligned: value === 'center' ? Math.abs(actual.glyph.left + actual.glyph.width / 2 - actual.box.left - actual.box.width / 2) <= 2
              : value === 'right' ? Math.abs(actual.glyph.right - actual.box.right) <= 2 : Math.abs(actual.glyph.left - actual.box.left) <= 2,
            errors: [...errors],
          }));
      }
      await page.locator('[data-lp-toolbar-btn="undo"]').first().click();
      await step('Undo khôi phục căn phải', {}, true, async () =>
        await controls.getByRole('tab', { name: 'Phải', exact: true }).getAttribute('aria-selected') === 'true');
      await controls.getByRole('tab', { name: 'Giữa', exact: true }).click();
      await page.locator('[data-lp-preview-switch]').first().click();
      const preview = page.locator('[data-lp-preview-shell]');
      await preview.waitFor();
      for (const device of ['desktop', 'mobile']) {
        if (device === 'mobile') await preview.locator('[data-lp-toolbar-btn="mobile"]').click();
        await page.waitForTimeout(700);
        const previewText = preview.locator('[data-lp-block-id="align_benefits"] [data-lp-field-anchor="headline"]').first();
        const actual = await geometry(previewText);
        await page.screenshot({ path: path.join(outDir, 'text-align-preview-' + device + '.png') });
        await step('Preview ' + device + ': giữ chữ ở giữa khung đã resize', { device, actual },
          { css: 'center', fillsBox: true, glyphCentered: true, fitsViewport: true }, async () => ({
            css: actual.align,
            fillsBox: Math.abs(actual.text.width - actual.box.width) <= 2,
            glyphCentered: Math.abs(actual.glyph.left + actual.glyph.width / 2 - actual.box.left - actual.box.width / 2) <= 2,
            fitsViewport: actual.box.width <= (device === 'mobile' ? 430 : 1680),
          }));
      }
    });
};
