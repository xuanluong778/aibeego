/**
 * POST /content-marketing/opinion/generate
 * POST /content-marketing/opinion/rewrite
 * Deep Personal Opinion Analysis Post + Camera Script — supports 3-step Low-Tech UX
 * (Stance: Agree / Disagree / Neutral, Pronouns, 5 Writing Styles) while staying 100% backward-compatible.
 */
import type { OpenAiService } from '../openai/openai.service';
import type {
  OpinionGenerateDto,
  OpinionRewriteDto,
  OpinionRewriteMode,
} from './dto/content-marketing.dto';
import { detectStoryArchetypeHeuristic } from './opinion-analyze.logic';
import {
  type OriginalityEvaluation,
  buildTransformativeContextForPrompt,
  evaluatePairOriginality,
  stripSourceExtractionMarkers,
  tokenizeVietnamese,
} from './opinion-originality.util';
import {
  SAFETY_PROMPT_BLOCK,
  anonymizeNames,
  extractLikelyNames,
  scanOpinionSafety,
} from './opinion-safety.logic';
import {
  CLIP_LIFE_STRUCTURE,
  CLIP_LIFE_STYLE_HINTS,
  CLIP_LIFE_VOICE_BLOCK,
  LIFE_STORY_STRUCTURE,
  LIFE_STORY_STYLE_HINTS,
  LIFE_STORY_VOICE_BLOCK,
  isClipLifeTheme,
  isLifeStoryTheme,
} from './opinion-topic-themes';

export type OpinionWritingStyleCode = 'expert' | 'emotional' | 'sharp' | 'casual' | 'inspirational';

export type OpinionGenerateResult = {
  facebookPost: string;
  videoScript: string;
  videoHook: string;
  warnings: string[];
  source: 'ai' | 'template';
  rewriteMode?: OpinionRewriteMode;
  safetyRisk?: 'low' | 'medium' | 'high';
  /** Metadata tách riêng — tuyệt đối không chèn vào nội dung bài */
  meta?: {
    themeId?: string;
    subtopic?: string;
    selectedAngle?: string;
    length?: string;
    stance?: string;
    writingStyle?: string;
    pronoun?: string;
    sourceTitle?: string;
    extractedText?: string;
    sourceSummary?: string;
    sourceType?: string;
    videoAnalyzed?: boolean;
    suggestedViewpoints?: {
      agree: string;
      disagree: string;
      neutral: string;
    };
    originality?: OriginalityEvaluation;
  };
};

export const OPINION_REWRITE_MODES = [
  'more_casual',
  'more_natural',
  'more_spoken',
  'less_preachy',
  'more_frank',
  'more_deep',
  'more_expert',
  'more_emotional',
  'more_sharp',
  'shorten',
  'shorten_1min',
  'rewrite_all',
] as const;

/** Chuỗi nhãn dàn ý cấm xuất hiện trong bài */
export const FORBIDDEN_OUTLINE_STRINGS = [
  'Tình huống tôi muốn bàn:',
  'Góc nhìn:',
  'Vấn đề đáng nói:',
  'Bài học cuộc sống:',
  'Kết luận:',
] as const;

const ANGLE_LABEL: Record<string, string> = {
  life: 'Cuộc sống',
  ethics: 'Đạo đức',
  community: 'Trách nhiệm cộng đồng',
  business: 'Kinh doanh',
  celebrity: 'Người nổi tiếng',
  personal_lesson: 'Bài học cá nhân',
};

const PRONOUN: Record<string, { self: string; audience: string }> = {
  toi_cac_ban: { self: 'Tôi', audience: 'các bạn' },
  minh_moi_nguoi: { self: 'Mình', audience: 'mọi người' },
  anh_em: { self: 'Anh', audience: 'anh em' },
  chi_em: { self: 'Chị', audience: 'các em' },
  co_chu_anh_chi: { self: 'Em', audience: 'cô chú, anh chị' },
  tao_may: { self: 'Tao', audience: 'mày' },
};

const LEGACY_PRONOUN: Record<string, { self: string; audience: string }> = {
  toi_cac_ban: { self: 'Tôi', audience: 'các bạn' },
  minh_moi_nguoi: { self: 'Mình', audience: 'mọi người' },
  anh_em: { self: 'Anh', audience: 'anh em' },
  chi_em: { self: 'Chị', audience: 'các em' },
  co_chu_anh_chi: { self: 'Tôi', audience: 'cô chú anh chị' },
  tao_may: { self: 'Tao', audience: 'mày' },
};

const INTENSITY_HINT: Record<string, string> = {
  gentle: 'nhẹ nhàng, không gay gắt',
  deep: 'sâu sắc, có lớp suy nghĩ, không giảng đạo',
  frank: 'thẳng thắn, nói rõ quan điểm',
  emotional: 'xúc động, chân thật, không sến sáo',
  motivational: 'truyền động lực nhẹ, không hô hào sáo',
  strong: 'mạnh, dứt khoát nhưng không xúc phạm',
};

const WRITING_STYLE_PROMPT: Record<OpinionWritingStyleCode, string> = {
  expert: `PHONG CÁCH: PHÂN TÍCH CHUYÊN SÂU & CHUYÊN NGHIỆP (CHUYÊN GIA)
- Tư duy sắc bén, chững chạc, lập luận có chiều sâu tâm lý và xã hội như một chuyên gia / nhà lãnh đạo chia sẻ góc nhìn thương hiệu cá nhân độc lập.
- Cấu trúc mạch văn tự nhiên (TUYỆT ĐỐI KHÔNG ghi tiêu đề mục, KHÔNG thuật lại diễn biến video gốc):
  (1) Mở bài bằng một luận điểm giá trị sắc sảo hoặc một nghịch lý tâm lý – xã hội đáng suy ngẫm của riêng người viết.
  (2) Chỉ lướt nhẹ 1–2 câu gợi nhắc bối cảnh/chủ đề làm điểm tựa, sau đó đi thẳng vào bóc tách bản chất tâm lý con người, hệ giá trị gia đình/xã hội và góc nhìn đời sống sâu rộng hơn hẳn nội dung gốc.
  (3) Khẳng định chính kiến cá nhân rõ ràng, có lý lẽ thuyết phục và chiều sâu trải nghiệm tư duy.
  (4) Kết bài bằng một đúc kết đắt giá mang dấu ấn riêng và câu hỏi gợi mở thảo luận văn minh.
- Câu văn gãy gọn, sang trọng, độc bản 100%; không dùng văn mẫu sáo rỗng.`,
  emotional: `PHONG CÁCH: SÂU LẮNG & CHẠM CẢM XÚC
- Giàu tính nhân văn và sự thấu cảm tinh tế: từ ý tứ gợi mở của câu chuyện, hãy đi sâu vào những suy tư nội tâm, triết lý về tình thân, trách nhiệm và những khoảng lặng đời người dưới góc nhìn riêng của người viết.
- Ngôn từ giàu sức gợi, chân thành, sâu lắng nhưng hoàn toàn khác lối kể và câu chữ của video/bài viết gốc — tuyệt đối không tóm tắt hay kể lại tiểu sử nhân vật.
- Kết bằng một suy ngẫm lắng đọng và câu hỏi khơi gợi sự đồng cảm sâu sắc.`,
  sharp: `PHONG CÁCH: THẲNG THẮN & SẮC SẢO
- Đi thẳng vào luận điểm bình luận cốt lõi ngay từ câu đầu tiên, không vòng vo kể lể lại sự việc.
- Có những câu đinh (punchlines) sắc nét, lập luận dứt khoát, mổ xẻ thẳng góc khuất nhận thức mà số đông hay bỏ qua, giữ thái độ văn minh, không công kích thô tục.`,
  casual: `PHONG CÁCH: ĐỜI THƯỜNG & GẦN GŨI
- Tự nhiên, mộc mạc như đang ngồi trò chuyện, chia sẻ suy nghĩ riêng với người đọc sau khi bắt gặp một câu chuyện đáng ngẫm.
- Câu văn ngắn gọn, nhịp điệu đời thường dễ đọc, tập trung vào suy nghĩ và bài học thực tế của chính mình chứ không kể lại nội dung clip.`,
  inspirational: `PHONG CÁCH: TRUYỀN CẢM HỨNG & ĐÚC KẾT BÀI HỌC
- Từ chất liệu tinh thần của câu chuyện, phát triển thành góc nhìn sâu sắc về bản lĩnh, kỷ luật tự thân, chữ hiếu/tình thân và nội lực vượt nghịch cảnh trong đời sống hiện đại.
- Truyền năng lượng tích cực có chiều sâu thực tế, giúp người đọc tự soi chiếu lại chính mình mà không sao chép nội dung gốc hay hô hào khẩu hiệu sáo rỗng.`,
};

const LENGTH_HINT: Record<string, string> = {
  '1min': 'ngắn gọn súc tích (khoảng 150–220 từ tiếng Việt)',
  '3min': 'bài phân tích vừa sâu (khoảng 380–520 từ)',
  '5min': 'bài phân tích chuyên sâu dài (khoảng 650–850 từ)',
  facebook:
    'bài viết tiêu chuẩn chuyên sâu trên Facebook (khoảng 340–520 từ), chia đoạn thoáng dễ đọc',
};

const REWRITE_HINT: Record<string, string> = {
  more_casual: 'Dân dã hơn: từ đời thường, gần gũi, bớt trang trọng, vẫn rõ chính kiến.',
  more_natural: 'Tự nhiên hơn: giống lời chia sẻ thật, ngắt nhịp mượt mà, bớt khuôn sáo.',
  more_spoken: 'Giống lời nói hơn: câu ngắn, nhịp điệu nói chuyện tự nhiên, dễ đọc Teleprompter.',
  less_preachy:
    'Bớt giảng đạo: bỏ giọng khuyên răn dạy bảo, chuyển thành góc nhìn chiêm nghiệm cá nhân.',
  more_frank: 'Thẳng thắn hơn: nói rõ chính kiến dứt khoát, không vòng vo, vẫn văn minh.',
  more_deep:
    'Sâu sắc hơn: đào sâu thêm tầng tâm lý và bản chất xã hội của câu chuyện, không sáo ngữ.',
  more_expert:
    'Chuyên sâu & chuyên nghiệp hơn: nâng tầm lập luận sắc bén, chững chạc chuẩn phong thái chuyên gia, phân tích sâu các chi tiết cốt lõi.',
  more_emotional:
    'Chạm cảm xúc hơn: đi sâu vào nội tâm và những khoảng lặng nhân văn của nhân vật trong câu chuyện, chân thành và lắng đọng.',
  more_sharp:
    'Sắc sảo hơn: câu chữ cô đọng, có lực, có câu đinh đắt giá chạm thẳng bản chất vấn đề.',
  shorten:
    'Rút ngắn súc tích: giữ câu mở đắt giá, chi tiết cốt lõi, chính kiến rõ và câu hỏi kết; cắt bỏ mọi câu thừa.',
  shorten_1min:
    'Rút gọn còn khoảng 150–190 từ (~1 phút đọc). Giữ mở bài sắc + chính kiến + câu hỏi kết.',
  rewrite_all:
    'Viết lại toàn bộ bằng góc mở bài và cách triển khai lập luận mới mẻ hơn, giữ nguyên câu chuyện và quan điểm đã chọn.',
};

const STYLE_RULES = `VĂN PHONG ĐẦU RA (bắt buộc):
- Chỉ trả NỘI DUNG BÀI NÓI / BÀI ĐĂNG hoàn chỉnh. Không dàn ý, không nhãn mục, không ghi chú, không giải thích meta.
- CẤM các chuỗi/nhãn: “Tình huống tôi muốn bàn:”, “Góc nhìn:”, “Vấn đề đáng nói:”, “Bài học cuộc sống:”, “Kết luận:”, “Phân tích:”, “Chủ đề đang bàn:”.
- Viết liền mạch như người đang tâm sự và đưa lời khuyên nhẹ.
- Câu ngắn, từ đời thường, dễ đọc thành tiếng.
- Chuyển ý tự nhiên — không liệt kê bằng gạch đầu dòng.
- Không lặp máy móc “theo quan điểm của tôi”, “tôi nhận ra rằng”.
- Có thể dùng: “nói thật”, “tôi nghĩ”, “nhưng ngẫm lại”, “có một điều”, “thực ra”, “đôi khi”.
- Cho phép lặp/ngập ngừng nhẹ, không lan man.
- Mở đầu đi thẳng vào chuyện, không chào hỏi dài / không “chào mừng quay lại kênh”.
- Kết bằng suy nghĩ hoặc câu hỏi nhẹ để khán giả bình luận.
- Không nghị luận, diễn văn, giảng đạo, sáo ngữ AI (“hành trình”, “bức tranh lớn”…).
- KHÔNG bịa trải nghiệm cá nhân nếu user chưa cung cấp.
- Không bịa số liệu / phát ngôn / động cơ. Không kết luận như tòa án.`;

const DEEP_EDITORIAL_RULES = `QUY TẮC BÌNH LUẬN CHUYỂN HÓA ĐỘC BẢN & CHỐNG BẢN QUYỀN TUYỆT ĐỐI (bắt buộc):
- Chỉ trả NỘI DUNG BÀI VIẾT hoàn chỉnh, chia thành 4–6 đoạn văn thoáng mắt, mạch lạc. Tuyệt đối KHÔNG có tiêu đề mục, dàn ý hay ghi chú meta.
- CẤM các nhãn: “Tình huống tôi muốn bàn:”, “Góc nhìn:”, “Vấn đề đáng nói:”, “Bài học cuộc sống:”, “Kết luận:”, “Phân tích:”, “Chủ đề đang bàn:”, “Mở bài:”, “Thân bài:”.
- NGUYÊN TẮC SỐNG CÒN CHỐNG ĐÁNH BẢN QUYỀN / CHỐNG REUP (TỶ LỆ 15% GỢI MỞ — 85% GÓC NHÌN RIÊNG):
  + CHỈ DỰA VÀO Ý TỨ CỦA VIDEO / NỘI DUNG GỐC ĐỂ VIẾT RA GÓC NHÌN RIÊNG CỦA MÌNH — TUYỆT ĐỐI KHÔNG LẤY NGUYÊN NỘI DUNG HAY KỊCH BẢN CỦA VIDEO/BÀI GỐC!
  + NGHIÊM CẤM kể lại, tóm tắt lại diễn biến video hay liệt kê tiểu sử nhân vật theo trình tự thời gian của nguồn gốc (CẤM kiểu: "A, X tuổi, quê ở..., sinh ra trong gia đình có..., năm X biến cố..., năm Y biến cố..., ai thuê gì làm nấy..."). Việc thuật lại cốt truyện người khác sẽ khiến bài đăng và video bị quét trùng lặp / vi phạm bản quyền!
  + Gợi nhắc bối cảnh tối đa 1–2 câu khái quát ngắn gọn (≤ 15% dung lượng bài) bằng CẤU TRÚC CÂU & VỐN TỪ MỚI HOÀN TOÀN chỉ để độc giả hiểu điều gì đã khơi gợi suy nghĩ của bạn.
  + 85%–90% dung lượng bài viết PHẢI LÀ TƯ DUY ĐỘC LẬP, LẬP LUẬN PHÂN TÍCH TÂM LÝ – XÃ HỘI, GÓC NHÌN NHÂN SINH VÀ CHÍNH KIẾN RIÊNG CỦA NGƯỜI VIẾT: mổ xẻ giá trị cốt lõi, đặt ra góc nhìn mở rộng liên hệ đời sống hôm nay, giải thích sâu sắc VÌ SAO mình có quan điểm đó.
  + NGHIÊM CẤM sao chép hoặc nhại lại bất kỳ câu văn, lời bình (voiceover), tiêu đề chữ trên hình hay chuỗi từ dài nào từ nguồn gốc. Bố cục, câu mở đầu (Hook) và cách triển khai phải KHÁC BIỆT 100% so với video/bài gốc.
- PHẢI THỂ HIỆN RÕ CHÍNH KIẾN NGÔI THỨ NHẤT CỦA NGƯỜI VIẾT: không viết giọng điểm tin báo chí ba phải ("có người nghĩ A, có người thấy B"), không bịa đặt tranh cãi dư luận giả cho câu chuyện nhân văn.
- CẤM sáo ngữ AI máy móc (“bức tranh lớn”, “đánh thức tiềm năng”, “trong thế giới ngày nay”, “tóm lại là”).
- KHÔNG bịa trải nghiệm đời tư của người viết (“hôm qua tôi gặp”, “năm ngoái tôi từng”) nếu người dùng không tự ghi trong phần ý riêng.
- Không bán hàng, không chèn quảng cáo hay CTA mua hàng.`;

const HIDDEN_FLOW = `MẠCH ẨN (tự triển khai, KHÔNG hiện thành tiêu đề trong bài):
Mở câu chuyện → tình huống đời thường → điều đáng suy nghĩ → chính kiến cá nhân → nhìn thêm các phía liên quan (vd. cha mẹ & con cái nếu đúng chủ đề) → lời khuyên thực tế → thông điệp cuối → câu hỏi tương tác.`;

const VIDEO_RULES = `KỊCH BẢN VIDEO ĐỘC BẢN CHỐNG BẢN QUYỀN (videoScript):
- Một bài nói hoàn chỉnh để chính người dùng đứng trước ống kính chia sẻ GÓC NHÌN CÁ NHÂN ĐỘC LẬP của riêng mình (không heading, không nhãn mục).
- TUYỆT ĐỐI KHÔNG đọc lại lời thuyết minh của video gốc, KHÔNG kể lại cốt truyện video gốc để đảm bảo khi quay/đăng lên Facebook Reels, TikTok, YouTube Shorts hoàn toàn sạch bản quyền 100%.
- Hook 5–10 giây ở đầu (videoHook) phải là một nhận định / câu hỏi góc nhìn cá nhân mới mẻ, KHÁC HOÀN TOÀN câu mở đầu và dòng chữ tiêu đề của video gốc.
- Dùng dấu "/" để ngắt hơi tự nhiên khi đọc Teleprompter.
- Không chào kênh ("chào mừng quay trở lại kênh").`;

const OUTPUT_JSON_RULES = `Trả JSON thuần (không markdown):
{"facebookPost":"...","videoScript":"...","videoHook":"...","warnings":["..."]}
- facebookPost: bài viết hoàn chỉnh, sâu sắc, không nhãn mục.
- videoScript: kịch bản nói trước camera chuyển thể từ bài viết, có dấu "/" ngắt hơi, không nhãn mục.
- warnings: cảnh báo an toàn / thiếu dữ kiện (nếu thật sự là vụ việc tranh chấp chưa kiểm chứng; để [] nếu là câu chuyện nhân văn/đời sống) — KHÔNG nhét warnings vào facebookPost hay videoScript.`;

function isDeepEditorialMode(dto: OpinionGenerateDto): boolean {
  return Boolean(
    dto.writingStyle?.trim() ||
    dto.sourceText?.trim() ||
    dto.story?.trim() ||
    (dto.stance && ['agree', 'disagree', 'neutral'].includes(dto.stance)),
  );
}

function resolvePronoun(code?: string, useModern = false): { self: string; audience: string } {
  const table = useModern ? PRONOUN : LEGACY_PRONOUN;
  return table[code || 'toi_cac_ban'] ?? table.toi_cac_ban!;
}

function resolveWritingStyle(raw?: string, intensity?: string): OpinionWritingStyleCode {
  if (
    raw === 'expert' ||
    raw === 'emotional' ||
    raw === 'sharp' ||
    raw === 'casual' ||
    raw === 'inspirational'
  ) {
    return raw;
  }
  if (intensity === 'emotional') return 'emotional';
  if (intensity === 'strong' || intensity === 'frank') return 'sharp';
  if (intensity === 'motivational') return 'inspirational';
  if (intensity === 'gentle') return 'casual';
  return 'expert';
}

function resolveAngle(dto: OpinionGenerateDto): string {
  if (dto.quickAngleLabel?.trim()) return dto.quickAngleLabel.trim();
  if (dto.selectedAngle?.trim()) return dto.selectedAngle.trim();
  if (dto.subtopic?.trim()) return dto.subtopic.trim();
  return ANGLE_LABEL[dto.angle || ''] || 'Cuộc sống';
}

function buildStanceReasoningBlock(dto: OpinionGenerateDto): string {
  const p = resolvePronoun(dto.pronoun, true);
  const rawStory = [dto.sourceText, dto.story, dto.sourceSummary].filter(Boolean).join('\n');
  const archetype = detectStoryArchetypeHeuristic(rawStory);
  const stance = (dto.stance || 'agree').trim();
  const customThesis = (dto.userViewpoint || dto.stanceCustom || '').trim();

  let stanceInstruction = '';
  if (stance === 'agree') {
    stanceInstruction =
      archetype === 'humanistic'
        ? `QUAN ĐIỂM CÁ NHÂN CỦA "${p.self.toUpperCase()}" (ĐÃ CHỌN: ĐỒNG Ý & TRÂN TRỌNG GIÁ TRỊ CỐT LÕI):
- Khẳng định trực diện, rõ ràng sự đồng cảm, trân trọng và ngưỡng mộ của "${p.self}" trước giá trị tình thân, trách nhiệm và bản lĩnh được khắc họa trong video/câu chuyện.
- Đừng chỉ kể lại hay khen xã giao bề mặt: hãy phân tích sâu theo góc nhìn riêng của "${p.self}" rằng VÌ SAO sự gánh vác thầm lặng, lòng biết ơn và quả ngọt trưởng thành trong câu chuyện này lại có sức lay động mạnh mẽ và là bài học đắt giá đến vậy giữa đời sống hiện đại.`
        : `QUAN ĐIỂM CÁ NHÂN CỦA "${p.self.toUpperCase()}" (ĐÃ CHỌN: ĐỒNG Ý QUAN ĐIỂM):
- Khẳng định dứt khoát sự đồng tình của "${p.self}" với quan điểm / cách nhìn nhận hoặc hướng xử lý cốt lõi trong câu chuyện.
- Đưa ra lập luận cá nhân sắc bén, phân tích nguyên nhân – hệ quả thực tế để bảo vệ chính kiến của "${p.self}" một cách thuyết phục, văn minh.`;
  } else if (stance === 'disagree') {
    stanceInstruction =
      archetype === 'humanistic'
        ? `QUAN ĐIỂM CÁ NHÂN CỦA "${p.self.toUpperCase()}" (ĐÃ CHỌN: KHÔNG ĐỒNG Ý / PHẢN BIỆN GÓC NHÌN BỀ NỔI CỦA ĐÁM ĐÔNG):
- LƯU Ý CỰC KỲ QUAN TRỌNG: Đây là câu chuyện giàu tính nhân văn/tình cảm. TUYỆT ĐỐI KHÔNG phản bác vô cảm tình thương hay nỗ lực tử tế của nhân vật!
- Hãy nêu rõ chính kiến phản biện nhân văn sâu sắc của riêng "${p.self}": "${p.self}" trân trọng nhân vật trong câu chuyện, nhưng KHÔNG ĐỒNG TÌNH với cách đám đông chỉ nhìn hào quang bề nổi hoặc dễ dàng lãng mạn hóa sự hy sinh/chịu đựng như một điều hiển nhiên mà bỏ quên những góc khuất xót xa (những năm tháng tuổi trẻ đơn độc phải gác lại ước mơ riêng của người gánh vác, áp lực tâm lý nặng nề "không được phép vấp ngã" của người em/người nhận, và trách nhiệm của xã hội để người tử tế không phải gồng gánh cô độc).`
        : `QUAN ĐIỂM CÁ NHÂN CỦA "${p.self.toUpperCase()}" (ĐÃ CHỌN: KHÔNG ĐỒNG Ý QUAN ĐIỂM — PHẢN BIỆN SẮC SẢO):
- Bày tỏ trực diện, dứt khoát sự không đồng tình của "${p.self}" với quan điểm / cách hành xử hoặc luồng ý kiến chủ đạo trong sự việc.
- Phản biện bằng lý lẽ sắc bén của "${p.self}", chỉ ra điểm bất hợp lý, lỗ hổng tư duy hoặc hệ lụy dài hạn, đồng thời khẳng định góc nhìn chuẩn mực hơn. Tuyệt đối văn minh, không miệt thị cá nhân.`;
  } else if (stance === 'neutral' || stance === 'multi') {
    stanceInstruction = `QUAN ĐIỂM CÁ NHÂN CỦA "${p.self.toUpperCase()}" (ĐÃ CHỌN: TRUNG LẬP / GÓC NHÌN ĐA CHIỀU SÂU SẮC):
- Nêu rõ tâm thế điềm tĩnh và góc nhìn cá nhân hai chiều của riêng "${p.self}" (vẫn dùng ngôi xưng "${p.self}" rõ ràng, không viết chung chung vô thưởng vô phạt):
  + Chiều thứ nhất "${p.self}" ghi nhận: Giá trị thật, động cơ đáng trân trọng hoặc vẻ đẹp nghị lực của câu chuyện.
  + Chiều thứ hai "${p.self}" nhìn sâu hơn vào thực tế dài hạn: Áp lực tâm lý, giới hạn thực tế hoặc chặng đường chuyển giao phía sau cột mốc hôm nay để người trong cuộc thật sự sống nhẹ lòng và bền vững.`;
  } else {
    stanceInstruction = `QUAN ĐIỂM CÁ NHÂN CỦA "${p.self.toUpperCase()}":
- Triển khai toàn bộ lập luận xoay quanh chính kiến riêng của "${p.self}" một cách trực diện, sắc nét và thuyết phục.`;
  }

  const thesisNote = customThesis
    ? `\nLUẬN ĐIỂM CÁ NHÂN TRỌNG TÂM CỦA "${p.self.toUpperCase()}" (bắt buộc triển khai làm linh hồn xuyên suốt bài viết): "${customThesis}"`
    : `\n(Tác giả để hệ thống chủ động chắt lọc luận điểm từ video/câu chuyện — hãy phát biểu thật rõ ràng, sắc bén QUAN ĐIỂM CÁ NHÂN của "${p.self}" theo đúng lập trường trên, tuyệt đối không ba phải hay né tránh chính kiến).`;

  return `${stanceInstruction}${thesisNote}`;
}

function factsBlock(dto: OpinionGenerateDto): string {
  const facts = (dto.confirmedFacts || []).map((x) => String(x).trim()).filter(Boolean);
  const claims = (dto.unverifiedClaims || []).map((x) => String(x).trim()).filter(Boolean);
  if (!facts.length && !claims.length) return '';
  return [
    facts.length ? `Dữ kiện ghi nhận:\n- ${facts.join('\n- ')}` : '',
    claims.length ? `Thông tin chưa xác minh:\n- ${claims.join('\n- ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function voiceBlock(dto: OpinionGenerateDto): string {
  const preferred = [...(dto.preferredWords || []), ...(dto.commonPhrases || [])]
    .map((s) => String(s).trim())
    .filter(Boolean);
  const avoid = (dto.avoidWords || []).map((s) => String(s).trim()).filter(Boolean);
  const openings = (dto.openingPhrases || []).map((s) => String(s).trim()).filter(Boolean);
  const closings = (dto.closingPhrases || []).map((s) => String(s).trim()).filter(Boolean);
  const sample = (dto.sampleParagraph || '').trim();
  if (!preferred.length && !avoid.length && !openings.length && !closings.length && !sample) {
    return '';
  }
  return `GIỌNG NÓI CÁ NHÂN HÓA:
- Học cách diễn đạt từ cấu hình dưới đây; KHÔNG sao chép nguyên văn đoạn mẫu.
- Từ thường dùng (ưu tiên nhẹ): ${preferred.length ? preferred.join(' · ') : '(không có)'}
- Từ tránh dùng: ${avoid.length ? avoid.join(' · ') : '(không có)'}
- Câu mở quen (tham khảo phong cách, không copy y): ${openings.length ? openings.join(' | ') : '(không có)'}
- Câu kết quen (tham khảo): ${closings.length ? closings.join(' | ') : '(không có)'}
- Đoạn mẫu (chỉ học nhịp/giọng): ${sample ? sample.slice(0, 800) : '(không có)'}`;
}

function prepareDto(dto: OpinionGenerateDto): OpinionGenerateDto {
  if (!dto.hideNames) return dto;
  const blob = [
    dto.sourceText,
    dto.story,
    dto.sourceSummary,
    ...(dto.confirmedFacts || []),
    ...(dto.unverifiedClaims || []),
    dto.userViewpoint,
  ]
    .filter(Boolean)
    .join('\n');
  const names = extractLikelyNames(blob);
  if (!names.length) {
    return {
      ...dto,
      sourceText: dto.sourceText
        ? anonymizeNames(dto.sourceText.replace(/\b[A-ZÀ-Ỹ][\p{L}']+\b/gu, 'nhân vật A'), [])
        : dto.sourceText,
      sourceSummary: anonymizeNames(
        (dto.sourceSummary || '').replace(/\b[A-ZÀ-Ỹ][\p{L}']+\b/gu, 'nhân vật A') ||
          'Theo thông tin đang được chia sẻ, có một sự việc đang gây tranh luận.',
        [],
      ),
    };
  }
  return {
    ...dto,
    sourceText: dto.sourceText ? anonymizeNames(dto.sourceText, names) : dto.sourceText,
    story: dto.story ? anonymizeNames(dto.story, names) : dto.story,
    sourceSummary: anonymizeNames(dto.sourceSummary || '', names),
    confirmedFacts: (dto.confirmedFacts || []).map((f) => anonymizeNames(String(f), names)),
    unverifiedClaims: (dto.unverifiedClaims || []).map((f) => anonymizeNames(String(f), names)),
    userViewpoint: anonymizeNames(dto.userViewpoint || '', names),
  };
}

function hasRealUnverifiedClaims(claims?: unknown[]): boolean {
  const list = (claims || []).map((c) => String(c || '').trim()).filter(Boolean);
  if (!list.length) return false;
  if (
    list.length === 1 &&
    /các nhận định mang tính ý kiến \/ cáo buộc trong nguồn chưa được đối chiếu/i.test(list[0]!)
  ) {
    return false;
  }
  return true;
}

function finalizeResult(
  result: OpinionGenerateResult,
  dto: OpinionGenerateDto,
): OpinionGenerateResult {
  let facebookPost = result.facebookPost;
  let videoScript = result.videoScript;
  let videoHook = result.videoHook;

  if (dto.hideNames) {
    const names = extractLikelyNames(
      [dto.sourceText, dto.sourceSummary, ...(dto.confirmedFacts || []), facebookPost, videoScript]
        .filter(Boolean)
        .join('\n'),
    );
    const more = extractLikelyNames(facebookPost + '\n' + videoScript);
    const all = [...new Set([...names, ...more])].filter(
      (n) => !/^nhân vật/i.test(n) && n.length > 1,
    );
    facebookPost = anonymizeNames(facebookPost, all);
    videoScript = anonymizeNames(videoScript, all);
    videoHook = anonymizeNames(videoHook, all);
  }

  // Soft-hedge unverified claims ONLY when real unverified allegations exist
  if (hasRealUnverifiedClaims(dto.unverifiedClaims)) {
    const hedge = 'theo thông tin đang được chia sẻ';
    if (!facebookPost.toLowerCase().includes(hedge) && !facebookPost.includes('chưa đủ dữ kiện')) {
      facebookPost =
        facebookPost +
        '\n\nLưu ý: đây là theo thông tin đang được chia sẻ — hiện chưa đủ dữ kiện để kết luận.';
    }
  }

  const safety = scanOpinionSafety({
    facebookPost,
    videoScript,
    unverifiedClaims: hasRealUnverifiedClaims(dto.unverifiedClaims)
      ? (dto.unverifiedClaims || []).map(String)
      : [],
    confirmedFacts: (dto.confirmedFacts || []).map(String),
    userViewpoint: dto.userViewpoint,
    hideNames: dto.hideNames,
  });

  const warnings = [...new Set([...(result.warnings || []), ...safety.warnings])].slice(0, 12);
  if (dto.hideNames && !warnings.some((w) => /ẩn tên/i.test(w))) {
    warnings.push('Đã bật ẩn tên nhân vật — dùng nhân vật A/B thay tên thật.');
  }

  facebookPost = stripOutlineLabels(facebookPost);
  videoScript = stripOutlineLabels(videoScript);
  videoHook = stripOutlineLabels(videoHook);

  return {
    ...result,
    facebookPost,
    videoScript,
    videoHook,
    warnings,
    safetyRisk: safety.riskLevel,
    meta: {
      themeId: dto.themeId,
      subtopic: dto.subtopic,
      selectedAngle: resolveAngle(dto),
      length: dto.length || 'facebook',
      stance: dto.stance || 'agree',
      writingStyle: dto.writingStyle || 'expert',
      pronoun: dto.pronoun || 'toi_cac_ban',
      ...(result.meta || {}),
    },
  };
}

function hasPersonalExperience(dto: OpinionGenerateDto): boolean {
  const thesis = (dto.userViewpoint || '').trim();
  if (!thesis) return false;
  return /(tôi từng|mình từng|hôm qua|năm ngoái|lần trước tôi|kinh nghiệm của tôi|tôi đã gặp|mình đã gặp)/i.test(
    thesis,
  );
}

function emptyWarnings(dto: OpinionGenerateDto): string[] {
  const w: string[] = [];
  if (!(dto.sourceSummary || dto.sourceText || dto.story || '').trim())
    w.push('Thiếu tóm tắt sự việc — bài dựa trên thông tin tối thiểu.');
  if (!(dto.userViewpoint || '').trim() && !dto.stance)
    w.push('Chưa có quan điểm riêng — chỉ nêu góc nhìn trung lập, không bịa trải nghiệm.');
  if (!hasPersonalExperience(dto))
    w.push('Không dùng trải nghiệm cá nhân bịa đặt vì user chưa cung cấp.');
  return w;
}

function stripOutlineLabels(text: string): string {
  let out = text;
  const patterns: RegExp[] = [
    /^\s*Tình huống\s+(tôi|mình|anh)?\s*muốn bàn\s*:\s*/gim,
    /^\s*Tình huống\s*:\s*/gim,
    /^\s*Góc nhìn\s*:\s*/gim,
    /^\s*Vấn đề đáng nói\s*:\s*/gim,
    /^\s*Vấn đề\s*:\s*/gim,
    /^\s*Bài học cuộc sống\s*:\s*/gim,
    /^\s*Bài học\s*:\s*/gim,
    /^\s*Kết luận\s*:\s*/gim,
    /^\s*Phân tích\s*:\s*/gim,
    /^\s*Chủ đề đang bàn\s*:\s*/gim,
    /^\s*Chủ đề\s*:\s*/gim,
    /^\s*Phần dữ kiện[^\n:]*:\s*/gim,
    /Tình huống tôi muốn bàn:\s*/gi,
    /Góc nhìn:\s*/gi,
    /Vấn đề đáng nói:\s*/gi,
    /Bài học cuộc sống:\s*/gi,
    /Kết luận:\s*/gi,
  ];
  for (const re of patterns) out = out.replace(re, '');
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

function assertNoForbiddenLabels(text: string): boolean {
  const lower = text.toLowerCase();
  return !FORBIDDEN_OUTLINE_STRINGS.some((s) => lower.includes(s.toLowerCase()));
}

function breathify(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/([,.?!…])\s*/g, '$1 / ')
    .replace(/\s*\/\s*\/+/g, ' / ')
    .replace(/\s+\/\s*$/g, '')
    .trim();
}

function intensityFlavor(
  p: { self: string; audience: string },
  intensity: string | undefined,
): string {
  switch (intensity) {
    case 'gentle':
      return `${p.self} nói nhẹ thôi.`;
    case 'deep':
      return `Có một điều ${p.self.toLowerCase()} muốn nghĩ kỹ hơn một chút.`;
    case 'emotional':
      return `Nói thật, chuyện này khiến ${p.self.toLowerCase()} hơi nặng lòng.`;
    case 'motivational':
      return `${p.self} muốn nhắc nhẹ một câu — không hô hào.`;
    case 'strong':
      return `${p.self} nói thẳng một chút — nhưng không công kích ai.`;
    default:
      return `Nói thật lòng.`;
  }
}

function buildDeepTemplateGenerate(dto: OpinionGenerateDto): OpinionGenerateResult {
  const p = resolvePronoun(dto.pronoun, true);
  const sLow = p.self.toLowerCase();
  const audCap = p.audience.charAt(0).toUpperCase() + p.audience.slice(1);
  const style = resolveWritingStyle(dto.writingStyle, dto.intensity);
  const stance = dto.stance || 'agree';
  const rawStory = (dto.sourceText || dto.story || dto.sourceSummary || dto.subtopic || '').trim();
  const cleanSummary = stripSourceExtractionMarkers(dto.sourceSummary || '');
  const cleanRaw = stripSourceExtractionMarkers(rawStory);
  const customThesis = (dto.userViewpoint || dto.stanceCustom || '').trim();
  const archetype = detectStoryArchetypeHeuristic(rawStory);

  // Never dump verbatim long source transcript into fallback template; only reference high-level theme
  const shortTopicHint =
    cleanSummary && !cleanRaw.startsWith(cleanSummary.slice(0, 60))
      ? cleanSummary.slice(0, 180)
      : tokenizeVietnamese(cleanRaw).length <= 55 && cleanRaw
        ? cleanRaw.slice(0, 220)
        : archetype === 'humanistic'
          ? 'một câu chuyện đầy xúc cảm về trách nhiệm, sự gánh vác thầm lặng và nghị lực trưởng thành giữa nghịch cảnh gia đình'
          : 'một tình huống thực tế đang đặt ra nhiều suy ngẫm về cách ứng xử và hệ giá trị trong đời sống hôm nay';

  let intro = '';
  if (style === 'emotional') {
    intro = `Đôi khi một câu chuyện lướt qua không khiến ${sLow} nhớ vì những lời kể kịch tính, mà khiến ${sLow} lặng đi rất lâu bởi sức nặng của những điều không nói thành lời phía sau.`;
  } else if (style === 'sharp') {
    intro = `Nói thẳng với ${p.audience}, thước đo bản lĩnh thật của con người chưa bao giờ nằm ở lúc đủ đầy, mà lộ rõ nhất ở cách họ chọn gánh trách nhiệm khi biến cố ập xuống.`;
  } else if (style === 'casual') {
    intro = `Chia sẻ thật với ${p.audience}, vừa bắt gặp một câu chuyện ngoài đời mà ${sLow} cứ ngẫm nghĩ mãi về cách người ta đối đãi và nâng đỡ nhau đi qua ngày khó.`;
  } else if (style === 'inspirational') {
    intro = `Giữa nhịp sống mà nhiều người dễ nản lòng trước áp lực nhỏ, có những lát cắt đời thực lại nhắc chúng ta hiểu thế nào là nội lực và sự trưởng thành đúng nghĩa.`;
  } else {
    intro = `Người ta thường dễ dừng lại ở cảm xúc bề nổi khi xem một câu chuyện trên mạng, nhưng dưới góc nhìn cá nhân của ${sLow}, giá trị đáng bàn nhất luôn nằm ở tầng bản lĩnh và nhân sinh quan phía sau.`;
  }

  const storyBlock = `Từ ngữ cảnh gợi mở xoay quanh ${shortTopicHint.replace(/[.!?]+$/, '')}, điều khiến ${sLow} muốn chia sẻ góc nhìn riêng không phải là kể lại câu chuyện ấy, mà là mổ xẻ bài học giá trị đằng sau nó.`;

  let analysisBlock = '';
  if (stance === 'disagree') {
    analysisBlock =
      archetype === 'humanistic'
        ? `Trong khi số đông dễ dàng dừng lại ở những lời khen ngợi bề nổi hoặc lãng mạn hóa sự hy sinh như một điều hiển nhiên, ${sLow} lại không đồng tình với cách nhìn đơn giản ấy. ${p.self} trân trọng tình cảm và nỗ lực của người trong cuộc, nhưng chúng ta cần nhìn thẳng vào phần gai góc phía sau: đằng sau một kết quả đẹp là bao nhiêu năm tháng gồng gánh đơn độc, những ước mơ riêng phải gác lại và cả áp lực nặng nề không được phép vấp ngã.`
        : `Nhìn thẳng vào bản chất sự việc, ${sLow} không đồng tình với cách nhìn nhận hoặc hướng xử lý đang được số đông cổ xúy. Một quyết định thiếu đi sự cân nhắc hệ quả dài hạn sẽ rất dễ tạo ra tiền lệ lệch lạc thay vì giải quyết gốc rễ vấn đề.`;
  } else if (stance === 'neutral' || stance === 'multi') {
    analysisBlock = `Nếu đặt câu chuyện lên bàn cân đa chiều, ${p.audience} và ${sLow} sẽ thấy cả hai mặt cần được thấu hiểu công bằng. Ở chiều tích cực, đó là sức mạnh của trách nhiệm, kỷ luật và điểm tựa tinh thần trước thử thách. Nhưng ở chiều thực tế dài hạn, cột mốc hôm nay cũng mở ra bài toán chuyển giao tâm lý mới để mỗi người trong cuộc đều có thể bước tiếp một cách độc lập, vững vàng.`;
  } else {
    analysisBlock =
      archetype === 'humanistic'
        ? `Điều khiến ${sLow} hoàn toàn đồng cảm và trân trọng nằm ở chiều sâu của trách nhiệm và sự hồi đáp tử tế trong câu chuyện. Khi một người chọn đứng mũi chịu sào làm điểm tựa giữa nghịch cảnh, và người còn lại đáp đền không phải bằng lời nói suông mà bằng kỷ luật rèn luyện và sự trưởng thành thực chất — đó chính là định nghĩa đắt giá nhất của bản lĩnh và tình thân.`
        : `Phân tích kỹ nguyên nhân và bối cảnh thực tế, ${sLow} hoàn toàn đồng tình với hướng nhìn nhận chuẩn mực và có trách nhiệm trong câu chuyện này. Giữ được nguyên tắc cốt lõi và sự tỉnh táo trước áp lực đám đông chính là thước đo rõ nhất của sự trưởng thành.`;
  }

  const customBlock = customThesis
    ? `${p.self} nghĩ điểm cốt lõi cần nhấn mạnh thêm ở đây là: ${customThesis}${/[.!?]$/.test(customThesis) ? '' : '.'}`
    : `${p.self} nghĩ giá trị đọng lại sau cùng không nằm ở những phán xét nhanh trên mạng, mà nằm ở cách mỗi chúng ta tự soi chiếu lại trách nhiệm và lựa chọn sống của chính mình.`;

  const closing =
    (dto.closingPhrases || []).map((x) => String(x).trim()).filter(Boolean)[0] ||
    `Đứng trước câu chuyện này, ${p.audience} chạm cảm xúc hoặc suy ngẫm nhiều nhất ở chi tiết nào? ${audCap} hãy chia sẻ góc nhìn cùng ${sLow} nhé.`;

  const facebookPost = stripOutlineLabels(
    [intro, storyBlock, analysisBlock, customBlock, closing].join('\n\n'),
  );

  const videoHook = stripOutlineLabels(`${intro.split('.')[0] || intro}.`);
  const videoScript = stripOutlineLabels(
    [
      breathify(intro),
      breathify(storyBlock),
      breathify(analysisBlock),
      breathify(customBlock),
      breathify(closing),
    ].join('\n\n'),
  );

  return {
    facebookPost,
    videoScript,
    videoHook,
    warnings: emptyWarnings(dto),
    source: 'template',
    meta: {
      themeId: dto.themeId,
      subtopic: dto.subtopic,
      selectedAngle: resolveAngle(dto),
      length: dto.length || 'facebook',
      stance,
      writingStyle: style,
      pronoun: dto.pronoun || 'toi_cac_ban',
    },
  };
}

function templateGenerate(dto: OpinionGenerateDto): OpinionGenerateResult {
  if (dto.writingStyle?.trim()) {
    return buildDeepTemplateGenerate(dto);
  }
  const p = resolvePronoun(dto.pronoun, false);
  const angle = resolveAngle(dto);
  const clip = isClipLifeTheme(dto.themeId);
  const life = isLifeStoryTheme(dto.themeId);
  const summary =
    (dto.sourceSummary || '').trim() ||
    (clip
      ? 'có một đoạn clip đang được nhiều người bàn'
      : life
        ? (dto.subtopic || '').trim() || 'một chuyện đời thường đang khiến nhiều người phải nghĩ'
        : 'một sự việc đang được bàn khá nhiều trên mạng');
  const viewpoint =
    (dto.userViewpoint || '').trim() ||
    (life
      ? 'nên nhìn nhiều phía, đừng vội phán tuyệt đối'
      : 'nên nhìn bình tĩnh hơn, tách dữ kiện và cảm xúc');
  const facts = (dto.confirmedFacts || []).filter(Boolean).slice(0, 3);
  const claims = (dto.unverifiedClaims || []).filter(Boolean).slice(0, 3);
  const phrases = (dto.commonPhrases || []).filter(Boolean).slice(0, 2);
  const phraseBit = phrases.length ? ` ${phrases[0]}` : '';

  const factBit =
    facts.length > 0
      ? facts.join(' ')
      : life
        ? 'Đây chỉ là suy nghĩ quanh một chuyện đời thường — không phải bản án.'
        : 'Những gì đang được đưa ra chủ yếu đến từ một phía.';
  const claimBit =
    claims.length > 0
      ? `Có ý kiến kiểu “${claims[0]}”. Nếu đúng thì đáng bàn — nhưng hiện chưa đủ để kết luận.`
      : life
        ? 'Mỗi người đứng một góc khác nhau, nên đừng kết luận cứng.'
        : 'Phần lời qua tiếng lại trên mạng cứ để ở mức nghi vấn.';

  const flavor = intensityFlavor(p, dto.intensity);

  const open =
    (dto.openingPhrases || []).map((s) => String(s).trim()).filter(Boolean)[0] ||
    (clip
      ? `Mấy hôm nay ${p.self.toLowerCase()} thấy một đoạn video.${phraseBit}`
      : life
        ? `Nói thật, chuyện này khiến ${p.self.toLowerCase()} phải nghĩ.${phraseBit}`
        : `${p.self} thấy chuyện này đang ồn quá.${phraseBit}`);

  const close =
    (dto.closingPhrases || []).map((s) => String(s).trim()).filter(Boolean)[0] ||
    `${p.audience.charAt(0).toUpperCase()}${p.audience.slice(1)} nghĩ sao? Comment cho ${p.self.toLowerCase()} biết góc nhìn của mình.`;

  let facebookPost: string;
  if (clip) {
    facebookPost = [
      open,
      ``,
      `Nói thật với ${p.audience}, xem xong ${p.self.toLowerCase()} cứ nghĩ mãi.`,
      `Clip kể ngắn vậy: ${summary}`,
      `Điều ${p.self.toLowerCase()} quan tâm không phải ai thắng ai thua. Mà là cách mình nhìn chuyện — liên quan ${angle.toLowerCase()}.`,
      ``,
      `${flavor} ${p.self} nghĩ: ${viewpoint}`,
      `${factBit}`,
      claimBit,
      ``,
      `Nhưng ngẫm lại, người trong cuộc cũng đang chịu áp lực. Người xem thì dễ phán nhanh vì chỉ thấy một đoạn.`,
      `Thực ra dễ nhất là comment. Khó nhất là giữ đầu lạnh.`,
      `Có một điều ${p.self.toLowerCase()} muốn nhắc nhẹ: dữ kiện trước, cảm xúc sau.`,
      ``,
      close,
    ].join('\n');
  } else if (life) {
    facebookPost = [
      open,
      ``,
      `Chuyện đời thường thôi: ${summary}`,
      `Đôi khi mình tưởng đơn giản, nhưng càng nghĩ càng thấy không dễ.`,
      ``,
      `${flavor} ${p.self} nghĩ: ${viewpoint}`,
      `${factBit}`,
      claimBit,
      ``,
      `Nhìn thêm phía kia cũng được. Người lớn có áp lực riêng. Con cái cũng có cái khó của tuổi mình. Người ngoài dễ phán vì không đứng trong đó.`,
      `Nhưng ngẫm lại, sống với nhau cần kiên nhẫn hơn là cần thắng.`,
      `Lời khuyên nhẹ thôi: nghe đã rồi hãy nói. Đừng vội gắn nhãn đúng-sai tuyệt đối.`,
      ``,
      close,
    ].join('\n');
  } else {
    facebookPost = [
      open,
      ``,
      `Chuyện ngắn gọn thế này: ${summary}`,
      `Điều đáng suy nghĩ không phải “team nào thắng”. Mà là cách ${p.audience} nhìn sự việc — liên quan ${angle.toLowerCase()}.`,
      ``,
      `${flavor} ${p.self} nghĩ: ${viewpoint}`,
      `${factBit}`,
      claimBit,
      ``,
      `Nhìn phía còn lại cũng được. Người trong cuộc đang chịu áp lực. Người xem thì dễ phán nhanh.`,
      `Thực ra dễ comment. Khó giữ đầu lạnh khi cả feed đang nóng.`,
      `Có một điều: trước khi kết luận, hỏi xem mình đang đứng trên dữ kiện hay đang đứng trên cảm xúc.`,
      ``,
      close,
    ].join('\n');
  }

  facebookPost = stripOutlineLabels(facebookPost.replace(/\n{3,}/g, '\n\n'));

  const videoHook = clip
    ? `Mấy hôm nay ${p.self.toLowerCase()} thấy một đoạn video. / Nói ngắn thôi.`
    : life
      ? `Nói thật. / Chuyện này khiến ${p.self.toLowerCase()} phải nghĩ.`
      : `${p.self} thấy mọi người đang ồn về chuyện này. / ${p.self} muốn nói ngắn thôi.`;

  const videoScript = stripOutlineLabels(
    [
      breathify(videoHook),
      breathify(clip ? `Clip ngắn vậy: ${summary}` : `Chuyện ngắn vậy: ${summary}`),
      breathify(
        `Điều đáng suy nghĩ không phải soi lỗi cho vui. Mà là cách mình nhìn — liên quan ${angle.toLowerCase()}.`,
      ),
      breathify(`${flavor} ${p.self} nghĩ: ${viewpoint}`),
      breathify(factBit),
      breathify(claimBit),
      breathify(
        life
          ? `Nhìn thêm vài phía. Người lớn mệt. Con cái cũng khó. Người ngoài dễ phán.`
          : `Nhìn phía kia một chút. Dư luận nóng. Người trong cuộc cũng đang chịu.`,
      ),
      breathify(`Nhưng ngẫm lại, dễ comment. Khó giữ đầu lạnh.`),
      breathify(`Có một điều: dữ kiện trước. Cảm xúc sau.`),
      breathify(close),
    ].join('\n\n'),
  );

  const warnings = emptyWarnings(dto);
  if (clip && !(dto.sourceSummary || '').trim() && !(dto.confirmedFacts || []).length) {
    warnings.push(
      'Chưa có nội dung clip đủ rõ — hãy dán caption hoặc transcript nếu hệ thống không lấy được từ URL.',
    );
  }

  return {
    facebookPost,
    videoScript,
    videoHook: stripOutlineLabels(videoHook),
    warnings,
    source: 'template',
    meta: {
      themeId: dto.themeId,
      subtopic: dto.subtopic,
      selectedAngle: angle,
      length: dto.length || 'facebook',
    },
  };
}

function shortenToSpoken(
  base: OpinionGenerateResult,
  dto: OpinionGenerateDto,
  p: { self: string; audience: string },
): OpinionGenerateResult {
  const viewpoint = (dto.userViewpoint || '').trim() || 'nhìn bình tĩnh hơn một chút';
  const summary =
    (dto.sourceSummary || dto.sourceText || '').trim().slice(0, 160) ||
    'Có chuyện đời thường đang khiến nhiều người phải nghĩ.';
  const open =
    base.facebookPost.split('\n').find((l) => l.trim()) ||
    `Nói thật, ${p.self.toLowerCase()} muốn nói ngắn thôi.`;
  const facebookPost = stripOutlineLabels(
    [
      open,
      `Chuyện ngắn vậy: ${summary}`,
      `${p.self} nghĩ: ${viewpoint}`,
      `Có một điều: dữ kiện trước, cảm xúc sau.`,
      `${p.audience.charAt(0).toUpperCase()}${p.audience.slice(1)} nghĩ sao?`,
    ].join('\n\n'),
  );
  const videoHook = breathify(`${p.self} nói ngắn thôi.`);
  const videoScript = stripOutlineLabels(
    [
      videoHook,
      breathify(summary),
      breathify(`${p.self} nghĩ: ${viewpoint}`),
      breathify(`Có một điều: dữ kiện trước. Cảm xúc sau.`),
      breathify(`${p.audience.charAt(0).toUpperCase()}${p.audience.slice(1)} nghĩ sao?`),
    ].join('\n\n'),
  );
  return {
    ...base,
    facebookPost,
    videoScript,
    videoHook,
  };
}

function applyRewriteTemplate(
  base: OpinionGenerateResult,
  mode: OpinionRewriteMode,
  dto: OpinionGenerateDto,
): OpinionGenerateResult {
  const p = resolvePronoun(dto.pronoun, isDeepEditorialMode(dto));
  let facebookPost = stripOutlineLabels(base.facebookPost);
  let videoScript = stripOutlineLabels(base.videoScript);
  let videoHook = stripOutlineLabels(base.videoHook);

  if (mode === 'more_casual') {
    facebookPost = facebookPost
      .replace(/\bdo đó\b|\btuy nhiên\b|\bhơn nữa\b/gi, 'thôi thì')
      .replace(/quan trọng là/gi, 'cái quan trọng là')
      .replace(/Theo quan điểm của tôi:\s*/gi, 'Tôi nghĩ: ')
      .replace(/Tôi nhận ra rằng:\s*/gi, 'Nhưng ngẫm lại, ');
    videoScript = breathify(
      stripOutlineLabels(facebookPost.split('\n').filter(Boolean).slice(0, 10).join('. ')),
    );
  }
  if (mode === 'more_natural') {
    facebookPost = facebookPost
      .replace(/Theo quan điểm của tôi:\s*/gi, 'Tôi nghĩ: ')
      .replace(/Tôi nhận ra rằng:\s*/gi, 'Nhưng ngẫm lại, ')
      .replace(/\n{3,}/g, '\n\n');
    videoScript = videoScript
      .split(/\n\n/)
      .map((seg) => breathify(seg.replace(/\//g, ' ').trim()))
      .join('\n\n');
  }
  if (mode === 'more_spoken') {
    facebookPost = facebookPost
      .replace(/Theo quan điểm của tôi:\s*/gi, 'Nói thật, tôi nghĩ: ')
      .replace(/Tôi nhận ra rằng:\s*/gi, 'Ừm… ngẫm lại thì ');
    videoScript = facebookPost
      .split(/\n+/)
      .filter(Boolean)
      .map((line) => breathify(line))
      .join('\n\n');
    videoHook = breathify(facebookPost.split('\n').find((l) => l.trim()) || videoHook);
  }
  if (mode === 'less_preachy') {
    facebookPost = facebookPost
      .replace(/phải\s+/gi, 'nên ')
      .replace(/Bài học[^\n.]*/gi, 'Có một điều nhẹ thôi')
      .replace(/đừng\s+bao giờ/gi, 'đừng vội')
      .replace(/Theo quan điểm của tôi:\s*/gi, 'Tôi nghĩ: ')
      .replace(/Tôi nhận ra rằng:\s*/gi, 'Nhưng ngẫm lại, ');
    videoScript = videoScript
      .replace(/phải\s+/gi, 'nên ')
      .replace(/Bài học[^\n.]*/gi, 'Có một điều nhẹ thôi');
  }
  if (mode === 'more_frank' || mode === 'more_sharp') {
    const inject = `\n\n${p.self} nói thẳng: giá trị cốt lõi nằm ở hành động thực tế chứ không nằm ở lời phán xét bề nổi.\n`;
    facebookPost = facebookPost.includes('nói thẳng') ? facebookPost : facebookPost + inject;
    videoScript = `${breathify(`${p.self} nói thẳng nhé.`)}\n\n${videoScript}`;
  }
  if (mode === 'more_deep' || mode === 'more_expert') {
    const fresh = buildDeepTemplateGenerate({
      ...dto,
      writingStyle: 'expert',
    });
    facebookPost = fresh.facebookPost;
    videoScript = fresh.videoScript;
    videoHook = fresh.videoHook;
  }
  if (mode === 'more_emotional') {
    const fresh = buildDeepTemplateGenerate({
      ...dto,
      writingStyle: 'emotional',
    });
    facebookPost = fresh.facebookPost;
    videoScript = fresh.videoScript;
    videoHook = fresh.videoHook;
  }
  if (mode === 'shorten' || mode === 'shorten_1min') {
    const short = shortenToSpoken(
      { facebookPost, videoScript, videoHook, warnings: base.warnings, source: 'template' },
      dto,
      p,
    );
    facebookPost = short.facebookPost;
    videoScript = short.videoScript;
    videoHook = short.videoHook;
  }
  if (mode === 'rewrite_all') {
    const fresh = templateGenerate(dto);
    facebookPost = fresh.facebookPost;
    videoScript = fresh.videoScript;
    videoHook = fresh.videoHook;
  }

  facebookPost = stripOutlineLabels(facebookPost);
  videoScript = stripOutlineLabels(videoScript);
  videoHook = stripOutlineLabels(videoHook);

  return {
    facebookPost: facebookPost.trim(),
    videoScript: videoScript.trim(),
    videoHook: videoHook.trim(),
    warnings: [...(base.warnings || []), REWRITE_HINT[mode] || 'Đã viết lại.'],
    source: 'template',
    rewriteMode: mode,
    meta: base.meta,
  };
}

function buildDeepEditorialPrompt(dto: OpinionGenerateDto): string {
  const p = resolvePronoun(dto.pronoun, true);
  const styleCode = resolveWritingStyle(dto.writingStyle, dto.intensity);
  const styleInstruction = WRITING_STYLE_PROMPT[styleCode];
  const stanceBlock = buildStanceReasoningBlock(dto);
  const fullStory = (dto.sourceText || dto.story || '').trim();
  const summary = (dto.sourceSummary || '').trim();
  const rawBlob = [fullStory, summary].filter(Boolean).join('\n');
  const archetype = detectStoryArchetypeHeuristic(rawBlob);

  const personalNote = hasPersonalExperience(dto)
    ? 'Tác giả ĐÃ nêu trải nghiệm cá nhân trong phần ý riêng — chỉ dùng đúng chi tiết họ viết, không thêu dệt thêm.'
    : 'Tác giả CHƯA nêu trải nghiệm cá nhân — CẤM tự bịa chuyện đời tư của người viết (“tôi từng / năm ngoái tôi…”).';
  const hideNote = dto.hideNames
    ? 'ẨN TÊN: chỉ dùng “nhân vật A/B”, không nêu tên riêng thật.'
    : '';
  const safetyNote =
    archetype === 'controversial' || hasRealUnverifiedClaims(dto.unverifiedClaims)
      ? SAFETY_PROMPT_BLOCK
      : 'TÔN TRỌNG SỰ THẬT: Giữ đúng hoàn cảnh và chi tiết của câu chuyện gốc; không bịa đặt số liệu hay lời thoại không có trong nguồn.';

  const voice = voiceBlock(dto);
  const transformedSource = buildTransformativeContextForPrompt({
    rawSourceText: fullStory,
    sourceSummary: summary,
    subtopic: dto.subtopic,
  });
  // Only pass structured facts when dealing with short inputs or verified controversy claims,
  // avoiding verbatim transcript leakage on long video transcripts.
  const facts =
    !transformedSource.isLongSource || archetype === 'controversial' ? factsBlock(dto) : '';
  const cleanDebateIssue =
    archetype !== 'controversial' &&
    /công chúng (?:đang |còn )?bất đồng về (?:cách đánh giá )?đúng[–-]sai/i.test(
      dto.debateIssue || '',
    )
      ? ''
      : (dto.debateIssue || '').trim();

  const forbiddenBlock = transformedSource.forbiddenSnippets.length
    ? `\nCÁC CỤM CÂU GỐC TRONG VIDEO/NGUỒN NGHIÊM CẤM SAO CHÉP HOẶC NHẠI LẠI (viết khác cấu trúc & câu chữ 100% để bảo vệ bản quyền):\n${transformedSource.forbiddenSnippets.map((s) => `- CẤM dùng/nhại: "${s}"`).join('\n')}\n`
    : '';

  return `Bạn là chuyên gia chấp bút xây dựng thương hiệu cá nhân hàng đầu tại Việt Nam. Nhiệm vụ của bạn là DỰA TRÊN Ý TỨ GỢI MỞ từ video / nội dung nguồn để viết ra một bài bình luận thể hiện GÓC NHÌN CÁ NHÂN ĐỘC BẢN của riêng "${p.self}" — KHÁC HOÀN TOÀN cấu trúc, lời dẫn và câu chữ của nguồn gốc để tuyệt đối không bị đánh bản quyền hay trùng lặp nội dung.

${DEEP_EDITORIAL_RULES}

${styleInstruction}

${stanceBlock}

CẤU HÌNH XƯNG HÔ & ĐỘ DÀI (bắt buộc tuân thủ xuyên suốt bài):
- Người viết tự xưng: "${p.self}" — gọi độc giả là: "${p.audience}" (giữ nhất quán 100% từ đầu đến cuối bài).
- Độ dài mục tiêu: ${LENGTH_HINT[dto.length || 'facebook']}
- ${personalNote}
${hideNote ? `- ${hideNote}` : ''}

${safetyNote}

${voice ? `${voice}\n` : ''}Ý TỨ & BỐI CẢNH THAM KHẢO TỪ NGUỒN (CHỈ DÙNG ĐỂ HIỂU CHỦ ĐỀ VÀ VIẾT GÓC NHÌN RIÊNG — TUYỆT ĐỐI KHÔNG KỂ LẠI DIỄN BIẾN HAY CHÉP LẠI CÂU CHỮ NGUỒN):
"""
${transformedSource.thematicContext}
"""
${cleanDebateIssue ? `\nTrục tư tưởng / góc nhìn trọng tâm cần phân tích sâu: ${cleanDebateIssue}` : ''}
${facts ? `\n${facts}` : ''}${forbiddenBlock}
${VIDEO_RULES}

${OUTPUT_JSON_RULES}`;
}

function buildLegacyGeneratePrompt(dto: OpinionGenerateDto): string {
  const p = resolvePronoun(dto.pronoun, false);
  const angle = resolveAngle(dto);
  const clip = isClipLifeTheme(dto.themeId);
  const life = isLifeStoryTheme(dto.themeId);
  const personalNote = hasPersonalExperience(dto)
    ? 'User ĐÃ nêu trải nghiệm trong quan điểm — chỉ dùng đúng những gì họ viết, không thêm.'
    : 'User CHƯA cung cấp trải nghiệm cá nhân — CẤM bịa “tôi từng / hôm qua tôi…”.';
  const hideNote = dto.hideNames ? 'ẨN TÊN: chỉ dùng “nhân vật A/B”, không nêu tên thật.' : '';
  const themeBlock = clip
    ? `${CLIP_LIFE_VOICE_BLOCK}

${CLIP_LIFE_STRUCTURE}

Gợi ý nhịp câu (học phong cách, không copy cứng, không thành nhãn):
${CLIP_LIFE_STYLE_HINTS.map((s) => `- ${s}`).join('\n')}

Ngữ cảnh chủ đề (chỉ để viết, KHÔNG chèn nhãn vào bài): ${(dto.subtopic || '').trim() || '(chưa chọn)'}
Góc nhìn đã chọn (chỉ để viết, KHÔNG ghi “Góc nhìn:” trong bài): ${(dto.quickAngleLabel || angle).trim()}`
    : life
      ? `${LIFE_STORY_VOICE_BLOCK}

${LIFE_STORY_STRUCTURE}

Gợi ý nhịp câu (học phong cách, không copy cứng):
${LIFE_STORY_STYLE_HINTS.map((s) => `- ${s}`).join('\n')}

Ngữ cảnh chủ đề (không chèn nhãn vào bài): ${(dto.subtopic || '').trim() || '(chưa chọn)'}
Góc nhìn / tiêu đề (không chèn nhãn vào bài): ${(dto.quickAngleLabel || angle).trim()}`
      : HIDDEN_FLOW;

  return `Bạn viết nội dung “Góc nhìn & Chính kiến”${clip ? ' — Bình luận clip đời sống' : life ? ' — Góc nhìn đời sống' : ''} bằng tiếng Việt cho thương hiệu cá nhân.

${STYLE_RULES}

${HIDDEN_FLOW}

${SAFETY_PROMPT_BLOCK}
${hideNote}

${themeBlock}

${VIDEO_RULES}

${voiceBlock(dto)}

Xưng hô: ${p.self} – ${p.audience}
Mức độ: ${INTENSITY_HINT[dto.intensity || 'frank']}
Độ dài bắt buộc: ${LENGTH_HINT[dto.length || 'facebook']}
${personalNote}

Tóm tắt sự việc / clip (chỉ là ngữ liệu — kể lại tự nhiên trong bài, không ghi “Tình huống:”):
${(dto.sourceSummary || '').trim() || '(trống — nếu trống và là clip, nhắc trong warnings để user dán caption/transcript)'}

${factsBlock(dto)}

Quan điểm riêng của user (dệt vào bài bằng lời nói thường, không ghi nhãn):
${(dto.userViewpoint || '').trim() || '(chưa có — giữ trung lập, không bịa)'}

${OUTPUT_JSON_RULES}`;
}

function buildGeneratePrompt(dto: OpinionGenerateDto): string {
  if (isDeepEditorialMode(dto)) {
    return buildDeepEditorialPrompt(dto);
  }
  return buildLegacyGeneratePrompt(dto);
}

function buildRewritePrompt(dto: OpinionRewriteDto): string {
  const base = buildGeneratePrompt(dto);
  return `${base}

CHẾ ĐỘ TINH CHỈNH / VIẾT LẠI: ${dto.rewriteMode}
${REWRITE_HINT[dto.rewriteMode] || ''}

Bài viết hiện tại:
"""
${(dto.facebookPost || '').slice(0, 5000)}
"""

Kịch bản video hiện tại:
"""
${(dto.videoScript || '').slice(0, 5000)}
"""

Viết lại cả facebookPost và videoScript theo đúng yêu cầu tinh chỉnh trên.
Vẫn là bài hoàn chỉnh liền mạch, không nhãn mục / dàn ý.
Giữ đúng các chi tiết cốt lõi của câu chuyện gốc và quan điểm của người viết. Không bịa trải nghiệm mới.`;
}

function parseJsonObjectSafe(raw: string): Partial<OpinionGenerateResult> | null {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  try {
    return JSON.parse(cleaned) as Partial<OpinionGenerateResult>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Partial<OpinionGenerateResult>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function normalizeResult(
  parsed: Partial<OpinionGenerateResult>,
  fallback: OpinionGenerateResult,
  rewriteMode?: OpinionRewriteMode,
): OpinionGenerateResult {
  let facebookPost = stripOutlineLabels((parsed.facebookPost || fallback.facebookPost).trim());
  let videoScript = stripOutlineLabels((parsed.videoScript || fallback.videoScript).trim());
  let videoHook = stripOutlineLabels((parsed.videoHook || fallback.videoHook).trim());

  if (!videoHook) {
    videoHook = videoScript.split(/\n/)[0]?.trim() || fallback.videoHook;
  }
  if (videoScript && !videoScript.includes('/')) {
    videoScript = videoScript
      .split(/\n+/)
      .map((line) => (line.trim() ? breathify(line) : ''))
      .filter(Boolean)
      .join('\n\n');
  }
  const ban =
    /chào mừng (bạn )?quay trở lại kênh|hello mọi người đến với|welcome back to (my )?channel/gi;
  videoScript = videoScript
    .replace(ban, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  videoHook = videoHook.replace(ban, '').trim();
  facebookPost = stripOutlineLabels(facebookPost);
  videoScript = stripOutlineLabels(videoScript);

  const warnings = Array.isArray(parsed.warnings)
    ? parsed.warnings.filter(Boolean).map(String).slice(0, 8)
    : fallback.warnings;

  return {
    facebookPost,
    videoScript,
    videoHook,
    warnings,
    source: 'ai',
    rewriteMode,
    meta: fallback.meta,
  };
}

function buildAntiCopyrightRepairPrompt(
  dto: OpinionGenerateDto,
  draft: OpinionGenerateResult,
  copiedPhrases: string[],
  overlapPct: number,
): string {
  const p = resolvePronoun(dto.pronoun, true);
  return `CẢNH BÁO BẢN QUYỀN: Bản nháp bài viết / kịch bản dưới đây vẫn còn mức trùng lặp câu chữ (${overlapPct}%) hoặc lặp lại diễn đạt của video/nguồn gốc.
${copiedPhrases.length ? `Các cụm từ đang bị trùng nguyên văn với nguồn gốc BẮT BUỘC PHẢI XÓA BỎ & DIỄN ĐẠT KHÁC HOÀN TOÀN:\n${copiedPhrases.map((c) => `- "${c}"`).join('\n')}\n` : ''}
YÊU CẦU VIẾT LẠI ĐỘC BẢN 100%:
1. Giữ nguyên ngôi xưng "${p.self}" – "${p.audience}", lập trường "${dto.stance || 'agree'}" và tinh thần góc nhìn cá nhân.
2. CẮT BỎ HOÀN TOÀN mọi đoạn kể lại tiểu sử/diễn biến theo trình tự video gốc; thay bằng phân tích tâm lý, góc nhìn xã hội và chiêm nghiệm độc lập của riêng "${p.self}" (tối đa 1–2 câu khái quát gợi mở ngữ cảnh bằng từ ngữ hoàn toàn mới).
3. Đảm bảo không còn bất kỳ cụm câu nào trùng với danh sách trên trong cả facebookPost, videoScript và videoHook. Không dùng nhãn mục dàn ý.

Bản nháp facebookPost cần viết khác đi:
"""
${draft.facebookPost.slice(0, 4500)}
"""

Bản nháp videoScript cần viết khác đi:
"""
${draft.videoScript.slice(0, 4500)}
"""

${VIDEO_RULES}

${OUTPUT_JSON_RULES}`;
}

async function enforceOriginalityIfLongSource(
  candidate: OpinionGenerateResult,
  baseTemplate: OpinionGenerateResult,
  preparedDto: OpinionGenerateDto,
  rawSourceForCheck: string,
  openai?: OpenAiService,
): Promise<OpinionGenerateResult> {
  const rawTokens = tokenizeVietnamese(rawSourceForCheck);
  if (rawTokens.length < 25) {
    return candidate;
  }

  let evaluation = evaluatePairOriginality(candidate, rawSourceForCheck);

  // Trigger automated transformative anti-copyright rewrite when long source (>= 75 syllables) leaks phrases
  if (!evaluation.isCopyrightSafe && rawTokens.length >= 75 && openai?.isConfigured()) {
    try {
      const repairRaw = await openai.chatCompletion({
        messages: [
          {
            role: 'user',
            content: buildAntiCopyrightRepairPrompt(
              preparedDto,
              candidate,
              evaluation.copiedPhrases,
              evaluation.shingleOverlapPct,
            ),
          },
        ],
        maxTokens: 2600,
        temperature: 0.85,
        responseFormat: 'json_object',
        timeoutMs: 60_000,
      });
      const repairedParsed = parseJsonObjectSafe(repairRaw);
      if (
        repairedParsed &&
        typeof repairedParsed.facebookPost === 'string' &&
        repairedParsed.facebookPost.trim()
      ) {
        const repaired = normalizeResult(repairedParsed, baseTemplate, candidate.rewriteMode);
        const reEval = evaluatePairOriginality(repaired, rawSourceForCheck);
        if (reEval.score >= evaluation.score) {
          evaluation = { ...reEval, autoRewritten: true };
          return {
            ...repaired,
            meta: {
              ...(repaired.meta || {}),
              originality: evaluation,
            },
          };
        }
      }
    } catch {
      /* keep initial candidate if repair call times out */
    }
  }

  return {
    ...candidate,
    meta: {
      ...(candidate.meta || {}),
      originality: evaluation,
    },
  };
}

export async function generateOpinionPair(
  dto: OpinionGenerateDto,
  openai?: OpenAiService,
): Promise<OpinionGenerateResult> {
  const rawSourceForCheck = [dto.sourceText, dto.story].filter(Boolean).join('\n').trim();
  const prepared = prepareDto(dto);
  const baseTemplate = templateGenerate(prepared);
  const fallbackWithOrig = await enforceOriginalityIfLongSource(
    baseTemplate,
    baseTemplate,
    prepared,
    rawSourceForCheck,
    undefined,
  );
  const fallback = finalizeResult(fallbackWithOrig, prepared);
  if (!openai?.isConfigured()) return fallback;

  try {
    const raw = await openai.chatCompletion({
      messages: [{ role: 'user', content: buildGeneratePrompt(prepared) }],
      maxTokens: 2600,
      temperature:
        prepared.writingStyle === 'expert'
          ? 0.78
          : prepared.intensity === 'strong' || prepared.writingStyle === 'sharp'
            ? 0.86
            : 0.82,
      responseFormat: 'json_object',
      timeoutMs: 65_000,
    });
    const parsed = parseJsonObjectSafe(raw);
    if (!parsed || typeof parsed.facebookPost !== 'string' || !parsed.facebookPost.trim()) {
      return fallback;
    }
    const normalized = normalizeResult(parsed, baseTemplate);
    const verified = await enforceOriginalityIfLongSource(
      normalized,
      baseTemplate,
      prepared,
      rawSourceForCheck,
      openai,
    );
    return finalizeResult(verified, prepared);
  } catch {
    return fallback;
  }
}

export async function rewriteOpinionPair(
  dto: OpinionRewriteDto,
  openai?: OpenAiService,
): Promise<OpinionGenerateResult> {
  const prepared = prepareDto(dto) as OpinionRewriteDto;
  const seed: OpinionGenerateResult = {
    facebookPost: (prepared.facebookPost || '').trim(),
    videoScript: (prepared.videoScript || '').trim(),
    videoHook: (prepared.videoHook || '').trim(),
    warnings: emptyWarnings(prepared),
    source: 'template',
    rewriteMode: prepared.rewriteMode,
  };
  if (!seed.facebookPost && !seed.videoScript) {
    const generated = await generateOpinionPair(prepared, openai);
    return finalizeResult(
      applyRewriteTemplate(generated, prepared.rewriteMode, prepared),
      prepared,
    );
  }

  const fallback = finalizeResult(
    applyRewriteTemplate(
      seed.facebookPost || seed.videoScript
        ? {
            ...seed,
            facebookPost: seed.facebookPost || templateGenerate(prepared).facebookPost,
            videoScript: seed.videoScript || templateGenerate(prepared).videoScript,
            videoHook: seed.videoHook || templateGenerate(prepared).videoHook,
          }
        : templateGenerate(prepared),
      prepared.rewriteMode,
      prepared,
    ),
    prepared,
  );

  if (!openai?.isConfigured()) return fallback;

  try {
    const raw = await openai.chatCompletion({
      messages: [{ role: 'user', content: buildRewritePrompt({ ...prepared, ...seed }) }],
      maxTokens: 2600,
      temperature:
        prepared.rewriteMode === 'more_frank' || prepared.rewriteMode === 'more_sharp'
          ? 0.84
          : 0.74,
      responseFormat: 'json_object',
      timeoutMs: 65_000,
    });
    const parsed = parseJsonObjectSafe(raw);
    if (!parsed || typeof parsed.facebookPost !== 'string' || !parsed.facebookPost.trim()) {
      return fallback;
    }
    const normalized = normalizeResult(parsed, fallback, prepared.rewriteMode);
    const rawSourceForCheck = [dto.sourceText, dto.story].filter(Boolean).join('\n').trim();
    const verified = await enforceOriginalityIfLongSource(
      normalized,
      fallback,
      prepared,
      rawSourceForCheck,
      openai,
    );
    return finalizeResult(verified, prepared);
  } catch {
    return fallback;
  }
}

export const __test = {
  templateGenerate,
  buildDeepTemplateGenerate,
  applyRewriteTemplate,
  breathify,
  hasPersonalExperience,
  stripOutlineLabels,
  assertNoForbiddenLabels,
  buildGeneratePrompt,
  FORBIDDEN_OUTLINE_STRINGS,
  REWRITE_HINT,
  STYLE_RULES,
};
