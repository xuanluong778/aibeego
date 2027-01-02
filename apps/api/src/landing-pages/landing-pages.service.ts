import { writePlanFile, writeImagePlanFile } from '../common/uploads/plan-storage';
import { prepareImageUpload } from '../common/uploads/prepare-image-upload';
import { StorageService } from '../common/storage/storage.service';
import { MediaLifecycleService } from '../common/storage/media-lifecycle.service';
import { domainMethods } from './landing-page-domain-manager';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  OnModuleInit,
} from '@nestjs/common';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'fs';
import { basename, extname, join } from 'path';
import {
  AutomationTriggerType,
  LandingPageDomainStatus,
  LandingPageEventType,
  LandingPageStatus,
  LandingPageTheme,
  Prisma,
} from '@marketingspa/database';
import { LandingPagePublicCacheService } from './landing-page-public-cache.service';
import {
  matchesPublishedFormVersion,
  publishedFormVersion,
  publishedFormVersions,
  publishedLeadTarget,
} from './landing-page-form-contract';
import {
  LANDING_PAGE_SYSTEM_TEMPLATES,
  LANDING_PAGE_TEMPLATE_CATALOG_VERSION,
  sortLandingPageTemplatesForCategory,
  applyBusinessProfileToSpec,
  buildLandingPageChatbotPublicConfig,
  createEmptyLandingPageSpec,
  createBlankLandingPageSpec,
  cloneLandingPageSpecWithNewIds,
  refreshClonedTemplateSpec,
  specWithEditableHtmlSections,
  analyzeLandingPageHeuristic,
  applyLandingPageDoctorPatches,
  extractLandingPageUrlSummary,
  landingPageDoctorReportSchema,
  selectLandingPageTemplate,
  mergeLandingPageAiBrief,
  normalizeLandingPageBriefSuggestInput,
  normalizeTemplateContentBrief,
  collectTemplateContentSlots,
  buildTemplateContentManifest,
  validateOutlineDirection,
  validateApprovedOutline,
  planTemplateContent,
  protectedTemplateSlotIds,
  resolveTemplateCatalogImage,
  stabilizeTemplateVisualAndCountdownProposals,
  summarizeTemplateBoxCoverage,
  extractTemplateUrlSource,
  templateUrlBrief,
  buildEditorialContext,
  type TemplateUrlSource,
  type TemplateContentBrief,
  type TemplateContentOutlineResult,
  type TemplateContentResult,
  protectLandingPageAiUserContent,
  type LandingPageDoctorReport,
  type LandingPageUrlSummary,
  CREDIT_FEATURE_CODES,
  hashInlineAiFieldContent,
  isBusinessProfileEmpty,
  sanitizeLandingPageChatbotConfig,
  sanitizeLandingPageContactConfig,
  buildLandingPageContactPublicConfig,
  sanitizeLandingPageSpec,
  shouldSkipOpenAiInlineSuggest,
  slugifyLandingPage,
  validateLandingPageLayoutIntegrity,
  validateLandingPageSpec,
  type BusinessProfileData,
  type LandingPageInlineAiRequest,
  buildLandingPageLeadWebhookPayload,
  isSafeWebhookUrl,
  mergeLeadFormTags,
  postLandingPageLeadWebhook,
  type LandingPageSpec,
  type LandingPageTheme as SharedTheme,
} from '@marketingspa/shared';
import { createHash, randomBytes, randomUUID } from 'crypto';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.constants';
import { PrismaService } from '../prisma/prisma.service';
import { RateLimitService } from '../common/services/rate-limit.service';
import { LeadsService } from '../leads/leads.service';
import { AutomationEngineService } from '../crm/automation-engine.service';
import { LandingPageAiService } from './landing-page-ai.service';
import { LandingPageChatbotService } from './landing-page-chatbot.service';
import {
  assertLpChatbotOrgTrialAllowed,
  lpChatbotPublicDenyCode,
} from './landing-page-chatbot-rollout.util';
import { LandingPagePlatformDomains, isPlatformDomainKey } from './landing-page-platform-domain';
import { CreditService, isInsufficientCredits } from '../credit/credit.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { isPlatformAdmin, TEMPLATE_PACK_MANAGED_TAG } from './template-pack';
import {
  assertUploadFile,
  PUBLIC_IMAGE_EXT,
  PUBLIC_MEDIA_EXT,
  PUBLIC_UPLOAD_PREFIX,
  randomStoredFilename,
} from '../common/uploads/upload-policy';
import type {
  AutosaveLandingPageDto,
  CreateLandingPageDto,
  GenerateLandingPageAiDto,
  GenerateTemplateContentDto,
  GenerateTemplateOutlineDto,
  ImportTemplateUrlImageDto,
  SuggestLandingPageBriefDto,
  ApplyBusinessProfileDto,
  UpsertBusinessProfileDto,
  InlineAiSuggestFieldDto,
  CrawlLandingPageUrlDto,
  ApplyPageDoctorDto,
  RestoreLandingPageVersionDto,
  LandingPageAnalyticsQueryDto,
  ListLandingPageTemplatesQueryDto,
  ListLandingPagesQueryDto,
  PublishLandingPageDto,
  SubmitLandingPageLeadDto,
  TrackLandingPageEventDto,
  UpdateLandingPageDto,
  UpsertCustomDomainDto,
} from './dto/landing-pages.dto';
import {
  decideLandingPageAutosave,
  readLandingPageRequestHash,
  publishRevisionAllowed,
  readLandingPageRequestId,
  readLandingPageRevision,
} from './landing-page-revision';
import {
  hashLandingPageAutosaveRequest,
  landingPageAutosaveContentKey,
} from './landing-page-autosave-receipt';

const THEME_MAP: Record<string, LandingPageTheme> = {
  MODERN: LandingPageTheme.MODERN,
  PREMIUM: LandingPageTheme.PREMIUM,
  MINIMAL: LandingPageTheme.MINIMAL,
  BOLD: LandingPageTheme.BOLD,
  CORPORATE: LandingPageTheme.CORPORATE,
};

const LP_SOURCE_CODE = 'landing_page';

const IDEMPOTENCY_TTL_MS = 15 * 60 * 1000;

type IdemEntry<T> = {
  expiresAt: number;
  value?: T;
  promise?: Promise<T>;
};

@Injectable()
export class LandingPagesService implements OnModuleInit {
  private readonly logger = new Logger(LandingPagesService.name);
  private readonly createIdem = new Map<
    string,
    IdemEntry<ReturnType<LandingPagesService['serializePage']>>
  >();
  private readonly generateIdem = new Map<string, IdemEntry<unknown>>();
  /** Retain provider output even when saving conflicts with a concurrent edit. */
  private readonly generateContentIdem = new Map<
    string,
    IdemEntry<Awaited<ReturnType<LandingPageAiService['generate']>>>
  >();
  private readonly templateContentIdem = new Map<string, IdemEntry<TemplateContentResult>>();
  private readonly templateOutlineIdem = new Map<string, IdemEntry<TemplateContentOutlineResult>>();
  private readonly templateUrlSources = new Map<
    string,
    { expiresAt: number; source: TemplateUrlSource }
  >();
  private readonly doctorApplyIdem = new Map<string, IdemEntry<unknown>>();
  private readonly leadSubmitIdem = new Map<
    string,
    IdemEntry<{
      ok: true;
      leadId: string;
      updated: boolean;
      landingPageId: string;
      submissionId: string;
    }>
  >();
  /** Org-scoped crawl cache: key = orgId:urlHash → summary + expiry */
  private readonly urlCrawlCache = new Map<
    string,
    {
      expiresAt: number;
      summary: LandingPageUrlSummary;
      content?: Omit<TemplateUrlSource, 'sourceId'>;
    }
  >();
  private static readonly URL_CRAWL_TTL_MS = 10 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly rateLimit: RateLimitService,
    private readonly leads: LeadsService,
    private readonly automation: AutomationEngineService,
    private readonly ai: LandingPageAiService,
    private readonly credit: CreditService,
    private readonly landingChatbot: LandingPageChatbotService,
    private readonly publicCache: LandingPagePublicCacheService,
    @Optional() @Inject(REDIS_CLIENT) private readonly redis?: Redis,
    @Optional() private readonly storage?: StorageService,
    @Optional() private readonly mediaLifecycle?: MediaLifecycleService,
  ) {}

  private purgeIdemMap(map: Map<string, IdemEntry<unknown>>) {
    const now = Date.now();
    for (const [k, v] of map) {
      if (v.expiresAt < now) map.delete(k);
    }
  }

  private normalizeIdemKey(raw?: string | null): string | null {
    const key = (raw || '').trim().slice(0, 120);
    return key || null;
  }

  private async withIdempotency<T>(
    map: Map<string, IdemEntry<T>>,
    cacheKey: string | null,
    factory: () => Promise<T>,
  ): Promise<T> {
    if (!cacheKey) return factory();
    this.purgeIdemMap(map as Map<string, IdemEntry<unknown>>);
    const existing = map.get(cacheKey);
    if (existing && existing.expiresAt > Date.now()) {
      if (existing.value !== undefined) return existing.value;
      if (existing.promise) return existing.promise;
    }
    const entry: IdemEntry<T> = { expiresAt: Date.now() + IDEMPOTENCY_TTL_MS };
    const promise = (
      this.redis &&
      /^(?:lp:generate:|lp:create:|lp:brief-suggest:|lp:template-content:)/.test(cacheKey)
        ? this.withSharedAiIdempotency(cacheKey, factory)
        : factory()
    )
      .then((value) => {
        entry.value = value;
        entry.promise = undefined;
        entry.expiresAt = Date.now() + IDEMPOTENCY_TTL_MS;
        return value;
      })
      .catch((err) => {
        map.delete(cacheKey);
        throw err;
      });
    entry.promise = promise;
    map.set(cacheKey, entry);
    return promise;
  }

  private async withSharedAiIdempotency<T>(key: string, factory: () => Promise<T>): Promise<T> {
    const redis = this.redis!;
    if (redis.status !== 'ready')
      throw new ServiceUnavailableException(
        'Hệ thống đang kết nối lại. Vui lòng thử lại với yêu cầu hiện tại.',
      );
    const lock = `${key}:lock`;
    const resultKey = `${key}:result`;
    const token = randomUUID();
    const deadline = Date.now() + 100_000;
    while (Date.now() < deadline) {
      const cached = await redis.get(resultKey);
      if (cached) return JSON.parse(cached) as T;
      if (await redis.set(lock, token, 'PX', 180_000, 'NX')) {
        try {
          const completed = await redis.get(resultKey);
          if (completed) return JSON.parse(completed) as T;
          const value = await factory();
          await redis.set(resultKey, JSON.stringify(value), 'PX', IDEMPOTENCY_TTL_MS);
          return value;
        } finally {
          await redis.eval(
            "if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end",
            1,
            lock,
            token,
          );
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new ConflictException(
      'Yêu cầu này vẫn đang xử lý. Vui lòng thử lại, hệ thống sẽ dùng lại kết quả hiện tại.',
    );
  }

  async onModuleInit() {
    try {
      await this.ensureSystemTemplates();
    } catch (err) {
      this.logger.warn(`ensureSystemTemplates skipped: ${String(err)}`);
    }
  }

  private templatesSyncedForVersion: string | null = null;

  /**
   * Idempotent catalog sync: upsert by slug, dedupe, remove orphans.
   * Safe across API restarts — does not grow DB rows when catalog unchanged.
   */
  async ensureSystemTemplates(opts?: { force?: boolean }) {
    const force = opts?.force === true;
    if (!force && this.templatesSyncedForVersion === LANDING_PAGE_TEMPLATE_CATALOG_VERSION) {
      return { synced: LANDING_PAGE_SYSTEM_TEMPLATES.length, skipped: true as const };
    }

    const catalog = LANDING_PAGE_SYSTEM_TEMPLATES;
    const catalogSlugs = catalog.map((t) => t.slug);
    const catalogSet = new Set(catalogSlugs);

    const existing = await this.prisma.landingPageTemplate.findMany({
      where: { organizationId: null, isSystem: true },
      select: { id: true, slug: true, thumbnailUrl: true, tags: true },
    });

    // Deduplicate slug collisions (keep first, delete rest).
    const seenSlug = new Set<string>();
    const duplicateIds: string[] = [];
    for (const row of existing) {
      if (seenSlug.has(row.slug)) duplicateIds.push(row.id);
      else seenSlug.add(row.slug);
    }
    if (duplicateIds.length) {
      await this.prisma.landingPageTemplate.deleteMany({ where: { id: { in: duplicateIds } } });
      this.logger.warn(`LP templates deduped: removed ${duplicateIds.length} duplicate slug rows`);
    }

    const afterDedupe = duplicateIds.length
      ? await this.prisma.landingPageTemplate.findMany({
          where: { organizationId: null, isSystem: true },
          select: { id: true, slug: true, thumbnailUrl: true, tags: true },
        })
      : existing.filter((r) => !duplicateIds.includes(r.id));

    const packManaged = (tags: string[] | null | undefined) =>
      (tags || []).includes(TEMPLATE_PACK_MANAGED_TAG);
    const bySlug = new Map(afterDedupe.map((r) => [r.slug, r]));
    const unmanaged = afterDedupe.filter((r) => !packManaged(r.tags));
    const orphanIds = unmanaged.filter((r) => !catalogSet.has(r.slug)).map((r) => r.id);
    if (orphanIds.length) {
      await this.prisma.landingPageTemplate.deleteMany({ where: { id: { in: orphanIds } } });
      for (const id of orphanIds) {
        const hit = [...bySlug.entries()].find(([, v]) => v.id === id);
        if (hit) bySlug.delete(hit[0]);
      }
    }

    const allPresent = catalogSlugs.every((s) => bySlug.has(s));
    const countOk =
      unmanaged.length === catalogSlugs.filter((s) => unmanaged.some((r) => r.slug === s)).length &&
      unmanaged.every((r) => catalogSet.has(r.slug));
    const thumbsOk = unmanaged.every((r) =>
      Boolean(r.thumbnailUrl && r.thumbnailUrl.includes(`${r.slug}-thumb.webp`)),
    );

    let dbCatalogVersion: string | null = null;
    if (!force && allPresent && countOk) {
      const probeSlug = catalogSlugs[0];
      const probeRow = probeSlug ? bySlug.get(probeSlug) : undefined;
      if (probeRow) {
        const probe = await this.prisma.landingPageTemplate.findUnique({
          where: { id: probeRow.id },
          select: { definition: true },
        });
        const meta = (probe?.definition as { meta?: { catalogVersion?: string } } | null)?.meta;
        dbCatalogVersion = meta?.catalogVersion ?? null;
      }
    }

    // Restart-stable fast path: catalog already matches DB (no write storm).
    if (
      !force &&
      allPresent &&
      countOk &&
      thumbsOk &&
      dbCatalogVersion === LANDING_PAGE_TEMPLATE_CATALOG_VERSION
    ) {
      this.templatesSyncedForVersion = LANDING_PAGE_TEMPLATE_CATALOG_VERSION;
      return {
        synced: catalog.length,
        skipped: true as const,
        reason: 'idempotent-db-match',
      };
    }

    for (const def of catalog) {
      const row = bySlug.get(def.slug);
      const data = {
        slug: def.slug,
        name: def.name,
        category: def.category,
        theme: THEME_MAP[def.theme] ?? LandingPageTheme.MODERN,
        description: def.description,
        tags: def.tags,
        thumbnailUrl: def.thumbnail?.slice(0, 2000) || null,
        definition: sanitizeLandingPageSpec(def.spec) as unknown as Prisma.InputJsonValue,
        isSystem: true,
        organizationId: null,
      };
      if (row && packManaged(row.tags)) continue;
      if (row) {
        await this.prisma.landingPageTemplate.update({
          where: { id: row.id },
          data: { ...data, updatedAt: new Date() },
        });
      } else {
        const created = await this.prisma.landingPageTemplate.create({ data });
        bySlug.set(def.slug, {
          id: created.id,
          slug: created.slug,
          thumbnailUrl: created.thumbnailUrl,
          tags: created.tags,
        });
      }
    }

    this.templatesSyncedForVersion = LANDING_PAGE_TEMPLATE_CATALOG_VERSION;
    return { synced: catalog.length, skipped: false as const };
  }

  private creationTemplateSpec(
    template: { definition?: unknown; publishedDefinition?: unknown },
    raw?: unknown,
  ): LandingPageSpec {
    return this.parseSpec(raw ?? template.publishedDefinition ?? template.definition);
  }

  private parseSpec(raw: unknown): LandingPageSpec {
    return sanitizeLandingPageSpec(raw);
  }

  /**
   * Public/Preview surface: keep render-critical meta (inlineTextStyles,
   * responsiveInlineTextStyles, elementFreeLayouts, elementHidden, elementLocked,
   * layout, category, themePreset, …) and only strip builder provenance.
   * Shared by getPublicBySlug + getPublicByPreviewToken to avoid drift.
   */
  private toPublicSpec(parsed: LandingPageSpec): LandingPageSpec {
    // CRM routing, unpublished contact inputs, and webhook credentials belong
    // only on the server, including on draft-preview routes.
    const { contactWidget: _dropContactWidget, ...publicBase } = parsed;
    void _dropContactWidget;
    parsed = {
      ...publicBase,
      blocks: publicBase.blocks.map((block) => {
        if (block.type !== 'LeadForm') return block;
        const { crm: _crm, ...publicForm } = block;
        void _crm;
        return publicForm;
      }),
    };
    const metaIn = parsed.meta;
    if (!metaIn || typeof metaIn !== 'object') {
      const { meta: _drop, ...rest } = parsed as LandingPageSpec & { meta?: unknown };
      void _drop;
      return rest;
    }
    const {
      fieldSources: _fieldSources,
      profileAppliedAt: _profileAppliedAt,
      lastAiAt: _lastAiAt,
      clientRevision: _clientRevision,
      lastAutosaveRequestId: _lastAutosaveRequestId,
      gallery: _gallery,
      ...safeMeta
    } = metaIn as typeof metaIn & Record<string, unknown>;
    void _fieldSources;
    void _profileAppliedAt;
    void _lastAiAt;
    void _clientRevision;
    void _lastAutosaveRequestId;
    void _gallery;
    const hasSafe = Object.keys(safeMeta).length > 0;
    const { meta: _meta, ...rest } = parsed as LandingPageSpec & { meta?: unknown };
    void _meta;
    return hasSafe ? { ...rest, meta: safeMeta as LandingPageSpec['meta'] } : rest;
  }

  private toSharedTheme(theme?: string | null): SharedTheme {
    const t = (theme || 'MODERN').toUpperCase();
    if (t === 'PREMIUM' || t === 'MINIMAL' || t === 'BOLD' || t === 'CORPORATE') return t;
    return 'MODERN';
  }

  private async assertPage(organizationId: string, id: string) {
    const row = await this.prisma.landingPage.findFirst({
      where: { id, organizationId },
    });
    if (!row) throw new NotFoundException('Landing page không tồn tại');
    return row;
  }

  /** Reject cross-tenant or inactive CRM routing links configured on LeadForm blocks. */
  private async assertValidLeadFormCrmScope(
    organizationId: string,
    spec: LandingPageSpec,
    db: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<void> {
    const crms = spec.blocks
      .filter(
        (b): b is Extract<LandingPageSpec['blocks'][number], { type: 'LeadForm' }> =>
          b.type === 'LeadForm',
      )
      .map((b) => b.crm)
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (!crms.length) return;

    const pipelineIds = Array.from(
      new Set(crms.map((c) => c.pipelineId?.trim()).filter((v): v is string => Boolean(v))),
    );
    const stageIds = Array.from(
      new Set(crms.map((c) => c.stageId?.trim()).filter((v): v is string => Boolean(v))),
    );
    const assignedToIds = Array.from(
      new Set(crms.map((c) => c.assignedToId?.trim()).filter((v): v is string => Boolean(v))),
    );

    const [pipelines, stages, employees] = await Promise.all([
      pipelineIds.length
        ? db.funnelPipeline.findMany({
            where: { id: { in: pipelineIds }, organizationId },
            select: { id: true },
          })
        : Promise.resolve([]),
      stageIds.length
        ? db.funnelStage.findMany({
            where: { id: { in: stageIds }, organizationId },
            select: { id: true, pipelineId: true },
          })
        : Promise.resolve([]),
      assignedToIds.length
        ? db.employee.findMany({
            where: { id: { in: assignedToIds }, organizationId, isActive: true },
            select: { id: true },
          })
        : Promise.resolve([]),
    ]);

    const pipelineSet = new Set(pipelines.map((p) => p.id));
    const stageMap = new Map(stages.map((s) => [s.id, s.pipelineId]));
    const employeeSet = new Set(employees.map((e) => e.id));

    for (const crm of crms) {
      const pid = crm.pipelineId?.trim();
      const sid = crm.stageId?.trim();
      const eid = crm.assignedToId?.trim();
      if (pid && !pipelineSet.has(pid)) {
        throw new BadRequestException({
          code: 'INVALID_LEAD_FORM_CRM',
          message: 'Pipeline CRM không hợp lệ hoặc không thuộc tổ chức hiện tại.',
        });
      }
      if (sid) {
        const ownerPipeline = stageMap.get(sid);
        if (!ownerPipeline || (pid && ownerPipeline !== pid)) {
          throw new BadRequestException({
            code: 'INVALID_LEAD_FORM_CRM',
            message: 'Giai đoạn CRM không hợp lệ hoặc không thuộc pipeline/tổ chức hiện tại.',
          });
        }
      }
      if (eid && !employeeSet.has(eid)) {
        throw new BadRequestException({
          code: 'INVALID_LEAD_FORM_CRM',
          message: 'Nhân viên phụ trách CRM không hợp lệ hoặc không thuộc tổ chức hiện tại.',
        });
      }
    }
  }

  private assertMutable(status: LandingPageStatus) {
    if (status === LandingPageStatus.ARCHIVED) {
      throw new BadRequestException('Trang đã archive — duplicate để chỉnh sửa');
    }
  }

  private serializePage(row: {
    id: string;
    organizationId: string;
    createdById: string | null;
    templateId: string | null;
    name: string;
    slug: string;
    status: LandingPageStatus;
    theme: LandingPageTheme;
    draftSpec: unknown;
    publishedSpec: unknown;
    seoTitle: string | null;
    seoDescription: string | null;
    seoCanonical: string | null;
    ogImage: string | null;
    robotsIndex: boolean;
    subdomainSlug: string | null;
    customDomain: string | null;
    customDomainStatus: LandingPageDomainStatus | null;
    customDomainError: string | null;
    customDomainVerifiedAt?: Date | null;
    trackingConfig?: unknown;
    publishedAt: Date | null;
    archivedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      organizationId: row.organizationId,
      createdById: row.createdById,
      templateId: row.templateId,
      name: row.name,
      slug: row.slug,
      status: row.status,
      theme: row.theme,
      draftSpec: this.parseSpec(row.draftSpec),
      publishedSpec: row.publishedSpec ? this.parseSpec(row.publishedSpec) : null,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      seoCanonical: row.seoCanonical,
      ogImage: row.ogImage,
      robotsIndex: row.robotsIndex,
      subdomainSlug: row.subdomainSlug,
      customDomain: row.customDomain,
      customDomainStatus: row.customDomainStatus,
      customDomainError: row.customDomainError,
      customDomainVerifiedAt: row.customDomainVerifiedAt ?? null,
      trackingConfig: (row.trackingConfig as Record<string, unknown> | null) ?? null,
      publishedAt: row.publishedAt,
      archivedAt: row.archivedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      publicPath: `/p/${row.slug}`,
    };
  }

  async getSpaExperience(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, lpSpaExperienceEnabled: true },
    });
    if (!org) {
      throw new NotFoundException('Organization không tồn tại');
    }
    const spaExperienceEnabled = Boolean(org.lpSpaExperienceEnabled);
    return {
      organizationId: org.id,
      spaExperienceEnabled,
      defaultCreateMode: spaExperienceEnabled ? ('template' as const) : ('ai' as const),
      defaultTemplateCategory: spaExperienceEnabled ? ('spa' as const) : ('' as const),
      scope: 'landing-pages' as const,
    };
  }

  async setSpaExperience(user: AuthUser, enabled: boolean) {
    if (typeof enabled !== 'boolean') {
      throw new BadRequestException('enabled phải là giá trị boolean (true hoặc false)');
    }
    const organizationId = user.organizationId;
    const existing = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Organization không tồn tại');
    }
    await this.prisma.organization.update({
      where: { id: organizationId },
      data: { lpSpaExperienceEnabled: Boolean(enabled) },
    });
    return this.getSpaExperience(organizationId);
  }

  async overview(organizationId: string) {
    await this.ensureSystemTemplates();
    const [total, published, draft, archived, templates, org] = await Promise.all([
      this.prisma.landingPage.count({
        where: { organizationId, status: { not: LandingPageStatus.ARCHIVED } },
      }),
      this.prisma.landingPage.count({
        where: { organizationId, status: LandingPageStatus.PUBLISHED },
      }),
      this.prisma.landingPage.count({
        where: { organizationId, status: LandingPageStatus.DRAFT },
      }),
      this.prisma.landingPage.count({
        where: { organizationId, status: LandingPageStatus.ARCHIVED },
      }),
      this.prisma.landingPageTemplate.count({
        where: {
          AND: [
            {
              OR: [{ organizationId: null, isSystem: true }, { organizationId }],
            },
            {
              OR: [
                { publishStatus: 'PUBLISHED' },
                { NOT: { publishedDefinition: { equals: Prisma.DbNull } } },
              ],
            },
          ],
        },
      }),
      this.prisma.organization.findUnique({
        where: { id: organizationId },
        select: { lpSpaExperienceEnabled: true },
      }),
    ]);
    const recent = await this.prisma.landingPage.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
      take: 8,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        theme: true,
        updatedAt: true,
        publishedAt: true,
      },
    });
    return {
      total,
      published,
      draft,
      archived,
      templates,
      recent,
      spaExperienceEnabled: Boolean(org?.lpSpaExperienceEnabled),
      defaultSubdomainHint: '{slug}.lp.aibeego.com',
    };
  }

  async listTemplates(
    organizationId: string,
    query: ListLandingPageTemplatesQueryDto,
    user?: AuthUser,
  ) {
    await this.ensureSystemTemplates();
    const includeSystem = query.includeSystem !== false;
    const admin = isPlatformAdmin(user);
    const q = (query.q || '').trim().toLowerCase();
    const designFamilyQ = (query.designFamily || '').trim().toLowerCase();
    const conversionGoalQ = (query.conversionGoal || '').trim().toLowerCase();
    const items = await this.prisma.landingPageTemplate.findMany({
      where: {
        ...(query.category ? { category: query.category } : {}),
        ...(query.theme ? { theme: THEME_MAP[query.theme] } : {}),
        AND: [
          {
            OR: [
              ...(includeSystem ? [{ organizationId: null, isSystem: true }] : []),
              { organizationId },
            ],
          },
          ...(admin
            ? []
            : [
                {
                  OR: [
                    { publishStatus: 'PUBLISHED' as const },
                    { NOT: { publishedDefinition: { equals: Prisma.DbNull } } },
                  ],
                },
              ]),
        ],
      },
      orderBy: [{ isSystem: 'desc' }, { category: 'asc' }, { name: 'asc' }],
    });
    const mapped = items.map((t) => {
      const visibleRaw = admin ? t.definition : (t.publishedDefinition ?? t.definition);
      const def = this.parseSpec(visibleRaw);
      const gallery = def.meta?.gallery;
      const recipe = def.meta?.architectureRecipe;
      const designFamily =
        (typeof def.meta?.designFamily === 'string' && def.meta.designFamily) ||
        (typeof recipe?.designFamily === 'string' && recipe.designFamily) ||
        null;
      const conversionGoal =
        (typeof def.meta?.conversionGoal === 'string' && def.meta.conversionGoal) ||
        (typeof recipe?.conversionGoal === 'string' && recipe.conversionGoal) ||
        null;
      const architectureId =
        (typeof recipe?.architectureId === 'string' && recipe.architectureId) ||
        (typeof gallery?.architecture?.id === 'string' && gallery.architecture.id) ||
        null;
      const badges = (gallery?.badges ||
        (t.tags || [])
          .filter((x) => x.startsWith('badge:'))
          .map((x) => x.slice(6))
          .filter((b) => b === 'new' || b === 'popular' || b === 'high_conversion')) as Array<
        'new' | 'popular' | 'high_conversion'
      >;
      return {
        id: t.id,
        slug: t.slug,
        name: t.name,
        category: t.category,
        theme: t.theme,
        description: t.description,
        tags: t.tags,
        version:
          typeof def.meta?.templateVersion === 'number' &&
          Number.isFinite(def.meta.templateVersion) &&
          def.meta.templateVersion >= 1
            ? Math.floor(def.meta.templateVersion)
            : 1,
        thumbnailUrl: def.meta?.htmlConverted
          ? gallery?.thumbnail || null
          : t.thumbnailUrl || gallery?.thumbnail || null,
        previewLongImage: def.meta?.htmlConverted ? null : gallery?.previewLongImage || null,
        htmlPreviewUrl: def.meta?.htmlConverted
          ? null
          : htmlPreviewPath(t.id, visibleRaw, t.updatedAt),
        badges,
        designFamily,
        conversionGoal,
        architectureId,
        isSystem: t.isSystem,
        ...(admin
          ? {
              publishStatus: t.publishStatus,
              hasPublishedVersion: t.publishedDefinition != null,
            }
          : {}),
      };
    });
    let filtered = sortLandingPageTemplatesForCategory(mapped, query.category);
    if (designFamilyQ) {
      filtered = filtered.filter((t) => (t.designFamily || '').toLowerCase() === designFamilyQ);
    }
    if (conversionGoalQ) {
      filtered = filtered.filter((t) => (t.conversionGoal || '').toLowerCase() === conversionGoalQ);
    }
    if (q) {
      filtered = filtered.filter((t) => {
        const hay = `${t.name} ${t.description} ${t.slug} ${t.category} ${t.designFamily || ''} ${
          t.conversionGoal || ''
        } ${(t.tags || []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      });
    }
    return {
      items: filtered,
      total: filtered.length,
    };
  }

  async getTemplate(organizationId: string, idOrSlug: string, user?: AuthUser) {
    await this.ensureSystemTemplates();
    const admin = isPlatformAdmin(user);
    const row = await this.prisma.landingPageTemplate.findFirst({
      where: {
        OR: [
          { id: idOrSlug, organizationId: null, isSystem: true },
          { id: idOrSlug, organizationId },
          { slug: idOrSlug, organizationId: null, isSystem: true },
          { slug: idOrSlug, organizationId },
        ],
      },
    });
    if (!row) throw new NotFoundException('Template không tồn tại');
    if (!admin && row.publishStatus === 'DRAFT' && row.publishedDefinition == null) {
      throw new NotFoundException('Template không tồn tại');
    }
    const visibleRaw = admin ? row.definition : (row.publishedDefinition ?? row.definition);
    const parsedDef = this.parseSpec(visibleRaw);
    const templateVersion =
      typeof parsedDef.meta?.templateVersion === 'number' &&
      Number.isFinite(parsedDef.meta.templateVersion) &&
      parsedDef.meta.templateVersion >= 1
        ? Math.floor(parsedDef.meta.templateVersion)
        : 1;
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      theme: row.theme,
      description: row.description,
      tags: row.tags,
      version: templateVersion,
      thumbnailUrl: row.thumbnailUrl,
      isSystem: row.isSystem,
      ...(admin
        ? {
            publishStatus: row.publishStatus,
            hasPublishedVersion: row.publishedDefinition != null,
          }
        : {}),
      definition: parsedDef,
    };
  }

  async listPages(organizationId: string, query: ListLandingPagesQueryDto) {
    const status =
      !query.status || query.status === 'ALL' ? undefined : (query.status as LandingPageStatus);
    const q = query.q?.trim();
    const items = await this.prisma.landingPage.findMany({
      where: {
        organizationId,
        ...(status ? { status } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { slug: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
    return { items: items.map((r) => this.serializePage(r)), total: items.length };
  }

  /** New page from an HTML upload becomes editable sections. The template row is not changed. */
  private editableCopyFromImportedHtml(spec: LandingPageSpec): LandingPageSpec {
    const next = specWithEditableHtmlSections(spec);
    if (!next) return spec;
    return this.parseSpec(next);
  }

  private async uniqueSlug(organizationId: string, base: string, excludeId?: string) {
    const slug = slugifyLandingPage(base) || `lp-${Date.now().toString(36)}`;
    // slug is unique per organization. subdomain_slug is unique across all organizations.
    const candidates = [
      slug,
      ...Array.from({ length: 39 }, (_, i) => `${slug}-${i + 2}`),
      `${slug}-${randomUUID().slice(0, 8)}`,
    ];
    for (const candidate of candidates) {
      const clash = await this.prisma.landingPage.findFirst({
        where: {
          ...(excludeId ? { id: { not: excludeId } } : {}),
          OR: [{ organizationId, slug: candidate }, { subdomainSlug: candidate }],
        },
        select: { id: true },
      });
      if (!clash) return candidate;
    }
    return `${slug}-${randomUUID().slice(0, 8)}`;
  }

  async create(user: AuthUser, dto: CreateLandingPageDto) {
    if (dto.mode === 'blank' && (dto.templateId || dto.templateSlug || dto.draftSpec)) {
      throw new BadRequestException('Chỉ chọn một nguồn bản nháp.');
    }
    const idemKey = this.normalizeIdemKey(dto.idempotencyKey);
    const cacheKey = idemKey ? `lp:create:${user.organizationId}:${idemKey}` : null;

    return this.withIdempotency(this.createIdem, cacheKey, async () => {
      await this.ensureSystemTemplates();
      const blank = dto.mode === 'blank';
      let spec = blank
        ? createBlankLandingPageSpec()
        : createEmptyLandingPageSpec(this.toSharedTheme(dto.theme));
      let templateId: string | null = null;
      let theme = THEME_MAP[(blank ? spec.theme : dto.theme) || ''] ?? LandingPageTheme.MODERN;

      if (dto.templateId || dto.templateSlug) {
        const tpl = await this.prisma.landingPageTemplate.findFirst({
          where: {
            OR: [
              ...(dto.templateId
                ? [
                    { id: dto.templateId, organizationId: null, isSystem: true },
                    { id: dto.templateId, organizationId: user.organizationId },
                  ]
                : []),
              ...(dto.templateSlug
                ? [
                    { slug: dto.templateSlug, organizationId: null, isSystem: true },
                    { slug: dto.templateSlug, organizationId: user.organizationId },
                  ]
                : []),
            ],
          },
        });
        if (!tpl) throw new NotFoundException('Template không tồn tại');
        const admin = isPlatformAdmin(user);
        if (!admin && tpl.publishStatus === 'DRAFT' && tpl.publishedDefinition == null) {
          throw new NotFoundException('Template không tồn tại');
        }
        templateId = tpl.id;
        theme = tpl.theme;
        // Clone a copy with fresh ids. User pages never share the template row's JSON.
        const source = admin ? tpl.definition : (tpl.publishedDefinition ?? tpl.definition);
        const parsedSource = this.parseSpec(source);
        const sourceVersion =
          typeof parsedSource.meta?.templateVersion === 'number' &&
          Number.isFinite(parsedSource.meta.templateVersion) &&
          parsedSource.meta.templateVersion >= 1
            ? Math.floor(parsedSource.meta.templateVersion)
            : 1;
        const cloned = refreshClonedTemplateSpec(
          this.editableCopyFromImportedHtml(cloneLandingPageSpecWithNewIds(parsedSource)),
        );
        spec = {
          ...cloned,
          meta: {
            ...(cloned.meta || {}),
            templateSlug: tpl.slug,
            templateVersion: sourceVersion,
          },
        };
      }

      if (dto.draftSpec) {
        if (dto.templateId || dto.templateSlug)
          throw new BadRequestException('Chỉ chọn một nguồn bản nháp.');
        this.assertStrictDraftSpecIntegrity(dto.draftSpec);
        const candidate = sanitizeLandingPageSpec(dto.draftSpec);
        const validation = validateLandingPageSpec(candidate);
        if (!validation.ok)
          throw new BadRequestException({
            code: 'INVALID_SPEC',
            message: validation.errors.join('; '),
          });
        if (candidate.meta?.aiGenerationId) {
          const existing = await this.prisma.landingPage.findFirst({
            where: {
              organizationId: user.organizationId,
              createdById: user.id,
              draftSpec: {
                path: ['meta', 'aiGenerationId'],
                equals: candidate.meta.aiGenerationId,
              },
            },
          });
          if (existing) return this.serializePage(existing);
        }
        spec = candidate;
        theme = THEME_MAP[spec.theme] || LandingPageTheme.MODERN;
      }

      await this.assertValidLeadFormCrmScope(user.organizationId, spec);

      const seo = spec.seo;
      const insert = (slug: string) =>
        this.prisma.landingPage.create({
          data: {
            organizationId: user.organizationId,
            createdById: user.id,
            templateId,
            name: dto.name.trim().slice(0, 120),
            slug,
            status: LandingPageStatus.DRAFT,
            theme,
            draftSpec: spec as unknown as Prisma.InputJsonValue,
            seoTitle: seo.title?.slice(0, 200) ?? dto.name.slice(0, 200),
            seoDescription: seo.metaDescription?.slice(0, 500) ?? null,
            seoCanonical: seo.canonical ?? null,
            ogImage: seo.ogImage ?? null,
            robotsIndex: seo.robotsIndex !== false,
            subdomainSlug: slug,
          },
        });
      let slug = await this.uniqueSlug(user.organizationId, dto.slug || dto.name);
      try {
        return this.serializePage(await insert(slug));
      } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
          throw err;
        }
        slug = await this.uniqueSlug(
          user.organizationId,
          `${dto.slug || dto.name}-${randomUUID().slice(0, 6)}`,
        );
        return this.serializePage(await insert(slug));
      }
    });
  }

  async get(user: AuthUser, id: string) {
    const row = await this.assertPage(user.organizationId, id);
    return this.serializePage(row);
  }

  private assertStrictDraftSpecIntegrity(rawSpec: unknown): void {
    const integrity = validateLandingPageLayoutIntegrity(rawSpec);
    if (!integrity.ok) {
      throw new BadRequestException({
        code: 'INVALID_LAYOUT_SPEC',
        message: integrity.errors.join('; '),
        errors: integrity.errors,
      });
    }
  }

  async update(user: AuthUser, id: string, dto: UpdateLandingPageDto) {
    const row = await this.assertPage(user.organizationId, id);
    this.assertMutable(row.status);

    let draftSpec: Prisma.InputJsonValue | undefined;
    if (dto.draftSpec) {
      this.assertStrictDraftSpecIntegrity(dto.draftSpec);
      const sanitized = sanitizeLandingPageSpec(dto.draftSpec);
      const validation = validateLandingPageSpec(sanitized);
      if (!validation.ok) {
        throw new BadRequestException({
          code: 'INVALID_SPEC',
          message: validation.errors.join('; '),
          errors: validation.errors,
        });
      }
      await this.assertValidLeadFormCrmScope(user.organizationId, sanitized);
      draftSpec = sanitized as unknown as Prisma.InputJsonValue;
    }

    let slug = row.slug;
    if (dto.slug && dto.slug !== row.slug) {
      slug = await this.uniqueSlug(user.organizationId, dto.slug, row.id);
    }

    const theme = dto.theme ? (THEME_MAP[dto.theme] ?? row.theme) : row.theme;
    const updated = await this.prisma.landingPage.update({
      where: { id: row.id },
      data: {
        name: dto.name?.trim().slice(0, 120) ?? undefined,
        slug,
        theme,
        ...(draftSpec !== undefined ? { draftSpec } : {}),
        seoTitle: dto.seoTitle?.slice(0, 200),
        seoDescription: dto.seoDescription?.slice(0, 500),
        seoCanonical: dto.seoCanonical?.slice(0, 2000),
        ogImage: dto.ogImage?.slice(0, 2000),
        robotsIndex: dto.robotsIndex,
        subdomainSlug: dto.subdomainSlug ? slugifyLandingPage(dto.subdomainSlug) : undefined,
        trackingConfig:
          dto.trackingConfig !== undefined
            ? (this.sanitizeTrackingConfig(dto.trackingConfig) as unknown as Prisma.InputJsonValue)
            : undefined,
      },
    });
    return this.serializePage(updated);
  }

  async autosave(user: AuthUser, id: string, dto: AutosaveLandingPageDto) {
    const row = await this.assertPage(user.organizationId, id);
    this.assertMutable(row.status);

    const rawIncoming = dto.draftSpec;
    const storedSpec = sanitizeLandingPageSpec(row.draftSpec);
    if (
      storedSpec.blocks.length > 0 &&
      (!rawIncoming ||
        typeof rawIncoming !== 'object' ||
        !Array.isArray((rawIncoming as LandingPageSpec).blocks))
    ) {
      throw new BadRequestException({
        code: 'DRAFT_SPEC_INCOMPLETE',
        message:
          'Autosave phải gửi nguyên draftSpec (gồm blocks/seo/theme). API không merge từng phần — dùng Builder hoặc spread draftSpec hiện có.',
      });
    }

    const incomingRevision =
      typeof dto.clientRevision === 'number' && Number.isFinite(dto.clientRevision)
        ? Math.floor(dto.clientRevision)
        : null;
    const baseRevision =
      typeof dto.baseRevision === 'number' && Number.isFinite(dto.baseRevision)
        ? Math.floor(dto.baseRevision)
        : null;

    // Sanitize outside the row lock — large specs were exceeding Prisma interactive tx timeout (5s).
    this.assertStrictDraftSpecIntegrity(dto.draftSpec);
    const sanitizedIncoming = sanitizeLandingPageSpec(dto.draftSpec);
    await this.assertValidLeadFormCrmScope(user.organizationId, sanitizedIncoming);
    const incomingChatbot = sanitizeLandingPageChatbotConfig(sanitizedIncoming.chatbot);
    if (incomingChatbot?.enabled) {
      assertLpChatbotOrgTrialAllowed(user.organizationId);
    }
    const requestHash = dto.requestId
      ? hashLandingPageAutosaveRequest({
          // Sanitizers may allocate IDs for legacy input. The submitted payload
          // must retain the same receipt even when that normalization runs again.
          draftSpec: dto.draftSpec,
          name: dto.name?.trim().slice(0, 120),
          baseRevision,
          clientRevision: incomingRevision,
        })
      : null;

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM landing_pages WHERE id = ${row.id} FOR UPDATE`;
      const fresh = await tx.landingPage.findFirst({ where: { id: row.id } });
      if (!fresh) throw new NotFoundException('Landing page not found');
      const decision = decideLandingPageAutosave({
        storedRevision: readLandingPageRevision(fresh.draftSpec),
        storedRequestId: readLandingPageRequestId(fresh.draftSpec),
        baseRevision,
        incomingRevision,
        requestId: dto.requestId ?? null,
        storedRequestHash: readLandingPageRequestHash(fresh.draftSpec),
        requestHash,
      });
      const differentUnchangedDraft =
        decision.action === 'unchanged' &&
        (landingPageAutosaveContentKey(sanitizedIncoming) !==
          landingPageAutosaveContentKey(sanitizeLandingPageSpec(fresh.draftSpec)) ||
          (dto.name !== undefined && dto.name.trim().slice(0, 120) !== fresh.name));
      if (decision.action === 'reject' || differentUnchangedDraft) {
        return {
          id: fresh.id,
          updatedAt: fresh.updatedAt,
          rejected: true as const,
          reason: 'STALE_REVISION' as const,
          clientRevision: readLandingPageRevision(fresh.draftSpec),
          requestId: dto.requestId ?? null,
        };
      }
      if (decision.action === 'idempotent' || decision.action === 'unchanged') {
        return {
          id: fresh.id,
          updatedAt: fresh.updatedAt,
          rejected: false as const,
          clientRevision: decision.nextRevision,
          requestId: dto.requestId ?? null,
        };
      }
      const sanitized = sanitizedIncoming;
      sanitized.meta = {
        ...(sanitized.meta || {}),
        clientRevision: decision.nextRevision,
        ...(dto.requestId
          ? {
              lastAutosaveRequestId: dto.requestId.slice(0, 64),
              // Server-only receipt; shared spec sanitization does not trust/copy it.
              lastAutosaveRequestHash: requestHash,
            }
          : {}),
      };
      const updated = await tx.landingPage.update({
        where: { id: fresh.id },
        data: {
          draftSpec: sanitized as unknown as Prisma.InputJsonValue,
          name: dto.name?.trim().slice(0, 120) ?? undefined,
          seoTitle: sanitized.seo.title?.slice(0, 200),
          seoDescription: sanitized.seo.metaDescription?.slice(0, 500),
          seoCanonical: sanitized.seo.canonical ?? undefined,
          ogImage: sanitized.seo.ogImage ?? null,
          robotsIndex: sanitized.seo.robotsIndex,
          theme: THEME_MAP[sanitized.theme] ?? fresh.theme,
        },
      });
      return {
        id: updated.id,
        updatedAt: updated.updatedAt,
        draftSpec: sanitized,
        rejected: false as const,
        clientRevision: decision.nextRevision,
        requestId: dto.requestId ?? null,
      };
    });
  }

  /**
   * Put a local unsaved draft back after a network drop or closed tab.
   * If the server draft moved, snapshot it into version history first.
   * Never writes publishedSpec.
   */
  async recoverDraft(user: AuthUser, id: string, dto: AutosaveLandingPageDto) {
    const row = await this.assertPage(user.organizationId, id);
    this.assertMutable(row.status);
    const storedRevision = readLandingPageRevision(row.draftSpec);
    const baseRevision =
      typeof dto.baseRevision === 'number' && Number.isFinite(dto.baseRevision)
        ? Math.floor(dto.baseRevision)
        : null;
    if (baseRevision === storedRevision) {
      return this.autosave(user, id, dto);
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM landing_pages WHERE id = ${row.id} FOR UPDATE`;
      const fresh = await tx.landingPage.findFirst({ where: { id: row.id } });
      if (!fresh) throw new NotFoundException('Landing page not found');
      const freshRevision = readLandingPageRevision(fresh.draftSpec);
      const currentDraft = this.parseSpec(fresh.draftSpec);
      this.assertStrictDraftSpecIntegrity(dto.draftSpec);
      const incoming = sanitizeLandingPageSpec(dto.draftSpec);
      // Local recovery snapshots can carry older meta than the client's live
      // revision counter. Never move that counter backwards after recovery.
      const incomingClientRevision =
        typeof dto.clientRevision === 'number' && Number.isSafeInteger(dto.clientRevision)
          ? Math.max(0, dto.clientRevision)
          : 0;
      const nextRevision =
        Math.max(freshRevision, readLandingPageRevision(incoming), incomingClientRevision) + 1;
      incoming.meta = {
        ...(incoming.meta || {}),
        clientRevision: nextRevision,
        lastAutosaveRequestId: (dto.requestId || `recover-${Date.now()}`).slice(0, 64),
      };
      let guardVersion: number | null = null;
      if (baseRevision !== freshRevision) {
        const lastVersion = await tx.landingPageVersion.findFirst({
          where: { landingPageId: fresh.id, organizationId: user.organizationId },
          orderBy: { version: 'desc' },
          select: { version: true },
        });
        guardVersion = (lastVersion?.version ?? 0) + 1;
        await tx.landingPageVersion.create({
          data: {
            organizationId: user.organizationId,
            landingPageId: fresh.id,
            version: guardVersion,
            snapshot: currentDraft as unknown as Prisma.InputJsonValue,
            note: `before-local-recovery|base=${baseRevision ?? 'none'}|stored=${freshRevision}`.slice(
              0,
              500,
            ),
            createdById: user.id,
          },
        });
      }
      const updated = await tx.landingPage.update({
        where: { id: fresh.id },
        data: {
          draftSpec: incoming as unknown as Prisma.InputJsonValue,
          name: dto.name?.trim().slice(0, 120) ?? undefined,
        },
      });
      return {
        ...this.serializePage(updated),
        rejected: false as const,
        clientRevision: nextRevision,
        guardVersion,
        recovered: true as const,
      };
    });
  }

  async publicationOptions(user: AuthUser, id: string) {
    return new LandingPagePlatformDomains(this.prisma).options(user.organizationId, id);
  }

  async subdomainAvailability(user: AuthUser, id: string, label: string) {
    await this.rateLimit.assertWithinLimit(
      'lp:subdomain-check:' + user.organizationId,
      90,
      60000,
      'Bạn kiểm tra quá nhanh. Vui lòng thử lại sau.',
    );
    return new LandingPagePlatformDomains(this.prisma).availability(user.organizationId, id, label);
  }

  async publish(user: AuthUser, id: string, dto: PublishLandingPageDto) {
    const gate = await this.assertPage(user.organizationId, id);
    this.assertMutable(gate.status);
    const expected =
      typeof dto.clientRevision === 'number' && Number.isFinite(dto.clientRevision)
        ? Math.floor(dto.clientRevision)
        : null;

    if (dto.subdomainSlug !== undefined && dto.publicationTarget !== 'subdomain') {
      throw new BadRequestException('Hãy chọn xuất bản bằng subdomain khi nhập tên miền.');
    }
    const platform = new LandingPagePlatformDomains(this.prisma);
    const updated = await this.prisma
      .$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM landing_pages WHERE id = ${gate.id} FOR UPDATE`;
        const row = await tx.landingPage.findFirst({
          where: { id: gate.id, organizationId: user.organizationId },
        });
        if (!row) throw new NotFoundException('Landing page not found');
        if (row.status !== LandingPageStatus.PUBLISHED)
          await assertPlanResource(tx, user.organizationId, 'landingPages', () =>
            tx.landingPage.count({
              where: { organizationId: user.organizationId, status: LandingPageStatus.PUBLISHED },
            }),
          );
        this.assertMutable(row.status);
        const storedRevision = readLandingPageRevision(row.draftSpec);
        const allowed = publishRevisionAllowed(storedRevision, expected);
        if (allowed !== 'ok') {
          throw new ConflictException({
            code: allowed === 'not_saved' ? 'REVISION_NOT_SAVED' : 'STALE_REVISION',
            message:
              allowed === 'not_saved'
                ? 'Bản nháp chưa lưu xong — lưu lại rồi publish'
                : 'Có bản mới hơn — tải bản mới nhất rồi publish',
            clientRevision: storedRevision,
          });
        }
        const sanitized = sanitizeLandingPageSpec(row.draftSpec);
        const validation = validateLandingPageSpec(sanitized);
        if (!validation.ok) {
          throw new BadRequestException({
            code: 'INVALID_SPEC',
            message: validation.errors.join('; '),
            errors: validation.errors,
          });
        }
        await this.assertValidLeadFormCrmScope(user.organizationId, sanitized, tx);
        await this.landingChatbot.assertChatbotReadyForPublish(user.organizationId, sanitized);
        const lastVersion = await tx.landingPageVersion.findFirst({
          where: { landingPageId: row.id },
          orderBy: { version: 'desc' },
          select: { version: true },
        });
        const nextVersion = (lastVersion?.version ?? 0) + 1;
        let binding = await platform.current(row.id, tx);
        if (dto.publicationTarget === 'subdomain') {
          binding = await platform.claim(tx, user.organizationId, row.id, dto.subdomainSlug || '');
        } else if (dto.publicationTarget === 'path') {
          await platform.release(tx, user.organizationId, row.id);
          binding = null;
        }
        const saved = await tx.landingPage.update({
          where: { id: row.id },
          data: {
            status: LandingPageStatus.PUBLISHED,
            ...(binding ? { subdomainSlug: binding.label } : {}),
            publishedSpec: sanitized as unknown as Prisma.InputJsonValue,
            draftSpec: sanitized as unknown as Prisma.InputJsonValue,
            publishedAt: new Date(),
            seoTitle: sanitized.seo.title?.slice(0, 200),
            seoDescription: sanitized.seo.metaDescription?.slice(0, 500),
            seoCanonical: sanitized.seo.canonical ?? null,
            ogImage: sanitized.seo.ogImage ?? null,
            robotsIndex: sanitized.seo.robotsIndex !== false,
            theme: THEME_MAP[sanitized.theme] ?? row.theme,
          },
        });
        await tx.landingPageVersion.create({
          data: {
            organizationId: user.organizationId,
            landingPageId: row.id,
            version: nextVersion,
            snapshot: sanitized as unknown as Prisma.InputJsonValue,
            note: dto.note?.slice(0, 500) ?? `Publish v${nextVersion}`,
            createdById: user.id,
          },
        });
        return { saved, binding };
      })
      .catch((error: { code?: string; meta?: { code?: string } }) => {
        if (error.code === 'P2002' || (error.code === 'P2010' && error.meta?.code === '23505')) {
          throw new ConflictException({
            code: 'SUBDOMAIN_TAKEN',
            message: 'Tên này vừa được sử dụng. Hãy chọn subdomain khác.',
          });
        }
        throw error;
      });

    const serialized = this.serializePage(updated.saved);
    const cache = await this.publicCache.refreshAfterPublication({
      organizationId: user.organizationId,
      pageId: updated.saved.id,
      slug: updated.saved.slug,
    });
    return {
      ...serialized,
      publicUrl:
        updated.binding && process.env.LANDING_PAGE_PLATFORM_SUBDOMAINS_ENABLED === 'true'
          ? 'https://' + updated.binding.hostname + '/'
          : null,
      platformSubdomain: updated.binding?.label || null,
      publicCacheRefresh: cache,
    };
  }

  async unpublish(user: AuthUser, id: string) {
    const row = await this.assertPage(user.organizationId, id);
    if (row.status !== LandingPageStatus.PUBLISHED) {
      throw new BadRequestException('Trang chưa published');
    }
    const updated = await this.prisma.landingPage.update({
      where: { id: row.id },
      data: { status: LandingPageStatus.DRAFT },
    });
    const cache = await this.publicCache.refreshAfterPublication({
      organizationId: user.organizationId,
      pageId: updated.id,
      slug: updated.slug,
    });
    return { ...this.serializePage(updated), publicCacheRefresh: cache };
  }

  async refreshPublicCache(user: AuthUser, pageId: string) {
    const row = await this.assertPage(user.organizationId, pageId);
    const cache = await this.publicCache.refreshAfterPublication({
      organizationId: user.organizationId,
      pageId: row.id,
      slug: row.slug,
    });
    return {
      pageId: row.id,
      slug: row.slug,
      organizationId: user.organizationId,
      cache,
    };
  }

  /** Làm mới cache sau xóa — chỉ token do server ký lúc xóa (không nhận scope từ client). */
  async retryPublicCacheWithToken(user: AuthUser, cacheRetryToken: string) {
    const verified = this.publicCache.verifyRetryToken(cacheRetryToken);
    if (!verified.ok) {
      throw new BadRequestException(`Token làm mới cache không hợp lệ (${verified.reason})`);
    }
    if (verified.scope.organizationId !== user.organizationId) {
      throw new ForbiddenException('Token không thuộc tổ chức hiện tại');
    }
    const cache = await this.publicCache.refreshAfterPublication({
      organizationId: verified.scope.organizationId,
      pageId: verified.scope.pageId,
      slug: verified.scope.slug,
    });
    return { ...verified.scope, cache };
  }

  private wasPublicLandingStatus(status: LandingPageStatus): boolean {
    return status === LandingPageStatus.PUBLISHED;
  }

  async duplicate(user: AuthUser, id: string) {
    const row = await this.assertPage(user.organizationId, id);
    const name = `${row.name} (copy)`.slice(0, 120);
    const slug = await this.uniqueSlug(user.organizationId, `${row.slug}-copy`);
    const cloned = cloneLandingPageSpecWithNewIds(this.parseSpec(row.draftSpec));
    const created = await this.prisma.landingPage.create({
      data: {
        organizationId: user.organizationId,
        createdById: user.id,
        templateId: row.templateId,
        name,
        slug,
        status: LandingPageStatus.DRAFT,
        theme: row.theme,
        draftSpec: cloned as unknown as Prisma.InputJsonValue,
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        seoCanonical: null,
        ogImage: row.ogImage,
        robotsIndex: row.robotsIndex,
        subdomainSlug: slug,
      },
    });
    return this.serializePage(created);
  }

  async archive(user: AuthUser, id: string) {
    const row = await this.assertPage(user.organizationId, id);
    const wasPublic = this.wasPublicLandingStatus(row.status);
    const updated = await this.prisma.landingPage.update({
      where: { id: row.id },
      data: {
        status: LandingPageStatus.ARCHIVED,
        archivedAt: new Date(),
      },
    });
    const publicCacheRefresh = wasPublic
      ? await this.publicCache.refreshAfterPublication({
          organizationId: user.organizationId,
          pageId: row.id,
          slug: row.slug,
        })
      : { ok: true, attempts: 0, skipped: true, reason: 'not_public' as const };
    return { ...this.serializePage(updated), publicCacheRefresh };
  }

  async delete(user: AuthUser, id: string) {
    const row = await this.assertPage(user.organizationId, id);
    const wasPublic = this.wasPublicLandingStatus(row.status);
    const scope = {
      organizationId: user.organizationId,
      pageId: row.id,
      slug: row.slug,
    };
    await this.prisma.landingPage.delete({
      where: { id: row.id },
    });
    const publicCacheRefresh = wasPublic
      ? await this.publicCache.refreshAfterPublication(scope)
      : { ok: true, attempts: 0, skipped: true, reason: 'not_public' as const };
    const cacheRetryToken = wasPublic ? this.publicCache.issueRetryToken(scope) : null;
    return { success: true, id: row.id, publicCacheRefresh, cacheRetryToken };
  }

  async bulkDelete(user: AuthUser, ids: string[]) {
    if (!Array.isArray(ids) || !ids.length) {
      return { success: true, deletedCount: 0, publicCacheRefreshes: [] as unknown[] };
    }
    const rows = await this.prisma.landingPage.findMany({
      where: { organizationId: user.organizationId, id: { in: ids } },
      select: { id: true, slug: true, status: true },
    });
    const res = await this.prisma.landingPage.deleteMany({
      where: {
        organizationId: user.organizationId,
        id: { in: ids },
      },
    });
    const publicCacheRefreshes = [];
    for (const row of rows) {
      if (!this.wasPublicLandingStatus(row.status)) continue;
      const scope = {
        organizationId: user.organizationId,
        pageId: row.id,
        slug: row.slug,
      };
      const cache = await this.publicCache.refreshAfterPublication(scope);
      publicCacheRefreshes.push({
        pageId: row.id,
        slug: row.slug,
        cache,
        cacheRetryToken: this.publicCache.issueRetryToken(scope),
      });
    }
    return { success: true, deletedCount: res.count, publicCacheRefreshes };
  }

  async listDomains(organizationId: string) {
    return domainMethods.listDomains.call(this, organizationId);
  }
  async upsertDomain(user: AuthUser, id: string, dto: UpsertCustomDomainDto) {
    return domainMethods.upsertDomain.call(this, user, id, dto);
  }
  async verifyDomain(user: AuthUser, id: string) {
    return domainMethods.verifyDomain.call(this, user, id);
  }
  async removeDomain(user: AuthUser, id: string) {
    return domainMethods.removeDomain.call(this, user, id);
  }
  async resolveDomainHost(host: string) {
    return domainMethods.resolveDomainHost.call(this, host);
  }
  async domainOrganization(host: string, slug: string, requested?: string) {
    return domainMethods.domainOrganization.call(this, host, slug, requested);
  }

  private sanitizeTrackingConfig(input: Record<string, unknown>) {
    const cleanId = (v: unknown, max: number, pattern: RegExp) => {
      if (typeof v !== 'string') return null;
      const trimmed = v.trim().slice(0, max);
      return pattern.test(trimmed) ? trimmed : null;
    };
    const basicRe = /^[A-Za-z0-9][A-Za-z0-9_-]{1,39}$/;
    const googleAdsRe = /^[A-Za-z0-9][A-Za-z0-9_-]{1,39}(?:\/[A-Za-z0-9_-]{1,32})?$/;
    return {
      ga4MeasurementId: cleanId(input.ga4MeasurementId, 32, basicRe),
      googleAdsId: cleanId(input.googleAdsId, 40, googleAdsRe),
      metaPixelId: cleanId(input.metaPixelId, 40, basicRe),
      /** Architecture stubs — not executed server-side in Phase 2 */
      metaCapiReady: input.metaCapiReady === true,
      tiktokPixelReady: input.tiktokPixelReady === true,
    };
  }

  private serializeBusinessProfile(row: {
    id: string;
    organizationId: string;
    brandName: string | null;
    companyName: string | null;
    website: string | null;
    industry: string | null;
    description: string | null;
    productService: string | null;
    targetCustomer: string | null;
    usp: string | null;
    hotline: string | null;
    email: string | null;
    address: string | null;
    logoUrl: string | null;
    brandColor: string | null;
    facebookUrl: string | null;
    socialLinks: Prisma.JsonValue | null;
    defaultCta: string | null;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      organizationId: row.organizationId,
      brandName: row.brandName,
      companyName: row.companyName,
      website: row.website,
      industry: row.industry,
      description: row.description,
      productService: row.productService,
      targetCustomer: row.targetCustomer,
      usp: row.usp,
      hotline: row.hotline,
      email: row.email,
      address: row.address,
      logoUrl: row.logoUrl,
      brandColor: row.brandColor,
      facebookUrl: row.facebookUrl,
      socialLinks:
        row.socialLinks && typeof row.socialLinks === 'object' && !Array.isArray(row.socialLinks)
          ? (row.socialLinks as Record<string, string>)
          : null,
      defaultCta: row.defaultCta,
      updatedAt: row.updatedAt,
      isEmpty: isBusinessProfileEmpty({
        brandName: row.brandName,
        companyName: row.companyName,
        website: row.website,
        productService: row.productService,
        targetCustomer: row.targetCustomer,
        usp: row.usp,
        hotline: row.hotline,
        email: row.email,
      }),
    };
  }

  /** Get or seed BusinessProfile for current tenant only. */
  async getBusinessProfile(organizationId: string) {
    let row = await this.prisma.businessProfile.findUnique({ where: { organizationId } });
    if (!row) {
      const org = await this.prisma.organization.findUnique({
        where: { id: organizationId },
        select: { id: true, name: true, phone: true, email: true, address: true },
      });
      if (!org || org.id !== organizationId) {
        throw new NotFoundException('Organization không tồn tại');
      }
      row = await this.prisma.businessProfile.create({
        data: {
          organizationId,
          brandName: org.name.slice(0, 120),
          companyName: org.name.slice(0, 160),
          hotline: org.phone?.slice(0, 40) || null,
          email: org.email?.slice(0, 160) || null,
          address: org.address?.slice(0, 500) || null,
        },
      });
    }
    return this.serializeBusinessProfile(row);
  }

  /** Tenant-scoped active Spa/business services catalog for Landing Page template AI prefill. */
  async listTemplateServices(organizationId: string) {
    const rows = await this.prisma.service.findMany({
      where: { organizationId, isActive: true },
      orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
      take: 100,
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        price: true,
        durationMinutes: true,
      },
    });
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description || '',
        category: row.category || '',
        price: Number(row.price || 0),
        durationMinutes: row.durationMinutes,
      })),
    };
  }

  async upsertBusinessProfile(user: AuthUser, dto: UpsertBusinessProfileDto) {
    const organizationId = user.organizationId;
    const str = (v: string | undefined, max: number) =>
      typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) || null : undefined;

    const data = {
      brandName: str(dto.brandName, 120),
      companyName: str(dto.companyName, 160),
      website: str(dto.website, 2000),
      industry: str(dto.industry, 120),
      description: str(dto.description, 4000),
      productService: str(dto.productService, 400),
      targetCustomer: str(dto.targetCustomer, 400),
      usp: str(dto.usp, 800),
      hotline: str(dto.hotline, 40),
      email: str(dto.email, 160),
      address: str(dto.address, 500),
      logoUrl: str(dto.logoUrl, 2000),
      brandColor: str(dto.brandColor, 32),
      facebookUrl: str(dto.facebookUrl, 2000),
      defaultCta: str(dto.defaultCta, 80),
      socialLinks:
        dto.socialLinks && typeof dto.socialLinks === 'object'
          ? (dto.socialLinks as Prisma.InputJsonValue)
          : undefined,
    };

    const row = await this.prisma.businessProfile.upsert({
      where: { organizationId },
      create: {
        organizationId,
        brandName: data.brandName ?? null,
        companyName: data.companyName ?? null,
        website: data.website ?? null,
        industry: data.industry ?? null,
        description: data.description ?? null,
        productService: data.productService ?? null,
        targetCustomer: data.targetCustomer ?? null,
        usp: data.usp ?? null,
        hotline: data.hotline ?? null,
        email: data.email ?? null,
        address: data.address ?? null,
        logoUrl: data.logoUrl ?? null,
        brandColor: data.brandColor ?? null,
        facebookUrl: data.facebookUrl ?? null,
        defaultCta: data.defaultCta ?? null,
        socialLinks: data.socialLinks,
      },
      update: Object.fromEntries(
        Object.entries(data).filter(([, v]) => v !== undefined),
      ) as Prisma.BusinessProfileUpdateInput,
    });
    return this.serializeBusinessProfile(row);
  }

  async applyBusinessProfileToPage(user: AuthUser, pageId: string, dto: ApplyBusinessProfileDto) {
    const row = await this.assertPage(user.organizationId, pageId);
    this.assertMutable(row.status);
    const profile = await this.getBusinessProfile(user.organizationId);
    if (profile.isEmpty) {
      throw new BadRequestException({
        code: 'BUSINESS_PROFILE_EMPTY',
        message: 'Chưa có thông tin doanh nghiệp — hãy bổ sung Business Profile trước',
      });
    }
    const prev = this.parseSpec(row.draftSpec);
    const nextSpec = applyBusinessProfileToSpec(prev, profile as BusinessProfileData, {
      force: dto.force === true,
      pageGoal: (dto.pageGoal as 'lead' | 'sales' | 'signup' | 'consult' | 'event') || 'lead',
    });
    const updated = await this.prisma.landingPage.update({
      where: { id: row.id },
      data: {
        draftSpec: nextSpec as unknown as Prisma.InputJsonValue,
        seoTitle: nextSpec.seo.title.slice(0, 200),
        seoDescription: nextSpec.seo.metaDescription.slice(0, 500),
        ...(profile.brandColor ? { theme: THEME_MAP[nextSpec.theme] ?? row.theme } : {}),
      },
    });
    return this.serializePage(updated);
  }

  /**
   * Inline field AI — suggest 3 options only; never writes draftSpec.
   * Tenant-scoped via assertPage + BusinessProfile of same org.
   * Rate-limited per user+org; skips OpenAI on empty input; logs usage for metering.
   */
  async suggestInlineField(user: AuthUser, pageId: string, dto: InlineAiSuggestFieldDto) {
    await this.assertPage(user.organizationId, pageId);
    const started = Date.now();
    const content = dto.currentContent || '';
    const blockContext = dto.blockContext || '';
    const contentHash = hashInlineAiFieldContent(`${content}\n${blockContext}`);

    // Cost / abuse guards
    await this.rateLimit.assertWithinLimit(
      `lp:inline-ai:u:${user.organizationId}:${user.id}`,
      20,
      60_000,
      'Quá nhiều yêu cầu AI field — thử lại sau 1 phút',
    );
    await this.rateLimit.assertWithinLimit(
      `lp:inline-ai:o:${user.organizationId}`,
      80,
      60_000,
      'Tổ chức đang gửi quá nhiều AI field — thử lại sau',
    );
    // Replay / double-submit same field+action+content within 3s
    await this.rateLimit.assertWithinLimit(
      `lp:inline-ai:d:${user.organizationId}:${user.id}:${dto.fieldKind}:${dto.action}:${contentHash}`,
      1,
      3_000,
      'Đang xử lý — tránh gửi trùng',
    );

    let profile: BusinessProfileData | null = null;
    if (dto.useBusinessProfile !== false) {
      try {
        const p = await this.getBusinessProfile(user.organizationId);
        if (!p.isEmpty) {
          profile = {
            brandName: p.brandName,
            companyName: p.companyName,
            website: p.website,
            industry: p.industry,
            description: p.description,
            productService: p.productService,
            targetCustomer: p.targetCustomer,
            usp: p.usp,
            hotline: p.hotline,
            email: p.email,
            address: p.address,
            logoUrl: p.logoUrl,
            brandColor: p.brandColor,
            facebookUrl: p.facebookUrl,
            socialLinks: p.socialLinks,
            defaultCta: p.defaultCta,
          };
        }
      } catch {
        profile = null;
      }
    }

    const request: LandingPageInlineAiRequest = {
      action: dto.action as LandingPageInlineAiRequest['action'],
      fieldKind: dto.fieldKind as LandingPageInlineAiRequest['fieldKind'],
      currentContent: content,
      blockType: (dto.blockType || 'Hero') as LandingPageInlineAiRequest['blockType'],
      pageGoal: (dto.pageGoal || 'lead') as LandingPageInlineAiRequest['pageGoal'],
      blockContext,
      useBusinessProfile: dto.useBusinessProfile !== false,
    };

    const skipOpenAi =
      shouldSkipOpenAiInlineSuggest(content) &&
      !blockContext.trim() &&
      !profile?.productService?.trim();

    let out: {
      result: {
        options: [string, string, string];
        fieldKind: string;
        action: string;
        schemaVersion: string;
        mode: string;
      };
      source: 'ai' | 'fallback';
      warning?: string;
    };

    if (skipOpenAi) {
      out = await this.ai.suggestField(request, profile);
    } else {
      try {
        const paid = await this.credit.runPaidFeature({
          organizationId: user.organizationId,
          featureCode: CREDIT_FEATURE_CODES.LANDING_PAGE_INLINE_AI,
          referenceId: `lp.inline-ai:${pageId}:${user.id}:${randomUUID()}`,
          reason: 'Landing page field AI suggest',
          metadata: {
            pageId,
            fieldKind: dto.fieldKind,
            action: dto.action,
            blockType: dto.blockType || 'Hero',
          },
          fn: async (_ctx) => {
            return this.ai.suggestFieldStrict(request, profile);
          },
        });
        out = { result: paid.result, source: 'ai' };
      } catch (err) {
        if (isInsufficientCredits(err)) throw err;
        this.logger.warn(`Inline AI paid path failed, fallback: ${String(err)}`);
        out = await this.ai.suggestField(request, profile);
        if (!out.warning) {
          out = {
            ...out,
            warning: err instanceof Error ? err.message : 'AI tạm lỗi — dùng fallback',
          };
        }
      }
    }

    this.logger.log(
      JSON.stringify({
        event: 'lp_inline_ai_usage',
        organizationId: user.organizationId,
        userId: user.id,
        pageId,
        fieldKind: dto.fieldKind,
        action: dto.action,
        blockType: dto.blockType || 'Hero',
        source: out.source,
        contentHash,
        contentLen: content.length,
        skippedOpenAi: skipOpenAi,
        latencyMs: Date.now() - started,
      }),
    );

    return {
      options: out.result.options,
      source: out.source,
      warning: out.warning,
      fieldKind: out.result.fieldKind,
      action: out.result.action,
      schemaVersion: out.result.schemaVersion,
      mode: out.result.mode,
      contentHash,
    };
  }

  /**
   * SSRF-safe public URL crawl → structured summary for Create-from-URL preview.
   * Soft-safe: never throws SSRF internals to client as stack; crawl errors are typed.
   */
  async crawlPublicUrl(user: AuthUser, dto: CrawlLandingPageUrlDto, templateMode = false) {
    const url = (dto.url || '').trim();
    await this.assertTemplateContentLimit(
      `lp:crawl:u:${user.organizationId}:${user.id}`,
      10,
      60_000,
      'Quá nhiều lần phân tích URL — thử lại sau',
    );
    await this.assertTemplateContentLimit(
      `lp:crawl:o:${user.organizationId}`,
      40,
      60_000,
      'Tổ chức đang phân tích URL quá nhiều',
    );

    const cacheKey = `${user.organizationId}:${templateMode ? 'template:' : ''}${hashInlineAiFieldContent(url)}`;
    const cached = this.urlCrawlCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { summary: cached.summary, content: cached.content, cached: true };
    }

    try {
      const { fetchPublicHtmlSafe } = await import('@marketingspa/shared/dist/ssrf-fetch');
      const fetched = await fetchPublicHtmlSafe(url, {
        timeoutMs: 12000,
        maxBytes: 1_000_000,
        skipCommerceHostBlock: true,
        includeHtml: true,
      });
      const summary = extractLandingPageUrlSummary({
        sourceUrl: url,
        finalUrl: fetched.finalUrl,
        title: fetched.title,
        text: fetched.text,
        html: fetched.html,
      });
      const content = templateMode
        ? extractTemplateUrlSource(fetched.html || '', url, fetched.finalUrl)
        : undefined;
      this.urlCrawlCache.set(cacheKey, {
        expiresAt: Date.now() + LandingPagesService.URL_CRAWL_TTL_MS,
        summary,
        content,
      });
      // Purge stale cache entries opportunistically
      if (this.urlCrawlCache.size > 200) {
        const now = Date.now();
        for (const [k, v] of this.urlCrawlCache) {
          if (v.expiresAt < now) this.urlCrawlCache.delete(k);
        }
        while (this.urlCrawlCache.size > 200)
          this.urlCrawlCache.delete(this.urlCrawlCache.keys().next().value!);
      }
      return { summary, content, cached: false };
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: string }).code || 'FETCH_FAILED')
          : 'FETCH_FAILED';
      const message = err instanceof Error ? err.message : 'Không phân tích được URL';
      throw new BadRequestException({
        code:
          code.startsWith('SSRF') ||
          code === 'PRIVATE_IP' ||
          code === 'LOCALHOST' ||
          code === 'METADATA' ||
          code === 'BAD_SCHEME' ||
          code === 'EMPTY_URL' ||
          code === 'INVALID_URL'
            ? 'SSRF_BLOCKED'
            : code,
        message,
      });
    }
  }

  async readTemplateContentUrl(user: AuthUser, pageId: string, dto: CrawlLandingPageUrlDto) {
    await this.templateContentPage(user, pageId);
    const crawled = await this.crawlPublicUrl(user, dto, true);
    if (!crawled.content)
      throw new BadRequestException('Không đọc được nội dung chính. Hãy nhập thủ công.');
    const source = { ...crawled.content, sourceId: randomUUID() };
    const key = `${user.organizationId}:${user.id}:${pageId}:${source.sourceId}`;
    if (this.redis) {
      this.assertTemplateRedisReady();
      await this.redis.set(
        `lp:template-source:${key}`,
        JSON.stringify(source),
        'PX',
        IDEMPOTENCY_TTL_MS,
      );
    } else {
      const now = Date.now();
      for (const [id, receipt] of this.templateUrlSources)
        if (receipt.expiresAt <= now) this.templateUrlSources.delete(id);
      this.templateUrlSources.set(key, { source, expiresAt: now + IDEMPOTENCY_TTL_MS });
      while (this.templateUrlSources.size > 100)
        this.templateUrlSources.delete(this.templateUrlSources.keys().next().value!);
    }
    return { source, brief: templateUrlBrief(source) };
  }

  private assertTemplateRedisReady() {
    if (this.redis && this.redis.status !== 'ready')
      throw new ServiceUnavailableException('Hệ thống đang kết nối lại. Vui lòng thử lại sau.');
  }

  /** Shared atomic quota across API replicas; local mode remains available without Redis. */
  private async assertTemplateContentLimit(
    key: string,
    limit: number,
    windowMs: number,
    message?: string,
  ) {
    if (!this.redis) return await this.rateLimit.assertWithinLimit(key, limit, windowMs, message);
    this.assertTemplateRedisReady();
    const count = Number(
      await this.redis.eval(
        "local n=redis.call('incr',KEYS[1]); if n==1 then redis.call('pexpire',KEYS[1],ARGV[1]) end; return n",
        1,
        `lp:quota:${key}`,
        windowMs,
      ),
    );
    if (count > limit)
      throw new HttpException(
        message || 'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
  }

  private async templateUrlSource(user: AuthUser, pageId: string, sourceId: string) {
    const key = `${user.organizationId}:${user.id}:${pageId}:${sourceId}`;
    if (this.redis) {
      this.assertTemplateRedisReady();
      const raw = await this.redis.get(`lp:template-source:${key}`);
      if (raw) return JSON.parse(raw) as TemplateUrlSource;
    }
    const receipt = this.templateUrlSources.get(key);
    if (this.redis || !receipt || receipt.expiresAt <= Date.now()) {
      this.templateUrlSources.delete(key);
      throw new BadRequestException({
        code: 'URL_SOURCE_EXPIRED',
        message:
          'Nội dung URL đã hết hạn hoặc không thuộc phiên này. Đọc lại URL hoặc chuyển sang nhập thủ công.',
      });
    }
    return receipt.source;
  }

  async importTemplateUrlImage(user: AuthUser, pageId: string, dto: ImportTemplateUrlImageDto) {
    await this.templateContentPage(user, pageId);
    const source = await this.templateUrlSource(user, pageId, dto.sourceId);
    if (!source.images.some((image) => image.url === dto.imageUrl))
      throw new BadRequestException('Ảnh không thuộc trang nguồn đã đọc.');
    await this.assertTemplateContentLimit(
      `lp:url-image:${user.organizationId}:${user.id}`,
      10,
      60_000,
      'Nhập ảnh quá nhanh. Vui lòng thử lại sau một phút.',
    );
    try {
      const { fetchPublicImageSafe } = await import('@marketingspa/shared/dist/ssrf-fetch');
      const file = await fetchPublicImageSafe(dto.imageUrl);
      const upload = await this.uploadPublicImage(user, pageId, file);
      const library = await this.listMedia(user, pageId, { scope: 'org' });
      return {
        image: library.items.find((image) => image.url === upload.url),
        sourceUrl: source.sourceUrl,
        originalImageUrl: dto.imageUrl,
      };
    } catch {
      throw new BadRequestException({
        code: 'URL_IMAGE_FAILED',
        message:
          'Không nhập được ảnh công khai này. Bạn có thể tải ảnh lên thư viện theo cách thông thường.',
      });
    }
  }

  async runPageDoctor(user: AuthUser, pageId: string) {
    const row = await this.assertPage(user.organizationId, pageId);
    await this.rateLimit.assertWithinLimit(
      `lp:doctor:u:${user.organizationId}:${user.id}`,
      15,
      60_000,
      'Quá nhiều lần Page Doctor — thử lại sau',
    );
    const spec = this.parseSpec(row.draftSpec);
    const report = analyzeLandingPageHeuristic(spec);
    this.logger.log(
      JSON.stringify({
        event: 'lp_page_doctor',
        organizationId: user.organizationId,
        userId: user.id,
        pageId,
        overallScore: report.overallScore,
        patchCount: report.patches.length,
      }),
    );
    return { report };
  }

  /**
   * Apply selected Page Doctor patches.
   * - Snapshot draft BEFORE mutate (append-only version history).
   * - All-or-nothing: no partial patch write.
   * - Idempotent via idempotencyKey (no duplicate snapshot / no double apply).
   * - Never touches tracking / domain / publish / publishedSpec.
   */
  async applyPageDoctor(user: AuthUser, pageId: string, dto: ApplyPageDoctorDto) {
    const idemKey = this.normalizeIdemKey(dto.idempotencyKey);
    const cacheKey = idemKey ? `lp:doctor-apply:${user.organizationId}:${pageId}:${idemKey}` : null;

    return this.withIdempotency(this.doctorApplyIdem, cacheKey, async () => {
      const row = await this.assertPage(user.organizationId, pageId);
      this.assertMutable(row.status);
      const ids = Array.isArray(dto.selectedPatchIds)
        ? dto.selectedPatchIds.map(String).slice(0, 20)
        : [];
      if (!ids.length) {
        throw new BadRequestException({
          code: 'NO_PATCHES',
          message: 'Chọn ít nhất 1 đề xuất để Apply',
        });
      }
      let report: LandingPageDoctorReport;
      try {
        report = landingPageDoctorReportSchema.parse(dto.report);
      } catch {
        throw new BadRequestException({
          code: 'AI_MALFORMED',
          message: 'Report Page Doctor không hợp lệ — không Apply. Bản nháp không đổi.',
        });
      }
      // Safety: never apply patches that look like tracking/domain/publish
      const safePatches = report.patches.filter(
        (p) =>
          !/tracking|domain|publish|pixel|ga4|metaPixel/i.test(p.path) &&
          !/tracking|domain|publish/i.test(p.kind),
      );
      const prev = this.parseSpec(row.draftSpec);
      const nextSpec = applyLandingPageDoctorPatches(prev, safePatches, ids);

      const lastVersion = await this.prisma.landingPageVersion.findFirst({
        where: { landingPageId: row.id, organizationId: user.organizationId },
        orderBy: { version: 'desc' },
        select: { version: true },
      });
      const snapshotVersion = (lastVersion?.version ?? 0) + 1;
      const patchNote = `page-doctor-before-apply|v=${snapshotVersion}|patches=${ids.join(',').slice(0, 200)}`;

      const [, updated] = await this.prisma.$transaction([
        this.prisma.landingPageVersion.create({
          data: {
            organizationId: user.organizationId,
            landingPageId: row.id,
            version: snapshotVersion,
            snapshot: prev as unknown as Prisma.InputJsonValue,
            note: patchNote.slice(0, 500),
            createdById: user.id,
          },
        }),
        this.prisma.landingPage.update({
          where: { id: row.id },
          data: {
            draftSpec: nextSpec as unknown as Prisma.InputJsonValue,
            seoTitle: nextSpec.seo.title.slice(0, 200),
            seoDescription: nextSpec.seo.metaDescription.slice(0, 500),
          },
        }),
      ]);

      this.logger.log(
        JSON.stringify({
          event: 'lp_page_doctor_apply',
          organizationId: user.organizationId,
          userId: user.id,
          pageId,
          snapshotVersion,
          patchIds: ids,
          idempotencyKey: idemKey || null,
        }),
      );

      return {
        ...this.serializePage(updated),
        undoVersion: snapshotVersion,
        canUndo: true,
      };
    });
  }

  async listPageVersions(user: AuthUser, pageId: string) {
    const page = await this.assertPage(user.organizationId, pageId);
    const rows = await this.prisma.landingPageVersion.findMany({
      where: { landingPageId: pageId, organizationId: user.organizationId },
      orderBy: { version: 'desc' },
      take: 50,
      select: {
        id: true,
        version: true,
        note: true,
        createdById: true,
        createdAt: true,
      },
    });
    const editorIds = [...new Set(rows.map((r) => r.createdById).filter(Boolean))] as string[];
    const editors =
      editorIds.length > 0
        ? await this.prisma.user.findMany({
            where: { id: { in: editorIds }, organizationId: user.organizationId },
            select: { id: true, name: true, email: true },
          })
        : [];
    const editorMap = Object.fromEntries(editors.map((e) => [e.id, e]));

    const versions = rows.map((r) => {
      const note = r.note || '';
      const kind = /^Publish\b/i.test(note)
        ? ('published' as const)
        : /before-restore|restore/i.test(note)
          ? ('restore_guard' as const)
          : ('draft' as const);
      const editor = r.createdById ? editorMap[r.createdById] : null;
      return {
        ...r,
        kind,
        editorName: editor?.name || null,
        editorEmail: editor?.email || null,
        previewHint: kind === 'published' ? 'published snapshot' : 'draft snapshot',
      };
    });

    return {
      pageStatus: page.status,
      publishedAt: page.publishedAt,
      versions,
    };
  }

  async getPageVersion(user: AuthUser, pageId: string, version: number) {
    await this.assertPage(user.organizationId, pageId);
    const row = await this.prisma.landingPageVersion.findFirst({
      where: {
        landingPageId: pageId,
        organizationId: user.organizationId,
        version,
      },
    });
    if (!row) throw new NotFoundException('Version không tồn tại');
    const editor = row.createdById
      ? await this.prisma.user.findFirst({
          where: { id: row.createdById, organizationId: user.organizationId },
          select: { id: true, name: true, email: true },
        })
      : null;
    const note = row.note || '';
    const kind = /^Publish\b/i.test(note)
      ? ('published' as const)
      : /before-restore|restore/i.test(note)
        ? ('restore_guard' as const)
        : ('draft' as const);
    return {
      id: row.id,
      version: row.version,
      note: row.note,
      createdAt: row.createdAt,
      createdById: row.createdById,
      kind,
      editorName: editor?.name || null,
      editorEmail: editor?.email || null,
      snapshot: this.parseSpec(row.snapshot),
      readOnly: true as const,
    };
  }

  /** Issue / rotate opaque draft-preview token (read-only public URL). */
  async issuePreviewToken(user: AuthUser, pageId: string, opts?: { expiresInHours?: number }) {
    const row = await this.assertPage(user.organizationId, pageId);
    this.assertMutable(row.status);
    const hours =
      typeof opts?.expiresInHours === 'number' &&
      Number.isFinite(opts.expiresInHours) &&
      opts.expiresInHours > 0
        ? Math.min(24 * 30, Math.max(1, Math.floor(opts.expiresInHours)))
        : 72;
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + hours * 3600_000);
    await this.prisma.landingPage.update({
      where: { id: row.id },
      data: { previewToken: token, previewExpiresAt: expiresAt },
    });
    this.logger.log(
      JSON.stringify({
        event: 'lp_preview_token_issue',
        organizationId: user.organizationId,
        userId: user.id,
        pageId,
        expiresAt: expiresAt.toISOString(),
      }),
    );
    return {
      token,
      expiresAt,
      previewPath: `/p/preview/${token}`,
      robotsIndex: false as const,
    };
  }

  async revokePreviewToken(user: AuthUser, pageId: string) {
    await this.assertPage(user.organizationId, pageId);
    await this.prisma.landingPage.update({
      where: { id: pageId },
      data: { previewToken: null, previewExpiresAt: null },
    });
    return { ok: true as const };
  }

  async getPreviewTokenStatus(user: AuthUser, pageId: string) {
    const row = await this.assertPage(user.organizationId, pageId);
    const active =
      Boolean(row.previewToken) &&
      Boolean(row.previewExpiresAt) &&
      (row.previewExpiresAt as Date).getTime() > Date.now();
    return {
      active,
      expiresAt: row.previewExpiresAt,
      previewPath: active && row.previewToken ? `/p/preview/${row.previewToken}` : null,
      robotsIndex: false as const,
    };
  }

  /** Public draft preview by token — never indexes; uses draftSpec only. */
  async getPublicByPreviewToken(token: string, ip?: string) {
    const clean = String(token || '')
      .replace(/[^a-f0-9]/gi, '')
      .slice(0, 64);
    if (clean.length < 32) {
      throw new NotFoundException('Preview không hợp lệ hoặc đã hết hạn');
    }

    await this.rateLimit.assertWithinLimit(
      `lp:preview:ip:${ip || 'na'}`,
      60,
      60_000,
      'Quá nhiều yêu cầu preview',
    );
    await this.rateLimit.assertWithinLimit(
      `lp:preview:tok:${clean.slice(0, 16)}`,
      40,
      60_000,
      'Preview token bị thử quá nhiều',
    );

    const row = await this.prisma.landingPage.findFirst({
      where: {
        previewToken: clean,
        previewExpiresAt: { gt: new Date() },
        status: { not: LandingPageStatus.ARCHIVED },
      },
    });
    if (!row) {
      throw new NotFoundException('Preview không hợp lệ hoặc đã hết hạn');
    }
    const parsed = this.parseSpec(row.draftSpec);
    // Strip builder provenance only — keep inlineTextStyles / free-layouts / hidden / locked.
    const spec = this.toPublicSpec(parsed);
    const cbCfg = sanitizeLandingPageChatbotConfig(parsed.chatbot);
    const chatbotConfig = await this.buildPublicChatbotConfig(row, cbCfg, { preview: true });
    const contactCfg = sanitizeLandingPageContactConfig(parsed.contactWidget);
    const contactConfig = buildLandingPageContactPublicConfig({
      config: contactCfg,
      fallbackBrandName: row.name,
      themePrimary: parsed.themeTokens?.primary,
    });
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      theme: row.theme,
      spec,
      chatbotConfig,
      contactConfig,
      isPreview: true as const,
      seo: {
        title: `[Preview] ${row.seoTitle || spec.seo.title || row.name}`,
        description: row.seoDescription || spec.seo.metaDescription || '',
        canonical: null,
        ogImage: null,
        robotsIndex: false,
      },
      trackingConfig: null,
      publishedAt: null,
    };
  }

  /**
   * Restore a prior version into draftSpec only.
   * Creates a NEW version of the current draft first (append-only history).
   * Does not rollback tracking / domain / publish / publishedSpec.
   */
  async restorePageVersion(
    user: AuthUser,
    pageId: string,
    version: number,
    dto?: RestoreLandingPageVersionDto,
  ) {
    const row = await this.assertPage(user.organizationId, pageId);
    this.assertMutable(row.status);
    const target = await this.prisma.landingPageVersion.findFirst({
      where: {
        landingPageId: pageId,
        organizationId: user.organizationId,
        version,
      },
    });
    if (!target) {
      throw new NotFoundException('Version không tồn tại trong tổ chức này');
    }

    const restoredSpec = this.parseSpec(target.snapshot);
    const restoredSnapshotRevision = readLandingPageRevision(restoredSpec);

    const { updated, guardVersion, nextClientRevision } = await this.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM landing_pages WHERE id = ${row.id} FOR UPDATE`;
        const fresh = await tx.landingPage.findFirst({ where: { id: row.id } });
        if (!fresh) throw new NotFoundException('Landing page not found');
        const currentDraft = this.parseSpec(fresh.draftSpec);
        const nextClientRevision =
          Math.max(readLandingPageRevision(currentDraft), restoredSnapshotRevision) + 1;
        restoredSpec.meta = {
          ...(restoredSpec.meta || {}),
          clientRevision: nextClientRevision,
        };
        delete restoredSpec.meta.lastAutosaveRequestId;
        const lastVersion = await tx.landingPageVersion.findFirst({
          where: { landingPageId: row.id, organizationId: user.organizationId },
          orderBy: { version: 'desc' },
          select: { version: true },
        });
        const guardVersion = (lastVersion?.version ?? 0) + 1;
        const note = (dto?.note || `before-restore-v${version}|from=${guardVersion}`).slice(0, 500);
        await tx.landingPageVersion.create({
          data: {
            organizationId: user.organizationId,
            landingPageId: row.id,
            version: guardVersion,
            snapshot: currentDraft as unknown as Prisma.InputJsonValue,
            note,
            createdById: user.id,
          },
        });
        const updated = await tx.landingPage.update({
          where: { id: row.id },
          data: {
            draftSpec: restoredSpec as unknown as Prisma.InputJsonValue,
            seoTitle: restoredSpec.seo.title.slice(0, 200),
            seoDescription: restoredSpec.seo.metaDescription.slice(0, 500),
            // publishedSpec, domain, status, and tracking stay as they are.
          },
        });
        return { updated, guardVersion, nextClientRevision };
      },
    );

    this.logger.log(
      JSON.stringify({
        event: 'lp_page_version_restore',
        organizationId: user.organizationId,
        userId: user.id,
        pageId,
        restoredVersion: version,
        guardVersion,
        clientRevision: nextClientRevision,
      }),
    );

    return {
      ...this.serializePage(updated),
      restoredFromVersion: version,
      guardVersion,
      clientRevision: nextClientRevision,
    };
  }

  async suggestAiBrief(user: AuthUser, dto: SuggestLandingPageBriefDto) {
    const input = normalizeLandingPageBriefSuggestInput(dto);
    if (!input.productService && !input.businessType)
      throw new BadRequestException('Nhập ngành hoặc sản phẩm / dịch vụ trước khi lấy gợi ý.');
    const key = this.normalizeIdemKey(dto.idempotencyKey);
    if (!key) throw new BadRequestException('Thiếu mã yêu cầu. Vui lòng thử lại.');
    return this.withIdempotency(
      this.generateIdem,
      `lp:brief-suggest:${user.organizationId}:${user.id}:${input.field}:${key}`,
      async () => {
        await this.rateLimit.assertWithinLimit(
          `lp:brief-suggest:u:${user.organizationId}:${user.id}`,
          12,
          60_000,
          'Bạn đang lấy gợi ý quá nhanh. Vui lòng thử lại sau một phút.',
        );
        await this.rateLimit.assertWithinLimit(
          `lp:brief-suggest:o:${user.organizationId}`,
          60,
          60_000,
          'Hệ thống đang xử lý nhiều gợi ý. Vui lòng thử lại sau.',
        );
        return this.ai.suggestBriefField(input);
      },
    );
  }

  private async templateContentPage(user: AuthUser, pageId: string) {
    const page = await this.assertPage(user.organizationId, pageId);
    this.assertMutable(page.status);
    if (!page.templateId) throw new BadRequestException('Chọn một mẫu trước khi tạo nội dung.');
    const template = await this.prisma.landingPageTemplate.findFirst({
      where: {
        id: page.templateId,
        OR: [{ organizationId: user.organizationId }, { organizationId: null, isSystem: true }],
      },
    });
    if (!template)
      throw new NotFoundException('Template không tồn tại hoặc bạn không có quyền truy cập.');
    return { page, template };
  }

  async validateTemplateContentImages(user: AuthUser, pageId: string, imageIds: string[]) {
    await this.templateContentPage(user, pageId);
    if (
      !Array.isArray(imageIds) ||
      imageIds.length > 30 ||
      imageIds.some((id) => typeof id !== 'string' || id.length > 300)
    )
      throw new BadRequestException('Danh sách ảnh không hợp lệ.');
    const library = await this.listMedia(user, pageId, { scope: 'org' });
    const images = imageIds.map(
      (id) => resolveTemplateCatalogImage(id) || library.items.find((image) => image.id === id),
    );
    if (images.some((image) => !image))
      throw new BadRequestException(
        'Ảnh không còn tồn tại hoặc không thuộc thư viện của bạn. Vui lòng chọn lại.',
      );
    return {
      images: images.map((image) => ({ id: image!.id, url: image!.url, name: image!.name })),
    };
  }

  async generateTemplateOutline(user: AuthUser, pageId: string, dto: GenerateTemplateOutlineDto) {
    await this.templateContentPage(user, pageId);
    const urlSource = dto.sourceId
      ? await this.templateUrlSource(user, pageId, dto.sourceId)
      : undefined;
    let brief: TemplateContentBrief;
    try {
      brief = normalizeTemplateContentBrief(
        {
          ...(dto.brief as Record<string, unknown>),
          imageIds: Array.isArray((dto.brief as Record<string, unknown>)?.imageIds)
            ? (dto.brief as Record<string, unknown>).imageIds
            : [],
          sourceText: urlSource?.text,
        } as unknown as TemplateContentBrief,
        true,
      );
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Thông tin dịch vụ không hợp lệ.',
      );
    }
    if (!brief.brandName.trim()) {
      throw new BadRequestException('Nhập thương hiệu trước để dàn ý đúng Spa của bạn.');
    }
    if (urlSource) {
      brief.sourceContext = buildEditorialContext(urlSource);
    }
    const snapshot = sanitizeLandingPageSpec(dto.snapshot);
    if (!validateLandingPageSpec(snapshot).ok || snapshot.meta?.htmlSource) {
      throw new BadRequestException('Mẫu này chưa hỗ trợ tạo dàn ý theo vị trí.');
    }
    const allSlots = collectTemplateContentSlots(snapshot, !!brief.originalPrice);
    if (!allSlots.length || allSlots.length > 400) {
      throw new BadRequestException('Không tìm thấy vị trí nội dung phù hợp trong mẫu.');
    }
    const manifest = buildTemplateContentManifest(snapshot, !!brief.originalPrice);
    const directionCheck = validateOutlineDirection(
      brief.outlineDirection,
      manifest.primaryBoxCount,
    );
    if (!directionCheck.ok) {
      throw new BadRequestException(directionCheck.error);
    }
    const key = this.normalizeIdemKey(dto.idempotencyKey);
    if (!key) throw new BadRequestException('Thiếu mã yêu cầu.');
    const requestHash = hashInlineAiFieldContent(
      JSON.stringify({
        brandName: brief.brandName,
        productName: brief.productName,
        description: brief.description,
        targetCustomer: brief.targetCustomer,
        goal: brief.goal,
        outlineDirection: brief.outlineDirection || '',
        structureFingerprint: manifest.structureFingerprint,
      }),
    );
    return this.withIdempotency(
      this.templateOutlineIdem,
      `lp:template-outline:${user.organizationId}:${user.id}:${pageId}:${key}:${requestHash}`,
      async () => {
        await this.assertTemplateContentLimit(
          `lp:template-outline:${user.organizationId}:${user.id}`,
          12,
          60_000,
          'Bạn đang tạo dàn ý quá nhanh. Vui lòng thử lại sau một phút.',
        );
        await this.assertTemplateContentLimit(
          `lp:template-outline:org:${user.organizationId}`,
          36,
          60_000,
          'Tổ chức đang tạo dàn ý quá nhanh. Vui lòng thử lại sau.',
        );
        return this.ai.generateTemplateOutline(allSlots, brief, manifest);
      },
    );
  }

  async generateTemplateContent(user: AuthUser, pageId: string, dto: GenerateTemplateContentDto) {
    const { template } = await this.templateContentPage(user, pageId);
    const urlSource = dto.sourceId
      ? await this.templateUrlSource(user, pageId, dto.sourceId)
      : undefined;
    let brief: TemplateContentBrief;
    try {
      brief = normalizeTemplateContentBrief(
        { ...dto.brief, sourceText: urlSource?.text } as unknown as TemplateContentBrief,
        !!urlSource,
      );
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Thông tin sản phẩm không hợp lệ.',
      );
    }
    if (urlSource) {
      brief.sourceContext = buildEditorialContext(urlSource);
      if (!brief.curriculum) brief.curriculum = templateUrlBrief(urlSource).curriculum;
    }
    const { images } = await this.validateTemplateContentImages(user, pageId, brief.imageIds);
    const snapshot = sanitizeLandingPageSpec(dto.snapshot);
    if (!validateLandingPageSpec(snapshot).ok || snapshot.meta?.htmlSource)
      throw new BadRequestException('Mẫu này chưa hỗ trợ tạo nội dung theo vị trí.');
    const allSlots = collectTemplateContentSlots(snapshot, !!brief.originalPrice);
    const manifest = buildTemplateContentManifest(snapshot, !!brief.originalPrice);
    if (brief.approvedOutline?.length) {
      const check = validateApprovedOutline(brief.approvedOutline, manifest);
      if (!check.ok) throw new BadRequestException(check.error);
    } else if (brief.outlineDirection) {
      const dirCheck = validateOutlineDirection(brief.outlineDirection, manifest.primaryBoxCount);
      if (!dirCheck.ok) throw new BadRequestException(dirCheck.error);
    }
    if (
      brief.originalPrice &&
      brief.pricingTargetId &&
      !allSlots.some(
        (slot) =>
          slot.id === brief.pricingTargetId &&
          slot.blockType === 'Pricing' &&
          slot.field === 'price',
      )
    )
      throw new BadRequestException(
        'Box nhận giá đã thay đổi hoặc không còn hiển thị. Hãy chọn lại box báo giá.',
      );
    const slots = dto.blockId ? allSlots.filter((slot) => slot.blockId === dto.blockId) : allSlots;
    if (!slots.length || slots.length > 400)
      throw new BadRequestException('Không tìm thấy vị trí nội dung phù hợp trong mẫu.');
    const key = this.normalizeIdemKey(dto.idempotencyKey);
    if (!key) throw new BadRequestException('Thiếu mã yêu cầu.');
    const requestHash = hashInlineAiFieldContent(
      JSON.stringify({ brief, snapshot, blockId: dto.blockId || '' }),
    );
    return this.withIdempotency(
      this.templateContentIdem,
      `lp:template-content:${user.organizationId}:${user.id}:${pageId}:${key}:${requestHash}`,
      async () => {
        await this.assertTemplateContentLimit(
          `lp:template-content:${user.organizationId}:${user.id}`,
          8,
          60_000,
          'Bạn đang tạo nội dung quá nhanh. Vui lòng thử lại sau một phút.',
        );
        await this.assertTemplateContentLimit(
          `lp:template-content:org:${user.organizationId}`,
          24,
          60_000,
          'Tổ chức đang tạo nội dung quá nhanh. Vui lòng thử lại sau một phút.',
        );
        const plannedOutline = planTemplateContent(allSlots, brief, manifest);
        const generated = await this.ai.generateTemplateContent(
          slots,
          brief,
          plannedOutline,
          manifest,
        );
        const stabilized = stabilizeTemplateVisualAndCountdownProposals(
          snapshot,
          slots,
          generated.proposals,
          brief,
          Date.now(),
          images,
        );
        const mergedImages = [
          ...images,
          ...stabilized.extraImages.filter((extra) => !images.some((img) => img.id === extra.id)),
        ];
        const original = this.creationTemplateSpec(
          template,
          template.publishedDefinition ?? template.definition,
        );
        return {
          ...generated,
          proposals: stabilized.proposals,
          ...('boxCoverage' in generated && generated.boxCoverage
            ? {
                boxCoverage: summarizeTemplateBoxCoverage(
                  slots,
                  stabilized.proposals,
                  manifest,
                  generated.outline,
                ),
              }
            : {}),
          ...(urlSource
            ? {
                urlSource: {
                  sourceUrl: urlSource.sourceUrl,
                  finalUrl: urlSource.finalUrl,
                  readAt: urlSource.readAt,
                },
              }
            : {}),
          slots,
          images: mergedImages,
          protectedSlotIds: protectedTemplateSlotIds(
            snapshot,
            original,
            !!brief.originalPrice,
            brief,
          ).filter((id) => slots.some((slot) => slot.id === id)),
        };
      },
    );
  }

  async generateAi(user: AuthUser, dto: GenerateLandingPageAiDto) {
    const idemKey = this.normalizeIdemKey(dto.idempotencyKey);
    const cacheKey = idemKey
      ? `lp:generate:${user.organizationId}:${idemKey}:${dto.landingPageId || 'none'}`
      : null;
    return this.withIdempotency(this.generateIdem, cacheKey, async () => {
      // Check ownership and snapshot BEFORE an AI call; save only if the draft is unchanged.
      const original = dto.landingPageId
        ? await this.assertPage(user.organizationId, dto.landingPageId)
        : null;
      if (original) this.assertMutable(original.status);
      let profile: BusinessProfileData | null = null;
      let summary: LandingPageUrlSummary | null = null;
      const warnings: string[] = [];
      if (dto.useBusinessProfile && !dto.sourceReviewed) {
        const current = await this.getBusinessProfile(user.organizationId);
        if (!current.isEmpty) profile = current as BusinessProfileData;
      }
      if (dto.sourceUrl?.trim() && !dto.sourceReviewed) {
        try {
          // Reuse the same SSRF-safe crawl and cache as the URL review flow.
          const crawled = await this.crawlPublicUrl(user, { url: dto.sourceUrl.trim() });
          summary = crawled.summary;
        } catch {
          warnings.push(
            'Không đọc được website tham khảo. Bản nháp sử dụng thông tin trong biểu mẫu.',
          );
        }
      }
      const brief = mergeLandingPageAiBrief(dto, profile, summary);
      // External media from URL/profile input must pass the existing public-URL validator.
      const { assertPublicHttpUrl } = await import('@marketingspa/shared/dist/ssrf-fetch');
      for (const field of ['imageUrl', 'logoUrl'] as const) {
        if (!brief[field] || brief[field].startsWith('/')) continue;
        try {
          await assertPublicHttpUrl(brief[field], { skipCommerceHostBlock: true });
        } catch {
          brief[field] = '';
          warnings.push(
            field === 'imageUrl'
              ? 'Ảnh tham khảo không hợp lệ; bản nháp dùng bố cục không ảnh.'
              : 'Logo tham khảo không hợp lệ và đã được bỏ qua.',
          );
        }
      }
      const templateSelection = selectLandingPageTemplate({
        businessType: brief.businessType,
        pageGoal: brief.pageGoal,
        offer: brief.offer,
        audience: brief.targetCustomer,
        productService: brief.productService,
        templateSlug: dto.templateSlug,
      });
      const result = await this.withIdempotency(
        this.generateContentIdem,
        cacheKey ? `${cacheKey}:content` : null,
        () => this.ai.generate(brief, templateSelection),
      );
      let draftSpec = result.draftSpec;
      let page: ReturnType<LandingPagesService['serializePage']> | null = null;
      if (original) {
        const existingSpec = this.parseSpec(original.draftSpec);
        draftSpec = protectLandingPageAiUserContent(existingSpec, draftSpec);
        const validation = validateLandingPageSpec(draftSpec);
        if (!validation.ok)
          throw new BadRequestException({
            code: 'INVALID_SPEC',
            message: validation.errors.join('; '),
          });
        const saved = await this.prisma.landingPage.updateMany({
          where: {
            id: original.id,
            organizationId: user.organizationId,
            updatedAt: original.updatedAt,
            status: original.status,
          },
          data: {
            draftSpec: draftSpec as unknown as Prisma.InputJsonValue,
            theme: THEME_MAP[draftSpec.theme],
            seoTitle: draftSpec.seo.title,
            seoDescription: draftSpec.seo.metaDescription,
          },
        });
        if (saved.count !== 1)
          throw new ConflictException(
            'Trang đã thay đổi trong khi AI xử lý. Nội dung mới của bạn được giữ nguyên; hãy tải lại trước khi thử lại.',
          );
        page = this.serializePage(await this.assertPage(user.organizationId, original.id));
      }
      const warning = [...warnings, result.warning].filter(Boolean).join(' · ') || undefined;
      return { ...result, draftSpec, warning, page, templateSelection, normalizedBrief: brief };
    });
  }

  async analytics(organizationId: string, query: LandingPageAnalyticsQueryDto = {}) {
    const from = query.from ? new Date(query.from) : new Date(Date.now() - 30 * 86400000);
    const to = query.to ? new Date(query.to) : new Date();
    const where: Prisma.LandingPageEventWhereInput = {
      organizationId,
      occurredAt: { gte: from, lte: to },
      ...(query.pageId ? { landingPageId: query.pageId } : {}),
      ...(query.utmSource ? { utmSource: query.utmSource } : {}),
      ...(query.utmMedium ? { utmMedium: query.utmMedium } : {}),
      ...(query.utmCampaign ? { utmCampaign: query.utmCampaign } : {}),
      ...(query.device ? { device: query.device } : {}),
    };

    const byType = await this.prisma.landingPageEvent.groupBy({
      by: ['eventType'],
      where,
      _count: { _all: true },
    });
    const counts = Object.fromEntries(byType.map((r) => [r.eventType, r._count._all])) as Record<
      string,
      number
    >;

    const uniqueVisitors = await this.prisma.landingPageEvent.findMany({
      where: { ...where, eventType: LandingPageEventType.PAGE_VIEW, visitorId: { not: null } },
      distinct: ['visitorId'],
      select: { visitorId: true },
    });

    const pageViews = counts.PAGE_VIEW ?? 0;
    const formSubmit = counts.FORM_SUBMIT ?? 0;
    const leads = counts.LEAD ?? 0;
    const ctaClicks = counts.CTA_CLICK ?? 0;
    const formStarts = counts.FORM_START ?? 0;
    const conversionRate = pageViews > 0 ? Number(((leads / pageViews) * 100).toFixed(2)) : 0;

    const booked = await this.prisma.lead.count({
      where: {
        organizationId,
        ...(query.pageId ? { landingPageId: query.pageId } : { landingPageId: { not: null } }),
        pipelineStatus: { in: ['BOOKED', 'PURCHASED'] },
        createdAt: { gte: from, lte: to },
      },
    });

    const byDevice = await this.prisma.landingPageEvent.groupBy({
      by: ['device'],
      where: { ...where, eventType: LandingPageEventType.PAGE_VIEW },
      _count: { _all: true },
    });
    const byUtmRaw = await this.prisma.landingPageEvent.groupBy({
      by: ['utmSource', 'utmCampaign'],
      where: { ...where, eventType: LandingPageEventType.PAGE_VIEW },
      _count: { _all: true },
    });
    const byUtm = [...byUtmRaw].sort((a, b) => b._count._all - a._count._all).slice(0, 20);

    // Aggregate views-by-day + CTA-by-block from existing event rows (no schema change).
    const viewRows = await this.prisma.landingPageEvent.findMany({
      where: { ...where, eventType: LandingPageEventType.PAGE_VIEW },
      select: { occurredAt: true },
      take: 50_000,
    });
    const viewsByDayMap = new Map<string, number>();
    for (const r of viewRows) {
      const day = r.occurredAt.toISOString().slice(0, 10);
      viewsByDayMap.set(day, (viewsByDayMap.get(day) || 0) + 1);
    }
    const viewsByDay = [...viewsByDayMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]) => ({ date, count }));

    const ctaRows = await this.prisma.landingPageEvent.findMany({
      where: { ...where, eventType: LandingPageEventType.CTA_CLICK },
      select: { meta: true },
      take: 20_000,
    });
    const ctaBlockMap = new Map<string, number>();
    for (const r of ctaRows) {
      const meta = (r.meta || {}) as Record<string, unknown>;
      const blockId =
        typeof meta.blockId === 'string' && meta.blockId.trim()
          ? meta.blockId.trim().slice(0, 80)
          : typeof meta.href === 'string'
            ? `href:${meta.href.slice(0, 60)}`
            : 'unknown';
      ctaBlockMap.set(blockId, (ctaBlockMap.get(blockId) || 0) + 1);
    }
    const ctaByBlock = [...ctaBlockMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([blockId, count]) => ({ blockId, count }));

    const formRows = await this.prisma.landingPageEvent.findMany({
      where: { ...where, eventType: LandingPageEventType.FORM_SUBMIT },
      select: { meta: true },
      take: 20_000,
    });
    const formBlockMap = new Map<string, number>();
    for (const r of formRows) {
      const meta = (r.meta || {}) as Record<string, unknown>;
      const bid =
        typeof meta.blockId === 'string' && meta.blockId.trim()
          ? meta.blockId.trim().slice(0, 80)
          : 'unknown';
      formBlockMap.set(bid, (formBlockMap.get(bid) || 0) + 1);
    }
    const formByBlock = [...formBlockMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([blockId, count]) => ({ blockId, count }));

    // Visitor-level funnel: View → CTA → Lead → Sale
    const funnelRows = await this.prisma.landingPageEvent.findMany({
      where: { ...where, visitorId: { not: null } },
      select: { visitorId: true, eventType: true, leadId: true },
      take: 100_000,
    });
    const visitorMap = new Map<string, { events: Set<string>; leadIds: Set<string> }>();
    for (const row of funnelRows) {
      const vid = row.visitorId!;
      let bucket = visitorMap.get(vid);
      if (!bucket) {
        bucket = { events: new Set(), leadIds: new Set() };
        visitorMap.set(vid, bucket);
      }
      bucket.events.add(row.eventType);
      if (row.leadId) bucket.leadIds.add(row.leadId);
    }
    let funnelViews = 0;
    let funnelCta = 0;
    let funnelLeads = 0;
    const allLeadIds = new Set<string>();
    for (const bucket of visitorMap.values()) {
      if (bucket.events.has(LandingPageEventType.PAGE_VIEW)) funnelViews++;
      if (bucket.events.has(LandingPageEventType.CTA_CLICK)) funnelCta++;
      if (
        bucket.events.has(LandingPageEventType.LEAD) ||
        bucket.events.has(LandingPageEventType.FORM_SUBMIT)
      ) {
        funnelLeads++;
      }
      for (const lid of bucket.leadIds) allLeadIds.add(lid);
    }
    const soldRows =
      allLeadIds.size > 0
        ? await this.prisma.lead.findMany({
            where: {
              organizationId,
              id: { in: [...allLeadIds] },
              pipelineStatus: { in: ['BOOKED', 'PURCHASED'] },
            },
            select: { id: true },
          })
        : [];
    const soldLeadIds = new Set(soldRows.map((r) => r.id));
    let funnelSales = 0;
    for (const bucket of visitorMap.values()) {
      if ([...bucket.leadIds].some((id) => soldLeadIds.has(id))) funnelSales++;
    }
    const pct = (num: number, den: number) =>
      den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0;

    return {
      range: { from, to },
      metrics: {
        pageViews,
        uniqueVisitors: uniqueVisitors.length,
        ctaClicks,
        formStarts,
        formSubmits: formSubmit,
        leads,
        conversionRate,
        bookingsOrSales: booked,
      },
      funnel: {
        views: funnelViews,
        cta: funnelCta,
        leads: funnelLeads,
        sales: funnelSales,
        rates: {
          viewToCta: pct(funnelCta, funnelViews),
          ctaToLead: pct(funnelLeads, funnelCta),
          leadToSale: pct(funnelSales, funnelLeads),
          viewToLead: pct(funnelLeads, funnelViews),
          viewToSale: pct(funnelSales, funnelViews),
        },
      },
      viewsByDay,
      ctaByBlock,
      formByBlock,
      byDevice: byDevice.map((r) => ({ device: r.device || 'unknown', count: r._count._all })),
      byUtm: byUtm.map((r) => ({
        utmSource: r.utmSource,
        utmCampaign: r.utmCampaign,
        count: r._count._all,
      })),
    };
  }

  /** Public published page by org-scoped slug (default path /p/:slug). */
  async getPublicBySlug(slug: string, organizationId?: string) {
    if (slug.startsWith('lp-domain-') || isPlatformDomainKey(slug))
      return domainMethods.getPublicByDomainKey.call(this, slug);
    const row = await this.resolvePublishedPage(slug, organizationId);
    if (!row || !row.publishedSpec) {
      throw new NotFoundException('Landing page không tồn tại hoặc chưa publish');
    }
    const parsed = this.parseSpec(row.publishedSpec);
    // Strip builder provenance only — keep layout/category + canvas render meta.
    const spec = this.toPublicSpec(parsed);
    const cbCfg = sanitizeLandingPageChatbotConfig(parsed.chatbot);
    const chatbotConfig = await this.buildPublicChatbotConfig(row, cbCfg, { preview: false });
    const contactCfg = sanitizeLandingPageContactConfig(parsed.contactWidget);
    const contactConfig = buildLandingPageContactPublicConfig({
      config: contactCfg,
      fallbackBrandName: row.name,
      themePrimary: parsed.themeTokens?.primary,
    });
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      theme: row.theme,
      spec,
      chatbotConfig,
      contactConfig,
      seo: {
        title: row.seoTitle || spec.seo.title,
        description: row.seoDescription || spec.seo.metaDescription,
        canonical: row.seoCanonical || spec.seo.canonical,
        ogImage: row.ogImage || spec.seo.ogImage,
        robotsIndex: row.robotsIndex,
      },
      trackingConfig: (row.trackingConfig as Record<string, unknown> | null) ?? null,
      subdomainSlug: row.subdomainSlug,
      customDomain: row.customDomain,
      customDomainStatus: row.customDomainStatus,
      publishedAt: row.publishedAt,
      formVersions: publishedFormVersions(row.id, parsed),
      cacheScope: {
        organizationId: row.organizationId,
        pageId: row.id,
        slug: row.slug,
      },
    };
  }

  /** Scope ISR tin cậy cho Next (cùng nguồn với getPublicBySlug). */
  async getPublicCacheScope(slug: string, organizationId?: string) {
    const page = await this.getPublicBySlug(slug, organizationId);
    return page.cacheScope;
  }

  private async buildPublicChatbotConfig(
    row: {
      id: string;
      slug: string;
      organizationId: string;
      customDomain: string | null;
      customDomainStatus: LandingPageDomainStatus | null;
    },
    cbCfg: ReturnType<typeof sanitizeLandingPageChatbotConfig>,
    options: { preview: boolean },
  ) {
    if (!cbCfg?.enabled || !cbCfg.botId) return null;
    const deny = lpChatbotPublicDenyCode(
      row.organizationId,
      {
        customDomain: row.customDomain,
        customDomainStatus: row.customDomainStatus,
      },
      { preview: options.preview },
    );
    if (deny) return null;
    const bot = await this.prisma.chatbotBot.findFirst({
      where: {
        id: cbCfg.botId,
        organizationId: row.organizationId,
        ...(options.preview ? {} : { status: 'ACTIVE' }),
      },
      select: { botName: true, greeting: true, hotline: true, status: true },
    });
    if (!bot || (!options.preview && bot.status !== 'ACTIVE')) return null;
    return buildLandingPageChatbotPublicConfig({
      pageId: row.id,
      slug: row.slug,
      config: cbCfg,
      fallbackBotName: bot.botName,
      fallbackGreeting: bot.greeting ?? undefined,
      hotline: bot.hotline ?? undefined,
    });
  }

  private async resolvePublishedPage(slug: string, organizationId?: string) {
    const org = organizationId?.trim();
    const matches = await this.prisma.landingPage.findMany({
      where: {
        slug,
        status: LandingPageStatus.PUBLISHED,
        ...(org ? { organizationId: org } : {}),
      },
      take: 2,
    });
    // A slug is unique within an organization, never globally. Do not pick a
    // different tenant based on publication time when the caller omitted scope.
    return matches.length === 1 && matches[0]?.publishedSpec ? matches[0] : null;
  }

  async trackPublicEvent(
    slug: string,
    dto: TrackLandingPageEventDto,
    ip?: string,
    organizationId?: string,
  ) {
    if (dto.website && String(dto.website).trim()) {
      return { ok: true, skipped: true, reason: 'spam' };
    }

    const page = await this.resolvePublishedPage(slug, organizationId);
    if (!page) throw new NotFoundException('Landing page không tồn tại');

    await this.rateLimit.assertWithinLimit(
      `lp:evt:global:${ip || 'na'}`,
      240,
      60_000,
      'Quá nhiều sự kiện tracking',
    );
    await this.rateLimit.assertWithinLimit(
      `lp:evt:${page.id}:${ip || 'na'}`,
      120,
      60_000,
      'Quá nhiều sự kiện tracking',
    );

    const allowedEvents = new Set<string>(Object.values(LandingPageEventType));
    const eventTypeRaw = String(dto.eventType || '').trim();
    if (!allowedEvents.has(eventTypeRaw)) {
      throw new BadRequestException('eventType không hợp lệ');
    }
    const eventType = eventTypeRaw as LandingPageEventType;
    await this.prisma.landingPageEvent.create({
      data: {
        organizationId: page.organizationId,
        landingPageId: page.id,
        eventType,
        visitorId: dto.visitorId?.slice(0, 80) || null,
        sessionId: dto.sessionId?.slice(0, 80) || null,
        device: dto.device?.slice(0, 40) || null,
        utmSource: dto.utmSource?.slice(0, 120) || null,
        utmMedium: dto.utmMedium?.slice(0, 120) || null,
        utmCampaign: dto.utmCampaign?.slice(0, 160) || null,
        utmContent: dto.utmContent?.slice(0, 160) || null,
        utmTerm: dto.utmTerm?.slice(0, 160) || null,
        referrer: dto.referrer?.slice(0, 2000) || null,
        meta: (dto.meta ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
    return { ok: true };
  }

  private async ensureLeadSource(organizationId: string) {
    const existing = await this.prisma.leadSource.findFirst({
      where: { organizationId, code: LP_SOURCE_CODE },
    });
    if (existing) {
      if (!existing.isActive) {
        return this.prisma.leadSource.update({
          where: { id: existing.id },
          data: { isActive: true },
        });
      }
      return existing;
    }
    return this.prisma.leadSource.create({
      data: { organizationId, code: LP_SOURCE_CODE, name: 'Landing Page', isActive: true },
    });
  }

  async submitPublicLead(
    slug: string,
    dto: SubmitLandingPageLeadDto,
    ip?: string,
    organizationId?: string,
  ) {
    const page = await this.resolvePublishedPage(slug, organizationId);
    if (!page) throw new NotFoundException('Landing page không tồn tại');

    // Honeypot
    if (dto.website && dto.website.trim()) {
      return { ok: true, skipped: true, reason: 'spam' };
    }

    const publishedSpec = this.parseSpec(page.publishedSpec);
    const formTarget = publishedLeadTarget(publishedSpec, dto.blockId);
    if (
      !formTarget ||
      !matchesPublishedFormVersion(
        publishedFormVersion(page.id, formTarget.contract),
        dto.formVersion,
      )
    ) {
      throw new ConflictException({
        code: 'LANDING_PAGE_FORM_CHANGED',
        message: 'Trang đã thay đổi. Vui lòng tải lại trang trước khi gửi thông tin.',
      });
    }
    const crm = formTarget.crm;
    const blockId = formTarget.blockId;

    const idemKey = this.normalizeIdemKey(dto.idempotencyKey);
    const submissionId = idemKey
      ? `sub_${createHash('sha256').update(`${page.id}:${idemKey}`).digest('hex').slice(0, 24)}`
      : `sub_${randomUUID().replace(/-/g, '').slice(0, 24)}`;
    const idemStorageKey = idemKey ? `lp:lead:idem:${page.id}:${submissionId}` : null;

    if (idemStorageKey && this.redis?.status === 'ready') {
      try {
        const cachedRaw = await this.redis.get(idemStorageKey);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as {
            ok: true;
            leadId: string;
            updated: boolean;
            landingPageId: string;
            submissionId: string;
          };
          if (cached?.ok && cached.leadId && cached.submissionId) {
            return { ...cached, duplicateSubmission: true };
          }
        }
      } catch {
        /* ignore transient Redis read error and fall back cleanly */
      }
    }

    let executedFresh = false;
    const receipt = await this.withIdempotency(this.leadSubmitIdem, idemStorageKey, async () => {
      executedFresh = true;

      await this.rateLimit.assertWithinLimit(
        `lp:lead:global:${ip || 'na'}`,
        40,
        60 * 60_000,
        'Quá nhiều yêu cầu từ IP này',
      );
      await this.rateLimit.assertWithinLimit(
        `lp:lead:${page.id}:${ip || 'na'}`,
        8,
        10 * 60_000,
        'Gửi form quá nhanh — thử lại sau',
      );
      await this.rateLimit.assertWithinLimit(
        `lp:lead:ip:${ip || 'na'}`,
        30,
        60 * 60_000,
        'Quá nhiều yêu cầu từ IP này',
      );

      const fields: Record<string, string> = {};
      for (const [k, v] of Object.entries(dto.fields || {})) {
        const key = String(k)
          .replace(/[^\w.-]/g, '')
          .slice(0, 64);
        if (!key) continue;
        fields[key] = String(v ?? '')
          .replace(/<[^>]+>/g, '')
          .slice(0, 2000);
      }

      const email =
        fields.email || fields.Email || fields.mail || fields.email_address || undefined;
      const phone =
        fields.phone ||
        fields.Phone ||
        fields.tel ||
        fields.mobile ||
        fields.sdt ||
        fields.dien_thoai ||
        undefined;
      const name = (fields.name || fields.fullName || fields.Name || 'Landing lead').slice(0, 200);
      const company = fields.company || fields.Company || '';
      const need = fields.need || fields.nhu_cau || fields.requirement || '';
      const noteExtra = fields.note || fields.notes || fields.ghi_chu || '';

      if (!phone && !email) {
        throw new BadRequestException('Cần ít nhất Số điện thoại hoặc Email');
      }

      const dedupeId = `${(phone || '').replace(/\D/g, '')}|${(email || '').toLowerCase()}`;
      await this.rateLimit.assertWithinLimit(
        `lp:lead:once:${page.id}:${dedupeId}`,
        1,
        12_000,
        'Thông tin vừa được gửi. Vui lòng đợi một lát trước khi gửi lại.',
      );

      const source = await this.ensureLeadSource(page.organizationId);
      const fbclid =
        typeof dto.attribution?.fbclid === 'string'
          ? dto.attribution.fbclid.trim().slice(0, 255) || undefined
          : undefined;

      const attribution = {
        ...(dto.attribution ?? {}),
        ...(fbclid ? { fbclid } : {}),
        utmSource:
          (typeof dto.attribution?.utmSource === 'string' && dto.attribution.utmSource) ||
          'landing_page',
        utmMedium:
          (typeof dto.attribution?.utmMedium === 'string' && dto.attribution.utmMedium) ||
          'lead_form',
        utmCampaign:
          (typeof dto.attribution?.utmCampaign === 'string' && dto.attribution.utmCampaign) ||
          page.slug,
        utmContent:
          typeof dto.attribution?.utmContent === 'string' ? dto.attribution.utmContent : undefined,
        utmTerm: typeof dto.attribution?.utmTerm === 'string' ? dto.attribution.utmTerm : undefined,
        landingPage: dto.landingPageUrl || `/p/${page.slug}`,
        referrer: dto.referrer || (dto.attribution?.referrer as string | undefined),
        rawPayload: {
          device: dto.device ?? null,
          blockId,
          source: 'landing_page_form',
          visitorId: dto.visitorId ?? null,
          sessionId: dto.sessionId ?? null,
          fbclid: fbclid ?? null,
          submissionId,
        },
      };

      const noteParts = [
        company ? `Công ty: ${company}` : '',
        need ? `Nhu cầu: ${need}` : '',
        noteExtra ? `Ghi chú: ${noteExtra}` : '',
        `landingPageId=${page.id}`,
        blockId ? `blockId=${blockId}` : '',
        Object.keys(fields).length ? `fields=${JSON.stringify(fields).slice(0, 1500)}` : '',
      ].filter(Boolean);

      const lead = await this.leads.create(page.organizationId, {
        name,
        phone,
        email,
        leadSourceId: source.id,
        landingPageId: page.id,
        landingPageBlockId: blockId ?? undefined,
        pipelineId: crm?.pipelineId,
        stageId: crm?.stageId,
        assignedToId: crm?.assignedToId,
        autoAssign: crm?.autoAssign,
        tags: mergeLeadFormTags(page.slug, crm),
        note: noteParts.join('\n').slice(0, 4000),
        attribution,
        captureMeta: {
          landingPageId: page.id,
          blockId,
          submissionId,
          visitorId: dto.visitorId,
          sessionId: dto.sessionId,
          device: dto.device,
          fbclid: fbclid ?? null,
          referrer: dto.referrer ?? null,
          source: 'landing_page_form',
          fields,
          submittedAt: new Date().toISOString(),
        },
      });

      const isUpdate = lead.updatedAt.getTime() - lead.createdAt.getTime() > 2_000;

      await this.prisma.landingPageEvent.create({
        data: {
          organizationId: page.organizationId,
          landingPageId: page.id,
          leadId: lead.id,
          eventType: LandingPageEventType.FORM_SUBMIT,
          visitorId: dto.visitorId?.slice(0, 80) || null,
          sessionId: dto.sessionId?.slice(0, 80) || null,
          device: dto.device?.slice(0, 40) || null,
          utmSource: (attribution.utmSource as string)?.slice(0, 120) || null,
          utmMedium: (attribution.utmMedium as string)?.slice(0, 120) || null,
          utmCampaign: (attribution.utmCampaign as string)?.slice(0, 160) || null,
          utmContent:
            typeof attribution.utmContent === 'string'
              ? attribution.utmContent.slice(0, 160)
              : null,
          utmTerm:
            typeof attribution.utmTerm === 'string' ? attribution.utmTerm.slice(0, 160) : null,
          referrer:
            typeof attribution.referrer === 'string' ? attribution.referrer.slice(0, 2000) : null,
          meta: { updated: isUpdate, blockId, submissionId } as Prisma.InputJsonValue,
        },
      });
      await this.prisma.landingPageEvent.create({
        data: {
          organizationId: page.organizationId,
          landingPageId: page.id,
          leadId: lead.id,
          eventType: LandingPageEventType.LEAD,
          visitorId: dto.visitorId?.slice(0, 80) || null,
          device: dto.device?.slice(0, 40) || null,
          utmSource: (attribution.utmSource as string)?.slice(0, 120) || null,
          utmCampaign: (attribution.utmCampaign as string)?.slice(0, 160) || null,
          meta: { updated: isUpdate, blockId, submissionId } as Prisma.InputJsonValue,
        },
      });

      // Ensure FK + block id even if older LeadsService path ignored fields
      if (
        !lead.landingPageId ||
        lead.landingPageId !== page.id ||
        (blockId && (lead as { landingPageBlockId?: string | null }).landingPageBlockId !== blockId)
      ) {
        await this.prisma.lead.update({
          where: { id: lead.id },
          data: {
            landingPageId: page.id,
            ...(blockId ? { landingPageBlockId: blockId.slice(0, 64) } : {}),
          },
        });
      }

      const automationContext: Record<string, string> = {
        landingPageId: page.id,
        landingPageSlug: page.slug,
        blockId: blockId ?? '',
        device: dto.device?.slice(0, 40) ?? '',
        referrer:
          typeof attribution.referrer === 'string' ? attribution.referrer.slice(0, 500) : '',
        utmSource: String(attribution.utmSource ?? ''),
        utmMedium: String(attribution.utmMedium ?? ''),
        utmCampaign: String(attribution.utmCampaign ?? ''),
        source: 'landing_page_form',
        updated: String(isUpdate),
      };

      void this.automation.dispatch(
        page.organizationId,
        AutomationTriggerType.LANDING_PAGE_FORM_SUBMITTED,
        {
          leadId: lead.id,
          customerId: lead.customerId,
          context: automationContext,
          dedupeKey: `LP_FORM:${page.id}:${lead.id}:${submissionId}`,
        },
      );

      if (!isUpdate) {
        void this.automation.dispatch(
          page.organizationId,
          AutomationTriggerType.LANDING_PAGE_LEAD_CREATED,
          {
            leadId: lead.id,
            customerId: lead.customerId,
            context: automationContext,
            dedupeKey: `LP_LEAD_NEW:${page.id}:${lead.id}`,
          },
        );
      }

      const webhookUrl = crm?.webhookUrl?.trim();
      if (webhookUrl && isSafeWebhookUrl(webhookUrl)) {
        const webhookPayload = buildLandingPageLeadWebhookPayload({
          event: isUpdate ? 'landing_page.form.submitted' : 'landing_page.lead.created',
          organizationId: page.organizationId,
          landingPageId: page.id,
          landingPageSlug: page.slug,
          blockId,
          leadId: lead.id,
          isUpdate,
          device: dto.device,
          referrer: typeof attribution.referrer === 'string' ? attribution.referrer : null,
          utm: {
            source: String(attribution.utmSource ?? ''),
            medium: String(attribution.utmMedium ?? ''),
            campaign: String(attribution.utmCampaign ?? ''),
            content:
              typeof attribution.utmContent === 'string' ? attribution.utmContent : undefined,
            term: typeof attribution.utmTerm === 'string' ? attribution.utmTerm : undefined,
          },
          fields,
        });
        void postLandingPageLeadWebhook(webhookUrl, webhookPayload, crm?.webhookSecret).catch(
          (err: unknown) => this.logger.warn(`LP form webhook failed: ${String(err)}`),
        );
      }

      try {
        await this.leads.applyScoringEvent({
          organizationId: page.organizationId,
          leadId: lead.id,
          eventType: 'FORM_SUBMITTED',
          source: 'landing_page_form',
        });
      } catch (err) {
        this.logger.warn(`LP scoring skipped: ${String(err)}`);
      }

      const result = {
        ok: true as const,
        leadId: lead.id,
        updated: isUpdate,
        landingPageId: page.id,
        submissionId,
      };

      if (idemStorageKey && this.redis?.status === 'ready') {
        void this.redis
          .set(idemStorageKey, JSON.stringify(result), 'PX', IDEMPOTENCY_TTL_MS)
          .catch(() => undefined);
      }

      return result;
    });

    return {
      ...receipt,
      duplicateSubmission: !executedFresh && Boolean(idemStorageKey),
    };
  }

  /**
   * Public image upload for LP canvas (JPG/PNG/WebP via profile=image).
   * Stored under uploads/public/... so published pages can load without JWT.
   */
  async uploadPublicImage(
    user: AuthUser,
    pageId: string,
    file: { originalname?: string; mimetype?: string; size?: number; buffer?: Buffer } | undefined,
  ) {
    await this.assertPage(user.organizationId, pageId);
    const classified = assertUploadFile('image', file);
    if (!file?.buffer?.length) {
      throw new BadRequestException('Thiếu file upload');
    }
    const image = await prepareImageUpload(
      this.prisma,
      user.organizationId,
      file,
      'image',
      'artwork',
      { withThumbnail: true },
    );
    const { filename, ext } = randomStoredFilename(`image${image.ext}`);
    if (!PUBLIC_MEDIA_EXT.has(ext)) {
      throw new BadRequestException('Chỉ hỗ trợ JPG/PNG/WebP/GIF');
    }
    if (this.storage) {
      const objectKey = this.storage.buildLandingPagePublicKey(
        user.organizationId,
        pageId,
        filename,
      );
      const { deduplicated, put } = await this.storage.uploadOrganizationAsset(this.prisma, {
        organizationId: user.organizationId,
        uploadedById: user.id,
        visibility: 'public',
        module: 'landing_page',
        purpose: 'artwork',
        entityId: pageId,
        objectKey,
        body: image.buffer,
        contentType: image.mime,
        originalName: classified.originalName,
        width: image.width,
        height: image.height,
        thumbnail: image.thumbnail
          ? {
              body: image.thumbnail.buffer,
              contentType: image.thumbnail.mime,
              width: image.thumbnail.width,
              height: image.thumbnail.height,
            }
          : null,
      });
      return {
        ok: true,
        url: put.publicUrl!,
        thumbnailUrl: put.thumbPublicUrl ?? put.publicUrl!,
        thumbSizeBytes: put.thumbSizeBytes ?? 0,
        deduplicated,
        mimeType: image.mime,
        sizeBytes: image.sizeBytes,
        originalName: classified.originalName,
      };
    }
    const relDir = join(
      PUBLIC_UPLOAD_PREFIX.replace(/\/$/, ''),
      'landing-pages',
      user.organizationId,
      pageId,
    );
    const absDir = join(process.cwd(), 'uploads', relDir);
    if (!existsSync(absDir)) mkdirSync(absDir, { recursive: true });
    const absPath = join(absDir, filename);
    if (existsSync(absPath)) {
      throw new BadRequestException('Xung đột tên file — thử lại');
    }
    await writeImagePlanFile(this.prisma, user.organizationId, absPath, image.buffer);
    const url = `/uploads/${relDir.replace(/\\/g, '/')}/${filename}`;
    return {
      ok: true,
      url,
      mimeType: image.mime,
      sizeBytes: image.sizeBytes,
      originalName: classified.originalName,
    };
  }

  /** Image or short background video for a section. Public URL, same folder as images. */
  async uploadPublicBackground(
    user: AuthUser,
    pageId: string,
    file: { originalname?: string; mimetype?: string; size?: number; buffer?: Buffer } | undefined,
  ) {
    await this.assertPage(user.organizationId, pageId);
    const classified = assertUploadFile('lp_background', file);
    if (!file?.buffer?.length) {
      throw new BadRequestException('Thiếu file upload');
    }
    const image = PUBLIC_IMAGE_EXT.has(classified.ext)
      ? await prepareImageUpload(this.prisma, user.organizationId, file, 'lp_background', 'hero', {
          withThumbnail: true,
        })
      : null;
    const { filename, ext } = randomStoredFilename(
      image ? `image${image.ext}` : classified.originalName,
    );
    if (!PUBLIC_MEDIA_EXT.has(ext)) {
      throw new BadRequestException('Chỉ hỗ trợ JPG, PNG, WebP, GIF, MP4, WebM');
    }
    if (this.storage) {
      const objectKey = this.storage.buildLandingPagePublicKey(
        user.organizationId,
        pageId,
        filename,
      );
      const { deduplicated, put } = await this.storage.uploadOrganizationAsset(this.prisma, {
        organizationId: user.organizationId,
        uploadedById: user.id,
        visibility: 'public',
        module: 'landing_page',
        purpose: image ? 'hero' : 'background_video',
        entityId: pageId,
        objectKey,
        body: image ? image.buffer : file.buffer,
        contentType: image?.mime ?? classified.mime,
        originalName: classified.originalName,
        width: image?.width ?? null,
        height: image?.height ?? null,
        thumbnail: image?.thumbnail
          ? {
              body: image.thumbnail.buffer,
              contentType: image.thumbnail.mime,
              width: image.thumbnail.width,
              height: image.thumbnail.height,
            }
          : null,
      });
      return {
        ok: true,
        url: put.publicUrl!,
        thumbnailUrl: put.thumbPublicUrl ?? put.publicUrl!,
        thumbSizeBytes: put.thumbSizeBytes ?? 0,
        deduplicated,
        mimeType: image?.mime ?? classified.mime,
        sizeBytes: image?.sizeBytes ?? classified.size,
        originalName: classified.originalName,
      };
    }
    const relDir = join(
      PUBLIC_UPLOAD_PREFIX.replace(/\/$/, ''),
      'landing-pages',
      user.organizationId,
      pageId,
    );
    const absDir = join(process.cwd(), 'uploads', relDir);
    if (!existsSync(absDir)) mkdirSync(absDir, { recursive: true });
    const absPath = join(absDir, filename);
    if (existsSync(absPath)) {
      throw new BadRequestException('Xung đột tên file — thử lại');
    }
    if (image) {
      await writeImagePlanFile(this.prisma, user.organizationId, absPath, image.buffer);
    } else {
      await writePlanFile(this.prisma, user.organizationId, absPath, file.buffer.length, async () =>
        writeFileSync(absPath, file.buffer!),
      );
    }
    const url = `/uploads/${relDir.replace(/\\/g, '/')}/${filename}`;
    return {
      ok: true,
      url,
      mimeType: image?.mime ?? classified.mime,
      sizeBytes: image?.sizeBytes ?? classified.size,
      originalName: classified.originalName,
    };
  }

  /**
   * List images already uploaded for this org under landing-pages/ (combines MediaAsset DB rows
   * across Backblaze B2 / Cloudflare R2 / Local with legacy on-disk files).
   * scope=page → current page only; scope=org (default) → all pages in the org.
   */
  async listMedia(
    user: AuthUser,
    pageId: string,
    query?: { scope?: string; q?: string; includeDeleted?: string },
  ) {
    await this.assertPage(user.organizationId, pageId);
    const scope = query?.scope === 'page' ? 'page' : 'org';
    const includeDeleted =
      query?.includeDeleted === 'only'
        ? 'only'
        : query?.includeDeleted === 'all'
          ? 'all'
          : 'active';
    const q = (query?.q || '').trim().toLowerCase();
    const graceMs = (this.storage?.config.softDeleteGraceDays ?? 14) * 86_400_000;
    const orgRoot = join(
      process.cwd(),
      'uploads',
      PUBLIC_UPLOAD_PREFIX.replace(/\/$/, ''),
      'landing-pages',
      user.organizationId,
    );
    const items: Array<{
      id: string;
      url: string;
      thumbnailUrl: string;
      thumbSizeBytes?: number;
      name: string;
      sizeBytes: number;
      updatedAt: string;
      pageId: string;
      deletedAt?: string | null;
      purgeAfter?: string | null;
    }> = [];
    const seenUrls = new Set<string>();
    const seenLocalKeys = new Set<string>();

    const mediaAssetRepo = (this.prisma as unknown as { mediaAsset?: PrismaService['mediaAsset'] })
      .mediaAsset;
    if (mediaAssetRepo?.findMany) {
      const deletedFilter =
        includeDeleted === 'only'
          ? { deletedAt: { not: null }, purgedAt: null }
          : includeDeleted === 'all'
            ? { purgedAt: null }
            : { deletedAt: null };
      const knownCloudRows = await mediaAssetRepo.findMany({
        where: {
          organizationId: user.organizationId,
          module: 'landing_page',
          visibility: 'public',
          purgedAt: null,
          ...(scope === 'page' ? { entityId: pageId } : {}),
        },
        select: { objectKey: true, entityId: true, storageDriver: true },
      });
      for (const kr of knownCloudRows) {
        if (kr.storageDriver !== 'local') {
          seenLocalKeys.add(`${kr.entityId || pageId}:${basename(kr.objectKey)}`);
        }
      }
      const dbAssets = await mediaAssetRepo.findMany({
        where: {
          organizationId: user.organizationId,
          module: 'landing_page',
          visibility: 'public',
          ...deletedFilter,
          ...(scope === 'page' ? { entityId: pageId } : {}),
        },
        orderBy: includeDeleted === 'only' ? { deletedAt: 'desc' } : { createdAt: 'desc' },
      });
      for (const row of dbAssets) {
        const resolvedUrl = this.storage ? this.storage.resolveAssetPublicUrl(row) : row.publicUrl;
        if (!resolvedUrl) continue;
        const resolvedThumbUrl = row.thumbObjectKey
          ? this.storage
            ? this.storage.resolveAssetPublicUrl({
                storageDriver: row.storageDriver,
                objectKey: row.thumbObjectKey,
                publicUrl: row.thumbPublicUrl,
              })
            : row.thumbPublicUrl
          : null;
        const keyExt = extname(row.objectKey).toLowerCase();
        if (!row.mimeType.startsWith('image/') && !PUBLIC_IMAGE_EXT.has(keyExt)) continue;
        seenLocalKeys.add(`${row.entityId || pageId}:${basename(row.objectKey)}`);
        const display = row.originalName || basename(row.objectKey);
        if (q && !display.toLowerCase().includes(q) && !resolvedUrl.toLowerCase().includes(q)) {
          continue;
        }
        seenUrls.add(resolvedUrl);
        items.push({
          id: row.id,
          url: resolvedUrl,
          thumbnailUrl: resolvedThumbUrl ?? resolvedUrl,
          thumbSizeBytes: Number(row.thumbSizeBytes || 0),
          name: display,
          sizeBytes: Number(row.sizeBytes),
          updatedAt: row.updatedAt.toISOString(),
          pageId: row.entityId || pageId,
          deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
          purgeAfter: row.deletedAt
            ? new Date(row.deletedAt.getTime() + graceMs).toISOString()
            : null,
        });
      }
    }

    const collectDir = (absDir: string, ownerPageId: string) => {
      if (!existsSync(absDir)) return;
      let entries: string[] = [];
      try {
        entries = readdirSync(absDir);
      } catch {
        return;
      }
      for (const name of entries) {
        if (name.endsWith('.thumb.webp')) continue;
        const abs = join(absDir, name);
        let st;
        try {
          st = statSync(abs);
        } catch {
          continue;
        }
        if (!st.isFile() || st.size <= 0) continue;
        const ext = extname(name).toLowerCase();
        if (!PUBLIC_IMAGE_EXT.has(ext)) continue;
        const url = `/uploads/${PUBLIC_UPLOAD_PREFIX.replace(/\/$/, '')}/landing-pages/${user.organizationId}/${ownerPageId}/${name}`;
        if (seenUrls.has(url) || seenLocalKeys.has(`${ownerPageId}:${name}`)) continue;
        const display = basename(name);
        if (q && !display.toLowerCase().includes(q) && !url.toLowerCase().includes(q)) continue;
        seenUrls.add(url);
        items.push({
          id: `${ownerPageId}:${name}`,
          url,
          thumbnailUrl: url,
          name: display,
          sizeBytes: st.size,
          updatedAt: st.mtime.toISOString(),
          pageId: ownerPageId,
        });
      }
    };

    if (includeDeleted !== 'only') {
      if (scope === 'page') {
        collectDir(join(orgRoot, pageId), pageId);
      } else if (existsSync(orgRoot)) {
        let pageDirs: string[] = [];
        try {
          pageDirs = readdirSync(orgRoot);
        } catch {
          pageDirs = [];
        }
        for (const dir of pageDirs) {
          const abs = join(orgRoot, dir);
          try {
            if (!statSync(abs).isDirectory()) continue;
          } catch {
            continue;
          }
          collectDir(abs, dir);
        }
      }
    }

    items.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    return { items, total: items.length, scope, includeDeleted };
  }

  private resolveMediaLifecycle(): MediaLifecycleService {
    if (this.mediaLifecycle) return this.mediaLifecycle;
    return new MediaLifecycleService(this.storage ?? new StorageService(), this.prisma);
  }

  /** Tenant-isolated reference scan for a MediaAsset across org pages, auto-posts, ads & AI drafts. */
  async getMediaAssetReferences(user: AuthUser, pageId: string, assetId: string) {
    await this.assertPage(user.organizationId, pageId);
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id: assetId, organizationId: user.organizationId },
    });
    if (!asset) {
      throw new NotFoundException('Không tìm thấy tài nguyên media thuộc tổ chức này');
    }
    const references = await this.resolveMediaLifecycle().findAssetReferences(
      this.prisma,
      user.organizationId,
      asset,
    );
    return { ok: true, id: asset.id, references, inUse: references.length > 0 };
  }

  /** Soft-deletes a MediaAsset after reference checks (throws 409 MEDIA_IN_USE if referenced). */
  async deleteMediaAsset(
    user: AuthUser,
    pageId: string,
    assetId: string,
    opts?: { confirmInUse?: boolean },
  ) {
    await this.assertPage(user.organizationId, pageId);
    return this.resolveMediaLifecycle().softDeleteMediaAsset(this.prisma, {
      organizationId: user.organizationId,
      assetId,
      confirmInUse: Boolean(opts?.confirmInUse),
    });
  }

  /** Restores a soft-deleted MediaAsset inside its retention grace period. */
  async restoreMediaAsset(user: AuthUser, pageId: string, assetId: string) {
    await this.assertPage(user.organizationId, pageId);
    return this.resolveMediaLifecycle().restoreMediaAsset(this.prisma, {
      organizationId: user.organizationId,
      assetId,
    });
  }
}

function htmlPreviewPath(id: string, raw: unknown, updatedAt: Date): string | null {
  const meta =
    raw && typeof raw === 'object' && 'meta' in raw
      ? (raw as { meta?: { htmlSource?: unknown } }).meta
      : null;
  const html = typeof meta?.htmlSource === 'string' ? meta.htmlSource.trim() : '';
  if (!html) return null;
  const v = updatedAt instanceof Date ? updatedAt.getTime() : Date.now();
  return `/landing-pages/public/template-html/${id}?v=${v}`;
}
import { assertPlanResource } from '@marketingspa/database';
