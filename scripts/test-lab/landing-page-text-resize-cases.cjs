const path = require('node:path');

module.exports = async ({ runCase, step, openHarness, outDir, openBuilder }) => {
  await runCase('LP-UI-16', 'Text Box: E/W resize với tiêu đề, phụ đề và chữ trong card',
    { fixture: 'Agency Features, zero-gap text siblings', drag: { headline: -100, card: -24 }, tolerance: 4 }, async () => {
      const { page, errors, setCreamParitySpec } = await openHarness();
      setCreamParitySpec({
        version: 1, theme: 'BOLD',
        themeTokens: { primary: '#f97316', background: '#0c1a27', text: '#f2f7f8' },
        seo: { title: 'Resize QA', metaDescription: 'Resize QA' },
        blocks: [{
          id: 'resize_features', type: 'Features', enabled: true, spacing: 'lg', variant: 'cards',
          headline: 'Khám phá sáng tạo cho sản phẩm mới',
          subheadline: 'Ý tưởng ra mắt · Bộ hình ảnh sản phẩm · Thông điệp giới thiệu.',
          items: [
            { id: 'resize_card1', title: 'Ý tưởng ra mắt', description: 'Bắt đầu bằng mục tiêu kinh doanh, đối tượng khách hàng và những điểm thương hiệu cần thể hiện rõ.' },
            { id: 'resize_card2', title: 'Bộ hình ảnh sản phẩm', description: 'Phát triển ý tưởng thành hạng mục cụ thể, giúp đội ngũ và người phối hợp thống nhất trước.' },
            { id: 'resize_card3', title: 'Thông điệp giới thiệu', description: 'Bàn giao tài liệu, hướng dẫn sử dụng và cách đánh giá hiệu quả phù hợp với phạm vi dự án.' },
          ],
        }], meta: { clientRevision: 1, rendererVersion: 'agency-portfolio-v2', category: 'agency' },
      });
      if (openBuilder) await openBuilder(page);
      else await page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
      const host = page.locator('[data-lp-block-id="resize_features"]').first();
      await host.waitFor();
      const undo = page.locator('[data-lp-toolbar-btn="undo"]').first();
      const drag = async (wrap, edge, dx, dy = 0) => {
        const h = await wrap.locator(`[data-lp-resize-handle="${edge}"]`).boundingBox();
        const x = h.x + h.width / 2, y = h.y + h.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx, y + dy, { steps: 10 });
        await page.mouse.up();
        await page.waitForTimeout(150);
        return wrap.boundingBox();
      };
      for (const field of ['headline', 'subheadline', 'itemTitle:resize_card1', 'itemDesc:resize_card2']) {
        const text = host.locator(`[data-lp-inline-field="${field}"]`).first();
        await text.scrollIntoViewIfNeeded();
        await text.click();
        const wrap = text.locator('xpath=..');
        await wrap.locator('[data-lp-resize-handle="e"]').waitFor();
        // Selection opens the dock and animates canvas zoom; establish baseline afterwards.
        await page.waitForTimeout(700);
        const before = await wrap.boundingBox();
        const fontBefore = await text.evaluate(n => getComputedStyle(n).fontSize);
        const handle = await wrap.locator('[data-lp-resize-handle="e"]').boundingBox();
        const dx = field.startsWith('item') ? -24 : -100;
        const x = handle.x + handle.width / 2, y = handle.y + handle.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx, y, { steps: 10 });
        await page.waitForTimeout(100);
        const live = await wrap.boundingBox();
        const diagnostics = await wrap.evaluate(el => {
          const r = el.getBoundingClientRect();
          const root = el.closest('[data-lp-canvas-root]');
          const actors = '[data-lp-item-id],[data-lp-item-id]>:not(button):not([data-lp-transform-chrome]),[data-lp-section-element],[data-lp-free-child],[data-lp-free-box],[data-lp-section-chrome="1"],[data-lp-flow-copy]';
          return { css: el.style.cssText, collisions: [...root.querySelectorAll(actors)].filter(n => n !== el && !n.contains(el) && !el.contains(n)).filter(n => {
            const b = n.getBoundingClientRect();
            return r.left < b.right + 1 && r.right > b.left - 1 && r.top < b.bottom + 1 && r.bottom > b.top - 1;
          }).map(n => ({ tag: n.tagName, attrs: [...n.attributes].filter(a => a.name.startsWith('data-lp')).map(a => [a.name, a.value]), rect: n.getBoundingClientRect().toJSON() })) };
        });
        await page.mouse.up();
        await page.waitForTimeout(150);
        const after = await wrap.boundingBox();
        await page.screenshot({ path: path.join(outDir, 'text-resize-' + field.replace(':', '-') + '.png') });
        await step('E thu hẹp theo pointer, giữ font và cạnh trái: ' + field,
          { field, before, live, after, diagnostics, dx },
          { liveDelta: dx, committedDelta: dx, leftStable: true, fontStable: true, errors: [] },
          async () => ({
            liveDelta: Math.round((live.width - before.width) / 4) * 4,
            committedDelta: Math.round((after.width - before.width) / 4) * 4,
            leftStable: Math.abs(after.x - before.x) <= 4,
            fontStable: fontBefore === await text.evaluate(n => getComputedStyle(n).fontSize), errors: [...errors],
          }));
        const grown = await drag(wrap, 'e', 16);
        await step('E tăng rộng 16px sau khi thu hẹp: ' + field,
          { field, from: after, to: grown, dx: 16 }, true,
          async () => Math.abs(grown.width - after.width - 16) <= 4);
        await undo.click();
        await page.waitForTimeout(150);
        await step('Undo lần tăng rộng: ' + field, { width: after.width }, true,
          async () => Math.abs((await wrap.boundingBox()).width - after.width) <= 4);
        await undo.click();
        await page.waitForTimeout(150);
        await step('Undo một lần khôi phục width: ' + field, { originalWidth: before.width }, true,
          async () => Math.abs((await wrap.boundingBox()).width - before.width) <= 4);
        const west = await drag(wrap, 'w', 24);
        await step('W thu hẹp 24px, neo cạnh phải: ' + field,
          { field, before, after: west, dx: 24 }, { widthTracks: true, rightStable: true },
          async () => ({
            widthTracks: Math.abs(west.width - before.width + 24) <= 4,
            rightStable: Math.abs(west.x + west.width - before.x - before.width) <= 4,
          }));
        await undo.click();
        await page.waitForTimeout(150);
        const heightBefore = await wrap.boundingBox();
        const taller = await drag(wrap, 's', 0, 24);
        await step('S tăng chiều cao 24px, giữ width/font: ' + field,
          { before: heightBefore, after: taller, dy: 24 }, { heightTracks: true, widthStable: true, fontStable: true },
          async () => ({
            heightTracks: Math.abs(taller.height - heightBefore.height - 24) <= 4,
            widthStable: Math.abs(taller.width - heightBefore.width) <= 4,
            fontStable: fontBefore === await text.evaluate(n => getComputedStyle(n).fontSize),
          }));
        const shorter = await drag(wrap, 's', 0, -12);
        await step('S giảm chiều cao 12px: ' + field,
          { before: taller, after: shorter, dy: -12 }, true,
          async () => Math.abs(shorter.height - taller.height + 12) <= 4);
        await undo.click();
        await undo.click();
        await page.waitForTimeout(150);
      }
      // A painted canvas sibling is a fixture obstacle for the real resize
      // handler. Touching is allowed; growing through its interior is not.
      const headline = host.locator('[data-lp-inline-field="headline"]').first();
      await headline.click();
      const wrap = headline.locator('xpath=..');
      await page.waitForTimeout(700);
      const narrowed = await drag(wrap, 'e', -100);
      const obstacle = await wrap.evaluate(el => {
        const root = el.closest('[data-lp-canvas-root]');
        const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect();
        const scale = rr.width / root.offsetWidth;
        const n = document.createElement('div');
        n.dataset.lpFreeChild = '1';
        n.dataset.qaResizeObstacle = '1';
        Object.assign(n.style, {
          position: 'absolute', pointerEvents: 'none', background: '#ef4444',
          left: (r.right - rr.left + 12) / scale + 'px',
          top: (r.top - rr.top) / scale + 'px',
          width: 24 / scale + 'px', height: r.height / scale + 'px',
        });
        root.appendChild(n);
        return n.getBoundingClientRect().toJSON();
      });
      try {
        const blocked = await drag(wrap, 'e', 48);
        await step('Vẫn chặn resize xuyên phần tử khác (vật cản cách cạnh phải 12px)',
          { narrowed, obstacle, attemptedDx: 48, actual: blocked },
          { stoppedBeforeObstacle: true, rejectedFullGrowth: true },
          async () => ({
            stoppedBeforeObstacle: blocked.x + blocked.width <= obstacle.left + 0.5,
            rejectedFullGrowth: blocked.width < narrowed.width + 44,
          }));
      } finally {
        await page.locator('[data-qa-resize-obstacle]').evaluateAll(nodes => nodes.forEach(n => n.remove()));
      }
    });
};
