const path = require('node:path');

module.exports = async function runOpinionUiTests({ B, out, runCase, step, setBrowser }) {
  const pwPath = path.join(
    B.root,
    'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core',
  );
  process.env.BG_PLAYWRIGHT_MODULE = pwPath;
  const { chromium } = require(pwPath);
  const legacy = require('../../audit-dark-theme-ui.cjs');

  const chromeExe = path.join(
    process.env.LOCALAPPDATA,
    'ms-playwright/chromium-1217/chrome-win64/chrome.exe',
  );
  const browser = await chromium.launch({ executablePath: chromeExe, headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 920 },
    serviceWorkers: 'block',
  });
  setBrowser(browser, ctx);

  await ctx.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'opinion-qa-user', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('maz.uiLocale', 'vi');
  });

  const pageErrors = [];
  const blockedWrites = [];
  const capturedGeneratePayloads = [];
  const capturedAnalyzePayloads = [];

  const BROTHER_STORY =
    'Ba mẹ mất sớm, người anh nghỉ học gồng gánh nuôi em ăn học suốt nhiều năm. Đến ngày em đậu đại học và tốt nghiệp Học viện Kỹ thuật Quân sự trong màu áo lính, người anh đứng dưới sân trường nhìn em rồi bật khóc nức nở.';

  await ctx.route('**/*', async (r) => {
    const req = r.request();
    const u = new URL(req.url());
    const p = u.pathname.replace(/^\/api\/v1/, '');
    const json = (data, status = 200) => r.fulfill({ status, json: data });

    if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
      return r.fulfill({ contentType: 'text/css', body: '' });
    }

    if (u.pathname.startsWith('/api/v1/')) {
      if (p === '/auth/me' || p === '/auth/locale') return json(legacy.user);
      if (p === '/content-marketing/status') {
        return json({ aiConfigured: true, model: 'deepseek-chat' });
      }
      if (p === '/content-marketing/opinion/voice-profile') {
        return json({ user: null, organization: null, resolved: null });
      }
      if (p === '/content-marketing/industry-preference') {
        return json({ industryId: null, customIndustry: null });
      }
      if (p === '/content-marketing/industries') {
        return json({ items: [] });
      }
      if (p === '/content-marketing/opinion/analyze' && req.method() === 'POST') {
        const body = req.postDataJSON() || {};
        capturedAnalyzePayloads.push(body);
        if (String(body.sourceUrl || '').includes('facebook.com/reel/4547555095495842')) {
          return json({
            sourceTitle:
              '17 năm thay cha, 12 năm thay mẹ nuôi em thành thủ khoa Học viện Kỹ thuật Quân sự',
            sourceSummary:
              'Ba mất năm 2009, mẹ mất năm 2014, anh cả Nguyễn Ngọc Nhất Thương ở Gia Lai gác lại ước mơ để nuôi em út Nguyễn Ngọc Thạch tốt nghiệp thủ khoa khóa 57 Học viện Kỹ thuật Quân sự.',
            storyArchetype: 'humanistic',
            confirmedFacts: [
              'Anh cả Nguyễn Ngọc Nhất Thương 17 năm thay cha, 12 năm thay mẹ chăm lo các em',
              'Em út Nguyễn Ngọc Thạch tốt nghiệp thủ khoa Học viện Kỹ thuật Quân sự, nhận quân hàm Trung úy',
            ],
            unverifiedClaims: [],
            mainControversy:
              'Giá trị tình anh em ruột thịt, sự hy sinh thầm lặng và sự báo đáp bằng bản lĩnh trưởng thành.',
            suggestedAngles: ['Tình nghĩa anh em', 'Nghị lực vượt khó', 'Bản lĩnh trưởng thành'],
            suggestedViewpoints: {
              agree:
                'Giọt nước mắt sau 17 năm thay cha, 12 năm thay mẹ của người anh và tấm bằng thủ khoa Học viện Kỹ thuật Quân sự của người em là minh chứng đẹp nhất cho trách nhiệm và sự báo đáp thực chất.',
              disagree:
                'Trân trọng nghị lực của hai anh em nhưng không đồng tình nếu chỉ lãng mạn hóa kết quả mà quên đi tuổi thanh xuân gồng gánh đơn độc của người anh.',
              neutral:
                'Nhìn nhận cân bằng cả vẻ đẹp 17 năm hy sinh đã qua lẫn hành trình cởi bỏ gánh nặng để người anh sống cho riêng mình phía trước.',
            },
            missingInformation: [],
            warnings: [],
            extractedText:
              'Nội dung chữ/tiêu đề xuất hiện trong video: Suốt 17 năm thay cha, 12 năm thay mẹ chăm lo các em, ngày em út nhận bằng thủ khoa, anh nghẹn ngào rơi nước mắt.\n\nLời kể & nội dung nói trong video: Chàng tân Trung úy Nguyễn Ngọc Thạch (23 tuổi, quê Gia Lai) tốt nghiệp thủ khoa khóa 57 Học viện Kỹ thuật Quân sự trong vòng tay anh cả Nguyễn Ngọc Nhất Thương.',
            sourceType: 'video_analyzed',
            videoAnalyzed: true,
            insufficientData: false,
            analysisSource: 'ai',
          });
        }
        if (String(body.sourceUrl || '').includes('private-locked')) {
          return json({
            sourceSummary: '',
            confirmedFacts: [],
            unverifiedClaims: [],
            mainControversy: '',
            suggestedAngles: ['Cuộc sống', 'Đạo đức', 'Bài học cá nhân'],
            missingInformation: [],
            warnings: ['Thông tin chưa được kiểm chứng từ nhiều phía'],
            insufficientData: true,
            message:
              'Trang này đang khóa quyền riêng tư nên không đọc tự động được. Bạn hãy copy nội dung câu chuyện dán vào ô bên dưới nhé!',
            analysisSource: 'template',
          });
        }
        return json({
          sourceTitle: 'Giọt nước mắt người anh ngày em trai tốt nghiệp Học viện Kỹ thuật Quân sự',
          sourceSummary:
            'Mồ côi cha mẹ sớm, người anh tần tảo nuôi em ăn học đến ngày tốt nghiệp Học viện Kỹ thuật Quân sự.',
          storyArchetype: 'humanistic',
          confirmedFacts: ['Em trai tốt nghiệp Học viện Kỹ thuật Quân sự'],
          unverifiedClaims: [],
          mainControversy: 'Giá trị tình anh em và nghị lực vượt lên nghịch cảnh.',
          suggestedAngles: ['Tình nghĩa anh em', 'Nghị lực sống', 'Bài học trưởng thành'],
          missingInformation: [],
          warnings: [],
          extractedText: BROTHER_STORY,
          insufficientData: false,
          analysisSource: 'ai',
        });
      }
      if (p === '/content-marketing/opinion/generate' && req.method() === 'POST') {
        const body = req.postDataJSON() || {};
        capturedGeneratePayloads.push(body);
        return json({
          facebookPost:
            'Đọc câu chuyện người anh bật khóc ngày em trai tốt nghiệp Học viện Kỹ thuật Quân sự sau nhiều năm mồ côi cha mẹ, mình thấy đa số chỉ khen sự hy sinh cao cả mà quên mất tuổi trẻ thiệt thòi của người anh.\n\nTừ hôm nay em đã vững vàng trong màu áo lính — người anh xứng đáng được sống cho riêng mình. Mọi người nghĩ sao?',
          videoScript:
            'Đọc chuyện người anh bật khóc ngày em tốt nghiệp Học viện Kỹ thuật Quân sự, / mình muốn chia sẻ một góc nhìn thẳng thắn. / Mọi người nghĩ sao?',
          videoHook: 'Đằng sau giọt nước mắt người anh dưới sân trường quân đội.',
          warnings: [],
          source: 'ai',
          meta: {
            stance: body.stance || 'agree',
            writingStyle: body.writingStyle || 'expert',
            pronoun: body.pronoun || 'toi_cac_ban',
            originality: {
              score: 98,
              shingleOverlapPct: 0,
              maxVerbatimSyllables: 4,
              copiedPhrases: [],
              isCopyrightSafe: true,
            },
          },
        });
      }
      return legacy.fixture(r);
    }

    if (
      !['127.0.0.1', 'localhost'].includes(u.hostname) ||
      u.port !== '8080' ||
      !['GET', 'HEAD'].includes(req.method()) ||
      u.pathname.startsWith('/socket.io/')
    ) {
      if (!['GET', 'HEAD'].includes(req.method()) && !u.pathname.startsWith('/socket.io/')) {
        blockedWrites.push(req.method() + ' ' + u.pathname);
      }
      return r.abort();
    }
    return r.continue();
  });

  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => pageErrors.push(e.message));

  const origin = 'http://127.0.0.1:8080';

  // OP-UI-01
  await runCase(
    'OP-UI-01',
    'Giao diện 3 bước tối giản hiển thị ngay ô Dán câu chuyện / Dán đường link',
    { url: '/content?tab=create&section=personal' },
    'Production Next.js UI on localhost:8080 + isolated Playwright context',
    async () => {
      await page.goto(`${origin}/content?tab=create&section=personal`, {
        waitUntil: 'domcontentloaded',
      });
      const opinionModeTab = page.getByRole('tab', { name: 'Góc nhìn & Chính kiến' });
      await opinionModeTab.waitFor({ state: 'visible' });
      await opinionModeTab.click();
      await page.getByTestId('opinion-3step-form').waitFor({ state: 'visible' });

      const uiState = await page.evaluate(() => {
        const adv = document.querySelector('[data-testid="opinion-advanced-options"]');
        return {
          hasStep1: Boolean(document.querySelector('[data-testid="opinion-step-1"]')),
          hasStep2: Boolean(document.querySelector('[data-testid="opinion-step-2"]')),
          hasStep3: Boolean(document.querySelector('[data-testid="opinion-step-3"]')),
          hasPasteTab: Boolean(document.querySelector('[data-testid="opinion-tab-paste"]')),
          hasUrlTab: Boolean(document.querySelector('[data-testid="opinion-tab-url"]')),
          hasQuickPaste: Boolean(document.querySelector('[data-testid="opinion-quick-paste-btn"]')),
          has3StanceCards:
            Boolean(document.querySelector('[data-testid="opinion-stance-agree"]')) &&
            Boolean(document.querySelector('[data-testid="opinion-stance-disagree"]')) &&
            Boolean(document.querySelector('[data-testid="opinion-stance-neutral"]')),
          advancedCollapsedByDefault: Boolean(adv && !adv.hasAttribute('open')),
        };
      });

      await step(
        'Hiển thị đủ 3 bước trực quan, có tab Dán chuyện & Dán link, 3 thẻ Quan điểm lớn, mục nâng cao thu gọn mặc định',
        { section: 'personal', mode: 'opinion' },
        {
          hasStep1: true,
          hasStep2: true,
          hasStep3: true,
          hasPasteTab: true,
          hasUrlTab: true,
          hasQuickPaste: true,
          has3StanceCards: true,
          advancedCollapsedByDefault: true,
        },
        async () => uiState,
      );
    },
  );

  // OP-UI-02
  await runCase(
    'OP-UI-02',
    'Luồng dán câu chuyện thật + chọn Quan điểm / Xưng hô / Văn phong + Viết bài 1 chạm',
    {
      story: 'Học viện Kỹ thuật Quân sự',
      stance: 'disagree',
      pronoun: 'minh_moi_nguoi',
      writingStyle: 'sharp',
    },
    'Production Next.js UI + intercepted API payload verification',
    async () => {
      await page.getByTestId('opinion-story-textarea').fill(BROTHER_STORY);
      await page.getByTestId('opinion-stance-disagree').click();
      await page.getByTestId('opinion-pronoun-minh_moi_nguoi').click();
      await page.getByTestId('opinion-style-sharp').click();

      await page
        .getByRole('button', { name: /Phân tích & Viết theo quan điểm của tôi/i })
        .click();

      await page.getByTestId('opinion-result-meta-strip').waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(out, 'desktop.png'), fullPage: false });

      const lastPayload = capturedGeneratePayloads.at(-1) || {};
      const articleText = await page.getByTestId('opinion-article-textarea').inputValue();

      await page.getByTestId('opinion-out-tab-video').click();
      const scriptText = await page.getByTestId('opinion-video-script-textarea').inputValue();
      await page.getByTestId('opinion-out-tab-post').click();

      await step(
        'Payload gửi đầy đủ câu chuyện gốc, stance disagree, pronoun minh_moi_nguoi, writingStyle sharp và chuyển đổi mượt 2 tab Bài viết / Kịch bản Video',
        { payloadKeys: Object.keys(lastPayload) },
        {
          stance: 'disagree',
          pronoun: 'minh_moi_nguoi',
          writingStyle: 'sharp',
          keepsAcademyInSourceText: true,
          articleRendered: true,
          scriptHasBreathMarks: true,
        },
        async () => ({
          stance: lastPayload.stance,
          pronoun: lastPayload.pronoun,
          writingStyle: lastPayload.writingStyle,
          keepsAcademyInSourceText: String(lastPayload.sourceText || '').includes(
            'Học viện Kỹ thuật Quân sự',
          ),
          articleRendered: articleText.includes('Học viện Kỹ thuật Quân sự'),
          scriptHasBreathMarks: scriptText.includes('/'),
        }),
      );
    },
  );

  // OP-UI-03
  await runCase(
    'OP-UI-03',
    'Luồng Dán đường link: Trích xuất tự động thành công & Hướng dẫn thân thiện khi link khóa riêng tư',
    {
      publicUrl: 'https://vnexpress.net/demo-hv-ktqs.html',
      lockedUrl: 'https://facebook.com/private-locked/posts/123',
    },
    'Production Next.js UI + URL extraction & fallback state verification',
    async () => {
      await page.getByTestId('opinion-tab-url').click();
      await page
        .getByTestId('opinion-url-input')
        .fill('https://vnexpress.net/demo-hv-ktqs.html');
      await page.getByTestId('opinion-fetch-url-btn').click();
      await page.getByTestId('opinion-url-extracted-card').waitFor({ state: 'visible' });
      const extractedVisible = await page.getByTestId('opinion-url-extracted-card').isVisible();

      await page
        .getByTestId('opinion-url-input')
        .fill('https://facebook.com/private-locked/posts/123');
      await page.getByTestId('opinion-fetch-url-btn').click();
      await page.getByTestId('opinion-url-fallback-box').waitFor({ state: 'visible' });
      const fallbackText = await page.getByTestId('opinion-url-fallback-box').innerText();

      await step(
        'Link báo công khai hiện thẻ xanh trích xuất thành công; link khóa riêng tư hiện hộp hướng dẫn dán thủ công',
        { analyzeCalls: capturedAnalyzePayloads.length },
        {
          extractedVisible: true,
          showsFriendlyVietnameseGuidance: true,
        },
        async () => ({
          extractedVisible,
          showsFriendlyVietnameseGuidance: /khóa quyền riêng tư|copy nội dung/i.test(fallbackText),
        }),
      );
    },
  );

  // OP-UI-06
  await runCase(
    'OP-UI-06',
    'Luồng Dán link Video (Facebook Reel): Nút "Đọc nội dung video", xóa dữ liệu cũ khi đổi link, thẻ 🎬 Video & gợi ý luận điểm theo 3 lập trường',
    {
      videoUrl: 'https://www.facebook.com/reel/4547555095495842',
    },
    'Production Next.js UI + multi-modal video URL UX & dynamic stance viewpoint preview',
    async () => {
      await page.getByTestId('opinion-tab-url').click();
      await page
        .getByTestId('opinion-url-input')
        .fill('https://www.facebook.com/reel/4547555095495842');

      const fetchBtnLabel = await page.getByTestId('opinion-fetch-url-btn').innerText();
      await page.getByTestId('opinion-fetch-url-btn').click();

      await page.getByTestId('opinion-url-extracted-card').waitFor({ state: 'visible' });
      const cardText = await page.getByTestId('opinion-url-extracted-card').innerText();
      const lastAnalyzeReq = capturedAnalyzePayloads.at(-1) || {};

      await page.getByTestId('opinion-stance-agree').click();
      await page.getByTestId('opinion-suggested-viewpoint-box').waitFor({ state: 'visible' });
      const vpAgree = await page.getByTestId('opinion-suggested-viewpoint-box').innerText();

      await page.getByTestId('opinion-stance-disagree').click();
      const vpDisagree = await page.getByTestId('opinion-suggested-viewpoint-box').innerText();

      await step(
        'Nhận diện link Reel hiện nút "Đọc nội dung video", không gửi kèm sourceText cũ, hiện huy hiệu 🎬 Video + cam kết chống bản quyền và đổi luận điểm gợi ý khi chuyển Đồng ý -> Không đồng ý',
        { fetchBtnLabel, analyzePayload: lastAnalyzeReq },
        {
          showsVideoButtonLabel: true,
          didNotLeakStaleSourceText: true,
          showsVideoAnalyzedBadge: true,
          showsAntiCopyrightNotice: true,
          hasMilitaryAcademyStory: true,
          dynamicViewpointChangesByStance: true,
        },
        async () => ({
          showsVideoButtonLabel: fetchBtnLabel.includes('Đọc nội dung video'),
          didNotLeakStaleSourceText: lastAnalyzeReq.sourceText === undefined,
          showsVideoAnalyzedBadge: cardText.includes('Đã nghe lời kể & đọc chữ từ Video'),
          showsAntiCopyrightNotice: cardText.includes('Chế độ chống bản quyền'),
          hasMilitaryAcademyStory: cardText.includes('Học viện Kỹ thuật Quân sự'),
          dynamicViewpointChangesByStance:
            vpAgree !== vpDisagree &&
            vpAgree.includes('17 năm thay cha') &&
            vpDisagree.includes('lãng mạn hóa'),
        }),
      );
    },
  );

  // OP-UI-04
  await runCase(
    'OP-UI-04',
    'Responsive Mobile (390x844) không tràn ngang, nút bấm rõ ràng cho người yếu công nghệ',
    { viewport: '390x844' },
    'Chromium mobile viewport measurement',
    async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByTestId('opinion-tab-paste').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(out, 'mobile.png'), fullPage: false });

      const metrics = await page.evaluate(() => ({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        noHorizontalOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
        ctaVisible: Boolean(
          Array.from(document.querySelectorAll('button')).find((b) =>
            /Phân tích & Viết theo quan điểm của tôi/i.test(b.textContent || ''),
          ),
        ),
      }));

      await step(
        'Không tràn ngang trên màn hình 390px và nút hành động chính hiển thị rõ',
        { width: metrics.innerWidth, scrollWidth: metrics.scrollWidth },
        { noHorizontalOverflow: true, ctaVisible: true },
        async () => ({
          noHorizontalOverflow: metrics.noHorizontalOverflow,
          ctaVisible: metrics.ctaVisible,
        }),
      );
      await page.setViewportSize({ width: 1440, height: 920 });
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        document.querySelectorAll('main, [class*="overflow-y-auto"]').forEach((el) => {
          el.scrollTop = 0;
        });
      });
      await page.mouse.move(1200, 10);
      await page.waitForTimeout(200);
    },
  );

  // OP-UI-05
  await runCase(
    'OP-UI-05',
    'Cách ly hoàn toàn: Không làm ảnh hưởng tab Chủ đề thương hiệu và các tab khác của Content Studio',
    { checkTabs: ['topic', 'ad', 'library'] },
    'Cross-tab isolation & zero-regression check',
    async () => {
      const brandTab = page.getByRole('tab', { name: 'Chủ đề thương hiệu' });
      await brandTab.scrollIntoViewIfNeeded();
      await brandTab.click();
      const hasBrandStep1 = await page
        .getByText('1. Chọn nhóm chủ đề', { exact: false })
        .isVisible();
      const hasBrandGenerateBtn = await page
        .getByRole('button', { name: 'Tạo bài viết', exact: true })
        .isVisible();

      await page.goto(`${origin}/content?tab=create&section=ad`, {
        waitUntil: 'domcontentloaded',
      });
      await page.waitForTimeout(600);
      const adPageLoaded = await page.evaluate(
        () => document.body.innerText.includes('Content Studio'),
      );

      await step(
        'Tab Chủ đề thương hiệu, tab Content quảng cáo giữ nguyên trạng thái hoạt động, 0 pageerror, 0 request ghi trái phép',
        { checkedRoutes: ['/content?tab=create&section=personal', '/content?tab=create&section=ad'] },
        {
          hasBrandStep1: true,
          hasBrandGenerateBtn: true,
          adPageLoaded: true,
          pageErrors: [],
          blockedWrites: [],
        },
        async () => ({
          hasBrandStep1,
          hasBrandGenerateBtn,
          adPageLoaded,
          pageErrors,
          blockedWrites,
        }),
      );
    },
  );
};
