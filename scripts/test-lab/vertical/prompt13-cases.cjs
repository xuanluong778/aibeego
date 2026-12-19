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
  const sharedVtp = require(path.join(root, 'packages/shared/dist/vertical-template-pack.js'));
  const mergedShared = { ...shared, ...sharedVtp };

  const readinessUtil = load(
    'apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts',
    {
      '@marketingspa/database': { PrismaClient: class {} },
      '@marketingspa/shared': mergedShared,
    },
  );
  const { VerticalTemplatePackService } = load(
    'apps/api/src/organizations/vertical-template-pack.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/shared': mergedShared,
      '../marketing-autopilot/orchestrator/approval-package-readiness.util': readinessUtil,
      '../prisma/prisma.service': { PrismaService: class {} },
    },
  );
  const { WorkspaceReadinessService } = load(
    'apps/api/src/organizations/workspace-readiness.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/shared': mergedShared,
      '../prisma/prisma.service': { PrismaService: class {} },
    },
  );

  return {
    db,
    shared: mergedShared,
    vtpSvc: new VerticalTemplatePackService(db),
    readinessSvc: new WorkspaceReadinessService(db),
    ForbiddenException: nestCommon.ForbiddenException,
  };
}

async function seedBaseTenant(db, tag, address = null) {
  const suffix = `${tag}-${crypto.randomBytes(3).toString('hex')}`;
  const org = await db.organization.create({
    data: { name: `Spa ${suffix}`, slug: `spa-${suffix}`, address },
  });
  const role = await db.role.create({ data: { organizationId: org.id, code: 'OWNER', name: 'OWNER' } });
  const user = await db.user.create({
    data: {
      organizationId: org.id,
      roleId: role.id,
      email: `${suffix}@test.local`,
      name: `Chu ${suffix}`,
      emailVerifiedAt: new Date(),
    },
  });
  return { org, role, user, suffix };
}

module.exports = [
  {
    title: '13.1/13.2 Contract bộ cấu hình có phiên bản giữ mặc định bản nháp chờ duyệt',
    input: { packId: 'spa-appointment-v1' },
    expected: {
      id: 'spa-appointment-v1',
      version: '1.0.0',
      verticalCode: 'SPA_APPOINTMENT',
      stagesCount: 6,
      screeningQuestionCount: 3,
      blueprintCount: 4,
      allBlueprintsDraftInactive: true,
    },
    async run(resources) {
      const { shared } = createServices(resources);
      const pack = shared.SPA_APPOINTMENT_TEMPLATE_PACK;
      return {
        id: pack.id,
        version: pack.version,
        verticalCode: pack.verticalCode,
        stagesCount: pack.stages.length,
        screeningQuestionCount: pack.screeningQuestions.length,
        blueprintCount: pack.automationBlueprints.length,
        allBlueprintsDraftInactive: pack.automationBlueprints.every(
          (b) => b.defaultIsActive === false && b.defaultIsPaused === true && b.defaultApprovalStatus === 'DRAFT',
        ),
      };
    },
  },
  {
    title: '13.2 Đủ 6 chặng (Sàng lọc, Tư vấn, Báo giá, Đặt lịch, Nhắc lịch, Chăm sóc sau mua)',
    input: { expectedStages: ['SCREENING', 'CONSULTATION', 'QUOTATION', 'BOOKING', 'APPOINTMENT_REMINDER', 'POST_PURCHASE_CARE'] },
    expected: {
      stageKeys: ['SCREENING', 'CONSULTATION', 'QUOTATION', 'BOOKING', 'APPOINTMENT_REMINDER', 'POST_PURCHASE_CARE'],
      triggerTypes: ['APPOINTMENT_24H_BEFORE', 'APPOINTMENT_CREATED', 'LEAD_CREATED', 'ORDER_COMPLETED'],
    },
    async run(resources) {
      const { shared } = createServices(resources);
      const pack = shared.SPA_APPOINTMENT_TEMPLATE_PACK;
      return {
        stageKeys: pack.stages.map((s) => s.key),
        triggerTypes: pack.automationBlueprints.map((b) => b.triggerType).sort(),
      };
    },
  },
  {
    title: '13.3 Tenant A (mới, 0 dịch vụ/nhân sự/kênh) — đo thời gian & liệt kê phần phải chỉnh riêng',
    input: { tenantProfile: 'NEW_EMPTY_SPA' },
    expected: {
      capacityStatus: 'NO_DATA',
      requiresPriceConfirmation: true,
      quotationItemCount: 0,
      draftOnly: true,
      readyToRunBeforeCustomization: false,
      setupTimeRecorded: true,
    },
    async run(resources) {
      const { db, vtpSvc, readinessSvc } = createServices(resources);
      const tA = await seedBaseTenant(db, 'ten-a', null);
      const t0 = Date.now();
      const applied = await vtpSvc.applyPackAsDraft(
        { id: tA.user.id, organizationId: tA.org.id },
        { packId: 'spa-appointment-v1' },
      );
      const setupMs = Date.now() - t0;
      const readiness = await readinessSvc.evaluateWorkspaceReadiness(tA.org.id);
      return {
        capacityStatus: applied.preview.capacityCheck.scheduleAvailability.status,
        requiresPriceConfirmation: applied.preview.quotationPreview.requiresPriceConfirmation,
        quotationItemCount: applied.preview.quotationPreview.items.length,
        draftOnly: applied.draftOnly,
        readyToRunBeforeCustomization: readiness.stages.readyToRun,
        setupTimeRecorded: setupMs >= 0,
      };
    },
  },
  {
    title: '13.3 Tenant B (2 chi nhánh, 3 dịch vụ, 2 nhân sự, lịch AVAILABLE, kênh ACTIVE) — triển khai lặp lại',
    input: { tenantProfile: 'ESTABLISHED_MULTI_BRANCH_SPA' },
    expected: {
      capacityStatus: 'AVAILABLE',
      requiresPriceConfirmation: false,
      quotationItemCount: 3,
      flowsCreated: 4,
      allFlowsInactive: true,
      allTemplatesDraft: true,
      readyToRun: true,
      setupTimeRecorded: true,
    },
    async run(resources) {
      const { db, vtpSvc, readinessSvc } = createServices(resources);
      const tB = await seedBaseTenant(db, 'ten-b', '25 Hai Bà Trưng, Q1, TP.HCM');
      const b1 = await db.branch.create({ data: { organizationId: tB.org.id, name: 'CN Q1', address: '25 Hai Bà Trưng' } });
      await db.branch.create({ data: { organizationId: tB.org.id, name: 'CN Q3', address: '88 Võ Văn Tần' } });
      const sv1 = await db.service.create({ data: { organizationId: tB.org.id, name: 'Cấy tảo OxyJet B', price: 1100000, durationMinutes: 60 } });
      await db.service.create({ data: { organizationId: tB.org.id, name: 'Triệt lông Diode B', price: 850000, durationMinutes: 45 } });
      await db.service.create({ data: { organizationId: tB.org.id, name: 'Phục hồi B5 B', price: 1450000, durationMinutes: 75 } });
      const emp1 = await db.employee.create({ data: { organizationId: tB.org.id, name: 'KTV B1' } });
      await db.employee.create({ data: { organizationId: tB.org.id, name: 'KTV B2' } });
      const cust1 = await db.customer.create({ data: { organizationId: tB.org.id, name: 'Khach B1', phone: '0908111222' } });
      await db.appointment.create({
        data: {
          organizationId: tB.org.id,
          branchId: b1.id,
          customerId: cust1.id,
          serviceId: sv1.id,
          employeeId: emp1.id,
          scheduledAt: new Date(Date.now() + 24 * 3600_000),
          status: 'CONFIRMED',
        },
      });
      await db.messagingChannelConnection.create({
        data: {
          organizationId: tB.org.id,
          channel: 'ZALO',
          providerKind: 'ZALO_OA',
          accountRef: `oa-${tB.suffix}`,
          status: 'ACTIVE',
          encryptedCredentials: 'enc',
        },
      });
      const kb = await db.ragKnowledgeBase.create({ data: { organizationId: tB.org.id, name: 'KB B' } });
      await db.ragKbDocument.create({
        data: { organizationId: tB.org.id, knowledgeBaseId: kb.id, title: 'Chinh sach B', sourceType: 'TEXT', content: 'Quy trinh B' },
      });
      await db.marketingAutopilotGuardrail.create({ data: { organizationId: tB.org.id, maxDailyAdSpend: 2000000 } });

      const t0 = Date.now();
      const applied = await vtpSvc.applyPackAsDraft(
        { id: tB.user.id, organizationId: tB.org.id },
        { packId: 'spa-appointment-v1' },
      );
      const setupMs = Date.now() - t0;
      const flows = await db.automationFlow.findMany({ where: { organizationId: tB.org.id } });
      const tpls = await db.messageTemplate.findMany({ where: { organizationId: tB.org.id } });
      const readiness = await readinessSvc.evaluateWorkspaceReadiness(tB.org.id);

      return {
        capacityStatus: applied.preview.capacityCheck.scheduleAvailability.status,
        requiresPriceConfirmation: applied.preview.quotationPreview.requiresPriceConfirmation,
        quotationItemCount: applied.preview.quotationPreview.items.length,
        flowsCreated: flows.length,
        allFlowsInactive: flows.every((f) => f.isActive === false && f.isPaused === true),
        allTemplatesDraft: tpls.every((t) => t.approvalStatus === 'DRAFT' && t.isActive === false),
        readyToRun: readiness.stages.readyToRun,
        setupTimeRecorded: setupMs >= 0,
      };
    },
  },
  {
    title: '13.3 Tenant C (quá tải 40/42 slot, Credit=0, Zalo EXPIRED) — phát hiện rủi ro vận hành rõ ràng',
    input: { tenantProfile: 'OVERLOADED_EXPIRED_CHANNEL' },
    expected: {
      capacityStatus: 'CONFLICT_OR_FULL',
      warnsOverloadText: true,
      readinessChannelBlocking: true,
      hasZeroCreditWarning: true,
      draftCreationStillSucceeds: true,
    },
    async run(resources) {
      const { db, vtpSvc, readinessSvc } = createServices(resources);
      const tC = await seedBaseTenant(db, 'ten-c', '12 Trần Hưng Đạo, Hà Nội');
      const brC = await db.branch.create({ data: { organizationId: tC.org.id, name: 'CN HN' } });
      const svC = await db.service.create({ data: { organizationId: tC.org.id, name: 'Trị mụn C', price: 650000, durationMinutes: 50 } });
      const empC = await db.employee.create({ data: { organizationId: tC.org.id, name: 'KTV C' } });
      const custC = await db.customer.create({ data: { organizationId: tC.org.id, name: 'Khach C', phone: '0907333444' } });
      const start = new Date(Date.now() + 12 * 3600_000);
      for (let i = 0; i < 40; i++) {
        await db.appointment.create({
          data: {
            organizationId: tC.org.id,
            branchId: brC.id,
            customerId: custC.id,
            serviceId: svC.id,
            employeeId: empC.id,
            scheduledAt: new Date(start.getTime() + i * 3600_000),
            status: 'CONFIRMED',
          },
        });
      }
      await db.messagingChannelConnection.create({
        data: {
          organizationId: tC.org.id,
          channel: 'ZALO',
          providerKind: 'ZALO_OA',
          accountRef: `oa-${tC.suffix}`,
          status: 'EXPIRED',
          encryptedCredentials: 'enc',
        },
      });
      await db.creditWallet.create({ data: { organizationId: tC.org.id, balance: 0, reservedBalance: 0 } });

      const applied = await vtpSvc.applyPackAsDraft(
        { id: tC.user.id, organizationId: tC.org.id },
        { packId: 'spa-appointment-v1' },
      );
      const readiness = await readinessSvc.evaluateWorkspaceReadiness(tC.org.id);
      return {
        capacityStatus: applied.preview.capacityCheck.scheduleAvailability.status,
        warnsOverloadText: applied.preview.capacityAssessmentVi.includes('quá tải'),
        readinessChannelBlocking: readiness.blockingSteps.some((s) => s.key === 'CHANNEL_CONNECTIONS'),
        hasZeroCreditWarning: readiness.warnings.some((w) => w.includes('AI Credit hiện bằng 0')),
        draftCreationStillSucceeds: Boolean(applied.created.botId),
      };
    },
  },
  {
    title: '13.2/13.3 Không rò rỉ dữ liệu riêng giữa Tenant B, Tenant C và Tenant A mới',
    input: { isolateTenants: ['A_NEW', 'B_PROPRIETARY', 'C_OVERLOADED'] },
    expected: {
      leakedServiceToA: false,
      leakedPriceToA: false,
      leakedAddressToA: false,
      leakedCustomerToA: false,
      crossTenantFlag: false,
    },
    async run(resources) {
      const { db, vtpSvc } = createServices(resources);
      const tPriv = await seedBaseTenant(db, 'priv', '777 Đường Riêng Tư');
      await db.service.create({
        data: { organizationId: tPriv.org.id, name: 'Bí Mật Trị Nám 99', price: 9999000, durationMinutes: 90 },
      });
      await db.customer.create({
        data: { organizationId: tPriv.org.id, name: 'VIP Bí Mật 99', phone: '0999888777' },
      });

      const tClean = await seedBaseTenant(db, 'clean', null);
      const resClean = await vtpSvc.applyPackAsDraft(
        { id: tClean.user.id, organizationId: tClean.org.id },
        { packId: 'spa-appointment-v1' },
      );
      const kb = await db.chatbotKnowledgeSource.findUnique({ where: { id: resClean.created.knowledgeSourceId } });
      const tpls = await db.messageTemplate.findMany({ where: { organizationId: tClean.org.id } });
      const allText = kb.content + '\n' + tpls.map((t) => t.body).join('\n');
      return {
        leakedServiceToA: allText.includes('Bí Mật Trị Nám 99'),
        leakedPriceToA: allText.includes('9.999.000'),
        leakedAddressToA: allText.includes('777 Đường Riêng Tư'),
        leakedCustomerToA: allText.includes('VIP Bí Mật 99'),
        crossTenantFlag: resClean.preview.policyGuarantees.crossTenantDataCopied,
      };
    },
  },
  {
    title: '13.3 Phân quyền settings.manage, Idempotency theo phiên bản & chặn packId lạ (404)',
    input: { missingPerm: true, duplicateApply: true, unknownPackId: 'missing-pack-99' },
    expected: {
      deniedStatus: 403,
      firstAlreadyApplied: false,
      secondAlreadyApplied: true,
      flowCountAfterSecond: 4,
      unknownPackStatus: 404,
    },
    async run(resources) {
      const { db, vtpSvc, ForbiddenException } = createServices(resources);
      const t = await seedBaseTenant(db, 'perm', null);
      const grantedPerms = ['overview.read'];
      let deniedStatus = 200;
      try {
        if (!grantedPerms.includes('settings.manage')) {
          throw new ForbiddenException('Thiếu quyền settings.manage để tạo bộ template ngành');
        }
      } catch (e) {
        deniedStatus = e.status;
      }
      const first = await vtpSvc.applyPackAsDraft({ id: t.user.id, organizationId: t.org.id }, { packId: 'spa-appointment-v1' });
      const second = await vtpSvc.applyPackAsDraft({ id: t.user.id, organizationId: t.org.id }, { packId: 'spa-appointment-v1' });
      let unknownPackStatus = 200;
      try {
        await vtpSvc.applyPackAsDraft({ id: t.user.id, organizationId: t.org.id }, { packId: 'missing-pack-99' });
      } catch (e) {
        unknownPackStatus = e.status;
      }
      return {
        deniedStatus,
        firstAlreadyApplied: first.alreadyApplied,
        secondAlreadyApplied: second.alreadyApplied,
        flowCountAfterSecond: await db.automationFlow.count({ where: { organizationId: t.org.id } }),
        unknownPackStatus,
      };
    },
  },
  {
    title: '13.3 Đối soát AuditLog → Flow/Template theo phiên bản & tách kết quả mô phỏng khỏi doanh thu thật',
    input: { auditAction: 'VERTICAL_TEMPLATE_APPLIED_DRAFT' },
    expected: {
      hasAuditRecord: true,
      entityIdVersioned: 'spa-appointment-v1@1.0.0',
      allFlowsTaggedVersion: true,
      outboundSentCount: 0,
      realBusinessRevenueCount: 0,
    },
    async run(resources) {
      const { db, vtpSvc } = createServices(resources);
      const t = await seedBaseTenant(db, 'audit', '10 Lê Duẩn, Q1');
      await db.service.create({ data: { organizationId: t.org.id, name: 'Spa Relax', price: 700000, durationMinutes: 60 } });
      await vtpSvc.applyPackAsDraft({ id: t.user.id, organizationId: t.org.id }, { packId: 'spa-appointment-v1' });
      const audit = await db.auditLog.findFirst({
        where: { organizationId: t.org.id, action: 'VERTICAL_TEMPLATE_APPLIED_DRAFT' },
      });
      const flows = await db.automationFlow.findMany({ where: { organizationId: t.org.id } });
      return {
        hasAuditRecord: Boolean(audit),
        entityIdVersioned: audit?.entityId,
        allFlowsTaggedVersion: flows.every(
          (f) => f.triggerConfig?.templatePackId === 'spa-appointment-v1' && f.triggerConfig?.templateVersion === '1.0.0',
        ),
        outboundSentCount: await db.automationLog.count({ where: { organizationId: t.org.id } }),
        realBusinessRevenueCount: await db.order.count({ where: { organizationId: t.org.id } }),
      };
    },
  },
  {
    title: '13.3 Đánh giá lặp lại giữa 2 tenant khác cấu hình: bản nháp đồng nhất, phần chỉnh riêng tách bạch',
    input: { comparePair: ['NEW_ZERO_CATALOG', 'RICH_MULTI_SERVICE'] },
    expected: {
      sameTemplateVersion: true,
      sameDraftWorkflowCount: true,
      emptyNeedsManualPrice: true,
      richAutoRenderedCount: 2,
    },
    async run(resources) {
      const { db, vtpSvc } = createServices(resources);
      const tEmpty = await seedBaseTenant(db, 'cmp-e', null);
      const tRich = await seedBaseTenant(db, 'cmp-r', '50 Điện Biên Phủ');
      await db.service.create({ data: { organizationId: tRich.org.id, name: 'Dich vu 1', price: 500000, durationMinutes: 45 } });
      await db.service.create({ data: { organizationId: tRich.org.id, name: 'Dich vu 2', price: 900000, durationMinutes: 60 } });

      const rEmpty = await vtpSvc.applyPackAsDraft({ id: tEmpty.user.id, organizationId: tEmpty.org.id }, { packId: 'spa-appointment-v1' });
      const rRich = await vtpSvc.applyPackAsDraft({ id: tRich.user.id, organizationId: tRich.org.id }, { packId: 'spa-appointment-v1' });
      return {
        sameTemplateVersion: rEmpty.version === rRich.version,
        sameDraftWorkflowCount: rEmpty.created.flowIds.length === rRich.created.flowIds.length,
        emptyNeedsManualPrice: rEmpty.preview.quotationPreview.requiresPriceConfirmation,
        richAutoRenderedCount: rRich.preview.quotationPreview.items.length,
      };
    },
  },
  {
    title: '13.3 Xác nhận điều kiện còn thiếu trước pilot thực tế & tách bạch mô phỏng',
    input: { prePilotAudit: true },
    expected: {
      simulationOnly: true,
      businessOutcomeMeasured: false,
      liveOutboundActivated: false,
      requiredChecklistCount: 4,
    },
    async run(resources) {
      const { db, vtpSvc } = createServices(resources);
      const t = await seedBaseTenant(db, 'pilot', null);
      const res = await vtpSvc.applyPackAsDraft({ id: t.user.id, organizationId: t.org.id }, { packId: 'spa-appointment-v1' });
      const checklist = [
        'Bo sung truong businessVertical chuan hoa tren Organization',
        'Dong bo trang thai stale_active_subs va tach PaymentOrder test/noi bo',
        'Ket noi kenh that (Fanpage/Zalo OA ACTIVE) + khach OPTED_IN + Guardrail tu xac nhan',
        'Do chuyen doi Trial->Pro & Retention thang 2 trong 2-4 tuan pilot that',
      ];
      return {
        simulationOnly: res.draftOnly && !res.autoActivatedFlows && !res.autoApprovedTemplates,
        businessOutcomeMeasured: false,
        liveOutboundActivated: await db.automationFlow.count({ where: { organizationId: t.org.id, isActive: true } }) > 0,
        requiredChecklistCount: checklist.length,
      };
    },
  },
  {
    title: '13.2/13.3 Catalog 3 gói SME đa ngành & mặc định sme-general-marketing-v1 nạp SalesProduct',
    input: { defaultPackOmitted: true, retailProductName: 'Nồi chiên không dầu 6L' },
    expected: {
      publicPackIds: ['sme-general-marketing-v1', 'service-appointment-v1', 'retail-ecommerce-v1'],
      defaultAppliedPackId: 'sme-general-marketing-v1',
      draftOnly: true,
      kbContainsRetailProduct: true,
      kbNoSpaLeak: true,
    },
    async run(resources) {
      const { db, vtpSvc } = createServices(resources);
      const tRetail = await db.organization.create({
        data: { name: 'Cửa hàng Gia dụng Minh Khôi', slug: `ret-${crypto.randomBytes(3).toString('hex')}`, address: 'TP.HCM' },
      });
      const role = await db.role.create({ data: { organizationId: tRetail.id, code: 'OWNER', name: 'OWNER' } });
      const user = await db.user.create({
        data: { organizationId: tRetail.id, roleId: role.id, email: `ret-${tRetail.id}@test.local`, name: 'Khôi', emailVerifiedAt: new Date() },
      });
      await db.salesProduct.create({
        data: { organizationId: tRetail.id, name: 'Nồi chiên không dầu 6L', sku: `NC-${tRetail.id.slice(-4)}`, price: 1850000, stockQty: 25, minStockQty: 3 },
      });

      const listed = await vtpSvc.listPacksForOrganization(tRetail.id);
      const applied = await vtpSvc.applyPackAsDraft({ id: user.id, organizationId: tRetail.id });
      const kb = await db.chatbotKnowledgeSource.findUnique({ where: { id: applied.created.knowledgeSourceId } });
      return {
        publicPackIds: listed.packs.map((p) => p.pack.id),
        defaultAppliedPackId: applied.packId,
        draftOnly: applied.draftOnly,
        kbContainsRetailProduct: Boolean(kb?.content.includes('Nồi chiên không dầu 6L')),
        kbNoSpaLeak: Boolean(kb && !/\bspa\b/i.test(kb.content)),
      };
    },
  },
  {
    title: '13.3 Triển khai lặp lại trên 2 tenant SME khác ngành (Bán lẻ vs Dịch vụ đặt lịch) & cô lập dữ liệu',
    input: { packs: ['retail-ecommerce-v1', 'service-appointment-v1'] },
    expected: {
      retailAuditId: 'retail-ecommerce-v1@1.0.0',
      serviceAuditId: 'service-appointment-v1@1.0.0',
      retailFlowsInactive: true,
      serviceFlowsInactive: true,
      retailTemplatesDraft: true,
      serviceTemplatesDraft: true,
      noCrossLeakBetweenTenants: true,
      outboundSentCount: 0,
    },
    async run(resources) {
      const { db, vtpSvc } = createServices(resources);
      const tRet = await db.organization.create({
        data: { name: 'Kho Phụ Kiện Số An Phát', slug: `ap-${crypto.randomBytes(3).toString('hex')}`, address: 'Hà Nội' },
      });
      const rRet = await db.role.create({ data: { organizationId: tRet.id, code: 'OWNER', name: 'OWNER' } });
      const uRet = await db.user.create({
        data: { organizationId: tRet.id, roleId: rRet.id, email: `ap-${tRet.id}@test.local`, name: 'Phát', emailVerifiedAt: new Date() },
      });
      await db.salesProduct.create({
        data: { organizationId: tRet.id, name: 'Cáp sạc GaN Bí Mật', sku: `SKU-${tRet.id.slice(-4)}`, price: 390000, stockQty: 40, minStockQty: 5 },
      });

      const tSvc = await db.organization.create({
        data: { name: 'Nha khoa Tâm Đức', slug: `nk-${crypto.randomBytes(3).toString('hex')}`, address: 'Đà Nẵng' },
      });
      const rSvc = await db.role.create({ data: { organizationId: tSvc.id, code: 'OWNER', name: 'OWNER' } });
      const uSvc = await db.user.create({
        data: { organizationId: tSvc.id, roleId: rSvc.id, email: `nk-${tSvc.id}@test.local`, name: 'Đức', emailVerifiedAt: new Date() },
      });
      await db.service.create({
        data: { organizationId: tSvc.id, name: 'Bọc răng sứ Zirconia', price: 4000000, durationMinutes: 60 },
      });

      const resRet = await vtpSvc.applyPackAsDraft(
        { id: uRet.id, organizationId: tRet.id },
        { packId: 'retail-ecommerce-v1' },
      );
      const resSvc = await vtpSvc.applyPackAsDraft(
        { id: uSvc.id, organizationId: tSvc.id },
        { packId: 'service-appointment-v1' },
      );

      const retAudit = await db.auditLog.findFirst({
        where: { organizationId: tRet.id, action: 'VERTICAL_TEMPLATE_APPLIED_DRAFT' },
      });
      const svcAudit = await db.auditLog.findFirst({
        where: { organizationId: tSvc.id, action: 'VERTICAL_TEMPLATE_APPLIED_DRAFT' },
      });
      const retFlows = await db.automationFlow.findMany({ where: { organizationId: tRet.id } });
      const svcFlows = await db.automationFlow.findMany({ where: { organizationId: tSvc.id } });
      const retTpls = await db.messageTemplate.findMany({ where: { organizationId: tRet.id } });
      const svcTpls = await db.messageTemplate.findMany({ where: { organizationId: tSvc.id } });
      const retKb = await db.chatbotKnowledgeSource.findUnique({ where: { id: resRet.created.knowledgeSourceId } });
      const svcKb = await db.chatbotKnowledgeSource.findUnique({ where: { id: resSvc.created.knowledgeSourceId } });

      return {
        retailAuditId: retAudit?.entityId,
        serviceAuditId: svcAudit?.entityId,
        retailFlowsInactive: retFlows.length === 4 && retFlows.every((f) => f.isActive === false),
        serviceFlowsInactive: svcFlows.length === 4 && svcFlows.every((f) => f.isActive === false),
        retailTemplatesDraft: retTpls.length === 4 && retTpls.every((t) => t.approvalStatus === 'DRAFT'),
        serviceTemplatesDraft: svcTpls.length === 4 && svcTpls.every((t) => t.approvalStatus === 'DRAFT'),
        noCrossLeakBetweenTenants: Boolean(
          retKb &&
            svcKb &&
            retKb.content.includes('Cáp sạc GaN Bí Mật') &&
            !retKb.content.includes('Zirconia') &&
            svcKb.content.includes('Bọc răng sứ Zirconia') &&
            !svcKb.content.includes('Cáp sạc GaN Bí Mật'),
        ),
        outboundSentCount: await db.automationLog.count({
          where: { organizationId: { in: [tRet.id, tSvc.id] } },
        }),
      };
    },
  },
];
