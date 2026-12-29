const path = require('node:path');

module.exports = async ({ runCase, step, openHarness, outDir, openBuilder, loadFixture, getDragSource, performDrag }) => {
  await runCase(
    'LP-UI-21',
    'Kéo element chia đều toàn bộ cột của hàng 2 → 3 → 4',
    {
      fixtures: [
        'Section Library imgc-04, two native columns',
        'single column minimal copy',
        'native Features card',
      ],
      targetColumns: [2, 3, 4],
      shareOfUsableRow: [0.5, 1 / 3, 0.25],
      edges: ['right', 'left'],
      tolerancePx: 2,
    },
    async () => {
      for (const scenario of ['library', 'single', 'native']) {
        const baseCount = scenario === 'library' ? 2 : 1;
        const { page, errors, requests, setCreamParitySpec } = await openHarness({
          width: 1440,
          height: 1100,
        });
        const spec = loadFixture ? await loadFixture() : await page.evaluate(() => window.__lpEqualColumnsFixture);
        if (!openBuilder) await page.evaluate(() => { window.__lpEqualColumnsTesting = true; });
        if (baseCount === 1)
          spec.blocks[0].style.lpSectionLibrary.presentation.layout = 'minimal-copy';
        if (scenario === 'native') {
          spec.blocks = [
            {
              id: 'native-equal-card',
              type: 'Features',
              enabled: true,
              spacing: 'md',
              variant: 'cards',
              headline: 'Một hàng card gốc',
              items: [
                {
                  id: 'native-original-card',
                  title: 'Card gốc',
                  description: 'Giữ nội dung gốc khi chèn thêm cột.',
                },
              ],
            },
          ];
          spec.meta = {
            clientRevision: 1,
            rendererVersion: 'agency-portfolio-v2',
            category: 'agency',
          };
        }
        const id = spec.blocks[0].id;
        setCreamParitySpec(spec);
        if (openBuilder) await openBuilder(page);
        else await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
        const host = page.locator(`[data-lp-section-chrome="1"][data-lp-block-id="${id}"]`).first();
        await host.waitFor();
        await page.waitForTimeout(900);
        const measure = () =>
          host.evaluate((h) => {
            const grid =
              h.querySelector('[data-lp-content-columns]') ||
              h.querySelector('[data-lp-hero-grid]');
            const cells = grid.hasAttribute('data-lp-content-columns')
              ? [...grid.querySelectorAll(':scope > [data-lp-content-column]')]
              : [...grid.children];
            const r = grid.getBoundingClientRect();
            const scale = r.width / grid.offsetWidth;
            return {
              grid: r.toJSON(),
              gap: parseFloat(getComputedStyle(grid).columnGap) * scale,
              cells: cells.map((n) => n.getBoundingClientRect().toJSON()),
              inserted: [...h.querySelectorAll('[data-lp-section-element]')].map((n) => ({
                id: n.dataset.lpBlockId,
                row: !!n.closest('[data-lp-section-row]'),
                rect: n.getBoundingClientRect().toJSON(),
              })),
              tracks: getComputedStyle(grid).gridTemplateColumns,
              errors: [],
            };
          });
        const check = async (count, label) => {
          const actual = await measure();
          await page.screenshot({
            path: path.join(outDir, `equal-columns-${scenario}-${label}.png`),
          });
          const expectedWidth = (actual.grid.width - actual.gap * (count - 1)) / count;
          await step(
            label + ': ' + count + ' cột bằng nhau trên cùng hàng',
            { count, fraction: 1 / count, actual, tolerancePx: 2 },
            { count, equal: true, sameRow: true, insertedFillCell: true, errors: [] },
            async () => ({
              count: actual.cells.length,
              equal: actual.cells.every((r) => Math.abs(r.width - expectedWidth) <= 2),
              sameRow:
                Math.max(...actual.cells.map((r) => r.top)) <
                Math.min(...actual.cells.map((r) => r.bottom)) - 2,
              insertedFillCell: actual.inserted.every(
                (n) => Math.abs(n.rect.width - expectedWidth) <= 2,
              ),
              errors: [...errors],
            }),
          );
        };
        const latest = () =>
          requests.filter((r) => r.body?.draftSpec?.blocks).at(-1)?.body.draftSpec;
        const drag = async (edge = 'right') => {
          const source = getDragSource ? await getDragSource(page, host) : page.locator('[data-qa-column-drag]');
          if (!performDrag) {
            const s = await source.boundingBox();
            await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
            await page.mouse.down();
            await page.mouse.move(s.x + s.width / 2 - 24, s.y + s.height / 2, { steps: 8 });
          }
          const target = await host.evaluate((h, edge) => {
            const nodes = [...h.querySelectorAll('[data-lp-section-element]')];
            const grid =
              h.querySelector('[data-lp-content-columns]') ||
              h.querySelector('[data-lp-hero-grid]') ||
              h.querySelector('section');
            const last =
              nodes.at(-1) ||
              [...h.querySelectorAll('[data-lp-item-id]')].at(-1) ||
              [...grid.children].at(-1);
            const r = last.getBoundingClientRect();
            return {
              x: edge === 'left' ? r.left + 3 : r.right - 3,
              y: r.top + Math.min(50, r.height / 2),
            };
          }, edge);
          if (performDrag) {
            const marker = await performDrag(source, target);
            await page.waitForTimeout(900);
            return marker;
          }
          await page.mouse.move(target.x, target.y, { steps: 20 });
          await page.mouse.move(target.x + 0.5, target.y + 0.5);
          await page.locator('[data-lp-sidebar-drop-indicator]').waitFor();
          const marker = await page
            .locator('[data-lp-sidebar-drop-indicator]')
            .evaluate((n) => n.outerHTML.slice(0, 800));
          await page.mouse.up();
          await page.locator('[data-lp-sidebar-drop-indicator]').waitFor({ state: 'detached' });
          await page.waitForTimeout(900);
          return marker;
        };
        if (baseCount === 2) await check(2, 'baseline');
        for (const count of baseCount === 1 ? [2, 3, 4] : [3, 4]) {
          const marker = await drag(count === 4 ? 'left' : 'right');
          await check(count, 'after-drop-' + count);
          for (let i = 0; i < 25; i++) {
            if (latest()?.blocks.filter((b) => b.sectionPlacement).length === count - baseCount)
              break;
            await page.waitForTimeout(100);
          }
          const saved = latest();
          await step(
            'Autosave: model ' + count + ' cột, không tạo hàng con trong cột',
            { count, marker, saved },
            true,
            async () => {
              const hostBlock = saved.blocks[0],
                children = saved.blocks.filter((b) => b.sectionPlacement);
              const occupied = [
                ...hostBlock.style.lpNativeColumnIndices,
                ...children.map((b) => b.sectionPlacement.columnIndex),
              ].sort((a, b) => a - b);
              return (
                hostBlock.style.lpContentColumns === count &&
                children.every((b) => !b.sectionPlacement.row) &&
                JSON.stringify(occupied) ===
                  JSON.stringify(Array.from({ length: count }, (_, i) => i))
              );
            },
          );
        }
        await page.locator('[data-lp-toolbar-btn="undo"]').click();
        await page.waitForTimeout(350);
        await check(3, 'undo');
        await page.locator('[data-lp-toolbar-btn="redo"]').click();
        await page.waitForTimeout(350);
        await check(4, 'redo');
        await page.waitForTimeout(1700);
        const saved = latest();
        await page.locator('[data-lp-preview-switch]').click();
        await page.waitForTimeout(800);
        await check(4, 'preview');
        setCreamParitySpec(saved);
        await page.reload();
        if (openBuilder) await openBuilder(page);
        else {
          await page.evaluate(() => { window.__lpEqualColumnsTesting = true; });
          await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
        }
        await host.waitFor();
        await page.waitForTimeout(900);
        await check(4, 'reload');
        await page.locator('[data-lp-toolbar-btn="mobile"]').click();
        await page.waitForTimeout(1000);
        const mobile = await measure();
        await step(
          'Mobile xếp dọc đủ 4 cột, không tràn ngang',
          { device: 'mobile', mobile },
          true,
          async () =>
            mobile.cells.length === 4 &&
            mobile.cells.every((r) => Math.abs(r.width - mobile.grid.width) <= 2) &&
            mobile.cells.every((r, i) => i === 0 || r.top >= mobile.cells[i - 1].bottom - 2),
        );
      }
    },
  );
};
