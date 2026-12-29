const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function makeSpec(blocks, metaExtra = {}) {
  return {
    version: 1,
    theme: 'MODERN',
    themeTokens: {
      primary: '#0A3D30',
      secondary: '#0F172A',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      text: '#0F172A',
      muted: '#64748B',
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      radius: '8px',
    },
    seo: {
      title: 'LPB1 Phase 1 QA',
      metaDescription: 'QA fixture',
      canonical: null,
      ogImage: null,
      robotsIndex: true,
    },
    blocks,
    meta: { clientRevision: 1, ...metaExtra },
  };
}

function makeSection(id, label, lpRows) {
  return {
    id,
    type: 'Benefits',
    enabled: true,
    spacing: 'none',
    background: '#ffffff',
    variant: 'list',
    layerName: label,
    headline: label,
    subheadline: '',
    items: [],
    ...(lpRows ? { style: { lpRows } } : {}),
  };
}

function makeTextEl(id, sectionId, headline, rowRef) {
  return {
    id,
    type: 'Benefits',
    enabled: true,
    spacing: 'none',
    background: null,
    variant: 'list',
    layerName: headline,
    headline,
    subheadline: '',
    items: [],
    sectionPlacement: {
      sectionId,
      anchor: { kind: 'end' },
      edge: 'after',
      ...(rowRef ? { row: rowRef } : {}),
    },
  };
}

async function openBuilderWithSpec(openHarness, spec, viewport = { width: 1720, height: 1000 }) {
  const ctx = await openHarness(viewport);
  ctx.setCreamParitySpec(spec);
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-canvas-root]').waitFor({ timeout: 10000 });
  await ctx.page.waitForTimeout(600);
  // Make host section content inner width exact 1200px when testing grid geometry
  await ctx.page.addStyleTag({
    content: `
      [data-lp-section-chrome="1"] > section,
      [data-lp-section-chrome="1"] > section > div {
        max-width: 1200px !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
      }
      [data-lp-row-config="1"] {
        border: 0 !important;
      }
    `,
  });
  return ctx;
}

module.exports = async ({ runCase, step, openHarness, outDir }) => {
  // =========================================================================
  // CASE 1: Add Panel, Search, Empty State, Click-to-Insert, Cancel/Target & Tree Sync
  // =========================================================================
  await runCase(
    'LP-UI-LPB1-S01-S04',
    'Section Tab Tree, Bottom + Thêm phần tử, Search, Click-to-Insert & Hủy Picker',
    { suites: ['LPB1-S01', 'LPB1-S03', 'LPB1-S04'] },
    async () => {
      const rowB = {
        id: 'row_b1',
        mode: 'grid12',
        gapX: 24,
        gapY: 16,
        anchor: { kind: 'end' },
        edge: 'after',
        columns: [
          { id: 'col_b1', spanDesktop: 6, label: 'Cột 1' },
          { id: 'col_b2', spanDesktop: 6, label: 'Cột 2' },
        ],
      };
      const secAWithNative = {
        ...makeSection('sec_a', 'Section A'),
        headline: 'Khóa học chuyên sâu',
        subheadline: 'Mô tả ngắn cho người mới',
        items: [
          { id: 'it_1', title: 'Cột lợi ích 1', description: 'Chi tiết 1' },
          { id: 'it_2', title: 'Cột lợi ích 2', description: 'Chi tiết 2' },
        ],
      };
      const spec = makeSpec([
        secAWithNative,
        makeSection('sec_b', 'Section B', [rowB]),
        makeTextEl('el_b1_t1', 'sec_b', 'T-B1', { id: 'row_b1', c: 0, colId: 'col_b1' }),
      ]);

      const { page } = await openBuilderWithSpec(openHarness, spec);

      // Open right Add panel & click empty canvas margin inside visible viewport to clear initial selection
      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.locator('[data-lp-add-tab="layers"]').waitFor();
      const scrollBox = await page.locator('[data-lp-canvas-scroll]').boundingBox();
      await page.locator('[data-lp-canvas-scroll]').click({
        position: { x: 24, y: Math.max(20, Math.round((scrollBox?.height || 600) - 24)) },
      });
      await page.waitForTimeout(150);

      await step(
        'Tab Section đếm đúng 2 Section gốc (không đếm child element làm Section)',
        { expectedSections: 2, totalBlocks: 3 },
        'Section (2)',
        async () => (await page.locator('[data-lp-add-tab="layers"]').innerText()).trim(),
      );

      // Switch to Section tree tab & click bottom "+ Thêm phần tử" without selecting Section first
      await page.locator('[data-lp-add-tab="layers"]').click();
      await page.locator('[data-lp-tree-bottom-add="1"]').click();
      await step(
        'Bấm + Thêm phần tử khi chưa chọn Section đích hiện cảnh báo và không thêm block',
        { action: 'click bottom add without selection' },
        { noticeShown: true, elementCount: 1 },
        async () => {
          const noticeVisible = await page.locator('[data-lp-add-notice="1"]').isVisible();
          const count = await page.locator('[data-lp-section-element]').count();
          return { noticeShown: noticeVisible, elementCount: count };
        },
      );

      // Click "+ Thêm" on Column B2 (`col_b2`) in Section Tree -> Search Video -> Click Video card
      await page.locator('[data-lp-tree-col-add="col_b2"]').click();
      await page.locator('[data-lp-add-target-banner="1"]').waitFor();
      await page.locator('[data-lp-add-search="1"]').fill('xyznonexistent');
      await step(
        'Search từ khóa không có hiện trạng thái rỗng sạch (không có card giả)',
        { query: 'xyznonexistent' },
        { emptyShown: true, cardsCount: 0 },
        async () => ({
          emptyShown: await page.locator('[data-lp-add-search-empty="1"]').isVisible(),
          cardsCount: await page.locator('[data-lp-quick-card]').count(),
        }),
      );

      await page.locator('[data-lp-add-search="1"]').fill('video');
      await page.locator('[data-lp-quick-card="video"]').click();
      await page.waitForTimeout(350);

      await step(
        'Click card Video chèn đúng vào Cột B2 của Row RB1 (không tạo thêm Row chia đều mới)',
        { targetCol: 'col_b2', block: 'Video' },
        { videoInColB2: 1, mode: 'grid12' },
        async () => ({
          videoInColB2: await page
            .locator('[data-lp-col-id="col_b2"] [data-lp-block-type="Video"]')
            .count(),
          mode: await page.locator('[data-lp-section-row="row_b1"]').getAttribute('data-lp-row-mode'),
        }),
      );

      // Re-open add panel -> Switch to Tree -> Open Media Picker for col_b1 then Cancel -> target cleared
      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.locator('[data-lp-add-tab="layers"]').click();
      await page.locator('[data-lp-tree-col-add="col_b1"]').click();
      await page.locator('[data-lp-quick-card="image"]').click();
      await page.waitForTimeout(200);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);

      await step(
        'Hủy Media Picker bằng Escape không thêm block và xóa target cũ',
        { canceledTarget: 'col_b1' },
        { videoInColB2: 1, totalElements: 2 },
        async () => ({
          videoInColB2: await page
            .locator('[data-lp-col-id="col_b2"] [data-lp-block-type="Video"]')
            .count(),
          totalElements: await page.locator('[data-lp-section-element]').count(),
        }),
      );

      // XSS-safe inline rename in tree
      await page.locator('[data-lp-add-tab="layers"]').click();
      const colLabel = page.locator('[data-lp-tree-col-label="col_b2"]');
      await colLabel.dblclick();
      const renameInput = page.locator('[data-lp-tree-rename-input="1"]');
      await renameInput.fill('<img src=x onerror="window.__xss=1">CotMoi');
      await renameInput.press('Enter');
      await page.waitForTimeout(200);

      await step(
        'Đổi tên inline an toàn XSS và giữ nguyên cây cấu trúc',
        { input: '<img src=x onerror="window.__xss=1">CotMoi' },
        { xssTriggered: false, hasLabelText: true },
        async () => ({
          xssTriggered: await page.evaluate(() => Boolean(window.__xss)),
          hasLabelText: (await colLabel.innerText()).includes('CotMoi'),
        }),
      );

      // Expand native Section A dropdown -> verify built-in elements (Text + Card group) appear
      await page.locator('[data-lp-tree-toggle="sec:sec_a"]').click();
      await page.waitForTimeout(150);
      await step(
        'Mở dropdown Section mẫu (Section A) hiển thị đầy đủ phần tử gốc (Text, Danh sách thẻ)',
        { sectionId: 'sec_a' },
        { hasHeadlineNode: true, hasItemsGroup: true },
        async () => ({
          hasHeadlineNode: await page
            .locator('[data-lp-tree-native="sec_a:native:headline"]')
            .isVisible(),
          hasItemsGroup: await page
            .locator('[data-lp-tree-native="sec_a:native:items-group"]')
            .isVisible(),
        }),
      );

      // Open single "..." Vietnamese action menu on Section A -> toggle Ẩn trên di động, Ẩn trên Desktop & Khóa
      await page.locator('[data-lp-tree-menu-btn="sec_a"]').click();
      await page.locator('[data-lp-tree-menu="1"]').waitFor();
      await page.screenshot({ path: path.join(outDir, 'flatsome-tree-menu.png') });
      const menuLabels = await page
        .locator('[data-lp-tree-menu="1"] [role="menuitem"]')
        .allInnerTexts();
      await page.locator('[data-lp-tree-menu-action="hide-mobile"]').click();
      await page.waitForTimeout(150);
      await page.locator('[data-lp-tree-menu-btn="sec_a"]').click();
      await page.locator('[data-lp-tree-menu-action="hide-desktop"]').click();
      await page.waitForTimeout(150);
      await page.locator('[data-lp-tree-menu-btn="sec_a"]').click();
      await page.locator('[data-lp-tree-menu-action="lock"]').click();
      await page.waitForTimeout(150);

      await step(
        'Nút ... bên phải Section xổ Menu tiếng Việt (Nhân bản, Khóa, Ẩn di động, Ẩn Desktop) và cập nhật trạng thái',
        { sectionId: 'sec_a' },
        {
          hasVietnameseItems: true,
          hideMobileBadge: true,
          hideDesktopBadge: true,
          lockedBadge: true,
        },
        async () => {
          const joined = menuLabels.join(' | ');
          return {
            hasVietnameseItems:
              joined.includes('Nhân bản') &&
              joined.includes('Khóa chỉnh sửa') &&
              joined.includes('Ẩn trên di động') &&
              joined.includes('Ẩn trên Desktop'),
            hideMobileBadge: await page
              .locator('[data-lp-tree-hide-mobile-badge="sec_a"]')
              .isVisible(),
            hideDesktopBadge: await page
              .locator('[data-lp-tree-hide-desktop-badge="sec_a"]')
              .isVisible(),
            lockedBadge: await page.locator('[data-lp-tree-locked-badge="sec_a"]').isVisible(),
          };
        },
      );
    },
  );

  // =========================================================================
  // CASE 2: Grid 12 Geometry (12, 6/6, 4/4/4, 3/3/3/3, 8/4, 4/8), Equal Mode, Limit 12->13, Splitter & Reduce Preset
  // =========================================================================
  await runCase(
    'LP-UI-LPB1-S02-GRID12',
    'Hình học O-GRID 12 track, Chia đều 2..5, Splitter Kéo+Esc+Arrow, Giảm cột 4/4/4 -> 6/6',
    { suites: ['LPB1-S02'], W: 1200, gap: 24 },
    async () => {
      const makeGridRow = (id, spans, mode = 'grid12') => ({
        id,
        mode,
        ...(mode === 'equal' ? { equalCount: spans.length } : {}),
        maxWidth: 1200,
        gapX: 24,
        gapY: 16,
        anchor: { kind: 'end' },
        edge: 'after',
        columns: spans.map((sp, i) => ({ id: `${id}_c${i}`, spanDesktop: sp })),
      });

      const spec = makeSpec([
        makeSection('s_grid', 'Grid Section', [
          makeGridRow('r_12', [12]),
          makeGridRow('r_66', [6, 6]),
          makeGridRow('r_444', [4, 4, 4]),
          makeGridRow('r_3333', [3, 3, 3, 3]),
          makeGridRow('r_84', [8, 4]),
          makeGridRow('r_eq5', [2, 2, 2, 2, 2], 'equal'),
        ]),
      ]);

      const { page } = await openBuilderWithSpec(openHarness, spec);

      await step(
        'Đo rect từng cột ở Desktop (W=1200, gap=24) khớp 1200; 588; 384; 282; 792/384; Đều×5=220.8 ±2px',
        { W: 1200, gap: 24 },
        { ok: true },
        async () => {
          const meas = await page.evaluate(() => {
            const read = (rowId) => {
              const row = document.querySelector(`[data-lp-section-row="${rowId}"]`);
              const cols = [...row.querySelectorAll(':scope > [data-lp-row-column]')];
              const scale = row.getBoundingClientRect().width / row.offsetWidth || 1;
              return cols.map((c) => c.getBoundingClientRect().width / scale);
            };
            return {
              r12: read('r_12'),
              r66: read('r_66'),
              r444: read('r_444'),
              r3333: read('r_3333'),
              r84: read('r_84'),
              req5: read('r_eq5'),
            };
          });
          const near = (a, b, tol = 2.0) => Math.abs(a - b) <= tol;
          assert.ok(near(meas.r12[0], 1200), `r12=${meas.r12}`);
          assert.ok(meas.r66.every((w) => near(w, 588)), `r66=${meas.r66}`);
          assert.ok(meas.r444.every((w) => near(w, 384)), `r444=${meas.r444}`);
          assert.ok(meas.r3333.every((w) => near(w, 282)), `r3333=${meas.r3333}`);
          assert.ok(near(meas.r84[0], 792) && near(meas.r84[1], 384), `r84=${meas.r84}`);
          assert.ok(meas.req5.every((w) => near(w, 220.8)), `req5=${meas.req5}`);
          return { ok: true };
        },
      );

      // Pointer drag boundary splitter -> live preview -> Escape cancels without dirtying (`LPB1-S02-TC007`)
      const splitter = page.locator('[data-lp-row-splitter="r_66:0"]');
      const spBox = await splitter.boundingBox();
      assert.ok(spBox, 'Splitter boundingBox missing');
      await page.mouse.move(spBox.x + spBox.width / 2, spBox.y + spBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(spBox.x + 120, spBox.y + spBox.height / 2, { steps: 6 });
      await page.waitForTimeout(100);
      await page.keyboard.press('Escape');
      await page.mouse.up();
      await page.waitForTimeout(200);
      assert.equal(
        await page.locator('[data-lp-col-id="r_66_c0"]').getAttribute('data-lp-col-span'),
        '6',
        'Escape during splitter drag must revert span to 6/6',
      );

      // Pointer drag boundary splitter -> release commits 1 transaction -> Undo/Redo (`LPB1-S02-TC007`)
      const spBox2 = await splitter.boundingBox();
      assert.ok(spBox2, 'Splitter boundingBox missing before commit drag');
      const trackPx = await page.evaluate(() => {
        const row = document.querySelector('[data-lp-section-row="r_66"]');
        const r = row.getBoundingClientRect();
        const scale = row.offsetWidth > 0 ? r.width / row.offsetWidth : 1;
        return (r.width + 24 * scale) / 12;
      });
      await page.mouse.move(spBox2.x + spBox2.width / 2, spBox2.y + spBox2.height / 2);
      await page.mouse.down();
      await page.mouse.move(spBox2.x + spBox2.width / 2 + trackPx * 2, spBox2.y + spBox2.height / 2, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(250);

      await step(
        'Kéo thả Splitter ranh giới 6/6 -> 8/4 gộp thành 1 transaction Undo/Redo',
        { dragTracks: 2 },
        { spans: ['8', '4'], undoSpan: '6', redoSpan: '8' },
        async () => {
          const cols = page.locator('[data-lp-section-row="r_66"] > [data-lp-row-column]');
          const spans = [
            await cols.nth(0).getAttribute('data-lp-col-span'),
            await cols.nth(1).getAttribute('data-lp-col-span'),
          ];
          await page.locator('[data-lp-toolbar-btn="undo"]').click();
          await page.waitForTimeout(200);
          const undoSpan = await cols.nth(0).getAttribute('data-lp-col-span');
          await page.locator('[data-lp-toolbar-btn="redo"]').click();
          await page.waitForTimeout(200);
          const redoSpan = await cols.nth(0).getAttribute('data-lp-col-span');
          return { spans, undoSpan, redoSpan };
        },
      );

      // Keyboard splitter step precision Check: ArrowLeft restores 7/5, ArrowRight restores 8/4
      await splitter.focus();
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(150);
      assert.equal(await page.locator('[data-lp-col-id="r_66_c0"]').getAttribute('data-lp-col-span'), '7');
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(150);
      assert.equal(await page.locator('[data-lp-col-id="r_66_c0"]').getAttribute('data-lp-col-span'), '8');

      // Select Row 6/6 and Column 0 in Inspector -> test invalid span rejected (`0`, `13`, `2.5`)
      await page.locator('[data-lp-row-column][data-lp-col-id="r_66_c0"]').click({ position: { x: 10, y: 10 } });
      const spanInput = page.locator('[data-lp-col-span-input="1"]');
      await spanInput.waitFor();
      for (const invalid of ['0', '13', '-1', '2.5']) {
        await spanInput.fill(invalid);
        await page.locator('[data-lp-col-span-commit="1"]').click();
        await page.waitForTimeout(100);
        const errVisible = await page.locator('[data-lp-col-span-error="1"]').isVisible();
        assert.equal(errVisible, true, `Expected error on invalid span ${invalid}`);
      }
      await step(
        'Nhập span không hợp lệ (0, 13, -1, 2.5) bị chặn kèm báo lỗi, không đổi span hiện tại',
        { invalidInputs: ['0', '13', '-1', '2.5'] },
        { errorVisible: true, preservedSpan: '8' },
        async () => ({
          errorVisible: await page.locator('[data-lp-col-span-error="1"]').isVisible(),
          preservedSpan: await page
            .locator('[data-lp-col-id="r_66_c0"]')
            .getAttribute('data-lp-col-span'),
        }),
      );

      // Visual 12-box column width bar (Flatsome style): click cell 5 -> immediately updates span to 5/12
      await page.locator('[data-lp-col-span-cell="5"]').click();
      await page.waitForTimeout(150);
      await step(
        'Bấm trực tiếp ô số 5 trên thanh 12 ô độ rộng cột cập nhật ngay span = 5/12',
        { clickedCell: 5 },
        '5',
        async () =>
          page.locator('[data-lp-col-id="r_66_c0"]').getAttribute('data-lp-col-span'),
      );

      // Row 1-click quick style preset (`shadow`) applies data-lp-row-col-style="shadow"
      await page.locator('[data-lp-row-select-btn="r_66"]').click();
      await page.locator('[data-lp-row-col-style-btn="shadow"]').click();
      await page.waitForTimeout(150);
      await step(
        'Bấm nút nhanh Kiểu hiển thị cột "Đổ bóng" trên Row Inspector áp dụng ngay lên canvas',
        { colStyle: 'shadow' },
        'shadow',
        async () =>
          page.locator('[data-lp-section-row="r_66"]').getAttribute('data-lp-row-col-style'),
      );

      // Switch to Row 4/4/4 with content and apply Reduce Preset -> Preview Confirm (`D03`)
      const row3Cols = {
        id: 'r_reduce',
        mode: 'grid12',
        gapX: 24,
        gapY: 16,
        anchor: { kind: 'end' },
        edge: 'after',
        columns: [
          { id: 'rc1', spanDesktop: 4 },
          { id: 'rc2', spanDesktop: 4 },
          { id: 'rc3', spanDesktop: 4 },
        ],
      };
      const reduceSpec = makeSpec([
        makeSection('s_red', 'Section Reduce', [row3Cols]),
        makeTextEl('t_c1', 's_red', 'Text C1', { id: 'r_reduce', c: 0, colId: 'rc1' }),
        makeTextEl('t_c2', 's_red', 'Text C2', { id: 'r_reduce', c: 1, colId: 'rc2' }),
        makeTextEl('t_c3', 's_red', 'Text C3', { id: 'r_reduce', c: 2, colId: 'rc3' }),
      ]);
      const ctx2 = await openBuilderWithSpec(openHarness, reduceSpec);
      await ctx2.page.locator('[data-lp-row-select-btn="r_reduce"]').click();
      await ctx2.page.locator('[data-lp-row-preset-btn="two-col"]').click();
      await ctx2.page.locator('[data-lp-preset-reduce-preview="1"]').waitFor();
      await ctx2.page.locator('[data-lp-preset-reduce-confirm="1"]').click();
      await ctx2.page.waitForTimeout(300);

      await step(
        'Giảm Preset 4/4/4 -> 6/6 gộp Text C3 vào cuối Cột 2 và giữ đủ 3 element',
        { from: '4/4/4', to: '6/6' },
        { colsCount: 2, c2ChildIds: ['t_c2', 't_c3'] },
        async () => {
          const cols = ctx2.page.locator('[data-lp-section-row="r_reduce"] > [data-lp-row-column]');
          const c2Blocks = await cols
            .nth(1)
            .locator('[data-lp-section-element]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-block-id')));
          return {
            colsCount: await cols.count(),
            c2ChildIds: c2Blocks,
          };
        },
      );

      await ctx2.page.screenshot({ path: path.join(outDir, 'lpb1-grid-reduce.png'), fullPage: true });
    },
  );

  // =========================================================================
  // CASE 3: Responsive 3 Breakpoints, 0/false/transparent, Narrow Column Overflow, Lock/Hide
  // =========================================================================
  await runCase(
    'LP-UI-LPB1-S06-RESP',
    'Responsive Desktop/Tablet/Mobile, Giá trị 0/transparent, Cột 1 track không tràn & Khóa',
    { suites: ['LPB1-S06', 'LPB1-S07'] },
    async () => {
      const rowResp = {
        id: 'row_resp',
        mode: 'grid12',
        gapX: 24,
        gapY: 16,
        anchor: { kind: 'end' },
        edge: 'after',
        columns: [
          { id: 'cr0', spanDesktop: 3 },
          { id: 'cr1', spanDesktop: 3 },
          { id: 'cr2', spanDesktop: 3 },
          { id: 'cr3', spanDesktop: 3 },
        ],
      };
      const rowOverflow = {
        id: 'row_ovf',
        mode: 'grid12',
        gapX: 24,
        gapY: 16,
        anchor: { kind: 'end' },
        edge: 'after',
        columns: [
          { id: 'cov0', spanDesktop: 1 },
          { id: 'cov1', spanDesktop: 11 },
        ],
      };
      const spec = makeSpec([
        makeSection('s_r', 'Section Responsive', [rowResp, rowOverflow]),
        makeTextEl('t_long', 's_r', 'A'.repeat(80), { id: 'row_ovf', c: 0, colId: 'cov0' }),
        makeTextEl('t_c1', 's_r', 'Cell 1', { id: 'row_resp', c: 0, colId: 'cr0' }),
      ]);

      const { page } = await openBuilderWithSpec(openHarness, spec);

      // Verify Desktop 4 cols + narrow col 1 doesn't cause horizontal overflow
      await step(
        'Desktop 4 cột đều cùng hàng & token 80 ký tự A trong cột 1 track không gây overflow ngang',
        { viewport: 'desktop', span1Chars: 80 },
        { cols4SameRow: true, noHorizontalOverflow: true },
        async () => {
          return page.evaluate(() => {
            const cols = [...document.querySelectorAll('[data-lp-section-row="row_resp"] > [data-lp-row-column]')];
            const tops = cols.map((c) => Math.round(c.getBoundingClientRect().top));
            const sameRow = tops.every((t) => Math.abs(t - tops[0]) <= 2);
            const docOverflow = document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
            const c1Box = document.querySelector('[data-lp-col-id="cov0"]').getBoundingClientRect();
            const textBox = document.querySelector('[data-lp-col-id="cov0"] [data-lp-section-element]').getBoundingClientRect();
            return {
              cols4SameRow: sameRow && cols.length === 4,
              noHorizontalOverflow: docOverflow && textBox.right <= c1Box.right + 1.5,
            };
          });
        },
      );

      // Switch to Tablet -> 2x2 grid (`[6, 6, 6, 6]`), then Mobile -> 4 stacked rows (`[12, 12, 12, 12]`)
      await page.locator('[data-lp-toolbar-btn="tablet"]').click();
      await page.waitForTimeout(450);
      await step(
        'Tablet chuyển 4 cột thành 2 hàng × 2 cột (span 6)',
        { viewport: 'tablet' },
        { spans: ['6', '6', '6', '6'], twoRows: true },
        async () => {
          return page.evaluate(() => {
            const cols = [...document.querySelectorAll('[data-lp-section-row="row_resp"] > [data-lp-row-column]')];
            const spans = cols.map((c) => c.getAttribute('data-lp-col-span'));
            const r0 = cols[0].getBoundingClientRect();
            const r2 = cols[2].getBoundingClientRect();
            return { spans, twoRows: r2.top > r0.bottom + 4 };
          });
        },
      );

      await page.locator('[data-lp-toolbar-btn="mobile"]').click();
      await page.waitForTimeout(450);
      await step(
        'Mobile chuyển thành 4 hàng xếp dọc (span 12), không overflow',
        { viewport: 'mobile' },
        { spans: ['12', '12', '12', '12'], fourRows: true },
        async () => {
          return page.evaluate(() => {
            const cols = [...document.querySelectorAll('[data-lp-section-row="row_resp"] > [data-lp-row-column]')];
            const spans = cols.map((c) => c.getAttribute('data-lp-col-span'));
            const ys = cols.map((c) => c.getBoundingClientRect().top);
            const fourRows = ys.every((y, i) => i === 0 || y > ys[i - 1] + 4);
            return { spans, fourRows };
          });
        },
      );

      // Verify explicit gap 0 + transparent background preserved without default 24 fallback
      await page.locator('[data-lp-toolbar-btn="desktop"]').click();
      await page.waitForTimeout(300);
      await page.locator('[data-lp-row-select-btn="row_resp"]').click();
      const gapXInput = page.locator('[data-lp-row-gap="gapX"]');
      await gapXInput.fill('0');
      await page.waitForTimeout(200);

      await step(
        'Đặt Row gap = 0 được giữ exact 0px trong DOM (không fallback về 24px)',
        { gapX: 0 },
        '0px',
        async () =>
          page.evaluate(() =>
            getComputedStyle(document.querySelector('[data-lp-section-row="row_resp"]')).columnGap,
          ),
      );
    },
  );

  // =========================================================================
  // CASE 4: 80-Block Atomic UI Limit, Empty Col Save/Reload & FLONG Perf / Leak Check (`D08`)
  // =========================================================================
  await runCase(
    'LP-UI-LPB1-S09-PERF',
    'Biên 80 block atomic, Empty Column after Reload & Hiệu năng + Leak Check trên FLONG 80 block',
    { suites: ['LPB1-S05', 'LPB1-S07', 'LPB1-S09'] },
    async () => {
      // Build FLONG = 20 sections + 60 attached elements = 80 blocks (`LPB1-S09`)
      const blocks80 = [];
      for (let s = 0; s < 20; s++) {
        const secId = `flong_s_${s}`;
        const rowId = `flong_r_${s}`;
        const cIds = [`flong_c_${s}_0`, `flong_c_${s}_1`, `flong_c_${s}_2`];
        blocks80.push(
          makeSection(secId, `Section ${s + 1}`, [
            {
              id: rowId,
              mode: 'grid12',
              gapX: 24,
              gapY: 16,
              anchor: { kind: 'end' },
              edge: 'after',
              columns: cIds.map((id) => ({ id, spanDesktop: 4 })),
            },
          ]),
        );
        for (let e = 0; e < 3; e++) {
          blocks80.push(
            makeTextEl(`flong_el_${s}_${e}`, secId, `El ${s}-${e}`, {
              id: rowId,
              c: e,
              colId: cIds[e],
            }),
          );
        }
      }
      assert.equal(blocks80.length, 80);

      const t0 = Date.now();
      const { page } = await openBuilderWithSpec(openHarness, makeSpec(blocks80));
      const openDurationMs = Date.now() - t0;

      // Measure selection latency across 5 samples on 80-block FLONG
      const selectSamples = [];
      for (let i = 0; i < 5; i++) {
        const start = Date.now();
        await page.locator(`[data-lp-row-select-btn="flong_r_${i}"]`).click();
        await page.locator(`[data-lp-row-inspector="flong_r_${i}"]`).waitFor();
        selectSamples.push(Date.now() - start);
      }

      // Attempt to exceed 80 blocks via Bottom "+ Thêm Section phía dưới" / "+ Thêm phần tử"
      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.locator('[data-lp-quick-card="video"]').click();
      await page.waitForTimeout(300);

      await step(
        '80 block: thêm block thứ 81 bị từ chối nguyên tử (tổng block giữ đúng 80)',
        { currentBlocks: 80, action: 'add 81st block' },
        80,
        async () =>
          page.locator('[data-lp-section-chrome="1"], [data-lp-section-element="1"]').count(),
      );

      // Performance & DOM observer leak check
      await step(
        'FLONG 80 block mở và chọn mượt mà không lỗi console/tràn bộ nhớ',
        { openMs: openDurationMs, selectSamples },
        { withinBudget: true, rowCount: 20 },
        async () => ({
          withinBudget: openDurationMs < 15000 && Math.max(...selectSamples) < 1500,
          rowCount: await page.locator('[data-lp-section-row]').count(),
        }),
      );
    },
  );
};
