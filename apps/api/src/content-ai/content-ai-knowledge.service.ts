import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RagKbService } from '../rag-kb/rag-kb.service';
import { ContentAiLlmService } from './content-ai-llm.service';

export type KnowledgeMode = 'all' | 'seo_kb' | 'rag_kb' | 'none';

export type TopicalNode = {
  id: string;
  title: string;
  keyword: string;
  secondaryKeywords?: string;
  searchIntent?: string;
  summary?: string;
  outline?: string;
  projectId?: string | null;
  projectStatus?: string | null;
  wpPostUrl?: string | null;
  seoScore?: number | null;
};

export type TopicalCluster = {
  id: string;
  name: string;
  keyword: string;
  nodes: TopicalNode[];
};

export type TopicalMapPayload = {
  id?: string;
  title: string;
  rootKeyword: string;
  targetWebsite?: string | null;
  seoKbId?: string | null;
  ragKbId?: string | null;
  pillar: TopicalNode;
  clusters: TopicalCluster[];
  usedFallback?: boolean;
};

export type KnowledgeSourceSnippet = {
  kind: 'seo_kb' | 'rag_kb' | 'topical_map';
  id: string;
  title: string;
  snippet: string;
  url?: string | null;
  score: number;
};

export type ResolvedKnowledgeResult = {
  contextText: string;
  tone: string | null;
  brandVoice: string | null;
  seoKbName: string | null;
  ragKbName: string | null;
  sources: KnowledgeSourceSnippet[];
  relatedInternalLinks: Array<{
    keyword: string;
    title: string;
    url: string | null;
    status: string;
    projectId: string;
  }>;
};

function normalizeNorm(raw?: string | null): string {
  return (raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeKnowledgeMode(raw?: string | null): KnowledgeMode {
  const clean = (raw || 'all').trim().toLowerCase();
  if (clean === 'seo_kb' || clean === 'rag_kb' || clean === 'none') return clean;
  return 'all';
}

function tokenize(raw: string): string[] {
  return (raw || '')
    .toLowerCase()
    .split(/[\s,;|/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

@Injectable()
export class ContentAiKnowledgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ragKb: RagKbService,
    private readonly llm: ContentAiLlmService,
  ) {}

  private async resolveOrganizationId(userId: string): Promise<string | null> {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { organizationId: true },
    });
    return u?.organizationId ?? null;
  }

  async listKnowledgeOptions(userId: string) {
    const organizationId = await this.resolveOrganizationId(userId);
    const [seoKbs, ragKbs, mapDocs, projects] = await Promise.all([
      this.prisma.seoAiKnowledgeBase.findMany({
        where: { userId },
        orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          name: true,
          description: true,
          tone: true,
          brandVoice: true,
          isDefault: true,
          updatedAt: true,
          documents: {
            where: { sourceType: { not: 'topical_map' } },
            select: { id: true },
          },
        },
      }),
      organizationId
        ? this.prisma.ragKnowledgeBase.findMany({
            where: { organizationId },
            orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
            select: {
              id: true,
              name: true,
              description: true,
              isDefault: true,
              updatedAt: true,
              _count: { select: { documents: true, sources: true } },
            },
          })
        : Promise.resolve([]),
      this.prisma.seoAiKnowledgeDocument.findMany({
        where: { userId, sourceType: 'topical_map' },
        orderBy: { updatedAt: 'desc' },
        take: 30,
      }),
      this.prisma.contentAiProject.findMany({
        where: { userId, deletedAt: null },
        select: {
          id: true,
          title: true,
          primaryKeyword: true,
          primaryKeywordNorm: true,
          status: true,
          wpPostUrl: true,
          seoScore: true,
        },
      }),
    ]);

    const projectByKw = new Map(
      projects.map((p) => [p.primaryKeywordNorm || normalizeNorm(p.primaryKeyword), p]),
    );

    const topicalMaps = mapDocs
      .map((doc) => {
        try {
          const parsed = JSON.parse(doc.contentText) as TopicalMapPayload;
          const enriched = this.attachProjectStatus(parsed, projectByKw);
          return {
            ...enriched,
            id: doc.id,
            title: enriched.title || doc.title,
            updatedAt: doc.updatedAt.toISOString(),
          };
        } catch {
          return null;
        }
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    return {
      seoKnowledgeBases: seoKbs.map((kb) => ({
        id: kb.id,
        name: kb.name,
        description: kb.description,
        tone: kb.tone,
        brandVoice: kb.brandVoice,
        isDefault: kb.isDefault,
        documentCount: kb.documents.length,
        updatedAt: kb.updatedAt,
      })),
      ragKnowledgeBases: ragKbs.map((kb) => ({
        id: kb.id,
        name: kb.name,
        description: kb.description,
        isDefault: kb.isDefault,
        documentCount: kb._count.documents,
        sourceCount: kb._count.sources,
        updatedAt: kb.updatedAt,
      })),
      topicalMaps,
    };
  }

  private attachProjectStatus(
    map: TopicalMapPayload,
    projectByKw: Map<
      string,
      {
        id: string;
        title: string;
        primaryKeyword: string;
        primaryKeywordNorm: string;
        status: string;
        wpPostUrl: string | null;
        seoScore: number | null;
      }
    >,
  ): TopicalMapPayload {
    const enrichNode = (node: TopicalNode): TopicalNode => {
      const match = projectByKw.get(normalizeNorm(node.keyword));
      return {
        ...node,
        projectId: match?.id ?? null,
        projectStatus: match ? (match.wpPostUrl ? 'published' : match.status) : 'unwritten',
        wpPostUrl: match?.wpPostUrl ?? null,
        seoScore: match?.seoScore ?? null,
      };
    };

    return {
      ...map,
      pillar: enrichNode(map.pillar),
      clusters: (map.clusters || []).map((cluster) => ({
        ...cluster,
        nodes: (cluster.nodes || []).map(enrichNode),
      })),
    };
  }

  async resolveKnowledgeContext(
    userId: string,
    opts: {
      keyword?: string;
      secondaryKeywords?: string;
      knowledgeMode?: string;
      seoKbId?: string;
      ragKbId?: string;
      topicalMapId?: string;
      topicalNodeId?: string;
    },
  ): Promise<ResolvedKnowledgeResult> {
    const mode = normalizeKnowledgeMode(opts.knowledgeMode);
    const query = [opts.keyword, opts.secondaryKeywords].filter(Boolean).join(' ').trim();
    const terms = tokenize(query);

    if (mode === 'none' && !opts.topicalMapId?.trim()) {
      return {
        contextText: '',
        tone: null,
        brandVoice: null,
        seoKbName: null,
        ragKbName: null,
        sources: [],
        relatedInternalLinks: [],
      };
    }

    const sources: KnowledgeSourceSnippet[] = [];
    let tone: string | null = null;
    let brandVoice: string | null = null;
    let seoKbName: string | null = null;
    let ragKbName: string | null = null;

    // 1. SeoAiKnowledgeBase + SeoAiKnowledgeDocument
    if (mode === 'all' || mode === 'seo_kb') {
      const selectedKb = opts.seoKbId?.trim()
        ? await this.prisma.seoAiKnowledgeBase.findFirst({
            where: { id: opts.seoKbId.trim(), userId },
          })
        : await this.prisma.seoAiKnowledgeBase.findFirst({
            where: { userId },
            orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
          });

      if (selectedKb) {
        tone = selectedKb.tone || null;
        brandVoice = selectedKb.brandVoice?.trim() || null;
        seoKbName = selectedKb.name;
      }

      let docs = await this.prisma.seoAiKnowledgeDocument.findMany({
        where: {
          userId,
          sourceType: { not: 'topical_map' },
          ...(opts.seoKbId?.trim()
            ? { kbId: opts.seoKbId.trim() }
            : selectedKb
              ? { kbId: selectedKb.id }
              : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 40,
      });

      if (docs.length === 0 && !opts.seoKbId?.trim()) {
        docs = await this.prisma.seoAiKnowledgeDocument.findMany({
          where: { userId, sourceType: { not: 'topical_map' } },
          orderBy: { createdAt: 'desc' },
          take: 40,
        });
      }

      const ranked = docs
        .map((d) => {
          const lower = `${d.title}\n${d.contentText}`.toLowerCase();
          const hits = terms.length
            ? terms.reduce((acc, t) => acc + (lower.includes(t) ? 1 : 0), 0)
            : 1;
          return { d, hits };
        })
        .sort((a, b) => b.hits - a.hits)
        .slice(0, 3);

      for (const { d, hits } of ranked) {
        sources.push({
          kind: 'seo_kb',
          id: d.id,
          title: d.title,
          snippet: d.contentText.slice(0, 1200),
          url: null,
          score: hits,
        });
      }
    }

    // 2. RagKnowledgeBase chunks (Chatbot / Website / Landing Page crawled RAG)
    if ((mode === 'all' || mode === 'rag_kb') && query) {
      const organizationId = await this.resolveOrganizationId(userId);
      if (organizationId) {
        const selectedRagKb = opts.ragKbId?.trim()
          ? await this.prisma.ragKnowledgeBase.findFirst({
              where: { id: opts.ragKbId.trim(), organizationId },
            })
          : null;
        ragKbName = selectedRagKb?.name ?? (opts.ragKbId?.trim() ? null : 'Tất cả kho RAG');

        const { results } = await this.ragKb.search(organizationId, {
          query,
          knowledgeBaseId: opts.ragKbId?.trim() || undefined,
        });
        for (const chunk of results.slice(0, 5)) {
          const excerpt = chunk.excerpt ?? chunk.content ?? '';
          if (
            sources.some(
              (s) => s.title === chunk.title && s.snippet.slice(0, 150) === excerpt.slice(0, 150),
            )
          ) {
            continue;
          }
          sources.push({
            kind: 'rag_kb',
            id: chunk.documentId,
            title: chunk.title,
            snippet: excerpt.slice(0, 900),
            url: chunk.url ?? null,
            score: chunk.score,
          });
        }
      }
    }

    // 3. Topical Knowledge Map context & sibling internal links
    let topicalContext = '';
    const relatedInternalLinks: ResolvedKnowledgeResult['relatedInternalLinks'] = [];
    if (opts.topicalMapId?.trim()) {
      const mapDoc = await this.prisma.seoAiKnowledgeDocument.findFirst({
        where: { id: opts.topicalMapId.trim(), userId, sourceType: 'topical_map' },
      });
      if (mapDoc) {
        try {
          const parsed = JSON.parse(mapDoc.contentText) as TopicalMapPayload;
          const allNodes: TopicalNode[] = [
            parsed.pillar,
            ...(parsed.clusters || []).flatMap((c) => c.nodes || []),
          ];
          const projects = await this.prisma.contentAiProject.findMany({
            where: { userId, deletedAt: null },
            select: {
              id: true,
              title: true,
              primaryKeyword: true,
              primaryKeywordNorm: true,
              status: true,
              wpPostUrl: true,
            },
          });
          const byKw = new Map(
            projects.map((p) => [p.primaryKeywordNorm || normalizeNorm(p.primaryKeyword), p]),
          );

          const activeNode =
            allNodes.find((n) => n.id === opts.topicalNodeId) ||
            allNodes.find((n) => normalizeNorm(n.keyword) === normalizeNorm(opts.keyword));

          const siblingLines: string[] = [];
          for (const node of allNodes) {
            if (activeNode && node.id === activeNode.id) continue;
            const proj = byKw.get(normalizeNorm(node.keyword));
            if (proj) {
              relatedInternalLinks.push({
                keyword: node.keyword,
                title: proj.title || node.title,
                url: proj.wpPostUrl,
                status: proj.wpPostUrl ? 'published' : proj.status,
                projectId: proj.id,
              });
            }
            siblingLines.push(
              `- ${node.title} (Từ khóa: "${node.keyword}"${proj?.wpPostUrl ? `, URL: ${proj.wpPostUrl}` : ''})`,
            );
          }

          topicalContext = [
            `[Sơ đồ tri thức chủ đề: ${parsed.title}]`,
            `Trụ cột chính (Pillar): ${parsed.pillar?.title} ("${parsed.pillar?.keyword}")`,
            activeNode
              ? `Vị trí bài hiện tại: ${activeNode.title} (${activeNode.searchIntent || 'SEO'})${activeNode.summary ? ` — ${activeNode.summary}` : ''}`
              : '',
            siblingLines.length
              ? `Các bài cùng cụm chủ đề (giữ ngữ cảnh nhất quán & gợi ý liên kết nội bộ khi phù hợp):\n${siblingLines.slice(0, 10).join('\n')}`
              : '',
          ]
            .filter(Boolean)
            .join('\n');

          sources.push({
            kind: 'topical_map',
            id: mapDoc.id,
            title: `Sơ đồ: ${parsed.title}`,
            snippet: topicalContext.slice(0, 900),
            url: null,
            score: 100,
          });
        } catch {
          /* ignore malformed map json */
        }
      }
    }

    const parts: string[] = [];
    if (tone || brandVoice) {
      parts.push(
        `[Giọng văn & Thương hiệu${seoKbName ? ` (${seoKbName})` : ''}]\n- Tone: ${tone || 'chuyen_nghiep'}${brandVoice ? `\n- Brand Voice: ${brandVoice}` : ''}`,
      );
    }
    for (const src of sources.filter((s) => s.kind !== 'topical_map').slice(0, 6)) {
      const prefix = src.kind === 'rag_kb' ? 'Kho RAG' : 'Tài liệu KB';
      parts.push(`[${prefix}: ${src.title}${src.url ? ` (${src.url})` : ''}]\n${src.snippet}`);
    }
    if (topicalContext) parts.push(topicalContext);

    return {
      contextText: parts.join('\n\n'),
      tone,
      brandVoice,
      seoKbName,
      ragKbName,
      sources,
      relatedInternalLinks,
    };
  }

  async getTopicalMap(userId: string, id: string) {
    const doc = await this.prisma.seoAiKnowledgeDocument.findFirst({
      where: { id, userId, sourceType: 'topical_map' },
    });
    if (!doc) throw new NotFoundException('Không tìm thấy Sơ đồ tri thức');
    const parsed = JSON.parse(doc.contentText) as TopicalMapPayload;
    const projects = await this.prisma.contentAiProject.findMany({
      where: { userId, deletedAt: null },
      select: {
        id: true,
        title: true,
        primaryKeyword: true,
        primaryKeywordNorm: true,
        status: true,
        wpPostUrl: true,
        seoScore: true,
      },
    });
    const projectByKw = new Map(
      projects.map((p) => [p.primaryKeywordNorm || normalizeNorm(p.primaryKeyword), p]),
    );
    return {
      ...this.attachProjectStatus(parsed, projectByKw),
      id: doc.id,
      title: parsed.title || doc.title,
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  async saveTopicalMap(userId: string, payload: TopicalMapPayload) {
    const title = (payload.title || payload.rootKeyword || '').trim().slice(0, 280);
    if (!title || !payload.rootKeyword?.trim()) {
      throw new BadRequestException('Sơ đồ tri thức phải có tên và từ khóa trụ cột.');
    }

    let kbId = payload.seoKbId?.trim() || '';
    if (kbId) {
      const owned = await this.prisma.seoAiKnowledgeBase.findFirst({
        where: { id: kbId, userId },
      });
      if (!owned) kbId = '';
    }
    if (!kbId) {
      const existingKb = await this.prisma.seoAiKnowledgeBase.findFirst({
        where: { userId },
        orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
      });
      if (existingKb) {
        kbId = existingKb.id;
      } else {
        const createdKb = await this.prisma.seoAiKnowledgeBase.create({
          data: {
            userId,
            name: 'Kho tri thức Content AI',
            description: 'Tự động tạo để lưu tài liệu & sơ đồ tri thức Content AI',
            isDefault: true,
          },
        });
        kbId = createdKb.id;
      }
    }

    const cleanPayload: TopicalMapPayload = {
      title,
      rootKeyword: payload.rootKeyword.trim(),
      targetWebsite: payload.targetWebsite || null,
      seoKbId: payload.seoKbId || null,
      ragKbId: payload.ragKbId || null,
      pillar: payload.pillar,
      clusters: Array.isArray(payload.clusters) ? payload.clusters : [],
    };
    const serialized = JSON.stringify(cleanPayload);

    const existingDoc = payload.id
      ? await this.prisma.seoAiKnowledgeDocument.findFirst({
          where: { id: payload.id, userId, sourceType: 'topical_map' },
        })
      : null;

    const saved = existingDoc
      ? await this.prisma.seoAiKnowledgeDocument.update({
          where: { id: existingDoc.id },
          data: {
            kbId,
            title,
            contentText: serialized,
            wordCount: serialized.length,
          },
        })
      : await this.prisma.seoAiKnowledgeDocument.create({
          data: {
            kbId,
            userId,
            title,
            sourceType: 'topical_map',
            contentText: serialized,
            wordCount: serialized.length,
          },
        });

    return this.getTopicalMap(userId, saved.id);
  }

  async deleteTopicalMap(userId: string, id: string) {
    const existing = await this.prisma.seoAiKnowledgeDocument.findFirst({
      where: { id, userId, sourceType: 'topical_map' },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy Sơ đồ tri thức');
    await this.prisma.seoAiKnowledgeDocument.delete({ where: { id } });
    return { ok: true, id };
  }

  async generateTopicalMap(
    userId: string,
    dto: {
      rootKeyword: string;
      targetWebsite?: string;
      seoKbId?: string;
      ragKbId?: string;
      knowledgeMode?: string;
      llmProvider?: string;
      clusterCount?: number;
      save?: boolean;
    },
  ) {
    const rootKw = (dto.rootKeyword || '').trim();
    if (!rootKw) {
      throw new BadRequestException('Vui lòng nhập từ khóa gốc để tạo Sơ đồ tri thức.');
    }

    const clusterCount = Math.min(6, Math.max(2, Number(dto.clusterCount || 3)));
    const kb = await this.resolveKnowledgeContext(userId, {
      keyword: rootKw,
      knowledgeMode: dto.knowledgeMode || 'all',
      seoKbId: dto.seoKbId,
      ragKbId: dto.ragKbId,
    });

    let generated: TopicalMapPayload | null = null;
    let usedFallback = false;

    try {
      const prompt = `Hãy xây dựng một Sơ đồ tri thức SEO (Topical Map) bằng tiếng Việt cho chủ đề trụ cột "${rootKw}"${dto.targetWebsite ? ` (Website: ${dto.targetWebsite})` : ''}.
${kb.contextText ? `\nDữ liệu tri thức doanh nghiệp hiện có:\n${kb.contextText}\n` : ''}
Yêu cầu trả về ĐÚNG 1 đối tượng JSON (không markdown fence) với cấu trúc:
{
  "title": "Sơ đồ tri thức: ${rootKw}",
  "pillar": {
    "id": "pillar",
    "title": "Tiêu đề bài Pillar chuẩn SEO",
    "keyword": "${rootKw}",
    "secondaryKeywords": "từ khóa phụ 1, từ khóa phụ 2, từ khóa phụ 3",
    "searchIntent": "Informational",
    "summary": "Tóm tắt nội dung trụ cột",
    "outline": "H2: Tổng quan...\nH2: Phân loại...\nH2: Kinh nghiệm thực tế...\nH2: FAQ"
  },
  "clusters": [
    {
      "id": "cluster_1",
      "name": "Tên nhánh chủ đề con",
      "keyword": "từ khóa nhánh",
      "nodes": [
        {
          "id": "node_1_1",
          "title": "Tiêu đề bài vệ tinh",
          "keyword": "từ khóa dài cụ thể",
          "secondaryKeywords": "từ khóa phụ 1, từ khóa phụ 2",
          "searchIntent": "Commercial",
          "summary": "Vai trò bổ trợ cho Pillar",
          "outline": "H2: ...\nH2: ...\nH2: Kết luận"
        }
      ]
    }
  ]
}
Tạo đúng ${clusterCount} clusters, mỗi cluster gồm 2-3 bài vệ tinh thực tế, không trùng từ khóa.`;

      const res = await this.llm.generateText(userId, {
        system:
          'Bạn là SEO Strategist chuyên xây dựng Topical Authority Map bằng tiếng Việt. Chỉ xuất JSON hợp lệ.',
        user: prompt,
        provider: dto.llmProvider || 'auto',
        temperature: 0.45,
        maxTokens: 3200,
      });

      const match = res.text.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]) as Partial<TopicalMapPayload>;
        if (parsed.pillar && Array.isArray(parsed.clusters) && parsed.clusters.length > 0) {
          generated = {
            title: parsed.title || `Sơ đồ tri thức: ${rootKw}`,
            rootKeyword: rootKw,
            targetWebsite: dto.targetWebsite || null,
            seoKbId: dto.seoKbId || null,
            ragKbId: dto.ragKbId || null,
            pillar: {
              id: parsed.pillar.id || 'pillar',
              title: parsed.pillar.title || `${rootKw} — Hướng dẫn toàn diện`,
              keyword: parsed.pillar.keyword || rootKw,
              secondaryKeywords: parsed.pillar.secondaryKeywords || '',
              searchIntent: parsed.pillar.searchIntent || 'Informational',
              summary: parsed.pillar.summary || '',
              outline: parsed.pillar.outline || '',
            },
            clusters: parsed.clusters.map((c, ci) => ({
              id: c.id || `cluster_${ci + 1}`,
              name: c.name || `Nhánh ${ci + 1}`,
              keyword: c.keyword || `${rootKw} ${ci + 1}`,
              nodes: Array.isArray(c.nodes)
                ? c.nodes.map((n, ni) => ({
                    id: n.id || `node_${ci + 1}_${ni + 1}`,
                    title: n.title || `${rootKw} - Chủ đề ${ci + 1}.${ni + 1}`,
                    keyword: n.keyword || `${rootKw} ${ni + 1}`,
                    secondaryKeywords: n.secondaryKeywords || '',
                    searchIntent: n.searchIntent || 'Informational',
                    summary: n.summary || '',
                    outline: n.outline || '',
                  }))
                : [],
            })),
          };
        }
      }
    } catch {
      generated = null;
    }

    if (!generated) {
      usedFallback = true;
      generated = this.buildFallbackMap(
        rootKw,
        dto.targetWebsite,
        dto.seoKbId,
        dto.ragKbId,
        kb.sources,
        clusterCount,
      );
    }

    if (dto.save !== false) {
      const saved = await this.saveTopicalMap(userId, generated);
      return { ...saved, usedFallback };
    }

    const projects = await this.prisma.contentAiProject.findMany({
      where: { userId, deletedAt: null },
      select: {
        id: true,
        title: true,
        primaryKeyword: true,
        primaryKeywordNorm: true,
        status: true,
        wpPostUrl: true,
        seoScore: true,
      },
    });
    const projectByKw = new Map(
      projects.map((p) => [p.primaryKeywordNorm || normalizeNorm(p.primaryKeyword), p]),
    );
    return {
      ...this.attachProjectStatus(generated, projectByKw),
      usedFallback,
    };
  }

  private buildFallbackMap(
    rootKw: string,
    targetWebsite: string | undefined,
    seoKbId: string | undefined,
    ragKbId: string | undefined,
    sources: KnowledgeSourceSnippet[],
    clusterCount: number,
  ): TopicalMapPayload {
    const sourceHints = sources
      .filter((s) => s.kind !== 'topical_map')
      .slice(0, 3)
      .map((s) => s.title);

    const templates = [
      {
        name: 'Kiến thức nền tảng & Tiêu chí lựa chọn',
        kwSuffix: 'là gì',
        nodes: [
          {
            title: `${rootKw} là gì? Quy trình & tiêu chuẩn cần biết`,
            kw: `${rootKw} là gì`,
            intent: 'Informational',
          },
          {
            title: `Kinh nghiệm chọn ${rootKw} phù hợp nhu cầu thực tế`,
            kw: `kinh nghiệm chọn ${rootKw}`,
            intent: 'Commercial',
          },
        ],
      },
      {
        name: 'Bảng giá, So sánh & Đánh giá',
        kwSuffix: 'bảng giá',
        nodes: [
          {
            title: `Báo giá ${rootKw} mới nhất & các yếu tố ảnh hưởng`,
            kw: `báo giá ${rootKw}`,
            intent: 'Transactional',
          },
          {
            title: `So sánh giải pháp ${rootKw} phổ biến hiện nay`,
            kw: `so sánh ${rootKw}`,
            intent: 'Commercial',
          },
        ],
      },
      {
        name: 'Hướng dẫn triển khai & Câu hỏi thường gặp',
        kwSuffix: 'hướng dẫn',
        nodes: [
          {
            title: `Hướng dẫn tối ưu ${rootKw} từng bước cho người mới`,
            kw: `hướng dẫn ${rootKw}`,
            intent: 'Informational',
          },
          {
            title: `Những sai lầm thường gặp khi làm ${rootKw} và cách khắc phục`,
            kw: `sai lầm khi làm ${rootKw}`,
            intent: 'Informational',
          },
        ],
      },
      {
        name: 'Ứng dụng thực tế theo ngành',
        kwSuffix: 'ứng dụng',
        nodes: [
          {
            title: `Case study triển khai ${rootKw} hiệu quả cho doanh nghiệp`,
            kw: `case study ${rootKw}`,
            intent: 'Commercial',
          },
          {
            title: `Checklist đánh giá chất lượng ${rootKw}`,
            kw: `checklist ${rootKw}`,
            intent: 'Informational',
          },
        ],
      },
    ];

    const clusters: TopicalCluster[] = templates.slice(0, clusterCount).map((tpl, idx) => {
      const kbTag = sourceHints[idx] ? ` (${sourceHints[idx]})` : '';
      return {
        id: `cluster_${idx + 1}`,
        name: `${tpl.name}${kbTag}`,
        keyword: `${rootKw} ${tpl.kwSuffix}`,
        nodes: tpl.nodes.map((n, ni) => ({
          id: `node_${idx + 1}_${ni + 1}`,
          title: n.title,
          keyword: n.kw,
          secondaryKeywords: `${rootKw}, ${n.kw}, tư vấn ${rootKw}`,
          searchIntent: n.intent,
          summary: `Bài vệ tinh thuộc nhánh "${tpl.name}" hỗ trợ bài trụ cột "${rootKw}".`,
          outline: `H2: Tổng quan về ${n.kw}\nH2: Các tiêu chí & lưu ý quan trọng\nH2: Câu hỏi thường gặp về ${n.kw}\nH2: Kết luận`,
        })),
      };
    });

    return {
      title: `Sơ đồ tri thức: ${rootKw}`,
      rootKeyword: rootKw,
      targetWebsite: targetWebsite || null,
      seoKbId: seoKbId || null,
      ragKbId: ragKbId || null,
      pillar: {
        id: 'pillar',
        title: `${rootKw}: Hướng dẫn toàn diện & Giải pháp tối ưu`,
        keyword: rootKw,
        secondaryKeywords: `${rootKw} là gì, báo giá ${rootKw}, kinh nghiệm ${rootKw}`,
        searchIntent: 'Informational',
        summary: `Bài trụ cột trung tâm kết nối các chủ đề con của "${rootKw}".`,
        outline: `H2: ${rootKw} là gì?\nH2: Lợi ích & tiêu chí lựa chọn ${rootKw}\nH2: Chi phí và giải pháp triển khai\nH2: Câu hỏi thường gặp (FAQ)\nH2: Kết luận`,
      },
      clusters,
      usedFallback: true,
    };
  }
}
