import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenAiService } from '../openai/openai.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  analyzeVideoAngle,
  checkAdPolicyRisk,
  generateMarketingContent,
  generatePersonalContent,
  rewriteContentVariant,
  scoreAdContent,
  scorePersonalContent,
  suggestAdCta,
  suggestAdInsights,
  suggestPersonalIdeas,
  suggestPersonalTitles,
} from './content-marketing-logic';
import { assertExclusiveProductService } from './ad-product-service.logic';
import {
  generateAdvancedArticle,
  generateAdvancedTitles,
  optimizeAdvancedCta,
  rewriteAdvancedArticle,
} from './advanced-article-logic';
import { suggestAdvancedField } from './advanced-field-suggest.logic';
import { buildIndustrySuggestions } from './industry-suggestions.logic';
import type {
  AnalyzeOpinionStoryDto,
  AnalyzeVideoDto,
  CheckPolicyDto,
  GenerateAdvancedArticleDto,
  GenerateAdvancedTitlesDto,
  GenerateContentDto,
  IndustrySuggestionsDto,
  OpinionAnalyzeDto,
  OpinionGenerateDto,
  OpinionRewriteDto,
  OpinionScoreNaturalnessDto,
  OpinionSuggestFieldDto,
  OptimizeAdvancedCtaDto,
  TeleprompterScriptRewriteDto,
  RewriteAdvancedArticleDto,
  RewriteContentDto,
  ScoreContentDto,
  SuggestAdCtaDto,
  SuggestAdInsightsDto,
  SuggestAdvancedFieldDto,
  SuggestPersonalIdeasDto,
  SuggestPersonalTitlesDto,
} from './dto/content-marketing.dto';
import type {
  FacebookPolicyAnalyzeMediaDto,
  FacebookPolicyCheckDto,
  FacebookPolicyImportUrlDto,
  FacebookPolicyRewriteDto,
} from './dto/facebook-policy.dto';
import {
  checkFacebookAdPolicy,
  rewriteFacebookAdPolicy,
} from './facebook-policy/facebook-policy.logic';
import { analyzeOpinionStory, generateOpinionContent } from './opinion-story.logic';
import { analyzeOpinionSource } from './opinion-analyze.logic';
import { detectSingleUrlInText } from './opinion-article-extractor.util';
import { isLikelyVideoStoryUrl } from './opinion-video-story.util';
import { generateOpinionPair, rewriteOpinionPair } from './opinion-generate.logic';
import { scoreOpinionNaturalness } from './opinion-score-naturalness.logic';
import { suggestOpinionField } from './opinion-suggest-field.logic';
import { rewriteTeleprompterScript } from './teleprompter-script.logic';
import {
  analyzeLandingSignals,
  importPolicyUrl,
} from './facebook-policy/facebook-policy-import.logic';
import {
  analyzePolicyImage,
  analyzePolicyTranscriptOnly,
  analyzePolicyVideo,
  findingsFromMediaText,
} from './facebook-policy/facebook-policy-media.logic';
import { checkFacebookAdPolicyMerged } from './facebook-policy/facebook-policy-merge.logic';

@Injectable()
export class ContentMarketingService {
  constructor(
    private readonly openai: OpenAiService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  industrySuggestions(dto: IndustrySuggestionsDto) {
    return buildIndustrySuggestions(dto, this.openai);
  }

  async generateAdvanced(dto: GenerateAdvancedArticleDto, _organizationId?: string) {
    return generateAdvancedArticle(dto, this.openai);
  }

  async rewriteAdvanced(dto: RewriteAdvancedArticleDto, _organizationId?: string) {
    return rewriteAdvancedArticle(dto, this.openai);
  }

  async optimizeAdvancedCta(dto: OptimizeAdvancedCtaDto) {
    return optimizeAdvancedCta(dto, this.openai);
  }

  async generateAdvancedTitles(dto: GenerateAdvancedTitlesDto) {
    return generateAdvancedTitles(dto, this.openai);
  }

  suggestAdvancedField(dto: SuggestAdvancedFieldDto) {
    return suggestAdvancedField(dto, this.openai);
  }

  async generate(dto: GenerateContentDto) {
    if (dto.mode === 'personal') {
      const generated =
        dto.creationMode === 'opinion'
          ? await generateOpinionContent(dto, this.openai)
          : await generatePersonalContent(dto, this.openai);
      const score = scorePersonalContent({ content: generated.content, mode: 'personal' });
      return { ...generated, score };
    }
    try {
      assertExclusiveProductService(dto);
    } catch (e) {
      throw new BadRequestException(e instanceof Error ? e.message : 'Invalid ad payload');
    }
    const generated = await generateMarketingContent(dto, this.openai);
    const policy = checkAdPolicyRisk({
      content: generated.content,
      platform: dto.platform,
      industryId: dto.industryId,
      industryName: dto.industryName,
      customIndustry: dto.customIndustry,
    });
    const score = scoreAdContent(
      {
        content: generated.content,
        platform: dto.platform,
        mode: dto.mode,
        adObjective: dto.adObjective,
        industryId: dto.industryId,
        industryName: dto.industryName,
        customIndustry: dto.customIndustry,
      },
      policy,
    );
    return { ...generated, policy, score };
  }

  analyzeVideo(dto: AnalyzeVideoDto) {
    return analyzeVideoAngle(dto, this.openai);
  }

  analyzeOpinionStory(dto: AnalyzeOpinionStoryDto) {
    return analyzeOpinionStory(dto, this.openai);
  }

  analyzeOpinion(dto: OpinionAnalyzeDto, userId: string, organizationId: string) {
    return analyzeOpinionSource({
      dto,
      userId,
      organizationId,
      prisma: this.prisma,
      config: this.config,
      openai: this.openai,
    });
  }

  async generateOpinion(dto: OpinionGenerateDto, userId?: string, organizationId?: string) {
    const enrichedDto: OpinionGenerateDto = { ...dto };
    let autoExtractedTitle: string | undefined;
    let autoExtractedText: string | undefined;
    let autoSourceSummary: string | undefined;
    let autoSourceType: string | undefined;
    let autoVideoAnalyzed: boolean | undefined;
    let autoSuggestedViewpoints: { agree: string; disagree: string; neutral: string } | undefined;

    const inlineUrl = !enrichedDto.sourceUrl?.trim()
      ? detectSingleUrlInText(enrichedDto.sourceText)
      : null;
    const effectiveUrl = (enrichedDto.sourceUrl || inlineUrl || '').trim();
    const existingBody = !inlineUrl
      ? enrichedDto.sourceText?.trim() || enrichedDto.story?.trim() || ''
      : '';
    const existingWords = existingBody.split(/\s+/).filter(Boolean).length;
    const alreadyHasVideoNarrative =
      /Lời kể & nội dung nói trong video:|Nội dung chữ\/tiêu đề xuất hiện trong video:/i.test(
        existingBody,
      );
    const hasStoryBody = Boolean(existingBody);
    const needsFreshVideoAnalyze =
      Boolean(effectiveUrl) &&
      isLikelyVideoStoryUrl(effectiveUrl) &&
      !alreadyHasVideoNarrative &&
      existingWords < 45;

    // 1-Click UX: auto-extract full story (including video Audio STT + Vision OCR) when user only pasted a URL
    // or when existing text is just a short un-transcribed video caption (<45 words).
    if (effectiveUrl && (!hasStoryBody || needsFreshVideoAnalyze) && userId && organizationId) {
      const analyzed = await this.analyzeOpinion(
        { sourceUrl: effectiveUrl },
        userId,
        organizationId,
      );
      if (analyzed.insufficientData && !(analyzed.extractedText || '').trim()) {
        throw new BadRequestException(
          analyzed.message ||
            'Không đọc tự động được nội dung từ đường link này (trang khóa riêng tư hoặc chặn truy cập). Bạn hãy copy nội dung câu chuyện và dán vào ô bên dưới nhé!',
        );
      }
      autoExtractedText = analyzed.extractedText || analyzed.sourceSummary;
      autoExtractedTitle = analyzed.sourceTitle;
      autoSourceSummary = analyzed.sourceSummary;
      autoSourceType = analyzed.sourceType;
      autoVideoAnalyzed = analyzed.videoAnalyzed;
      autoSuggestedViewpoints = analyzed.suggestedViewpoints;

      enrichedDto.sourceUrl = effectiveUrl;
      enrichedDto.sourceText = autoExtractedText;
      enrichedDto.sourceSummary = analyzed.sourceSummary || enrichedDto.sourceSummary?.trim();
      enrichedDto.debateIssue = analyzed.mainControversy || undefined;
      if (analyzed.confirmedFacts?.length) {
        enrichedDto.confirmedFacts = analyzed.confirmedFacts;
      }
      if (analyzed.storyArchetype === 'humanistic') {
        enrichedDto.unverifiedClaims = [];
      } else if (
        analyzed.storyArchetype === 'controversial' &&
        !enrichedDto.unverifiedClaims?.length &&
        analyzed.unverifiedClaims?.length
      ) {
        enrichedDto.unverifiedClaims = analyzed.unverifiedClaims;
      }

      // If user didn't type a custom thesis, guide generation with the story-specific stance thesis
      const hasCustomThesis = Boolean(
        enrichedDto.userViewpoint?.trim() || enrichedDto.stanceCustom?.trim(),
      );
      if (!hasCustomThesis && analyzed.suggestedViewpoints) {
        const st = enrichedDto.stance || 'agree';
        const suggestedThesis =
          st === 'disagree'
            ? analyzed.suggestedViewpoints.disagree
            : st === 'neutral' || st === 'multi'
              ? analyzed.suggestedViewpoints.neutral
              : analyzed.suggestedViewpoints.agree;
        if (suggestedThesis) {
          enrichedDto.debateIssue = [
            analyzed.mainControversy,
            `Luận điểm gợi mở: ${suggestedThesis}`,
          ]
            .filter(Boolean)
            .join(' — ');
        }
      }
    } else if (
      !effectiveUrl &&
      existingWords >= 80 &&
      userId &&
      organizationId &&
      this.openai.isConfigured()
    ) {
      // Pasted long content ("và nội dung của content nếu có"): distill into a fresh editorial summary first
      // when sourceSummary is missing or is merely a verbatim prefix of sourceText, so the writer never copies it.
      const curSum = (enrichedDto.sourceSummary || '').trim();
      const isVerbatimPrefix =
        !curSum || existingBody.startsWith(curSum.slice(0, Math.min(60, curSum.length)));
      if (isVerbatimPrefix) {
        const distilled = await this.analyzeOpinion(
          { sourceText: existingBody },
          userId,
          organizationId,
        ).catch(() => null);
        if (distilled && distilled.sourceSummary?.trim()) {
          autoSourceSummary = distilled.sourceSummary;
          autoSuggestedViewpoints = distilled.suggestedViewpoints;
          enrichedDto.sourceSummary = distilled.sourceSummary;
          if (!enrichedDto.debateIssue?.trim() && distilled.mainControversy) {
            const st = enrichedDto.stance || 'agree';
            const suggestedThesis =
              st === 'disagree'
                ? distilled.suggestedViewpoints?.disagree
                : st === 'neutral' || st === 'multi'
                  ? distilled.suggestedViewpoints?.neutral
                  : distilled.suggestedViewpoints?.agree;
            enrichedDto.debateIssue = [
              distilled.mainControversy,
              !enrichedDto.userViewpoint?.trim() && suggestedThesis
                ? `Luận điểm gợi mở: ${suggestedThesis}`
                : '',
            ]
              .filter(Boolean)
              .join(' — ');
          }
        }
      }
    }

    const result = await generateOpinionPair(enrichedDto, this.openai);
    if (
      autoExtractedTitle ||
      autoExtractedText ||
      autoSourceSummary ||
      autoSourceType ||
      autoSuggestedViewpoints
    ) {
      result.meta = {
        ...(result.meta || {}),
        ...(autoExtractedTitle ? { sourceTitle: autoExtractedTitle } : {}),
        ...(autoExtractedText ? { extractedText: autoExtractedText } : {}),
        ...(autoSourceSummary ? { sourceSummary: autoSourceSummary } : {}),
        ...(autoSourceType ? { sourceType: autoSourceType } : {}),
        ...(autoVideoAnalyzed !== undefined ? { videoAnalyzed: autoVideoAnalyzed } : {}),
        ...(autoSuggestedViewpoints ? { suggestedViewpoints: autoSuggestedViewpoints } : {}),
      };
    }
    return result;
  }

  rewriteOpinion(dto: OpinionRewriteDto) {
    return rewriteOpinionPair(dto, this.openai);
  }

  rewriteTeleprompterScript(dto: TeleprompterScriptRewriteDto) {
    return rewriteTeleprompterScript(dto.script, dto.mode, this.openai, dto.title);
  }

  scoreOpinionNaturalness(dto: OpinionScoreNaturalnessDto) {
    return scoreOpinionNaturalness(dto, this.openai);
  }

  suggestOpinionField(dto: OpinionSuggestFieldDto) {
    return suggestOpinionField(dto, this.openai);
  }

  checkPolicy(dto: CheckPolicyDto) {
    return checkAdPolicyRisk(dto);
  }

  score(dto: ScoreContentDto) {
    if (dto.mode === 'personal') {
      return scorePersonalContent(dto);
    }
    const policy = checkAdPolicyRisk({
      content: dto.content,
      platform: dto.platform,
      industryId: dto.industryId,
      industryName: dto.industryName,
      customIndustry: dto.customIndustry,
    });
    return { ...scoreAdContent(dto, policy), policy };
  }

  rewrite(dto: RewriteContentDto) {
    return rewriteContentVariant(dto, this.openai);
  }

  suggestInsights(dto: SuggestAdInsightsDto) {
    return suggestAdInsights(dto, this.openai);
  }

  suggestCta(dto: SuggestAdCtaDto) {
    return suggestAdCta(dto, this.openai);
  }

  suggestPersonalIdeas(dto: SuggestPersonalIdeasDto) {
    return suggestPersonalIdeas(dto, this.openai);
  }

  suggestPersonalTitles(dto: SuggestPersonalTitlesDto) {
    return suggestPersonalTitles(dto, this.openai);
  }

  checkFacebookPolicy(dto: FacebookPolicyCheckDto, organizationId?: string | null) {
    const input = this.normalizeFacebookPolicyInput(dto, organizationId);
    const hasMediaExtras = Boolean(
      input.imageOcrText?.trim() || input.transcript?.trim() || input.landingPageText?.trim(),
    );
    if (!hasMediaExtras) {
      return checkFacebookAdPolicy(input, this.openai);
    }

    const media = [];
    if (input.imageOcrText?.trim()) {
      media.push({
        mediaType: 'image' as const,
        ocrText: input.imageOcrText,
        transcript: '',
        caption: '',
        visualNotes: [],
        regions: [],
        findings: findingsFromMediaText(input.imageOcrText, 'img'),
        insufficientData: false,
        statusHint: 'OK' as const,
        warnings: [],
      });
    }
    if (input.transcript?.trim()) {
      media.push({
        mediaType: 'transcript' as const,
        ocrText: '',
        transcript: input.transcript,
        caption: '',
        visualNotes: [],
        regions: [],
        findings: findingsFromMediaText(input.transcript, 'tr'),
        insufficientData: false,
        statusHint: 'OK' as const,
        warnings: [],
      });
    }

    return checkFacebookAdPolicyMerged({
      input,
      media,
      landingImport: input.landingPageText?.trim()
        ? {
            sourceType: 'landing_page' as const,
            url: input.landingUrl || '',
            editable: true as const,
            primaryText: input.landingPageText,
            warnings: [],
            insufficientData: false,
            landing: analyzeLandingSignals('', input.landingPageText),
          }
        : undefined,
      openai: this.openai,
    });
  }

  rewriteFacebookPolicy(dto: FacebookPolicyRewriteDto, organizationId?: string | null) {
    const input = this.normalizeFacebookPolicyInput(dto, organizationId);
    const primaryText = input.primaryText?.trim() || input.contentToRewrite?.trim() || '';
    return rewriteFacebookAdPolicy(
      {
        ...input,
        primaryText: primaryText || input.primaryText,
      },
      this.openai,
    );
  }

  /** Map FE aliases; drop UI-only fields; org from JWT only. */
  private normalizeFacebookPolicyInput(
    dto: FacebookPolicyCheckDto,
    organizationId?: string | null,
  ) {
    const primaryText = [dto.primaryText, dto.content, dto.text, dto.adCopy, dto.contentToRewrite]
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .find((s) => s.length > 0);

    return {
      headline: dto.headline,
      primaryText: primaryText || dto.primaryText,
      description: dto.description,
      cta: dto.cta,
      productService: dto.productService,
      audience: dto.audience,
      country: dto.country,
      ageMin: dto.ageMin,
      ageMax: dto.ageMax,
      specialAdCategory: dto.specialAdCategory,
      brandName: dto.brandName,
      contentToRewrite: dto.contentToRewrite,
      imageOcrText: dto.imageOcrText,
      transcript: dto.transcript,
      landingPageText: dto.landingPageText,
      landingUrl: dto.landingUrl,
      organizationId: organizationId ?? null,
    };
  }

  async importFacebookPolicyUrl(
    dto: FacebookPolicyImportUrlDto,
    userId: string,
    organizationId: string,
  ) {
    try {
      return await importPolicyUrl({
        url: dto.url,
        urlKind: dto.urlKind,
        fanpageId: dto.fanpageId,
        userId,
        organizationId,
        prisma: this.prisma,
        config: this.config,
      });
    } catch (e) {
      throw new BadRequestException(e instanceof Error ? e.message : 'Import URL thất bại');
    }
  }

  async analyzeFacebookPolicyMedia(
    dto: FacebookPolicyAnalyzeMediaDto,
    file?: { buffer: Buffer; mimetype?: string; originalname?: string; size?: number },
    thumb?: { buffer: Buffer; mimetype?: string },
  ) {
    if (file?.buffer?.length) {
      const { assertUploadFile } = await import('../common/uploads/upload-policy');
      assertUploadFile('media', {
        originalname: file.originalname || 'media.bin',
        mimetype: file.mimetype,
        size: file.size ?? file.buffer.length,
      });
    }
    const mediaType =
      dto.mediaType ||
      (file?.mimetype?.startsWith('video/')
        ? 'video'
        : file?.mimetype?.startsWith('image/')
          ? 'image'
          : dto.transcript?.trim()
            ? 'transcript'
            : 'image');

    if (mediaType === 'transcript' || (!file && dto.transcript?.trim())) {
      return analyzePolicyTranscriptOnly({
        transcript: dto.transcript || '',
        caption: dto.caption,
      });
    }

    if (!file?.buffer?.length && !dto.transcript?.trim()) {
      return {
        mediaType,
        ocrText: '',
        transcript: '',
        caption: dto.caption || '',
        visualNotes: [],
        regions: [],
        findings: [],
        insufficientData: true,
        statusHint: 'INSUFFICIENT_DATA' as const,
        message: 'INSUFFICIENT_DATA: thiếu file hoặc transcript',
        warnings: ['Cần upload ảnh/video hoặc dán transcript.'],
      };
    }

    if (mediaType === 'video') {
      return analyzePolicyVideo({
        buffer: file?.buffer,
        mimeType: file?.mimetype,
        filename: file?.originalname,
        caption: dto.caption,
        manualTranscript: dto.transcript,
        thumbnailBuffer: thumb?.buffer,
        thumbnailMime: thumb?.mimetype,
        openai: this.openai,
      });
    }

    return analyzePolicyImage({
      buffer: file!.buffer,
      mimeType: file?.mimetype || 'image/jpeg',
      filename: file?.originalname,
      caption: dto.caption,
      openai: this.openai,
    });
  }

  status() {
    return {
      aiConfigured: this.openai.isConfigured(),
      model: this.openai.getDefaultModel(),
    };
  }
}
