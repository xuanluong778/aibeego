const fs = require('node:fs');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');

async function compileBackendBundles() {
  await esbuild.build({
    entryPoints: ['/workspace/packages/shared/src/index.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: '/output/shared.cjs',
    nodePaths: ['/app/packages/shared/node_modules', '/app/node_modules'],
    logLevel: 'error',
  });
  await esbuild.build({
    entryPoints: ['/workspace/apps/web/src/components/landing-pages/landing-page-block-design-style.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: '/output/design-style.cjs',
    nodePaths: ['/app/apps/web/node_modules', '/app/node_modules'],
    plugins: [
      {
        name: 'alias-web-shared',
        setup(b) {
          b.onResolve({ filter: /^@marketingspa\/shared$/ }, () => ({
            path: '/output/shared.cjs',
            external: true,
          }));
        },
      },
    ],
    logLevel: 'error',
  });
  await esbuild.build({
    entryPoints: ['/workspace/apps/api/src/landing-pages/landing-page-ai.service.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: '/output/lp-ai-service.cjs',
    nodePaths: ['/app/apps/api/node_modules', '/app/node_modules'],
    plugins: [
      {
        name: 'alias-ai-svc',
        setup(b) {
          b.onResolve({ filter: /^@marketingspa\/shared$/ }, () => ({
            path: '/output/shared.cjs',
            external: true,
          }));
          b.onResolve({ filter: /\.\.\/openai\/openai\.service/ }, () => ({
            path: 'openai-stub',
            namespace: 'stub',
          }));
          b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
            contents: 'exports.OpenAiService = class {};',
            loader: 'js',
          }));
        },
      },
    ],
    logLevel: 'error',
  });
  await esbuild.build({
    entryPoints: ['/workspace/apps/api/src/landing-pages/landing-pages.service.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: '/output/lp-service.cjs',
    nodePaths: ['/app/apps/api/node_modules', '/app/node_modules'],
    plugins: [
      {
        name: 'alias-lp-svc',
        setup(b) {
          b.onResolve({ filter: /^@marketingspa\/shared$/ }, () => ({
            path: '/output/shared.cjs',
            external: true,
          }));
          b.onResolve({ filter: /^@marketingspa\/database$/ }, () => ({
            path: '/app/packages/database/node_modules/@prisma/client',
            external: true,
          }));
          b.onResolve({ filter: /\.\/landing-page-ai\.service/ }, () => ({
            path: '/output/lp-ai-service.cjs',
            external: true,
          }));
          b.onResolve(
            { filter: /\.\.\/(prisma|leads|crm|credit|redis|common\/uploads)/ },
            (args) => ({ path: args.path, namespace: 'nest-stub' }),
          );
          b.onLoad({ filter: /.*/, namespace: 'nest-stub' }, () => ({
            contents:
              'exports.PrismaService = class {}; exports.LeadsService = class {}; exports.AutomationEngineService = class {}; exports.CreditService = class {}; exports.isInsufficientCredits = () => false; exports.REDIS_CLIENT = "REDIS"; exports.assertUploadFile = () => {}; exports.PUBLIC_IMAGE_EXT = []; exports.PUBLIC_MEDIA_EXT = []; exports.PUBLIC_UPLOAD_PREFIX = "/uploads/"; exports.randomStoredFilename = () => "a.png"; exports.writePlanFile = async () => {}; exports.writeImagePlanFile = async () => {}; exports.prepareImageUpload = async () => ({});',
            loader: 'js',
          }));
        },
      },
    ],
    logLevel: 'error',
  });
}

function makeCrossIndustrySeoTemplate(endsAt = '2040-01-15T13:00:00.000Z') {
  return {
    version: 1,
    theme: 'MODERN',
    themeTokens: {
      primary: '#18453c',
      secondary: '#0f2f2b',
      accent: '#ea7a3d',
      background: '#f5f2eb',
      surface: '#ffffff',
      text: '#162822',
      muted: '#52655e',
      radius: '16px',
      fontHeading: 'Inter, sans-serif',
      fontBody: 'Inter, sans-serif',
    },
    seo: {
      title: 'Đào tạo SEO Thực chiến',
      metaDescription: 'Khóa học SEO lên top Google.',
      ogImage: '/uploads/seo-og.png',
    },
    meta: { category: 'seo', layout: 'classic' },
    blocks: [
      {
        id: 'header-1',
        type: 'Header',
        enabled: true,
        headline: 'SEO Digi',
        ctaLabel: 'Đăng ký học',
        ctaUrl: '#lead-form',
      },
      {
        id: 'hero-1',
        type: 'Hero',
        enabled: true,
        variant: 'split-left',
        headline: 'Khóa học Đào tạo SEO Thực chiến trên Website thật',
        subheadline: 'Học nghiên cứu từ khóa, Onpage và Technical SEO.',
        ctaLabel: 'Nhận tư vấn khóa học',
        ctaUrl: '#lead-form',
        imageUrl: '/uploads/seo-hero-banner.png',
        trustPoints: ['Thực hành SEO trên web', 'Đọc dữ liệu GA4', 'Tối ưu Onpage'],
      },
      {
        id: 'cd-1',
        type: 'Countdown',
        enabled: true,
        kicker: 'ƯU ĐÃI KHÓA HỌC',
        headline: 'Đếm ngược khóa khai giảng SEO',
        subheadline: 'Giữ suất học thử tuần này',
        endsAt,
        timezone: 'Asia/Ho_Chi_Minh',
        clockMode: 'timer',
        price: '4.500.000 ₫',
        originalPrice: '9.000.000 ₫',
        ctaLabel: 'Giữ chỗ học SEO',
        ctaUrl: '#lead-form',
        expireBehavior: 'zero',
        style: {
          customCss:
            '--lp-registration-float: left; --lp-registration-width: 48%; float: left; width: 48%;',
        },
      },
      {
        id: 'form-1',
        type: 'LeadForm',
        enabled: true,
        headline: 'Đăng ký tư vấn khóa học SEO',
        subheadline: 'Để lại thông tin nhận lộ trình học.',
        submitLabel: 'Gửi đăng ký',
        successMessage: 'Đã gửi.',
        footerText: 'Chưa thanh toán ở bước này.',
        fields: [
          {
            id: 'f-name',
            name: 'name',
            label: 'Họ và tên',
            placeholder: 'Tên học viên',
            fieldType: 'text',
            required: true,
          },
          {
            id: 'f-phone',
            name: 'phone',
            label: 'Số điện thoại',
            placeholder: 'SĐT Zalo',
            fieldType: 'tel',
            required: true,
          },
        ],
        style: {
          customCss:
            '--lp-registration-float: right; --lp-registration-width: 48%; float: right; width: 48%;',
        },
      },
      {
        id: 'benefits-1',
        type: 'Benefits',
        enabled: true,
        eyebrow: 'LỢI ÍCH KHÓA HỌC',
        headline: 'Lợi ích khi học SEO',
        subheadline: 'Nắm rõ tư duy từ khóa.',
        items: [
          {
            id: 'b1',
            title: 'Nghiên cứu từ khóa SEO',
            description: 'Phân tích bộ từ khóa chuyển đổi.',
          },
          {
            id: 'b2',
            title: 'Tối ưu Technical SEO',
            description: 'Cấu trúc Internal Link chuẩn.',
          },
          {
            id: 'b3',
            title: 'Đo lường Google Analytics',
            description: 'Theo dõi thứ hạng bền vững.',
          },
        ],
      },
      {
        id: 'gallery-1',
        type: 'Gallery',
        enabled: true,
        eyebrow: 'HÌNH ẢNH LỚP HỌC SEO',
        headline: 'Hình ảnh đào tạo SEO thực tế',
        subheadline: 'Học viên thực hành trên dự án.',
        items: [
          {
            id: 'g1',
            title: 'Đào tạo SEO Onpage',
            description: 'Tối ưu bài viết chuẩn SEO.',
            imageUrl: '/uploads/seo-card-1.png',
          },
          {
            id: 'g2',
            title: 'Đào tạo SEO Entity',
            description: 'Xây dựng thương hiệu trên Google.',
            imageUrl: '/uploads/seo-card-2.png',
          },
          {
            id: 'g3',
            title: 'Đào tạo SEO Audit',
            description: 'Kiểm tra sức khỏe website.',
            imageUrl: '/uploads/seo-card-3.png',
          },
        ],
      },
      {
        id: 'pricing-1',
        type: 'Pricing',
        enabled: true,
        headline: 'Học phí khóa học SEO',
        subheadline: 'Chọn gói học phù hợp.',
        plans: [
          {
            id: 'p1',
            name: 'Gói SEO Cơ bản',
            price: '4.500.000 ₫',
            originalPrice: '6.000.000 ₫',
            period: '/khóa',
            features: ['SEO Onpage', 'GA4'],
            ctaLabel: 'Chọn gói',
            ctaUrl: '#lead-form',
            highlighted: true,
          },
        ],
      },
      {
        id: 'faq-1',
        type: 'FAQ',
        enabled: true,
        headline: 'Câu hỏi thường gặp về SEO',
        items: [
          {
            id: 'q1',
            question: 'Chưa biết gì có học SEO được không?',
            answer: 'Được hướng dẫn từ đầu.',
          },
        ],
      },
      {
        id: 'footer-1',
        type: 'Footer',
        enabled: true,
        headline: 'SEO Digi',
        body: 'Đào tạo SEO thực chiến.',
      },
    ],
  };
}

async function runLogic() {
  const S = require('/output/shared.cjs');
  const { buildPageCustomCssBlocks } = require('/output/design-style.cjs');
  const { LandingPageAiService } = require('/output/lp-ai-service.cjs');
  const { LandingPagesService } = require('/output/lp-service.cjs');

  let activeCase = '';
  const emitEvent = (e) => console.log('MC_EVENT ' + JSON.stringify({ caseId: activeCase, ...e }));
  async function step(title, input, expected, fn) {
    let actual;
    try {
      actual = await fn();
      assert.deepEqual(actual, expected);
      emitEvent({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
    } catch (e) {
      emitEvent({
        type: 'assertion',
        title,
        input,
        expected,
        actual: actual ?? e.message,
        status: 'FAILED',
      });
      throw e;
    }
  }
  async function runCase(caseId, title, input, fn) {
    activeCase = caseId;
    emitEvent({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer:
        'Actual @marketingspa/shared + LandingPagesService + LandingPageAiService + design-style in isolated network=none container',
    });
    try {
      await fn();
      emitEvent({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      emitEvent({ type: 'case-end', status: 'FAILED', error: e.stack });
      throw e;
    }
  }

  function createServiceForTemplate(tplSpec) {
    const aiSvc = new LandingPageAiService({ isConfigured: () => false });
    const fakePrisma = {
      landingPage: {
        findFirst: async () => ({
          id: 'pg-spa',
          organizationId: 'org-spa',
          status: 'DRAFT',
          templateId: 'tpl-seo',
        }),
      },
      landingPageTemplate: {
        findFirst: async () => ({
          id: 'tpl-seo',
          organizationId: null,
          isSystem: true,
          definition: tplSpec,
        }),
      },
      landingPageMedia: {
        findMany: async () => [],
      },
    };
    const svc = new LandingPagesService(
      fakePrisma,
      { assertWithinLimit: async () => {} },
      {},
      {},
      aiSvc,
      {},
    );
    svc.listMedia = async () => ({ items: [] });
    return svc;
  }

  const spaBriefInput = {
    brandName: 'Sương Spa',
    productName: 'Điêu khắc chân mày',
    description: 'Thiết kế dáng chân mày tự nhiên, hài hòa đường nét khuôn mặt tại Sương Spa.',
    targetCustomer: 'Chị em mong muốn sở hữu dáng mày thanh thoát, tự nhiên.',
    goal: 'consult',
    offer: 'Tư vấn & phác thảo dáng mày 1:1 theo khuôn mặt',
    imageIds: [],
  };

  await runCase(
    'MC-L01',
    'Bảo toàn Hình ảnh & tự động đổi ảnh Smart Media khi mẫu gốc khác ngành (không sót ảnh SEO cũ)',
    { templateCategory: 'seo', service: 'Điêu khắc chân mày', imageIds: [] },
    async () => {
      const seoSpec = makeCrossIndustrySeoTemplate();
      const svc = createServiceForTemplate(seoSpec);
      const res = await svc.generateTemplateContent(
        { id: 'u1', organizationId: 'org-spa' },
        'pg-spa',
        { brief: spaBriefInput, snapshot: seoSpec, idempotencyKey: 'idem-mc-l01' },
      );

      const defaultChoice = S.selectTemplateContentProposals(
        seoSpec,
        res.proposals,
        res.protectedSlotIds,
        false,
      );
      const anyAutoHide = defaultChoice.selectedIds.some(
        (slotId) => res.proposals.find((p) => p.slotId === slotId)?.action === 'hide',
      );

      const wholeChoice = S.selectTemplateContentProposals(
        seoSpec,
        res.proposals,
        res.protectedSlotIds,
        true,
      );
      const applied = S.applyTemplateContent(
        seoSpec,
        seoSpec,
        res.proposals,
        wholeChoice.selectedIds,
        res.images,
        wholeChoice.confirmedValues,
      );
      const heroAfter = applied.spec.blocks.find((b) => b.id === 'hero-1');
      const galleryAfter = applied.spec.blocks.find((b) => b.id === 'gallery-1');

      await step(
        'Hero & 3 thẻ Gallery được đổi sang minh họa chân mày Spa, 0 ảnh bị ẩn, 0 ảnh SEO sót lại',
        { heroBefore: '/uploads/seo-hero-banner.png', cardsBefore: 3 },
        {
          anyAutoHide: false,
          conflicts: [],
          heroImage: '/landing-page-assets/spa/spa-brow-hero.svg',
          heroHidden: false,
          cardImages: [
            '/landing-page-assets/spa/spa-brow-harmony.svg',
            '/landing-page-assets/spa/spa-brow-consult.svg',
            '/landing-page-assets/spa/spa-brow-aftercare.svg',
          ],
          seoImageRemaining: false,
        },
        () => ({
          anyAutoHide,
          conflicts: applied.conflicts,
          heroImage: heroAfter.imageUrl,
          heroHidden: Boolean(applied.spec.meta?.elementHidden?.['hero-1::image']),
          cardImages: galleryAfter.items.map((it) => it.imageUrl),
          seoImageRemaining: JSON.stringify(applied.spec.blocks).includes('/uploads/seo-'),
        }),
      );

      const sameSpaSpec = structuredClone(seoSpec);
      sameSpaSpec.meta = { category: 'spa', layout: 'classic' };
      for (const b of sameSpaSpec.blocks) {
        if (b.id === 'hero-1') {
          b.headline = 'Chăm sóc sắc đẹp tự nhiên';
          b.subheadline = 'Không gian thư thái';
          b.imageUrl = '/landing-page-assets/spa/spa-local-hero.svg';
        }
        if (b.id === 'benefits-1' || b.id === 'gallery-1') {
          b.headline = 'Trải nghiệm làm đẹp';
          b.subheadline = 'Tư vấn tận tâm';
          b.items = b.items.map((it, idx) => ({
            ...it,
            title: 'Chăm sóc ' + (idx + 1),
            description: 'Nhẹ nhàng, thư thái.',
            ...(it.imageUrl ? { imageUrl: '/landing-page-assets/spa/spa-offer-hero.svg' } : {}),
          }));
        }
      }
      const sameSvc = createServiceForTemplate(sameSpaSpec);
      const sameRes = await sameSvc.generateTemplateContent(
        { id: 'u1', organizationId: 'org-spa' },
        'pg-spa',
        { brief: spaBriefInput, snapshot: sameSpaSpec, idempotencyKey: 'idem-mc-l01-same' },
      );
      await step(
        'Mẫu gốc cùng ngành Spa giữ nguyên ảnh Spa gốc (status unchanged, không ẩn)',
        { templateCategory: 'spa', heroBefore: '/landing-page-assets/spa/spa-local-hero.svg' },
        { heroStatus: 'unchanged', galleryStatuses: ['unchanged', 'unchanged', 'unchanged'] },
        () => ({
          heroStatus: sameRes.proposals.find((p) => p.slotId === 'hero-1::imageUrl')?.status,
          galleryStatuses: ['g1', 'g2', 'g3'].map(
            (gid) =>
              sameRes.proposals.find((p) => p.slotId === 'gallery-1::items.' + gid + '.imageUrl')
                ?.status,
          ),
        }),
      );
    },
  );

  await runCase(
    'MC-L02',
    'Bảo toàn Đồng hồ đếm ngược (Countdown) cả khi mốc còn hạn, mốc cũ hết hạn và xóa giá mẫu khác ngành',
    { activeEndsAt: '2040-01-15T13:00:00.000Z', expiredEndsAt: '2020-01-01T00:00:00.000Z' },
    async () => {
      const activeSpec = makeCrossIndustrySeoTemplate('2040-01-15T13:00:00.000Z');
      const svcActive = createServiceForTemplate(activeSpec);
      const resActive = await svcActive.generateTemplateContent(
        { id: 'u1', organizationId: 'org-spa' },
        'pg-spa',
        { brief: spaBriefInput, snapshot: activeSpec, idempotencyKey: 'idem-mc-l02-a' },
      );
      const choiceActive = S.selectTemplateContentProposals(
        activeSpec,
        resActive.proposals,
        resActive.protectedSlotIds,
        true,
      );
      const appliedActive = S.applyTemplateContent(
        activeSpec,
        activeSpec,
        resActive.proposals,
        choiceActive.selectedIds,
        resActive.images,
        choiceActive.confirmedValues,
      ).spec;
      const cdActive = appliedActive.blocks.find((b) => b.id === 'cd-1');

      const expiredSpec = makeCrossIndustrySeoTemplate('2020-01-01T00:00:00.000Z');
      const svcExpired = createServiceForTemplate(expiredSpec);
      const resExpired = await svcExpired.generateTemplateContent(
        { id: 'u1', organizationId: 'org-spa' },
        'pg-spa',
        { brief: spaBriefInput, snapshot: expiredSpec, idempotencyKey: 'idem-mc-l02-b' },
      );
      const choiceExpired = S.selectTemplateContentProposals(
        expiredSpec,
        resExpired.proposals,
        resExpired.protectedSlotIds,
        true,
      );
      const appliedExpired = S.applyTemplateContent(
        expiredSpec,
        expiredSpec,
        resExpired.proposals,
        choiceExpired.selectedIds,
        resExpired.images,
        choiceExpired.confirmedValues,
      ).spec;
      const cdExpired = appliedExpired.blocks.find((b) => b.id === 'cd-1');

      await step(
        'Đồng hồ không bị ẩn, xóa giá SEO cũ chưa xác nhận, giữ lịch còn hạn và tự làm mới lịch mẫu đã quá hạn',
        {},
        {
          activeHidden: false,
          activeEndsAt: '2040-01-15T13:00:00.000Z',
          activeClockMode: 'timer',
          activePriceCleared: '',
          activeOriginalCleared: '',
          expiredHidden: false,
          expiredRenewedInFuture: true,
          expiredIsoValid: true,
        },
        () => ({
          activeHidden: Boolean(cdActive.hidden),
          activeEndsAt: cdActive.endsAt,
          activeClockMode: cdActive.clockMode,
          activePriceCleared: cdActive.price,
          activeOriginalCleared: cdActive.originalPrice,
          expiredHidden: Boolean(cdExpired.hidden),
          expiredRenewedInFuture: Date.parse(cdExpired.endsAt) > Date.now() + 24 * 3600_000,
          expiredIsoValid: S.isTemplateScheduleIso(cdExpired.endsAt),
        }),
      );
    },
  );

  await runCase(
    'MC-L03',
    'Tự hồi phục bố cục 2 cột (Self-Healing Layout) khi ẩn Countdown, tránh co lệch LeadForm 48%',
    { pairedCss: '--lp-registration-float / width: 48%' },
    async () => {
      const spec = makeCrossIndustrySeoTemplate();
      const cssPaired = buildPageCustomCssBlocks(spec.blocks);
      const hiddenCdBlocks = spec.blocks.map((b) =>
        b.id === 'cd-1' ? { ...b, hidden: true } : b,
      );
      const cssOrphanForm = buildPageCustomCssBlocks(hiddenCdBlocks);

      await step(
        'Khi đủ cặp thì giữ biến 2 cột; khi ẩn Countdown thì tự gỡ float/48% và căn giữa LeadForm max-width 720px',
        {},
        {
          pairedKeepsRegVar: true,
          orphanRemoves48Width: true,
          orphanCentersForm: true,
        },
        () => ({
          pairedKeepsRegVar: cssPaired.includes('--lp-registration-width'),
          orphanRemoves48Width: !cssOrphanForm.includes('width: 48%'),
          orphanCentersForm:
            cssOrphanForm.includes('[data-lp-block-id="form-1"]') &&
            cssOrphanForm.includes('max-width: 720px !important') &&
            cssOrphanForm.includes('margin-inline: auto !important'),
        }),
      );
    },
  );

  await runCase(
    'MC-L04',
    'Nội dung CRO Spa cuốn hút, phân hóa nút CTA theo ngữ cảnh & Guardrail 2 tầng chặn tuyệt đối bịa số/cam kết',
    { brandName: 'Sương Spa', productName: 'Điêu khắc chân mày' },
    async () => {
      const spec = makeCrossIndustrySeoTemplate();
      const slots = S.collectTemplateContentSlots(spec);
      const brief = S.normalizeTemplateContentBrief(spaBriefInput);
      const outline = S.planTemplateContent(slots, brief, S.buildTemplateContentManifest(spec));
      const proposals = S.fallbackTemplateContent(
        slots,
        brief,
        S.buildTemplateContentManifest(spec),
      );
      const allHeadings = outline.map((o) => o.question).join(' | ');
      const descSlot = slots.find(
        (s) => s.blockId === 'benefits-1' && s.itemId === 'b1' && s.field === 'description',
      );

      await step(
        'Loại bỏ văn phong hành chính gây do dự, CTA cuốn hút theo vị trí, cho phép tư vấn 1:1 và chặn 100% bịa cam kết/giá',
        {},
        {
          noHesitantHeadings: true,
          heroCta: 'Nhận tư vấn dáng mày',
          countdownCta: 'Giữ lịch tư vấn riêng',
          submitCta: 'Nhận tư vấn & báo giá ngay',
          formFooterHasPrivacyZalo: true,
          allowsConsult1To1: true,
          blocksFake50Percent: false,
          blocksPainFree100: false,
          blocksPermanentBeauty: false,
          blocksFdaCert: false,
        },
        () => ({
          noHesitantHeadings:
            !/Hiểu rõ trước khi quyết định|Thông tin chi phí cần xác nhận|Cần biết gì trước khi lựa chọn/i.test(
              allHeadings,
            ),
          heroCta: proposals.find((p) => p.slotId === 'hero-1::ctaLabel')?.text,
          countdownCta: proposals.find((p) => p.slotId === 'cd-1::ctaLabel')?.text,
          submitCta: proposals.find((p) => p.slotId === 'form-1::submitLabel')?.text,
          formFooterHasPrivacyZalo: /Bảo mật.*Zalo/i.test(
            proposals.find((p) => p.slotId === 'form-1::footerText')?.text || '',
          ),
          allowsConsult1To1: S.isGroundedTemplateText(
            'Chuyên viên Sương Spa tư vấn 1:1 dáng mày hài hòa từng đường nét khuôn mặt.',
            brief,
            descSlot,
          ),
          blocksFake50Percent: S.isGroundedTemplateText(
            'Giảm giá 50% điêu khắc chân mày.',
            brief,
            descSlot,
          ),
          blocksPainFree100: S.isGroundedTemplateText(
            'Điêu khắc không đau 100% tại Sương Spa.',
            brief,
            descSlot,
          ),
          blocksPermanentBeauty: S.isGroundedTemplateText(
            'Dáng mày đẹp vĩnh viễn trọn đời.',
            brief,
            descSlot,
          ),
          blocksFdaCert: S.isGroundedTemplateText(
            'Mực đạt chứng nhận FDA Hoa Kỳ.',
            brief,
            descSlot,
          ),
        }),
      );
    },
  );
}

async function buildUi(spec = makeCrossIndustrySeoTemplate()) {
  fs.writeFileSync('/output/fixture-spec.json', JSON.stringify(spec));
  fs.writeFileSync(
    '/output/entry.tsx',
    [
      "import React, { useState } from 'react';",
      "import { createRoot } from 'react-dom/client';",
      "import { QueryClient, QueryClientProvider } from '@tanstack/react-query';",
      "import { applyTemplateContent, type LandingPageSpec } from '@marketingspa/shared';",
      "import { LandingPageTemplateContentDialog } from '/workspace/apps/web/src/components/landing-pages/landing-page-template-content-dialog';",
      "import initialSpec from '/output/fixture-spec.json';",
      'const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });',
      'function Harness() {',
      '  const [spec, setSpec] = useState<LandingPageSpec>(() => structuredClone(initialSpec as unknown as LandingPageSpec));',
      '  const [open, setOpen] = useState(true);',
      '  const [applied, setApplied] = useState<any>(null);',
      '  const published = React.useRef(structuredClone(initialSpec as unknown as LandingPageSpec));',
      '  (window as any).__QA_SPEC = spec;',
      '  (window as any).__QA_PUBLISHED = published.current;',
      '  (window as any).__QA_APPLIED = applied;',
      '  return (',
      '    <QueryClientProvider client={client}>',
      '      <div>',
      '        {open && (',
      '          <LandingPageTemplateContentDialog',
      '            pageId="qa-mc-page"',
      '            currentSpec={spec}',
      '            onClose={() => setOpen(false)}',
      '            onApply={(snapshot, proposals, selected, images, confirmed) => {',
      '              const out = applyTemplateContent(spec, snapshot, proposals, selected, images, confirmed);',
      '              if (!out.conflicts.length) setSpec(out.spec);',
      '              setApplied({ applied: out.applied, conflicts: out.conflicts });',
      '              return out;',
      '            }}',
      '          />',
      '        )}',
      '      </div>',
      '    </QueryClientProvider>',
      '  );',
      '}',
      "createRoot(document.getElementById('root')!).render(<Harness />);",
    ].join('\n'),
  );
  const original = fs
    .readFileSync('/workspace/scripts/test-lab/landing-page-ui-build.cjs', 'utf8')
    .replace(/\r\n/g, '\n');
  const start = original.indexOf("  fs.writeFileSync(\n    '/output/entry.tsx',");
  const end = original.indexOf('  await esbuild.build({', start);
  if (start < 0 || end < start) throw new Error('Unknown UI build adapter structure');
  fs.writeFileSync('/output/build-runner.cjs', original.slice(0, start) + original.slice(end));
  require('/output/build-runner.cjs');
}

module.exports = { compileBackendBundles, makeCrossIndustrySeoTemplate, buildUi };
if (require.main === module) (async () => {
  await compileBackendBundles();
  if (process.argv.includes('--logic')) {
    await runLogic();
  } else {
    await buildUi();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
