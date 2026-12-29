/**
 * POST /content-marketing/opinion/analyze
 * Resolve source (multi-modal Video Audio STT + Keyframe Vision OCR / website SSRF-safe clean article /
 * Facebook Graph / paste / transcript) → structured AI brief + tailored personal viewpoint suggestions.
 */
import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../prisma/prisma.service';
import type { OpenAiService } from '../openai/openai.service';
import { CrawlValidationError } from '../chatbot-cskh/utils/website-crawl.util';
import { importPolicyUrl } from './facebook-policy/facebook-policy-import.logic';
import { detectPolicyUrlKind } from './facebook-policy/facebook-policy-url-parse';
import { detectSingleUrlInText, fetchCleanPublicStory } from './opinion-article-extractor.util';
import {
  cleanSocialTitle,
  extractVideoStoryFromUrl,
  isLikelyVideoStoryUrl,
} from './opinion-video-story.util';
import type { OpinionAnalyzeDto } from './dto/content-marketing.dto';

export type OpinionStoryArchetype = 'humanistic' | 'controversial' | 'general';

export type OpinionSuggestedViewpoints = {
  agree: string;
  disagree: string;
  neutral: string;
};

export type OpinionAnalyzeResult = {
  sourceSummary: string;
  confirmedFacts: string[];
  unverifiedClaims: string[];
  mainControversy: string;
  suggestedAngles: string[];
  suggestedViewpoints?: OpinionSuggestedViewpoints;
  missingInformation: string[];
  warnings: string[];
  /** Extras for client (optional) */
  extractedText?: string;
  sourceTitle?: string;
  storyArchetype?: OpinionStoryArchetype;
  anchorDetails?: string[];
  sourceType?: string;
  videoAnalyzed?: boolean;
  insufficientData?: boolean;
  message?: string;
  analysisSource?: 'ai' | 'template';
};

const SINGLE_SOURCE_WARNING = 'Thông tin chưa được kiểm chứng từ nhiều phía';

const DEFAULT_ANGLES = [
  'Giá trị tình thân & trách nhiệm',
  'Bản lĩnh trước nghịch cảnh',
  'Góc khuất của sự hy sinh',
  'Bài học trưởng thành thực chất',
  'Góc nhìn xã hội & nhân sinh',
];

function emptyResult(partial?: Partial<OpinionAnalyzeResult>): OpinionAnalyzeResult {
  return {
    sourceSummary: '',
    confirmedFacts: [],
    unverifiedClaims: [],
    mainControversy: '',
    suggestedAngles: [],
    missingInformation: [],
    warnings: [],
    insufficientData: true,
    ...partial,
  };
}

function ensureSingleSourceWarning(warnings: string[], sourceCount: number): string[] {
  const out = [...warnings];
  if (sourceCount <= 1 && !out.some((w) => w.includes('chưa được kiểm chứng'))) {
    out.push(SINGLE_SOURCE_WARNING);
  }
  return out;
}

export function detectStoryArchetypeHeuristic(text: string): OpinionStoryArchetype {
  const lower = text.toLowerCase();
  const scandalHits = (
    lower.match(
      /bị tố|cáo buộc|lừa đảo|scandal|tẩy chay|bóc phốt|kiện tụng|vi phạm|bắt giữ|tội phạm|gian lận/g,
    ) || []
  ).length;
  if (scandalHits >= 1) return 'controversial';

  const humanHits = (
    lower.match(
      /cha mẹ|ba mẹ|bố mẹ|người anh|người chị|người em|nuôi em|tốt nghiệp|thủ khoa|quân sự|quân hàm|trung úy|thay cha|thay mẹ|chăm lo|bật khóc|rơi nước mắt|nghẹn ngào|khóc|hiếu thảo|vượt khó|nghịch cảnh|gia đình|tình thương|hy sinh|mồ côi|biết ơn|tử tế/g,
    ) || []
  ).length;
  if (humanHits >= 1) return 'humanistic';
  return 'general';
}

function buildDefaultSuggestedViewpoints(
  archetype: OpinionStoryArchetype,
  summarySnippet: string,
): OpinionSuggestedViewpoints {
  const brief = summarySnippet.slice(0, 120).trim();
  if (archetype === 'humanistic') {
    return {
      agree:
        'Trân trọng sâu sắc tình thân, bản lĩnh gánh vác trách nhiệm và sự báo đáp thực chất bằng nỗ lực trưởng thành trong câu chuyện.',
      disagree:
        'Trân trọng người trong cuộc nhưng không đồng tình nếu đám đông chỉ lãng mạn hóa kết quả mà quên đi những năm tháng gồng gánh đơn độc và tuổi trẻ phải gác lại phía sau.',
      neutral:
        'Nhìn nhận cân bằng cả vẻ đẹp của sự hy sinh, nghị lực vươn lên lẫn bài toán giải tỏa áp lực để mỗi người bước tiếp nhẹ nhàng cho riêng mình.',
    };
  }
  if (archetype === 'controversial') {
    return {
      agree: `Đồng tình với hướng xử lý dựa trên nguyên tắc minh bạch và trách nhiệm thực tế xoay quanh sự việc${brief ? `: ${brief}` : ''}.`,
      disagree:
        'Không đồng tình với tâm lý phán xét vội vàng theo đám đông khi chưa đối chiếu đầy đủ dữ kiện và hệ quả dài hạn.',
      neutral:
        'Giữ cái đầu lạnh để tách bạch dữ kiện đã xác nhận và cảm xúc dư luận, nhìn rõ góc độ của từng bên liên quan.',
    };
  }
  return {
    agree:
      'Đồng tình với giá trị cốt lõi và thông điệp thực tế mà câu chuyện đặt ra, xem đây là thước đo đáng suy ngẫm.',
    disagree:
      'Phản biện lại cách nhìn bề nổi dễ dãi của số đông, chỉ ra khía cạnh thực tế gai góc hơn cần được nhìn thẳng.',
    neutral:
      'Đặt vấn đề lên bàn cân đa chiều để thấy rõ cả mặt tích cực lẫn những giới hạn thực tế trong đời sống.',
  };
}

function parseJsonObjectLoose<T>(raw: string): Partial<T> | null {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  try {
    return JSON.parse(cleaned) as Partial<T>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Partial<T>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function templateOpinionAnalyze(sourceText: string): OpinionAnalyzeResult {
  const text = sourceText.trim().slice(0, 4000);
  const first =
    text
      .split(/\n/)
      .find((l) => l.trim())
      ?.trim() || 'Câu chuyện đang thu hút sự quan tâm và suy ngẫm.';
  const claimish = Array.from(
    text.matchAll(
      /(?:bị cáo buộc|bị tố|người ta nói|đồn rằng|theo tin đồn|có ý kiến cho rằng)[^.!?\n]{0,120}/giu,
    ),
  )
    .map((m) => m[0].trim())
    .slice(0, 4);
  const factish = Array.from(
    text.matchAll(
      /(?:theo|ngày|tại|năm|suốt|quê|tốt nghiệp|thủ khoa|xảy ra|được ghi nhận|cơ quan|bệnh viện)[^.!?\n]{10,160}/giu,
    ),
  )
    .map((m) => m[0].trim())
    .slice(0, 5);

  const archetype = detectStoryArchetypeHeuristic(text);
  const summary = first.slice(0, 280) + (first.length > 280 ? '…' : '');

  return {
    sourceSummary: summary,
    confirmedFacts:
      factish.length > 0
        ? factish
        : archetype === 'controversial'
          ? ['Chỉ có mô tả từ một nguồn — chưa đủ để xác nhận dữ kiện độc lập.']
          : [summary],
    unverifiedClaims:
      archetype === 'controversial'
        ? claimish.length > 0
          ? claimish
          : ['Các nhận định mang tính ý kiến / cáo buộc trong nguồn chưa được đối chiếu.']
        : [],
    mainControversy:
      archetype === 'controversial'
        ? 'Công chúng đang bất đồng về cách đánh giá đúng–sai và trách nhiệm liên quan sự việc (chưa kết luận).'
        : archetype === 'humanistic'
          ? 'Giá trị tình thân, sự hy sinh thầm lặng và bài học nhân sinh sâu sắc đằng sau câu chuyện.'
          : 'Giá trị cốt lõi và góc nhìn thực tế đáng suy ngẫm từ câu chuyện.',
    suggestedAngles: DEFAULT_ANGLES.slice(0, 5),
    suggestedViewpoints: buildDefaultSuggestedViewpoints(archetype, summary),
    missingInformation:
      archetype === 'controversial'
        ? [
            'Thiếu phản hồi từ các bên liên quan',
            'Thiếu nguồn độc lập thứ hai',
            'Thiếu timeline / bằng chứng gốc nếu có',
          ]
        : [],
    warnings: [SINGLE_SOURCE_WARNING],
    extractedText: text.slice(0, 8000),
    storyArchetype: archetype,
    insufficientData: text.length < 30,
    analysisSource: 'template',
  };
}

async function resolveSourceText(params: {
  dto: OpinionAnalyzeDto;
  userId: string;
  organizationId: string;
  prisma: PrismaService;
  config: ConfigService;
  openai?: OpenAiService;
}): Promise<{
  text: string;
  sourceTitle?: string;
  sourceType: string;
  videoAnalyzed: boolean;
  warnings: string[];
  sourceCount: number;
  insufficientData: boolean;
  message?: string;
}> {
  const warnings: string[] = [];
  const parts: string[] = [];
  let sourceType = 'manual';
  let sourceTitle: string | undefined;
  let videoAnalyzed = false;
  let insufficientData = false;
  let message: string | undefined;

  const rawText = (params.dto.sourceText ?? params.dto.story ?? '').trim();
  const inlineUrl =
    !params.dto.sourceUrl?.trim() && !params.dto.url?.trim()
      ? detectSingleUrlInText(rawText)
      : null;

  const pasted = inlineUrl ? '' : rawText;
  const transcript = (params.dto.transcript ?? '').trim();
  const url = (params.dto.sourceUrl ?? params.dto.url ?? inlineUrl ?? '').trim();

  if (pasted) {
    parts.push(pasted);
    sourceType = 'paste';
  }
  if (transcript) {
    parts.push(`[Transcript]\n${transcript}`);
    if (sourceType === 'manual') sourceType = 'transcript';
  }

  if (url) {
    try {
      const kind = detectPolicyUrlKind(url, params.dto.urlKind);
      const videoCandidate = isLikelyVideoStoryUrl(url);
      let handledByVideoExtractor = false;

      // 1) Multi-modal Video Extractor (Audio STT + Keyframe Vision OCR) for Reel / Watch / Video / TikTok / Shorts
      if (videoCandidate) {
        const videoStory = await extractVideoStoryFromUrl({
          url,
          openai: params.openai,
        }).catch((err) => {
          if (err instanceof CrawlValidationError) throw err;
          return null;
        });

        if (videoStory && videoStory.extractedText.trim().length >= 25) {
          handledByVideoExtractor = true;
          sourceType = videoStory.sourceType;
          videoAnalyzed = videoStory.sourceType === 'video_analyzed';
          sourceTitle = cleanSocialTitle(videoStory.title);
          warnings.push(...videoStory.warnings);
          parts.push(videoStory.extractedText);
        }
      }

      // 2) Standard Web Article / Facebook Post fallback when not handled by video extractor
      if (!handledByVideoExtractor) {
        if (!kind.startsWith('facebook_')) {
          const cleanStory = await fetchCleanPublicStory(url).catch((err) => {
            if (err instanceof CrawlValidationError) throw err;
            return null;
          });
          if (cleanStory && cleanStory.content.trim().length >= 40) {
            sourceType = cleanStory.siteType === 'video_meta' ? 'video_meta' : 'website_article';
            sourceTitle = cleanSocialTitle(cleanStory.title);
            const chunk = [sourceTitle, cleanStory.content].filter(Boolean).join('\n\n').trim();
            parts.push(chunk);
          } else {
            const imported = await importPolicyUrl({
              url,
              urlKind: kind === 'unknown' ? 'website' : kind,
              fanpageId: params.dto.fanpageId,
              userId: params.userId,
              organizationId: params.organizationId,
              prisma: params.prisma,
              config: params.config,
            });
            sourceType = imported.sourceType;
            sourceTitle =
              cleanSocialTitle(imported.headline) || cleanSocialTitle(cleanStory?.title);
            warnings.push(...(imported.warnings || []));
            if (imported.insufficientData) {
              insufficientData = true;
              message =
                imported.message ||
                'Không lấy đủ nội dung từ đường link (trang khóa quyền riêng tư hoặc video thiếu phụ đề) — bạn hãy copy chữ dán thủ công vào ô bên dưới nhé.';
            }
            const chunk = [sourceTitle, imported.primaryText, imported.description]
              .filter(Boolean)
              .join('\n\n')
              .trim();
            if (chunk) parts.push(chunk);
            else if (!pasted && !transcript) {
              insufficientData = true;
              message =
                message ||
                'Không lấy được nội dung từ đường link — hãy dán nội dung hoặc transcript thủ công.';
            }
          }
        } else {
          const imported = await importPolicyUrl({
            url,
            urlKind: kind,
            fanpageId: params.dto.fanpageId,
            userId: params.userId,
            organizationId: params.organizationId,
            prisma: params.prisma,
            config: params.config,
          });
          const cleanHeadline = cleanSocialTitle(imported.headline);
          const chunk = [cleanHeadline, imported.primaryText, imported.description]
            .filter(Boolean)
            .join('\n\n')
            .trim();
          const chunkWords = chunk.split(/\s+/).filter(Boolean).length;

          // Smart fallback: even if URL path looked like /posts/ or /share/, it might embed a video!
          let upgradedFromEmbeddedVideo = false;
          if (!videoCandidate && chunkWords < 45 && params.openai?.isConfigured()) {
            const embeddedVideo = await extractVideoStoryFromUrl({
              url,
              openai: params.openai,
            }).catch(() => null);
            if (
              embeddedVideo &&
              embeddedVideo.sourceType === 'video_analyzed' &&
              embeddedVideo.extractedText.length > chunk.length
            ) {
              upgradedFromEmbeddedVideo = true;
              sourceType = embeddedVideo.sourceType;
              videoAnalyzed = true;
              sourceTitle = cleanSocialTitle(embeddedVideo.title) || cleanHeadline;
              warnings.push(...embeddedVideo.warnings);
              parts.push(embeddedVideo.extractedText);
            }
          }

          if (!upgradedFromEmbeddedVideo) {
            sourceType = imported.sourceType;
            sourceTitle = cleanHeadline;
            warnings.push(...(imported.warnings || []));
            if (imported.insufficientData) {
              insufficientData = true;
              message =
                imported.message ||
                'Không lấy đủ nội dung từ URL Facebook (bài viết có thể đang để riêng tư hoặc chưa kết nối Fanpage) — hãy dán nội dung hoặc transcript thủ công.';
            }
            if (chunk) parts.push(chunk);
            else if (!pasted && !transcript) {
              insufficientData = true;
              message =
                message ||
                'Không lấy được nội dung từ URL — hãy dán nội dung hoặc transcript thủ công.';
            }
          }
        }
      }
    } catch (e) {
      if (e instanceof CrawlValidationError || e instanceof BadRequestException) {
        throw e instanceof BadRequestException ? e : new BadRequestException(e.message);
      }
      warnings.push(e instanceof Error ? e.message : 'Lỗi khi tải URL');
      if (!pasted && !transcript) {
        return {
          text: '',
          sourceType: 'url_failed',
          videoAnalyzed: false,
          warnings,
          sourceCount: 0,
          insufficientData: true,
          message:
            'Không đọc tự động được đường link này (trang có thể chặn truy cập hoặc khóa riêng tư) — hãy copy và dán nội dung câu chuyện thủ công.',
        };
      }
    }
  }

  const text = parts.join('\n\n').trim();
  let sourceCount = 0;
  if (url && text) sourceCount += 1;
  if (pasted) sourceCount += 1;
  if (transcript) sourceCount += 1;
  if (sourceCount === 0 && text) sourceCount = 1;

  if (!text) {
    return {
      text: '',
      sourceTitle,
      sourceType,
      videoAnalyzed: false,
      warnings,
      sourceCount: 0,
      insufficientData: true,
      message:
        message || 'Thiếu nội dung nguồn. Cung cấp URL, dán nội dung hoặc transcript thủ công.',
    };
  }

  return {
    text,
    sourceTitle,
    sourceType,
    videoAnalyzed,
    warnings,
    sourceCount: Math.max(1, sourceCount),
    insufficientData: insufficientData || text.length < 25,
    message,
  };
}

async function aiOpinionAnalyze(
  sourceText: string,
  openai: OpenAiService,
): Promise<OpinionAnalyzeResult> {
  const prompt = `Bạn là biên tập viên chiến lược xây dựng thương hiệu cá nhân (tiếng Việt). Hãy ĐỌC HIỂU nội dung video / bài viết gốc dưới đây và CHẮT LỌC Ý TỨ CỐT LÕI bằng ngôn từ tổng hợp mới hoàn toàn để người dùng viết bài nêu GÓC NHÌN CÁ NHÂN ĐỘC BẢN (tránh tuyệt đối việc sao chép kịch bản hay vi phạm bản quyền nguồn).

QUY TẮC BẮT BUỘC (CHỐNG SAO CHÉP NỘI DUNG GỐC):
- "sourceSummary": Tóm lược BẢN CHẤT TÌNH HUỐNG & THÔNG ĐIỆP CHÍNH của video/bài viết trong 2–3 câu khái quát bằng VỐN TỪ MỚI 100% của biên tập viên.
  + Giữ đúng bản chất sự việc/chủ đề (ai, hoàn cảnh cốt lõi gì, kết quả/ý nghĩa gì) để người viết nắm đúng ngữ cảnh, NHƯNG TUYỆT ĐỐI KHÔNG chép nguyên văn câu thoại, lời bình (voiceover) hay lối kể tiểu sử dài dòng của video gốc. Không bịa thêm ngoài nguồn.
- "storyArchetype":
  + "humanistic": câu chuyện nhân văn, tình cảm gia đình, anh em, cha mẹ, nghị lực vượt khó, bài học cuộc sống (TUYỆT ĐỐI KHÔNG biến thành vụ tranh cãi hay gắn cáo buộc giả; để "unverifiedClaims": []).
  + "controversial": vụ việc drama, tố cáo, tranh chấp đúng–sai trên mạng (tách bạch rõ "confirmedFacts" và "unverifiedClaims"; KHÔNG kết luận thay cơ quan chức năng).
  + "general": chủ đề xã hội, nghề nghiệp, kinh doanh, lối sống.
- "anchorDetails": Ghi 3–4 điểm ý nghĩa / lát cắt tâm lý – xã hội đắt giá rút ra từ nguồn (diễn đạt ngắn gọn bằng ngôn từ phân tích mới, KHÔNG trích nguyên văn câu chữ của video).
- "confirmedFacts": Tối đa 3–4 ý bối cảnh khái quát đã diễn đạt lại ngắn gọn (KHÔNG copy nguyên câu từ transcript).
- "mainControversy":
  + Với "humanistic" / "general": ghi CHIỀU SÂU NHÂN SINH / VẤN ĐỀ TƯ TƯỞNG đáng suy ngẫm nhất để phát triển bài bình luận cá nhân độc lập (CẤM viết kiểu "công chúng đang bất đồng đúng-sai" khi câu chuyện không có tranh cãi!).
  + Với "controversial": ghi điểm bất đồng chính giữa các luồng ý kiến.
- "suggestedViewpoints": Soạn 3 hướng LUẬN ĐIỂM CÁ NHÂN ĐỘC LẬP (mỗi mục 1–2 câu sắc nét, thiên về góc nhìn tư duy & triết lý sống của người bình luận thay vì kể lại video) tương ứng 3 lựa chọn:
  + "agree": Góc nhìn đồng cảm & nâng tầm giá trị cốt lõi lên thành bài học nhân sinh rộng lớn.
  + "disagree": Góc nhìn phản biện chiều sâu trước cách nhìn bề nổi của số đông (với chuyện nhân văn: luôn trân trọng người trong cuộc nhưng phản biện tâm lý dễ dãi lãng mạn hóa sự hy sinh mà quên đi những thiệt thòi thầm lặng và sức nặng tâm lý phía sau).
  + "neutral": Góc nhìn đa chiều điềm tĩnh soi chiếu cả giá trị cảm xúc lẫn bài toán thực tế dài hạn.
- "suggestedAngles": 3–5 góc bình luận sáng tạo giúp bài viết khác biệt hoàn toàn với nội dung gốc.

Trả JSON thuần đúng schema:
{
  "sourceSummary": "",
  "storyArchetype": "humanistic",
  "anchorDetails": [],
  "confirmedFacts": [],
  "unverifiedClaims": [],
  "mainControversy": "",
  "suggestedViewpoints": {
    "agree": "",
    "disagree": "",
    "neutral": ""
  },
  "suggestedAngles": [],
  "missingInformation": [],
  "warnings": []
}

Nguồn tham khảo (chỉ dùng để hiểu ý tứ — nghiêm cấm chép nguyên văn câu chữ sang kết quả):
"""
${sourceText.slice(0, 7500)}
"""`;

  const raw = await openai.chatCompletion({
    messages: [{ role: 'user', content: prompt }],
    maxTokens: 1500,
    temperature: 0.2,
    responseFormat: 'json_object',
    timeoutMs: 45_000,
  });
  const parsed = parseJsonObjectLoose<OpinionAnalyzeResult>(raw);
  if (!parsed) {
    return templateOpinionAnalyze(sourceText);
  }
  const fallback = templateOpinionAnalyze(sourceText);
  const archetype: OpinionStoryArchetype =
    parsed.storyArchetype === 'humanistic' ||
    parsed.storyArchetype === 'controversial' ||
    parsed.storyArchetype === 'general'
      ? parsed.storyArchetype
      : fallback.storyArchetype || 'general';

  const defaultVp = buildDefaultSuggestedViewpoints(
    archetype,
    parsed.sourceSummary || fallback.sourceSummary,
  );
  const rawVp = parsed.suggestedViewpoints;
  const suggestedViewpoints: OpinionSuggestedViewpoints = {
    agree: (rawVp?.agree || defaultVp.agree).trim(),
    disagree: (rawVp?.disagree || defaultVp.disagree).trim(),
    neutral: (rawVp?.neutral || defaultVp.neutral).trim(),
  };

  const fallbackCoreTheme =
    archetype === 'controversial'
      ? fallback.mainControversy
      : archetype === 'humanistic'
        ? 'Giá trị tình thân, sự hy sinh thầm lặng và bài học nhân sinh sâu sắc đằng sau câu chuyện.'
        : 'Giá trị cốt lõi và góc nhìn thực tế đáng suy ngẫm từ câu chuyện.';

  let cleanMainTheme = (parsed.mainControversy || '').trim();
  if (
    archetype !== 'controversial' &&
    /công chúng (?:đang |còn )?bất đồng về (?:cách đánh giá )?đúng[–-]sai/i.test(cleanMainTheme)
  ) {
    cleanMainTheme = '';
  }

  const warnings = ensureSingleSourceWarning(
    Array.isArray(parsed.warnings) ? parsed.warnings.filter(Boolean) : fallback.warnings,
    1,
  );
  const angles = Array.isArray(parsed.suggestedAngles)
    ? parsed.suggestedAngles.filter(Boolean).slice(0, 5)
    : fallback.suggestedAngles;

  return {
    sourceSummary: (parsed.sourceSummary || fallback.sourceSummary).trim(),
    storyArchetype: archetype,
    anchorDetails: Array.isArray(parsed.anchorDetails)
      ? parsed.anchorDetails.filter(Boolean).map(String).slice(0, 6)
      : undefined,
    confirmedFacts: Array.isArray(parsed.confirmedFacts)
      ? parsed.confirmedFacts.filter(Boolean).slice(0, 8)
      : fallback.confirmedFacts,
    unverifiedClaims:
      archetype === 'humanistic'
        ? []
        : Array.isArray(parsed.unverifiedClaims)
          ? parsed.unverifiedClaims.filter(Boolean).slice(0, 8)
          : fallback.unverifiedClaims,
    mainControversy: cleanMainTheme || fallbackCoreTheme,
    suggestedViewpoints,
    suggestedAngles: angles.length >= 3 ? angles : DEFAULT_ANGLES.slice(0, 5),
    missingInformation:
      archetype === 'controversial' && Array.isArray(parsed.missingInformation)
        ? parsed.missingInformation.filter(Boolean).slice(0, 8)
        : [],
    warnings,
    extractedText: sourceText.slice(0, 8000),
    analysisSource: 'ai',
  };
}

export async function analyzeOpinionSource(params: {
  dto: OpinionAnalyzeDto;
  userId: string;
  organizationId: string;
  prisma: PrismaService;
  config: ConfigService;
  openai?: OpenAiService;
}): Promise<OpinionAnalyzeResult> {
  const url = (params.dto.sourceUrl ?? params.dto.url ?? '').trim();
  const pasted = (params.dto.sourceText ?? params.dto.story ?? '').trim();
  const transcript = (params.dto.transcript ?? '').trim();
  if (!url && !pasted && !transcript) {
    return emptyResult({
      message:
        'Thiếu nội dung nguồn. Cung cấp URL website/Facebook/video, dán nội dung hoặc transcript.',
      warnings: [],
    });
  }

  let resolved;
  try {
    resolved = await resolveSourceText(params);
  } catch (e) {
    if (e instanceof BadRequestException) throw e;
    if (e instanceof CrawlValidationError) {
      throw new BadRequestException(e.message);
    }
    throw e;
  }

  if (!resolved.text) {
    return emptyResult({
      warnings: ensureSingleSourceWarning(resolved.warnings, 0),
      sourceType: resolved.sourceType,
      sourceTitle: resolved.sourceTitle,
      videoAnalyzed: false,
      insufficientData: true,
      message: resolved.message,
    });
  }

  let analysis: OpinionAnalyzeResult;
  if (params.openai?.isConfigured()) {
    try {
      analysis = await aiOpinionAnalyze(resolved.text, params.openai);
    } catch {
      analysis = templateOpinionAnalyze(resolved.text);
    }
  } else {
    analysis = templateOpinionAnalyze(resolved.text);
  }

  analysis.warnings = ensureSingleSourceWarning(
    [...resolved.warnings, ...analysis.warnings],
    resolved.sourceCount,
  );
  analysis.sourceType = resolved.sourceType;
  analysis.sourceTitle = resolved.sourceTitle || analysis.sourceTitle;
  analysis.videoAnalyzed = resolved.videoAnalyzed;
  analysis.extractedText = resolved.text.slice(0, 8000);
  analysis.insufficientData = resolved.insufficientData;
  if (resolved.message) analysis.message = resolved.message;
  if (analysis.suggestedAngles.length < 3) {
    analysis.suggestedAngles = DEFAULT_ANGLES.slice(0, 5);
  }

  return analysis;
}

/** Exported for unit tests without network */
export const __test = {
  templateOpinionAnalyze,
  ensureSingleSourceWarning,
  SINGLE_SOURCE_WARNING,
  emptyResult,
  detectStoryArchetypeHeuristic,
  buildDefaultSuggestedViewpoints,
};
