const path = require('node:path');

function makeLongPageSpec(sectionCount = 12) {
  const blocks = [];
  for (let i = 1; i <= sectionCount; i++) {
    const id = `sec_${String(i).padStart(2, '0')}`;
    blocks.push({
      id,
      type: 'Benefits',
      enabled: true,
      spacing: 'lg',
      background: i % 2 === 0 ? '#0d261f' : '#091b16',
      variant: 'cards',
      layerName: `Agency · Section ${i}`,
      headline: `Tiêu đề Section ${i}`,
      subheadline: `Mô tả chi tiết nội dung cho section số ${i} để tạo chiều cao trang dài thực tế.`,
      items: [
        { id: `${id}_i1`, title: `Mục A (${i})`, description: 'Nội dung chi tiết thẻ thứ nhất trong section.' },
        { id: `${id}_i2`, title: `Mục B (${i})`, description: 'Nội dung chi tiết thẻ thứ hai trong section.' },
        { id: `${id}_i3`, title: `Mục C (${i})`, description: 'Nội dung chi tiết thẻ thứ ba trong section.' },
      ],
    });
  }
  return {
    version: 1,
    theme: 'MODERN',
    themeTokens: {
      primary: '#10b981',
      background: '#061a14',
      surface: '#0a251d',
      text: '#f8fafc',
      fontFamily: 'Arial',
      radius: '12px',
    },
    seo: { title: 'Add Section UX QA', metaDescription: 'Isolated fixture' },
    meta: { clientRevision: 1, rendererVersion: 'agency-portfolio-v2' },
    blocks,
  };
}

async function openLongBuilder(openHarness, spec, opts = {}) {
  const ctx = await openHarness({ width: 1720, height: 1050 });
  ctx.setCreamParitySpec(spec);
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-canvas-root]').waitFor();
  await ctx.page.locator('[data-lp-tree-bottom-add-section="1"]').waitFor();
  if (opts.lockAppShellViewport !== false) {
    // Only apply viewport lock in standalone harness when host didn't already lock height.
    // On real AppShell (localhost:8080), [data-lp-canvas-scroll] already overflows natively.
    await ctx.page.evaluate(() => {
      const sc = document.querySelector('[data-lp-canvas-scroll]');
      if (sc && sc.scrollHeight > sc.clientHeight + 2) return;
      const root = document.querySelector('[data-lp-builder-root]');
      const host = root?.parentElement;
      const shell = host?.parentElement;
      if (shell instanceof HTMLElement) {
        shell.style.height = 'calc(100vh - 44px)';
        shell.style.overflow = 'hidden';
      }
      if (host instanceof HTMLElement) {
        host.style.height = '100%';
        host.style.display = 'flex';
        host.style.flexDirection = 'column';
        host.style.overflow = 'hidden';
      }
    });
  }
  await ctx.page.waitForTimeout(450);
  return ctx;
}

const latestAutosavedSpec = (ctx) =>
  [...ctx.requests].reverse().find((r) => r.path?.endsWith('/autosave') && r.body?.draftSpec)?.body
    .draftSpec;

async function waitForAutosave(ctx, predicate) {
  for (let i = 0; i < 40; i++) {
    const s = latestAutosavedSpec(ctx);
    if (s && (!predicate || predicate(s))) return s;
    await ctx.page.waitForTimeout(200);
  }
  return latestAutosavedSpec(ctx);
}

async function measureSectionViewportVisibility(page, blockId) {
  return page.evaluate((id) => {
    const scroll = document.querySelector('[data-lp-canvas-scroll]');
    const el = document.querySelector(
      `[data-lp-canvas-root] [data-lp-block-id="${CSS.escape(id)}"][data-lp-section-chrome="1"]`,
    );
    if (!scroll || !el) return { found: false, scrollTop: 0, inView: false, mode: 'none' };
    const isInternal = scroll.scrollHeight > scroll.clientHeight + 2;
    const sr = isInternal
      ? scroll.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight, height: window.innerHeight };
    const er = el.getBoundingClientRect();
    const visibleH = Math.max(0, Math.min(er.bottom, sr.bottom) - Math.max(er.top, sr.top));
    return {
      found: true,
      mode: isInternal ? 'internal' : 'window',
      scrollTop: Math.round(isInternal ? scroll.scrollTop : window.scrollY),
      scrollHeight: Math.round(isInternal ? scroll.scrollHeight : document.documentElement.scrollHeight),
      clientHeight: Math.round(isInternal ? scroll.clientHeight : window.innerHeight),
      elTopRel: Math.round(er.top - sr.top),
      elBottomRel: Math.round(er.bottom - sr.top),
      elHeight: Math.round(er.height),
      visibleH: Math.round(visibleH),
      inView: visibleH >= Math.min(er.height * 0.65, sr.height * 0.45),
    };
  }, blockId);
}

async function waitForScrollIntoView(page, blockId, timeoutMs = 2500) {
  const deadline = Date.now() + timeoutMs;
  let last = await measureSectionViewportVisibility(page, blockId);
  while (Date.now() < deadline) {
    if (last.found && last.scrollTop > 200 && last.inView) {
      await page.waitForTimeout(200);
      last = await measureSectionViewportVisibility(page, blockId);
      if (last.found && last.scrollTop > 200 && last.inView) return last;
    }
    await page.waitForTimeout(120);
    last = await measureSectionViewportVisibility(page, blockId);
  }
  return last;
}

module.exports = async ({ runCase, step, openHarness, outDir }) => {
  await runCase(
    'LPB-ADDSEC-01',
    'Bấm + Section từ đầu trang dài → chọn + Thêm phần trống → chèn xuống cuối và tự cuộn đúng tới Section mới',
    { initialSections: 20, startScrollTop: 0, selectedBeforeAdd: 'sec_01' },
    async () => {
      const ctx = await openLongBuilder(openHarness, makeLongPageSpec(20));
      const page = ctx.page;

      // Select section #1 and guarantee scroll is pinned to top (scrollTop = 0)
      await page.locator('[data-lp-tree-section="sec_01"]').click();
      await page.evaluate(() => {
        const sc = document.querySelector('[data-lp-canvas-scroll]');
        if (sc) sc.scrollTop = 0;
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(150);

      const startScrollTop = await page.evaluate(
        () => document.querySelector('[data-lp-canvas-scroll]')?.scrollTop ?? -1,
      );

      await page.locator('[data-lp-tree-bottom-add-section="1"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();
      await step(
        'Bấm + Section vẫn mở popup Thư viện Section',
        { startScrollTop },
        { modalVisible: true, blankBtnVisible: true },
        async () => ({
          modalVisible: await page.locator('[data-lp-section-library-modal="1"]').isVisible(),
          blankBtnVisible: await page.locator('[data-lp-section-library-blank]').isVisible(),
        }),
      );

      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });

      const sectionOrder = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll('[data-lp-canvas-root] > div[data-lp-block-slot]'),
        ).map((n) => n.getAttribute('data-lp-block-slot')),
      );
      const newSectionId = sectionOrder[sectionOrder.length - 1];

      await step(
        'Section trống mới luôn được chèn ở vị trí cuối cùng (không chèn sau sec_01 đang chọn) và hiển thị sạch không có nhãn LỢI ÍCH',
        { selectedBeforeAdd: 'sec_01', initialCount: 20 },
        {
          totalSections: 21,
          isLast: true,
          isBlankAttr: '1',
          isEmptyAttr: '1',
          isNewlyCreatedAttr: '1',
          hasSpuriousEyebrow: false,
        },
        async () => {
          const newChrome = page.locator(
            `[data-lp-block-id="${newSectionId}"][data-lp-section-chrome="1"]`,
          );
          const blankSec = newChrome.locator('[data-lp-blank-section="1"]');
          return {
            totalSections: sectionOrder.length,
            isLast: newSectionId !== 'sec_20' && sectionOrder[19] === 'sec_20',
            isBlankAttr: await blankSec.getAttribute('data-lp-blank-section'),
            isEmptyAttr: await blankSec.getAttribute('data-lp-blank-section-empty'),
            isNewlyCreatedAttr: await newChrome.getAttribute('data-lp-section-newly-created'),
            hasSpuriousEyebrow: (await newChrome.innerText()).includes('LỢI ÍCH'),
          };
        },
      );

      const vis = await waitForScrollIntoView(page, newSectionId);
      await step(
        'Canvas tự cuộn từ đầu trang xuống cuối cùng đúng Section vừa thêm',
        { startScrollTop, newSectionId },
        { found: true, mode: 'internal', scrolledDown: true, inView: true },
        async () => ({
          found: vis.found,
          mode: vis.mode,
          scrolledDown: vis.scrollTop > 200,
          inView: vis.inView,
        }),
      );

      await step(
        'Danh sách Section ở sidebar phải hiển thị đúng Section mới ở cuối và tự cuộn tới dòng đó',
        { newSectionId },
        { treeRowVisible: true, labelText: 'Section mới' },
        async () => {
          const row = page.locator(`[data-lp-tree-section="${newSectionId}"]`);
          const box = await row.boundingBox();
          const treeBox = await page.locator('[data-lp-section-tree="1"]').boundingBox();
          const labelText = (
            await page.locator(`[data-lp-tree-label="${newSectionId}"]`).innerText()
          ).trim();
          return {
            treeRowVisible: Boolean(
              box &&
                treeBox &&
                box.y >= treeBox.y - 2 &&
                box.y + box.height <= treeBox.y + treeBox.height + 4,
            ),
            labelText,
          };
        },
      );

      await page.screenshot({ path: path.join(outDir, 'add-blank-section-scrolled.png') });
    },
  );

  await runCase(
    'LPB-ADDSEC-02',
    'Rê chuột vào Section mới tạo hiện dấu + ở giữa; bấm + mở tab Thêm đúng Section và thêm được phần tử',
    { action: 'hover -> click center + -> add Text' },
    async () => {
      const ctx = await openLongBuilder(openHarness, makeLongPageSpec(12));
      const page = ctx.page;

      await page.locator('[data-lp-tree-bottom-add-section="1"]').click();
      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });

      const newSectionId = await page.evaluate(() => {
        const slots = document.querySelectorAll('[data-lp-canvas-root] > div[data-lp-block-slot]');
        return slots[slots.length - 1]?.getAttribute('data-lp-block-slot') || '';
      });
      await waitForScrollIntoView(page, newSectionId);

      // Move pointer away from the new section first
      await page.mouse.move(10, 10);
      await page.waitForTimeout(120);

      const overlay = page.locator(`[data-lp-section-center-add-overlay="${newSectionId}"]`);
      const plusBtn = page.locator(`[data-lp-section-center-add="${newSectionId}"]`);
      const newChrome = page.locator(
        `[data-lp-block-id="${newSectionId}"][data-lp-section-chrome="1"]`,
      );

      await step(
        'Khi chưa rê chuột: Section trống có chữ Add elements ở giữa, khung nét đứt, nền xanh nhạt và dấu + ẩn',
        { pointer: '10,10' },
        {
          plusVisibleAttr: '0',
          hintText: 'Add elements',
          borderStyle: 'dashed',
          backgroundColor: 'rgb(238, 249, 254)',
        },
        async () => {
          const placeholder = newChrome.locator('[data-lp-blank-section-placeholder="1"]');
          const hint = newChrome.locator('[data-lp-blank-section-hint="1"]');
          const styles = await placeholder.evaluate((n) => {
            const cs = getComputedStyle(n);
            return { borderStyle: cs.borderTopStyle, backgroundColor: cs.backgroundColor };
          });
          return {
            plusVisibleAttr: await overlay.getAttribute('data-lp-section-center-add-visible'),
            hintText: (await hint.innerText()).trim(),
            borderStyle: styles.borderStyle,
            backgroundColor: styles.backgroundColor,
          };
        },
      );

      await newChrome.hover();
      await page.waitForTimeout(200);

      await step(
        'Khi rê chuột vào Section mới tạo: khung chuyển viền nét liền xanh đậm, dấu + hiện ở chính giữa và ẩn dòng gợi ý nền',
        { targetSection: newSectionId },
        {
          visibleAttr: '1',
          btnVisible: true,
          centeredX: true,
          centeredY: true,
          hintOpacity: '0',
          hoverBorderStyle: 'solid',
          hoverBorderColor: 'rgb(3, 105, 161)',
        },
        async () => {
          const secBox = await newChrome.boundingBox();
          const btnBox = await plusBtn.boundingBox();
          const secCx = secBox ? secBox.x + secBox.width / 2 : 0;
          const secCy = secBox ? secBox.y + secBox.height / 2 : 0;
          const btnCx = btnBox ? btnBox.x + btnBox.width / 2 : 9999;
          const btnCy = btnBox ? btnBox.y + btnBox.height / 2 : 9999;
          const hintOpacity = await newChrome
            .locator('[data-lp-blank-section-hint="1"]')
            .evaluate((n) => getComputedStyle(n).opacity);
          const hoverBorder = await newChrome
            .locator('[data-lp-blank-section-placeholder="1"]')
            .evaluate((n) => {
              const cs = getComputedStyle(n);
              return { style: cs.borderTopStyle, color: cs.borderTopColor };
            });
          return {
            visibleAttr: await overlay.getAttribute('data-lp-section-center-add-visible'),
            btnVisible: await plusBtn.isVisible(),
            centeredX: Math.abs(btnCx - secCx) <= 8,
            centeredY: Math.abs(btnCy - secCy) <= 28,
            hintOpacity,
            hoverBorderStyle: hoverBorder.style,
            hoverBorderColor: hoverBorder.color,
          };
        },
      );
      await page.screenshot({ path: path.join(outDir, 'blank-section-hover-plus.png') });

      await plusBtn.click();
      await page.locator('[data-lp-add-search="1"]').waitFor();

      await step(
        'Bấm dấu + mở ngay tab Thêm và trỏ đích chèn vào đúng Section mới tạo',
        { clicked: `data-lp-section-center-add=${newSectionId}` },
        {
          addSearchVisible: true,
          textCardVisible: true,
          targetBannerVisible: true,
          targetMatchesNewSection: true,
        },
        async () => {
          const banner = page.locator('[data-lp-add-target-banner="1"]');
          const bannerText = (await banner.isVisible()) ? (await banner.innerText()).trim() : '';
          return {
            addSearchVisible: await page.locator('[data-lp-add-search="1"]').isVisible(),
            textCardVisible: await page.locator('[data-lp-quick-card="text"]').isVisible(),
            targetBannerVisible: await banner.isVisible(),
            targetMatchesNewSection: bannerText.includes('Section mới'),
          };
        },
      );
      await page.screenshot({ path: path.join(outDir, 'plus-opened-add-tab.png') });

      // Insert a Text element from the opened Thêm tab
      await page.locator('[data-lp-quick-card="text"]').click();
      const firstPreset = page.locator('[data-lp-title-preset]').first();
      await firstPreset.waitFor();
      await firstPreset.click();
      await page.waitForTimeout(350);

      await step(
        'Chọn phần tử Text từ tab Thêm sẽ chèn trực tiếp vào bên trong Section mới và ẩn khung trống',
        { sectionId: newSectionId, element: 'title-preset-0' },
        { elementsInside: 1, placeholderCount: 0, isEmptyAttr: '0' },
        async () => ({
          elementsInside: await newChrome.locator('[data-lp-section-element="1"]').count(),
          placeholderCount: await newChrome.locator('[data-lp-blank-section-placeholder="1"]').count(),
          isEmptyAttr: await newChrome
            .locator('[data-lp-blank-section="1"]')
            .getAttribute('data-lp-blank-section-empty'),
        }),
      );

      const savedSpec = await waitForAutosave(ctx, (s) =>
        s.blocks.some((b) => b.sectionPlacement?.sectionId === newSectionId),
      );
      await step(
        'Autosave lưu đủ Section mới và phần tử con thuộc Section đó',
        { sectionId: newSectionId },
        true,
        () =>
          Boolean(
            savedSpec?.blocks.some((b) => b.id === newSectionId) &&
              savedSpec?.blocks.some((b) => b.sectionPlacement?.sectionId === newSectionId),
          ),
      );

      // Re-hover the newly created section AFTER it already has an element inside (verifies A2!)
      await page.mouse.move(10, 10);
      await page.waitForTimeout(100);
      await newChrome.hover({ position: { x: 24, y: 24 } });
      await page.waitForTimeout(200);

      await step(
        'Sau khi đã có phần tử bên trong, rê vào Section mới tạo vẫn hiện dấu + ở giữa và bấm mở lại tab Thêm',
        { sectionId: newSectionId, hasChildElement: true },
        { visibleAttr: '1', reopenedAddTab: true, bannerHasTarget: true },
        async () => {
          const visibleAttr = await overlay.getAttribute('data-lp-section-center-add-visible');
          await plusBtn.click();
          await page.locator('[data-lp-add-search="1"]').waitFor();
          const bannerText = (await page.locator('[data-lp-add-target-banner="1"]').innerText()).trim();
          return {
            visibleAttr,
            reopenedAddTab: await page.locator('[data-lp-add-search="1"]').isVisible(),
            bannerHasTarget: bannerText.includes('Section mới'),
          };
        },
      );
      await page.screenshot({ path: path.join(outDir, 'filled-new-section-hover-plus.png') });
    },
  );

  await runCase(
    'LPB-ADDSEC-03',
    'Bấm + Section từ đầu trang → chọn mẫu từ Thư viện Section → chèn cuối, cuộn tới đúng section, rê vào có + ở giữa; section cũ không có +',
    { initialSections: 12, selectedBeforeAdd: 'sec_02', source: 'library-template' },
    async () => {
      const ctx = await openLongBuilder(openHarness, makeLongPageSpec(12));
      const page = ctx.page;

      // Hover an existing old section first — must NOT show centered "+"
      const oldChrome = page.locator('[data-lp-block-id="sec_01"][data-lp-section-chrome="1"]');
      await oldChrome.hover();
      await page.waitForTimeout(150);
      await step(
        'Section cũ có sẵn trên trang không hiện dấu + ở giữa khi rê chuột',
        { sectionId: 'sec_01' },
        0,
        async () => page.locator('[data-lp-section-center-add="sec_01"]').count(),
      );

      // Select sec_02 and ensure canvas is at the very top
      await page.locator('[data-lp-tree-section="sec_02"]').click();
      await page.evaluate(() => {
        const sc = document.querySelector('[data-lp-canvas-scroll]');
        if (sc) sc.scrollTop = 0;
      });
      await page.waitForTimeout(150);

      // Click + Section -> pick a template card from the Section Library modal
      await page.locator('[data-lp-tree-bottom-add-section="1"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();
      const firstCard = page.locator('[data-lp-section-library-card]').first();
      await firstCard.hover();
      await firstCard.locator('[data-lp-section-library-insert-btn="1"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });

      const sectionOrder = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll('[data-lp-canvas-root] > div[data-lp-block-slot]'),
        ).map((n) => n.getAttribute('data-lp-block-slot')),
      );
      const tplSectionId = sectionOrder[sectionOrder.length - 1];

      const vis = await waitForScrollIntoView(page, tplSectionId);
      await step(
        'Section chọn từ thư viện được chèn ở cuối cùng và tự cuộn xuống đúng vị trí section đó',
        { selectedBeforeAdd: 'sec_02', tplSectionId },
        { totalSections: 13, isLast: true, scrolledDown: true, inView: true },
        async () => ({
          totalSections: sectionOrder.length,
          isLast: tplSectionId !== 'sec_12' && sectionOrder[11] === 'sec_12',
          scrolledDown: vis.scrollTop > 200,
          inView: vis.inView,
        }),
      );

      // Hover the newly created library template section -> centered + must appear and open Thêm tab
      const tplChrome = page.locator(
        `[data-lp-block-id="${tplSectionId}"][data-lp-section-chrome="1"]`,
      );
      const tplOverlay = page.locator(`[data-lp-section-center-add-overlay="${tplSectionId}"]`);
      const tplPlus = page.locator(`[data-lp-section-center-add="${tplSectionId}"]`);

      await tplChrome.hover({ position: { x: 24, y: 24 } });
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(outDir, 'library-section-hover-plus.png') });

      await step(
        'Rê vào Section mẫu mới tạo (đã có nội dung) hiện dấu + ở giữa và bấm mở tab Thêm trỏ đúng Section đó',
        { tplSectionId },
        { visibleAttr: '1', btnVisible: true, openedAddTab: true, hasTargetBanner: true },
        async () => {
          const visibleAttr = await tplOverlay.getAttribute('data-lp-section-center-add-visible');
          const btnVisible = await tplPlus.isVisible();
          await tplPlus.click();
          await page.locator('[data-lp-add-search="1"]').waitFor();
          return {
            visibleAttr,
            btnVisible,
            openedAddTab: await page.locator('[data-lp-add-search="1"]').isVisible(),
            hasTargetBanner: await page.locator('[data-lp-add-target-banner="1"]').isVisible(),
          };
        },
      );
    },
  );

  await runCase(
    'LPB-ADDSEC-04',
    'Chọn Preset chia cột trong Row kích hoạt ngay 1 chạm, không còn nút Tạo Row theo Preset',
    { presetId: 'two-col' },
    async () => {
      const ctx = await openLongBuilder(openHarness, makeLongPageSpec(6));
      const page = ctx.page;

      // Add a blank section at end
      await page.locator('[data-lp-tree-bottom-add-section="1"]').click();
      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });

      const newSectionId = await page.evaluate(() => {
        const slots = document.querySelectorAll('[data-lp-canvas-root] > div[data-lp-block-slot]');
        return slots[slots.length - 1]?.getAttribute('data-lp-block-slot') || '';
      });
      await waitForScrollIntoView(page, newSectionId);

      // Hover new blank section -> click centered + -> open Row presets
      const newChrome = page.locator(
        `[data-lp-block-id="${newSectionId}"][data-lp-section-chrome="1"]`,
      );
      await newChrome.hover();
      await page.waitForTimeout(150);
      await page.locator(`[data-lp-section-center-add="${newSectionId}"]`).click();
      await page.locator('[data-lp-quick-card="row"]').waitFor();
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-add-components-sub="row-presets"]').waitFor();

      await step(
        'Màn hình Presets chia cột đã bỏ nút "+ Tạo Row theo Preset"',
        { subView: 'row-presets' },
        { applyBtnCount: 0, twoColCardVisible: true },
        async () => ({
          applyBtnCount: await page.locator('[data-lp-preset-apply-btn="1"]').count(),
          twoColCardVisible: await page.locator('[data-lp-preset-card="two-col"]').isVisible(),
        }),
      );
      await page.screenshot({ path: path.join(outDir, 'row-presets-no-apply-btn.png') });

      // Single click on preset card must immediately create & activate the 2-col Row
      await page.locator('[data-lp-preset-card="two-col"]').click();
      await newChrome.locator('[data-lp-section-row]').waitFor();
      await page.waitForTimeout(250);

      await step(
        'Bấm 1 lần vào thẻ "2 cột đều (6/6)" tạo và Active Row 2 cột ngay lập tức bên trong Section',
        { clickedPreset: 'two-col', sectionId: newSectionId },
        { rowCount: 1, colCount: 2, rowSelected: '1', emptyPlaceholderCount: 0 },
        async () => {
          const row = newChrome.locator('[data-lp-section-row]').first();
          return {
            rowCount: await newChrome.locator('[data-lp-section-row]').count(),
            colCount: await row.locator(':scope > [data-lp-col-config="1"]').count(),
            rowSelected: await row.getAttribute('data-lp-row-selected'),
            emptyPlaceholderCount: await newChrome
              .locator('[data-lp-blank-section-placeholder="1"]')
              .count(),
          };
        },
      );

      const savedSpec = await waitForAutosave(ctx, (s) => {
        const host = s.blocks.find((b) => b.id === newSectionId);
        return Array.isArray(host?.style?.lpRows) && host.style.lpRows.length === 1;
      });
      await step(
        'Autosave lưu đúng Row 2 cột (6/6) sau 1 lần bấm chọn preset',
        { sectionId: newSectionId },
        [6, 6],
        () => {
          const host = savedSpec?.blocks?.find((b) => b.id === newSectionId);
          return host?.style?.lpRows?.[0]?.columns?.map((c) => c.spanDesktop) ?? [];
        },
      );
      await page.screenshot({ path: path.join(outDir, 'row-preset-one-click-active.png') });
    },
  );
};
