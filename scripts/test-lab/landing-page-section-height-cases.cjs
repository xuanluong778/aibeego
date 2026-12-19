const path = require('node:path');

module.exports = async ({ runCase, step, openHarness, outDir, openBuilder }) => {
  await runCase(
    'LP-UI-20',
    'Section: tăng/giảm chiều cao trong luồng, Undo và preview',
    {
      fixture: 'two adjacent Features sections, first minHeight 720px',
      renderers: ['agency-portfolio-v2', 'blank-starter-v1'],
      edges: ['s', 'n'],
      deltas: [-60, 60],
      tolerance: 4,
    },
    async () => {
      for (const rendererVersion of ['agency-portfolio-v2', 'blank-starter-v1']) {
        const { page, errors, requests, setCreamParitySpec } = await openHarness({
          width: 1440,
          height: 1200,
        });
        setCreamParitySpec({
          version: 1,
          theme: 'MODERN',
          themeTokens: { primary: '#2563eb', background: '#ffffff', text: '#0f172a' },
          seo: { title: 'Section height QA', metaDescription: 'Section height QA' },
          blocks: [
            {
              id: 'height_features',
              type: 'Features',
              enabled: true,
              spacing: 'md',
              variant: 'cards',
              headline: 'Ba mục giới thiệu',
              style: { minHeight: '720px' },
              items: [1, 2, 3].map((n) => ({
                id: 'height_card' + n,
                title: 'Tiêu đề mục ' + n,
                description: 'Giới thiệu sản phẩm hoặc dịch vụ của bạn.',
              })),
            },
            {
              id: 'height_next',
              type: 'Features',
              enabled: true,
              spacing: 'md',
              variant: 'cards',
              headline: 'Section tiếp theo',
              background: '#f1f5f9',
              items: [
                {
                  id: 'next_card',
                  title: 'Nội dung tiếp theo',
                  description: 'Luôn ở sau section đầu.',
                },
              ],
            },
          ],
          meta: { clientRevision: 1, rendererVersion, category: 'agency' },
        });
        if (openBuilder) await openBuilder(page);
        else
          await page
            .getByRole('button', { name: 'View Builder Cream Parity', exact: true })
            .click();
        const host = page
          .locator('[data-lp-section-chrome="1"][data-lp-block-id="height_features"]')
          .first();
        const next = page
          .locator('[data-lp-section-chrome="1"][data-lp-block-id="height_next"]')
          .first();
        await host.waitFor();
        await host.focus();
        await page.keyboard.press('Enter');
        await host
          .locator(':scope > [data-lp-transform-chrome] [data-lp-resize-handle="s"]')
          .waitFor();
        await page.waitForTimeout(800);
        const undo = page.locator('[data-lp-toolbar-btn="undo"]').first();
        const measure = () =>
          host.evaluate((el) => ({
            rect: el.getBoundingClientRect().toJSON(),
            scale: el.getBoundingClientRect().width / el.offsetWidth,
            mode: el.dataset.lpPositionMode,
            transform: getComputedStyle(el).transform,
            minHeight: parseFloat(el.style.minHeight),
          }));
        const baseline = await measure();
        for (const edge of ['s', 'n']) {
          for (const heightDelta of [-60, 60]) {
            const before = await measure();
            const nextBefore = await next.boundingBox();
            const handle = host.locator(
              `:scope > [data-lp-transform-chrome] [data-lp-resize-handle="${edge}"]`,
            );
            await handle.scrollIntoViewIfNeeded();
            const h = await handle.boundingBox();
            const stableBefore = await measure();
            const x = h.x + h.width / 2,
              y = h.y + h.height / 2;
            const dy = edge === 's' ? heightDelta : -heightDelta;
            const hit = await page.evaluate(
              ({ x, y }) => document.elementFromPoint(x, y)?.outerHTML.slice(0, 1000),
              { x, y },
            );
            await step(
              'Cạnh resize nhận được pointer: ' + edge,
              { x, y, hit },
              true,
              async () =>
                await handle.evaluate(
                  (el, point) => el.contains(document.elementFromPoint(point.x, point.y)),
                  { x, y },
                ),
            );
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x, y + dy, { steps: 12 });
            await page.waitForTimeout(100);
            const live = await measure();
            await page.mouse.up();
            await page.waitForTimeout(200);
            const after = await measure();
            const nextAfter = await next.boundingBox();
            await step(
              `${rendererVersion}: ${edge.toUpperCase()} ${heightDelta > 0 ? 'tăng' : 'giảm'} chiều cao 60px: live và sau thả`,
              { edge, dy, before: stableBefore, live, after, nextBefore, nextAfter },
              {
                liveTracks: true,
                commitTracks: true,
                topStable: true,
                widthStable: true,
                flow: true,
                nextFollows: true,
                noOverlap: true,
                errors: [],
              },
              async () => ({
                liveTracks:
                  Math.abs(live.rect.height - stableBefore.rect.height - heightDelta) <= 4,
                commitTracks:
                  Math.abs(after.rect.height - stableBefore.rect.height - heightDelta) <= 4,
                topStable: Math.abs(after.rect.top - stableBefore.rect.top) <= 4,
                widthStable: Math.abs(after.rect.width - stableBefore.rect.width) <= 4,
                flow: after.mode === 'flow' && after.transform === 'none',
                nextFollows: Math.abs(nextAfter.y - nextBefore.y - heightDelta) <= 4,
                noOverlap: nextAfter.y >= after.rect.bottom - 1,
                errors: [...errors],
              }),
            );
            await page.screenshot({
              path: path.join(
                outDir,
                `section-height-${rendererVersion}-${edge}-${heightDelta}.png`,
              ),
            });
            await undo.click();
            await page.waitForTimeout(200);
            await step(
              'Undo khôi phục chiều cao sau ' + edge + '/' + heightDelta,
              { originalHeight: before.rect.height },
              true,
              async () => Math.abs((await measure()).rect.height - before.rect.height) <= 4,
            );
          }
        }
        await step(
          'Baseline sau Undo, không phát sinh layout tự do',
          { baseline },
          true,
          async () => {
            const now = await measure();
            return Math.abs(now.rect.height - baseline.rect.height) <= 4 && now.mode === 'flow';
          },
        );
        const cancelHandle = await host
          .locator(':scope > [data-lp-transform-chrome] [data-lp-resize-handle="s"]')
          .boundingBox();
        await page.mouse.move(
          cancelHandle.x + cancelHandle.width / 2,
          cancelHandle.y + cancelHandle.height / 2,
        );
        await page.mouse.down();
        await page.mouse.move(
          cancelHandle.x + cancelHandle.width / 2,
          cancelHandle.y + cancelHandle.height / 2 - 40,
          { steps: 8 },
        );
        await page.keyboard.press('Escape');
        await page.mouse.up();
        await page.waitForTimeout(200);
        await step(
          rendererVersion + ': Escape hủy resize và khôi phục baseline',
          { baseline, attemptedDy: -40 },
          true,
          async () => Math.abs((await measure()).rect.height - baseline.rect.height) <= 4,
        );
        // Lower the requested minimum past the content: content must remain in
        // flow and fully inside the section rather than clip into its neighbour.
        await host.focus();
        await page.keyboard.press('Enter');
        const floorHandle = await host
          .locator(':scope > [data-lp-transform-chrome] [data-lp-resize-handle="n"]')
          .boundingBox();
        await page.mouse.move(
          floorHandle.x + floorHandle.width / 2,
          floorHandle.y + floorHandle.height / 2,
        );
        await page.mouse.down();
        await page.mouse.move(
          floorHandle.x + floorHandle.width / 2,
          floorHandle.y + floorHandle.height / 2 + 700,
          { steps: 12 },
        );
        await page.mouse.up();
        await page.waitForTimeout(200);
        const floor = await measure();
        await step(
          rendererVersion + ': không co nhỏ hơn nội dung tự nhiên',
          { floor, attemptedDy: 700 },
          { shrunk: true, contentContained: true, nextClear: true, flow: true },
          async () => ({
            shrunk: floor.rect.height < baseline.rect.height - 4,
            contentContained: await host.evaluate((el) => {
              const bounds = el.getBoundingClientRect();
              return [...el.querySelectorAll('[data-lp-inline-field],img')].every((n) => {
                const r = n.getBoundingClientRect();
                return r.bottom <= bounds.bottom + 1 && r.top >= bounds.top - 1;
              });
            }),
            nextClear: (await next.boundingBox()).y >= floor.rect.bottom - 1,
            flow: floor.mode === 'flow' && floor.transform === 'none',
          }),
        );
        await undo.click();
        await page.waitForTimeout(200);
        await step(
          rendererVersion + ': Undo sau co tới nội dung khôi phục baseline',
          { baseline },
          true,
          async () => Math.abs((await measure()).rect.height - baseline.rect.height) <= 4,
        );
        // Commit one real edit, inspect the outgoing autosave and reload that exact
        // saved fixture. Expected minHeight comes from the pointer input/scale.
        const saveBefore = await measure();
        const h = await host
          .locator(':scope > [data-lp-transform-chrome] [data-lp-resize-handle="s"]')
          .boundingBox();
        await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
        await page.mouse.down();
        await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2 - 60, { steps: 12 });
        await page.mouse.up();
        await page.waitForTimeout(1800);
        const saved = requests.filter((r) => r.method !== 'GET' && r.body?.draftSpec?.blocks).at(-1)
          ?.body.draftSpec;
        const expectedMin = Math.max(
          56,
          Math.round(saveBefore.rect.height / saveBefore.scale - 60 / saveBefore.scale),
        );
        await step(
          rendererVersion + ': autosave lưu minHeight, giữ flow',
          { expectedMin, saved },
          true,
          async () => {
            const b = saved?.blocks.find((b) => b.id === 'height_features');
            return (
              !!b &&
              Math.abs(parseFloat(b.style.minHeight) - expectedMin) <= 2 &&
              b.positionMode !== 'free' &&
              !b.freeLayout
            );
          },
        );
        await page.locator('[data-lp-preview-switch]').click();
        await page.waitForTimeout(800);
        const preview = await measure();
        await step(
          rendererVersion + ': preview giữ chiều cao CSS đã lưu',
          { expectedMin, preview },
          true,
          async () => Math.abs(preview.rect.height / preview.scale - expectedMin) <= 3,
        );
        await page.screenshot({
          path: path.join(outDir, 'section-height-preview-' + rendererVersion + '.png'),
        });
        setCreamParitySpec(saved);
        await page.reload();
        if (openBuilder) await openBuilder(page);
        else
          await page
            .getByRole('button', { name: 'View Builder Cream Parity', exact: true })
            .click();
        await host.waitFor();
        await page.waitForTimeout(800);
        const reloaded = await measure();
        await step(
          rendererVersion + ': tải lại bản lưu giữ chiều cao/flow',
          { expectedMin, reloaded },
          true,
          async () =>
            Math.abs(reloaded.rect.height / reloaded.scale - expectedMin) <= 3 &&
            reloaded.mode === 'flow',
        );
      }
    },
  );
};
