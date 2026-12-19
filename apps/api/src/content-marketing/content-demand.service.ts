import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import {
  auditDraftGrounding,
  buildGroundedDemandDraftContent,
  classifyDemandCategory,
  clusterDemandFromMessages,
  evaluateSourceSupplements,
  matchGroundingSources,
  redactConversationPii,
  type DemandGroundingSource,
  type RedactedDemandCluster,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { ContentContextService } from './content-context.service';
import { OpenAiService } from '../openai/openai.service';

export type SuggestDemandInput = {
  days?: number;
  limit?: number;
  botId?: string;
  productName?: string;
};

export type GenerateDemandDraftInput = {
  targetType?: 'AUTO_POST' | 'ARTICLE' | 'VIDEO_SCRIPT' | 'EMAIL';
  category?: string;
  customQuestion?: string;
  productId?: string;
  productName?: string;
  audienceSegment?: string;
  campaignKey?: string;
  campaignName?: string;
  goal?: string;
  missionId?: string;
  useAiPolish?: boolean;
};

@Injectable()
export class ContentDemandService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentContext: ContentContextService,
    @Optional() private readonly openai?: OpenAiService,
  ) {}

  private async loadOrgGroundingData(
    organizationId: string,
    opts?: { days?: number; botId?: string },
  ): Promise<{
    messages: Array<{ message: string; createdAt: Date }>;
    sources: DemandGroundingSource[];
    products: Array<{ id: string; name: string; price: number }>;
  }> {
    const days = Math.min(90, Math.max(1, opts?.days ?? 30));
    const since = new Date(Date.now() - days * 86_400_000);

    const [rawMessages, ragDocs, chatbotKbs, products, services] = await Promise.all([
      this.prisma.chatbotMessage.findMany({
        where: {
          createdAt: { gte: since },
          conversation: {
            organizationId,
            ...(opts?.botId ? { botId: opts.botId } : {}),
          },
          OR: [{ direction: 'INBOUND' }, { senderType: 'CUSTOMER' }, { role: 'user' }],
        },
        // Tuyệt đối không select visitorPhone / visitorName / externalUserId để hạn chế PII
        select: {
          message: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      this.prisma.ragKbDocument.findMany({
        where: { organizationId, status: 'ready' },
        select: { id: true, title: true, content: true, url: true },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      }),
      this.prisma.chatbotKnowledgeSource.findMany({
        where: { organizationId, status: 'active' },
        select: { id: true, title: true, content: true, url: true },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      }),
      this.prisma.salesProduct.findMany({
        where: { organizationId, isActive: true },
        select: { id: true, name: true, price: true, unit: true, note: true },
        take: 60,
      }),
      this.prisma.service.findMany({
        where: { organizationId, isActive: true },
        select: { id: true, name: true, price: true, durationMinutes: true, description: true },
        take: 60,
      }),
    ]);

    const sources: DemandGroundingSource[] = [
      ...ragDocs.map((d) => ({
        sourceType: 'RAG_KB_DOC' as const,
        sourceId: d.id,
        title: d.title,
        excerpt: redactConversationPii((d.content || '').slice(0, 600)),
        url: d.url ?? null,
        hasPromoInfo: /(?:ưu đãi|khuyến mãi|giảm\s*\d+%|tặng|voucher)/i.test(
          `${d.title} ${d.content ?? ''}`,
        ),
        hasEvidenceInfo:
          /(?:chứng nhận|fda|bộ y tế|hiệu quả|feedback|ca thực tế|nghiên cứu)/i.test(
            `${d.title} ${d.content ?? ''}`,
          ),
      })),
      ...chatbotKbs.map((k) => ({
        sourceType: 'CHATBOT_KB_SOURCE' as const,
        sourceId: k.id,
        title: k.title,
        excerpt: redactConversationPii((k.content || '').slice(0, 600)),
        url: k.url ?? null,
        hasPromoInfo: /(?:ưu đãi|khuyến mãi|giảm\s*\d+%|tặng|voucher)/i.test(
          `${k.title} ${k.content ?? ''}`,
        ),
        hasEvidenceInfo:
          /(?:chứng nhận|fda|bộ y tế|hiệu quả|feedback|ca thực tế|nghiên cứu)/i.test(
            `${k.title} ${k.content ?? ''}`,
          ),
      })),
      ...products.map((p) => {
        const priceNum = Number(p.price ?? 0);
        return {
          sourceType: 'SALES_PRODUCT' as const,
          sourceId: p.id,
          title: `Sản phẩm: ${p.name}`,
          excerpt: redactConversationPii(
            `${p.name} (${p.unit ?? 'sp'})${p.note ? ` — ${p.note}` : ''}`,
          ),
          priceVnd: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : null,
          hasPromoInfo: /(?:ưu đãi|khuyến mãi|giảm\s*\d+%|tặng)/i.test(p.note ?? ''),
        };
      }),
      ...services.map((s) => {
        const priceNum = Number(s.price ?? 0);
        return {
          sourceType: 'SERVICE' as const,
          sourceId: s.id,
          title: `Dịch vụ: ${s.name}`,
          excerpt: redactConversationPii(
            `${s.name} (${s.durationMinutes} phút)${s.description ? ` — ${s.description}` : ''}`,
          ),
          priceVnd: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : null,
          hasEvidenceInfo: /(?:chứng nhận|fda|bộ y tế|kiểm chứng|bảo hành)/i.test(
            s.description ?? '',
          ),
        };
      }),
    ];

    const catalogProducts = [
      ...products.map((p) => ({ id: p.id, name: p.name, price: Number(p.price ?? 0) })),
      ...services.map((s) => ({ id: s.id, name: s.name, price: Number(s.price ?? 0) })),
    ];

    return { messages: rawMessages, sources, products: catalogProducts };
  }

  /**
   * Đọc hội thoại + tri thức đúng tổ chức (ẩn PII), gom nhóm trở ngại/câu hỏi phổ biến
   * và chỉ rõ nguồn đối chiếu hoặc hạng mục giá/ưu đãi/bằng chứng đang thiếu nguồn.
   */
  async suggestFromDemand(user: AuthUser, input: SuggestDemandInput = {}) {
    const data = await this.loadOrgGroundingData(user.organizationId, {
      days: input.days,
      botId: input.botId,
    });

    const clusters = clusterDemandFromMessages({
      messages: data.messages,
      sources: data.sources,
      maxClusters: Math.min(10, Math.max(1, input.limit ?? 6)),
    });

    const suggestions = clusters.map((c) => {
      const preview = buildGroundedDemandDraftContent({
        cluster: c,
        productName: input.productName ?? data.products[0]?.name ?? null,
      });
      return {
        ...c,
        draftPreview: {
          title: preview.title,
          emailSubject: preview.emailSubject,
          needsHumanSupplement: preview.needsHumanSupplement,
        },
      };
    });

    return {
      organizationId: user.organizationId,
      analyzedMessagesCount: data.messages.length,
      availableSourcesCount: data.sources.length,
      piiMinimized: true,
      suggestions,
    };
  }

  /**
   * Sinh nội dung từ nhu cầu thật và LƯU VÀO DẠNG NHÁP + LUỒNG DUYỆT HIỆN CÓ.
   * Không bao giờ tự xuất bản hoặc tự chèn vào mission đã được phê duyệt.
   */
  async generateAndSaveDraft(user: AuthUser, input: GenerateDemandDraftInput) {
    const targetType = input.targetType ?? 'AUTO_POST';
    const data = await this.loadOrgGroundingData(user.organizationId);

    const clusters = clusterDemandFromMessages({
      messages: data.messages,
      sources: data.sources,
      maxClusters: 10,
    });

    let chosenCluster: RedactedDemandCluster | undefined;
    if (input.customQuestion?.trim()) {
      const cleanQ = redactConversationPii(input.customQuestion.trim());
      const { category, buyingStage } = classifyDemandCategory(cleanQ);
      const matchedSources = matchGroundingSources(cleanQ, data.sources);
      const missingSupplements = evaluateSourceSupplements({
        category,
        questionText: cleanQ,
        matchedSources,
      });
      chosenCluster = {
        clusterKey: `demand:custom:${category.toLowerCase()}`,
        category,
        title: `Giải đáp nhu cầu: ${cleanQ.slice(0, 90)}`,
        frequency: 1,
        recommendedBuyingStage: buyingStage,
        sampleQuestions: [cleanQ],
        piiRedacted: true,
        matchedSources,
        missingSupplements,
        needsHumanSupplement: missingSupplements.length > 0,
      };
    } else if (input.category) {
      const upCat = input.category.trim().toUpperCase();
      chosenCluster = clusters.find((c) => c.category === upCat);
    } else {
      chosenCluster = clusters[0];
    }

    if (!chosenCluster) {
      chosenCluster = {
        clusterKey: 'demand:general_faq',
        category: 'GENERAL_FAQ',
        title: 'Giải đáp nhu cầu khách hàng (cần bổ sung dữ liệu hội thoại)',
        frequency: 0,
        recommendedBuyingStage: 'AWARENESS',
        sampleQuestions: ['Khách hàng cần thêm thông tin giải đáp dịch vụ/sản phẩm'],
        piiRedacted: true,
        matchedSources: data.sources.slice(0, 3),
        missingSupplements: evaluateSourceSupplements({
          category: 'EFFECTIVENESS_EVIDENCE',
          questionText: 'hiệu quả dịch vụ',
          matchedSources: data.sources.slice(0, 3),
        }),
        needsHumanSupplement: true,
      };
    }

    const built = buildGroundedDemandDraftContent({
      cluster: chosenCluster,
      productName: input.productName ?? data.products[0]?.name ?? null,
    });

    let bodyText = built.bodyText;
    let htmlBody = built.htmlBody;
    let videoScript = built.videoScript;
    const allSupplements = [...chosenCluster.missingSupplements];

    if (input.useAiPolish && this.openai?.isConfigured?.()) {
      try {
        const aiText = await this.openai.chatCompletion({
          messages: [
            {
              role: 'system',
              content:
                'Biên tập câu trả lời ngắn gọn, trung thực bằng tiếng Việt dựa STRICT trên thông tin nguồn được cung cấp. Tuyệt đối KHÔNG bịa giá, ưu đãi hay cam kết 100%; giữ nguyên các nhãn [CẦN BỔ SUNG ...] và không thêm thông tin cá nhân.',
            },
            {
              role: 'user',
              content: bodyText,
            },
          ],
          maxTokens: 700,
          temperature: 0.3,
        });
        if (aiText?.trim()) {
          const audited = auditDraftGrounding({
            draftText: aiText.trim(),
            matchedSources: chosenCluster.matchedSources,
          });
          bodyText = audited.sanitizedText;
          for (const w of audited.ungroundedWarnings) {
            if (!allSupplements.some((s) => s.kind === w.kind)) {
              allSupplements.push(w);
              bodyText += `\n${w.marker} ${w.reason}`;
            }
          }
          htmlBody = bodyText
            .split(/\r?\n/)
            .filter(Boolean)
            .map((l) => `<p>${l}</p>`)
            .join('\n');
          videoScript = bodyText;
        }
      } catch {
        // Fallback an toàn về bản nháp có đối chiếu nguồn deterministic
      }
    } else {
      const audited = auditDraftGrounding({
        draftText: bodyText,
        matchedSources: chosenCluster.matchedSources,
      });
      bodyText = audited.sanitizedText;
      for (const w of audited.ungroundedWarnings) {
        if (!allSupplements.some((s) => s.kind === w.kind)) {
          allSupplements.push(w);
        }
      }
    }

    // Kiểm tra trước missionId nếu muốn đính kèm vào luồng duyệt Autopilot
    let targetMission: { id: string; status: string } | null = null;
    if (input.missionId) {
      const m = await this.prisma.marketingMission.findFirst({
        where: { id: input.missionId, organizationId: user.organizationId },
        select: { id: true, status: true },
      });
      if (!m) {
        throw new NotFoundException('Không tìm thấy Marketing Mission trong tổ chức');
      }
      if (!['PENDING', 'DRAFT', 'GENERATING', 'READY_FOR_APPROVAL'].includes(m.status)) {
        throw new ForbiddenException(
          `Mission đang ở trạng thái ${m.status}; không được tự chèn nháp mới vào mission đã phê duyệt/đang chạy.`,
        );
      }
      targetMission = m;
    }

    let createdResourceId: string;
    let draftStatus = 'DRAFT';

    if (targetType === 'ARTICLE') {
      const row = await this.prisma.contentAiProject.create({
        data: {
          userId: user.id,
          title: built.title.slice(0, 500),
          primaryKeyword: redactConversationPii(chosenCluster.sampleQuestions[0] ?? built.title).slice(0, 500),
          brandName: input.productName ?? undefined,
          content: htmlBody,
          status: 'draft',
          payloadJson: {
            demandGrounding: {
              clusterKey: chosenCluster.clusterKey,
              category: chosenCluster.category,
              piiRedacted: true,
              needsHumanSupplement: allSupplements.length > 0,
              missingSupplements: allSupplements,
              matchedSources: chosenCluster.matchedSources.map((s) => ({
                sourceType: s.sourceType,
                sourceId: s.sourceId,
                title: s.title,
                url: s.url ?? null,
              })),
            },
          } as unknown as Prisma.InputJsonValue,
        },
      });
      createdResourceId = row.id;
      draftStatus = row.status;
    } else if (targetType === 'VIDEO_SCRIPT') {
      const row = await this.prisma.contentTeleprompterSource.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          sourceType: 'demand_grounded',
          sourceTitle: built.title.slice(0, 500),
          originalScript: videoScript,
          editedScript: videoScript,
          videoHook: redactConversationPii(chosenCluster.sampleQuestions[0] ?? ''),
          facebookPost: bodyText,
          estimatedDuration: Math.max(15, Math.round((videoScript.split(/\s+/).length / 150) * 60)),
        },
      });
      createdResourceId = row.id;
      draftStatus = 'DRAFT';
    } else if (targetType === 'EMAIL') {
      const row = await this.prisma.emailCampaign.create({
        data: {
          organizationId: user.organizationId,
          name: built.title.slice(0, 200),
          subject: built.emailSubject.slice(0, 250),
          status: 'DRAFT',
          createdByUserId: user.id,
        },
      });
      createdResourceId = row.id;
      draftStatus = row.status;
    } else {
      const row = await this.prisma.autoPost.create({
        data: {
          userId: user.id,
          organizationId: user.organizationId,
          postType: 'BEAUTY_KNOWLEDGE',
          topic: built.title.slice(0, 250),
          caption: bodyText,
          spaService: input.productName ?? data.products[0]?.name ?? null,
          targetAudience: input.audienceSegment ?? null,
          status: 'DRAFT',
          scheduledAt: null,
        },
      });
      createdResourceId = row.id;
      draftStatus = row.status;
    }

    // Gắn Prompt 9.1 metadata ngữ cảnh (tương thích ngược) vào bản nháp vừa tạo
    const ctxResult = await this.contentContext.upsertResourceContext(user, {
      resourceType: targetType,
      resourceId: createdResourceId,
      productId: input.productId ?? null,
      productName: input.productName ?? data.products[0]?.name ?? null,
      audienceSegment: input.audienceSegment ?? null,
      buyingStage: chosenCluster.recommendedBuyingStage,
      goal: input.goal ?? `Giải đáp ${chosenCluster.category}`,
      campaignKey: input.campaignKey ?? null,
      campaignName: input.campaignName ?? null,
    });

    // Nếu gắn vào mission chờ duyệt, lưu vào MarketingMissionAsset ở trạng thái DRAFT để đi qua luồng duyệt hiện có
    let missionAssetId: string | null = null;
    if (targetMission) {
      const entityType =
        targetType === 'AUTO_POST'
          ? 'auto_post'
          : targetType === 'VIDEO_SCRIPT'
            ? 'content_teleprompter_source'
            : targetType === 'EMAIL'
              ? 'email_campaign'
              : 'content_ai_project';
      const asset = await this.prisma.marketingMissionAsset.create({
        data: {
          organizationId: user.organizationId,
          missionId: targetMission.id,
          module: targetType === 'EMAIL' ? 'EMAIL' : 'CONTENT',
          assetType: 'CONTENT_DRAFT',
          entityType,
          entityId: createdResourceId,
          status: 'DRAFT',
          adapter: 'ContentDemandService',
          metadataJson: {
            piiRedacted: true,
            needsHumanSupplement: allSupplements.length > 0,
            missingSupplements: allSupplements,
            sourceIds: chosenCluster.matchedSources.map((s) => `${s.sourceType}:${s.sourceId}`),
            contentContext: ctxResult.context,
          } as unknown as Prisma.InputJsonValue,
        },
      });
      missionAssetId = asset.id;
    }

    await this.prisma.auditLog.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        action: 'CONTENT_DEMAND_DRAFT_CREATED',
        entityType: targetType,
        entityId: createdResourceId,
        metadata: {
          category: chosenCluster.category,
          draftStatus,
          piiRedacted: true,
          needsHumanSupplement: allSupplements.length > 0,
          missingSupplementKinds: allSupplements.map((s) => s.kind),
          matchedSourceCount: chosenCluster.matchedSources.length,
          missionAssetId,
        } as Prisma.InputJsonValue,
      },
    });

    return {
      resourceType: targetType,
      resourceId: createdResourceId,
      draftStatus,
      approvalRequired: true,
      savedToApprovalQueue: Boolean(missionAssetId),
      missionAssetId,
      piiRedacted: true,
      needsHumanSupplement: allSupplements.length > 0,
      missingSupplements: allSupplements,
      matchedSources: chosenCluster.matchedSources,
      context: ctxResult.context,
      preview: {
        title: built.title,
        bodyText,
        videoScript,
        emailSubject: built.emailSubject,
      },
    };
  }
}
