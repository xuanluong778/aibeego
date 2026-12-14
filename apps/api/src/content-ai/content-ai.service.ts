import { SeoArticleQuota } from '../seo-settings/seo-article-quota';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { Prisma } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import { decryptSecret } from '../seo-settings/seo-crypto.util';
import { safeFetch, UnsafeUrlError } from '../seo-settings/safe-fetch.util';
import {
  parseBulkKeywordsText,
  parseCsvRows,
  parseXlsxRows,
  rowsToBulkItems,
  type ParsedBulkRow,
} from './bulk-import.util';
import { ContentAiLlmService } from './content-ai-llm.service';
import { ContentAiKnowledgeService } from './content-ai-knowledge.service';
import { ContentAiSkillsService } from './content-ai-skills.service';
import { computeSeoScore, slugifyVi, stripHtml } from './content-ai-seo-scorer';
import {
  evaluateDuplicateCandidate,
  extractCoreSearchQuery,
  type DuplicateMatchType,
} from './content-ai-duplicate.util';
import type {
  BulkAddKeywordsDto,
  BulkCancelScheduleDto,
  BulkDeleteDto,
  BulkFetchImagesDto,
  BulkPublishDto,
  BulkScheduleDto,
  BulkWriteDto,
  CauFetchUrlDto,
  CauGenerateDto,
  CauPublishDto,
  CauRestoreDto,
  CauScanPostsDto,
  CauUpdateSnapshotDto,
  DuplicateCheckDto,
  GenerateContentDto,
  InternalLinkApplyDto,
  InternalLinkSuggestDto,
  OutlineReferenceDto,
  PublishWordpressDto,
  SaveContentAiProjectDto,
  SeoAutofixDto,
  SeoScoreDto,
  SuggestFieldDto,
  WebImageSearchDto,
} from './dto/content-ai.dto';

function normalizeWebsiteHost(raw?: string | null): string {
  const s = (raw || '').trim();
  if (!s) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return (
      s
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0] ?? ''
    );
  }
}

function normalizeKeyword(raw?: string | null): string {
  return (raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function cleanAiHtml(raw: string): string {
  let s = (raw || '').trim();
  s = s
    .replace(/^```html\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return s;
}

export function countPlainWordsFromHtml(html: string): number {
  const plain = stripHtml(html);
  return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
}

export function buildWordBudgetPromptBlock(targetWc: number, wordCountMode?: string): string {
  const safeTarget = Math.max(200, Math.round(targetWc || 1000));
  const minTarget =
    wordCountMode === 'auto' ? Math.round(safeTarget * 0.9) : Math.round(safeTarget * 0.93);
  const maxTarget = Math.round(safeTarget * 1.12);
  const introWc = Math.max(90, Math.min(180, Math.round(safeTarget * 0.1)));
  const outroWc = Math.max(80, Math.min(160, Math.round(safeTarget * 0.08)));
  const faqWc = Math.max(120, Math.min(260, Math.round(safeTarget * 0.14)));
  const bodyWc = Math.max(250, safeTarget - introWc - outroWc - faqWc);
  const sectionCount = safeTarget >= 1800 ? 6 : safeTarget >= 1300 ? 5 : 4;
  const perSection = Math.round(bodyWc / sectionCount);

  return [
    `- Độ dài BẮT BUỘC: tổng số từ văn bản thuần (KHÔNG tính thẻ HTML) phải đạt khoảng ${safeTarget} từ (trong ngưỡng ${minTarget}–${maxTarget} từ, tuyệt đối KHÔNG viết ngắn/tóm tắt dưới ${minTarget} từ).`,
    `- Phân bổ dung lượng từng phần để đủ ${safeTarget} từ:`,
    `  + Mở bài: ~${introWc} từ.`,
    `  + Thân bài (~${bodyWc} từ): triển khai đầy đủ ${sectionCount} phần <h2> chính, mỗi phần <h2> gồm 2–3 tiểu mục <h3> kèm 3–4 đoạn văn phân tích chuyên sâu, ví dụ thực tế, tiêu chí/bảng so sánh (~${perSection} từ cho mỗi phần <h2>).`,
    `  + Câu hỏi thường gặp (FAQ): ~${faqWc} từ.`,
    `  + Kết luận: ~${outroWc} từ.`,
  ].join('\n');
}

export function insertHtmlBeforeClosingSections(baseHtml: string, additionHtml: string): string {
  const cleanExtra = (additionHtml || '').replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi, '').trim();
  if (!cleanExtra) return baseHtml;
  const trimmedBase = (baseHtml || '').trim();
  if (!trimmedBase) return cleanExtra;

  const minAnchorOffset = Math.floor(trimmedBase.length * 0.35);
  const closingRe =
    /<h2\b[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:câu\s*hỏi\s*thường\s*gặp|faq|hỏi\s*đáp|kết\s*luận|tổng\s*kết|lời\s*kết)(?:(?!<\/h2>)[\s\S])*?<\/h2>/gi;
  let match: RegExpExecArray | null;
  let insertAt = -1;
  while ((match = closingRe.exec(trimmedBase)) !== null) {
    if (match.index >= minAnchorOffset) {
      insertAt = match.index;
      break;
    }
  }
  if (insertAt > 0) {
    return `${trimmedBase.slice(0, insertAt).trimEnd()}\n\n${cleanExtra}\n\n${trimmedBase.slice(insertAt).trimStart()}`;
  }
  return `${trimmedBase}\n\n${cleanExtra}`;
}

function articleMaxTokensBudget(targetWc: number): number {
  return Math.min(14000, Math.max(6500, Math.round((targetWc || 1000) * 5)));
}

@Injectable()
export class ContentAiService implements OnModuleInit, OnModuleDestroy {
  private readonly cancelledJobs = new Set<string>();
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private runningScheduler = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: ContentAiLlmService,
    private readonly knowledge: ContentAiKnowledgeService,
    private readonly skills: ContentAiSkillsService,
  ) {}

  onModuleInit() {
    this.schedulerTimer = setInterval(() => {
      void this.processDueSchedules();
    }, 30_000);
  }

  onModuleDestroy() {
    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
  }

  private async safeOutboundFetch(
    url: string,
    init: RequestInit = {},
    opts: { timeoutMs?: number; allowPrivate?: boolean } = {},
  ): Promise<Response> {
    try {
      return await safeFetch(url, init, opts);
    } catch (err) {
      if (err instanceof UnsafeUrlError) {
        throw new BadRequestException(err.message);
      }
      throw err;
    }
  }

  private async processDueSchedules() {
    if (this.runningScheduler) return;
    this.runningScheduler = true;
    try {
      const due = await this.prisma.contentAiPublishSchedule.findMany({
        where: { status: 'scheduled', scheduledAt: { lte: new Date() } },
        include: { project: true },
        take: 5,
      });
      for (const item of due) {
        if (!item.publishingSiteId || !item.project) continue;
        try {
          const pubRes = await this.publishToWordpress(item.userId, {
            projectId: item.projectId,
            siteId: item.publishingSiteId,
            title: item.project.title || item.project.primaryKeyword,
            slug: item.project.slug || undefined,
            content: item.project.content || '',
            metaDescription: item.project.metaDescription || undefined,
            categoryId: item.wpCategoryId || undefined,
            postStatus: item.postStatus || 'publish',
          });
          await this.prisma.contentAiPublishSchedule.update({
            where: { id: item.id },
            data: {
              status: 'published',
              wpPostId: pubRes.wpPostId ?? null,
              wpPostUrl: pubRes.wpPostUrl ?? null,
              publishedAt: new Date(),
            },
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Lỗi đăng theo lịch';
          await this.prisma.contentAiPublishSchedule.update({
            where: { id: item.id },
            data: { status: 'failed', errorMessage: msg.slice(0, 500) },
          });
          await this.prisma.contentAiProject
            .update({ where: { id: item.projectId }, data: { status: 'error' } })
            .catch(() => {});
        }
      }
    } catch {
      /* keep timer alive */
    } finally {
      this.runningScheduler = false;
    }
  }

  async health() {
    const [projectsCount, jobsCount, schedulesCount, snapshotsCount] = await Promise.all([
      this.prisma.contentAiProject.count({ where: { deletedAt: null } }),
      this.prisma.contentAiGenerationJob.count(),
      this.prisma.contentAiPublishSchedule.count(),
      this.prisma.contentAiAutoUpdateSnapshot.count(),
    ]);
    return {
      ok: true,
      module: 'content-ai',
      counts: {
        projects: projectsCount,
        jobs: jobsCount,
        schedules: schedulesCount,
        snapshots: snapshotsCount,
      },
    };
  }

  async getBootstrap(userId: string) {
    const [
      user,
      connectedSites,
      recentProjects,
      projectCount,
      scheduleCount,
      userSetting,
      apiKeysCount,
      skillBootstrap,
    ] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: { select: { name: true } },
        },
      }),
      this.prisma.seoPublishingSite.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          name: true,
          platform: true,
          siteUrl: true,
          siteUrlNorm: true,
          username: true,
          status: true,
          categoriesJson: true,
        },
      }),
      this.prisma.contentAiProject.findMany({
        where: { userId, deletedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 20,
        select: {
          id: true,
          title: true,
          slug: true,
          primaryKeyword: true,
          secondaryKeywords: true,
          metaDescription: true,
          tags: true,
          targetWebsite: true,
          targetWebsiteNorm: true,
          targetWordCount: true,
          actualWordCount: true,
          wordCountMode: true,
          llmProvider: true,
          wpCategoryId: true,
          wpCategoryName: true,
          status: true,
          mode: true,
          seoScore: true,
          wpPostId: true,
          wpPostUrl: true,
          updatedAt: true,
        },
      }),
      this.prisma.contentAiProject.count({ where: { userId, deletedAt: null } }),
      this.prisma.contentAiPublishSchedule.count({ where: { userId } }),
      this.prisma.seoUserSetting.findUnique({ where: { userId } }),
      this.prisma.seoUserApiKey.count({ where: { userId, enabled: true } }),
      this.skills.listActiveSkillsForBootstrap(userId),
    ]);

    const quota = await new SeoArticleQuota(this.prisma).status(userId);
    return {
      user: user
        ? {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role?.name ?? 'USER',
            plan: quota.plan,
            subscriptionStatus: quota.subscriptionStatus,
          }
        : null,
      articleQuota: quota,
      connectedSites,
      recentProjects,
      userSetting,
      apiKeysCount,
      writingSkills: skillBootstrap.items,
      defaultWritingSkillId: skillBootstrap.defaultWritingSkillId,
      stats: {
        totalProjects: projectCount,
        totalSchedules: scheduleCount,
      },
    };
  }

  async listProjects(
    userId: string,
    query: {
      targetWebsite?: string;
      mode?: string;
      search?: string;
      limit?: number;
      offset?: number;
    },
  ) {
    const where: Prisma.ContentAiProjectWhereInput = {
      userId,
      deletedAt: null,
      ...(query.mode ? { mode: query.mode } : {}),
      ...(query.targetWebsite
        ? { targetWebsiteNorm: normalizeWebsiteHost(query.targetWebsite) }
        : {}),
      ...(query.search?.trim()
        ? {
            OR: [
              { title: { contains: query.search.trim(), mode: 'insensitive' } },
              { primaryKeyword: { contains: query.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const take = Math.min(100, Math.max(1, Number(query.limit ?? 30)));
    const skip = Math.max(0, Number(query.offset ?? 0));
    const [items, total] = await Promise.all([
      this.prisma.contentAiProject.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.contentAiProject.count({ where }),
    ]);
    return { items, total };
  }

  async getProject(userId: string, id: string) {
    const item = await this.prisma.contentAiProject.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!item) throw new NotFoundException('Không tìm thấy bài viết');
    return item;
  }

  async saveProject(userId: string, dto: SaveContentAiProjectDto) {
    const kw = (dto.primaryKeyword || '').trim();
    if (!kw) throw new BadRequestException('Từ khóa chính là bắt buộc');

    const title = (dto.title || kw).trim();
    const slug = (dto.slug || slugifyVi(kw || title)).trim();
    const content = dto.content ?? '';
    const seo = computeSeoScore({
      primaryKeyword: kw,
      title,
      slug,
      metaDescription: dto.metaDescription,
      content,
      targetWordCount: dto.targetWordCount ?? 1000,
    });

    const data: Prisma.ContentAiProjectUncheckedCreateInput = {
      userId,
      title,
      slug,
      primaryKeyword: kw,
      primaryKeywordNorm: normalizeKeyword(kw),
      secondaryKeywords: dto.secondaryKeywords?.trim() || null,
      metaDescription: dto.metaDescription?.trim() || null,
      tags: dto.tags?.trim() || null,
      targetWebsite: dto.targetWebsite?.trim() || null,
      targetWebsiteNorm: normalizeWebsiteHost(dto.targetWebsite),
      brandName: dto.brandName?.trim() || null,
      competitorUrl: dto.competitorUrl?.trim() || null,
      outlineContent: dto.outlineContent ?? null,
      content,
      targetWordCount: dto.targetWordCount ?? 1000,
      actualWordCount: seo.stats.words,
      wordCountMode: dto.wordCountMode || '1000',
      llmProvider: dto.llmProvider || 'auto',
      wpCategoryId: dto.wpCategoryId || null,
      wpCategoryName: dto.wpCategoryName || null,
      featuredImageUrl: dto.featuredImageUrl || null,
      status: dto.status || (seo.stats.words > 50 ? 'ready' : 'draft'),
      mode: dto.mode || 'single',
      seoScore: seo.score,
      seoAnalysisJson: seo as unknown as Prisma.InputJsonValue,
    };

    const knowledgeConfig =
      dto.knowledgeMode || dto.seoKbId || dto.ragKbId || dto.topicalMapId || dto.topicalNodeId
        ? {
            knowledgeMode: dto.knowledgeMode || 'all',
            seoKbId: dto.seoKbId || null,
            ragKbId: dto.ragKbId || null,
            topicalMapId: dto.topicalMapId || null,
            topicalNodeId: dto.topicalNodeId || null,
          }
        : undefined;

    const rawSkillId = dto.writingSkillId;
    const hasWritingSkillPatch = rawSkillId !== undefined;
    const trimmedSkillId = rawSkillId?.trim() || '';
    const savedWritingSkillId = !hasWritingSkillPatch
      ? undefined
      : trimmedSkillId === 'none' || trimmedSkillId === '__none__' || !trimmedSkillId
        ? null
        : trimmedSkillId;

    if (dto.id) {
      const existing = await this.prisma.contentAiProject.findFirst({
        where: { id: dto.id, userId, deletedAt: null },
      });
      if (existing) {
        const prevPayload =
          existing.payloadJson &&
          typeof existing.payloadJson === 'object' &&
          !Array.isArray(existing.payloadJson)
            ? (existing.payloadJson as Record<string, unknown>)
            : {};
        const nextPayload =
          knowledgeConfig || hasWritingSkillPatch
            ? ({
                ...prevPayload,
                ...(knowledgeConfig ? { knowledgeConfig } : {}),
                ...(hasWritingSkillPatch ? { writingSkillId: savedWritingSkillId } : {}),
              } as Prisma.InputJsonValue)
            : undefined;
        const preservedStatus =
          !dto.status && existing.status === 'published' ? 'published' : data.status;
        return this.prisma.contentAiProject.update({
          where: { id: existing.id },
          data: {
            ...data,
            status: preservedStatus,
            ...(nextPayload ? { payloadJson: nextPayload } : {}),
            id: existing.id,
            userId,
          },
        });
      }
    }

    const createPayload =
      knowledgeConfig || hasWritingSkillPatch
        ? ({
            ...(knowledgeConfig ? { knowledgeConfig } : {}),
            ...(hasWritingSkillPatch ? { writingSkillId: savedWritingSkillId } : {}),
          } as Prisma.InputJsonValue)
        : undefined;

    return this.prisma.contentAiProject.create({
      data: {
        ...data,
        ...(createPayload ? { payloadJson: createPayload } : {}),
      },
    });
  }

  async deleteProject(userId: string, id: string) {
    const existing = await this.prisma.contentAiProject.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy dự án');
    await this.prisma.contentAiProject.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { ok: true, id };
  }

  async duplicateCheck(userId: string, dto: DuplicateCheckDto) {
    const rawKw = (dto.primaryKeyword || '').trim();
    const siteNorm = normalizeWebsiteHost(dto.targetWebsite);
    if (!rawKw) {
      return {
        found: false,
        matches: [],
        checkedSources: { localProjects: 0, websitePosts: 0, websiteChecked: false },
        message: 'Hãy nhập từ khóa chính trước để kiểm tra trùng.',
      };
    }

    type DuplicateMatchItem = {
      id: string;
      title: string;
      primaryKeyword: string;
      url?: string | null;
      source: 'website' | 'project';
      sourceLabel: string;
      matchType: DuplicateMatchType;
      matchLabel: string;
      similarity: number;
      reason: string;
      status?: string;
    };

    const collected: DuplicateMatchItem[] = [];
    const seenKeys = new Set<string>();
    const normalizeUrlKey = (u?: string | null) =>
      (u || '')
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/\/+$/, '');

    // 1. Scan local Content SEO projects (matching siteNorm OR projects without targetWebsiteNorm)
    const localCandidates = await this.prisma.contentAiProject.findMany({
      where: {
        userId,
        deletedAt: null,
        ...(dto.excludeProjectId ? { id: { not: dto.excludeProjectId } } : {}),
        ...(siteNorm
          ? {
              OR: [{ targetWebsiteNorm: siteNorm }, { targetWebsiteNorm: '' }],
            }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: 250,
      select: {
        id: true,
        title: true,
        slug: true,
        primaryKeyword: true,
        secondaryKeywords: true,
        targetWebsite: true,
        wpPostUrl: true,
        status: true,
        updatedAt: true,
      },
    });

    for (const c of localCandidates) {
      const ev = evaluateDuplicateCandidate(rawKw, {
        title: c.title,
        primaryKeyword: c.primaryKeyword,
        secondaryKeywords: c.secondaryKeywords,
        slug: c.slug,
        url: c.wpPostUrl,
      });
      if (!ev.matched) continue;
      const urlKey = normalizeUrlKey(c.wpPostUrl);
      const dedupeKey = urlKey ? `url:${urlKey}` : `proj:${c.id}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      collected.push({
        id: c.id,
        title: c.title || c.primaryKeyword,
        primaryKeyword: c.primaryKeyword,
        url: c.wpPostUrl || null,
        source: 'project',
        sourceLabel: c.status === 'published' ? 'Dự án đã đăng' : 'Dự án Content SEO',
        matchType: ev.matchType,
        matchLabel: ev.matchLabel,
        similarity: ev.similarity,
        reason: ev.reason,
        status: c.status,
      });
    }

    // 2. Scan live Target Website (connected publishing site OR direct targetWebsite URL)
    let websiteChecked = false;
    let websitePostsScanned = 0;
    let websiteError: string | undefined;

    const matchedSite = siteNorm
      ? await this.prisma.seoPublishingSite.findFirst({
          where: { userId, siteUrlNorm: siteNorm },
        })
      : null;

    const targetBaseUrl = matchedSite?.siteUrl
      ? matchedSite.siteUrl.replace(/\/+$/, '')
      : dto.targetWebsite?.trim()
        ? (/^https?:\/\//i.test(dto.targetWebsite.trim())
            ? dto.targetWebsite.trim()
            : `https://${dto.targetWebsite.trim()}`
          ).replace(/\/+$/, '')
        : '';

    const platform = (matchedSite?.platform || 'wordpress').trim().toLowerCase();

    if (targetBaseUrl) {
      const liveItems: Array<{
        id: string;
        title: string;
        slug?: string;
        url: string;
        sourceLabel: string;
      }> = [];
      const seenLiveUrl = new Set<string>();
      const pushLive = (item: {
        id: string;
        title: string;
        slug?: string;
        url: string;
        sourceLabel: string;
      }) => {
        const k = normalizeUrlKey(item.url);
        if (!k || seenLiveUrl.has(k)) return;
        seenLiveUrl.add(k);
        liveItems.push(item);
      };

      try {
        if (platform === 'wordpress') {
          const wpHeaders: Record<string, string> = { Accept: 'application/json' };
          const cred = matchedSite?.credentialEncrypted
            ? decryptSecret(matchedSite.credentialEncrypted)
            : '';
          if (matchedSite?.username && cred) {
            wpHeaders['Authorization'] = `Basic ${Buffer.from(
              `${matchedSite.username}:${cred}`,
              'utf8',
            ).toString('base64')}`;
          }

          const coreKw = extractCoreSearchQuery(rawKw);
          const fullSlug = slugifyVi(rawKw);
          const coreSlug = slugifyVi(coreKw);

          const wpUrls: Array<{ kind: 'search' | 'post' | 'page'; url: string }> = [
            {
              kind: 'search',
              url: `${targetBaseUrl}/wp-json/wp/v2/search?per_page=30&search=${encodeURIComponent(rawKw)}`,
            },
          ];
          if (fullSlug) {
            wpUrls.push({
              kind: 'post',
              url: `${targetBaseUrl}/wp-json/wp/v2/posts?per_page=5&slug=${encodeURIComponent(fullSlug)}`,
            });
            wpUrls.push({
              kind: 'page',
              url: `${targetBaseUrl}/wp-json/wp/v2/pages?per_page=5&slug=${encodeURIComponent(fullSlug)}`,
            });
          }
          if (coreKw && coreKw.toLowerCase() !== rawKw.toLowerCase()) {
            wpUrls.push({
              kind: 'search',
              url: `${targetBaseUrl}/wp-json/wp/v2/search?per_page=30&search=${encodeURIComponent(coreKw)}`,
            });
            if (coreSlug && coreSlug !== fullSlug) {
              wpUrls.push({
                kind: 'post',
                url: `${targetBaseUrl}/wp-json/wp/v2/posts?per_page=5&slug=${encodeURIComponent(coreSlug)}`,
              });
            }
          }

          const responses = await Promise.allSettled(
            wpUrls.map(async (q) => {
              const r = await this.safeOutboundFetch(
                q.url,
                { headers: wpHeaders },
                { timeoutMs: 7000 },
              );
              if (!r.ok) return { kind: q.kind, ok: false, items: [] as AnyWpItem[] };
              const data = (await r.json().catch(() => [])) as AnyWpItem[];
              return { kind: q.kind, ok: true, items: Array.isArray(data) ? data : [] };
            }),
          );

          type AnyWpItem = {
            id?: number | string;
            title?: string | { rendered?: string };
            url?: string;
            link?: string;
            slug?: string;
            subtype?: string;
          };

          for (const settled of responses) {
            if (settled.status !== 'fulfilled' || !settled.value.ok) continue;
            websiteChecked = true;
            for (const it of settled.value.items) {
              const titleText = stripHtml(
                typeof it.title === 'string' ? it.title : it.title?.rendered || '',
              ).trim();
              const link = (it.url || it.link || '').trim();
              if (!titleText || !link) continue;
              pushLive({
                id: `wp_${settled.value.kind}_${it.id ?? link}`,
                title: titleText,
                slug: it.slug,
                url: link,
                sourceLabel:
                  it.subtype === 'page' || settled.value.kind === 'page'
                    ? 'Website (Trang WP)'
                    : 'Website (Bài viết WP)',
              });
            }
          }
        } else if (
          (platform === 'haravan' || platform === 'shopify' || platform === 'sapo') &&
          matchedSite
        ) {
          const token = decryptSecret(matchedSite.credentialEncrypted);
          const cats = Array.isArray(matchedSite.categoriesJson)
            ? (matchedSite.categoriesJson as Array<{ id?: string; slug?: string }>)
            : [];
          const blogId = (matchedSite.username || cats[0]?.id || '').trim();
          if (token && blogId && /^\d+$/.test(blogId)) {
            const articlesUrl =
              platform === 'haravan'
                ? `https://apis.haravan.com/web/blogs/${blogId}/articles.json?limit=100`
                : platform === 'shopify'
                  ? `${targetBaseUrl}/admin/api/2024-10/blogs/${blogId}/articles.json?limit=100`
                  : `${targetBaseUrl}/admin/blogs/${blogId}/articles.json?limit=100`;
            const apiHeaders: Record<string, string> =
              platform === 'haravan'
                ? { Accept: 'application/json', Authorization: `Bearer ${token}` }
                : platform === 'shopify'
                  ? { Accept: 'application/json', 'X-Shopify-Access-Token': token }
                  : { Accept: 'application/json', 'X-Sapo-Access-Token': token };

            const r = await this.safeOutboundFetch(
              articlesUrl,
              { headers: apiHeaders },
              { timeoutMs: 8000 },
            );
            if (r.ok) {
              websiteChecked = true;
              const json = (await r.json().catch(() => ({}))) as {
                articles?: Array<{ id?: number; title?: string; handle?: string; alias?: string }>;
              };
              const blogSlug = cats.find((c) => c.id === blogId)?.slug || blogId;
              for (const art of json.articles || []) {
                const handle = art.handle || art.alias || String(art.id || '');
                const url = `${targetBaseUrl}/blogs/${blogSlug}/${handle}`;
                if (!art.title) continue;
                pushLive({
                  id: `${platform}_${art.id ?? handle}`,
                  title: art.title,
                  slug: handle,
                  url,
                  sourceLabel: `Website (${platform.toUpperCase()})`,
                });
              }
            }
          }
        }
      } catch (err) {
        websiteError =
          err instanceof Error ? err.message : 'Không thể truy vấn bài viết trên website đích';
      }

      websitePostsScanned = liveItems.length;
      for (const live of liveItems) {
        const ev = evaluateDuplicateCandidate(rawKw, {
          title: live.title,
          slug: live.slug,
          url: live.url,
        });
        if (!ev.matched) continue;
        const urlKey = normalizeUrlKey(live.url);
        if (seenKeys.has(`url:${urlKey}`)) continue;
        seenKeys.add(`url:${urlKey}`);
        collected.push({
          id: live.id,
          title: live.title,
          primaryKeyword: rawKw,
          url: live.url,
          source: 'website',
          sourceLabel: live.sourceLabel,
          matchType: ev.matchType,
          matchLabel: ev.matchLabel,
          similarity: ev.similarity,
          reason: ev.reason,
          status: 'published',
        });
      }
    }

    collected.sort((a, b) => b.similarity - a.similarity);
    const topMatches = collected.slice(0, 8);
    const exactCount = topMatches.filter((m) => m.matchType === 'exact').length;
    const intentCount = topMatches.filter((m) => m.matchType === 'shared_intent').length;
    const relatedCount = topMatches.filter((m) => m.matchType === 'related_intent').length;

    let message: string;
    if (topMatches.length > 0) {
      const parts: string[] = [];
      if (exactCount > 0) parts.push(`${exactCount} bài trùng chính xác`);
      if (intentCount > 0) parts.push(`${intentCount} bài chung Search Intent`);
      if (relatedCount > 0) parts.push(`${relatedCount} bài cùng chủ đề rộng`);
      message = `Phát hiện ${topMatches.length} bài viết trùng / chung intent cho "${rawKw}" (${parts.join(', ')}). Nên cập nhật bài cũ thay vì tạo bài mới tránh ăn thịt từ khóa.`;
    } else {
      message = `Chưa phát hiện bài trùng hay chung intent cho "${rawKw}" (đã kiểm tra ${localCandidates.length} dự án${websiteChecked ? ` & ${websitePostsScanned} bài liên quan trên ${siteNorm || targetBaseUrl}` : ''}).`;
    }

    return {
      found: topMatches.length > 0,
      matches: topMatches,
      checkedSources: {
        localProjects: localCandidates.length,
        websitePosts: websitePostsScanned,
        websiteChecked,
        ...(websiteError ? { websiteError } : {}),
      },
      message,
    };
  }

  async suggestField(userId: string, dto: SuggestFieldDto) {
    const kw = (dto.primaryKeyword || '').trim();
    if (!kw) throw new BadRequestException('Vui lòng nhập Từ khóa chính trước.');

    const resolvedKb = await this.knowledge.resolveKnowledgeContext(userId, {
      keyword: kw,
      secondaryKeywords: dto.secondaryKeywords,
      knowledgeMode: dto.knowledgeMode,
      seoKbId: dto.seoKbId,
      ragKbId: dto.ragKbId,
      topicalMapId: dto.topicalMapId,
      topicalNodeId: dto.topicalNodeId,
    });
    const kbPrompt = resolvedKb.contextText
      ? `\nTham khảo dữ liệu & Sơ đồ tri thức sau (nếu phù hợp):\n${resolvedKb.contextText}\n`
      : '';

    const resolvedSkill = await this.skills.resolveSkillForGeneration(userId, dto.writingSkillId, {
      forBrief: true,
    });
    const skillCtx = this.skills.buildPromptContext(resolvedSkill);
    const skillPrompt = skillCtx.userPromptBlock
      ? `\nÁp dụng Skill viết bài sau cho gợi ý này:\n${skillCtx.userPromptBlock}\n`
      : '';

    const field = (dto.field || '').trim();
    const targetWc = dto.targetWordCount || 1000;

    let instruction = '';
    if (field === 'title') {
      instruction = `Đề xuất 1 tiêu đề bài viết SEO hấp dẫn bằng tiếng Việt (50-65 ký tự), có chứa chính xác từ khóa "${kw}". Chỉ trả về duy nhất 1 dòng tiêu đề, không giải thích, không dấu ngoặc kép.`;
    } else if (field === 'secondary_keywords') {
      instruction = `Liệt kê 6-8 từ khóa phụ LSI/long-tail bằng tiếng Việt liên quan đến "${kw}". Trả về trên 1 dòng, ngăn cách bằng dấu phẩy (,). Không đánh số, không giải thích.`;
    } else if (field === 'meta_description') {
      instruction = `Viết 1 đoạn Meta Description chuẩn SEO bằng tiếng Việt (135-158 ký tự) cho từ khóa "${kw}"${dto.title ? ` và tiêu đề "${dto.title}"` : ''}. Có CTA nhẹ, chứa từ khóa chính. Chỉ trả về đoạn mô tả, không dấu ngoặc kép.`;
    } else if (field === 'tags') {
      instruction = `Đề xuất 4-6 thẻ Tags ngắn gọn bằng tiếng Việt cho bài viết về "${kw}". Trả về trên 1 dòng, ngăn cách bằng dấu phẩy (,).`;
    } else if (field === 'outline_content') {
      instruction = `Tạo dàn ý (Outline) chuẩn SEO bằng tiếng Việt cho bài viết dài khoảng ${targetWc} từ về chủ đề "${kw}"${dto.title ? ` (Tiêu đề: ${dto.title})` : ''}. Dùng format rõ ràng H2:, H3: cho từng mục, gồm Mở bài, 4-6 mục H2 chính kèm các H3 chi tiết, FAQ và Kết luận. Chỉ trả về dàn ý.`;
    } else {
      throw new BadRequestException(`Field gợi ý không hỗ trợ: ${field}`);
    }

    const res = await this.llm.generateText(userId, {
      system: [
        'Bạn là chuyên gia SEO & Content Marketing tại Việt Nam. Trả lời trực tiếp, súc tích, đúng format yêu cầu.',
        skillCtx.systemInstruction,
      ]
        .filter(Boolean)
        .join(' '),
      user: `${instruction}${kbPrompt}${skillPrompt}`,
      provider: dto.llmProvider,
      temperature: 0.6,
      maxTokens: 1200,
    });

    const value = res.text.replace(/^["']|["']$/g, '').trim();
    return {
      field,
      value,
      slug: undefined,
      provider: res.provider,
      model: res.model,
    };
  }

  async outlineReference(userId: string, dto: OutlineReferenceDto) {
    const rawUrl = (dto.url || '').trim();
    if (!rawUrl) throw new BadRequestException('Vui lòng nhập link đối thủ');
    let parsed: URL;
    try {
      parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    } catch {
      throw new BadRequestException('URL đối thủ không hợp lệ');
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new BadRequestException('Chỉ hỗ trợ http/https');
    }

    try {
      const res = await this.safeOutboundFetch(
        parsed.href,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml',
          },
        },
        { timeoutMs: 10000, allowPrivate: false },
      );
      if (!res.ok) {
        throw new BadRequestException(`Trang đối thủ trả về HTTP ${res.status}`);
      }
      const html = await res.text();
      const headingMatches = [...html.matchAll(/<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/gi)];
      const headings = headingMatches
        .map((m) => ({
          tag: (m[1] ?? '').toUpperCase(),
          text: stripHtml(m[2] ?? ''),
        }))
        .filter((h) => h.text.length >= 3 && h.text.length <= 200)
        .slice(0, 40);

      if (headings.length === 0) {
        return {
          ok: true,
          headingsCount: 0,
          outline: dto.primaryKeyword
            ? `H2: Tổng quan về ${dto.primaryKeyword}\nH2: Kinh nghiệm lựa chọn ${dto.primaryKeyword}\nH2: Câu hỏi thường gặp`
            : '',
          message: 'Không trích xuất được thẻ H1-H3 từ URL đối thủ.',
        };
      }

      const outline = headings
        .map((h) => `${h.tag === 'H3' ? '  H3' : h.tag}: ${h.text}`)
        .join('\n');

      return {
        ok: true,
        headingsCount: headings.length,
        outline,
        message: `Đã trích xuất ${headings.length} tiêu đề H1–H3 từ ${parsed.hostname}.`,
      };
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException(
        `Không thể đọc trang đối thủ: ${err instanceof Error ? err.message : 'Timeout'}`,
      );
    }
  }

  async startGeneration(userId: string, dto: GenerateContentDto) {
    const kw = (dto.primaryKeyword || '').trim();
    if (!kw) throw new BadRequestException('Từ khóa chính là bắt buộc');

    const resolvedSkill = await this.skills.resolveSkillForGeneration(userId, dto.writingSkillId);

    const quotaReference = 'single:' + crypto.randomUUID();
    await new SeoArticleQuota(this.prisma).reserve(userId, [quotaReference]);
    try {
      // Ensure project record exists immediately
      const project = await this.saveProject(userId, {
        id: dto.projectId,
        title: dto.title || kw,
        slug: dto.slug || slugifyVi(kw),
        primaryKeyword: kw,
        secondaryKeywords: dto.secondaryKeywords,
        metaDescription: dto.metaDescription,
        tags: dto.tags,
        targetWebsite: dto.targetWebsite,
        outlineContent: dto.outlineContent,
        targetWordCount: dto.targetWordCount ?? 1000,
        wordCountMode: dto.wordCountMode || '1000',
        llmProvider: dto.llmProvider || 'auto',
        wpCategoryId: dto.wpCategoryId,
        wpCategoryName: dto.wpCategoryName,
        featuredImageUrl: dto.featuredImageUrl,
        status: 'writing',
        mode: 'single',
        knowledgeMode: dto.knowledgeMode,
        seoKbId: dto.seoKbId,
        ragKbId: dto.ragKbId,
        topicalMapId: dto.topicalMapId,
        topicalNodeId: dto.topicalNodeId,
        writingSkillId: dto.writingSkillId ?? (resolvedSkill ? resolvedSkill.id : 'none'),
      });

      const job = await this.prisma.contentAiGenerationJob.create({
        data: {
          userId,
          projectId: project.id,
          jobType: 'single_write',
          state: 'queued',
          progress: 5,
          message: 'Đang khởi tạo pipeline AI viết bài...',
          requestPayload: dto as unknown as Prisma.InputJsonValue,
        },
      });

      // Run async generation without blocking HTTP response
      void this.runSingleWriteJob(job.id, userId, project.id, dto, quotaReference);

      return {
        jobId: job.id,
        projectId: project.id,
        state: 'queued',
        progress: 5,
      };
    } catch (error) {
      await new SeoArticleQuota(this.prisma).release(userId, [quotaReference]);
      throw error;
    }
  }

  private async runSingleWriteJob(
    jobId: string,
    userId: string,
    projectId: string,
    dto: GenerateContentDto,
    quotaReference: string,
  ) {
    let generated = false;
    const updateJob = async (patch: Prisma.ContentAiGenerationJobUpdateInput) => {
      await this.prisma.contentAiGenerationJob.update({
        where: { id: jobId },
        data: patch,
      });
    };

    try {
      await updateJob({
        state: 'running',
        progress: 15,
        startedAt: new Date(),
        message: 'Đang chuẩn bị dàn ý, từ khóa & Knowledge Base...',
      });

      if (this.cancelledJobs.has(jobId)) {
        await updateJob({ state: 'cancelled', message: 'Đã dừng theo yêu cầu.' });
        return;
      }

      const kw = dto.primaryKeyword.trim();
      const targetWc =
        dto.targetWordCount && dto.targetWordCount >= 200 ? dto.targetWordCount : 1000;
      const resolvedKb = await this.knowledge.resolveKnowledgeContext(userId, {
        keyword: kw,
        secondaryKeywords: dto.secondaryKeywords,
        knowledgeMode: dto.knowledgeMode,
        seoKbId: dto.seoKbId,
        ragKbId: dto.ragKbId,
        topicalMapId: dto.topicalMapId,
        topicalNodeId: dto.topicalNodeId,
      });
      const kbContext = resolvedKb.contextText;

      const resolvedSkill = await this.skills.resolveSkillForGeneration(userId, dto.writingSkillId);
      const skillCtx = this.skills.buildPromptContext(resolvedSkill);
      const briefSkillBlock =
        resolvedSkill && resolvedSkill.appliesToBrief ? skillCtx.userPromptBlock : '';

      let title = (dto.title || '').trim();
      let slug = (dto.slug || '').trim();
      let meta = (dto.metaDescription || '').trim();
      let outline = (dto.outlineContent || '').trim();

      if (!title || !meta || !outline) {
        await updateJob({ progress: 30, message: 'AI đang gợi ý Title, Meta & Outline SEO...' });
        const briefRes = await this.llm.generateText(userId, {
          system: [
            'Bạn là chuyên gia SEO. Hãy trả về JSON hợp lệ theo mẫu {"title":"...","metaDescription":"...","outline":"..."} bằng tiếng Việt.',
            briefSkillBlock ? skillCtx.systemInstruction : '',
          ]
            .filter(Boolean)
            .join(' '),
          user: `Từ khóa chính: "${kw}". Từ khóa phụ: "${dto.secondaryKeywords || ''}". Độ dài mục tiêu: ${targetWc} từ.${kbContext ? `\nKnowledge Base:\n${kbContext}` : ''}${briefSkillBlock ? `\n\n${briefSkillBlock}` : ''}`,
          provider: dto.llmProvider,
          temperature: 0.5,
          maxTokens: 1500,
        });
        try {
          const jsonMatch = briefRes.text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]) as {
              title?: string;
              metaDescription?: string;
              outline?: string;
            };
            if (!title && parsed.title) title = parsed.title;
            if (!meta && parsed.metaDescription) meta = parsed.metaDescription;
            if (!outline && parsed.outline) outline = parsed.outline;
          }
        } catch {
          /* fallback below */
        }
        if (!title) title = `${kw} - Hướng dẫn chi tiết chuẩn SEO mới nhất`;
        if (!slug) slug = slugifyVi(kw);
      }

      if (this.cancelledJobs.has(jobId)) {
        await updateJob({ state: 'cancelled', message: 'Đã dừng theo yêu cầu.' });
        return;
      }

      await updateJob({
        progress: 55,
        message: resolvedSkill
          ? `AI đang viết bài theo Skill "${resolvedSkill.name}" (~${targetWc} từ)...`
          : `AI đang viết nội dung bài SEO (~${targetWc} từ)...`,
      });

      const tokenBudget = articleMaxTokensBudget(targetWc);
      const wordBudgetBlock = buildWordBudgetPromptBlock(targetWc, dto.wordCountMode);
      const writePrompt = `Hãy viết một bài viết SEO hoàn chỉnh bằng tiếng Việt định dạng HTML sạch (chỉ gồm các thẻ <p>, <h2>, <h3>, <ul>, <ol>, <li>, <table>, <thead>, <tbody>, <tr>, <th>, <td>, <strong>, <blockquote> — KHÔNG bọc <html>, <head>, <body>, KHÔNG kèm markdown \`\`\`html).

Thông tin bài viết:
- Từ khóa chính: ${kw}
- Tiêu đề bài viết: ${title}
- Từ khóa phụ: ${dto.secondaryKeywords || 'Tự bổ sung từ khóa liên quan tự nhiên'}
- Website mục tiêu: ${dto.targetWebsite || 'Chưa chỉ định'}
${wordBudgetBlock}
${outline ? `- Dàn ý cần bám sát:\n${outline}` : ''}
${kbContext ? `- Dữ liệu tham khảo chính xác từ Knowledge Base của doanh nghiệp:\n${kbContext}` : ''}
${skillCtx.userPromptBlock ? `\n${skillCtx.userPromptBlock}` : ''}

Yêu cầu SEO & Chất lượng:
1. Mở bài hấp dẫn, nhắc từ khóa chính tự nhiên ngay đoạn đầu.
2. Chia các mục <h2> và <h3> logic, triển khai chi tiết chuyên sâu từng ý, mỗi đoạn văn 2-4 câu dễ đọc.
3. Có ít nhất 1 danh sách gạch đầu dòng (<ul>) hoặc bảng so sánh/thông số (<table>) hữu ích cho người đọc.
4. Có phần "Câu hỏi thường gặp (FAQ)" và "Kết luận" tổng kết rõ ràng.
5. Mật độ từ khóa tự nhiên khoảng 0.8% - 1.8%. Không nhồi nhét từ khóa.`;

      const articleRes = await this.llm.generateText(userId, {
        system: [
          'Bạn là Senior SEO Content Writer tiếng Việt. Xuất HTML bài viết sạch, chuẩn WordPress Gutenberg/Classic Editor, chuyên sâu, đầy đủ độ dài yêu cầu và chuẩn SEO.',
          skillCtx.systemInstruction,
        ]
          .filter(Boolean)
          .join(' '),
        user: writePrompt,
        provider: dto.llmProvider,
        temperature: 0.65,
        maxTokens: tokenBudget,
      });

      if (resolvedSkill) {
        this.skills.recordSkillUsage(resolvedSkill.id);
      }

      if (this.cancelledJobs.has(jobId)) {
        await updateJob({ state: 'cancelled', message: 'Đã dừng theo yêu cầu.' });
        return;
      }

      const expanded = await this.ensureTargetWordCount({
        userId,
        html: articleRes.text,
        targetWc,
        wordCountMode: dto.wordCountMode,
        primaryKeyword: kw,
        title,
        secondaryKeywords: dto.secondaryKeywords,
        kbContext,
        skillCtx,
        provider: dto.llmProvider,
        maxTokens: tokenBudget,
        isCancelled: () => this.cancelledJobs.has(jobId),
        onExpandProgress: async (currentWords, pass) => {
          await updateJob({
            progress: Math.min(86, 68 + pass * 8),
            message: `Bài mới đạt ${currentWords}/${targetWc} từ — AI đang viết bổ sung để đủ ${targetWc} từ (lần ${pass})...`,
          });
        },
      });

      if (this.cancelledJobs.has(jobId)) {
        await updateJob({ state: 'cancelled', message: 'Đã dừng theo yêu cầu.' });
        return;
      }

      const contentHtml = expanded.html;
      const seo = computeSeoScore({
        primaryKeyword: kw,
        title,
        slug: slug || slugifyVi(kw),
        metaDescription: meta,
        content: contentHtml,
        targetWordCount: targetWc,
      });

      await updateJob({ progress: 90, message: 'Đang chấm điểm SEO & lưu bài viết...' });

      const updatedProject = await this.prisma.contentAiProject.update({
        where: { id: projectId },
        data: {
          title,
          slug: slug || slugifyVi(kw),
          metaDescription: meta || null,
          outlineContent: outline || null,
          content: contentHtml,
          actualWordCount: seo.stats.words,
          seoScore: seo.score,
          seoAnalysisJson: seo as unknown as Prisma.InputJsonValue,
          llmProvider: articleRes.provider,
          status: 'ready',
        },
      });

      generated = true;
      await updateJob({
        state: 'completed',
        progress: 100,
        completedAt: new Date(),
        message: `Hoàn tất! (${seo.stats.words} từ · SEO Score ${seo.score}/100)`,
        resultPayload: {
          projectId: updatedProject.id,
          title: updatedProject.title,
          slug: updatedProject.slug,
          metaDescription: updatedProject.metaDescription,
          outlineContent: updatedProject.outlineContent,
          content: updatedProject.content,
          seo,
          provider: articleRes.provider,
          model: articleRes.model,
          writingSkillId: resolvedSkill?.id || null,
          writingSkillName: resolvedSkill?.name || null,
        } as unknown as Prisma.InputJsonValue,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi sinh nội dung AI';
      await this.prisma.contentAiProject
        .update({
          where: { id: projectId },
          data: { status: 'error' },
        })
        .catch(() => {});
      await updateJob({
        state: 'failed',
        error: msg,
        message: msg.slice(0, 490),
        completedAt: new Date(),
      });
    } finally {
      if (!generated) await new SeoArticleQuota(this.prisma).release(userId, [quotaReference]);
    }
  }

  private async ensureTargetWordCount(params: {
    userId: string;
    html: string;
    targetWc: number;
    wordCountMode?: string;
    primaryKeyword: string;
    title: string;
    secondaryKeywords?: string;
    kbContext?: string;
    skillCtx: { systemInstruction: string; userPromptBlock: string };
    provider?: string;
    maxTokens: number;
    isCancelled?: () => boolean;
    onExpandProgress?: (currentWords: number, pass: number) => Promise<void>;
  }): Promise<{ html: string; words: number }> {
    let currentHtml = cleanAiHtml(params.html);
    let words = countPlainWordsFromHtml(currentHtml);
    const minAcceptable =
      params.wordCountMode === 'auto'
        ? Math.round(params.targetWc * 0.85)
        : Math.round(params.targetWc * 0.9);

    if (params.targetWc < 400 || words >= minAcceptable) {
      return { html: currentHtml, words };
    }

    for (let pass = 1; pass <= 2; pass += 1) {
      if (params.isCancelled?.()) break;
      const deficit = params.targetWc - words;
      if (deficit <= 0 || words >= minAcceptable) break;
      const askWords = Math.max(220, Math.min(1800, Math.round(deficit * 1.15)));

      if (params.onExpandProgress) {
        await params.onExpandProgress(words, pass).catch(() => {});
      }

      const existingHeadings = Array.from(
        currentHtml.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi),
        (m) => stripHtml(m[1] ?? ''),
      )
        .filter(Boolean)
        .slice(0, 20);

      const expandPrompt = `Bài viết SEO tiếng Việt về từ khóa "${params.primaryKeyword}" (tiêu đề: "${params.title}") hiện mới có ${words} từ văn bản thuần, còn thiếu khoảng ${deficit} từ để đạt mục tiêu ${params.targetWc} từ.

Hãy viết THÊM khoảng ${askWords} từ văn bản thuần bằng HTML sạch (chỉ dùng <h2>, <h3>, <p>, <ul>, <ol>, <li>, <table>, <thead>, <tbody>, <tr>, <th>, <td>, <strong>, <blockquote> — KHÔNG bọc \`\`\`html, KHÔNG viết <h1>, KHÔNG viết lại Mở bài, FAQ hay Kết luận).

Các phần đã có trong bài (KHÔNG lặp lại tiêu đề hay nội dung trùng lặp):
${existingHeadings.length > 0 ? existingHeadings.map((h) => `- ${h}`).join('\n') : '- (Chưa có heading phụ)'}

Yêu cầu cho phần viết bổ sung:
1. Mở rộng các khía cạnh chuyên sâu chưa khai thác: hướng dẫn triển khai từng bước, ví dụ thực tế/case study cụ thể, bảng so sánh tiêu chí chi tiết, các sai lầm thường gặp & cách khắc phục, kinh nghiệm thực tiễn.
2. Từ khóa phụ tham khảo: ${params.secondaryKeywords || 'Liên quan tự nhiên'}.
3. Giữ giọng văn tự nhiên, chuyên sâu, lồng ghép từ khóa chính "${params.primaryKeyword}" vừa phải.
${params.kbContext ? `4. Dữ liệu Knowledge Base tham khảo:\n${params.kbContext}` : ''}
${params.skillCtx.userPromptBlock ? `\n${params.skillCtx.userPromptBlock}` : ''}`;

      const extraRes = await this.llm.generateText(params.userId, {
        system: [
          'Bạn là Senior SEO Content Writer tiếng Việt. Chỉ xuất các mục HTML <h2>/<h3>/<p> bổ sung chuyên sâu, không lặp lại phần đã viết và đủ độ dài được yêu cầu.',
          params.skillCtx.systemInstruction,
        ]
          .filter(Boolean)
          .join(' '),
        user: expandPrompt,
        provider: params.provider,
        temperature: 0.65,
        maxTokens: Math.min(params.maxTokens, Math.max(3500, Math.round(askWords * 5))),
      });

      const cleanedExtra = cleanAiHtml(extraRes.text);
      const addedWords = countPlainWordsFromHtml(cleanedExtra);
      if (addedWords < 30) break;

      currentHtml = insertHtmlBeforeClosingSections(currentHtml, cleanedExtra);
      words = countPlainWordsFromHtml(currentHtml);
      if (words >= minAcceptable) break;
    }

    return { html: currentHtml, words };
  }

  async getJob(userId: string, jobId: string) {
    const job = await this.prisma.contentAiGenerationJob.findFirst({
      where: { id: jobId, userId },
    });
    if (!job) throw new NotFoundException('Không tìm thấy job');
    return job;
  }

  async cancelJob(userId: string, jobId: string) {
    const job = await this.prisma.contentAiGenerationJob.findFirst({
      where: { id: jobId, userId },
    });
    if (!job) throw new NotFoundException('Không tìm thấy job');
    this.cancelledJobs.add(jobId);

    const payload =
      (job.requestPayload as { projectIds?: string[]; projectId?: string } | null) ?? null;
    const idsToReset = [
      ...(Array.isArray(payload?.projectIds) ? payload.projectIds.filter(Boolean) : []),
      ...(typeof payload?.projectId === 'string' && payload.projectId ? [payload.projectId] : []),
    ];
    if (idsToReset.length > 0) {
      await this.prisma.contentAiProject.updateMany({
        where: { id: { in: idsToReset }, userId, status: 'writing' },
        data: { status: 'draft' },
      });
    } else {
      await this.prisma.contentAiProject.updateMany({
        where: { userId, status: 'writing' },
        data: { status: 'draft' },
      });
    }

    return this.prisma.contentAiGenerationJob.update({
      where: { id: jobId },
      data: { state: 'cancelled', message: 'Đã gửi yêu cầu dừng.' },
    });
  }

  scoreContent(dto: SeoScoreDto) {
    return computeSeoScore({
      primaryKeyword: dto.primaryKeyword,
      title: dto.title,
      slug: dto.slug,
      metaDescription: dto.metaDescription,
      content: dto.content,
      targetWordCount: dto.targetWordCount,
    });
  }

  async autofixContent(userId: string, dto: SeoAutofixDto) {
    const inferredWc = countPlainWordsFromHtml(dto.content);
    const targetWc =
      dto.targetWordCount && dto.targetWordCount >= 200
        ? dto.targetWordCount
        : Math.max(1000, inferredWc || 1000);
    const currentSeo = computeSeoScore({
      primaryKeyword: dto.primaryKeyword,
      title: dto.title,
      metaDescription: dto.metaDescription,
      content: dto.content,
      targetWordCount: targetWc,
    });

    const resolvedSkill = dto.writingSkillId
      ? await this.skills.resolveSkillForGeneration(userId, dto.writingSkillId, {
          allowDefaultFallback: false,
        })
      : null;
    const skillCtx = this.skills.buildPromptContext(resolvedSkill);

    const goal =
      dto.mode === 'optimize90'
        ? 'Tối ưu toàn diện nội dung HTML dưới đây để đạt điểm SEO 90+/100'
        : 'Sửa các lỗi SEO nghiêm trọng trong bài viết HTML dưới đây';

    const prompt = `${goal} cho từ khóa chính "${dto.primaryKeyword}".
Các vấn đề cần khắc phục:
${currentSeo.fixableIssues.map((i) => `- ${i}`).join('\n') || '- Tăng cường bố cục H2/H3, độ phủ từ khóa và tính mạch lạc.'}
- BẮT BUỘC giữ nguyên hoặc mở rộng độ dài đạt tối thiểu ${targetWc} từ văn bản thuần (KHÔNG cắt ngắn nội dung hiện có).
${skillCtx.userPromptBlock ? `\nGiữ tuân thủ Skill viết bài sau:\n${skillCtx.userPromptBlock}\n` : ''}

Giữ nguyên ý chính và giọng văn, chỉ bổ sung/cải thiện cấu trúc HTML sạch (<p>, <h2>, <h3>, <ul>, <li>, <strong>). Trả về duy nhất HTML đã tối ưu (không bọc markdown):

${dto.content}`;

    const res = await this.llm.generateText(userId, {
      system: [
        'Bạn là chuyên gia tối ưu Onpage SEO HTML cho WordPress.',
        skillCtx.systemInstruction,
      ]
        .filter(Boolean)
        .join(' '),
      user: prompt,
      provider: dto.llmProvider,
      temperature: 0.4,
      maxTokens: articleMaxTokensBudget(targetWc),
    });

    const fixedHtml = cleanAiHtml(res.text);
    const afterSeo = computeSeoScore({
      primaryKeyword: dto.primaryKeyword,
      title: dto.title,
      metaDescription: dto.metaDescription,
      content: fixedHtml,
      targetWordCount: targetWc,
    });

    return {
      content: fixedHtml,
      beforeScore: currentSeo.score,
      afterScore: afterSeo.score,
      seo: afterSeo,
    };
  }

  async suggestInternalLinks(userId: string, dto: InternalLinkSuggestDto) {
    const kw = (dto.primaryKeyword || '').trim().toLowerCase();
    const siteNorm = normalizeWebsiteHost(dto.targetWebsite);
    const terms = kw.split(/\s+/).filter((t) => t.length > 1);

    const candidates: Array<{
      id: string;
      title: string;
      url: string;
      anchor: string;
      score: number;
      source: string;
    }> = [];

    if (dto.topicalMapId?.trim()) {
      const mapCtx = await this.knowledge.resolveKnowledgeContext(userId, {
        keyword: dto.primaryKeyword,
        topicalMapId: dto.topicalMapId,
        knowledgeMode: 'none',
      });
      for (const rel of mapCtx.relatedInternalLinks) {
        if (!rel.url) continue;
        candidates.push({
          id: `map_${rel.projectId}`,
          title: rel.title,
          url: rel.url,
          anchor: rel.keyword || rel.title,
          score: 99,
          source: 'Sơ đồ tri thức',
        });
      }
    }

    // 1. Check published ContentAiProject records
    const projects = await this.prisma.contentAiProject.findMany({
      where: {
        userId,
        deletedAt: null,
        wpPostUrl: { not: null },
        ...(siteNorm ? { targetWebsiteNorm: siteNorm } : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: 30,
    });

    for (const p of projects) {
      if (!p.wpPostUrl) continue;
      if (candidates.some((c) => c.url === p.wpPostUrl)) continue;
      const text = `${p.title} ${p.primaryKeyword}`.toLowerCase();
      const hits = terms.reduce((acc, t) => acc + (text.includes(t) ? 1 : 0), 0);
      const score = Math.min(98, 55 + hits * 15);
      candidates.push({
        id: `proj_${p.id}`,
        title: p.title,
        url: p.wpPostUrl,
        anchor: p.primaryKeyword || p.title,
        score,
        source: 'Content AI',
      });
    }

    // 2. Query connected WordPress site posts
    const site = siteNorm
      ? await this.prisma.seoPublishingSite.findFirst({
          where: { userId, siteUrlNorm: siteNorm, platform: 'wordpress' },
        })
      : await this.prisma.seoPublishingSite.findFirst({
          where: { userId, platform: 'wordpress' },
        });

    if (site) {
      try {
        const searchTerm = encodeURIComponent(extractCoreSearchQuery(dto.primaryKeyword.trim()));
        const wpRes = await this.safeOutboundFetch(
          `${site.siteUrl}/wp-json/wp/v2/search?per_page=15&search=${searchTerm}`,
          {},
          { timeoutMs: 8000 },
        );
        if (wpRes.ok) {
          const items = (await wpRes.json()) as Array<{
            id: number;
            url?: string;
            title?: string;
          }>;
          for (const post of items) {
            const title = stripHtml(post.title || `Bài viết #${post.id}`);
            if (!post.url) continue;
            if (candidates.some((c) => c.url === post.url)) continue;
            candidates.push({
              id: `wp_${post.id}`,
              title,
              url: post.url,
              anchor: title.slice(0, 60),
              score: 85,
              source: 'WordPress',
            });
          }
        }
      } catch {
        /* ignore WP fetch failures during suggest */
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    return { items: candidates.slice(0, 15) };
  }

  applyInternalLinks(dto: InternalLinkApplyDto) {
    let html = dto.content || '';
    const applied: Array<{ anchor: string; url: string; matched: boolean }> = [];

    for (const item of dto.links || []) {
      const anchor = (item.anchor || '').trim();
      const url = (item.url || '').trim();
      if (!anchor || !url) continue;

      if (html.includes(`href="${url}"`)) {
        applied.push({ anchor, url, matched: false });
        continue;
      }

      // Find first occurrence inside a <p>...</p> that isn't already inside an <a>
      const escaped = anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pRegex = new RegExp(
        `(<p[^>]*>(?:(?!<a\\b)[\\s\\S])*?)(${escaped})((?:[\\s\\S])*?<\\/p>)`,
        'i',
      );
      if (pRegex.test(html)) {
        html = html.replace(
          pRegex,
          `$1<a href="${url}" target="_blank" rel="noopener">${anchor}</a>$3`,
        );
        applied.push({ anchor, url, matched: true });
      } else {
        // Append clean contextual "Xem thêm" paragraph before closing
        const note = `<p>Tìm hiểu thêm chi tiết tại: <a href="${url}" target="_blank" rel="noopener">${anchor}</a>.</p>`;
        html = `${html}\n${note}`;
        applied.push({ anchor, url, matched: true });
      }
    }

    return { content: html, applied };
  }

  async searchWebImages(dto: WebImageSearchDto) {
    const q = (dto.query || '').trim();
    const limit = Math.min(16, Math.max(1, dto.limit ?? 8));
    if (!q) throw new BadRequestException('Nhập từ khóa tìm ảnh');

    try {
      const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
        q,
      )}&gsrlimit=${limit}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900&format=json&origin=*`;
      const res = await this.safeOutboundFetch(
        apiUrl,
        {
          headers: { 'User-Agent': 'MAZ-SEO-ContentAI/1.0' },
        },
        { timeoutMs: 10000, allowPrivate: false },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                title?: string;
                imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
              }
            >;
          };
        };
        const pages = Object.values(json.query?.pages || {});
        const items = pages
          .map((p) => {
            const info = p.imageinfo?.[0];
            const url = info?.thumburl || info?.url;
            if (!url || (info?.mime && !info.mime.startsWith('image/'))) return null;
            return {
              title: (p.title || q).replace(/^File:/, ''),
              url,
              thumbUrl: info?.thumburl || url,
              source: 'Wikimedia',
            };
          })
          .filter(Boolean);
        if (items.length > 0) return { items };
      }
    } catch {
      /* ignore network issues */
    }

    return { items: [] };
  }

  async publishToWordpress(userId: string, dto: PublishWordpressDto) {
    const site = await this.prisma.seoPublishingSite.findFirst({
      where: { id: dto.siteId, userId },
    });
    if (!site) throw new NotFoundException('Không tìm thấy website đã kết nối');

    const platform = (site.platform || 'wordpress').trim().toLowerCase();
    if (!['wordpress', 'haravan', 'shopify', 'sapo'].includes(platform)) {
      throw new BadRequestException(
        `Nền tảng ${site.platform} chưa hỗ trợ đăng bài tự động qua API.`,
      );
    }

    const credential = decryptSecret(site.credentialEncrypted);

    if (platform === 'haravan' || platform === 'shopify' || platform === 'sapo') {
      if (!credential) {
        throw new BadRequestException(
          platform === 'haravan'
            ? 'Site Haravan chưa cấu hình API Access Token.'
            : platform === 'shopify'
              ? 'Site Shopify chưa cấu hình Admin API Access Token.'
              : 'Site Sapo chưa cấu hình API Access Token.',
        );
      }

      if (dto.scheduledAt && new Date(dto.scheduledAt).getTime() > Date.now() + 60_000) {
        if (!dto.projectId) {
          throw new BadRequestException('Cần lưu nháp dự án trước khi đặt lịch đăng.');
        }
        const schedule = await this.prisma.contentAiPublishSchedule.create({
          data: {
            userId,
            projectId: dto.projectId,
            publishingSiteId: site.id,
            wpCategoryId: dto.categoryId || site.username || null,
            postStatus: dto.postStatus || 'publish',
            scheduledAt: new Date(dto.scheduledAt),
            status: 'scheduled',
          },
        });
        await this.prisma.contentAiProject.update({
          where: { id: dto.projectId },
          data: { status: 'scheduled' },
        });
        return {
          ok: true,
          scheduled: true,
          scheduleId: schedule.id,
          message: `Đã đặt lịch đăng lên ${site.siteUrlNorm} lúc ${new Date(dto.scheduledAt).toLocaleString('vi-VN')}.`,
        };
      }

      const project = dto.projectId
        ? await this.prisma.contentAiProject
            .findFirst({
              where: { id: dto.projectId, userId },
              select: {
                primaryKeyword: true,
                metaDescription: true,
                featuredImageUrl: true,
              },
            })
            .catch(() => null)
        : null;

      const categories = Array.isArray(site.categoriesJson)
        ? (site.categoriesJson as Array<{ id?: string; name?: string; slug?: string }>)
        : [];
      const resolvedBlogId = (
        dto.categoryId?.trim() ||
        site.username?.trim() ||
        categories[0]?.id?.trim() ||
        ''
      ).trim();

      if (!resolvedBlogId || !/^\d+$/.test(resolvedBlogId)) {
        const label =
          platform === 'haravan' ? 'Haravan' : platform === 'shopify' ? 'Shopify' : 'Sapo';
        throw new BadRequestException(
          `Thiếu Blog ID ${label} hợp lệ. Hãy chọn danh mục Blog hoặc nhập Blog ID trong Cài đặt → Website xuất bản.`,
        );
      }

      const resolvedMetaDesc = (dto.metaDescription || project?.metaDescription || '').trim();
      const resolvedFeatured = (dto.featuredImageUrl || project?.featuredImageUrl || '').trim();
      const isPublished = dto.postStatus === 'publish';

      const articlePayload: Record<string, unknown> = {
        title: dto.title.trim(),
        body_html: dto.content,
        published: isPublished,
      };
      if (resolvedMetaDesc) articlePayload.summary_html = resolvedMetaDesc;
      if (dto.slug?.trim()) {
        if (platform === 'sapo') articlePayload.alias = dto.slug.trim();
        else articlePayload.handle = dto.slug.trim();
      }
      if (resolvedFeatured) articlePayload.image = { src: resolvedFeatured };
      if (project?.primaryKeyword?.trim()) {
        articlePayload.tags = project.primaryKeyword.trim();
      }

      const isUpdate = Boolean(dto.wpPostId);
      const cleanBase = site.siteUrl.replace(/\/+$/, '');
      const endpoint =
        platform === 'haravan'
          ? isUpdate
            ? `https://apis.haravan.com/web/blogs/${resolvedBlogId}/articles/${dto.wpPostId}.json`
            : `https://apis.haravan.com/web/blogs/${resolvedBlogId}/articles.json`
          : platform === 'shopify'
            ? isUpdate
              ? `${cleanBase}/admin/api/2024-10/blogs/${resolvedBlogId}/articles/${dto.wpPostId}.json`
              : `${cleanBase}/admin/api/2024-10/blogs/${resolvedBlogId}/articles.json`
            : isUpdate
              ? `${cleanBase}/admin/blogs/${resolvedBlogId}/articles/${dto.wpPostId}.json`
              : `${cleanBase}/admin/blogs/${resolvedBlogId}/articles.json`;

      const apiHeaders: Record<string, string> =
        platform === 'haravan'
          ? {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${credential}`,
            }
          : platform === 'shopify'
            ? {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Shopify-Access-Token': credential,
              }
            : {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Sapo-Access-Token': credential,
              };

      const platformRes = await this.safeOutboundFetch(
        endpoint,
        {
          method: isUpdate ? 'PUT' : 'POST',
          headers: apiHeaders,
          body: JSON.stringify({ article: articlePayload }),
        },
        { timeoutMs: 30000 },
      );

      const platformBody = (await platformRes.json().catch(() => ({}))) as {
        article?: { id?: number; handle?: string; alias?: string; title?: string };
        errors?: unknown;
        error?: string;
        message?: string;
      };

      const platformLabel =
        platform === 'haravan' ? 'Haravan' : platform === 'shopify' ? 'Shopify' : 'Sapo';
      if (!platformRes.ok) {
        const errDetail =
          platformBody.message ||
          platformBody.error ||
          (platformBody.errors ? JSON.stringify(platformBody.errors) : 'Không thể đăng bài');
        throw new BadRequestException(
          `${platformLabel} trả về lỗi HTTP ${platformRes.status}: ${errDetail}`,
        );
      }

      const publishedId = platformBody.article?.id ?? null;
      const matchedBlog = categories.find((c) => c.id === resolvedBlogId);
      const blogSlug = matchedBlog?.slug || resolvedBlogId;
      const articleHandle =
        platformBody.article?.handle ||
        platformBody.article?.alias ||
        dto.slug?.trim() ||
        String(publishedId || '');
      const publishedUrl = articleHandle
        ? `${cleanBase}/blogs/${blogSlug}/${articleHandle}`
        : site.siteUrl;

      if (dto.projectId) {
        await this.prisma.contentAiProject
          .update({
            where: { id: dto.projectId },
            data: {
              status: 'published',
              wpPostId: typeof publishedId === 'number' ? publishedId : null,
              wpPostUrl: publishedUrl,
              publishedAt: new Date(),
              targetWebsite: site.siteUrl,
              targetWebsiteNorm: site.siteUrlNorm,
            },
          })
          .catch(() => {});
      }

      return {
        ok: true,
        scheduled: false,
        wpPostId: publishedId,
        wpPostUrl: publishedUrl,
        message: `Đã đăng bài lên ${platformLabel} (${site.siteUrlNorm}) · Blog ID ${resolvedBlogId}.`,
      };
    }

    let pairedAuth: { siteId: string; connectionId: number; secret: string } | null = null;
    if (!site.username || !credential) {
      const setting = await this.prisma.seoUserSetting.findUnique({ where: { userId } });
      const cfg =
        (setting?.wpPluginConfigJson as {
          pairedSites?: Array<{
            connectionId?: number;
            siteId?: string;
            secretEncrypted?: string;
            domain?: string;
            siteUrl?: string;
            revokedAt?: string;
          }>;
        } | null) ?? {};
      const matchedPaired = (cfg.pairedSites ?? []).find(
        (p) =>
          !p.revokedAt &&
          (p.siteUrl
            ? p.siteUrl === site.siteUrl
            : p.domain === site.siteUrlNorm && new URL(site.siteUrl).pathname === '/'),
      );
      const secret = matchedPaired?.secretEncrypted
        ? decryptSecret(matchedPaired.secretEncrypted)
        : '';
      if (matchedPaired?.siteId && matchedPaired.connectionId && secret) {
        pairedAuth = {
          siteId: matchedPaired.siteId,
          connectionId: matchedPaired.connectionId,
          secret,
        };
      } else {
        throw new BadRequestException(
          'Site chưa cấu hình đầy đủ Username và Application Password hoặc chưa ghép nối Plugin HMAC.',
        );
      }
    }

    // Scheduled publish
    if (dto.scheduledAt && new Date(dto.scheduledAt).getTime() > Date.now() + 60_000) {
      if (!dto.projectId) {
        throw new BadRequestException('Cần lưu nháp dự án trước khi đặt lịch đăng.');
      }
      const schedule = await this.prisma.contentAiPublishSchedule.create({
        data: {
          userId,
          projectId: dto.projectId,
          publishingSiteId: site.id,
          wpCategoryId: dto.categoryId || null,
          postStatus: dto.postStatus || 'publish',
          scheduledAt: new Date(dto.scheduledAt),
          status: 'scheduled',
        },
      });
      await this.prisma.contentAiProject.update({
        where: { id: dto.projectId },
        data: { status: 'scheduled' },
      });
      return {
        ok: true,
        scheduled: true,
        scheduleId: schedule.id,
        message: `Đã đặt lịch đăng lên ${site.siteUrlNorm} lúc ${new Date(dto.scheduledAt).toLocaleString('vi-VN')}.`,
      };
    }

    const project = dto.projectId
      ? await this.prisma.contentAiProject
          .findFirst({
            where: { id: dto.projectId, userId },
            select: {
              primaryKeyword: true,
              metaDescription: true,
              featuredImageUrl: true,
            },
          })
          .catch(() => null)
      : null;

    const resolvedMetaDesc = (dto.metaDescription || project?.metaDescription || '').trim();
    const resolvedFeatured = (dto.featuredImageUrl || project?.featuredImageUrl || '').trim();

    let res: Response;
    if (pairedAuth) {
      const pluginBase = `${site.siteUrl.replace(/\/+$/, '')}/wp-json/seoauto/v1`;
      const signAndSend = async (
        method: 'POST' | 'PATCH',
        endpoint: string,
        bodyObj: Record<string, unknown>,
      ) => {
        const bodyStr = JSON.stringify(bodyObj);
        const ts = String(Math.floor(Date.now() / 1000));
        const nonce = crypto.randomBytes(16).toString('hex');
        const hmacReqId = String(bodyObj.request_id || crypto.randomUUID());
        const signPath = new URL(endpoint).pathname.replace(/\/+$/, '') || '/';
        const bodyHash = crypto.createHash('sha256').update(bodyStr, 'utf8').digest('hex');
        const canonical = [method, signPath, ts, nonce, hmacReqId, bodyHash].join('\n');
        const signature = crypto
          .createHmac('sha256', pairedAuth.secret)
          .update(canonical, 'utf8')
          .digest('hex');
        return this.safeOutboundFetch(
          endpoint,
          {
            method,
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'X-SEOAuto-Site-ID': pairedAuth.siteId,
              'X-SEOAuto-Connection-ID': String(pairedAuth.connectionId),
              'X-SEOAuto-Timestamp': ts,
              'X-SEOAuto-Nonce': nonce,
              'X-SEOAuto-Request-ID': hmacReqId,
              'X-SEOAuto-Signature': signature,
            },
            body: bodyStr,
          },
          { timeoutMs: 30000 },
        );
      };

      const pluginPayload: Record<string, unknown> = {
        title: dto.title.trim(),
        content: dto.content,
        status: dto.postStatus === 'publish' ? 'publish' : 'draft',
        source_article_id: dto.projectId || `siteauto_${Date.now()}`,
        request_id: crypto.randomUUID(),
        seo: {
          title: dto.title.trim(),
          description: resolvedMetaDesc,
          focus_keyword: (project?.primaryKeyword || '').trim(),
          schema_type: 'Article',
          social_title: dto.title.trim(),
          social_description: resolvedMetaDesc,
          social_image: resolvedFeatured,
        },
      };
      if (dto.slug?.trim()) pluginPayload.slug = dto.slug.trim();
      if (resolvedMetaDesc) pluginPayload.excerpt = resolvedMetaDesc;
      if (resolvedFeatured) pluginPayload.featured_image = resolvedFeatured;
      if (dto.categoryId && /^\d+$/.test(dto.categoryId)) {
        pluginPayload.categories = [Number(dto.categoryId)];
      }

      const method: 'POST' | 'PATCH' = dto.wpPostId ? 'PATCH' : 'POST';
      const targetEndpoint = dto.wpPostId
        ? `${pluginBase}/posts/${dto.wpPostId}`
        : `${pluginBase}/posts`;
      res = await signAndSend(method, targetEndpoint, pluginPayload);
      if (res.status === 409 && !dto.wpPostId) {
        const conflict = (await res
          .clone()
          .json()
          .catch(() => ({}))) as { data?: { post_id?: number }; post_id?: number };
        const existingWpId = Number(conflict?.post_id ?? conflict?.data?.post_id ?? 0);
        if (existingWpId > 0) {
          res = await signAndSend('PATCH', `${pluginBase}/posts/${existingWpId}`, {
            ...pluginPayload,
            request_id: crypto.randomUUID(),
          });
        }
      }
    } else {
      const authHeader = `Basic ${Buffer.from(`${site.username}:${credential}`, 'utf8').toString('base64')}`;
      const targetUrl = dto.wpPostId
        ? `${site.siteUrl}/wp-json/wp/v2/posts/${dto.wpPostId}`
        : `${site.siteUrl}/wp-json/wp/v2/posts`;

      const seoPayload = {
        title: dto.title.trim(),
        description: resolvedMetaDesc,
        focus_keyword: (project?.primaryKeyword || '').trim(),
        schema_type: 'Article',
        social_title: dto.title.trim(),
        social_description: resolvedMetaDesc,
        social_image: resolvedFeatured,
      };
      const payload: Record<string, unknown> = {
        title: dto.title.trim(),
        content: dto.content,
        status: dto.postStatus === 'publish' ? 'publish' : 'draft',
        maz_seo: seoPayload,
        seoauto_seo: seoPayload,
      };
      if (dto.slug?.trim()) payload.slug = dto.slug.trim();
      if (resolvedMetaDesc) payload.excerpt = resolvedMetaDesc;
      if (resolvedFeatured) {
        payload.maz_seo_featured_image_url = resolvedFeatured;
        payload.siteauto_featured_image_url = resolvedFeatured;
      }
      if (dto.categoryId && /^\d+$/.test(dto.categoryId)) {
        payload.categories = [Number(dto.categoryId)];
      }

      res = await this.safeOutboundFetch(
        targetUrl,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
          },
          body: JSON.stringify(payload),
        },
        { timeoutMs: 30000 },
      );
    }

    const helperVersionHeader =
      res.headers.get('x-maz-seo-helper') ||
      res.headers.get('x-siteauto-helper') ||
      (pairedAuth ? 'hmac' : null);
    const seoAdapterHeader =
      res.headers.get('x-maz-seo-adapter') || res.headers.get('x-siteauto-seo-adapter');

    const wpBody = (await res.json().catch(() => ({}))) as {
      id?: number;
      post_id?: number;
      link?: string;
      permalink?: string;
      message?: string;
    };

    if (!res.ok) {
      throw new BadRequestException(
        `WordPress trả về lỗi HTTP ${res.status}: ${wpBody.message || 'Không thể đăng bài'}`,
      );
    }

    const publishedWpPostId = wpBody.id ?? wpBody.post_id ?? null;
    const publishedWpPostUrl = wpBody.link ?? wpBody.permalink ?? null;

    if (dto.projectId) {
      await this.prisma.contentAiProject
        .update({
          where: { id: dto.projectId },
          data: {
            status: 'published',
            wpPostId: publishedWpPostId,
            wpPostUrl: publishedWpPostUrl,
            publishedAt: new Date(),
            targetWebsite: site.siteUrl,
            targetWebsiteNorm: site.siteUrlNorm,
          },
        })
        .catch(() => {});
    }

    return {
      ok: true,
      scheduled: false,
      wpPostId: publishedWpPostId ?? undefined,
      wpPostUrl: publishedWpPostUrl ?? undefined,
      seoSynced: Boolean(helperVersionHeader),
      seoAdapter: seoAdapterHeader || null,
      message: `Đăng bài thành công lên ${site.name} (Post ID: ${publishedWpPostId})${helperVersionHeader ? ` · Đã đồng bộ SEO (${seoAdapterHeader || 'native'})` : ''}`,
    };
  }

  // =========================================================
  // BULK WRITER + PUBLISH CENTER + SCHEDULE BOARD (Phần 4)
  // =========================================================

  async getBulkBoard(userId: string) {
    const items = await this.prisma.contentAiProject.findMany({
      where: { userId, deletedAt: null, mode: 'bulk' },
      orderBy: { createdAt: 'desc' },
      include: {
        schedules: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      take: 300,
    });

    let ready = 0;
    let missingImage = 0;
    let scheduled = 0;
    let published = 0;
    let error = 0;

    const rows = items.map((p) => {
      const hasImage = Boolean(p.featuredImageUrl) || /<img\b/i.test(p.content || '');
      const isWritten = (p.actualWordCount || 0) >= 80 && Boolean((p.content || '').trim());
      if (p.status === 'published') published++;
      else if (p.status === 'scheduled') scheduled++;
      else if (p.status === 'error') error++;
      else if (isWritten) {
        ready++;
        if (!hasImage) missingImage++;
      }

      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        primaryKeyword: p.primaryKeyword,
        secondaryKeywords: p.secondaryKeywords,
        metaDescription: p.metaDescription,
        outlineContent: p.outlineContent,
        targetWebsite: p.targetWebsite,
        brandName: p.brandName,
        targetWordCount: p.targetWordCount,
        actualWordCount: p.actualWordCount,
        seoScore: p.seoScore,
        llmProvider: p.llmProvider,
        status: p.status,
        featuredImageUrl: p.featuredImageUrl,
        hasImage,
        wpPostId: p.wpPostId,
        wpPostUrl: p.wpPostUrl,
        schedule: p.schedules[0] || null,
        updatedAt: p.updatedAt,
      };
    });

    return {
      stats: {
        total: rows.length,
        ready,
        missingImage,
        scheduled,
        published,
        error,
      },
      items: rows,
    };
  }

  private async insertBulkRows(
    userId: string,
    parsed: ParsedBulkRow[],
    opts: {
      targetWebsite?: string;
      brandName?: string;
      targetWordCount?: number;
      llmProvider?: string;
    },
  ) {
    if (parsed.length === 0) {
      throw new BadRequestException('Không tìm thấy từ khóa hợp lệ để thêm.');
    }
    const created: Array<{ id: string; primaryKeyword: string }> = [];
    for (const row of parsed.slice(0, 200)) {
      const kw = row.primaryKeyword.trim();
      if (!kw) continue;
      const item = await this.prisma.contentAiProject.create({
        data: {
          userId,
          title: (row.title || kw).trim().slice(0, 500),
          slug: slugifyVi(kw),
          primaryKeyword: kw.slice(0, 500),
          primaryKeywordNorm: normalizeKeyword(kw).slice(0, 500),
          secondaryKeywords: row.secondaryKeywords || null,
          metaDescription: row.metaDescription || null,
          outlineContent: row.outlineContent || null,
          competitorUrl: row.competitorUrl || null,
          targetWebsite: opts.targetWebsite?.trim() || null,
          targetWebsiteNorm: normalizeWebsiteHost(opts.targetWebsite),
          brandName: opts.brandName?.trim() || null,
          targetWordCount: row.targetWordCount ?? opts.targetWordCount ?? 1000,
          wordCountMode: String(row.targetWordCount ?? opts.targetWordCount ?? 1000),
          llmProvider: opts.llmProvider || 'auto',
          status: 'draft',
          mode: 'bulk',
          content: '',
        },
        select: { id: true, primaryKeyword: true },
      });
      created.push(item);
    }
    return { added: created.length, items: created };
  }

  async bulkAddKeywords(userId: string, dto: BulkAddKeywordsDto) {
    const parsed = parseBulkKeywordsText(
      dto.keywordsText,
      dto.importMode === 'clustered' ? 'clustered' : 'normal',
    );
    return this.insertBulkRows(userId, parsed, {
      targetWebsite: dto.targetWebsite,
      brandName: dto.brandName,
      targetWordCount: dto.targetWordCount,
      llmProvider: dto.llmProvider,
    });
  }

  async bulkImportFile(
    userId: string,
    file: { originalname: string; buffer: Buffer },
    opts: { importMode?: string; targetWebsite?: string; brandName?: string },
  ) {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Vui lòng chọn file .xlsx, .csv hoặc .txt');
    }
    const name = (file.originalname || '').toLowerCase();
    const mode = opts.importMode === 'clustered' ? 'clustered' : 'normal';
    let parsed: ParsedBulkRow[] = [];

    if (name.endsWith('.xlsx')) {
      const rows = parseXlsxRows(file.buffer);
      parsed = rowsToBulkItems(rows, mode);
    } else if (name.endsWith('.csv') || name.endsWith('.tsv')) {
      const rows = parseCsvRows(file.buffer.toString('utf8'));
      parsed = rowsToBulkItems(rows, mode);
    } else {
      parsed = parseBulkKeywordsText(file.buffer.toString('utf8'), mode);
    }

    return this.insertBulkRows(userId, parsed, {
      targetWebsite: opts.targetWebsite,
      brandName: opts.brandName,
    });
  }

  async bulkStartWrite(userId: string, dto: BulkWriteDto) {
    const ids = [...new Set((dto.projectIds || []).filter(Boolean))];
    if (ids.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất 1 từ khóa để viết bài.');
    }

    if (dto.writingSkillId) {
      await this.skills.resolveSkillForGeneration(userId, dto.writingSkillId, {
        allowDefaultFallback: false,
      });
    }

    const projects = await this.prisma.contentAiProject.findMany({
      where: { id: { in: ids }, userId, deletedAt: null },
    });
    if (projects.length === 0) {
      throw new NotFoundException('Không tìm thấy từ khóa đã chọn.');
    }

    const quotaReferences = Object.fromEntries(
      projects.map((p) => [p.id, 'bulk:' + crypto.randomUUID()]),
    );
    await new SeoArticleQuota(this.prisma).reserve(userId, Object.values(quotaReferences));
    try {
      // Mark selected rows as writing
      await this.prisma.contentAiProject.updateMany({
        where: { id: { in: projects.map((p) => p.id) }, userId },
        data: {
          status: 'writing',
          ...(dto.targetWebsite
            ? {
                targetWebsite: dto.targetWebsite,
                targetWebsiteNorm: normalizeWebsiteHost(dto.targetWebsite),
              }
            : {}),
          ...(dto.brandName ? { brandName: dto.brandName } : {}),
          ...(dto.llmProvider ? { llmProvider: dto.llmProvider } : {}),
        },
      });

      const job = await this.prisma.contentAiGenerationJob.create({
        data: {
          userId,
          jobType: 'bulk_write',
          state: 'queued',
          progress: 0,
          message: `Chuẩn bị viết ${projects.length} bài viết...`,
          requestPayload: dto as unknown as Prisma.InputJsonValue,
        },
      });

      void this.runBulkWriteJob(
        job.id,
        userId,
        projects.map((p) => p.id),
        dto,
        quotaReferences,
      );
      return { jobId: job.id, total: projects.length };
    } catch (error) {
      await new SeoArticleQuota(this.prisma).release(userId, Object.values(quotaReferences));
      throw error;
    }
  }

  private async runBulkWriteJob(
    jobId: string,
    userId: string,
    projectIds: string[],
    dto: BulkWriteDto,
    quotaReferences: Record<string, string>,
  ) {
    const generated = new Set<string>();
    const total = projectIds.length;
    let doneCount = 0;
    let succeededCount = 0;
    let failedCount = 0;
    let lastError = '';

    try {
      await this.prisma.contentAiGenerationJob.update({
        where: { id: jobId },
        data: { state: 'running', startedAt: new Date(), progress: 2 },
      });

      for (const pid of projectIds) {
        if (this.cancelledJobs.has(jobId)) {
          await this.prisma.contentAiProject.updateMany({
            where: { id: { in: projectIds }, userId, status: 'writing' },
            data: { status: 'draft' },
          });
          await this.prisma.contentAiGenerationJob.update({
            where: { id: jobId },
            data: {
              state: 'cancelled',
              message: `Đã dừng (${succeededCount}/${total} bài hoàn thành).`,
              resultPayload: {
                total,
                succeeded: succeededCount,
                failed: failedCount,
              } as unknown as Prisma.InputJsonValue,
            },
          });
          return;
        }

        const proj = await this.prisma.contentAiProject.findFirst({
          where: { id: pid, userId, deletedAt: null },
        });
        if (!proj) {
          doneCount++;
          continue;
        }

        const pct = Math.max(5, Math.round((doneCount / total) * 100));
        await this.prisma.contentAiGenerationJob.update({
          where: { id: jobId },
          data: {
            progress: pct,
            message: `Đang viết (${doneCount + 1}/${total}): ${proj.primaryKeyword}`,
          },
        });

        try {
          const resolvedKb = await this.knowledge.resolveKnowledgeContext(userId, {
            keyword: proj.primaryKeyword,
            secondaryKeywords: proj.secondaryKeywords || undefined,
            knowledgeMode: dto.knowledgeMode,
            seoKbId: dto.seoKbId,
            ragKbId: dto.ragKbId,
          });
          const kbContext = resolvedKb.contextText;
          const projPayload =
            proj.payloadJson &&
            typeof proj.payloadJson === 'object' &&
            !Array.isArray(proj.payloadJson)
              ? (proj.payloadJson as Record<string, unknown>)
              : {};
          const projectSkillId =
            typeof projPayload.writingSkillId === 'string' ? projPayload.writingSkillId : undefined;
          const resolvedSkill = await this.skills.resolveSkillForGeneration(
            userId,
            dto.writingSkillId ?? projectSkillId,
          );
          const skillCtx = this.skills.buildPromptContext(resolvedSkill);
          const targetWc = proj.targetWordCount || 1000;
          const provider = dto.llmProvider || proj.llmProvider || 'auto';
          const brandHint = dto.brandName || proj.brandName;

          const tokenBudget = articleMaxTokensBudget(targetWc);
          const wordBudgetBlock = buildWordBudgetPromptBlock(
            targetWc,
            proj.wordCountMode || undefined,
          );
          const prompt = `Viết bài viết SEO tiếng Việt định dạng HTML sạch (chỉ gồm <p>, <h2>, <h3>, <ul>, <ol>, <li>, <table>, <strong>, <blockquote>).
- Từ khóa chính: ${proj.primaryKeyword}
- Tiêu đề gợi ý: ${proj.title || proj.primaryKeyword}
- Từ khóa phụ: ${proj.secondaryKeywords || 'Tự bổ sung hợp lý'}
${brandHint ? `- Thương hiệu: ${brandHint}` : ''}
${wordBudgetBlock}
${proj.outlineContent ? `- Outline:\n${proj.outlineContent}` : ''}
${kbContext ? `- Tài liệu Knowledge Base:\n${kbContext}` : ''}
${skillCtx.userPromptBlock ? `\n${skillCtx.userPromptBlock}` : ''}

Đồng thời ở dòng ĐẦU TIÊN trước HTML, xuất 1 JSON comment dạng:
<!--SEO_META:{"title":"...","meta":"..."}-->
Rồi xuống dòng và xuất toàn bộ HTML bài viết.`;

          const res = await this.llm.generateText(userId, {
            system: ['Bạn là Senior SEO Content Writer tiếng Việt.', skillCtx.systemInstruction]
              .filter(Boolean)
              .join(' '),
            user: prompt,
            provider,
            temperature: 0.65,
            maxTokens: tokenBudget,
          });
          if (resolvedSkill) {
            this.skills.recordSkillUsage(resolvedSkill.id);
          }

          let title = proj.title || proj.primaryKeyword;
          let meta = proj.metaDescription || '';
          let body = res.text;
          const metaComment = body.match(/<!--SEO_META:(\{[\s\S]*?\})-->/);
          if (metaComment && metaComment[1]) {
            try {
              const parsed = JSON.parse(metaComment[1]) as { title?: string; meta?: string };
              if (parsed.title) title = parsed.title;
              if (parsed.meta) meta = parsed.meta;
            } catch {
              // ignore malformed meta comment
            }
            body = body.replace(metaComment[0], '').trim();
          }

          const expandedBulk = await this.ensureTargetWordCount({
            userId,
            html: body,
            targetWc,
            wordCountMode: proj.wordCountMode || undefined,
            primaryKeyword: proj.primaryKeyword,
            title,
            secondaryKeywords: proj.secondaryKeywords || undefined,
            kbContext,
            skillCtx,
            provider,
            maxTokens: tokenBudget,
            isCancelled: () => this.cancelledJobs.has(jobId),
          });
          const contentHtml = expandedBulk.html;
          const slug = (proj.slug || slugifyVi(proj.primaryKeyword)).trim();
          const seo = computeSeoScore({
            primaryKeyword: proj.primaryKeyword,
            title,
            slug,
            metaDescription: meta,
            content: contentHtml,
            targetWordCount: targetWc,
          });

          await this.prisma.contentAiProject.update({
            where: { id: proj.id },
            data: {
              title,
              slug,
              metaDescription: meta || null,
              content: contentHtml,
              actualWordCount: seo.stats.words,
              seoScore: seo.score,
              seoAnalysisJson: seo as unknown as Prisma.InputJsonValue,
              llmProvider: res.provider,
              status: 'ready',
            },
          });
          generated.add(pid);
          succeededCount++;
        } catch (err) {
          failedCount++;
          lastError = err instanceof Error ? err.message : 'Lỗi AI viết bài';
          await this.prisma.contentAiProject.update({
            where: { id: proj.id },
            data: { status: 'error' },
          });
        }
        doneCount++;
      }

      if (succeededCount === 0 && failedCount > 0) {
        await this.prisma.contentAiGenerationJob.update({
          where: { id: jobId },
          data: {
            state: 'failed',
            progress: 100,
            error: lastError || `Thất bại ${failedCount}/${total} bài.`,
            message: `Viết hàng loạt thất bại (0/${total} thành công, ${failedCount} lỗi).`,
            completedAt: new Date(),
            resultPayload: {
              total,
              succeeded: 0,
              failed: failedCount,
            } as unknown as Prisma.InputJsonValue,
          },
        });
        return;
      }

      await this.prisma.contentAiGenerationJob.update({
        where: { id: jobId },
        data: {
          state: 'completed',
          progress: 100,
          completedAt: new Date(),
          resultPayload: {
            total,
            succeeded: succeededCount,
            failed: failedCount,
          } as unknown as Prisma.InputJsonValue,
          message:
            failedCount > 0
              ? `Hoàn tất: ${succeededCount}/${total} bài thành công, ${failedCount} bài lỗi.`
              : `Hoàn tất viết ${succeededCount}/${total} bài!`,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi viết hàng loạt';
      await this.prisma.contentAiProject.updateMany({
        where: { id: { in: projectIds }, userId, status: 'writing' },
        data: { status: 'error' },
      });
      await this.prisma.contentAiGenerationJob.update({
        where: { id: jobId },
        data: {
          state: 'failed',
          error: msg,
          message: msg.slice(0, 490),
          completedAt: new Date(),
          resultPayload: {
            total,
            succeeded: succeededCount,
            failed: failedCount,
          } as unknown as Prisma.InputJsonValue,
        },
      });
    } finally {
      await new SeoArticleQuota(this.prisma).release(
        userId,
        Object.entries(quotaReferences)
          .filter(([id]) => !generated.has(id))
          .map(([, ref]) => ref),
      );
    }
  }

  async bulkFetchImages(userId: string, dto: BulkFetchImagesDto) {
    const where: Prisma.ContentAiProjectWhereInput = {
      userId,
      deletedAt: null,
      mode: 'bulk',
      ...(dto.allReady
        ? { actualWordCount: { gt: 50 } }
        : { id: { in: (dto.projectIds || []).filter(Boolean) } }),
    };

    const items = await this.prisma.contentAiProject.findMany({ where, take: 50 });
    let updated = 0;
    for (const p of items) {
      if (p.featuredImageUrl && /<img\b/i.test(p.content || '')) continue;
      const found = await this.searchWebImages({ query: p.primaryKeyword, limit: 3 });
      const first = found.items?.[0] as { url: string; title: string } | undefined;
      if (!first) continue;

      let nextHtml = p.content || '';
      if (!/<img\b/i.test(nextHtml)) {
        const imgTag = `<figure><img src="${first.url}" alt="${p.primaryKeyword}" /><figcaption>${p.title || p.primaryKeyword}</figcaption></figure>`;
        const h2Pos = nextHtml.search(/<\/h2>/i);
        nextHtml =
          h2Pos !== -1
            ? `${nextHtml.slice(0, h2Pos + 5)}\n${imgTag}\n${nextHtml.slice(h2Pos + 5)}`
            : `${imgTag}\n${nextHtml}`;
      }
      const seo = computeSeoScore({
        primaryKeyword: p.primaryKeyword,
        title: p.title,
        slug: p.slug || '',
        metaDescription: p.metaDescription || '',
        content: nextHtml,
        targetWordCount: p.targetWordCount,
      });
      await this.prisma.contentAiProject.update({
        where: { id: p.id },
        data: {
          featuredImageUrl: first.url,
          content: nextHtml,
          seoScore: seo.score,
          seoAnalysisJson: seo as unknown as Prisma.InputJsonValue,
        },
      });
      updated++;
    }
    return { ok: true, updated, checked: items.length };
  }

  async bulkDelete(userId: string, dto: BulkDeleteDto) {
    const baseWhere: Prisma.ContentAiProjectWhereInput = {
      userId,
      deletedAt: null,
      mode: 'bulk',
    };

    if (dto.mode === 'selected') {
      const ids = (dto.projectIds || []).filter(Boolean);
      if (ids.length === 0) return { deleted: 0 };
      const res = await this.prisma.contentAiProject.updateMany({
        where: { ...baseWhere, id: { in: ids } },
        data: { deletedAt: new Date() },
      });
      return { deleted: res.count };
    }

    if (dto.mode === 'brand') {
      const brand = (dto.brandName || '').trim();
      if (!brand) throw new BadRequestException('Nhập tên thương hiệu cần xóa');
      const res = await this.prisma.contentAiProject.updateMany({
        where: {
          ...baseWhere,
          OR: [
            { brandName: { contains: brand, mode: 'insensitive' } },
            { primaryKeyword: { contains: brand, mode: 'insensitive' } },
          ],
        },
        data: { deletedAt: new Date() },
      });
      return { deleted: res.count };
    }

    const res = await this.prisma.contentAiProject.updateMany({
      where: baseWhere,
      data: { deletedAt: new Date() },
    });
    return { deleted: res.count };
  }

  async bulkPublish(userId: string, dto: BulkPublishDto) {
    const where: Prisma.ContentAiProjectWhereInput = {
      userId,
      deletedAt: null,
      mode: 'bulk',
      ...(dto.projectIds && dto.projectIds.length > 0
        ? { id: { in: dto.projectIds } }
        : { status: 'ready' }),
    };

    const items = await this.prisma.contentAiProject.findMany({ where, take: 100 });
    const results: Array<{ id: string; keyword: string; ok: boolean; message: string }> = [];

    for (const p of items) {
      if (!p.content || p.actualWordCount < 50) {
        results.push({
          id: p.id,
          keyword: p.primaryKeyword,
          ok: false,
          message: 'Bài chưa viết nội dung',
        });
        continue;
      }
      if (dto.requireImage && !p.featuredImageUrl && !/<img\b/i.test(p.content)) {
        results.push({
          id: p.id,
          keyword: p.primaryKeyword,
          ok: false,
          message: 'Thiếu ảnh minh họa',
        });
        continue;
      }
      try {
        const res = await this.publishToWordpress(userId, {
          projectId: p.id,
          siteId: dto.siteId,
          title: p.title || p.primaryKeyword,
          slug: p.slug || undefined,
          content: p.content,
          metaDescription: p.metaDescription || undefined,
          categoryId: dto.categoryId || p.wpCategoryId || undefined,
          postStatus: dto.postStatus || 'publish',
        });
        results.push({ id: p.id, keyword: p.primaryKeyword, ok: true, message: res.message });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi đăng bài';
        await this.prisma.contentAiProject.update({
          where: { id: p.id },
          data: { status: 'error' },
        });
        results.push({ id: p.id, keyword: p.primaryKeyword, ok: false, message: msg });
      }
    }

    return {
      total: results.length,
      succeeded: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    };
  }

  async getBulkSchedules(userId: string) {
    const schedules = await this.prisma.contentAiPublishSchedule.findMany({
      where: { userId },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            primaryKeyword: true,
            status: true,
            actualWordCount: true,
          },
        },
        publishingSite: {
          select: { id: true, name: true, siteUrlNorm: true },
        },
      },
      orderBy: { scheduledAt: 'asc' },
      take: 200,
    });
    return { items: schedules };
  }

  async bulkSchedule(userId: string, dto: BulkScheduleDto) {
    const startMs = new Date(dto.startAt).getTime();
    if (!Number.isFinite(startMs)) {
      throw new BadRequestException('Thời gian bắt đầu không hợp lệ');
    }
    const site = await this.prisma.seoPublishingSite.findFirst({
      where: { id: dto.siteId, userId },
      select: { id: true },
    });
    if (!site) {
      throw new NotFoundException('Không tìm thấy website xuất bản đã chọn.');
    }
    const intervalMs = (dto.intervalMinutes ?? 60) * 60_000;
    const isStagger = dto.mode !== 'same';
    const created: Array<{ id: string; projectId: string; scheduledAt: Date }> = [];

    for (let i = 0; i < dto.projectIds.length; i++) {
      const pid = dto.projectIds[i];
      const proj = await this.prisma.contentAiProject.findFirst({
        where: { id: pid, userId, deletedAt: null },
      });
      if (!proj || !proj.content?.trim() || (proj.actualWordCount || 0) < 50) continue;

      const at = new Date(startMs + (isStagger ? i * intervalMs : 0));
      const sch = await this.prisma.contentAiPublishSchedule.create({
        data: {
          userId,
          projectId: proj.id,
          publishingSiteId: site.id,
          wpCategoryId: dto.categoryId || null,
          postStatus: dto.postStatus || 'publish',
          scheduledAt: at,
          status: 'scheduled',
        },
      });
      await this.prisma.contentAiProject.update({
        where: { id: proj.id },
        data: { status: 'scheduled' },
      });
      created.push({ id: sch.id, projectId: proj.id, scheduledAt: at });
    }

    if (created.length === 0) {
      throw new BadRequestException(
        'Chưa có bài viết nào đã viết nội dung (≥ 50 từ) trong danh sách chọn để đặt lịch.',
      );
    }

    return { scheduled: created.length, items: created };
  }

  async bulkCancelSchedule(userId: string, dto: BulkCancelScheduleDto) {
    const ids = (dto.projectIds || []).filter(Boolean);
    if (ids.length === 0) return { cancelled: 0 };

    const res = await this.prisma.contentAiPublishSchedule.updateMany({
      where: { userId, projectId: { in: ids }, status: 'scheduled' },
      data: { status: 'cancelled' },
    });
    await this.prisma.contentAiProject.updateMany({
      where: { userId, id: { in: ids }, status: 'scheduled' },
      data: { status: 'ready' },
    });
    return { cancelled: res.count };
  }

  // =========================================================
  // CONTENT AUTO UPDATE (Phần 5)
  // =========================================================

  async cauScanPosts(userId: string, dto: CauScanPostsDto) {
    const site = await this.prisma.seoPublishingSite.findFirst({
      where: { id: dto.siteId, userId },
    });
    if (!site) throw new NotFoundException('Không tìm thấy website WordPress');

    const credential = decryptSecret(site.credentialEncrypted);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (site.username && credential) {
      headers['Authorization'] = `Basic ${Buffer.from(
        `${site.username}:${credential}`,
        'utf8',
      ).toString('base64')}`;
    }

    const params = new URLSearchParams();
    params.set('per_page', '20');
    params.set('page', String(dto.page ?? 1));
    if (dto.categoryId && /^\d+$/.test(dto.categoryId)) {
      params.set('categories', dto.categoryId);
    }
    if (dto.search?.trim()) {
      params.set('search', dto.search.trim());
    }
    if (dto.status && dto.status !== 'all') {
      params.set('status', dto.status);
    } else if (headers['Authorization']) {
      params.set('status', 'publish,draft,private');
    }

    const baseUrl = site.siteUrl.replace(/\/+$/, '');
    const res = await this.safeOutboundFetch(
      `${baseUrl}/wp-json/wp/v2/posts?${params.toString()}`,
      {
        headers,
      },
      { timeoutMs: 20000 },
    );
    if (!res.ok) {
      throw new BadRequestException(
        `Không thể quét bài từ ${site.siteUrlNorm} (HTTP ${res.status}).`,
      );
    }

    const totalHeader = Number(res.headers.get('x-wp-total') || 0);
    const posts = (await res.json().catch(() => [])) as Array<{
      id: number;
      link: string;
      slug: string;
      status: string;
      modified: string;
      title?: { rendered?: string };
      content?: { rendered?: string };
      excerpt?: { rendered?: string };
    }>;

    const mapped = posts.map((p) => {
      const title = stripHtml(p.title?.rendered || `Bài viết #${p.id}`);
      const html = p.content?.rendered || '';
      const meta = stripHtml(p.excerpt?.rendered || '');
      const kwGuess = title.split(/\s+/).slice(0, 4).join(' ');
      const seo = computeSeoScore({
        primaryKeyword: kwGuess,
        title,
        slug: p.slug,
        metaDescription: meta,
        content: html,
      });
      return {
        wpPostId: p.id,
        title,
        url: p.link,
        slug: p.slug,
        status: p.status,
        modified: p.modified,
        wordCount: seo.stats.words,
        seoScore: seo.score,
      };
    });

    const filtered = mapped.filter((item) => {
      const f = dto.scoreFilter || 'all';
      if (f === 'very_weak') return item.seoScore <= 20;
      if (f === 'urgent') return item.seoScore > 20 && item.seoScore <= 50;
      if (f === 'optimize') return item.seoScore > 50 && item.seoScore <= 80;
      if (f === 'good') return item.seoScore > 80;
      return true;
    });

    return {
      total: totalHeader || filtered.length,
      items: filtered,
    };
  }

  async cauFetchUrl(userId: string, dto: CauFetchUrlDto) {
    const rawUrl = (dto.postUrl || '').trim();
    if (!rawUrl) throw new BadRequestException('Vui lòng nhập URL bài viết / trang');

    let parsed: URL;
    try {
      parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    } catch {
      throw new BadRequestException('URL bài viết không hợp lệ');
    }

    const hostNorm = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const site = dto.siteId
      ? await this.prisma.seoPublishingSite.findFirst({ where: { id: dto.siteId, userId } })
      : await this.prisma.seoPublishingSite.findFirst({
          where: { userId, siteUrlNorm: hostNorm },
        });

    let title = '';
    let html = '';
    let metaDescription = '';
    let wpPostId: number | null = dto.wpPostId ?? null;
    let wpStatus = 'publish';
    let slug = parsed.pathname.split('/').filter(Boolean).pop() || '';

    // 1. Try WordPress REST API if site matched (posts & pages, status=any when authenticated)
    if (site) {
      const baseUrl = site.siteUrl.replace(/\/+$/, '');
      const cred = decryptSecret(site.credentialEncrypted);
      const headers: Record<string, string> = { Accept: 'application/json' };
      const hasBasicAuth = Boolean(site.username && cred);
      if (hasBasicAuth) {
        headers['Authorization'] =
          `Basic ${Buffer.from(`${site.username}:${cred}`, 'utf8').toString('base64')}`;
      }
      const slugEnc = encodeURIComponent(slug);
      const candidates = wpPostId
        ? [
            ...(hasBasicAuth
              ? [
                  `${baseUrl}/wp-json/wp/v2/posts/${wpPostId}?context=edit`,
                  `${baseUrl}/wp-json/wp/v2/pages/${wpPostId}?context=edit`,
                ]
              : []),
            `${baseUrl}/wp-json/wp/v2/posts/${wpPostId}`,
            `${baseUrl}/wp-json/wp/v2/pages/${wpPostId}`,
          ]
        : hasBasicAuth
          ? [
              `${baseUrl}/wp-json/wp/v2/posts?slug=${slugEnc}&status=any&context=edit`,
              `${baseUrl}/wp-json/wp/v2/pages?slug=${slugEnc}&status=any&context=edit`,
              `${baseUrl}/wp-json/wp/v2/posts?slug=${slugEnc}&status=any`,
              `${baseUrl}/wp-json/wp/v2/pages?slug=${slugEnc}&status=any`,
              `${baseUrl}/wp-json/wp/v2/posts?slug=${slugEnc}`,
              `${baseUrl}/wp-json/wp/v2/pages?slug=${slugEnc}`,
            ]
          : [
              `${baseUrl}/wp-json/wp/v2/posts?slug=${slugEnc}`,
              `${baseUrl}/wp-json/wp/v2/pages?slug=${slugEnc}`,
            ];

      for (const endpoint of candidates) {
        try {
          const wpRes = await this.safeOutboundFetch(endpoint, { headers }, { timeoutMs: 15000 });
          if (!wpRes.ok) continue;
          const data = (await wpRes.json()) as unknown;
          const post = Array.isArray(data) ? data[0] : data;
          if (post && typeof post === 'object') {
            const p = post as {
              id?: number;
              slug?: string;
              status?: string;
              title?: { rendered?: string; raw?: string };
              content?: { rendered?: string; raw?: string };
              excerpt?: { rendered?: string; raw?: string };
            };
            wpPostId = p.id ?? wpPostId;
            slug = p.slug || slug;
            wpStatus = p.status || wpStatus;
            title = stripHtml(p.title?.rendered || p.title?.raw || '');
            const rawContent = (p.content?.raw || '').trim();
            const renderedContent = (p.content?.rendered || '').trim();
            // Keep Gutenberg block markup (<!-- wp:... -->) when present, otherwise use rendered HTML
            html =
              rawContent && rawContent.includes('<!-- wp:')
                ? rawContent
                : renderedContent || rawContent;
            metaDescription = stripHtml(p.excerpt?.rendered || p.excerpt?.raw || '');
            if (html || wpPostId) break;
          }
        } catch (err) {
          if (err instanceof BadRequestException) throw err;
        }
      }
    }

    // 2. Direct HTML fallback if REST API didn't return content
    if (!html) {
      const pageRes = await this.safeOutboundFetch(
        parsed.href,
        {
          headers: { 'User-Agent': 'MAZ-SEO-ContentAI/1.0' },
        },
        { timeoutMs: 10000, allowPrivate: false },
      );
      if (!pageRes.ok) {
        throw new BadRequestException(
          `Không thể tải nội dung từ ${parsed.href} (HTTP ${pageRes.status}).`,
        );
      }
      const rawHtml = await pageRes.text();
      const tM = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const h1M = rawHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const metaM = rawHtml.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
      );
      const artM =
        rawHtml.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
        rawHtml.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
        rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

      title = stripHtml(h1M?.[1] || tM?.[1] || parsed.href);
      metaDescription = metaM?.[1] || '';
      html = (artM?.[1] || rawHtml)
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .trim();
    }

    const kwGuess = title.split(/\s+/).slice(0, 4).join(' ');
    const seoBefore = computeSeoScore({
      primaryKeyword: kwGuess,
      title,
      slug,
      metaDescription,
      content: html,
    });

    const snapshot = await this.prisma.contentAiAutoUpdateSnapshot.create({
      data: {
        userId,
        publishingSiteId: site?.id || null,
        postUrl: parsed.href,
        wpPostId,
        title: (title || parsed.href).slice(0, 500),
        originalHtml: html,
        seoScoreBefore: seoBefore.score,
        status: 'snapshot',
        metaJson: {
          slug,
          metaDescription,
          kwGuess,
          wpStatus,
          siteUrl: site?.siteUrl || `${parsed.protocol}//${parsed.host}`,
          seoBefore,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      snapshot,
      seoBefore,
      metaDescription,
      slug,
    };
  }

  async cauUpdateSnapshot(userId: string, snapshotId: string, dto: CauUpdateSnapshotDto) {
    const snap = await this.prisma.contentAiAutoUpdateSnapshot.findFirst({
      where: { id: snapshotId, userId },
    });
    if (!snap) throw new NotFoundException('Không tìm thấy snapshot bài viết');

    const prevMeta = (snap.metaJson || {}) as Record<string, unknown>;
    const nextTitle = (dto.title || snap.title).trim();
    const nextSlug = (
      dto.slug ||
      (typeof prevMeta.slug === 'string' ? prevMeta.slug : '') ||
      slugifyVi(nextTitle)
    ).trim();
    const nextMeta =
      dto.metaDescription !== undefined
        ? dto.metaDescription.trim()
        : typeof prevMeta.metaDescription === 'string'
          ? prevMeta.metaDescription
          : '';
    const kw = (
      dto.primaryKeyword ||
      (typeof prevMeta.primaryKeyword === 'string' ? prevMeta.primaryKeyword : '') ||
      (typeof prevMeta.kwGuess === 'string' ? prevMeta.kwGuess : '') ||
      nextTitle.split(/\s+/).slice(0, 4).join(' ')
    ).trim();

    const updatedHtml = dto.updatedHtml ?? snap.updatedHtml ?? snap.originalHtml;
    const targetWc = Math.max(800, countPlainWordsFromHtml(snap.originalHtml) || 1000);
    const seoAfter = computeSeoScore({
      primaryKeyword: kw,
      title: nextTitle,
      slug: nextSlug,
      metaDescription: nextMeta,
      content: updatedHtml,
      targetWordCount: targetWc,
    });

    const updated = await this.prisma.contentAiAutoUpdateSnapshot.update({
      where: { id: snap.id },
      data: {
        title: nextTitle.slice(0, 500),
        updatedHtml,
        seoScoreAfter: seoAfter.score,
        status: snap.status === 'published' ? 'published' : 'draft_saved',
        metaJson: {
          ...prevMeta,
          slug: nextSlug,
          metaDescription: nextMeta,
          primaryKeyword: kw,
          nextTitle,
          nextMeta,
          seoAfter,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      snapshot: updated,
      seoAfter,
    };
  }

  async cauGenerate(userId: string, dto: CauGenerateDto) {
    const reference = 'rewrite:' + crypto.randomUUID();
    await new SeoArticleQuota(this.prisma).reserve(userId, [reference]);
    try {
      return await this.runCauGeneration(userId, dto);
    } catch (error) {
      await new SeoArticleQuota(this.prisma).release(userId, [reference]);
      throw error;
    }
  }

  private async runCauGeneration(userId: string, dto: CauGenerateDto) {
    const snap = await this.prisma.contentAiAutoUpdateSnapshot.findFirst({
      where: { id: dto.snapshotId, userId },
    });
    if (!snap) throw new NotFoundException('Không tìm thấy snapshot bài viết');

    const kw = dto.primaryKeyword.trim();
    const metaObj = (snap.metaJson || {}) as Record<string, unknown> & {
      slug?: string;
      metaDescription?: string;
      nextTitle?: string;
      nextMeta?: string;
    };
    const sourceHtml = (dto.currentHtml || snap.updatedHtml || snap.originalHtml || '').trim();
    const workingTitle = (dto.title || metaObj.nextTitle || snap.title).trim();
    const workingMeta =
      dto.metaDescription !== undefined
        ? dto.metaDescription.trim()
        : metaObj.nextMeta || metaObj.metaDescription || '';

    const beforeSeo = computeSeoScore({
      primaryKeyword: kw,
      title: workingTitle,
      slug: metaObj.slug || slugifyVi(workingTitle),
      metaDescription: workingMeta,
      content: sourceHtml,
    });

    const resolvedKb = await this.knowledge.resolveKnowledgeContext(userId, {
      keyword: kw,
      knowledgeMode: dto.knowledgeMode,
      seoKbId: dto.seoKbId,
      ragKbId: dto.ragKbId,
      topicalMapId: dto.topicalMapId,
      topicalNodeId: dto.topicalNodeId,
    });
    const kbContext = resolvedKb.contextText;

    const resolvedSkill = await this.skills.resolveSkillForGeneration(userId, dto.writingSkillId);
    const skillCtx = this.skills.buildPromptContext(resolvedSkill);

    const selectedIssuesBlock =
      Array.isArray(dto.issueLabels) && dto.issueLabels.length > 0
        ? dto.issueLabels.map((label) => `- ${label}`).join('\n')
        : beforeSeo.fixableIssues.map((i) => `- ${i}`).join('\n') ||
          '- Mở rộng chiều sâu nội dung và bố cục H2/H3.';

    const targetWc = Math.max(900, beforeSeo.stats.words || 1000);
    const prompt = `Bạn là chuyên gia tối ưu SEO Onpage. Hãy nâng cấp bài viết HTML dưới đây cho từ khóa chính "${kw}".
Trọng tâm cần tối ưu: ${dto.focus || 'Cải thiện cấu trúc H2/H3, mật độ từ khóa tự nhiên, blockquote/FAQ, bảng/danh sách, tăng điểm SEO lên 88+/100'}.
Các điểm yếu cần khắc phục trực tiếp:
${selectedIssuesBlock}
${kbContext ? `\nDữ liệu Knowledge Base / RAG tham khảo:\n${kbContext}\n` : ''}
${skillCtx.userPromptBlock ? `\n${skillCtx.userPromptBlock}\n` : ''}

Yêu cầu giữ cấu trúc:
- Giữ nguyên thông tin cốt lõi, các liên kết hiện có, Gutenberg comment (<!-- wp:... -->) và shortcode (nếu có).
- Giữ tối thiểu ~${targetWc} từ văn bản thuần (KHÔNG cắt ngắn bài).
- Xuất 1 dòng JSON comment ở đầu:
<!--SEO_META:{"title":"...","metaDescription":"..."}-->
Sau đó xuất toàn bộ HTML bài viết sạch đã tối ưu.

Bài viết hiện tại (${beforeSeo.stats.words} từ):
${sourceHtml.slice(0, 28000)}`;

    const res = await this.llm.generateText(userId, {
      system: [
        'Bạn là Senior SEO Editor tiếng Việt. Chỉ trả về HTML sạch.',
        skillCtx.systemInstruction,
      ]
        .filter(Boolean)
        .join(' '),
      user: prompt,
      provider: dto.llmProvider,
      temperature: 0.45,
      maxTokens: articleMaxTokensBudget(targetWc),
    });
    if (resolvedSkill) {
      this.skills.recordSkillUsage(resolvedSkill.id);
    }

    let nextTitle = workingTitle;
    let nextMeta = workingMeta;
    let body = res.text;
    const metaComment = body.match(/<!--SEO_META:(\{[\s\S]*?\})-->/);
    if (metaComment && metaComment[1]) {
      try {
        const parsed = JSON.parse(metaComment[1]) as {
          title?: string;
          metaDescription?: string;
        };
        if (parsed.title) nextTitle = parsed.title;
        if (parsed.metaDescription) nextMeta = parsed.metaDescription;
      } catch {
        // ignore malformed meta comment
      }
      body = body.replace(metaComment[0], '').trim();
    }

    const updatedHtml = cleanAiHtml(body);
    const afterSeo = computeSeoScore({
      primaryKeyword: kw,
      title: nextTitle,
      slug: metaObj.slug || slugifyVi(nextTitle),
      metaDescription: nextMeta,
      content: updatedHtml,
    });

    const updated = await this.prisma.contentAiAutoUpdateSnapshot.update({
      where: { id: snap.id },
      data: {
        updatedHtml,
        seoScoreBefore: snap.seoScoreBefore ?? beforeSeo.score,
        seoScoreAfter: afterSeo.score,
        status: 'ai_ready',
        metaJson: {
          ...metaObj,
          primaryKeyword: kw,
          nextTitle,
          nextMeta,
          seoBefore: (metaObj as { seoBefore?: unknown }).seoBefore ?? beforeSeo,
          seoAfter: afterSeo,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      snapshot: updated,
      seoBefore: beforeSeo,
      seoAfter: afterSeo,
      nextTitle,
      nextMeta,
    };
  }

  async cauPublish(userId: string, dto: CauPublishDto) {
    const snap = await this.prisma.contentAiAutoUpdateSnapshot.findFirst({
      where: { id: dto.snapshotId, userId },
    });
    if (!snap) throw new NotFoundException('Không tìm thấy snapshot');
    const htmlToPublish = snap.updatedHtml || snap.originalHtml;
    if (!htmlToPublish) {
      throw new BadRequestException('Chưa có nội dung bài viết để publish');
    }
    if (!snap.publishingSiteId) {
      throw new BadRequestException(
        'Bài viết này chưa gắn với WordPress site đã kết nối. Hãy chọn website trong danh sách site đã kết nối.',
      );
    }

    const metaObj = (snap.metaJson || {}) as {
      nextTitle?: string;
      nextMeta?: string;
      slug?: string;
    };
    const res = await this.publishToWordpress(userId, {
      siteId: snap.publishingSiteId,
      wpPostId: snap.wpPostId ?? undefined,
      title: metaObj.nextTitle || snap.title,
      slug: metaObj.slug,
      content: htmlToPublish,
      metaDescription: metaObj.nextMeta,
      postStatus: dto.mode === 'draft' ? 'draft' : 'publish',
    });

    const updated = await this.prisma.contentAiAutoUpdateSnapshot.update({
      where: { id: snap.id },
      data: {
        status: dto.mode === 'draft' ? 'draft_saved' : 'published',
        wpPostId: res.wpPostId ?? snap.wpPostId,
      },
    });

    return { ...res, snapshot: updated };
  }

  async cauRestore(userId: string, dto: CauRestoreDto) {
    const snap = await this.prisma.contentAiAutoUpdateSnapshot.findFirst({
      where: { id: dto.snapshotId, userId },
    });
    if (!snap) throw new NotFoundException('Không tìm thấy snapshot');
    if (!snap.publishingSiteId || !snap.wpPostId) {
      throw new BadRequestException('Snapshot thiếu thông tin WordPress Post ID để khôi phục.');
    }

    const res = await this.publishToWordpress(userId, {
      siteId: snap.publishingSiteId,
      wpPostId: snap.wpPostId,
      title: snap.title,
      content: snap.originalHtml,
      postStatus: 'publish',
    });

    const updated = await this.prisma.contentAiAutoUpdateSnapshot.update({
      where: { id: snap.id },
      data: { status: 'restored' },
    });
    return { ...res, snapshot: updated, message: 'Đã khôi phục bản gốc lên WordPress.' };
  }

  async cauHistory(userId: string) {
    const items = await this.prisma.contentAiAutoUpdateSnapshot.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { items };
  }
}
