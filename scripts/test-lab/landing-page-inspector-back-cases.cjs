const path = require('node:path');

function makeFixture() {
  return {
    version: 1,
    theme: 'MODERN',
    themeTokens: {
      primary: '#0A3D30',
      background: '#061a14',
      surface: '#0a251d',
      text: '#f8fafc',
      fontFamily: 'Arial',
      radius: '8px',
    },
    seo: { title: 'Inspector Back QA', metaDescription: 'Isolated fixture' },
    meta: { clientRevision: 1, rendererVersion: 'agency-portfolio-v2' },
    blocks: [
      {
        id: 'sec_back_host',
        type: 'Benefits',
        enabled: true,
        spacing: 'md',
        background: '#0a251d',
        variant: 'list',
        layerName: 'Section Chính',
        headline: 'Tiêu đề Text mẫu',
        subheadline: 'Mô tả ngắn để kiểm tra nút mũi tên quay lại',
        items: [],
        style: {
          lpRows: [
            {
              id: 'row_main',
              mode: 'grid12',
              gapX: 24,
              columns: [
                { id: 'col_left', spanDesktop: 6 },
                { id: 'col_right', spanDesktop: 6 },
              ],
            },
          ],
        },
      },
    ],
  };
}

async function openBuilder(openHarness, viewport = { width: 1720, height: 1050 }) {
  const ctx = await openHarness(viewport);
  ctx.setCreamParitySpec(makeFixture());
  await ctx.page.getByRole('button', { name: 'View Builder Cream Parity', exact: true }).click();
  await ctx.page.locator('[data-lp-canvas-root]').waitFor();
  await ctx.page.waitForTimeout(400);
  return ctx;
}

async function inspectHeaderGeometry(page) {
  return page.evaluate(() => {
    const header = document.querySelector('[data-lp-inspector-header]');
    const back = header?.querySelector('[data-lp-inspector-back]');
    const title = header?.querySelector('[data-lp-inspector-title]');
    const close = header?.querySelector('[data-lp-inspector-close]');
    if (!header || !back || !title || !close) {
      return {
        found: false,
        hasBack: Boolean(back),
        hasTitle: Boolean(title),
        hasClose: Boolean(close),
      };
    }
    const hr = header.getBoundingClientRect();
    const br = back.getBoundingClientRect();
    const tr = title.getBoundingClientRect();
    const cr = close.getBoundingClientRect();
    const hasArrowSvg = Boolean(back.querySelector('svg'));
    const disabled = back.hasAttribute('disabled');
    return {
      found: true,
      hasArrowSvg,
      disabled,
      titleText: (title.textContent || '').trim(),
      oppositeHorizontal: br.left < tr.left && tr.right <= cr.left + 1 && br.right < cr.left,
      sameRow: Math.abs(br.top - cr.top) <= 2,
      sameSize: Math.abs(br.width - cr.width) <= 2 && Math.abs(br.height - cr.height) <= 2,
      fitsHeader:
        br.left >= hr.left - 1 &&
        cr.right <= hr.right + 1 &&
        header.scrollWidth <= header.clientWidth + 1,
      backRect: { left: Math.round(br.left), top: Math.round(br.top), width: Math.round(br.width), height: Math.round(br.height) },
      closeRect: { left: Math.round(cr.left), top: Math.round(cr.top), width: Math.round(cr.width), height: Math.round(cr.height) },
    };
  });
}

module.exports = async ({ runCase, step, openHarness, outDir }) => {
  await runCase(
    'LPB-BACK-01',
    'Nút mũi tên quay lại hiển thị đối diện nút X trong header sidebar phải và vô hiệu hóa tại gốc Section',
    { viewport: '1720x1050' },
    async () => {
      const { page, errors } = await openBuilder(openHarness);
      const geo = await inspectHeaderGeometry(page);
      await page.screenshot({ path: path.join(outDir, 'back-01-default-section-tree.png') });
      await step(
        'Header có nút mũi tên quay lại bên trái đối diện nút X bên phải, cùng kích thước và không tràn ngang',
        { expectedPosition: 'left-opposite-close' },
        {
          found: true,
          hasArrowSvg: true,
          disabled: true,
          oppositeHorizontal: true,
          sameRow: true,
          sameSize: true,
          fitsHeader: true,
          layersVisible: true,
          errors: [],
        },
        async () => ({
          found: geo.found,
          hasArrowSvg: geo.hasArrowSvg,
          disabled: geo.disabled,
          oppositeHorizontal: geo.oppositeHorizontal,
          sameRow: geo.sameRow,
          sameSize: geo.sameSize,
          fitsHeader: geo.fitsHeader,
          layersVisible: await page.locator('[data-lp-layers-panel="1"]').isVisible(),
          errors: [...errors],
        }),
      );
    },
  );

  await runCase(
    'LPB-BACK-02',
    'Chọn Text (giống ảnh người dùng) -> đổi tab Thiết kế/Nội dung -> bấm mũi tên quay lại về danh sách Section',
    { element: 'headline', tabSwitches: ['design', 'content'] },
    async () => {
      const { page, errors } = await openBuilder(openHarness);
      await page
        .locator('[data-lp-block-id="sec_back_host"] [data-lp-inline-field="headline"]')
        .first()
        .click();
      await page.waitForTimeout(250);
      await page.locator('[data-lp-inspector-rail-btn="design"]').click();
      await page.waitForTimeout(150);
      await page.locator('[data-lp-inspector-rail-btn="content"]').click();
      await page.waitForTimeout(200);

      const textGeo = await inspectHeaderGeometry(page);
      await page.screenshot({ path: path.join(outDir, 'back-02-text-inspector-with-back.png') });
      await step(
        'Ở màn hình Text: nút mũi tên quay lại bật, nằm đối diện nút X',
        { activeSurface: 'element:text' },
        {
          found: true,
          hasArrowSvg: true,
          disabled: false,
          titleText: 'Text',
          oppositeHorizontal: true,
          sameRow: true,
          sameSize: true,
          fitsHeader: true,
        },
        async () => ({
          found: textGeo.found,
          hasArrowSvg: textGeo.hasArrowSvg,
          disabled: textGeo.disabled,
          titleText: textGeo.titleText,
          oppositeHorizontal: textGeo.oppositeHorizontal,
          sameRow: textGeo.sameRow,
          sameSize: textGeo.sameSize,
          fitsHeader: textGeo.fitsHeader,
        }),
      );

      await page.locator('[data-lp-inspector-back]').click();
      await page.waitForTimeout(250);
      const afterBack = await inspectHeaderGeometry(page);
      await step(
        'Bấm mũi tên quay lại 1 lần từ Text -> trở về ngay danh sách Section, panel không bị đóng',
        { action: 'click [data-lp-inspector-back]' },
        {
          panelOpen: true,
          layersVisible: true,
          sectionVisible: true,
          titleText: 'THÊM THÀNH PHẦN',
          backDisabledAtRoot: true,
          errors: [],
        },
        async () => ({
          panelOpen: await page.locator('[data-lp-inspector]').first().isVisible(),
          layersVisible: await page.locator('[data-lp-layers-panel="1"]').isVisible(),
          sectionVisible: await page.locator('[data-lp-tree-section="sec_back_host"]').isVisible(),
          titleText: afterBack.titleText,
          backDisabledAtRoot: afterBack.disabled,
          errors: [...errors],
        }),
      );
    },
  );

  await runCase(
    'LPB-BACK-03',
    'Điều hướng nhiều tầng (Section -> Text -> Thiết kế tổng thể -> Thêm -> Row Presets) và quay lại từng bước',
    { depth: 4 },
    async () => {
      const { page, errors } = await openBuilder(openHarness);
      await page
        .locator('[data-lp-block-id="sec_back_host"] [data-lp-inline-field="headline"]')
        .first()
        .click();
      await page.waitForTimeout(200);
      await page.locator('[data-lp-inspector-rail-btn="page-theme"]').click();
      await page.waitForTimeout(200);
      await page.locator('[data-lp-inspector-rail-btn="add-components"]').click();
      await page.waitForTimeout(200);
      await page.locator('[data-lp-quick-card="row"]').click();
      await page.locator('[data-lp-add-components-sub="row-presets"]').waitFor();
      await page.waitForTimeout(200);

      await page.locator('[data-lp-inspector-back]').click();
      await page.waitForTimeout(200);
      await step(
        'Quay lại bước 1: từ Row Presets về palette Thêm',
        { click: 1 },
        { rowPresetsVisible: false, rowCardVisible: true },
        async () => ({
          rowPresetsVisible: await page.locator('[data-lp-add-components-sub="row-presets"]').isVisible(),
          rowCardVisible: await page.locator('[data-lp-quick-card="row"]').isVisible(),
        }),
      );

      await page.locator('[data-lp-inspector-back]').click();
      await page.waitForTimeout(200);
      await step(
        'Quay lại bước 2: từ palette Thêm về Thiết kế tổng thể',
        { click: 2 },
        { titleText: 'Thiết kế tổng thể' },
        async () => ({
          titleText: (await page.locator('[data-lp-inspector-title]').textContent() || '').trim(),
        }),
      );

      await page.locator('[data-lp-inspector-back]').click();
      await page.waitForTimeout(200);
      await step(
        'Quay lại bước 3: từ Thiết kế tổng thể về Text',
        { click: 3 },
        { titleText: 'Text' },
        async () => ({
          titleText: (await page.locator('[data-lp-inspector-title]').textContent() || '').trim(),
        }),
      );

      await page.locator('[data-lp-inspector-back]').click();
      await page.waitForTimeout(200);
      await step(
        'Quay lại bước 4: từ Text về danh sách Section và vô hiệu hóa tại gốc',
        { click: 4 },
        { layersVisible: true, backDisabled: true, errors: [] },
        async () => ({
          layersVisible: await page.locator('[data-lp-layers-panel="1"]').isVisible(),
          backDisabled: await page.locator('[data-lp-inspector-back]').isDisabled(),
          errors: [...errors],
        }),
      );
    },
  );

  await runCase(
    'LPB-BACK-04',
    'Quay lại từng cấp Row -> Column và hiển thị nút quay lại đối diện X trên Mobile drawer',
    { desktopRow: 'row_main', desktopCol: 'col_right', mobileViewport: '390x844' },
    async () => {
      const { page, errors } = await openBuilder(openHarness);
      await page.locator('[data-lp-row-select-btn="row_main"]').click();
      await page.locator('[data-lp-row-col-inspector="row"]').waitFor();
      await page.waitForTimeout(200);
      await page.locator('[data-lp-col-id="col_right"]').click({ position: { x: 8, y: 8 } });
      await page.locator('[data-lp-row-col-inspector="column"]').waitFor();
      await page.waitForTimeout(200);

      await page.locator('[data-lp-inspector-back]').click();
      await page.waitForTimeout(200);
      await step(
        'Từ Column bấm quay lại -> trở về Row inspector',
        { click: 1 },
        { rowInspector: true, colInspector: false },
        async () => ({
          rowInspector: await page.locator('[data-lp-row-col-inspector="row"]').isVisible(),
          colInspector: await page.locator('[data-lp-row-col-inspector="column"]').isVisible(),
        }),
      );

      await page.locator('[data-lp-inspector-back]').click();
      await page.waitForTimeout(200);
      await step(
        'Từ Row bấm quay lại -> trở về danh sách Section',
        { click: 2 },
        { layersVisible: true, rowInspector: false, errors: [] },
        async () => ({
          layersVisible: await page.locator('[data-lp-layers-panel="1"]').isVisible(),
          rowInspector: await page.locator('[data-lp-row-col-inspector="row"]').isVisible(),
          errors: [...errors],
        }),
      );

      const mobile = await openBuilder(openHarness, { width: 1440, height: 900 });
      await mobile.page.setViewportSize({ width: 390, height: 844 });
      await mobile.page.waitForTimeout(350);
      await mobile.page.locator('[data-lp-toolbar-btn="inspector"]').click();
      await mobile.page.locator('[data-lp-inspector-drawer="1"]').waitFor();
      await mobile.page.locator('[data-lp-inspector-tab-btn="page-theme"]').click();
      await mobile.page.waitForTimeout(250);
      const mobileGeo = await inspectHeaderGeometry(mobile.page);
      await mobile.page.screenshot({ path: path.join(outDir, 'back-04-mobile-drawer.png') });
      await mobile.page.locator('[data-lp-inspector-back]').click();
      await mobile.page.waitForTimeout(250);
      await step(
        'Mobile drawer: nút mũi tên quay lại đối diện X, bấm quay lại không đóng drawer',
        { viewport: '390x844' },
        {
          found: true,
          hasArrowSvg: true,
          oppositeHorizontal: true,
          sameRow: true,
          sameSize: true,
          fitsHeader: true,
          drawerStillOpen: true,
          errors: [],
        },
        async () => ({
          found: mobileGeo.found,
          hasArrowSvg: mobileGeo.hasArrowSvg,
          oppositeHorizontal: mobileGeo.oppositeHorizontal,
          sameRow: mobileGeo.sameRow,
          sameSize: mobileGeo.sameSize,
          fitsHeader: mobileGeo.fitsHeader,
          drawerStillOpen: await mobile.page.locator('[data-lp-inspector-drawer="1"]').isVisible(),
          errors: [...mobile.errors],
        }),
      );
    },
  );
};
