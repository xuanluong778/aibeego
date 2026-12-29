import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { BadRequestException } = createRequire('/workspace/apps/api/package.json')('@nestjs/common');
import {
  detectSingleUrlInText,
  extractCleanArticleFromHtml,
} from '../../../apps/api/src/content-marketing/opinion-article-extractor.util';
import {
  __test as videoTest,
} from '../../../apps/api/src/content-marketing/opinion-video-story.util';
import {
  buildTransformativeContextForPrompt,
  evaluateOriginalityAgainstSource,
  evaluatePairOriginality,
} from '../../../apps/api/src/content-marketing/opinion-originality.util';
import {
  __test as analyzeTest,
} from '../../../apps/api/src/content-marketing/opinion-analyze.logic';
import {
  __test as genTest,
  FORBIDDEN_OUTLINE_STRINGS,
  generateOpinionPair,
  rewriteOpinionPair,
} from '../../../apps/api/src/content-marketing/opinion-generate.logic';
import { ContentMarketingService } from '../../../apps/api/src/content-marketing/content-marketing.service';

type EventPayload = Record<string, unknown>;

function emit(ev: EventPayload) {
  process.stdout.write('OP_EVENT ' + JSON.stringify(ev) + '\n');
}

async function runCase(
  id: string,
  title: string,
  input: unknown,
  fn: (check: (aTitle: string, aInput: unknown, expected: unknown, actual: unknown) => void) => Promise<void>,
) {
  emit({
    type: 'case-start',
    id,
    title,
    input,
    layer: 'Isolated container (--network none), real TypeScript logic & deterministic mock LLM',
  });
  try {
    const check = (aTitle: string, aInput: unknown, expected: unknown, actual: unknown) => {
      try {
        assert.deepEqual(actual, expected);
        emit({ type: 'assertion', caseId: id, title: aTitle, input: aInput, expected, actual, status: 'PASS' });
      } catch (err) {
        emit({ type: 'assertion', caseId: id, title: aTitle, input: aInput, expected, actual, status: 'FAILED' });
        throw err;
      }
    };
    await fn(check);
    emit({ type: 'case-end', caseId: id, status: 'PASS' });
  } catch (err) {
    emit({
      type: 'case-end',
      caseId: id,
      status: 'FAILED',
      error: err instanceof Error ? err.stack || err.message : String(err),
    });
    throw err;
  }
}

const BROTHER_STORY =
  'Ba mẹ mất sớm, người anh nghỉ học gồng gánh nuôi em ăn học suốt nhiều năm. Đến ngày em đậu đại học và tốt nghiệp Học viện Kỹ thuật Quân sự trong màu áo lính, người anh đứng dưới sân trường nhìn em rồi bật khóc nức nở.';

async function main() {
  // OP-LOG-01
  await runCase(
    'OP-LOG-01',
    'Bóc tách nội dung sạch từ HTML báo điện tử & phát hiện URL dán trực tiếp',
    { urlSample: 'https://vnexpress.net/demo-story.html' },
    async (check) => {
      const sampleHtml = `<!doctype html><html><head>
        <meta property="og:title" content="Người anh bật khóc ngày em trai tốt nghiệp Học viện Kỹ thuật Quân sự" />
        <meta property="og:description" content="Mồ côi cha mẹ từ sớm, người anh tần tảo nuôi em ăn học thành sĩ quan kỹ thuật." />
      </head><body>
        <nav><p>Trang chủ Thời sự Giải trí Quảng cáo liên hệ</p></nav>
        <article class="fck_detail">
          <p>Ba mẹ mất sớm sau một biến cố, người anh cả quyết định gác lại việc học để đi làm nuôi em trai tiếp tục đến trường.</p>
          <p>Trong buổi lễ tốt nghiệp Học viện Kỹ thuật Quân sự, nhìn em trai đĩnh đạc trong bộ quân phục mới, người anh đứng lặng dưới sân trường rồi bật khóc nức nở.</p>
          <p>Xem thêm: Tin liên quan hôm nay</p>
        </article>
        <footer><p>Bản quyền thuộc tòa soạn báo điện tử 2026</p></footer>
      </body></html>`;

      const extracted = extractCleanArticleFromHtml(sampleHtml);
      check(
        'Trích xuất đúng tiêu đề, nội dung cốt truyện và loại bỏ menu/quảng cáo/tin liên quan',
        { htmlLength: sampleHtml.length },
        {
          title: 'Người anh bật khóc ngày em trai tốt nghiệp Học viện Kỹ thuật Quân sự',
          hasAcademy: true,
          hasBrotherCry: true,
          hasNavNoise: false,
          hasRelatedNoise: false,
          siteType: 'article',
        },
        {
          title: extracted.title,
          hasAcademy: extracted.content.includes('Học viện Kỹ thuật Quân sự'),
          hasBrotherCry: extracted.content.includes('bật khóc'),
          hasNavNoise: extracted.content.includes('Giải trí Quảng cáo'),
          hasRelatedNoise: extracted.content.includes('Xem thêm: Tin liên quan'),
          siteType: extracted.siteType,
        },
      );

      check(
        'Nhận diện đúng URL đơn lẻ khi người dùng dán nhầm vào ô nội dung',
        { urlText: 'https://vnexpress.net/demo-story.html', normalStory: BROTHER_STORY },
        {
          detectedUrl: 'https://vnexpress.net/demo-story.html',
          normalStoryUrl: null,
        },
        {
          detectedUrl: detectSingleUrlInText('  https://vnexpress.net/demo-story.html  '),
          normalStoryUrl: detectSingleUrlInText(BROTHER_STORY),
        },
      );
    },
  );

  // OP-LOG-02
  await runCase(
    'OP-LOG-02',
    'Phân loại bản chất câu chuyện (storyArchetype) nhân văn vs. tranh chấp scandal',
    { humanistic: BROTHER_STORY },
    async (check) => {
      const humanArchetype = analyzeTest.detectStoryArchetypeHeuristic(BROTHER_STORY);
      const scandalArchetype = analyzeTest.detectStoryArchetypeHeuristic(
        'Nhân vật A bị tố lừa đảo tiền từ thiện và đang vướng cáo buộc gian lận tài chính.',
      );

      const humanPost = await generateOpinionPair({
        sourceText: BROTHER_STORY,
        stance: 'agree',
        pronoun: 'toi_cac_ban',
        writingStyle: 'expert',
      });

      const scandalPost = await generateOpinionPair({
        sourceText: 'Nhân vật A bị tố gian lận hợp đồng.',
        unverifiedClaims: ['Có ý kiến tố nhân vật A cố tình gian lận hợp đồng'],
        stance: 'neutral',
        pronoun: 'toi_cac_ban',
        writingStyle: 'expert',
      });

      check(
        'Chuyện nhân văn không bị gắn nhãn lưu ý scandal, tin cáo buộc chưa kiểm chứng giữ nguyên hàng rào an toàn',
        { humanArchetype, scandalArchetype },
        {
          humanArchetype: 'humanistic',
          scandalArchetype: 'controversial',
          humanHasScandalDisclaimer: false,
          scandalHasDisclaimer: true,
        },
        {
          humanArchetype,
          scandalArchetype,
          humanHasScandalDisclaimer: /theo thông tin đang được chia sẻ|chưa đủ dữ kiện để kết luận/i.test(
            humanPost.facebookPost,
          ),
          scandalHasDisclaimer: /theo thông tin đang được chia sẻ|chưa đủ dữ kiện để kết luận/i.test(
            scandalPost.facebookPost,
          ),
        },
      );
    },
  );

  // OP-LOG-03
  await runCase(
    'OP-LOG-03',
    'Lập luận Chính kiến 3 nhánh (agree / disagree / neutral) giữ trọn chi tiết gốc và cấu hình LLM an toàn',
    { story: BROTHER_STORY, writingStyle: 'expert', pronoun: 'toi_cac_ban' },
    async (check) => {
      const capturedCalls: Array<{
        prompt: string;
        timeoutMs?: number;
        responseFormat?: string;
      }> = [];

      const mockOpenAi = {
        isConfigured: () => true,
        chatCompletion: async (params: {
          messages: Array<{ content: string }>;
          timeoutMs?: number;
          responseFormat?: string;
        }) => {
          const prompt = params.messages[0]?.content || '';
          capturedCalls.push({
            prompt,
            timeoutMs: params.timeoutMs,
            responseFormat: params.responseFormat,
          });
          const isDisagree = prompt.includes('KHÔNG ĐỒNG Ý / PHẢN BIỆN GÓC NHÌN BỀ NỔI');
          const isNeutral = prompt.includes('TRUNG LẬP / GÓC NHÌN ĐA CHIỀU');
          const body = isDisagree
            ? 'Đọc chuyện người anh bật khóc ngày em trai tốt nghiệp Học viện Kỹ thuật Quân sự sau biến cố ba mẹ mất sớm, tôi không đồng tình với cách đám đông dễ dàng lãng mạn hóa sự hy sinh mà quên mất tuổi trẻ thiệt thòi của người anh. Các bạn nghĩ sao?'
            : isNeutral
              ? 'Khoảnh khắc người anh bật khóc dưới sân trường Học viện Kỹ thuật Quân sự của người em mồ côi cha mẹ sớm cần được nhìn từ cả hai chiều: vẻ đẹp nghị lực đã qua và bài toán tự lập phía trước của hai anh em. Các bạn suy ngẫm chiều nào nhiều hơn?'
              : 'Giọt nước mắt người anh trong lễ tốt nghiệp Học viện Kỹ thuật Quân sự của em trai mồ côi ba mẹ từ sớm là định nghĩa đắt giá nhất về trách nhiệm và bản lĩnh. Các bạn trân trọng chi tiết nào nhất?';
          return JSON.stringify({
            facebookPost: body,
            videoScript: body,
            videoHook: 'Khoảnh khắc người anh bật khóc dưới sân trường quân đội.',
            warnings: [],
          });
        },
      };

      const resAgree = await generateOpinionPair(
        { sourceText: BROTHER_STORY, stance: 'agree', pronoun: 'toi_cac_ban', writingStyle: 'expert' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockOpenAi as any,
      );
      const resDisagree = await generateOpinionPair(
        { sourceText: BROTHER_STORY, stance: 'disagree', pronoun: 'toi_cac_ban', writingStyle: 'expert' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockOpenAi as any,
      );
      const resNeutral = await generateOpinionPair(
        { sourceText: BROTHER_STORY, stance: 'neutral', pronoun: 'toi_cac_ban', writingStyle: 'expert' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockOpenAi as any,
      );

      check(
        'Prompt gửi LLM giữ nguyên chi tiết Học viện Kỹ thuật Quân sự, bật json_object & timeout 65s, phân nhánh đúng 3 lập trường',
        { calls: capturedCalls.length },
        {
          callCount: 3,
          allHaveTimeout65s: true,
          allHaveJsonFormat: true,
          allKeepStoryAnchor: true,
          disagreeUsesHumanisticCounterAngle: true,
          allCleanForbiddenLabels: true,
          threeDistinctOutputs: true,
        },
        {
          callCount: capturedCalls.length,
          allHaveTimeout65s: capturedCalls.every((c) => c.timeoutMs === 65_000),
          allHaveJsonFormat: capturedCalls.every((c) => c.responseFormat === 'json_object'),
          allKeepStoryAnchor: capturedCalls.every(
            (c) =>
              c.prompt.includes('Học viện Kỹ thuật Quân sự') &&
              c.prompt.includes('Ba mẹ mất sớm'),
          ),
          disagreeUsesHumanisticCounterAngle: capturedCalls[1]!.prompt.includes(
            'TUYỆT ĐỐI KHÔNG phản bác vô cảm tình thương',
          ),
          allCleanForbiddenLabels: [resAgree, resDisagree, resNeutral].every(
            (r) =>
              !FORBIDDEN_OUTLINE_STRINGS.some((b) => r.facebookPost.includes(b)) &&
              r.source === 'ai',
          ),
          threeDistinctOutputs:
            new Set([resAgree.facebookPost, resDisagree.facebookPost, resNeutral.facebookPost])
              .size === 3,
        },
      );
    },
  );

  // OP-LOG-04
  await runCase(
    'OP-LOG-04',
    'Tuân thủ 6 cặp Xưng hô & 5 Phong cách văn phong',
    {
      pronouns: ['toi_cac_ban', 'minh_moi_nguoi', 'anh_em', 'chi_em', 'co_chu_anh_chi', 'tao_may'],
      styles: ['expert', 'emotional', 'sharp', 'casual', 'inspirational'],
    },
    async (check) => {
      const pronounChecks = [
        { code: 'toi_cac_ban', self: 'Tôi', aud: 'các bạn' },
        { code: 'minh_moi_nguoi', self: 'Mình', aud: 'mọi người' },
        { code: 'anh_em', self: 'Anh', aud: 'anh em' },
        { code: 'chi_em', self: 'Chị', aud: 'các em' },
        { code: 'co_chu_anh_chi', self: 'Em', aud: 'cô chú, anh chị' },
        { code: 'tao_may', self: 'Tao', aud: 'mày' },
      ];

      const matchedPronouns = pronounChecks.every((item) => {
        const prompt = genTest.buildGeneratePrompt({
          sourceText: BROTHER_STORY,
          stance: 'agree',
          pronoun: item.code,
          writingStyle: 'expert',
        });
        return (
          prompt.includes(`Người viết tự xưng: "${item.self}"`) &&
          prompt.includes(`gọi độc giả là: "${item.aud}"`)
        );
      });

      const styles = ['expert', 'emotional', 'sharp', 'casual', 'inspirational'] as const;
      const styleResults = await Promise.all(
        styles.map((st) =>
          generateOpinionPair({
            sourceText: BROTHER_STORY,
            stance: 'agree',
            pronoun: 'minh_moi_nguoi',
            writingStyle: st,
          }),
        ),
      );

      check(
        'Tất cả 6 cặp xưng hô & 5 phong cách văn phong sinh bài hợp lệ, kịch bản video có dấu / ngắt hơi',
        { count: styleResults.length },
        {
          matchedPronouns: true,
          allPostsNonEmpty: true,
          allScriptsHaveBreathMark: true,
          distinctIntrosAcross5Styles: 5,
        },
        {
          matchedPronouns,
          allPostsNonEmpty: styleResults.every((r) => r.facebookPost.length > 120),
          allScriptsHaveBreathMark: styleResults.every((r) => r.videoScript.includes('/')),
          distinctIntrosAcross5Styles: new Set(
            styleResults.map((r) => r.facebookPost.split('\n')[0]),
          ).size,
        },
      );
    },
  );

  // OP-LOG-05
  await runCase(
    'OP-LOG-05',
    'Tinh chỉnh nhanh 1 chạm với các chế độ mới (more_expert, more_emotional, more_sharp)',
    { modes: ['more_expert', 'more_emotional', 'more_sharp'] },
    async (check) => {
      const seed = await generateOpinionPair({
        sourceText: BROTHER_STORY,
        stance: 'agree',
        pronoun: 'toi_cac_ban',
        writingStyle: 'casual',
      });

      const modes = ['more_expert', 'more_emotional', 'more_sharp'] as const;
      const outputs = await Promise.all(
        modes.map((m) =>
          rewriteOpinionPair({
            sourceText: BROTHER_STORY,
            stance: 'agree',
            pronoun: 'toi_cac_ban',
            writingStyle: 'casual',
            rewriteMode: m,
            facebookPost: seed.facebookPost,
            videoScript: seed.videoScript,
            videoHook: seed.videoHook,
          }),
        ),
      );

      check(
        '3 chế độ tinh chỉnh mới trả về bài viết hợp lệ và đúng mã rewriteMode',
        { modes },
        {
          modesReturned: ['more_expert', 'more_emotional', 'more_sharp'],
          allValidLength: true,
          noForbiddenLabels: true,
        },
        {
          modesReturned: outputs.map((o) => o.rewriteMode),
          allValidLength: outputs.every((o) => o.facebookPost.length > 100 && o.videoScript.includes('/')),
          noForbiddenLabels: outputs.every((o) => genTest.assertNoForbiddenLabels(o.facebookPost)),
        },
      );
    },
  );

  // OP-LOG-06
  await runCase(
    'OP-LOG-06',
    'Luồng 1-Click URL trong ContentMarketingService.generateOpinion chặn trang khóa riêng tư bằng hướng dẫn tiếng Việt thân thiện',
    { lockedUrl: 'https://www.facebook.com/LockedPage/posts/999999' },
    async (check) => {
      const mockOpenAi = { isConfigured: () => false, getDefaultModel: () => 'deepseek-chat' };
      const mockPrisma = { autoPostFacebookPage: { findMany: async () => [] } };
      const mockConfig = { get: () => '' };
      const svc = new ContentMarketingService(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockOpenAi as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockPrisma as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockConfig as any,
      );

      let caughtError: unknown = null;
      try {
        await svc.generateOpinion(
          {
            sourceUrl: 'https://www.facebook.com/LockedPage/posts/999999',
            stance: 'agree',
            writingStyle: 'expert',
          },
          'u-test',
          'org-test',
        );
      } catch (err) {
        caughtError = err;
      }

      const isBadReq = caughtError instanceof BadRequestException;
      const msg = caughtError instanceof Error ? caughtError.message : '';

      check(
        'Trả BadRequestException kèm hướng dẫn dán thủ công khi URL bị khóa và chưa có sourceText',
        { url: 'https://www.facebook.com/LockedPage/posts/999999' },
        {
          isBadRequestException: true,
          guidesManualPaste: true,
        },
        {
          isBadRequestException: isBadReq,
          guidesManualPaste: /dán|thủ công|PERMISSION|Fanpage/i.test(msg),
        },
      );
    },
  );

  // OP-LOG-07
  await runCase(
    'OP-LOG-07',
    'Bộ giải mã Video đa phương thức: Nhận diện link Reel/TikTok/Shorts, bóc luồng MP4 Facebook, lọc nhiễu Whisper & hợp nhất lời kể + chữ trên hình',
    {
      reelUrl: 'https://www.facebook.com/reel/4547555095495842',
    },
    async (check) => {
      const urlDetection = {
        fbReel: videoTest.isLikelyVideoStoryUrl('https://www.facebook.com/reel/4547555095495842'),
        fbWatch: videoTest.isLikelyVideoStoryUrl('https://fb.watch/xYz123/'),
        tiktok: videoTest.isLikelyVideoStoryUrl('https://www.tiktok.com/@creator/video/7400001'),
        ytShorts: videoTest.isLikelyVideoStoryUrl('https://www.youtube.com/shorts/abcDEF123'),
        newsArticle: videoTest.isLikelyVideoStoryUrl('https://vnexpress.net/demo-story.html'),
        fbTextPost: videoTest.isLikelyVideoStoryUrl('https://www.facebook.com/SomePage/posts/12345'),
      };

      const mockReelHtml = `<!doctype html><html><head>
        <title>Facebook</title>
        <meta property="og:title" content="(1) Facebook" />
        <meta property="og:description" content="120K views · Niềm tự hào từ mảnh đất Gia Lai #Traitim77" />
      </head><body>
        <script type="application/json">
          {"browser_native_hd_url":"https:\\/\\/video.fsgn2-1.fna.fbcdn.net\\/hd_clip.mp4?efg=1\\u0026oe=99","browser_native_sd_url":"https:\\/\\/video.fsgn2-1.fna.fbcdn.net\\/sd_clip.mp4?efg=1\\u0026oe=99"}
        </script>
      </body></html>`;

      const parsedReel = videoTest.extractFacebookVideoCandidatesFromHtml(mockReelHtml);
      const cleanedWhisper = videoTest.sanitizeWhisperTranscript(
        'Ba mất năm 2009 do tai nạn lao động, mẹ mất năm 2014 vì ung thư. Anh cả Nguyễn Ngọc Nhất Thương 17 năm thay cha, 12 năm thay mẹ nuôi em út Nguyễn Ngọc Thạch đậu thủ khoa Học viện Kỹ thuật Quân sự. Hãy subscribe cho kênh Ghiền Mì Gõ Để không bỏ lỡ những video hấp dẫn.',
      );

      const narrative = videoTest.assembleVideoStoryNarrative({
        title: parsedReel.title,
        caption: parsedReel.caption,
        onScreenText:
          'Suốt 17 năm thay cha, 12 năm thay mẹ chăm lo các em, ngày em út nhận bằng thủ khoa khóa 57 Học viện Kỹ thuật Quân sự, anh nghẹn ngào rơi nước mắt.',
        transcript: cleanedWhisper,
        visualContext:
          'Người anh cả rám nắng từ Gia Lai ra Hà Nội ôm chầm lấy em trai trong bộ quân phục Trung úy tại lễ tốt nghiệp.',
      });

      check(
        'Nhận diện chuẩn URL video, ưu tiên luồng SD MP4, loại bỏ tiêu đề rác "Facebook", lọc câu ảo giác Whisper và gộp trọn vẹn câu chuyện video',
        { candidateCount: parsedReel.mediaUrls.length },
        {
          urlDetection: {
            fbReel: true,
            fbWatch: true,
            tiktok: true,
            ytShorts: true,
            newsArticle: false,
            fbTextPost: false,
          },
          sdPrioritizedFirst: 'https://video.fsgn2-1.fna.fbcdn.net/sd_clip.mp4?efg=1&oe=99',
          titleStrippedFacebookNoise: undefined,
          cleanCaption: 'Niềm tự hào từ mảnh đất Gia Lai #Traitim77',
          whisperHallucinationRemoved: false,
          narrativeHas17Years: true,
          narrativeHasMilitaryAcademy: true,
          narrativeHasBrothersNames: true,
        },
        {
          urlDetection,
          sdPrioritizedFirst: parsedReel.mediaUrls[0],
          titleStrippedFacebookNoise: parsedReel.title,
          cleanCaption: parsedReel.caption,
          whisperHallucinationRemoved: /ghiền mì gõ/i.test(cleanedWhisper),
          narrativeHas17Years: narrative.includes('17 năm thay cha, 12 năm thay mẹ'),
          narrativeHasMilitaryAcademy: narrative.includes('Học viện Kỹ thuật Quân sự'),
          narrativeHasBrothersNames:
            narrative.includes('Nguyễn Ngọc Nhất Thương') && narrative.includes('Nguyễn Ngọc Thạch'),
        },
      );
    },
  );

  // OP-LOG-08
  await runCase(
    'OP-LOG-08',
    'Triệt tiêu lỗi bịa tranh cãi dư luận giả & Tự động phân tích lại Video khi sourceText chỉ có caption ngắn (<45 từ)',
    {
      reelUrl: 'https://www.facebook.com/reel/4547555095495842',
      staleShortCaption: 'Facebook\n\nNiềm tự hào từ mảnh đất Gia Lai #Traitim77',
    },
    async (check) => {
      const shortCaptionAnalysis = analyzeTest.templateOpinionAnalyze(
        'Niềm tự hào từ mảnh đất Gia Lai #Traitim77',
      );
      const humanAnalysis = analyzeTest.templateOpinionAnalyze(BROTHER_STORY);

      const promptWithPoisonedDebate = genTest.buildGeneratePrompt({
        sourceText: BROTHER_STORY,
        debateIssue:
          'Công chúng đang bất đồng về cách đánh giá đúng–sai và trách nhiệm liên quan sự việc (chưa kết luận).',
        stance: 'agree',
        pronoun: 'toi_cac_ban',
        writingStyle: 'expert',
      });

      let analyzeCalledWithUrl = '';
      let generatedPromptStory = '';

      const mockOpenAi = {
        isConfigured: () => true,
        getDefaultModel: () => 'deepseek-chat',
        chatCompletion: async (params: { messages: Array<{ content: string }> }) => {
          const p = params.messages[0]?.content || '';
          generatedPromptStory = p;
          return JSON.stringify({
            facebookPost:
              'Xem đoạn video về anh cả Nguyễn Ngọc Nhất Thương từ Gia Lai ra Hà Nội bật khóc ngày em út Nguyễn Ngọc Thạch tốt nghiệp thủ khoa Học viện Kỹ thuật Quân sự sau 17 năm thay cha, 12 năm thay mẹ, quan điểm cá nhân của tôi rất rõ ràng: đây là đỉnh cao của trách nhiệm gia đình và sự báo đáp bằng bản lĩnh.',
            videoScript:
              'Xem đoạn video hai anh em ở Gia Lai tại lễ tốt nghiệp Học viện Kỹ thuật Quân sự, / quan điểm của tôi rất rõ ràng.',
            videoHook: '17 năm thay cha, 12 năm thay mẹ và giọt nước mắt ngày em thành thủ khoa.',
            warnings: [],
          });
        },
      };
      const mockPrisma = { autoPostFacebookPage: { findMany: async () => [] } };
      const mockConfig = { get: () => '' };
      const svc = new ContentMarketingService(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockOpenAi as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockPrisma as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockConfig as any,
      );

      svc.analyzeOpinion = async (dto) => {
        analyzeCalledWithUrl = dto.sourceUrl || '';
        return {
          sourceSummary:
            'Ba mất năm 2009, mẹ mất năm 2014, anh cả Nguyễn Ngọc Nhất Thương ở Gia Lai suốt 17 năm thay cha, 12 năm thay mẹ nuôi em út Nguyễn Ngọc Thạch tốt nghiệp thủ khoa Học viện Kỹ thuật Quân sự.',
          sourceTitle: '17 năm thay cha, 12 năm thay mẹ nuôi em thành thủ khoa Học viện Kỹ thuật Quân sự',
          storyArchetype: 'humanistic',
          confirmedFacts: [
            'Anh cả Nguyễn Ngọc Nhất Thương 17 năm thay cha, 12 năm thay mẹ',
            'Em út Nguyễn Ngọc Thạch tốt nghiệp thủ khoa Học viện Kỹ thuật Quân sự',
          ],
          unverifiedClaims: [],
          mainControversy: 'Giá trị của sự hy sinh thầm lặng và sự báo đáp bằng bản lĩnh trưởng thành.',
          suggestedAngles: ['Tình nghĩa anh em', 'Nghị lực vượt khó', 'Trách nhiệm gia đình'],
          suggestedViewpoints: {
            agree:
              'Trân trọng sâu sắc 17 năm gánh vác của người anh và tấm bằng thủ khoa quân đội của người em.',
            disagree:
              'Đừng chỉ lãng mạn hóa kết quả mà quên đi tuổi thanh xuân gồng gánh đơn độc của người anh.',
            neutral:
              'Nhìn nhận cả vẻ đẹp nghị lực đã qua lẫn hành trình cởi bỏ áp lực cho hai anh em phía trước.',
          },
          missingInformation: [],
          warnings: [],
          extractedText:
            'Nội dung chữ/tiêu đề xuất hiện trong video: Suốt 17 năm thay cha, 12 năm thay mẹ chăm lo các em.\n\nLời kể & nội dung nói trong video: Anh cả Nguyễn Ngọc Nhất Thương quê Gia Lai nuôi em út Nguyễn Ngọc Thạch đậu thủ khoa khóa 57 Học viện Kỹ thuật Quân sự, nhận quân hàm Trung úy.',
          sourceType: 'video_analyzed',
          videoAnalyzed: true,
          insufficientData: false,
          analysisSource: 'ai',
        };
      };

      const oneClickResult = await svc.generateOpinion(
        {
          sourceUrl: 'https://www.facebook.com/reel/4547555095495842',
          sourceText: 'Facebook\n\nNiềm tự hào từ mảnh đất Gia Lai #Traitim77',
          stance: 'agree',
          pronoun: 'toi_cac_ban',
          writingStyle: 'expert',
        },
        'u-test',
        'org-test',
      );

      check(
        'Không gán câu tranh cãi giả cho bài không phải scandal, tự lọc bỏ debateIssue cũ bị nhiễm, và 1-Click tự bóc tách lại toàn bộ video thay thế caption 10 từ',
        { analyzeCalledWithUrl },
        {
          shortCaptionNoFakeDispute: false,
          humanStoryNoFakeDispute: false,
          poisonedDebateScrubbedFromPrompt: false,
          promptEnforcesFirstPersonConviction: true,
          reAnalyzedFullVideoUrl: 'https://www.facebook.com/reel/4547555095495842',
          promptReceivedFullVideoTranscript: true,
          metaReturnedVideoAnalyzed: true,
          metaHas3SuggestedViewpoints: true,
        },
        {
          shortCaptionNoFakeDispute: /bất đồng về cách đánh giá đúng–sai/i.test(
            shortCaptionAnalysis.mainControversy,
          ),
          humanStoryNoFakeDispute: /bất đồng về cách đánh giá đúng–sai/i.test(
            humanAnalysis.mainControversy,
          ),
          poisonedDebateScrubbedFromPrompt: promptWithPoisonedDebate.includes(
            'Công chúng đang bất đồng về cách đánh giá đúng–sai',
          ),
          promptEnforcesFirstPersonConviction: promptWithPoisonedDebate.includes(
            'QUAN ĐIỂM CÁ NHÂN CỦA "TÔI"',
          ),
          reAnalyzedFullVideoUrl: analyzeCalledWithUrl,
          promptReceivedFullVideoTranscript:
            generatedPromptStory.includes('Nguyễn Ngọc Nhất Thương') &&
            generatedPromptStory.includes('Học viện Kỹ thuật Quân sự'),
          metaReturnedVideoAnalyzed: oneClickResult.meta?.videoAnalyzed,
          metaHas3SuggestedViewpoints: Boolean(
            oneClickResult.meta?.suggestedViewpoints?.agree &&
              oneClickResult.meta?.suggestedViewpoints?.disagree &&
              oneClickResult.meta?.suggestedViewpoints?.neutral,
          ),
        },
      );
    },
  );

  // OP-LOG-09
  await runCase(
    'OP-LOG-09',
    'Chống đánh bản quyền / Reup 100%: Không đưa nguyên transcript video vào prompt, phát hiện N-gram trùng lặp & tự động viết lại góc nhìn độc bản',
    {
      sourceType: 'video_analyzed',
      shingleLen: 7,
      maxAllowedVerbatimSyllables: 11,
    },
    async (check) => {
      const FULL_VIDEO_TRANSCRIPT = `Nội dung chữ/tiêu đề xuất hiện trong video: Suốt 17 năm thay cha, 12 năm thay mẹ chăm lo các em, ngày em út nhận bằng thủ khoa, anh nghẹn ngào rơi nước mắt vì quá hạnh phúc.

Lời kể & nội dung nói trong video: Câu chuyện ấy là của Nguyễn Ngọc Thạch, 23 tuổi, quê Gia Lai. Thạch sinh ra trong gia đình có 5 anh chị em nhưng tuổi thơ của cậu sớm phải chịu nhiều mất mát. Năm 2009 người cha không may ra đi sau một tai nạn lao động, đến năm 2014 mẹ cũng ra đi sau thời gian chống chọi bệnh tật. Khi ông bà nội ngoại đều không còn, người anh cả Nguyễn Ngọc Nhất Thương trở thành chỗ dựa duy nhất thay cha mẹ chăm lo cho các em. Khi ấy anh Thương mới 20 tuổi, ở cái tuổi mà nhiều người vẫn còn đang học hành vui chơi và nghĩ về tương lai của riêng mình, anh đã phải gánh vác trách nhiệm của cả gia đình. Ai thuê gì anh làm nấy, từ nghề mộc đến làm nông, chỉ mong có tiền lo cho em tiếp tục đến trường. Không chỉ chăm lo cho Thạch, anh còn đỡ đần người em gái đang một mình nuôi hai con nhỏ. Tấm bằng thủ khoa hôm nay không chỉ là thành quả của riêng mình mà còn là món quà dành cho người anh đã thay cha mẹ nuôi nấng chở che suốt tuổi thơ.`;

      const DISTILLED_SUMMARY =
        'Tình huống thực tế về một người anh cả ở Tây Nguyên chấp nhận lùi lại phía sau gần hai thập kỷ sau biến cố gia đình để nâng đỡ em út chạm tới danh hiệu cao nhất tại trường kỹ thuật quân đội.';

      // 1) Prompt separation check: raw verbatim lines MUST NOT enter thematicContext
      const ctx = buildTransformativeContextForPrompt({
        rawSourceText: FULL_VIDEO_TRANSCRIPT,
        sourceSummary: DISTILLED_SUMMARY,
      });

      // 2) Plagiarized / reup draft vs. Transformative commentary draft
      const copiedDraft =
        'Nguyễn Ngọc Thạch, 23 tuổi, quê Gia Lai, sinh ra trong gia đình có 5 anh chị em. Ở cái tuổi mà nhiều người vẫn còn đang học hành vui chơi và nghĩ về tương lai của riêng mình, anh Thương nhận mọi việc từ nghề mộc đến làm nông, chỉ mong có tiền lo cho em tiếp tục đến trường.';
      const transformativeDraft =
        'Giữa một xã hội ngày càng đề cao tự do cá nhân, cách một người trẻ tự nguyện đứng làm trụ cột suốt gần hai thập kỷ để đổi lấy tương lai vững chắc cho em mình đặt ra cho tôi một suy ngẫm rất sâu về chữ trách nhiệm. Giá trị lớn nhất ở đây không nằm ở danh hiệu trên bục vinh danh, mà nằm ở sự đồng điệu âm thầm giữa người trao điểm tựa và người biến lòng biết ơn thành kỷ luật tự thân. Các bạn nhìn nhận thế nào về sức mạnh của sự nâng đỡ thầm lặng trong gia đình?';

      const copiedEval = evaluateOriginalityAgainstSource(copiedDraft, FULL_VIDEO_TRANSCRIPT);
      const cleanEval = evaluateOriginalityAgainstSource(
        transformativeDraft,
        FULL_VIDEO_TRANSCRIPT,
      );

      // 3) Auto-repair loop inside generateOpinionPair when first LLM attempt leaks verbatim video lines
      let llmCalls = 0;
      const mockLeakyThenCleanOpenAi = {
        isConfigured: () => true,
        chatCompletion: async (params: { messages: Array<{ content: string }> }) => {
          llmCalls += 1;
          const p = params.messages[0]?.content || '';
          if (llmCalls === 1) {
            return JSON.stringify({
              facebookPost: copiedDraft,
              videoScript:
                'Ở cái tuổi mà nhiều người vẫn còn đang học hành vui chơi và nghĩ về tương lai của riêng mình / anh đã phải gánh vác trách nhiệm của cả gia đình.',
              videoHook: 'Suốt 17 năm thay cha, 12 năm thay mẹ chăm lo các em.',
              warnings: [],
            });
          }
          // Second call MUST be the anti-copyright repair prompt
          assert.ok(p.includes('CẢNH BÁO BẢN QUYỀN'));
          return JSON.stringify({
            facebookPost: transformativeDraft,
            videoScript:
              'Giữa một xã hội đề cao cái tôi cá nhân, / việc một người chọn đứng làm điểm tựa suốt gần hai thập kỷ để nâng bước em mình / khiến tôi suy ngẫm rất sâu về bản lĩnh gia đình. / Các bạn nghĩ sao?',
            videoHook:
              'Đằng sau một danh hiệu rực rỡ đôi khi là gần hai mươi năm lặng lẽ của một người không đứng trên sân khấu.',
            warnings: [],
          });
        },
      };

      const repairedRes = await generateOpinionPair(
        {
          sourceText: FULL_VIDEO_TRANSCRIPT,
          sourceSummary: DISTILLED_SUMMARY,
          stance: 'agree',
          pronoun: 'toi_cac_ban',
          writingStyle: 'expert',
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mockLeakyThenCleanOpenAi as any,
      );

      const finalPairEval = evaluatePairOriginality(repairedRes, FULL_VIDEO_TRANSCRIPT);
      const strippedViewCountTitle = videoTest.cleanSocialTitle(
        '6 triệu lượt xem · 179K cảm xúc | Niềm tự hào từ mảnh đất Gia Lai #Traitim77 | Trái tim 77',
      );

      check(
        'Chặn tuyệt đối kịch bản video gốc khỏi prompt viết bài, bắt chính xác bản nháp đạo văn, tự động viết lại đạt chuẩn độc bản >92% và lọc sạch số lượt xem khỏi tiêu đề Facebook',
        {
          copiedScore: copiedEval.score,
          cleanScore: cleanEval.score,
          llmCalls,
        },
        {
          isLongSource: true,
          rawVoiceoverExcludedFromPromptContext: true,
          hasForbiddenSnippetsGuard: true,
          copiedDraftFlaggedUnsafe: false,
          copiedDraftCaughtVerbatimClauses: true,
          transformativeDraftCopyrightSafe: true,
          autoRepairTriggeredTwoCalls: 2,
          finalOutputAutoRewritten: true,
          finalOutputCopyrightSafe: true,
          finalOutputHighOriginality: true,
          strippedViewCountTitle: 'Niềm tự hào từ mảnh đất Gia Lai #Traitim77 | Trái tim 77',
        },
        {
          isLongSource: ctx.isLongSource,
          rawVoiceoverExcludedFromPromptContext:
            !ctx.thematicContext.includes('Ai thuê gì anh làm nấy') &&
            !ctx.thematicContext.includes('sinh ra trong gia đình có 5 anh chị em'),
          hasForbiddenSnippetsGuard: ctx.forbiddenSnippets.length >= 3,
          copiedDraftFlaggedUnsafe: copiedEval.isCopyrightSafe,
          copiedDraftCaughtVerbatimClauses: copiedEval.copiedPhrases.length >= 1,
          transformativeDraftCopyrightSafe: cleanEval.isCopyrightSafe,
          autoRepairTriggeredTwoCalls: llmCalls,
          finalOutputAutoRewritten: repairedRes.meta?.originality?.autoRewritten,
          finalOutputCopyrightSafe: finalPairEval.isCopyrightSafe,
          finalOutputHighOriginality: (repairedRes.meta?.originality?.score ?? 0) >= 92,
          strippedViewCountTitle,
        },
      );
    },
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
