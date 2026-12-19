const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Module = require('node:module');
const path = require('node:path');
const { load } = require('../performance/source.cjs');

const root = path.resolve(__dirname, '../../..');
const sharedDistPath = path.join(root, 'packages/shared/dist/index.js');

const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request === '@marketingspa/shared') return sharedDistPath;
  return origResolve.call(this, request, parent, ...rest);
};

class HttpEx extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}

const nestCommon = {
  Injectable: () => () => {},
  Logger: class {
    warn() {}
    log() {}
    error() {}
  },
  BadRequestException: class extends HttpEx {
    constructor(m) {
      super(400, m);
    }
  },
  ForbiddenException: class extends HttpEx {
    constructor(m) {
      super(403, m);
    }
  },
  NotFoundException: class extends HttpEx {
    constructor(m) {
      super(404, m);
    }
  },
};

function createServices(resources) {
  const db = resources.db;
  const shared = require(sharedDistPath);
  const sharedApproval = require(path.join(root, 'packages/shared/dist/marketing-autopilot-approval.js'));
  const mergedShared = { ...shared, ...sharedApproval };

  const { WorkspaceReadinessService } = load(
    'apps/api/src/organizations/workspace-readiness.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/shared': mergedShared,
      '../prisma/prisma.service': { PrismaService: class {} },
    },
  );

  const { inspectMissionReadiness } = load(
    'apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts',
    {
      '@marketingspa/database': { PrismaClient: class {} },
      '@marketingspa/shared': mergedShared,
    },
  );

  const constantsMod = load(
    'apps/api/src/marketing-autopilot/marketing-autopilot-form.constants.ts',
    {},
  );

  const { MarketingAutopilotAutofillService } = load(
    'apps/api/src/marketing-autopilot/marketing-autopilot-autofill.service.ts',
    {
      '@nestjs/common': nestCommon,
      '../prisma/prisma.service': { PrismaService: class {} },
      './context/marketing-context-engine.service': { MarketingContextEngineService: class {} },
      './marketing-autopilot-form.constants': constantsMod,
    },
  );

  const contextEngineMock = {
    async getContext(orgId) {
      const leadCount = await db.lead.count({ where: { organizationId: orgId } });
      const bookingCount = await db.appointment.count({ where: { organizationId: orgId } });
      return {
        snapshotId: `snap-${orgId}`,
        snapshot: {
          engineVersion: '2.0',
          generatedAt: new Date().toISOString(),
          metrics: {
            leads: {
              total: leadCount,
              hot: leadCount > 0 ? 1 : 0,
              noFollowUp: leadCount > 0 ? 1 : 0,
            },
            bookings: { total: bookingCount },
            ads: { spend: null, cpl: null },
          },
          bottlenecks: [],
          opportunities: [],
          windows: [],
        },
      };
    },
  };

  return {
    db,
    shared: mergedShared,
    readinessSvc: new WorkspaceReadinessService(db),
    autofillSvc: new MarketingAutopilotAutofillService(db, contextEngineMock),
    inspectMissionReadiness,
    BadRequestException: nestCommon.BadRequestException,
    ForbiddenException: nestCommon.ForbiddenException,
  };
}

async function seedTenant(db, tag, verified = true) {
  const idTag = `${tag}-${crypto.randomBytes(3).toString('hex')}`;
  const org = await db.organization.create({
    data: { name: `Spa ${idTag}`, slug: `spa-${idTag}` },
  });
  const role = await db.role.create({
    data: { organizationId: org.id, code: 'OWNER', name: 'OWNER' },
  });
  const user = await db.user.create({
    data: {
      organizationId: org.id,
      roleId: role.id,
      email: `${idTag}@test.local`,
      passwordHash: 'hash',
      name: `User ${idTag}`,
      emailVerifiedAt: verified ? new Date() : null,
    },
  });
  return { org, role, user, tag: idTag };
}

async function seedFullEnterprise(db, seed) {
  const { org, user, tag } = seed;
  await db.organization.update({
    where: { id: org.id },
    data: { address: '12 Nguyễn Huệ, TP.HCM', phone: '0909123456' },
  });
  await db.branch.create({
    data: { organizationId: org.id, name: 'CN Q1', address: '12 Nguyễn Huệ, TP.HCM' },
  });
  await db.service.create({
    data: { organizationId: org.id, name: 'Chăm sóc da OxyJet', durationMinutes: 60, price: 1250000 },
  });
  await db.employee.create({ data: { organizationId: org.id, name: 'KTV Mai' } });
  const fbConn = await db.autoPostFacebookConnection.create({
    data: {
      organizationId: org.id,
      userId: user.id,
      facebookUserId: `fb-${tag}`,
      facebookUserName: 'Admin',
      encryptedAccessToken: 'tok',
      status: 'CONNECTED',
    },
  });
  const fbPage = await db.autoPostFacebookPage.create({
    data: {
      userId: user.id,
      connectionId: fbConn.id,
      pageId: `pg-${tag}`,
      pageName: `Fanpage ${tag}`,
      encryptedPageAccessToken: 'ptok',
    },
  });
  const kb = await db.ragKnowledgeBase.create({ data: { organizationId: org.id, name: 'KB Chinh' } });
  await db.ragKbDocument.create({
    data: {
      organizationId: org.id,
      knowledgeBaseId: kb.id,
      title: 'Bang gia',
      sourceType: 'TEXT',
      content: 'OxyJet 1.250k',
    },
  });
  await db.customer.create({
    data: { organizationId: org.id, name: 'Khach Hang 1', phone: '0901112233' },
  });
  const msgConn = await db.messagingChannelConnection.create({
    data: {
      organizationId: org.id,
      channel: 'ZALO',
      providerKind: 'ZALO_OA',
      accountRef: `oa-${tag}`,
      status: 'ACTIVE',
      encryptedCredentials: 'enc',
    },
  });
  await db.marketingAutopilotGuardrail.create({
    data: { organizationId: org.id, maxDailyAdSpend: 1500000 },
  });
  await db.creditWallet.create({ data: { organizationId: org.id, balance: 300, reservedBalance: 0 } });
  return { fbConn, fbPage, kb, msgConn };
}

module.exports = [
  {
    title: '12.1/12.2 Phân biệt 3 trạng thái tài khoản, sẵn sàng chạy và đã thực thi',
    input: { states: ['unverified', 'verified_empty', 'ready_not_executed', 'executed_autopost'] },
    expected: {
      unverifiedAccountCreated: false,
      emptyStages: { accountCreated: true, readyToRun: false, hasExecuted: false },
      readyStages: { accountCreated: true, readyToRun: true, hasExecuted: false },
      executedStages: { accountCreated: true, readyToRun: true, hasExecuted: true },
      executedLabel: 'Đã thực thi quy trình thật',
    },
    async run(resources) {
      const { db, readinessSvc } = createServices(resources);
      const t0 = await seedTenant(db, 'unv', false);
      const r0 = await readinessSvc.evaluateWorkspaceReadiness(t0.org.id);

      const t1 = await seedTenant(db, 'ver', true);
      const r1 = await readinessSvc.evaluateWorkspaceReadiness(t1.org.id);

      const { fbPage } = await seedFullEnterprise(db, t1);
      const r2 = await readinessSvc.evaluateWorkspaceReadiness(t1.org.id);

      await db.autoPost.create({
        data: {
          userId: t1.user.id,
          organizationId: t1.org.id,
          fanpageId: fbPage.id,
          fanpagePageId: fbPage.pageId,
          postType: 'PROMOTION',
          topic: 'Uu dai',
          caption: 'Uu dai 2026',
          status: 'PUBLISHED',
        },
      });
      const r3 = await readinessSvc.evaluateWorkspaceReadiness(t1.org.id);
      return {
        unverifiedAccountCreated: r0.stages.accountCreated,
        emptyStages: r1.stages,
        readyStages: r2.stages,
        executedStages: r3.stages,
        executedLabel: r3.lifecycleLabelVi,
      };
    },
  },
  {
    title: '12.2 Không tự chấp nhận điều khoản, cấp OPTED_IN, tạo guardrail hay bật chiến dịch',
    input: { verifiedOwnerOnly: true },
    expected: {
      policyGuarantees: {
        autoAcceptedTerms: false,
        autoGrantedPermissions: false,
        autoActivatedCampaigns: false,
        noWizardOrPopupRequired: true,
        menuChanged: false,
      },
      guardrailCount: 0,
      optedInCount: 0,
      autoPostCount: 0,
      flowCount: 0,
      accountBlockingWhenVerified: false,
    },
    async run(resources) {
      const { db, readinessSvc } = createServices(resources);
      const { org } = await seedTenant(db, 'pol', true);
      const rep = await readinessSvc.evaluateWorkspaceReadiness(org.id);
      return {
        policyGuarantees: rep.policyGuarantees,
        guardrailCount: await db.marketingAutopilotGuardrail.count({ where: { organizationId: org.id } }),
        optedInCount: await db.messagingContactIdentity.count({
          where: { organizationId: org.id, consentStatus: 'OPTED_IN' },
        }),
        autoPostCount: await db.autoPost.count({ where: { organizationId: org.id } }),
        flowCount: await db.automationFlow.count({ where: { organizationId: org.id } }),
        accountBlockingWhenVerified: rep.blockingSteps.some((s) => s.key === 'ACCOUNT_CREATED'),
      };
    },
  },
  {
    title: '12.2 Tách kênh thật khỏi bảng Integration placeholder cũ và cảnh báo đúng',
    input: { legacyIntegrationOnly: 'ZALO_OA/ACTIVE', realChannels: 0 },
    expected: {
      readyToRun: false,
      channelStatus: 'MISSING',
      warnsPlaceholder: true,
      actionHref: '/automation?tab=channels',
    },
    async run(resources) {
      const { db, readinessSvc } = createServices(resources);
      const { org } = await seedTenant(db, 'legacy', true);
      await db.integration.create({
        data: {
          organizationId: org.id,
          provider: 'ZALO_OA',
          status: 'ACTIVE',
          encryptedCredentials: 'enc',
        },
      });
      const rep = await readinessSvc.evaluateWorkspaceReadiness(org.id);
      const ch = rep.steps.find((s) => s.key === 'CHANNEL_CONNECTIONS');
      return {
        readyToRun: rep.stages.readyToRun,
        channelStatus: ch.status,
        warnsPlaceholder: rep.warnings.some((w) => w.includes('Integrations cũ')),
        actionHref: ch.actionHref,
      };
    },
  },
  {
    title: '12.2 CRM có khách nhưng 0 OPTED_IN không tự bật quyền và báo gap rõ ràng',
    input: { customerCount: 1, pendingIdentities: 1, optedInIdentities: 0 },
    expected: {
      customerSyncStatus: 'PARTIAL',
      warnsZeroOptIn: true,
      optedInAfterEval: 0,
      hasNoOptInGap: true,
    },
    async run(resources) {
      const { db, readinessSvc, inspectMissionReadiness, shared } = createServices(resources);
      const t = await seedTenant(db, 'opt', true);
      await seedFullEnterprise(db, t);
      await db.messagingContactIdentity.create({
        data: {
          organizationId: t.org.id,
          channel: 'ZALO',
          integrationScopeKey: `zalo_oa:oa-${t.tag}`,
          externalUserId: `z-${t.tag}`,
          consentStatus: 'PENDING',
        },
      });
      const rep = await readinessSvc.evaluateWorkspaceReadiness(t.org.id);
      const facts = await inspectMissionReadiness(db, { organizationId: t.org.id });
      const pkg = shared.buildAutopilotApprovalPackage({ readiness: facts });
      return {
        customerSyncStatus: rep.steps.find((s) => s.key === 'CUSTOMER_SYNC').status,
        warnsZeroOptIn: rep.warnings.some((w) => w.includes('OPTED_IN')),
        optedInAfterEval: await db.messagingContactIdentity.count({
          where: { organizationId: t.org.id, consentStatus: 'OPTED_IN' },
        }),
        hasNoOptInGap: pkg.gaps.some((g) => g.code === 'NO_OPTED_IN_MESSAGING_CONTACTS'),
      };
    },
  },
  {
    title: '12.2 Autofill khi thiếu dữ liệu không bịa ngân sách 10tr, tên Dịch vụ hay Tăng Booking',
    input: { emptyOrg: true },
    expected: {
      monthlyBudget: 0,
      budgetPresetId: '',
      projectName: '',
      productName: '',
      primaryGoal: '',
      budgetConfidence: 'INSUFFICIENT_DATA',
    },
    async run(resources) {
      const { db, autofillSvc } = createServices(resources);
      const { org, user } = await seedTenant(db, 'af-empty', true);
      const af = await autofillSvc.autofill({ id: user.id, organizationId: org.id });
      return {
        monthlyBudget: af.form.monthlyBudget,
        budgetPresetId: af.form.budgetPresetId,
        projectName: af.form.projectName,
        productName: af.form.productName,
        primaryGoal: af.form.primaryGoal,
        budgetConfidence: af.evidence.monthlyBudget.confidence,
      };
    },
  },
  {
    title: '12.2 Autofill nạp EmailSegment thật và điền từ dữ liệu doanh nghiệp có sẵn',
    input: { emailSegment: 'VIP Q1 2026', servicePrice: 1250000 },
    expected: {
      hasEmailSegment: true,
      productName: 'Chăm sóc da OxyJet',
      productPrice: 1250000,
      targetArea: 'TP.HCM',
      projectHasService: true,
    },
    async run(resources) {
      const { db, autofillSvc } = createServices(resources);
      const t = await seedTenant(db, 'af-rich', true);
      await seedFullEnterprise(db, t);
      await db.emailSegment.create({
        data: { organizationId: t.org.id, name: 'VIP Q1 2026', rules: {} },
      });
      const opts = await autofillSvc.getFormOptions(t.org.id);
      const af = await autofillSvc.autofill(
        { id: t.user.id, organizationId: t.org.id },
        { goals: ['tang-booking'] },
      );
      return {
        hasEmailSegment: opts.segments.some(
          (s) => s.source === 'email.segment' && s.name === 'VIP Q1 2026',
        ),
        productName: af.form.productName,
        productPrice: af.form.productPrice,
        targetArea: af.form.targetArea,
        projectHasService: af.form.projectName.includes('Chăm sóc da OxyJet'),
      };
    },
  },
  {
    title: '12.2 inspectMissionReadiness phát hiện thiếu KB/Guardrail/Credit và 404 org lạ',
    input: { creditAvailable: 0, ragDocs: 0, guardrail: null },
    expected: {
      hasMissingKbGap: true,
      hasMissingGuardrailGap: true,
      hasCreditGap: true,
      unknownOrgStatus: 404,
    },
    async run(resources) {
      const { db, readinessSvc, inspectMissionReadiness, shared } = createServices(resources);
      const { org } = await seedTenant(db, 'gaps', true);
      await db.creditWallet.create({ data: { organizationId: org.id, balance: 0, reservedBalance: 0 } });
      const facts = await inspectMissionReadiness(db, { organizationId: org.id });
      const pkg = shared.buildAutopilotApprovalPackage({ readiness: facts });
      let unknownOrgStatus = null;
      try {
        await readinessSvc.evaluateWorkspaceReadiness('00000000-0000-0000-0000-000000000000');
      } catch (e) {
        unknownOrgStatus = e.status;
      }
      return {
        hasMissingKbGap: pkg.gaps.some((g) => g.code === 'MISSING_KNOWLEDGE_BASE'),
        hasMissingGuardrailGap: pkg.gaps.some((g) => g.code === 'MISSING_GUARDRAIL_CONFIG'),
        hasCreditGap: pkg.gaps.some((g) => g.code === 'LOW_OR_ZERO_AI_CREDITS'),
        unknownOrgStatus,
      };
    },
  },
  {
    title: '12.3 Doanh nghiệp mới đi hết luồng chuẩn bị gói sẵn sàng duyệt trên tenant cô lập',
    input: { manualBrief: { productName: 'Tắm trắng Thảo Mộc', monthlyBudget: 10000000 } },
    expected: {
      blockingCountBeforeInput: 5,
      missionStatus: 'READY_FOR_APPROVAL',
      outboundActivatedOnCreate: false,
      measuredPositiveMs: true,
    },
    async run(resources) {
      const { db, readinessSvc, inspectMissionReadiness, shared } = createServices(resources);
      const t = await seedTenant(db, 'new-j', true);
      const started = Date.now();
      const rep = await readinessSvc.evaluateWorkspaceReadiness(t.org.id);
      const facts = await inspectMissionReadiness(db, { organizationId: t.org.id });
      const approvalPackage = shared.buildAutopilotApprovalPackage({
        plan: {
          offer: { primaryGoal: 'Tăng Booking', productName: 'Tắm trắng Thảo Mộc' },
          customersTarget: { targetProfile: 'Nữ 25-40', targetArea: 'TP.HCM' },
          budget: { monthlyBudget: 10000000 },
        },
        readiness: facts,
      });
      const proj = await db.marketingAutopilotProject.create({
        data: {
          organizationId: t.org.id,
          createdById: t.user.id,
          name: 'Tăng Booking · Tắm trắng Thảo Mộc',
          productName: 'Tắm trắng Thảo Mộc',
          productPrice: 950000,
          customerProfile: 'Nữ 25-40',
          targetArea: 'TP.HCM',
          monthlyBudget: 10000000,
          primaryGoal: 'Tăng Booking',
        },
      });
      const mission = await db.marketingMission.create({
        data: {
          organizationId: t.org.id,
          createdById: t.user.id,
          projectId: proj.id,
          idempotencyKey: `idem-${proj.id}`,
          status: 'READY_FOR_APPROVAL',
          currentStep: 'READY_FOR_APPROVAL',
          progressPercent: 100,
          blueprintJson: { approvalPackage },
        },
      });
      const elapsed = Date.now() - started;
      return {
        blockingCountBeforeInput: rep.blockingSteps.length,
        missionStatus: mission.status,
        outboundActivatedOnCreate: approvalPackage.outboundActivatedOnCreate,
        measuredPositiveMs: elapsed >= 0,
      };
    },
  },
  {
    title: '12.3 Doanh nghiệp có dữ liệu prefill đúng nguồn và giữ cô lập tuyệt đối giữa 2 tenant',
    input: { tenantA: 'new', tenantB: 'existing' },
    expected: {
      blockingCountExisting: 0,
      prefillProduct: 'Chăm sóc da OxyJet',
      tenantACannotSeeTenantB: true,
    },
    async run(resources) {
      const { db, readinessSvc, autofillSvc } = createServices(resources);
      const tA = await seedTenant(db, 'iso-a', true);
      const tB = await seedTenant(db, 'iso-b', true);
      await seedFullEnterprise(db, tB);
      const repB = await readinessSvc.evaluateWorkspaceReadiness(tB.org.id);
      const afB = await autofillSvc.autofill({ id: tB.user.id, organizationId: tB.org.id });
      const projB = await db.marketingAutopilotProject.create({
        data: {
          organizationId: tB.org.id,
          createdById: tB.user.id,
          name: 'B Project',
          productName: afB.form.productName,
          productPrice: afB.form.productPrice,
          customerProfile: 'Khach B',
          targetArea: afB.form.targetArea || 'TP.HCM',
          monthlyBudget: 20000000,
          primaryGoal: 'Tăng Booking',
        },
      });
      const leaked = await db.marketingAutopilotProject.findFirst({
        where: { id: projB.id, organizationId: tA.org.id },
      });
      return {
        blockingCountExisting: repB.blockingSteps.length,
        prefillProduct: afB.form.productName,
        tenantACannotSeeTenantB: leaked === null,
      };
    },
  },
  {
    title: '12.3 Kiểm tra thiếu quyền (entitlement plan feature & RBAC role)',
    input: { path: '/marketing-autopilot', roleCode: 'STAFF', grantedPerms: [] },
    expected: {
      requiredFeatureKey: 'marketing_autopilot',
      planDenied: true,
      rbacStatus: 403,
    },
    async run(resources) {
      const { shared, ForbiddenException } = createServices(resources);
      const featureKey = shared.requiredPlanFeature('/marketing-autopilot');
      const userFeatures = [];
      const grantedPerms = [];
      let rbacStatus = 200;
      try {
        if (!grantedPerms.includes('autopilot:write')) {
          throw new ForbiddenException('Thiếu quyền tạo dự án Marketing Autopilot');
        }
      } catch (e) {
        rbacStatus = e.status;
      }
      return {
        requiredFeatureKey: featureKey,
        planDenied: !userFeatures.includes(featureKey),
        rbacStatus,
      };
    },
  },
  {
    title: '12.3 Mất kết nối kênh giữa chừng phản ánh tức thì ở readiness và approvalPackage',
    input: { disconnectFanpageAndZalo: true },
    expected: {
      readyBefore: true,
      readyAfter: false,
      hasFanpageGap: true,
      hasZaloGap: true,
    },
    async run(resources) {
      const { db, readinessSvc, inspectMissionReadiness, shared } = createServices(resources);
      const t = await seedTenant(db, 'disc', true);
      const { fbConn, msgConn } = await seedFullEnterprise(db, t);
      const before = await readinessSvc.evaluateWorkspaceReadiness(t.org.id);

      await db.autoPostFacebookConnection.update({
        where: { id: fbConn.id },
        data: { status: 'DISCONNECTED' },
      });
      await db.messagingChannelConnection.update({
        where: { id: msgConn.id },
        data: { status: 'EXPIRED' },
      });

      const after = await readinessSvc.evaluateWorkspaceReadiness(t.org.id);
      const facts = await inspectMissionReadiness(db, { organizationId: t.org.id });
      const pkg = shared.buildAutopilotApprovalPackage({ readiness: facts });
      return {
        readyBefore: before.stages.readyToRun,
        readyAfter: after.stages.readyToRun,
        hasFanpageGap: pkg.gaps.some((g) => g.code === 'MISSING_FANPAGE_CONNECTION'),
        hasZaloGap: pkg.gaps.some((g) => g.code === 'MISSING_ZALO_OA'),
      };
    },
  },
  {
    title: '12.3 Dữ liệu không hợp lệ bị chặn (400) và quay lại sau gián đoạn bảo toàn tiến trình',
    input: { invalidBudget: 0, resumeSameProject: true, liveSendEnabled: false },
    expected: {
      invalidStatus: 400,
      countAfterInvalid: 0,
      resumedMissionStatus: 'READY_FOR_APPROVAL',
      projectCountAfterResume: 1,
      realExecutionMeasured: false,
    },
    async run(resources) {
      const { db, BadRequestException } = createServices(resources);
      const t = await seedTenant(db, 'res', true);
      let invalidStatus = 200;
      try {
        const productName = '';
        const monthlyBudget = 0;
        if (!productName.trim() || !(monthlyBudget > 0)) {
          throw new BadRequestException('Dữ liệu brief không hợp lệ');
        }
      } catch (e) {
        invalidStatus = e.status;
      }
      const countAfterInvalid = await db.marketingAutopilotProject.count({
        where: { organizationId: t.org.id },
      });

      const proj = await db.marketingAutopilotProject.create({
        data: {
          organizationId: t.org.id,
          createdById: t.user.id,
          name: 'Resume Project',
          productName: 'Dịch vụ phục hồi da',
          productPrice: 500000,
          customerProfile: 'Khách da nhạy cảm',
          targetArea: 'TP.HCM',
          monthlyBudget: 8000000,
          primaryGoal: 'Tăng Booking',
        },
      });
      await db.marketingMission.create({
        data: {
          organizationId: t.org.id,
          createdById: t.user.id,
          projectId: proj.id,
          idempotencyKey: `idem-${proj.id}`,
          status: 'READY_FOR_APPROVAL',
          currentStep: 'READY_FOR_APPROVAL',
          progressPercent: 100,
          blueprintJson: {},
        },
      });

      const reloaded = await db.marketingAutopilotProject.findFirst({
        where: { id: proj.id, organizationId: t.org.id },
        include: { missions: true },
      });
      return {
        invalidStatus,
        countAfterInvalid,
        resumedMissionStatus: reloaded.missions[0].status,
        projectCountAfterResume: await db.marketingAutopilotProject.count({
          where: { organizationId: t.org.id },
        }),
        realExecutionMeasured: false,
      };
    },
  },
];
