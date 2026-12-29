const path = require('node:path');

const block = (id, headline = id) => ({
  id,
  type: 'Benefits',
  enabled: true,
  spacing: 'none',
  background: '#ffffff',
  variant: 'list',
  headline,
  items: [],
});

const twoColRow = (id = 'root_row', parentColId) => ({
  id,
  mode: 'grid12',
  gapX: 16,
  gapY: 16,
  columns: [
    { id: `${id}_c0`, spanDesktop: 6 },
    { id: `${id}_c1`, spanDesktop: 6 },
  ],
  ...(parentColId ? { parentColId } : {}),
});

const makeSpec = (rows, children = []) => ({
  version: 1,
  theme: 'MODERN',
  themeTokens: {
    primary: '#0A3D30',
    background: '#ffffff',
    surface: '#ffffff',
    text: '#0F172A',
    fontFamily: 'Arial',
    radius: '8px',
  },
  seo: { title: 'Nested Columns Fixture', metaDescription: 'Isolated UI test' },
  blocks: [{ ...block('nest_host', 'Section chính'), style: { lpRows: rows } }, ...children],
  meta: { clientRevision: 1 },
});

const childBlock = (id, rowId, colIndex, colId, headline = id) => ({
  ...block(id, headline),
  sectionPlacement: {
    sectionId: 'nest_host',
    anchor: { kind: 'end' },
    edge: 'after',
    row: { id: rowId, c: colIndex, colId },
  },
});

async function openBuilder(openHarness, spec) {
  const ctx = await openHarness({ width: 1720, height: 1000 });
  ctx.setCreamParitySpec(spec);
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-row-config="1"]').first().waitFor();
  await ctx.page.waitForTimeout(350);
  return ctx;
}

module.exports = async ({ runCase, step, openHarness, outDir }) => {
  await runCase(
    'LPB-NEST-UI01',
    'Browser: 2 cột lớn (6/6) -> Thêm phần tử ở Cột 2 -> Chia 2 cột con (6/6) giữ nguyên 2 cột cha',
    { parentSpans: [6, 6], targetCol: 'root_row_c1', childPreset: 'two-col' },
    async () => {
      const root = twoColRow('root_row');
      const existing = childBlock('orig_left', 'root_row', 0, 'root_row_c0', 'Nội dung cột trái');
      const { page } = await openBuilder(openHarness, makeSpec([root], [existing]));

      // 1. Click "+ Thêm phần tử" inside Column 2
      await page.locator('[data-lp-col-add-btn="root_row_c1"]').click();
      await page.locator('[data-lp-quick-card="row"]').waitFor();
      await step(
        'Mở bảng Thêm từ Cột 2 gắn đúng đích chèn Cột 2',
        { clicked: 'root_row_c1' },
        { hasTargetBanner: true, mentionsCol2: true },
        async () => {
          const text = await page.locator('[data-lp-add-target-banner="1"]').textContent();
          return {
            hasTargetBanner: Boolean(text),
            mentionsCol2: Boolean(text && text.includes('Cột 2')),
          };
        },
      );

      // 2. Click "Row (Hàng & Cột)" -> opens Presets in nested-row mode
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-add-components-sub="row-presets"]').waitFor();
      await step(
        'Màn hình Presets nhận diện chế độ chia cột con (không ghi đè Row cha)',
        { card: 'row' },
        { mode: 'nested-row', hasBanner: true, buttonText: '+ Chia cột trong Cột' },
        async () => ({
          mode: await page
            .locator('[data-lp-add-components-sub="row-presets"]')
            .getAttribute('data-lp-preset-mode'),
          hasBanner: await page.locator('[data-lp-nested-preset-banner="1"]').isVisible(),
          buttonText: (
            await page.locator('[data-lp-preset-apply-btn="1"]').textContent()
          )?.trim(),
        }),
      );

      // 3. Choose 2 cột đều (6/6) and apply
      await page.locator('[data-lp-preset-card="two-col"]').click();
      await page.locator('[data-lp-preset-apply-btn="1"]').click();
      await page.locator('[data-lp-row-parent-col="root_row_c1"]').waitFor();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(outDir, 'nested-ui01-two-in-two.png') });

      await step(
        'Row cha giữ nguyên 2 cột (6/6) + nội dung cột 1; Cột 2 chứa Row con 2 cột đều nằm gọn bên trong',
        { appliedPreset: 'two-col' },
        {
          parentSpans: ['6', '6'],
          origStillInCol0: true,
          nestedCount: 1,
          nestedSpans: ['6', '6'],
          parentSideBySide: true,
          nestedInsideCol1: true,
          subColsSideBySide: true,
          subColsEqual: true,
        },
        () =>
          page.evaluate(() => {
            const rootRow = document.querySelector('[data-lp-section-row="root_row"]');
            const parentCols = Array.from(
              rootRow.querySelectorAll(':scope > [data-lp-col-config="1"]'),
            );
            const p0 = parentCols[0].getBoundingClientRect();
            const p1 = parentCols[1].getBoundingClientRect();
            const origEl = parentCols[0].querySelector('[data-lp-block-id="orig_left"]');
            const nestedRows = Array.from(
              parentCols[1].querySelectorAll(':scope > [data-lp-row-parent-col="root_row_c1"]'),
            );
            const nested = nestedRows[0];
            const nRect = nested.getBoundingClientRect();
            const subCols = Array.from(
              nested.querySelectorAll(':scope > [data-lp-col-config="1"]'),
            );
            const s0 = subCols[0].getBoundingClientRect();
            const s1 = subCols[1].getBoundingClientRect();
            return {
              parentSpans: parentCols.map((c) => c.dataset.lpColSpan),
              origStillInCol0: Boolean(origEl),
              nestedCount: nestedRows.length,
              nestedSpans: subCols.map((c) => c.dataset.lpColSpan),
              parentSideBySide: Math.abs(p0.top - p1.top) <= 2 && Math.abs(p0.width - p1.width) <= 2,
              nestedInsideCol1: nRect.left >= p1.left - 1.5 && nRect.right <= p1.right + 1.5,
              subColsSideBySide: Math.abs(s0.top - s1.top) <= 2 && s1.left >= s0.right - 1,
              subColsEqual: Math.abs(s0.width - s1.width) <= 2 && s0.width > 80,
            };
          }),
      );
    },
  );

  await runCase(
    'LPB-NEST-UI02',
    'Browser: Chia cột đa cấp kiểu Flatsome (2 lớn -> 2 con -> 3 nhỏ + 2 vừa), chèn phần tử vào cột sâu & đồng bộ cây Section',
    { levels: 3, deepSubSplit: ['three-col', 'two-col'] },
    async () => {
      const { page } = await openBuilder(openHarness, makeSpec([twoColRow('root_row')]));

      // Level 2: split root_row_c1 into 4/8 (large-right) -> left sub-col + right sub-col
      await page.locator('[data-lp-col-add-btn="root_row_c1"]').click();
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-preset-card="large-right"]').click();
      await page.locator('[data-lp-preset-apply-btn="1"]').click();
      const lvl1Row = page.locator('[data-lp-row-parent-col="root_row_c1"]');
      await lvl1Row.waitFor();
      const lvl1ColIds = await lvl1Row
        .locator(':scope > [data-lp-col-config="1"]')
        .evaluateAll((els) => els.map((e) => e.dataset.lpColId));

      // Level 3a: split lvl1ColIds[0] into 3 cols (4/4/4)
      await page.locator(`[data-lp-col-add-btn="${lvl1ColIds[0]}"]`).click();
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-preset-card="three-col"]').click();
      await page.locator('[data-lp-preset-apply-btn="1"]').click();
      const lvl2aRow = page.locator(`[data-lp-row-parent-col="${lvl1ColIds[0]}"]`);
      await lvl2aRow.waitFor();

      // Level 3b: split lvl1ColIds[1] into 2 cols (6/6)
      await page.locator(`[data-lp-col-add-btn="${lvl1ColIds[1]}"]`).click();
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-preset-card="two-col"]').click();
      await page.locator('[data-lp-preset-apply-btn="1"]').click();
      const lvl2bRow = page.locator(`[data-lp-row-parent-col="${lvl1ColIds[1]}"]`);
      await lvl2bRow.waitFor();

      // Insert a real Video element into the 2nd column of lvl2aRow (3-column deep nested row)
      const deepTargetColId = await lvl2aRow
        .locator(':scope > [data-lp-col-config="1"]')
        .nth(1)
        .getAttribute('data-lp-col-id');
      await page.locator(`[data-lp-col-add-btn="${deepTargetColId}"]`).click();
      await page.locator('[data-lp-quick-card="video"]').click();
      await page.waitForTimeout(300);

      // Open Add/Section panel then Section tree tab to verify nested tree hierarchy
      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.locator('[data-lp-add-tab="layers"]').click();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(outDir, 'nested-ui02-flatsome-multilevel.png') });

      await step(
        'Đủ 4 Row (3 cấp), không tràn ngang, phần tử chèn đúng cột sâu nhất và cây Section lồng đúng cấp',
        { deepTargetColId },
        {
          totalRowsInDom: 4,
          lvl2aCols: 3,
          lvl2bCols: 2,
          allDeepColsInsideParent: true,
          elementCount: 1,
          elementInDeepTargetCol: true,
          treeNestedDepth1UnderCol1: true,
          treeNestedDepth2UnderLvl1Col0: true,
        },
        () =>
          page.evaluate(
            ({ c0, c1, deepId }) => {
              const allRows = document.querySelectorAll('[data-lp-row-config="1"]');
              const p0 = document.querySelector(`[data-lp-col-id="${c0}"]`);
              const p1 = document.querySelector(`[data-lp-col-id="${c1}"]`);
              const r2a = document.querySelector(`[data-lp-row-parent-col="${c0}"]`);
              const r2b = document.querySelector(`[data-lp-row-parent-col="${c1}"]`);
              const cols2a = Array.from(r2a.querySelectorAll(':scope > [data-lp-col-config="1"]'));
              const cols2b = Array.from(r2b.querySelectorAll(':scope > [data-lp-col-config="1"]'));
              const p0Rect = p0.getBoundingClientRect();
              const p1Rect = p1.getBoundingClientRect();
              const insideA = cols2a.every((col) => {
                const r = col.getBoundingClientRect();
                return r.width > 12 && r.left >= p0Rect.left - 1.5 && r.right <= p0Rect.right + 1.5;
              });
              const insideB = cols2b.every((col) => {
                const r = col.getBoundingClientRect();
                return r.width > 12 && r.left >= p1Rect.left - 1.5 && r.right <= p1Rect.right + 1.5;
              });
              const inserted = Array.from(document.querySelectorAll('[data-lp-section-element]'));
              const elOwnerCol = inserted[0]?.closest('[data-lp-col-id]')?.dataset.lpColId;
              const treeCol1 = document.querySelector('[data-lp-tree-col="root_row_c1"]');
              const treeLvl1Row = treeCol1?.querySelector('[data-lp-tree-row-parent-col="root_row_c1"]');
              const treeLvl1Col0 = treeLvl1Row?.querySelector(`[data-lp-tree-col="${c0}"]`);
              const treeLvl2Row = treeLvl1Col0?.querySelector(`[data-lp-tree-row-parent-col="${c0}"]`);
              return {
                totalRowsInDom: allRows.length,
                lvl2aCols: cols2a.length,
                lvl2bCols: cols2b.length,
                allDeepColsInsideParent: insideA && insideB,
                elementCount: inserted.length,
                elementInDeepTargetCol: elOwnerCol === deepId,
                treeNestedDepth1UnderCol1: Boolean(treeLvl1Row),
                treeNestedDepth2UnderLvl1Col0: Boolean(treeLvl2Row),
              };
            },
            { c0: lvl1ColIds[0], c1: lvl1ColIds[1], deepId: deepTargetColId },
          ),
      );
    },
  );

  await runCase(
    'LPB-NEST-UI03',
    'Browser: Kéo/phím splitter Row con độc lập 12-track, Undo/Redo, Mobile xếp dọc và Xem trước',
    { nestedResizeDelta: 2 },
    async () => {
      const root = twoColRow('root_row');
      const nested = twoColRow('nested_row', 'root_row_c1');
      const children = [
        childBlock('el_left', 'root_row', 0, 'root_row_c0', 'Cột cha trái'),
        childBlock('el_n0', 'nested_row', 0, 'nested_row_c0', 'Cột con 1'),
        childBlock('el_n1', 'nested_row', 1, 'nested_row_c1', 'Cột con 2'),
      ];
      const { page } = await openBuilder(openHarness, makeSpec([root, nested], children));

      // Resize nested row splitter 6/6 -> 8/4 using keyboard
      const splitter = page.locator('[data-lp-row-splitter="nested_row:0"]');
      await splitter.focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(120);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(200);

      await step(
        'Resize splitter của Row con đổi span 6/6 -> 8/4 mà không ảnh hưởng Row cha (6/6)',
        { key: 'ArrowRight x2' },
        { parentSpans: ['6', '6'], nestedSpans: ['8', '4'], nestedRatioGt1_5: true },
        () =>
          page.evaluate(() => {
            const pCols = Array.from(
              document.querySelectorAll('[data-lp-section-row="root_row"] > [data-lp-col-config="1"]'),
            );
            const nCols = Array.from(
              document.querySelectorAll('[data-lp-section-row="nested_row"] > [data-lp-col-config="1"]'),
            );
            const nw0 = nCols[0].getBoundingClientRect().width;
            const nw1 = nCols[1].getBoundingClientRect().width;
            return {
              parentSpans: pCols.map((c) => c.dataset.lpColSpan),
              nestedSpans: nCols.map((c) => c.dataset.lpColSpan),
              nestedRatioGt1_5: nw0 > nw1 * 1.5,
            };
          }),
      );

      // Undo twice -> 6/6, Redo -> 7/5
      await page.locator('[data-lp-toolbar-btn="undo"]').click();
      await page.waitForTimeout(120);
      await page.locator('[data-lp-toolbar-btn="undo"]').click();
      await page.waitForTimeout(150);
      const afterUndo = await page
        .locator('[data-lp-section-row="nested_row"] > [data-lp-col-config="1"]')
        .evaluateAll((els) => els.map((e) => e.dataset.lpColSpan));
      await page.locator('[data-lp-toolbar-btn="redo"]').click();
      await page.waitForTimeout(150);
      const afterRedo = await page
        .locator('[data-lp-section-row="nested_row"] > [data-lp-col-config="1"]')
        .evaluateAll((els) => els.map((e) => e.dataset.lpColSpan));
      await step(
        'Undo/Redo hoàn tác và khôi phục span của Row con',
        { undo: 2, redo: 1 },
        { afterUndo: ['6', '6'], afterRedo: ['7', '5'] },
        () => ({ afterUndo, afterRedo }),
      );

      // Switch to Mobile -> both parent and nested rows stack vertically
      await page.locator('[data-lp-toolbar-btn="mobile"]').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(outDir, 'nested-ui03-resize-mobile.png') });
      await step(
        'Mobile: cả cột cha và cột con xếp dọc 12/12 không tràn ngang',
        { viewport: 'mobile' },
        { parentStacked: true, nestedStacked: true },
        () =>
          page.evaluate(() => {
            const pCols = Array.from(
              document.querySelectorAll('[data-lp-section-row="root_row"] > [data-lp-col-config="1"]'),
            );
            const nCols = Array.from(
              document.querySelectorAll('[data-lp-section-row="nested_row"] > [data-lp-col-config="1"]'),
            );
            const p0 = pCols[0].getBoundingClientRect();
            const p1 = pCols[1].getBoundingClientRect();
            const n0 = nCols[0].getBoundingClientRect();
            const n1 = nCols[1].getBoundingClientRect();
            return {
              parentStacked: p1.top >= p0.bottom - 2,
              nestedStacked: n1.top >= n0.bottom - 2,
            };
          }),
      );

      // Switch back to Desktop and toggle Preview mode
      await page.locator('[data-lp-toolbar-btn="desktop"]').click();
      await page.waitForTimeout(150);
      await page.locator('[data-lp-preview-switch]').click();
      await page.waitForTimeout(300);
      await step(
        'Xem trước (Preview): Row con hiển thị đúng bên trong Cột 2 và không có chrome chỉnh sửa',
        { preview: true },
        {
          editorChromeCount: 0,
          nestedInsideCol1: true,
          nestedSubColsSideBySide: true,
          elementsVisible: 3,
        },
        () =>
          page.evaluate(() => {
            const p1 = document.querySelector('[data-lp-col-id="root_row_c1"]');
            const nested = p1?.querySelector(':scope > [data-lp-section-row="nested_row"]');
            const nCols = nested
              ? Array.from(nested.querySelectorAll(':scope > [data-lp-col-config="1"]'))
              : [];
            const n0 = nCols[0]?.getBoundingClientRect();
            const n1 = nCols[1]?.getBoundingClientRect();
            return {
              editorChromeCount: document.querySelectorAll('[data-lp-row-chrome="1"]').length,
              nestedInsideCol1: Boolean(nested),
              nestedSubColsSideBySide: Boolean(n0 && n1 && Math.abs(n0.top - n1.top) <= 2 && n1.left >= n0.right - 1),
              elementsVisible: document.querySelectorAll('[data-lp-section-element]').length,
            };
          }),
      );
    },
  );

  await runCase(
    'LPB-NEST-UI04',
    'Browser: Khóa cột cha chặn chỉnh sửa Row con; xóa cột cha dọn sạch Row con',
    { lockedParentCol: 'root_row_c1' },
    async () => {
      const root = twoColRow('root_row');
      root.columns[1].locked = true;
      const nested = twoColRow('nested_row', 'root_row_c1');
      const { page } = await openBuilder(openHarness, makeSpec([root, nested]));

      // Click nested row pill -> Inspector shows ancestor lock; add buttons disabled; no nested splitter
      await page.locator('[data-lp-row-select-btn="nested_row"]').click();
      await page.locator('[data-lp-row-inspector="nested_row"]').waitFor();
      await step(
        'Cột cha bị khóa -> Row con hiển thị cảnh báo khóa, vô hiệu hóa preset/xóa/thêm phần tử và ẩn splitter',
        { parentColLocked: true },
        {
          lockedNoticeVisible: true,
          presetBtnDisabled: true,
          deleteRowDisabled: true,
          nestedAddBtnDisabled: true,
          nestedSplitterCount: 0,
        },
        async () => ({
          lockedNoticeVisible: await page.locator('[data-lp-locked-notice="1"]').isVisible(),
          presetBtnDisabled: await page
            .locator('[data-lp-row-preset-btn="three-col"]')
            .isDisabled(),
          deleteRowDisabled: await page.locator('[data-lp-inspector-row-delete="1"]').isDisabled(),
          nestedAddBtnDisabled: await page
            .locator('[data-lp-col-add-btn="nested_row_c0"]')
            .isDisabled(),
          nestedSplitterCount: await page.locator('[data-lp-row-splitter="nested_row:0"]').count(),
        }),
      );

      // Click breadcrumb parent Column (Cột 2) -> unlock -> delete Column 2 -> nested_row disappears
      await page.locator('[data-lp-inspector-breadcrumb="1"] button', { hasText: 'Cột 2' }).click();
      await page.locator('[data-lp-col-toggle-lock="1"]').waitFor();
      await page.locator('[data-lp-col-toggle-lock="1"]').click();
      await page.waitForTimeout(150);
      await page.locator('[data-lp-inspector-col-delete="1"]').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(outDir, 'nested-ui04-lock-delete.png') });

      await step(
        'Mở khóa và xóa Cột 2 xóa luôn Row con bên trong, không để sót Row mồ côi trên DOM',
        { deletedCol: 'root_row_c1' },
        { remainingRootCols: 1, nestedRowInDom: 0 },
        () =>
          page.evaluate(() => ({
            remainingRootCols: document.querySelectorAll(
              '[data-lp-section-row="root_row"] > [data-lp-col-config="1"]',
            ).length,
            nestedRowInDom: document.querySelectorAll('[data-lp-section-row="nested_row"]').length,
          })),
      );
    },
  );
};
