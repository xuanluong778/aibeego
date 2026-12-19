const fs = require('node:fs');
const path = require('node:path');
const fixture = () => JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/landing-page-text-align-dark-direct.json'), 'utf8').replace(/^\uFEFF/, ''));
module.exports = async ({ runCase, step, openHarness, openBuilder, outDir }) => {
  const open = async () => {
    const h = await openHarness(); h.setCreamParitySpec(fixture()); await openBuilder(h.page);
    await h.page.locator('[data-lp-block-id="align_benefits"]').first().waitFor();
    return h;
  };
  const selectSection = async page => {
    await page.locator('[data-lp-section-chrome="1"][data-lp-block-id="align_benefits"]').first().click({ position: { x: 8, y: 8 } });
    await page.locator('[data-lp-inspector-rail-btn="content"]').click();
  };
  const contrast = locator => locator.evaluateAll(nodes => {
    const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = s => rgb(s).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum,v,i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    return nodes.map(n => {
      const cs = getComputedStyle(n), fg = cs.webkitTextFillColor && cs.webkitTextFillColor !== 'currentcolor' ? cs.webkitTextFillColor : cs.color;
      const a = lum(fg), b = lum(cs.backgroundColor);
      const icon = n.querySelector('svg'), iconColor = icon ? getComputedStyle(icon).color : cs.color, iconLum = lum(iconColor);
      return { label: n.textContent.trim(), foreground: fg, background: cs.backgroundColor, ratio: (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05), iconColor, iconRatio: (Math.max(iconLum,b) + 0.05) / (Math.min(iconLum,b) + 0.05) };
    });
  });
  const overflow = panel => panel.evaluate(root => [...root.querySelectorAll('*'), root].filter(n => n.clientWidth > 0 && n.getBoundingClientRect().height > 0).filter(n => {
    const s = getComputedStyle(n);
    return ['auto','scroll'].includes(s.overflowX) && n.scrollWidth > n.clientWidth + 1;
  }).map(n => ({ tag: n.tagName, cls: n.className, client: n.clientWidth, scroll: n.scrollWidth })));
  const clippedControls = panel => panel.evaluate(root => {
    const scroll = root.querySelector('[data-lp-inspector-scroll]');
    if (!scroll) return [{ missingScroll: true }];
    const r = scroll.getBoundingClientRect(), left = r.left + scroll.clientLeft, right = left + scroll.clientWidth;
    return [...scroll.querySelectorAll('button,input,select,textarea')].filter(n => {
      const b = n.getBoundingClientRect();
      return b.width > 2 && b.height > 2 && getComputedStyle(n).visibility !== 'hidden' && (b.left < left - 1 || b.right > right + 1);
    }).map(n => ({ tag: n.tagName, label: n.getAttribute('aria-label') || n.textContent.trim().slice(0,60), rect: n.getBoundingClientRect().toJSON(), left, right }));
  });
  await runCase('LP-UI-18', 'Sidebar: chữ/icon hiển thị đủ tương phản ở mọi lựa chọn',
    { minTextContrast: 4.5, options: ['all','mobile','desktop'] }, async () => {
      const { page, errors } = await open(); await selectSection(page);
      const modes = page.locator('[data-lp-section-visibility-mode]');
      await modes.first().scrollIntoViewIfNeeded();
      const values = await contrast(modes);
      await page.screenshot({ path: path.join(outDir, 'sidebar-section-visibility.png') });
      await step('Section: 3 nhãn có tương phản ít nhất 4.5:1 và icon 3:1', { values }, { count: 3, readable: true }, async () => ({ count: values.length, readable: values.every(v => v.ratio >= 4.5 && v.iconRatio >= 3) }));
      await page.locator('[data-lp-block-id="align_benefits"] [data-lp-inline-field="headline"]').first().click();
      const textModes = page.locator('[data-lp-text-box-visibility-mode]');
      await textModes.first().scrollIntoViewIfNeeded();
      const textValues = await contrast(textModes);
      await step('Text Box: 3 nhãn có tương phản ít nhất 4.5:1 và icon 3:1', { values: textValues }, { count: 3, readable: true, errors: [] }, async () => ({ count: textValues.length, readable: textValues.every(v => v.ratio >= 4.5 && v.iconRatio >= 3), errors: [...errors] }));
      for (const option of ['mobile', 'desktop', 'all']) {
        const btn = page.locator(`[data-lp-text-box-visibility-mode="${option}"]`);
        await btn.click(); await btn.hover(); await btn.focus();
        const actual = await contrast(textModes);
        await step('Chọn ' + option + ', hover/focus vẫn đọc được', { option, values: actual }, { selected: true, readable: true }, async () => ({ selected: await btn.getAttribute('aria-pressed') === 'true', readable: actual.every(v => v.ratio >= 4.5 && v.iconRatio >= 3) }));
      }
    });
  await runCase('LP-UI-19', 'Sidebar: không cuộn ngang, input và nút không bị cắt',
    { viewportWidths: [1680, 1280], panels: ['content','design','advanced','page-theme','add-components'], tolerance: 1 }, async () => {
      const { page, errors } = await open();
      const card = page.locator('[data-lp-element-kind="box"][data-lp-element-id="align_benefits::item:align_card1"]').first();
      await card.click({ position: { x: 8, y: 8 } });
      await page.locator('[data-lp-inspector-rail-btn="content"]').click();
      const quick = page.locator('[data-lp-text-box-dock="inspector"]'); await quick.waitFor();
      for (const width of [1680, 1280]) {
        await page.setViewportSize({ width, height: 1000 }); await page.waitForTimeout(700);
        const panel = page.locator('[data-lp-inspector]').filter({ visible: true }).first();
        const bars = await overflow(panel);
        const inputs = await quick.locator('[data-lp-text-box-padding] [data-lp-text-box-stepper]').evaluateAll(nodes => nodes.map(n => {
          const r = n.getBoundingClientRect(), p = n.closest('[data-lp-text-box-padding]').getBoundingClientRect();
          return { left: r.left, right: r.right, parentLeft: p.left, parentRight: p.right, width: r.width, inputWidth: n.querySelector('input').getBoundingClientRect().width };
        }));
        await page.screenshot({ path: path.join(outDir, 'sidebar-box-' + width + '.png') });
        await step('Hộp ' + width + 'px: bỏ cuộn ngang và giữ đủ 4 input padding', { bars, inputs, minimumInputWidth: 24 }, { horizontalScrollers: [], controlsFit: true, controls: 4 }, async () => ({ horizontalScrollers: [...bars], controlsFit: inputs.every(n => n.left >= n.parentLeft - 1 && n.right <= n.parentRight + 1 && n.inputWidth >= 24), controls: inputs.length }));
      }
      await page.setViewportSize({ width: 1680, height: 1000 });
      for (const surface of ['design', 'advanced', 'page-theme', 'add-components', 'content']) {
        await page.locator(`[data-lp-inspector-rail-btn="${surface}"]`).click();
        await page.waitForTimeout(250);
        const panel = page.locator('[data-lp-inspector]').filter({ visible: true }).first();
        await step('Panel ' + surface + ': không có vùng cuộn ngang', { surface }, [], () => overflow(panel));
        await step('Panel ' + surface + ': control không bị cắt ngang', { surface }, [], () => clippedControls(panel));
      }
      await step('Không lỗi runtime', {}, [], async () => [...errors]);
    });
};
