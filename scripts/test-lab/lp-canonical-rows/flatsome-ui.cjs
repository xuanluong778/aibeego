const path = require('node:path');

const makeSpec = (blocks, meta = {}) => ({
  version: 1,
  theme: 'MINIMAL',
  seo: { title: 'Flatsome UX Fixture', metaDescription: 'Test' },
  themeTokens: { primary: '#0284c7', background: '#ffffff', surface: '#ffffff', text: '#172b26' },
  blocks,
  meta: { clientRevision: 1, ...meta },
});

async function openBuilder(openHarness, data, viewport = { width: 1720, height: 1000 }) {
  const c = await openHarness(viewport);
  c.page.setDefaultTimeout(8000);
  c.setCreamParitySpec(data);
  await c.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await c.page.locator('[data-lp-canvas-root]').waitFor();
  return c;
}

module.exports = async ({ runCase, step, openHarness, outDir }) => {
  await runCase(
    'FLT01',
    'Box trống chỉ hiện + Thêm phần tử khi hover; box đã có dữ liệu bỏ nút dưới box và chỉ hiện dấu + ở đúng cạnh đang rê chuột',
    {
      columns: ['c0 (populated)', 'c1 (empty)'],
      contract: 'Req #1 + Req #8 Flatsome empty vs populated per-edge + UX',
    },
    async () => {
      const row = {
        id: 'r_flt1',
        mode: 'grid12',
        anchor: { kind: 'end' },
        edge: 'after',
        columns: [
          { id: 'c0', spanDesktop: 6 },
          { id: 'c1', spanDesktop: 6 },
        ],
      };
      const host = {
        id: 'sec_flt1',
        type: 'Benefits',
        enabled: true,
        headline: 'Section kiểm thử cột',
        subheadline: '',
        items: [],
        style: { lpRows: [row] },
      };
      const child = {
        id: 'el_c0',
        type: 'Benefits',
        enabled: true,
        headline: 'Nội dung trong cột 1',
        subheadline: 'Mô tả cột 1',
        items: [],
        spacing: 'none',
        sectionPlacement: {
          sectionId: 'sec_flt1',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'r_flt1', c: 0, colId: 'c0' },
        },
      };
      const c = await openBuilder(openHarness, makeSpec([host, child]));
      const p = c.page;
      await p.addStyleTag({
        content: '*,*::before,*::after{transition:none!important;animation:none!important}',
      });
      await p.mouse.move(5, 5);

      await step(
        'Cột đã có dữ liệu không render nút + Thêm phần tử phía dưới',
        { colId: 'c0' },
        { inlineAddCount: 0, col0AddBtnCount: 0 },
        async () => ({
          inlineAddCount: await p.locator('[data-lp-col-add-inline]').count(),
          col0AddBtnCount: await p.locator('[data-lp-col-id="c0"] [data-lp-col-add-btn]').count(),
        }),
      );

      await step(
        'Cột trống mặc định ẩn nút + Thêm phần tử (opacity 0) trước khi rê chuột',
        { colId: 'c1', state: 'idle' },
        '0',
        () =>
          p
            .locator('[data-lp-col-id="c1"] [data-lp-empty-col-trigger="1"]')
            .evaluate((el) => getComputedStyle(el).opacity),
      );

      await p.locator('[data-lp-col-placeholder="c1"]').hover();
      await step(
        'Rê chuột vào cột trống hiển thị nút + Thêm phần tử (opacity 1)',
        { colId: 'c1', state: 'hovered' },
        '1',
        () =>
          p
            .locator('[data-lp-col-id="c1"] [data-lp-empty-col-trigger="1"]')
            .evaluate((el) => getComputedStyle(el).opacity),
      );

      const populatedText = p
        .locator('[data-lp-col-id="c0"] [data-lp-inline-field="subheadline"]')
        .first();
      const box = await populatedText.boundingBox();
      await p.mouse.move(box.x + box.width / 2, box.y + box.height - 3);
      await p.locator('[data-lp-element-add-overlay]').waitFor();
      await step(
        'Rê chuột vào cạnh dưới của box đã có dữ liệu chỉ hiển thị duy nhất dấu + ở dưới',
        { colId: 'c0', target: 'el_c0', edge: 'bottom' },
        ['bottom'],
        () =>
          p
            .locator('[data-lp-element-add-direction]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-element-add-direction'))),
      );

      await p.mouse.move(box.x + box.width / 2, box.y + 3);
      await step(
        'Rê chuột vào cạnh trên của box đã có dữ liệu chỉ hiển thị duy nhất dấu + ở trên',
        { colId: 'c0', target: 'el_c0', edge: 'top' },
        ['top'],
        () =>
          p
            .locator('[data-lp-element-add-direction]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-element-add-direction'))),
      );
      if (outDir) await p.screenshot({ path: path.join(outDir, 'flt01-empty-vs-populated.png') });
    },
  );

  await runCase(
    'FLT02',
    'Section lớn chỉ hiện dấu + ở cạnh trên khi rê mép trên và dấu + ở cạnh dưới khi rê mép dưới',
    { sectionId: 'sec_main', edges: ['top', 'bottom'], contract: 'Req #2A + Req #8 Section per-edge +' },
    async () => {
      const c = await openBuilder(
        openHarness,
        makeSpec([
          {
            id: 'sec_main',
            type: 'Hero',
            enabled: true,
            variant: 'minimal-copy',
            headline: 'Section chính kiểm thử dấu cộng trên dưới',
            subheadline: 'Mô tả section',
          },
        ]),
      );
      const p = c.page;
      await p.addStyleTag({
        content: '*,*::before,*::after{transition:none!important;animation:none!important}',
      });

      const sec = p.locator('[data-lp-block-id="sec_main"][data-lp-section-chrome="1"]');
      const secBox = await sec.boundingBox();
      await p.mouse.click(secBox.x + 24, secBox.y + secBox.height / 2);
      await p.mouse.move(secBox.x + 24, secBox.y + secBox.height / 2);

      await step(
        'Rê chuột ở giữa Section không hiển thị dấu + trên/dưới',
        { sectionId: 'sec_main', zone: 'middle' },
        { topVisible: '0', bottomVisible: '0' },
        async () => ({
          topVisible: await sec
            .locator('[data-lp-section-edge="top"]')
            .evaluate((el) => getComputedStyle(el).opacity),
          bottomVisible: await sec
            .locator('[data-lp-section-edge="bottom"]')
            .evaluate((el) => getComputedStyle(el).opacity),
        }),
      );

      await p.mouse.move(secBox.x + secBox.width / 2, secBox.y + 10);
      await step(
        'Rê chuột vào cạnh trên Section chỉ hiển thị dấu + ở trên',
        { sectionId: 'sec_main', zone: 'top' },
        { topVisible: '1', bottomVisible: '0' },
        async () => ({
          topVisible: await sec
            .locator('[data-lp-section-edge="top"]')
            .evaluate((el) => getComputedStyle(el).opacity),
          bottomVisible: await sec
            .locator('[data-lp-section-edge="bottom"]')
            .evaluate((el) => getComputedStyle(el).opacity),
        }),
      );

      await p.mouse.move(secBox.x + secBox.width / 2, secBox.y + secBox.height - 10);
      await step(
        'Rê chuột vào cạnh dưới Section chỉ hiển thị dấu + ở dưới',
        { sectionId: 'sec_main', zone: 'bottom' },
        { topVisible: '0', bottomVisible: '1' },
        async () => ({
          topVisible: await sec
            .locator('[data-lp-section-edge="top"]')
            .evaluate((el) => getComputedStyle(el).opacity),
          bottomVisible: await sec
            .locator('[data-lp-section-edge="bottom"]')
            .evaluate((el) => getComputedStyle(el).opacity),
        }),
      );

      await sec.locator('[data-lp-section-edge-add="bottom"]').click();
      await p.locator('[data-lp-section-edge-popover="bottom"]').waitFor();
      await step(
        'Menu dấu + cạnh dưới có đủ tùy chọn Section mới, Row chia cột và Element khác',
        { edge: 'bottom' },
        { section: 1, row4: 1, element: 1 },
        async () => ({
          section: await p.locator('[data-lp-section-edge-choice="section"]').count(),
          row4: await p.locator('[data-lp-section-edge-choice="row-preset-4"]').count(),
          element: await p.locator('[data-lp-section-edge-choice="element"]').count(),
        }),
      );

      await p.locator('[data-lp-section-edge-choice="row-preset-4"]').click();
      await step(
        'Chọn Row 4 cột từ dấu + dưới Section tạo ngay Row 4 Column (3/3/3/3)',
        { action: 'row-preset-4' },
        ['3', '3', '3', '3'],
        () =>
          p
            .locator('[data-lp-block-id="sec_main"] [data-lp-section-row]')
            .last()
            .locator(':scope > [data-lp-col-config]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-col-span'))),
      );

      const nextBox = await sec.boundingBox();
      await p.mouse.move(nextBox.x + nextBox.width / 2, nextBox.y + 10);
      await sec.locator('[data-lp-section-edge-add="top"]').click();
      await p
        .locator('[data-lp-section-edge-popover="top"] [data-lp-section-edge-choice="section"]')
        .click();
      await step(
        'Chọn Section mới từ dấu + trên chèn Section mới lên phía trên sec_main',
        { edge: 'top', action: 'blank-section' },
        { totalSections: 2, secondSectionId: 'sec_main' },
        () =>
          p
            .locator('[data-lp-canvas-root] [data-lp-section-chrome="1"]')
            .evaluateAll((els) => ({
              totalSections: els.length,
              secondSectionId: els[1]?.getAttribute('data-lp-block-id') || '',
            })),
      );
    },
  );

  await runCase(
    'FLT03',
    'Gỡ kéo chiều cao Section trên Canvas và chuyển sang ô nhập số liệu chiều cao tại Sidebar',
    { sectionId: 'sec_h', inputHeight: '520', stepInc: '540', contract: 'Req #2B Sidebar height' },
    async () => {
      const c = await openBuilder(
        openHarness,
        makeSpec([
          {
            id: 'sec_h',
            type: 'Hero',
            enabled: true,
            variant: 'minimal-copy',
            headline: 'Kiểm thử chiều cao Section từ Sidebar',
          },
        ]),
      );
      const p = c.page;
      const sec = p.locator('[data-lp-block-id="sec_h"][data-lp-section-chrome="1"]');
      await sec.click({ position: { x: 20, y: 20 } });

      await step(
        'Flow Section khi chọn không gắn khung kéo FreeTransformChrome trên Canvas',
        { sectionId: 'sec_h', positionMode: 'flow' },
        0,
        () => sec.locator('[data-lp-transform-chrome="1"]').count(),
      );

      const heightInput = p.locator('[data-lp-section-height-input="1"]');
      await heightInput.waitFor();
      await heightInput.fill('520');
      await heightInput.blur();

      await step(
        'Nhập 520 vào trường Chiều cao Section ở Sidebar cập nhật minHeight = 520px',
        { typed: '520' },
        '520px',
        () => sec.evaluate((el) => el.style.minHeight),
      );

      await p.locator('[data-lp-section-height-inc="1"]').click();
      await step(
        'Bấm nút + cạnh ô nhập tăng chiều cao Section lên 540px',
        { action: 'increment +20px' },
        { inputVal: '540', minHeight: '540px' },
        async () => ({
          inputVal: await heightInput.inputValue(),
          minHeight: await sec.evaluate((el) => el.style.minHeight),
        }),
      );

      await p.locator('[data-lp-section-height-reset="1"]').click();
      await step(
        'Bấm Tự động xóa minHeight cứng và trả ô nhập về rỗng',
        { action: 'reset auto' },
        { inputVal: '', minHeight: '' },
        async () => ({
          inputVal: await heightInput.inputValue(),
          minHeight: await sec.evaluate((el) => el.style.minHeight),
        }),
      );
    },
  );

  await runCase(
    'FLT04',
    'Sidebar phải hiển thị gọn theo cấu trúc Flatsome: Section -> Row -> 4 Column thu gọn',
    { sections: 3, processItems: 4, contract: 'Req #3 Flatsome Right Sidebar Tree' },
    async () => {
      const c = await openBuilder(
        openHarness,
        makeSpec([
          {
            id: 's_hero',
            type: 'Hero',
            enabled: true,
            headline: 'Hero đầu trang',
            imageUrl: '/qa-thumb.svg',
          },
          {
            id: 's_proc',
            type: 'Process',
            enabled: true,
            headline: 'Quy trình 4 bước',
            items: [
              { id: 'p1', title: 'Bước 1', description: 'Mô tả 1' },
              { id: 'p2', title: 'Bước 2', description: 'Mô tả 2' },
              { id: 'p3', title: 'Bước 3', description: 'Mô tả 3' },
              { id: 'p4', title: 'Bước 4', description: 'Mô tả 4' },
            ],
          },
          {
            id: 's_foot',
            type: 'Footer',
            enabled: true,
            variant: 'columns',
            headline: 'Thương hiệu',
            body: 'Mô tả chân trang',
          },
        ]),
      );
      const p = c.page;
      await p.locator('[data-lp-add-tab="layers"]').click();

      await step(
        'Mở trang nhiều Section: các Section mặc định thu gọn gọn gàng, không bung rối',
        { sectionsCount: 3 },
        0,
        () => p.locator('[data-lp-tree-row]').count(),
      );

      await p.locator('[data-lp-tree-toggle="sec:s_proc"]').click();
      await p.locator('[data-lp-tree-row]').first().waitFor();

      await step(
        'Mở Section 4 cột: hiện Row tiêu đề (1 Column 12/12) + Row nội dung gồm đúng 4 Column 3/12 mặc định thu gọn và bỏ nút Thêm Row trùng lặp',
        { sectionId: 's_proc' },
        {
          rowCount: 2,
          secondRowColLabels: ['Column 3/12', 'Column 3/12', 'Column 3/12', 'Column 3/12'],
          expandedColAddButtons: 0,
          duplicateSecAddRowBtn: 0,
        },
        async () => {
          const rows = p.locator('[data-lp-tree-row]');
          const rowCount = await rows.count();
          const secondRowCols = rows.nth(1).locator('[data-lp-tree-col-label]');
          const secondRowColLabels = await secondRowCols.evaluateAll((els) =>
            els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
          );
          return {
            rowCount,
            secondRowColLabels,
            expandedColAddButtons: await p.locator('[data-lp-tree-col-add]').count(),
            duplicateSecAddRowBtn: await p.locator('[data-lp-tree-sec-add-row]').count(),
          };
        },
      );
      if (outDir) await p.screenshot({ path: path.join(outDir, 'flt04-flatsome-sidebar.png') });
    },
  );

  await runCase(
    'FLT05',
    'Toàn bộ box Landing Page (Process 4 cột, Benefits 4 cột, Footer 3 cột, Hero/LeadForm 2 cột) đều vào Column',
    { contract: 'Req #4 Put all Landing Page boxes into Columns' },
    async () => {
      const c = await openBuilder(
        openHarness,
        makeSpec([
          {
            id: 'b_hero',
            type: 'Hero',
            enabled: true,
            variant: 'floating-card',
            headline: 'Hero 2 cột',
            subheadline: 'Mô tả',
            imageUrl: '/qa-thumb.svg',
          },
          {
            id: 'b_ben4',
            type: 'Benefits',
            enabled: true,
            headline: '4 Lợi ích',
            items: [
              { id: 'b1', title: 'Lợi ích 1', description: 'M1' },
              { id: 'b2', title: 'Lợi ích 2', description: 'M2' },
              { id: 'b3', title: 'Lợi ích 3', description: 'M3' },
              { id: 'b4', title: 'Lợi ích 4', description: 'M4' },
            ],
          },
          {
            id: 'b_proc4',
            type: 'Process',
            enabled: true,
            headline: '4 Bước',
            items: [
              { id: 's1', title: 'Bước 1', description: 'M1' },
              { id: 's2', title: 'Bước 2', description: 'M2' },
              { id: 's3', title: 'Bước 3', description: 'M3' },
              { id: 's4', title: 'Bước 4', description: 'M4' },
            ],
          },
          {
            id: 'b_form2',
            type: 'LeadForm',
            enabled: true,
            headline: 'Kết nối',
            subheadline: 'Mô tả cột trái form',
            fields: [{ id: 'f1', name: 'phone', label: 'SĐT', fieldType: 'phone', required: true }],
            submitLabel: 'Gửi',
          },
          {
            id: 'b_foot3',
            type: 'Footer',
            enabled: true,
            variant: 'columns',
            headline: 'Công ty',
            body: 'Địa chỉ',
            ctaLabel: 'Liên hệ',
          },
        ]),
      );
      const p = c.page;
      await p.locator('[data-lp-add-tab="layers"]').click();

      const inspectSectionCols = async (secId) => {
        await p.locator(`[data-lp-tree-toggle="sec:${secId}"]`).click();
        const spans = await p
          .locator(`[data-lp-tree-section="${secId}"] [data-lp-tree-row]`)
          .evaluateAll((rowEls) =>
            rowEls.map((r) =>
              Array.from(r.querySelectorAll('[data-lp-tree-col-label]')).map((el) =>
                el.textContent.replace(/\s+/g, ' ').trim(),
              ),
            ),
          );
        await p.locator(`[data-lp-tree-toggle="sec:${secId}"]`).click();
        return spans;
      };

      await step(
        'Hero floating-card có ảnh chia đúng 2 Column 6/12',
        { sectionId: 'b_hero' },
        [['Column 6/12', 'Column 6/12']],
        () => inspectSectionCols('b_hero'),
      );
      await step(
        'Benefits 4 box chia đúng Row 4 Column 3/12',
        { sectionId: 'b_ben4' },
        [['Column 12/12'], ['Column 3/12', 'Column 3/12', 'Column 3/12', 'Column 3/12']],
        () => inspectSectionCols('b_ben4'),
      );
      await step(
        'Process 4 box chia đúng Row 4 Column 3/12 (thay vì 2x2 cũ)',
        { sectionId: 'b_proc4' },
        [['Column 12/12'], ['Column 3/12', 'Column 3/12', 'Column 3/12', 'Column 3/12']],
        () => inspectSectionCols('b_proc4'),
      );
      await step(
        'LeadForm có intro + form chia đúng 2 Column 6/12',
        { sectionId: 'b_form2' },
        [['Column 6/12', 'Column 6/12']],
        () => inspectSectionCols('b_form2'),
      );
      await step(
        'Footer columns chia đúng 3 Column 4/12',
        { sectionId: 'b_foot3' },
        [['Column 4/12', 'Column 4/12', 'Column 4/12']],
        () => inspectSectionCols('b_foot3'),
      );
    },
  );

  await runCase(
    'FLT06',
    'Rê chuột vào từng cạnh (trên, dưới, trái, phải) của card box chỉ hiển thị dấu + ở đúng cạnh đó; rê ở giữa ẩn dấu +',
    { blockType: 'Benefits', itemId: 'card_1', contract: 'Req #8 Per-edge hover + on card boxes' },
    async () => {
      const c = await openBuilder(
        openHarness,
        makeSpec([
          {
            id: 'sec_cards',
            type: 'Benefits',
            enabled: true,
            headline: 'Danh sách thẻ',
            items: [
              { id: 'card_1', title: 'Thẻ 1', description: 'Nội dung chi tiết thẻ số 1 với nhiều dòng chữ để khung đủ rộng kiểm thử 5 vùng hover' },
              { id: 'card_2', title: 'Thẻ 2', description: 'Nội dung 2' },
              { id: 'card_3', title: 'Thẻ 3', description: 'Nội dung 3' },
              { id: 'card_4', title: 'Thẻ 4', description: 'Nội dung 4' },
            ],
          },
        ]),
      );
      const p = c.page;
      const card = p.locator('[data-lp-item-id="card_1"]').first();
      const r = await card.boundingBox();
      const readDirs = () =>
        p
          .locator('[data-lp-element-add-direction]')
          .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-element-add-direction')));

      await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await p.locator('[data-lp-element-add-overlay]').waitFor();
      await step(
        'Rê chuột ở vùng giữa card box chỉ hiện viền xanh, không hiện dấu + nào',
        { itemId: 'card_1', zone: 'center' },
        [],
        readDirs,
      );

      await p.mouse.move(r.x + r.width / 2, r.y + 4);
      await step(
        'Rê chuột vào cạnh trên card box chỉ hiện dấu + ở trên',
        { itemId: 'card_1', zone: 'top' },
        ['top'],
        readDirs,
      );

      await p.mouse.move(r.x + r.width / 2, r.y + r.height - 4);
      await step(
        'Rê chuột vào cạnh dưới card box chỉ hiện dấu + ở dưới',
        { itemId: 'card_1', zone: 'bottom' },
        ['bottom'],
        readDirs,
      );

      await p.mouse.move(r.x + 4, r.y + r.height / 2);
      await step(
        'Rê chuột vào cạnh trái card box chỉ hiện dấu + ở trái',
        { itemId: 'card_1', zone: 'left' },
        ['left'],
        readDirs,
      );

      await p.mouse.move(r.x + r.width - 4, r.y + r.height / 2);
      await step(
        'Rê chuột vào cạnh phải card box chỉ hiện dấu + ở phải',
        { itemId: 'card_1', zone: 'right' },
        ['right'],
        readDirs,
      );
    },
  );

  const EXPECTED_SAMPLE_TEXT =
    'Đây là đoạn văn bản mẫu để bạn trình bày chi tiết thông điệp, lợi ích sản phẩm hoặc dịch vụ nổi bật dành cho khách hàng. Nhấp vào khung văn bản trên trang hoặc nhập ở thanh bên phải để chỉnh sửa nội dung, phông chữ và màu sắc theo ý muốn.';

  await runCase(
    'FLT07',
    'Chọn Text từ cột trống tạo khung Text mới cao thoáng (>= 132px), có sẵn đoạn text mẫu, mở ô nhập Sidebar và chỉ hiện + đúng cạnh hover',
    {
      action: 'Click + Thêm phần tử -> Text (Văn bản)',
      expectedMinHeightPx: 132,
      contract: 'Req #8 Taller new Text box + sample text + per-edge +',
    },
    async () => {
      const row = {
        id: 'r_txt',
        mode: 'grid12',
        anchor: { kind: 'end' },
        edge: 'after',
        columns: [
          { id: 'c_left', spanDesktop: 6 },
          { id: 'c_right', spanDesktop: 6 },
        ],
      };
      const host = {
        id: 'sec_txt',
        type: 'Benefits',
        enabled: true,
        headline: '',
        subheadline: '',
        items: [],
        style: { lpBlankSection: '1', lpRows: [row] },
      };
      const c = await openBuilder(openHarness, makeSpec([host]));
      const p = c.page;
      await p.addStyleTag({
        content: '*,*::before,*::after{transition:none!important;animation:none!important}',
      });

      await p.locator('[data-lp-col-placeholder="c_left"]').hover();
      await p.locator('[data-lp-col-id="c_left"] [data-lp-col-add-btn]').click();
      await p.locator('[data-lp-quick-card="text"]').click();

      const textBoxWrap = p
        .locator('[data-lp-col-id="c_left"] [data-lp-new-text-box="1"]')
        .first();
      await textBoxWrap.waitFor();
      const paraEl = textBoxWrap.locator('[data-lp-inline-wrap="paragraph"]').first();

      await step(
        'Khung Text mới có chiều cao >= 132px và chứa sẵn đoạn text mẫu',
        { colId: 'c_left' },
        { tallEnough: true, text: EXPECTED_SAMPLE_TEXT },
        async () => {
          const b = await paraEl.boundingBox();
          const txt = ((await paraEl.textContent()) || '').trim();
          return {
            tallEnough: Boolean(b && b.height >= 132),
            text: txt,
          };
        },
      );

      await step(
        'Sidebar phải mở ngay ô nhập văn bản với đoạn text mẫu và nút Chèn đoạn mẫu',
        { inspector: 'LandingPageInspectorTextContent' },
        { value: EXPECTED_SAMPLE_TEXT, sampleBtnCount: 1 },
        async () => ({
          value: await p.locator('[data-lp-inspector-text-content]').inputValue(),
          sampleBtnCount: await p.locator('[data-lp-insert-sample-text="1"]').count(),
        }),
      );

      const tb = await paraEl.boundingBox();
      await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
      await p.locator('[data-lp-element-add-overlay]').waitFor();
      await step(
        'Rê ở giữa khung Text mới hiển thị nhãn Text và không hiển thị dấu + nào',
        { zone: 'center' },
        { badgeText: 'Text', directions: [] },
        async () => ({
          badgeText: (
            (await p.locator('[data-lp-element-overlay-label="1"]').textContent()) || ''
          ).trim(),
          directions: await p
            .locator('[data-lp-element-add-direction]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-element-add-direction'))),
        }),
      );

      await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height - 4);
      await step(
        'Rê chuột vào cạnh dưới khung Text mới chỉ hiện dấu + ở dưới (giống ảnh mẫu Flatsome)',
        { zone: 'bottom' },
        ['bottom'],
        () =>
          p
            .locator('[data-lp-element-add-direction]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-element-add-direction'))),
      );
      if (outDir) {
        await p.screenshot({ path: path.join(outDir, 'flt07-tall-text-bottom-plus.png') });
      }

      await p.mouse.move(tb.x + tb.width / 2, tb.y + 4);
      await step(
        'Rê chuột vào cạnh trên khung Text mới chỉ hiện dấu + ở trên',
        { zone: 'top' },
        ['top'],
        () =>
          p
            .locator('[data-lp-element-add-direction]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('data-lp-element-add-direction'))),
      );
    },
  );

  await runCase(
    'FLT08',
    'Chèn Text / Đoạn văn từ dấu + cạnh dưới của phần tử cũng tạo khung Text cao (>= 132px) kèm đoạn text mẫu',
    {
      direction: 'bottom',
      choice: 'paragraph',
      expectedMinHeightPx: 132,
      contract: 'Req #8 Directional + Text insert parity',
    },
    async () => {
      const row = {
        id: 'r_dir',
        mode: 'grid12',
        anchor: { kind: 'end' },
        edge: 'after',
        columns: [{ id: 'c_only', spanDesktop: 12 }],
      };
      const host = {
        id: 'sec_dir',
        type: 'Benefits',
        enabled: true,
        headline: '',
        subheadline: '',
        items: [],
        style: { lpBlankSection: '1', lpRows: [row] },
      };
      const seed = {
        id: 'el_seed',
        type: 'Benefits',
        enabled: true,
        headline: 'Tiêu đề mở đầu',
        subheadline: '',
        items: [],
        spacing: 'none',
        sectionPlacement: {
          sectionId: 'sec_dir',
          anchor: { kind: 'end' },
          edge: 'after',
          row: { id: 'r_dir', c: 0, colId: 'c_only' },
        },
      };
      const c = await openBuilder(openHarness, makeSpec([host, seed]));
      const p = c.page;
      await p.addStyleTag({
        content: '*,*::before,*::after{transition:none!important;animation:none!important}',
      });

      const headingEl = p.locator('[data-lp-col-id="c_only"] [data-lp-inline-field="headline"]');
      const hb = await headingEl.boundingBox();
      await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height - 2);
      await p.locator('[data-lp-element-add-direction="bottom"]').click();
      await p.locator('[data-lp-element-choice="paragraph"]').click();

      const newPara = p
        .locator('[data-lp-col-id="c_only"] [data-lp-new-text-box="1"] [data-lp-inline-wrap="paragraph"]')
        .first();
      await newPara.waitFor();

      await step(
        'Khung Text chèn từ dấu + cạnh dưới có chiều cao >= 132px, chứa đoạn text mẫu và mở ngay ô nhập Sidebar',
        { direction: 'bottom', choice: 'paragraph' },
        { tallEnough: true, canvasText: EXPECTED_SAMPLE_TEXT, sidebarText: EXPECTED_SAMPLE_TEXT },
        async () => {
          const nb = await newPara.boundingBox();
          return {
            tallEnough: Boolean(nb && nb.height >= 132),
            canvasText: ((await newPara.textContent()) || '').trim(),
            sidebarText: await p.locator('[data-lp-inspector-text-content]').inputValue(),
          };
        },
      );
    },
  );
};
