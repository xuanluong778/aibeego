const path = require('node:path');

function makeMultiSectionSpec() {
  const blocks = [
    {
      id: 'sec_01',
      type: 'Benefits',
      enabled: true,
      spacing: 'lg',
      background: '#091b16',
      variant: 'cards',
      layerName: 'Section 1 · Bảo spa',
      headline: 'Section 1',
      subheadline: 'Nội dung section 1 để kiểm thử vị trí chèn.',
      items: [
        { id: 's1_i1', title: 'Mục 1A', description: 'Mô tả 1A' },
        { id: 's1_i2', title: 'Mục 1B', description: 'Mô tả 1B' },
      ],
    },
    {
      id: 'sec_02',
      type: 'Hero',
      enabled: true,
      locked: true,
      spacing: 'lg',
      background: '#0d261f',
      layerName: 'Section 2 · Hero (khóa)',
      headline: 'Section 2 Hero',
      subheadline: 'Hero bị khóa chỉnh sửa nhưng vẫn thêm section hàng xóm được.',
      ctaLabel: 'Đăng ký ngay',
      ctaUrl: '#sec_04',
    },
    {
      id: 'sec_03',
      type: 'Countdown',
      enabled: true,
      spacing: 'lg',
      background: '#091b16',
      layerName: 'Đồng hồ đếm ngược',
      headline: 'Ưu đãi giới hạn',
      subheadline: 'Chọn section này rồi thêm section kế dưới.',
      endsAt: '2028-06-01T00:00:00+07:00',
      timezone: 'Asia/Ho_Chi_Minh',
      showDays: true,
      showHours: true,
      showMinutes: true,
      showSeconds: true,
      style: {
        lpRows: [
          {
            id: 'row_cd',
            mode: 'grid12',
            gapX: 16,
            columns: [{ id: 'col_cd_1', spanDesktop: 12 }],
          },
        ],
      },
    },
    {
      id: 'sec_04',
      type: 'LeadForm',
      enabled: true,
      spacing: 'lg',
      background: '#0d261f',
      layerName: 'Spa · LeadForm',
      headline: 'Đặt lịch tư vấn',
      submitLabel: 'Gửi ngay',
      successMessage: 'Đã nhận thông tin',
      fields: [
        { id: 'lf1', name: 'name', label: 'Họ tên', fieldType: 'text', required: true },
        { id: 'lf2', name: 'phone', label: 'SĐT', fieldType: 'tel', required: true },
      ],
    },
    {
      id: 'sec_05',
      type: 'Benefits',
      enabled: true,
      spacing: 'lg',
      background: '#091b16',
      variant: 'list',
      layerName: 'Phun môi 3D',
      headline: 'Section 5',
      subheadline: 'Nội dung section 5.',
      items: [{ id: 's5_i1', title: 'Mục 5A', description: 'Mô tả 5A' }],
    },
    {
      id: 'sec_06',
      type: 'Features',
      enabled: true,
      spacing: 'lg',
      background: '#0d261f',
      variant: 'cards',
      layerName: 'Section 6 · Cuối trang',
      headline: 'Section 6 cuối trang',
      subheadline: 'Không được nhảy xuống dưới section này khi đang chọn sec_03.',
      items: [
        { id: 's6_i1', title: 'Mục 6A', description: 'Mô tả 6A' },
        { id: 's6_i2', title: 'Mục 6B', description: 'Mô tả 6B' },
      ],
    },
    // Child element stored AFTER sec_06 in raw spec.blocks to verify host-section resolution
    {
      id: 'child_of_03',
      type: 'Benefits',
      enabled: true,
      spacing: 'none',
      headline: '',
      subheadline: 'Đoạn văn con trong Đồng hồ đếm ngược',
      items: [],
      sectionPlacement: {
        sectionId: 'sec_03',
        anchor: { kind: 'end' },
        edge: 'after',
        row: { id: 'row_cd', c: 0, colId: 'col_cd_1' },
      },
    },
  ];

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
    seo: { title: 'Sidebar Section Insert QA', metaDescription: 'Isolated fixture' },
    meta: { clientRevision: 1, rendererVersion: 'agency-portfolio-v2' },
    blocks,
  };
}

async function openBuilder(openHarness, spec = makeMultiSectionSpec()) {
  const ctx = await openHarness({ width: 1720, height: 1050 });
  ctx.setCreamParitySpec(spec);
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-canvas-root]').waitFor();
  await ctx.page.locator('[data-lp-tree-bottom-add-section="1"]').waitFor();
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
  await ctx.page.waitForTimeout(350);
  return ctx;
}

const getCanvasOrder = (page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-lp-canvas-root] > div[data-lp-block-slot]')).map(
      (n) => n.getAttribute('data-lp-block-slot'),
    ),
  );

const getSidebarOrder = (page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-lp-section-tree="1"] [data-lp-tree-section]')).map(
      (n) => n.getAttribute('data-lp-tree-section'),
    ),
  );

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

module.exports = async ({ runCase, step, openHarness, outDir }) => {
  await runCase(
    'LPB-SEC-INS-01',
    'Chọn Section ở giữa trong sidebar (sec_03) → bấm + Section → chọn mẫu Features → chèn đúng kế dưới sec_03 và trước sec_04',
    { selectedSection: 'sec_03', insertSource: 'bottom-add-section-library-template' },
    async () => {
      const ctx = await openBuilder(openHarness);
      const page = ctx.page;

      await page.locator('[data-lp-tree-section="sec_03"]').click();
      await page.waitForTimeout(150);

      await page.locator('[data-lp-tree-bottom-add-section="1"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();

      await step(
        'Modal Thư viện Section hiển thị đúng vị trí đích kế dưới «Đồng hồ đếm ngược»',
        { selectedSection: 'sec_03' },
        { modalVisible: true, posLabelContains: 'Kế dưới «Đồng hồ đếm ngược»' },
        async () => {
          const posText = (
            await page.locator('[data-lp-section-library-position="1"]').innerText()
          ).trim();
          return {
            modalVisible: await page.locator('[data-lp-section-library-modal="1"]').isVisible(),
            posLabelContains: posText.includes('Kế dưới «Đồng hồ đếm ngược»') ? 'Kế dưới «Đồng hồ đếm ngược»' : posText,
          };
        },
      );

      await page.locator('[data-lp-section-library-search]').fill('Features');
      await page.waitForTimeout(150);
      const firstCard = page.locator('[data-lp-section-library-card]').first();
      await firstCard.hover();
      await firstCard.locator('[data-lp-section-library-insert-btn="1"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });
      await page.waitForTimeout(350);

      const canvasOrder = await getCanvasOrder(page);
      const sidebarOrder = await getSidebarOrder(page);
      const idx03 = canvasOrder.indexOf('sec_03');
      const idx04 = canvasOrder.indexOf('sec_04');
      const insertedId = canvasOrder[idx03 + 1];

      await step(
        'Section mới nằm ngay kế dưới sec_03 và ngay trên sec_04 ở cả canvas, sidebar và không nhảy xuống cuối trang',
        { beforeOrder: ['sec_01', 'sec_02', 'sec_03', 'sec_04', 'sec_05', 'sec_06'] },
        {
          totalTopSections: 7,
          insertedRightAfter03: true,
          immediatelyBefore04: true,
          notAtEnd: true,
          canvasMatchesSidebar: true,
        },
        async () => ({
          totalTopSections: canvasOrder.length,
          insertedRightAfter03: idx03 === 2 && Boolean(insertedId) && insertedId !== 'sec_04',
          immediatelyBefore04: idx04 === idx03 + 2,
          notAtEnd: canvasOrder[canvasOrder.length - 1] === 'sec_06',
          canvasMatchesSidebar: JSON.stringify(canvasOrder) === JSON.stringify(sidebarOrder),
        }),
      );

      const saved = await waitForAutosave(ctx, (s) => s.blocks.some((b) => b.id === insertedId));
      const savedTopIds = (saved?.blocks || [])
        .filter((b) => !b.sectionPlacement)
        .map((b) => b.id);

      await step(
        'Autosave lưu đúng thứ tự sec_03 → section mới → sec_04 và không làm rơi child_of_03',
        { insertedId },
        { savedMatchesCanvas: true, hasChild03: true },
        async () => ({
          savedMatchesCanvas: JSON.stringify(savedTopIds) === JSON.stringify(canvasOrder),
          hasChild03: (saved?.blocks || []).some(
            (b) => b.id === 'child_of_03' && b.sectionPlacement?.sectionId === 'sec_03',
          ),
        }),
      );
      await page.screenshot({ path: path.join(outDir, 'sec-ins-01-after-selected.png') });
    },
  );

  await runCase(
    'LPB-SEC-INS-02',
    'Mở + Thêm vào Section trên sec_03 (có Đích: Đồng hồ đếm ngược) rồi bấm thẻ Section (Phần) trong tab Thêm → chèn đúng kế dưới sec_03',
    { targetSection: 'sec_03', insertSource: 'add-tab-section-card-blank' },
    async () => {
      const ctx = await openBuilder(openHarness);
      const page = ctx.page;

      await page.locator('[data-lp-tree-toggle="sec:sec_03"]').click();
      await page.locator('[data-lp-tree-sec-add-el="sec_03"]').click();
      await page.locator('[data-lp-add-target-banner="1"]').waitFor();

      await page.locator('[data-lp-quick-card="section"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();
      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });
      await page.waitForTimeout(300);

      await page.locator('[data-lp-add-tab="layers"]').click();
      await page.waitForTimeout(150);

      const canvasOrder = await getCanvasOrder(page);
      const sidebarOrder = await getSidebarOrder(page);
      const idx03 = canvasOrder.indexOf('sec_03');
      const insertedId = canvasOrder[idx03 + 1];

      await step(
        'Section trống chèn từ thẻ Section (Phần) khi đang có Đích: Đồng hồ đếm ngược nằm đúng sau sec_03 và xóa Đích cũ',
        { targetSection: 'sec_03' },
        {
          totalTopSections: 7,
          insertedRightAfter03: true,
          nextIsSec04: true,
          lastIsSec06: true,
          canvasMatchesSidebar: true,
          staleTargetBannerCleared: true,
        },
        async () => ({
          totalTopSections: canvasOrder.length,
          insertedRightAfter03: Boolean(insertedId) && insertedId !== 'sec_04',
          nextIsSec04: canvasOrder[idx03 + 2] === 'sec_04',
          lastIsSec06: canvasOrder[canvasOrder.length - 1] === 'sec_06',
          canvasMatchesSidebar: JSON.stringify(canvasOrder) === JSON.stringify(sidebarOrder),
          staleTargetBannerCleared:
            (await page.locator('[data-lp-tree-bottom-actions="1"] strong').count()) === 0,
        }),
      );
      await page.screenshot({ path: path.join(outDir, 'sec-ins-02-from-add-tab.png') });
    },
  );

  await runCase(
    'LPB-SEC-INS-03',
    'Chọn phần tử con nằm ở cuối mảng blocks (child_of_03 thuộc sec_03) rồi bấm + Section → vẫn chèn kế dưới sec_03 cha',
    { selectedChild: 'child_of_03', hostSection: 'sec_03' },
    async () => {
      const ctx = await openBuilder(openHarness);
      const page = ctx.page;

      await page.locator('[data-lp-tree-toggle="sec:sec_03"]').click();
      await page.locator('[data-lp-tree-element="child_of_03"]').click();
      await page.waitForTimeout(150);

      await page.locator('[data-lp-tree-bottom-add-section="1"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();
      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });
      await page.waitForTimeout(300);

      const canvasOrder = await getCanvasOrder(page);
      const idx03 = canvasOrder.indexOf('sec_03');

      await step(
        'Dù child_of_03 nằm ở cuối spec.blocks, Section mới vẫn được chèn ngay sau Section cha sec_03',
        { selectedChild: 'child_of_03' },
        { totalTopSections: 7, nextIsSec04: true, lastIsSec06: true },
        async () => ({
          totalTopSections: canvasOrder.length,
          nextIsSec04: canvasOrder[idx03 + 2] === 'sec_04',
          lastIsSec06: canvasOrder[canvasOrder.length - 1] === 'sec_06',
        }),
      );
    },
  );

  await runCase(
    'LPB-SEC-INS-04',
    'Menu ... của Section (kể cả Section đang khóa) → Thêm Section phía dưới / phía trên đặt đúng vị trí tương đối',
    { belowTarget: 'sec_02 (locked)', aboveTarget: 'sec_05' },
    async () => {
      const ctx = await openBuilder(openHarness);
      const page = ctx.page;

      // 1) Below locked sec_02 while sec_06 is selected
      await page.locator('[data-lp-tree-section="sec_06"]').click();
      await page.locator('[data-lp-tree-menu-btn="sec_02"]').click();
      await page.locator('[data-lp-tree-menu-action="add-section-below"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();
      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });
      await page.waitForTimeout(250);

      const afterBelow = await getCanvasOrder(page);
      const idx02 = afterBelow.indexOf('sec_02');

      await step(
        'Menu ... → Thêm Section phía dưới trên sec_02 (đang khóa) chèn đúng giữa sec_02 và sec_03',
        { target: 'sec_02', action: 'add-section-below' },
        { total: 7, insertedBetween02And03: true, lastIsSec06: true },
        async () => ({
          total: afterBelow.length,
          insertedBetween02And03:
            idx02 === 1 && afterBelow[2] !== 'sec_03' && afterBelow[3] === 'sec_03',
          lastIsSec06: afterBelow[afterBelow.length - 1] === 'sec_06',
        }),
      );

      // 2) Above sec_05
      await page.locator('[data-lp-tree-menu-btn="sec_05"]').click();
      await page.locator('[data-lp-tree-menu-action="add-section-above"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();
      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });
      await page.waitForTimeout(250);

      const afterAbove = await getCanvasOrder(page);
      const idx04 = afterAbove.indexOf('sec_04');
      const idx05 = afterAbove.indexOf('sec_05');

      await step(
        'Menu ... → Thêm Section phía trên trên sec_05 chèn đúng giữa sec_04 và sec_05',
        { target: 'sec_05', action: 'add-section-above' },
        { total: 8, insertedBetween04And05: true, lastIsSec06: true },
        async () => ({
          total: afterAbove.length,
          insertedBetween04And05: idx05 === idx04 + 2,
          lastIsSec06: afterAbove[afterAbove.length - 1] === 'sec_06',
        }),
      );
      await page.screenshot({ path: path.join(outDir, 'sec-ins-04-tree-menu.png') });
    },
  );

  await runCase(
    'LPB-SEC-INS-05',
    'Khi bỏ chọn tất cả trên canvas → bấm + Section mới chèn vào cuối trang',
    { selection: 'none' },
    async () => {
      const ctx = await openBuilder(openHarness);
      const page = ctx.page;

      // Select sec_02 then press Escape to deselect all
      await page.locator('[data-lp-tree-section="sec_02"]').click();
      await page.waitForTimeout(100);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);

      await page.locator('[data-lp-tree-bottom-add-section="1"]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor();

      const posText = (
        await page.locator('[data-lp-section-library-position="1"]').innerText()
      ).trim();
      await page.locator('[data-lp-section-library-blank]').click();
      await page.locator('[data-lp-section-library-modal="1"]').waitFor({ state: 'detached' });
      await page.waitForTimeout(250);

      const order = await getCanvasOrder(page);

      await step(
        'Không có Section nào đang chọn → modal báo Cuối trang và Section mới được thêm ở cuối',
        { selection: null },
        { posLabel: 'Vị trí: Cuối trang', total: 7, isLast: true, prevLastIsSec06: true },
        async () => ({
          posLabel: posText,
          total: order.length,
          isLast: order[6] !== 'sec_06',
          prevLastIsSec06: order[5] === 'sec_06',
        }),
      );
    },
  );
};
