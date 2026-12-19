const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const Module = require('node:module');
const { load } = require('../performance/source.cjs');
const { harness } = require('../execution-standardization/fixture.cjs');

const root = harness.root;
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request === '@marketingspa/shared') {
    return path.join(root, 'packages/shared/dist/index.js');
  }
  return origResolve.call(this, request, parent, ...rest);
};

class HttpEx extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}
class BadRequestException extends HttpEx {
  constructor(m) { super(400, m); }
}
class ForbiddenException extends HttpEx {
  constructor(m) { super(403, m); }
}
class NotFoundException extends HttpEx {
  constructor(m) { super(404, m); }
}
class Logger {
  log() {}
  warn() {}
  error() {}
}

function makeNestCommon() {
  return {
    Injectable: () => () => {},
    Inject: () => () => {},
    Optional: () => () => {},
    Logger,
    BadRequestException,
    ForbiddenException,
    NotFoundException,
  };
}

function loadShared() {
  const shared = require(path.join(root, 'packages/shared/dist/index.js'));
  const sharedApproval = require(path.join(root, 'packages/shared/dist/marketing-autopilot-approval.js'));
  return { ...shared, ...sharedApproval };
}

function loadRuntime(db, generated, processEnv = { NODE_ENV: 'test' }, overrides = {}) {
  const fullShared = loadShared();
  const nestCommon = makeNestCommon();
  const vmGlobals = { process: { env: processEnv }, Error };

  const dbBindings = {
    Prisma: generated.Prisma,
    ChatbotBotStatus: generated.ChatbotBotStatus ?? { ACTIVE: 'ACTIVE', DRAFT: 'DRAFT' },
    AutoPostStatus: generated.AutoPostStatus ?? {
      DRAFT: 'DRAFT',
      SCHEDULED: 'SCHEDULED',
      PUBLISHING: 'PUBLISHING',
      PUBLISHED: 'PUBLISHED',
      FAILED: 'FAILED',
      CANCELLED: 'CANCELLED',
    },
  };

  const executionOutcome = load(
    'apps/api/src/marketing-autopilot/orchestrator/execution-outcome.ts',
    { '@nestjs/common': nestCommon },
    vmGlobals,
  );

  const readinessUtil = load(
    'apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts',
    {
      '@marketingspa/shared': fullShared,
      '../../prisma/prisma.service': { PrismaService: class {} },
    },
    vmGlobals,
  );

  const snapshotStateUtil = load(
    'apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/shared': fullShared,
      '../../prisma/prisma.service': { PrismaService: class {} },
      '../../common/interfaces/auth-user.interface': {},
    },
    vmGlobals,
  );

  const executionEngineMod = load(
    'apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': dbBindings,
      '@marketingspa/shared': fullShared,
      '../../prisma/prisma.service': { PrismaService: class {} },
      '../../audit/audit.service': { AuditService: class {} },
      '../../common/interfaces/auth-user.interface': {},
      '../../automation/automation.service': { AutomationService: class {} },
      '../../messaging-campaign/messaging-campaign.service': { MessagingCampaignService: class {} },
      '../compat/domain-stubs': { EmailMarketingService: class {}, FunnelLifecycleService: class {} },
      '../../chatbot-cskh/chatbot-cskh.service': { ChatbotCskhService: class {} },
      '../../ai-ads-manager/ai-ads-manager.service': { AiAdsManagerService: class {} },
      '../../auto-post/auto-post.service': { AutoPostService: class {} },
      'node:crypto': crypto,
      './execution-outcome': executionOutcome,
      './approval-snapshot-state.util': snapshotStateUtil,
    },
    vmGlobals,
  );

  const auditMock = {
    async log(payload) {
      await db.auditLog.create({
        data: {
          organizationId: payload.organizationId,
          userId: payload.userId,
          action: payload.action,
          entityType: payload.entityType,
          entityId: payload.entityId,
          metadata: payload.metadata ?? {},
        },
      });
    },
  };

  const calls = {
    schedule: [],
    publishNow: [],
    cancelSchedule: [],
    automation: [],
    chatbot: [],
  };

  const fakeAutoPostQueue = {
    jobs: new Map(),
    async getJob(jobId) {
      if (!this.jobs.has(jobId)) return null;
      return {
        remove: async () => {
          this.jobs.delete(jobId);
        },
      };
    },
  };

  const autoPostMod = load(
    'apps/api/src/auto-post/auto-post.service.ts',
    {
      '@nestjs/common': nestCommon,
      fs: { mkdirSync() {}, writeFileSync() {} },
      path: { resolve: (...p) => p.join('/') },
      crypto,
      '@marketingspa/database': dbBindings,
      '@marketingspa/shared': fullShared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../openai/openai.service': { OpenAiService: class {} },
      '../common/interfaces/auth-user.interface': {},
      '../queue/queue.constants': { AUTO_POST_QUEUE: 'auto-post' },
      '../redis/redis.constants': { REDIS_CLIENT: 'REDIS_CLIENT' },
      '../common/services/queue-enqueue.service': { QueueEnqueueService: class {} },
      './auto-post-facebook.service': { AutoPostFacebookService: class {} },
      './auto-post-meta.service': { AutoPostMetaService: class {} },
      './meta-graph-metrics.service': { MetaGraphMetricsService: class {} },
      './auto-post-ai.logic': {
        generateAutoPostContent: async () => ({}),
        rewriteAutoPostContent: async () => ({}),
      },
      './auto-post-media.util': {
        looksLikeDirectVideoUrl: () => false,
        normalizePublishMedia: (x) => x,
        resolveAutoPostUploadsRoot: () => '/tmp',
      },
      '../common/uploads/upload-policy': {
        assertUploadFile: () => {},
        randomStoredFilename: () => 'file.png',
      },
      '../common/uploads/prepare-image-upload': { prepareImageUpload: async () => ({}) },
      '../common/uploads/plan-storage': { writeImagePlanFile: () => '' },
      '../common/uploads/upload-signed-url': { withSignedUploadUrl: (u) => u },
      '../meta-fanpage/meta-fanpage-access': {
        canUseServerEnvFanpage: () => false,
        parseMetaFanpageAllowedOrgIds: () => new Set(),
      },
      './auto-post-publish-lock': {
        acquireAutoPostPublishLock: async () => ({ ok: true, key: 'lock' }),
        releaseAutoPostPublishLock: async () => {},
      },
      './auto-post-publish-errors': {
        buildFacebookPostUrl: (id) => `https://facebook.com/${id}`,
        isPermanentPublishError: (msg) => String(msg).includes('PERMANENT'),
        sanitizePublishErrorMessage: (m) => String(m),
        friendlyPublishError: (m) => String(m),
      },
    },
    vmGlobals,
  );

  const realFacebookStub = {
    async assertCanPublish() {
      if (overrides.assertCanPublishError) throw new ForbiddenException(overrides.assertCanPublishError);
      return true;
    },
    async getPageAccessToken(_uid, _orgId, fanpageId) {
      return { pageId: `pg_${fanpageId}`, accessToken: 'test-token' };
    },
    async logApiError() {},
    async logApiCall() {},
  };

  const realMetaStub = {
    async publishPagePost(_pageId, _token, payload) {
      if (overrides.publishFeedError) throw overrides.publishFeedError(payload);
      return {
        id: `fb_post_real_${crypto.randomBytes(4).toString('hex')}`,
        permalinkUrl: 'https://facebook.com/post-real',
      };
    },
  };

  const realAutoPostService = new autoPostMod.AutoPostService(
    db,
    {},
    realFacebookStub,
    realMetaStub,
    { duplicatePublishPrevented() {} },
    fakeAutoPostQueue,
    {
      async add(_q, _name, data, opts) {
        if (opts?.jobId) fakeAutoPostQueue.jobs.set(opts.jobId, data);
      },
    },
    undefined,
  );

  const autoPostWrapper = {
    async schedule(uid, orgId, dto) {
      calls.schedule.push(dto.postId);
      return realAutoPostService.schedule(uid, orgId, dto);
    },
    async publishNow(uid, orgId, postId) {
      calls.publishNow.push(postId);
      return realAutoPostService.publishNow(uid, orgId, postId);
    },
    async cancelSchedule(uid, orgId, postId) {
      calls.cancelSchedule.push(postId);
      return realAutoPostService.cancelSchedule(uid, orgId, postId);
    },
  };

  const automationService = {
    async approveFlow(_orgId, id) {
      calls.automation.push(id);
      if (overrides.automationFailIds?.has(id)) throw new Error('Automation fail fixture');
      return db.automationFlow.update({ where: { id }, data: { isActive: true, isPaused: false } });
    },
  };

  const chatbotService = {
    async updateBot(_orgId, id, data) {
      calls.chatbot.push(id);
      if (overrides.chatbotFailIds?.has(id)) throw new Error('Chatbot fail fixture');
      return db.chatbotBot.update({ where: { id }, data });
    },
  };

  const messagingService = {
    async schedule(_orgId, id, dto) {
      return db.messagingCampaign.update({
        where: { id },
        data: { status: 'SCHEDULED', scheduledAt: new Date(dto.scheduledAt) },
      });
    },
    async start(_orgId, id) {
      return db.messagingCampaign.update({ where: { id }, data: { status: 'PLANNING' } });
    },
  };

  const executionEngine = new executionEngineMod.MarketingAutopilotExecutionEngineService(
    db,
    auditMock,
    automationService,
    messagingService,
    { supportsLiveSend: false },
    chatbotService,
    { publishDraft: async () => ({ status: 'DRAFT' }) },
    { supportsLivePublish: false },
    autoPostWrapper,
  );

  const orchestratorMod = load(
    'apps/api/src/marketing-autopilot/orchestrator/marketing-mission-orchestrator.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': dbBindings,
      '@marketingspa/shared': fullShared,
      '../../prisma/prisma.service': { PrismaService: class {} },
      '../../common/services/queue-enqueue.service': { QueueEnqueueService: class {} },
      '../../queue/queue.constants': { MARKETING_AUTOPILOT_MISSION_QUEUE: 'mission-queue' },
      '../../common/interfaces/auth-user.interface': {},
      '../marketing-autopilot-draft.adapter': { MarketingAutopilotDraftAdapter: class {} },
      '../context/marketing-context-engine.service': { MarketingContextEngineService: class {} },
      './marketing-autopilot-executor.service': { MarketingAutopilotExecutorService: class {} },
      './marketing-autopilot-execution-engine.service': executionEngineMod,
      '../outcome/marketing-autopilot-outcome-loop.service': { MarketingAutopilotOutcomeLoopService: class {} },
      '../../auto-post/auto-post.service': { AutoPostService: class {} },
      './mission-pipeline.runner': { runMarketingMissionPipeline: async () => ({}) },
      './execution-outcome': executionOutcome,
      './approval-package-readiness.util': readinessUtil,
      './approval-snapshot-state.util': snapshotStateUtil,
    },
    vmGlobals,
  );

  const orchestrator = new orchestratorMod.MarketingMissionOrchestratorService(
    db,
    {},
    {},
    {},
    {},
    {},
    executionEngine,
    { async startMissionLoop() { return {}; } },
    autoPostWrapper,
  );
  const origRunApprovedMission = orchestrator.runApprovedMission.bind(orchestrator);
  orchestrator.runApprovedMission = async () => null;

  return {
    orchestrator,
    origRunApprovedMission,
    executionEngine,
    readinessUtil,
    fullShared,
    calls,
  };
}

async function seedMission(db, suffix, opts = {}) {
  const orgId = crypto.randomUUID();
  const projectId = crypto.randomUUID();
  const missionId = crypto.randomUUID();
  const ownerId = crypto.randomUUID();
  const saleId = crypto.randomUUID();
  const mktId = crypto.randomUUID();
  const inactiveId = crypto.randomUUID();
  const fpConnId = crypto.randomUUID();
  const fpPageId = crypto.randomUUID();

  await db.organization.create({
    data: { id: orgId, name: `Org P8 ${suffix}`, slug: `org-p8-${suffix}` },
  });

  const permSend = await db.permission.upsert({
    where: { code: 'campaign.send' },
    update: {},
    create: { id: 'perm-campaign-send', code: 'campaign.send', name: 'Campaign Send', module: 'campaign' },
  });
  const permRead = await db.permission.upsert({
    where: { code: 'lead.read' },
    update: {},
    create: { id: 'perm-lead-read', code: 'lead.read', name: 'Lead Read', module: 'crm' },
  });

  await db.role.createMany({
    data: [
      { id: `role-owner-${suffix}`, organizationId: orgId, code: 'OWNER', name: 'Owner' },
      { id: `role-sale-${suffix}`, organizationId: orgId, code: 'SALE', name: 'Sale' },
      { id: `role-mkt-${suffix}`, organizationId: orgId, code: 'MARKETING', name: 'Marketing' },
    ],
  });
  await db.rolePermission.createMany({
    data: [
      { roleId: `role-mkt-${suffix}`, permissionId: permSend.id },
      { roleId: `role-sale-${suffix}`, permissionId: permRead.id },
    ],
  });
  await db.user.createMany({
    data: [
      { id: ownerId, organizationId: orgId, roleId: `role-owner-${suffix}`, email: `owner-${suffix}@test.invalid`, name: 'Owner P8', isActive: true },
      { id: saleId, organizationId: orgId, roleId: `role-sale-${suffix}`, email: `sale-${suffix}@test.invalid`, name: 'Sale P8', isActive: true },
      { id: mktId, organizationId: orgId, roleId: `role-mkt-${suffix}`, email: `mkt-${suffix}@test.invalid`, name: 'Marketing P8', isActive: true },
      { id: inactiveId, organizationId: orgId, roleId: `role-owner-${suffix}`, email: `inactive-${suffix}@test.invalid`, name: 'Inactive P8', isActive: false },
    ],
  });

  await db.autoPostFacebookConnection.create({
    data: { id: fpConnId, userId: ownerId, organizationId: orgId, encryptedAccessToken: 'enc', status: 'CONNECTED' },
  });
  await db.autoPostFacebookPage.create({
    data: { id: fpPageId, userId: ownerId, connectionId: fpConnId, pageId: `pg-p8-${suffix}`, pageName: 'Spa P8 Official', encryptedPageAccessToken: 'enc-page' },
  });
  await db.marketingAutopilotGuardrail.create({
    data: {
      id: crypto.randomUUID(),
      organizationId: orgId,
      allowFacebookPublish: true,
      allowEmailSend: false,
      allowZaloSend: false,
      allowAutomationActivation: true,
      allowedChannels: ['FACEBOOK', 'ZALO', 'EMAIL', 'MESSENGER'],
      maxDailyAdSpend: 5_000_000,
      maxCampaignBudget: 20_000_000,
    },
  });

  const plan = {
    offer: { productName: 'Tri nam Laser P8', primaryGoal: '30 booking', productPrice: 3_000_000 },
    customersTarget: { targetProfile: 'Nu 28-45', targetArea: 'TP.HCM' },
    budget: { monthlyBudget: opts.monthlyBudget ?? 10_000_000 },
    funnel: { stages: [{ name: 'Thu hut' }, { name: 'Dat lich' }] },
  };
  await db.marketingAutopilotProject.create({
    data: {
      id: projectId,
      organizationId: orgId,
      createdById: ownerId,
      name: `Proj ${suffix}`,
      status: 'READY_FOR_APPROVAL',
      productName: 'Tri nam Laser P8',
      productPrice: 3_000_000,
      customerProfile: 'Nu 28-45',
      targetArea: 'TP.HCM',
      monthlyBudget: opts.monthlyBudget ?? 10_000_000,
      primaryGoal: '30 booking',
    },
  });
  await db.marketingAutopilotAnalysis.create({
    data: {
      id: crypto.randomUUID(),
      projectId,
      organizationId: orgId,
      createdById: ownerId,
      summary: 'Analysis P8',
      recommendationJson: { plan, suggestedChannels: opts.channels ?? ['FACEBOOK', 'MESSENGER'] },
    },
  });
  await db.marketingMission.create({
    data: {
      id: missionId,
      organizationId: orgId,
      createdById: ownerId,
      projectId,
      idempotencyKey: `idem-p8-${suffix}`,
      status: 'READY_FOR_APPROVAL',
      currentStep: 'READY_FOR_APPROVAL',
      progressPercent: 100,
      blueprintJson: { version: '1.0', channels: opts.channels ?? ['FACEBOOK', 'MESSENGER'], plan },
      readyAt: new Date(),
    },
  });

  return {
    orgId,
    projectId,
    missionId,
    fpPageId,
    pageExternalId: `pg-p8-${suffix}`,
    ownerUser: { id: ownerId, organizationId: orgId, email: `owner-${suffix}@test.invalid`, name: 'Owner P8', role: 'OWNER' },
    saleUser: { id: saleId, organizationId: orgId, email: `sale-${suffix}@test.invalid`, name: 'Sale P8', role: 'SALE' },
    mktUser: { id: mktId, organizationId: orgId, email: `mkt-${suffix}@test.invalid`, name: 'Marketing P8', role: 'MARKETING' },
    inactiveUser: { id: inactiveId, organizationId: orgId, email: `inactive-${suffix}@test.invalid`, name: 'Inactive P8', role: 'OWNER' },
  };
}

const cases = [
  {
    title: '8.2 Gói chờ duyệt chứa mục tiêu, loại trừ, 3 loại chi phí ước tính, gap và outbound=false',
    input: { productName: 'Tri nam Laser', monthlyBudget: 12_000_000, estimatedRecipients: 100 },
    expected: { outboundActivatedOnCreate: false, allEstimated: true, adsBudget: 12_000_000, hasExclude: true, gapsPresent: true },
    async run() {
      const { buildAutopilotApprovalPackage, marketingAutopilotApprovalPackageSchema } = loadShared();
      const pkg = marketingAutopilotApprovalPackageSchema.parse(
        buildAutopilotApprovalPackage({
          plan: {
            offer: { productName: 'Tri nam Laser', primaryGoal: 'Tăng 40 booking/tháng', productPrice: 3_500_000 },
            customersTarget: { targetProfile: 'Nữ 28-45', targetArea: 'TP.HCM', exclude: ['Khách mới làm 14 ngày'] },
            funnel: { stages: [{ name: 'Thu hút' }, { name: 'Đặt lịch' }] },
            budget: { monthlyBudget: 12_000_000 },
          },
          analysis: { suggestedChannels: ['FACEBOOK', 'ZALO', 'EMAIL'], score: 82 },
          blueprint: { channels: ['FACEBOOK', 'ZALO', 'EMAIL'] },
          assets: [
            { module: 'CONTENT', entityType: 'auto_post', entityId: 'ap-1', status: 'DRAFT', metadataJson: { fanpagePageId: 'pg-999', fanpageName: 'Spa' } },
            { module: 'EMAIL', entityType: 'email_campaign', entityId: 'em-1', status: 'DRAFT' },
          ],
          readiness: { fanpageTarget: { id: 'fp-1', pageId: 'pg-999', pageName: 'Spa' }, hasZaloOa: false, hasVerifiedEmailDomain: false, estimatedRecipients: 100 },
        }),
      );
      return {
        outboundActivatedOnCreate: pkg.outboundActivatedOnCreate,
        allEstimated: pkg.costBreakdown.allEstimated && pkg.costBreakdown.aiCost.isEstimated && pkg.costBreakdown.messagingCost.isEstimated && pkg.costBreakdown.adsCost.isEstimated,
        adsBudget: pkg.costBreakdown.adsCost.monthlyBudgetVnd,
        hasExclude: pkg.audienceTargeting.exclude.some((x) => x.includes('OPTED_OUT')) && pkg.audienceTargeting.exclude.includes('Khách mới làm 14 ngày'),
        gapsPresent: pkg.gaps.some((g) => g.code === 'EMAIL_SEND_UNSUPPORTED') && pkg.gaps.some((g) => g.code === 'MISSING_ZALO_OA'),
      };
    },
  },
  {
    title: '8.2 Đọc tồn kho sản phẩm, lịch trống dịch vụ và Fanpage kết nối thật trên PG16',
    input: { stockQty: 0, upcomingAppointments: 1, connectedFanpage: true },
    expected: { inventoryStatus: 'OUT_OF_STOCK', scheduleStatus: 'AVAILABLE', fanpageName: 'Spa P8 Official' },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated);
      const s = await seedMission(db, 'c2');
      const brId = crypto.randomUUID();
      const empId = crypto.randomUUID();
      const srvId = crypto.randomUUID();
      await db.branch.create({ data: { id: brId, organizationId: s.orgId, name: 'CN Q1' } });
      await db.employee.create({ data: { id: empId, organizationId: s.orgId, branchId: brId, name: 'NV Lan', isActive: true } });
      await db.salesProduct.create({ data: { id: crypto.randomUUID(), organizationId: s.orgId, name: 'Serum Tri nam Laser P8', stockQty: 0, minStockQty: 5, isActive: true } });
      await db.service.create({ data: { id: srvId, organizationId: s.orgId, name: 'Tri nam Laser P8', price: 3_000_000, durationMinutes: 60, isActive: true } });
      await db.appointment.create({ data: { id: crypto.randomUUID(), organizationId: s.orgId, branchId: brId, serviceId: srvId, employeeId: empId, scheduledAt: new Date(Date.now() + 3600_000), status: 'SCHEDULED' } });
      const r = await rt.readinessUtil.inspectMissionReadiness(db, { organizationId: s.orgId, productName: 'Tri nam Laser P8', assets: [] });
      return {
        inventoryStatus: r.capacityCheck.inventory.status,
        scheduleStatus: r.capacityCheck.scheduleAvailability.status,
        fanpageName: r.fanpageTarget?.pageName,
      };
    },
  },
  {
    title: '8.3 Kiểm tra quyền từ DB, chặn AI tự duyệt và khóa snapshot đủ scope/ttl',
    input: { actors: ['SALE', 'AI_OWNER', 'INACTIVE', 'MARKETING_WITH_PERM'] },
    expected: { rejected3: true, approvedVersion: 1, aiAuthorityExpanded: false, ttlHours: 48, valid: true },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated);
      const s = await seedMission(db, 'c3');
      const apId = crypto.randomUUID();
      await db.autoPost.create({
        data: { id: apId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'T', caption: 'C', status: 'DRAFT' },
      });
      await db.marketingMissionAsset.create({
        data: { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apId, status: 'DRAFT', metadataJson: { assetVersion: 1 } },
      });
      await assert.rejects(() => rt.orchestrator.approveAndRun(s.saleUser, s.missionId), (e) => e.status === 403);
      await assert.rejects(() => rt.orchestrator.approveAndRun({ ...s.ownerUser, isAi: true }, s.missionId), (e) => e.status === 403);
      await assert.rejects(() => rt.orchestrator.approveAndRun(s.inactiveUser, s.missionId), (e) => e.status === 403);
      const countBefore = await db.marketingMissionApproval.count({ where: { missionId: s.missionId } });
      const res = await rt.orchestrator.approveAndRun(s.mktUser, s.missionId, { ttlHours: 48 });
      return {
        rejected3: countBefore === 0,
        approvedVersion: res.approvalVersion,
        aiAuthorityExpanded: res.approval.snapshot.authorization.aiAuthorityExpanded,
        ttlHours: res.approval.snapshot.validity.ttlHours,
        valid: res.approvalValidity.valid,
      };
    },
  },
  {
    title: '8.3 Duyệt lặp idempotent và duyệt đồng thời chỉ tạo 1 phiên bản v1',
    input: { duplicateAndParallel: 2 },
    expected: { dupVersion: 1, concVersions: [1, 1], totalApprovals: 1 },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated);
      const s1 = await seedMission(db, 'c4a');
      await rt.orchestrator.approveAndRun(s1.ownerUser, s1.missionId);
      const dup = await rt.orchestrator.approveAndRun(s1.ownerUser, s1.missionId);
      const s2 = await seedMission(db, 'c4b');
      const [a, b] = await Promise.all([
        rt.orchestrator.approveAndRun(s2.ownerUser, s2.missionId),
        rt.orchestrator.approveAndRun(s2.mktUser, s2.missionId),
      ]);
      const count = await db.marketingMissionApproval.count({ where: { missionId: s2.missionId } });
      return { dupVersion: dup.approvalVersion, concVersions: [a.approvalVersion, b.approvalVersion], totalApprovals: count };
    },
  },
  {
    title: '8.3 Sửa nội dung bài AutoPost sau duyệt làm mất hiệu lực đúng tài nguyên đó',
    input: { modifyCaptionAfterApproval: true },
    expected: { result: 'BLOCKED_APPROVAL', publishNowCalls: 0 },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated);
      const s = await seedMission(db, 'c5');
      const apId = crypto.randomUUID();
      await db.autoPost.create({
        data: { id: apId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'T', caption: 'Ban goc', status: 'DRAFT' },
      });
      await db.marketingMissionAsset.create({
        data: { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apId, status: 'DRAFT' },
      });
      const app = await rt.orchestrator.approveAndRun(s.ownerUser, s.missionId);
      await db.autoPost.update({ where: { id: apId }, data: { caption: 'Da sua sau duyet' } });
      const res = await rt.executionEngine.executeApprovedMission({ user: s.ownerUser, missionId: s.missionId, approvalId: app.approval.id });
      return { result: res.actions[0].result, publishNowCalls: rt.calls.publishNow.length };
    },
  },
  {
    title: '8.3 Thay đổi ngân sách hoặc kênh vượt phạm vi vô hiệu hóa toàn bộ gói duyệt',
    input: { budgetChange: 50_000_000, extraChannel: 'ZALO' },
    expected: { budgetStatus: 'SCOPE_INVALIDATED', channelStatus: 'SCOPE_INVALIDATED', dbRunStatus: 'INVALIDATED' },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated);
      const s1 = await seedMission(db, 'c6a');
      const a1 = await rt.orchestrator.approveAndRun(s1.ownerUser, s1.missionId);
      await db.marketingMission.update({
        where: { id: s1.missionId },
        data: { blueprintJson: { ...a1.blueprint, plan: { ...a1.blueprint.plan, budget: { monthlyBudget: 50_000_000 } } } },
      });
      const r1 = await rt.executionEngine.executeApprovedMission({ user: s1.ownerUser, missionId: s1.missionId, approvalId: a1.approval.id });
      const row1 = await db.marketingMissionApproval.findUnique({ where: { id: a1.approval.id } });

      const s2 = await seedMission(db, 'c6b');
      const a2 = await rt.orchestrator.approveAndRun(s2.ownerUser, s2.missionId);
      await db.marketingMission.update({
        where: { id: s2.missionId },
        data: { blueprintJson: { ...a2.blueprint, channels: ['FACEBOOK', 'ZALO'] } },
      });
      const r2 = await rt.executionEngine.executeApprovedMission({ user: s2.ownerUser, missionId: s2.missionId, approvalId: a2.approval.id });
      return { budgetStatus: r1.blockedApprovalStatus, channelStatus: r2.blockedApprovalStatus, dbRunStatus: row1.runStatus };
    },
  },
  {
    title: '8.3 Hết hạn hiệu lực hoặc hạ quyền người duyệt trước thực thi đều bị chặn',
    input: { expired: true, downgradeRoleToSale: true },
    expected: { expiredStatus: 'EXPIRED', permRevokedStatus: 'PERMISSION_REVOKED' },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated);
      const s1 = await seedMission(db, 'c7a');
      const a1 = await rt.orchestrator.approveAndRun(s1.ownerUser, s1.missionId, { ttlHours: 1 });
      await db.marketingMissionApproval.update({
        where: { id: a1.approval.id },
        data: { snapshotJson: { ...a1.approval.snapshot, validity: { ...a1.approval.snapshot.validity, expiresAt: new Date(Date.now() - 60_000).toISOString() } } },
      });
      const r1 = await rt.executionEngine.executeApprovedMission({ user: s1.ownerUser, missionId: s1.missionId, approvalId: a1.approval.id });

      const s2 = await seedMission(db, 'c7b');
      const a2 = await rt.orchestrator.approveAndRun(s2.mktUser, s2.missionId);
      await db.user.update({ where: { id: s2.mktUser.id }, data: { roleId: 'role-sale-c7b' } });
      const r2 = await rt.executionEngine.executeApprovedMission({ user: s2.mktUser, missionId: s2.missionId, approvalId: a2.approval.id });
      return { expiredStatus: r1.blockedApprovalStatus, permRevokedStatus: r2.blockedApprovalStatus };
    },
  },
  {
    title: '8.3 Thu hồi duyệt hủy lịch chờ, chặn v1 và cho phép duyệt lại v2',
    input: { revokeV1: true, reApproveV2: true },
    expected: { revokedVersion: 1, postStatus: 'DRAFT', campStatus: 'PAUSED', flowActive: false, oldV1Blocked: 'REVOKED', v2Version: 2 },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated);
      const s = await seedMission(db, 'c8');
      const apId = crypto.randomUUID();
      const campId = crypto.randomUUID();
      const flowId = crypto.randomUUID();
      await db.autoPost.create({
        data: { id: apId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'T', caption: 'C', status: 'SCHEDULED', scheduledAt: new Date(Date.now() + 3600_000) },
      });
      await db.messagingCampaign.create({ data: { id: campId, organizationId: s.orgId, name: 'C8', channel: 'ZALO', campaignType: 'BROADCAST', status: 'SCHEDULED' } });
      await db.automationFlow.create({ data: { id: flowId, organizationId: s.orgId, name: 'F8', triggerType: 'LEAD_CREATED', isActive: true, isPaused: false } });
      await db.marketingMissionAsset.createMany({
        data: [
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apId, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CAMPAIGN', entityType: 'messaging_campaign', entityId: campId, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'AUTOMATION', entityType: 'automation_flow', entityId: flowId, status: 'DRAFT' },
        ],
      });
      const v1 = await rt.orchestrator.approveAndRun(s.ownerUser, s.missionId);
      const rev = await rt.orchestrator.revokeApproval(s.ownerUser, s.missionId, 'Doi ke hoach');
      const blocked = await rt.executionEngine.executeApprovedMission({ user: s.ownerUser, missionId: s.missionId, approvalId: v1.approval.id });
      const v2 = await rt.orchestrator.approveAndRun(s.mktUser, s.missionId);
      return {
        revokedVersion: rev.revokedVersion,
        postStatus: (await db.autoPost.findUnique({ where: { id: apId } })).status,
        campStatus: (await db.messagingCampaign.findUnique({ where: { id: campId } })).status,
        flowActive: (await db.automationFlow.findUnique({ where: { id: flowId } })).isActive,
        oldV1Blocked: blocked.blockedApprovalStatus,
        v2Version: v2.approvalVersion,
      };
    },
  },
  {
    title: '8.4 Guard môi trường production chặn tự đăng chiến dịch khi chưa bật cờ cho phép',
    input: { nodeEnv: 'production', autoPublishOptIn: false },
    expected: { outcomeStatus: 'BLOCKED', reasonCode: 'PRODUCTION_AUTOPUBLISH_DISABLED', publishCalls: 0, postStatus: 'DRAFT' },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated, { NODE_ENV: 'production' });
      const s = await seedMission(db, 'c9');
      const apId = crypto.randomUUID();
      await db.autoPost.create({
        data: { id: apId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'P9', caption: 'Prod guard', status: 'DRAFT' },
      });
      await db.marketingMissionAsset.create({
        data: { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apId, status: 'DRAFT' },
      });
      const app = await rt.orchestrator.approveAndRun(s.ownerUser, s.missionId);
      const res = await rt.executionEngine.executeApprovedMission({ user: s.ownerUser, missionId: s.missionId, approvalId: app.approval.id });
      return {
        outcomeStatus: res.outcomeSummary.outcomeStatus,
        reasonCode: res.actions[0].reasonCode,
        publishCalls: rt.calls.publishNow.length,
        postStatus: (await db.autoPost.findUnique({ where: { id: apId } })).status,
      };
    },
  },
  {
    title: '8.4 Nối AutoPostService.schedule/publishNow thật, lưu receipt và chống lặp replay',
    input: { immediateAndScheduled: 2, repeats: 2 },
    expected: { nowState: 'COMPLETED', hasProviderReceipt: true, schedState: 'QUEUED', publishCalls: 1, scheduleCalls: 1 },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated, { NODE_ENV: 'test' });
      const s = await seedMission(db, 'c10');
      const apNowId = crypto.randomUUID();
      const apSchedId = crypto.randomUUID();
      await db.autoPost.createMany({
        data: [
          { id: apNowId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'N', caption: 'Now', status: 'DRAFT' },
          { id: apSchedId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'S', caption: 'Sched', status: 'DRAFT', scheduledAt: new Date(Date.now() + 3600_000) },
        ],
      });
      await db.marketingMissionAsset.createMany({
        data: [
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apNowId, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apSchedId, status: 'DRAFT' },
        ],
      });
      const app = await rt.orchestrator.approveAndRun(s.ownerUser, s.missionId);
      const r1 = await rt.executionEngine.executeApprovedMission({ user: s.ownerUser, missionId: s.missionId, approvalId: app.approval.id });
      await rt.executionEngine.executeApprovedMission({ user: s.ownerUser, missionId: s.missionId, approvalId: app.approval.id });
      const nowAct = r1.actions.find((a) => a.entityId === apNowId);
      const schAct = r1.actions.find((a) => a.entityId === apSchedId);
      return {
        nowState: nowAct.executionState,
        hasProviderReceipt: nowAct.receipt.source === 'PROVIDER_RECEIPT' && String(nowAct.receipt.externalReferenceId).startsWith('fb_post_real_'),
        schedState: schAct.executionState,
        publishCalls: rt.calls.publishNow.length,
        scheduleCalls: rt.calls.schedule.length,
      };
    },
  },
  {
    title: '8.4 Chỉ chạy tài nguyên thuộc snapshot đã duyệt và đúng thứ tự phụ thuộc',
    input: { reversedSeedOrder: true, postAddedAfterApproval: true },
    expected: { order: ['chatbot_bot', 'funnel_recommendation', 'automation_flow', 'auto_post'], rogueBlocked: 'BLOCKED_APPROVAL' },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated, { NODE_ENV: 'test' });
      const s = await seedMission(db, 'c11');
      const botId = crypto.randomUUID();
      const fnId = crypto.randomUUID();
      const flowId = crypto.randomUUID();
      const apId = crypto.randomUUID();
      const rogueId = crypto.randomUUID();
      await db.chatbotBot.create({ data: { id: botId, organizationId: s.orgId, botName: 'B11', status: 'DRAFT' } });
      await db.marketingAutopilotFunnelSpec.create({ data: { id: fnId, organizationId: s.orgId, createdById: s.ownerUser.id, prompt: 'F11', result: { a: 1 }, completeSpec: { c: 1 }, status: 'DRAFT' } });
      await db.automationFlow.create({ data: { id: flowId, organizationId: s.orgId, name: 'FL11', triggerType: 'LEAD_CREATED', isActive: false } });
      await db.autoPost.createMany({
        data: [
          { id: apId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'A11', caption: 'OK', status: 'DRAFT' },
          { id: rogueId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'R11', caption: 'Rogue', status: 'DRAFT' },
        ],
      });
      await db.marketingMissionAsset.createMany({
        data: [
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apId, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'AUTOMATION', entityType: 'automation_flow', entityId: flowId, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'FUNNEL', entityType: 'funnel_recommendation', entityId: fnId, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CHATBOT', entityType: 'chatbot_bot', entityId: botId, status: 'DRAFT' },
        ],
      });
      const app = await rt.orchestrator.approveAndRun(s.ownerUser, s.missionId);
      await db.marketingMissionAsset.create({
        data: { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: rogueId, status: 'APPROVED' },
      });
      const r = await rt.executionEngine.executeApprovedMission({ user: s.ownerUser, missionId: s.missionId, approvalId: app.approval.id });
      return {
        order: Array.from(r.actions.map((a) => a.entityType).slice(0, 4)),
        rogueBlocked: r.actions.find((a) => a.entityId === rogueId).result,
      };
    },
  },
  {
    title: '8.4 Bước nền thất bại chặn bước phụ thuộc phía sau với DEPENDENCY_FAILED',
    input: { upstreamBotFails: true },
    expected: { botState: 'UNKNOWN', downstreamResult: 'BLOCKED_DEPENDENCY', downstreamReason: 'DEPENDENCY_FAILED', publishCalls: 0 },
    async run({ db, generated }) {
      const botId = crypto.randomUUID();
      const apId = crypto.randomUUID();
      const rt = loadRuntime(db, generated, { NODE_ENV: 'test' }, { chatbotFailIds: new Set([botId]) });
      const s = await seedMission(db, 'c12');
      await db.chatbotBot.create({ data: { id: botId, organizationId: s.orgId, botName: 'Fail', status: 'DRAFT' } });
      await db.autoPost.create({
        data: { id: apId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'D12', caption: 'Dep', status: 'DRAFT' },
      });
      await db.marketingMissionAsset.createMany({
        data: [
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: apId, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CHATBOT', entityType: 'chatbot_bot', entityId: botId, status: 'DRAFT' },
        ],
      });
      const app = await rt.orchestrator.approveAndRun(s.ownerUser, s.missionId);
      const r = await rt.executionEngine.executeApprovedMission({ user: s.ownerUser, missionId: s.missionId, approvalId: app.approval.id });
      return {
        botState: r.actions[0].executionState,
        downstreamResult: r.actions[1].result,
        downstreamReason: r.actions[1].reasonCode,
        publishCalls: rt.calls.publishNow.length,
      };
    },
  },
  {
    title: '8.4 Phân biệt UNKNOWN (timeout) với FAILED và PARTIAL_FAILURE khi lỗi từng phần',
    input: { timeoutThenPartialPermanent: true },
    expected: { unknownStatus: 'UNKNOWN', timeoutPublishCalls: 1, partialStatus: 'PARTIAL_FAILURE', completed: 1, failed: 1 },
    async run({ db, generated }) {
      const rt1 = loadRuntime(db, generated, { NODE_ENV: 'test' }, { publishFeedError: () => new Error('ETIMEDOUT graph timeout') });
      const s1 = await seedMission(db, 'c13a');
      const ap1 = crypto.randomUUID();
      await db.autoPost.create({ data: { id: ap1, userId: s1.ownerUser.id, organizationId: s1.orgId, fanpageId: s1.fpPageId, fanpagePageId: s1.pageExternalId, postType: 'PROMOTION', topic: 'U', caption: 'U', status: 'DRAFT' } });
      await db.marketingMissionAsset.create({ data: { id: crypto.randomUUID(), organizationId: s1.orgId, missionId: s1.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: ap1, status: 'DRAFT' } });
      const app1 = await rt1.orchestrator.approveAndRun(s1.ownerUser, s1.missionId);
      const ru1 = await rt1.executionEngine.executeApprovedMission({ user: s1.ownerUser, missionId: s1.missionId, approvalId: app1.approval.id });
      await rt1.executionEngine.executeApprovedMission({ user: s1.ownerUser, missionId: s1.missionId, approvalId: app1.approval.id });

      const rt2 = loadRuntime(db, generated, { NODE_ENV: 'test' }, { publishFeedError: () => new Error('PERMANENT invalid post (#100)') });
      const s2 = await seedMission(db, 'c13b');
      const bot2 = crypto.randomUUID();
      const ap2 = crypto.randomUUID();
      await db.chatbotBot.create({ data: { id: bot2, organizationId: s2.orgId, botName: 'B13', status: 'DRAFT' } });
      await db.autoPost.create({ data: { id: ap2, userId: s2.ownerUser.id, organizationId: s2.orgId, fanpageId: s2.fpPageId, fanpagePageId: s2.pageExternalId, postType: 'PROMOTION', topic: 'F', caption: 'F', status: 'DRAFT' } });
      await db.marketingMissionAsset.createMany({
        data: [
          { id: crypto.randomUUID(), organizationId: s2.orgId, missionId: s2.missionId, module: 'CHATBOT', entityType: 'chatbot_bot', entityId: bot2, status: 'DRAFT' },
          { id: crypto.randomUUID(), organizationId: s2.orgId, missionId: s2.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: ap2, status: 'DRAFT' },
        ],
      });
      const app2 = await rt2.orchestrator.approveAndRun(s2.ownerUser, s2.missionId);
      await rt2.origRunApprovedMission(s2.missionId, app2.approval.id);
      const detail2 = await rt2.orchestrator.getMission(s2.orgId, s2.missionId);
      return {
        unknownStatus: ru1.outcomeSummary.outcomeStatus,
        timeoutPublishCalls: rt1.calls.publishNow.length,
        partialStatus: detail2.executionOutcome.outcomeStatus,
        completed: detail2.executionOutcome.completedCount,
        failed: detail2.executionOutcome.failedCount,
      };
    },
  },
  {
    title: '8.4 Dừng bước chưa chạy và không tuyên bố hoàn tác bài/chiến dịch đã gửi',
    input: { publishedCount: 1, runningCampCount: 1, pendingSchedCount: 2 },
    expected: { runStatus: 'STOPPED_PARTIAL', canUndo: false, irreversible: 2, stopped: 2, publishedKept: 'PUBLISHED', runningKept: 'RUNNING', schedStopped: 'CANCELLED', campPaused: 'PAUSED' },
    async run({ db, generated }) {
      const rt = loadRuntime(db, generated, { NODE_ENV: 'test' });
      const s = await seedMission(db, 'c14');
      const pubId = crypto.randomUUID();
      const pendPostId = crypto.randomUUID();
      const runCampId = crypto.randomUUID();
      const pendCampId = crypto.randomUUID();
      await db.autoPost.createMany({
        data: [
          { id: pubId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'Pub', caption: 'Pub', status: 'PUBLISHED', facebookPostId: 'fb_keep_14' },
          { id: pendPostId, userId: s.ownerUser.id, organizationId: s.orgId, fanpageId: s.fpPageId, fanpagePageId: s.pageExternalId, postType: 'PROMOTION', topic: 'Pend', caption: 'Pend', status: 'SCHEDULED', scheduledAt: new Date(Date.now() + 3600_000) },
        ],
      });
      await db.messagingCampaign.createMany({
        data: [
          { id: runCampId, organizationId: s.orgId, name: 'Running', channel: 'ZALO', campaignType: 'BROADCAST', status: 'RUNNING', sentCount: 12 },
          { id: pendCampId, organizationId: s.orgId, name: 'Pending', channel: 'ZALO', campaignType: 'BROADCAST', status: 'SCHEDULED' },
        ],
      });
      await db.marketingMissionAsset.createMany({
        data: [
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: pubId, status: 'EXECUTED' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CONTENT', entityType: 'auto_post', entityId: pendPostId, status: 'QUEUED' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CAMPAIGN', entityType: 'messaging_campaign', entityId: runCampId, status: 'EXECUTED' },
          { id: crypto.randomUUID(), organizationId: s.orgId, missionId: s.missionId, module: 'CAMPAIGN', entityType: 'messaging_campaign', entityId: pendCampId, status: 'QUEUED' },
        ],
      });
      await rt.orchestrator.approveAndRun(s.ownerUser, s.missionId);
      const stopRes = await rt.orchestrator.stopUnexecutedSteps(s.ownerUser, s.missionId, 'Stop incomplete steps');
      return {
        runStatus: stopRes.runStatus,
        canUndo: stopRes.rollbackPolicy.canUndoDispatchedOutbound,
        irreversible: stopRes.alreadyDispatchedIrreversible.length,
        stopped: stopRes.stoppedAssetIds.length,
        publishedKept: (await db.autoPost.findUnique({ where: { id: pubId } })).status,
        runningKept: (await db.messagingCampaign.findUnique({ where: { id: runCampId } })).status,
        schedStopped: (await db.autoPost.findUnique({ where: { id: pendPostId } })).status,
        campPaused: (await db.messagingCampaign.findUnique({ where: { id: pendCampId } })).status,
      };
    },
  },
];

module.exports = cases;
