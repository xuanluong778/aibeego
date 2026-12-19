const crypto = require('node:crypto');
const path = require('node:path');
const { load } = require('../performance/source.cjs');

const sharedDistPath = path.resolve(__dirname, '../../../packages/shared/dist/index.js');
const shared = require(sharedDistPath);

class HttpEx extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}

const nestCommon = {
  Injectable: () => () => {},
  Optional: () => () => {},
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
  const tenantSvc = {
    async assertAdCampaign(orgId, id) {
      if (!id) return;
      const r = await db.adCampaign.findFirst({ where: { id, organizationId: orgId } });
      if (!r) throw new nestCommon.NotFoundException('Campaign không thuộc tổ chức');
    },
    async assertAdSet(orgId, id) {
      if (!id) return;
      const r = await db.adSet.findFirst({ where: { id, organizationId: orgId } });
      if (!r) throw new nestCommon.NotFoundException('AdSet không thuộc tổ chức');
    },
    async assertAdCreative(orgId, id) {
      if (!id) return;
      const r = await db.adCreative.findFirst({ where: { id, organizationId: orgId } });
      if (!r) throw new nestCommon.NotFoundException('AdCreative không thuộc tổ chức');
    },
  };

  const contractMod = load(
    'apps/api/src/finance/reporting-contract.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const contractSvc = new contractMod.ReportingContractService(db);

  const srcAttrMod = load(
    'apps/api/src/attribution/source-attribution.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': { Prisma: resources.generated.Prisma },
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../audit/audit.service': { AuditService: class {} },
      '../common/services/tenant-ownership.service': { TenantOwnershipService: class {} },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const srcAttrSvc = new srcAttrMod.SourceAttributionService(db, tenantSvc, { async log() {} });

  const attrMod = load(
    'apps/api/src/attribution/attribution.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': {
        Prisma: resources.generated.Prisma,
        AdPlatform: resources.generated.AdPlatform,
        MarketingFunnelEventType: resources.generated.MarketingFunnelEventType,
        OfflineConversionProvider: resources.generated.OfflineConversionProvider,
        OfflineConversionStatus: resources.generated.OfflineConversionStatus,
        PaymentStatus: resources.generated.PaymentStatus,
      },
      '../prisma/prisma.service': { PrismaService: class {} },
      '../common/services/tenant-ownership.service': { TenantOwnershipService: class {} },
      './dto/attribution.dto': {},
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const attrSvc = new attrMod.AttributionService(db, tenantSvc);

  const dbStub = { ...resources.generated, resolveCustomerIdentityContract: () => ({}) };
  const finMod = load(
    'apps/api/src/finance/finance.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': dbStub,
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../common/services/tenant-ownership.service': { TenantOwnershipService: class {} },
      '../attribution/attribution-hooks.service': { AttributionHooksService: class {} },
      '../audit/audit.service': { AuditService: class {} },
      '../crm/pipeline.service': { PipelineService: class {} },
      '../events/events.gateway': { EventsGateway: class {} },
      '../common/services/tenant-kpi-cache.service': { TenantKpiCacheService: class {} },
      '../automation/quote-followup.service': { QuoteFollowUpService: class {} },
      '../automation/post-purchase-care.service': { PostPurchaseCareService: class {} },
      './dto/finance.dto': {},
      '../common/utils/pagination.util': { buildPaginatedResult: () => ({}), getPaginationParams: () => ({}) },
      '../common/utils/date-range.util': { resolveDateRange: () => ({}) },
      '../common/utils/status-transitions.util': { assertPaymentRefundable: () => {}, orderStatusFromPaid: () => 'PAID' },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const finSvc = new finMod.FinanceService(db, {}, {}, {}, {}, {});

  const costBasisMod = load(
    'apps/api/src/sales/sales-cost-basis.util.ts',
    { '@marketingspa/database': resources.generated },
    {},
  );
  const invMod = load(
    'apps/api/src/sales/inventory.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': resources.generated,
      '@marketingspa/shared': shared,
      './sales-cost-basis.util': costBasisMod,
      './sales-document-code.service': { SalesDocumentCodeService: class {}, SALES_DOC_TYPES: {} },
      '../prisma/prisma.service': { PrismaService: class {} },
      '../audit/audit.service': { AuditService: class {} },
      '../common/dto/pagination.dto': { PaginationDto: class {} },
      '../common/services/tenant-kpi-cache.service': { TenantKpiCacheService: class {} },
      '../common/utils/pagination.util': { buildPaginatedResult: () => ({}), getPaginationParams: () => ({}) },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const invSvc = new invMod.InventoryService(db);

  const salesRepMod = load(
    'apps/api/src/sales/reports.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': resources.generated,
      '@marketingspa/shared': shared,
      './sales-cost-basis.util': costBasisMod,
      './sales-report-cogs.util': load('apps/api/src/sales/sales-report-cogs.util.ts', { '@marketingspa/database': resources.generated }, {}),
      '../prisma/prisma.service': { PrismaService: class {} },
      './inventory.service': invMod,
      '../common/services/tenant-kpi-cache.service': { TenantKpiCacheService: class {} },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const salesRepSvc = new salesRepMod.SalesReportsService(db, invSvc);

  const attrDashMod = load(
    'apps/api/src/attribution/attribution-dashboard.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': resources.generated,
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      './dto/attribution.dto': {},
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const attrDashSvc = new attrDashMod.AttributionDashboardService(db);

  const mktMod = load(
    'apps/api/src/marketing/marketing.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': resources.generated,
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../common/services/tenant-ownership.service': { TenantOwnershipService: class {} },
      './dto/lead-source.dto': {},
      './dto/ad-campaign.dto': {},
      '../common/utils/pagination.util': { buildPaginatedResult: () => ({}), getPaginationParams: () => ({}) },
      '../common/utils/platform-lead-source.util': load('apps/api/src/common/utils/platform-lead-source.util.ts', { '@marketingspa/database': resources.generated }, {}),
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const mktSvc = new mktMod.MarketingService(db, tenantSvc);

  const leadsMod = load(
    'apps/api/src/leads/leads.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': { ...resources.generated, backfillLeadCustomerId: async () => {} },
      '@marketingspa/shared': { ...shared, CUSTOMER_SOURCE: { LEAD_FORM: 'LEAD_FORM' } },
      '../prisma/prisma.service': { PrismaService: class {} },
      '../audit/audit.service': { AuditService: class {} },
      '../common/services/tenant-ownership.service': { TenantOwnershipService: class {} },
      '../attribution/attribution.service': attrMod,
      '../attribution/attribution-hooks.service': { AttributionHooksService: class {} },
      '../crm/pipeline.service': { PipelineService: class {} },
      '../crm/lead-assignment.service': { LeadAssignmentService: class {} },
      '../crm/automation-engine.service': { AutomationEngineService: class {} },
      '../crm/lead-scoring.service': { LeadScoringService: class {} },
      '../crm/customer-journey.service': { CustomerJourneyService: class {} },
      '../crm/funnel-canvas-runtime.service': { FunnelCanvasRuntimeService: class {} },
      '../customers/customers.service': { CustomersService: class {} },
      './dto/lead.dto': {},
      './dto/funnel.dto': {},
      '../events/events.gateway': { EventsGateway: class {} },
      '../common/services/tenant-kpi-cache.service': { TenantKpiCacheService: class {} },
      '../common/utils/pagination.util': { buildPaginatedResult: () => ({}), getPaginationParams: () => ({}) },
      '../common/utils/platform-lead-source.util': { leadSourceCodesForPlatform: () => [] },
      '../common/utils/status-transitions.util': { assertLeadTransition: () => {} },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const leadsSvc = new leadsMod.LeadsService(db, {}, tenantSvc, attrSvc, {}, {}, {}, {}, {}, {}, {});

  return { db, contractSvc, srcAttrSvc, attrSvc, finSvc, salesRepSvc, attrDashSvc, mktSvc, leadsSvc };
}

let state;
function getState(resources) {
  if (!state) state = createServices(resources);
  return state;
}

async function seedOrg(db, slugPrefix) {
  const orgId = crypto.randomUUID();
  const branchId = crypto.randomUUID();
  await db.organization.create({
    data: {
      id: orgId,
      name: 'Spa ' + slugPrefix,
      slug: slugPrefix + '-' + orgId.slice(0, 8),
      salesReportTimezone: 'Asia/Ho_Chi_Minh',
    },
  });
  await db.branch.create({ data: { id: branchId, organizationId: orgId, name: 'CN1' } });
  return { orgId, branchId };
}

module.exports = [
  {
    title: '11.1 Contract 5 chỉ số, tách bạch Dòng tiền / Doanh thu / Giá trị đơn & cấm phân trang (400)',
    input: { kpiCount: 5, paginatedAttempt: ['take=50', 'pageSize=20'] },
    expected: {
      kpiKeys: ['BOOKING_TO_ARRIVAL_RATE', 'NET_REVENUE_AFTER_RETURNS', 'QUOTE_TO_PURCHASE_RATE', 'RELATED_COSTS', 'REPURCHASE_RATE'],
      trioKeys: ['CASH_FLOW', 'ORDER_VALUE', 'RECOGNIZED_REVENUE'],
      orderIncludesCod: true,
      cashIncludesCod: false,
      takeRejectedStatus: 400,
      pageSizeRejectedStatus: 400,
    },
    async run(resources) {
      const { db, contractSvc } = getState(resources);
      const spec = contractSvc.getContractSpec();
      const { orgId } = await seedOrg(db, 'p11-spec');
      let takeStatus = 200;
      let pageSizeStatus = 200;
      try {
        await contractSvc.evaluateCanonicalSnapshot(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16', take: 50 });
      } catch (e) {
        takeStatus = e.status || 500;
      }
      try {
        await contractSvc.evaluateCanonicalSnapshot(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16', pageSize: 20 });
      } catch (e) {
        pageSizeStatus = e.status || 500;
      }
      return {
        kpiKeys: Object.keys(spec.kpis).sort(),
        trioKeys: Object.keys(spec.financialTrio).sort(),
        orderIncludesCod: spec.financialTrio.ORDER_VALUE.includesUnpaidOrCod,
        cashIncludesCod: spec.financialTrio.CASH_FLOW.includesUnpaidOrCod,
        takeRejectedStatus: takeStatus,
        pageSizeRejectedStatus: pageSizeStatus,
      };
    },
  },
  {
    title: '11.1 Đánh giá múi giờ HCM, dedupe quote/lịch hẹn, loại COD chưa thu & billing nền tảng',
    input: { tz: 'Asia/Ho_Chi_Minh', quotes: 2, dupQuote: 1, appts: 2, noShow: 1, codUnpaid: 3000000 },
    expected: {
      timeZone: 'Asia/Ho_Chi_Minh',
      fromUtc: '2026-12-15T17:00:00.000Z',
      quoteRatePct: 50,
      bookingRatePct: 50,
      noShowCount: 1,
      repurchaseRatePct: 100,
      orderValueTotal: 5000000,
      netCashFlow: 1500000,
      netRecognizedRevenue: 1500000,
      totalRelatedCosts: 1400000,
      dedupedAdSkipped: 700000,
    },
    async run(resources) {
      const { db, contractSvc } = getState(resources);
      const { orgId, branchId } = await seedOrg(db, 'p11-eval');
      const c1 = crypto.randomUUID();
      const c2 = crypto.randomUUID();
      const l1 = crypto.randomUUID();
      const l2 = crypto.randomUUID();
      await db.customer.createMany({ data: [{ id: c1, organizationId: orgId, name: 'C1' }, { id: c2, organizationId: orgId, name: 'C2' }] });
      await db.lead.createMany({ data: [{ id: l1, organizationId: orgId, customerId: c1, name: 'L1' }, { id: l2, organizationId: orgId, customerId: c2, name: 'L2' }] });

      const flowId = crypto.randomUUID();
      await db.automationFlow.create({ data: { id: flowId, organizationId: orgId, name: 'QF', triggerType: 'NO_REPLY', isActive: false } });
      await db.automationLog.createMany({
        data: [
          { organizationId: orgId, automationFlowId: flowId, customerId: c1, leadId: l1, channel: 'ZALO', status: 'PENDING', stepName: 'quote_followup_draft', result: { quoteId: 'q1', quoteEvent: { quoteId: 'q1', productRef: 'Laser', quotedAt: '2026-12-15T17:30:00Z' } }, createdAt: new Date('2026-12-15T17:30:00Z') },
          { organizationId: orgId, automationFlowId: flowId, customerId: c1, leadId: l1, channel: 'ZALO', status: 'PENDING', stepName: 'quote_followup_draft', result: { quoteId: 'q1', quoteEvent: { quoteId: 'q1', productRef: 'Laser', quotedAt: '2026-12-15T17:30:00Z' } }, createdAt: new Date('2026-12-15T17:35:00Z') },
          { organizationId: orgId, automationFlowId: flowId, customerId: c2, leadId: l2, channel: 'ZALO', status: 'PENDING', stepName: 'quote_followup_draft', result: { quoteId: 'q2', quoteEvent: { quoteId: 'q2', productRef: 'Serum', quotedAt: '2026-12-16T02:00:00Z' } }, createdAt: new Date('2026-12-16T02:00:00Z') },
        ],
      });

      const apptP = crypto.randomUUID();
      await db.appointment.create({ data: { id: apptP, organizationId: orgId, branchId, customerId: c1, status: 'CANCELLED', scheduledAt: new Date('2026-12-16T01:00:00Z') } });
      await db.appointment.createMany({
        data: [
          { organizationId: orgId, branchId, customerId: c1, status: 'COMPLETED', scheduledAt: new Date('2026-12-16T02:00:00Z'), checkedInAt: new Date('2026-12-16T02:05:00Z'), rescheduledFromId: apptP },
          { organizationId: orgId, branchId, customerId: c2, status: 'NO_SHOW', scheduledAt: new Date('2026-12-16T04:00:00Z') },
        ],
      });

      await db.order.create({
        data: { organizationId: orgId, customerId: c1, orderNumber: 'PRIOR', status: 'PAID', total: 1000000, orderedAt: new Date('2026-12-01T05:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 1000000, status: 'COMPLETED', paidAt: new Date('2026-12-01T05:00:00Z') }] } },
      });
      await db.order.create({
        data: {
          organizationId: orgId, customerId: c1, leadId: l1, orderNumber: 'INP', status: 'PARTIALLY_PAID', total: 2000000, orderedAt: new Date('2026-12-15T18:00:00Z'),
          items: { create: [{ name: 'Laser', quantity: 1, unitPrice: 2000000, totalPrice: 2000000 }] },
          payments: { create: [{ organizationId: orgId, amount: 1500000, status: 'COMPLETED', paidAt: new Date('2026-12-15T18:05:00Z') }, { organizationId: orgId, amount: 500000, status: 'REFUNDED', paidAt: new Date('2026-12-16T05:00:00Z') }] },
        },
      });
      await db.salesOrder.create({
        data: { organizationId: orgId, customerId: c2, code: 'COD0', status: 'SHIPPED', paymentMethod: 'COD', paymentStatus: 'UNPAID', customerName: 'C2', subtotal: 3000000, total: 3000000, amountPaid: 0, createdAt: new Date('2026-12-16T03:00:00Z') },
      });
      await db.order.create({
        data: { organizationId: orgId, customerId: c2, orderNumber: 'NEXTHCM', status: 'PAID', total: 9999999, orderedAt: new Date('2026-12-16T17:30:00Z'), payments: { create: [{ organizationId: orgId, amount: 9999999, status: 'COMPLETED', paidAt: new Date('2026-12-16T17:30:00Z') }] } },
      });
      await db.paymentOrder.create({
        data: { code: 'MKTA-1', organizationId: orgId, amountVnd: 2990000, status: 'PAID', transferContent: 'MKTA', bankCode: 'ACB', accountNumber: '798', accountName: 'ABG', expiresAt: new Date('2026-12-17T00:00:00Z'), paidAt: new Date('2026-12-16T04:00:00Z') },
      });

      const adAcc = crypto.randomUUID();
      const camp = crypto.randomUUID();
      await db.adAccount.create({ data: { id: adAcc, organizationId: orgId, platform: 'META', externalId: 'act-' + orgId.slice(0, 6), name: 'Acc' } });
      await db.adCampaign.create({ data: { id: camp, organizationId: orgId, adAccountId: adAcc, platform: 'META', externalId: 'cmp-' + orgId.slice(0, 6), name: 'Camp' } });
      await db.adDailyStat.create({ data: { organizationId: orgId, adCampaignId: camp, date: new Date('2026-12-16T00:00:00Z'), spend: 1000000 } });
      await db.expense.createMany({
        data: [
          { organizationId: orgId, category: 'ADVERTISING', adCampaignId: camp, description: 'Dup', amount: 700000, expenseDate: new Date('2026-12-16T00:00:00Z') },
          { organizationId: orgId, category: 'RENT', description: 'Rent', amount: 400000, expenseDate: new Date('2026-12-16T00:00:00Z') },
        ],
      });

      const snap = await contractSvc.evaluateCanonicalSnapshot(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16' });
      return {
        timeZone: snap.range.timeZone,
        fromUtc: snap.range.fromUtc,
        quoteRatePct: snap.metrics.quoteToPurchase.ratePct,
        bookingRatePct: snap.metrics.bookingToArrival.ratePct,
        noShowCount: snap.metrics.bookingToArrival.noShowCount,
        repurchaseRatePct: snap.metrics.repurchase.ratePct,
        orderValueTotal: snap.metrics.financialTrio.orderValue.orderValueTotal,
        netCashFlow: snap.metrics.financialTrio.cashFlow.netCashFlow,
        netRecognizedRevenue: snap.metrics.financialTrio.recognizedRevenue.netRecognizedRevenue,
        totalRelatedCosts: snap.metrics.relatedCosts.totalRelatedCosts,
        dedupedAdSkipped: snap.metrics.relatedCosts.deduplicatedSyncedAdExpenseSkipped,
      };
    },
  },
  {
    title: '11.2 Nối nguồn có căn cứ, chặn billing nền tảng (403) & chéo tenant (404)',
    input: { targetTypes: ['PLATFORM_PAYMENT_ORDER:403', 'CROSS_TENANT:404', 'LANDING_PAGE:OK'] },
    expected: { billingStatus: 403, crossTenantStatus: 404, lpAttributed: true, lpCategory: 'LANDING_PAGE' },
    async run(resources) {
      const { db, srcAttrSvc } = getState(resources);
      const { orgId: orgA } = await seedOrg(db, 'p11-link-a');
      const { orgId: orgB } = await seedOrg(db, 'p11-link-b');
      const lp = crypto.randomUUID();
      const lead = crypto.randomUUID();
      const po = crypto.randomUUID();
      await db.landingPage.create({ data: { id: lp, organizationId: orgA, name: 'LP', slug: 'lp-' + orgA.slice(0, 6), draftSpec: {} } });
      await db.lead.create({ data: { id: lead, organizationId: orgA, name: 'L LP' } });
      await db.paymentOrder.create({
        data: { id: po, code: 'MKTA-L-' + orgA.slice(0, 4), organizationId: orgA, amountVnd: 1000000, status: 'PAID', transferContent: 'T', bankCode: 'ACB', accountNumber: '798', accountName: 'A', expiresAt: new Date('2026-12-17T00:00:00Z') },
      });

      let billingStatus = 200;
      let crossTenantStatus = 200;
      try {
        await srcAttrSvc.linkEntitySource(orgA, { targetEntityType: 'PLATFORM_PAYMENT_ORDER', targetEntityId: po, landingPageId: lp });
      } catch (e) {
        billingStatus = e.status || 500;
      }
      try {
        await srcAttrSvc.linkEntitySource(orgB, { targetEntityType: 'LEAD', targetEntityId: lead, landingPageId: lp });
      } catch (e) {
        crossTenantStatus = e.status || 500;
      }
      const linked = await srcAttrSvc.linkEntitySource(orgA, { targetEntityType: 'LEAD', targetEntityId: lead, landingPageId: lp });
      return {
        billingStatus,
        crossTenantStatus,
        lpAttributed: linked.resolution.attributed,
        lpCategory: linked.resolution.sourceCategory,
      };
    },
  },
  {
    title: '11.2 Chống tính trùng đa chạm giữa kênh (1 kênh thắng, giữ UNKNOWN tách biệt)',
    input: { touches: ['META_AD', 'CONTENT', 'EMAIL'], orderMulti: 3000000, orderLp: 1000000, orderUnk: 500000 },
    expected: {
      revenueReconcilesExact: true,
      totalRev: 4500000,
      crossChannelOverlapOrdersCount: 1,
      lastTouchEmailRev: 3000000,
      firstTouchAdsRev: 3000000,
      unknownOrders: 1,
      unknownRev: 500000,
    },
    async run(resources) {
      const { db, srcAttrSvc, attrSvc } = getState(resources);
      const { orgId } = await seedOrg(db, 'p11-dedupe');
      const adAcc = crypto.randomUUID();
      const camp = crypto.randomUUID();
      const lp = crypto.randomUUID();
      const ec = crypto.randomUUID();
      await db.adAccount.create({ data: { id: adAcc, organizationId: orgId, platform: 'META', externalId: 'a-' + orgId.slice(0, 6), name: 'A' } });
      await db.adCampaign.create({ data: { id: camp, organizationId: orgId, adAccountId: adAcc, platform: 'META', externalId: 'c-' + orgId.slice(0, 6), name: 'C' } });
      await db.landingPage.create({ data: { id: lp, organizationId: orgId, name: 'LP', slug: 'lp-d-' + orgId.slice(0, 6), draftSpec: {} } });
      await db.emailCampaign.create({ data: { id: ec, organizationId: orgId, name: 'EC' } });
      await db.aiReport.create({ data: { organizationId: orgId, type: 'CONTENT_PUBLISH_TRACKING', title: 't', content: { trackingCode: 'TRK-D1', channel: 'FACEBOOK' } } });

      const c1 = crypto.randomUUID();
      const c2 = crypto.randomUUID();
      const c3 = crypto.randomUUID();
      await db.customer.createMany({ data: [{ id: c1, organizationId: orgId, name: 'C1' }, { id: c2, organizationId: orgId, name: 'C2' }, { id: c3, organizationId: orgId, name: 'Unk' }] });
      const l1 = crypto.randomUUID();
      const l2 = crypto.randomUUID();
      await db.lead.createMany({ data: [{ id: l1, organizationId: orgId, customerId: c1, name: 'L1', createdAt: new Date('2026-12-16T01:00:00Z') }, { id: l2, organizationId: orgId, customerId: c2, name: 'L2', createdAt: new Date('2026-12-16T01:30:00Z') }] });

      await attrSvc.upsertLeadAttribution(orgId, l1, { channel: 'META', fbclid: 'clk-d1', adCampaignId: camp, utmCampaign: 'Meta' });
      const adTouchAt = new Date('2026-12-16T01:00:00.000Z');
      const existingAttr = await db.leadAttribution.findUnique({ where: { leadId: l1 } });
      if (existingAttr) {
        const patchTouch = (t) => (t && typeof t === 'object' ? { ...t, capturedAt: adTouchAt.toISOString() } : t);
        const raw = existingAttr.rawPayload && typeof existingAttr.rawPayload === 'object' ? existingAttr.rawPayload : {};
        await db.leadAttribution.update({
          where: { leadId: l1 },
          data: {
            createdAt: adTouchAt,
            updatedAt: adTouchAt,
            firstTouchJson: patchTouch(existingAttr.firstTouchJson),
            lastTouchJson: patchTouch(existingAttr.lastTouchJson),
            rawPayload: {
              ...raw,
              touchHistory: Array.isArray(raw.touchHistory) ? raw.touchHistory.map(patchTouch) : [],
            },
          },
        });
      }
      await srcAttrSvc.linkEntitySource(orgId, { targetEntityType: 'LEAD', targetEntityId: l1, trackingCode: 'TRK-D1', utmMedium: 'social', utmSource: 'facebook', capturedAt: '2026-12-16T15:00:00.000Z' });
      await srcAttrSvc.linkEntitySource(orgId, { targetEntityType: 'LEAD', targetEntityId: l1, emailCampaignId: ec, utmSource: 'email', utmMedium: 'email', capturedAt: '2026-12-16T16:00:00.000Z' });
      await srcAttrSvc.linkEntitySource(orgId, { targetEntityType: 'LEAD', targetEntityId: l2, landingPageId: lp, capturedAt: '2026-12-16T01:35:00.000Z' });

      await db.order.create({ data: { organizationId: orgId, customerId: c1, leadId: l1, orderNumber: 'O1', status: 'PAID', total: 3000000, orderedAt: new Date('2026-12-16T04:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 3000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T04:05:00Z') }] } } });
      await db.order.create({ data: { organizationId: orgId, customerId: c2, leadId: l2, orderNumber: 'O2', status: 'PAID', total: 1000000, orderedAt: new Date('2026-12-16T04:30:00Z'), payments: { create: [{ organizationId: orgId, amount: 1000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T04:35:00Z') }] } } });
      await db.order.create({ data: { organizationId: orgId, customerId: c3, orderNumber: 'O3', status: 'PAID', total: 500000, orderedAt: new Date('2026-12-16T05:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 500000, status: 'COMPLETED', paidAt: new Date('2026-12-16T05:05:00Z') }] } } });

      const lastRes = await srcAttrSvc.getSourceSummary(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16' });
      const firstRes = await srcAttrSvc.getSourceSummary(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16', dedupeMode: 'FIRST_GROUNDED_TOUCH' });
      return {
        revenueReconcilesExact: lastRes.reconciliation.revenueReconcilesExact,
        totalRev: lastRes.reconciliation.totalQualifyingCustomerRevenue,
        crossChannelOverlapOrdersCount: lastRes.reconciliation.crossChannelOverlapOrdersCount,
        lastTouchEmailRev: lastRes.channels.find((c) => c.sourceCategory === 'EMAIL').netRevenue,
        firstTouchAdsRev: firstRes.channels.find((c) => c.sourceCategory === 'ADS').netRevenue,
        unknownOrders: lastRes.unknownBucket.ordersCount,
        unknownRev: lastRes.unknownBucket.netRevenue,
      };
    },
  },
  {
    title: '11.2 Phân bổ chi phí chung công khai (tỷ trọng 75%/25%, không đổ UNKNOWN) & chặn khẳng định nhân quả',
    input: { sharedCost: 1200000, channelsRev: [3000000, 1000000], unknownRev: 500000 },
    expected: {
      defaultUnallocated: 1200000,
      allocatedUnallocated: 0,
      emailAllocatedCost: 900000,
      lpAllocatedCost: 300000,
      causalClaimBlocked: true,
      causalGuardRejected: false,
    },
    async run(resources) {
      const { db, srcAttrSvc } = getState(resources);
      const { orgId } = await seedOrg(db, 'p11-cost');
      const lp = crypto.randomUUID();
      const ec = crypto.randomUUID();
      await db.landingPage.create({ data: { id: lp, organizationId: orgId, name: 'LP', slug: 'lp-c-' + orgId.slice(0, 6), draftSpec: {} } });
      await db.emailCampaign.create({ data: { id: ec, organizationId: orgId, name: 'EC' } });
      const c1 = crypto.randomUUID();
      const c2 = crypto.randomUUID();
      const c3 = crypto.randomUUID();
      await db.customer.createMany({ data: [{ id: c1, organizationId: orgId, name: 'C1' }, { id: c2, organizationId: orgId, name: 'C2' }, { id: c3, organizationId: orgId, name: 'C3' }] });
      const l1 = crypto.randomUUID();
      const l2 = crypto.randomUUID();
      await db.lead.createMany({ data: [{ id: l1, organizationId: orgId, customerId: c1, name: 'L1', createdAt: new Date('2026-12-16T01:00:00Z') }, { id: l2, organizationId: orgId, customerId: c2, name: 'L2', createdAt: new Date('2026-12-16T01:30:00Z') }] });
      await srcAttrSvc.linkEntitySource(orgId, { targetEntityType: 'LEAD', targetEntityId: l1, emailCampaignId: ec, utmSource: 'email', utmMedium: 'email', capturedAt: '2026-12-16T02:00:00Z' });
      await srcAttrSvc.linkEntitySource(orgId, { targetEntityType: 'LEAD', targetEntityId: l2, landingPageId: lp, capturedAt: '2026-12-16T02:00:00Z' });

      await db.order.create({ data: { organizationId: orgId, customerId: c1, leadId: l1, orderNumber: 'C1', status: 'PAID', total: 3000000, orderedAt: new Date('2026-12-16T04:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 3000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T04:05:00Z') }] } } });
      await db.order.create({ data: { organizationId: orgId, customerId: c2, leadId: l2, orderNumber: 'C2', status: 'PAID', total: 1000000, orderedAt: new Date('2026-12-16T04:30:00Z'), payments: { create: [{ organizationId: orgId, amount: 1000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T04:35:00Z') }] } } });
      await db.order.create({ data: { organizationId: orgId, customerId: c3, orderNumber: 'C3', status: 'PAID', total: 500000, orderedAt: new Date('2026-12-16T05:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 500000, status: 'COMPLETED', paidAt: new Date('2026-12-16T05:05:00Z') }] } } });
      await db.expense.create({ data: { organizationId: orgId, category: 'SALARY', description: 'Shared', amount: 1200000, expenseDate: new Date('2026-12-16T00:00:00Z') } });

      const def = await srcAttrSvc.getSourceSummary(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16' });
      await srcAttrSvc.upsertRuleConfig(orgId, { sharedCostMethod: 'PROPORTIONAL_ATTRIBUTED_REVENUE' });
      const alloc = await srcAttrSvc.getSourceSummary(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16' });
      return {
        defaultUnallocated: def.sharedCostAllocation.unallocatedSharedCostVnd,
        allocatedUnallocated: alloc.sharedCostAllocation.unallocatedSharedCostVnd,
        emailAllocatedCost: alloc.channels.find((c) => c.sourceCategory === 'EMAIL').allocatedSharedCost,
        lpAllocatedCost: alloc.channels.find((c) => c.sourceCategory === 'LANDING_PAGE').allocatedSharedCost,
        causalClaimBlocked: alloc.causalClaimBlocked,
        causalGuardRejected: shared.validateNonCausalAttributionSummary('Quảng cáo đã chứng minh nhân quả tạo ra 100% đơn').safe,
      };
    },
  },
  {
    title: '11.3 FinanceService.getDashboard đối soát Trio, thanh toán 1 phần, hoàn status-flip & chống trùng AdDailyStat',
    input: { partialPaid: 1000000, flippedRefund: 500000, salesNet: 1000000, cod: 4000000, unk: 600000, dupAdExpense: 400000 },
    expected: {
      revenue: 2600000,
      adSpend: 1200000,
      expense: 1700000,
      profit: 900000,
      cashCollected: 3300000,
      cashRefunded: 700000,
      netCashFlow: 2600000,
      orderValueTotal: 9600000,
      codUncollectedOrdersCount: 1,
      deduplicatedSyncedAdExpenseSkipped: 400000,
    },
    async run(resources) {
      const { db, finSvc } = getState(resources);
      const { orgId } = await seedOrg(db, 'p11-fin');
      const adAcc = crypto.randomUUID();
      const camp = crypto.randomUUID();
      await db.adAccount.create({ data: { id: adAcc, organizationId: orgId, platform: 'META', externalId: 'af-' + orgId.slice(0, 6), name: 'A' } });
      await db.adCampaign.create({ data: { id: camp, organizationId: orgId, adAccountId: adAcc, platform: 'META', externalId: 'cf-' + orgId.slice(0, 6), name: 'C' } });
      await db.adDailyStat.create({ data: { organizationId: orgId, adCampaignId: camp, date: new Date('2026-12-16T00:00:00Z'), spend: 1200000 } });
      await db.expense.createMany({
        data: [
          { organizationId: orgId, category: 'ADVERTISING', adCampaignId: camp, description: 'Dup', amount: 400000, expenseDate: new Date('2026-12-16T00:00:00Z') },
          { organizationId: orgId, category: 'SALARY', description: 'Sal', amount: 500000, expenseDate: new Date('2026-12-16T00:00:00Z') },
        ],
      });

      const c1 = crypto.randomUUID();
      const c2 = crypto.randomUUID();
      await db.customer.createMany({ data: [{ id: c1, organizationId: orgId, name: 'C1' }, { id: c2, organizationId: orgId, name: 'C2' }] });
      await db.order.create({
        data: { organizationId: orgId, customerId: c1, orderNumber: 'OF1', status: 'PARTIALLY_PAID', total: 3000000, orderedAt: new Date('2026-12-16T02:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 1000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T02:10:00Z') }, { organizationId: orgId, amount: 500000, status: 'REFUNDED', paidAt: new Date('2026-12-16T03:00:00Z') }] } },
      });
      await db.order.create({
        data: { organizationId: orgId, customerId: c2, orderNumber: 'OF2', status: 'PAID', total: 600000, orderedAt: new Date('2026-12-16T05:20:00Z'), payments: { create: [{ organizationId: orgId, amount: 600000, status: 'COMPLETED', paidAt: new Date('2026-12-16T05:30:00Z') }] } },
      });
      await db.salesOrder.create({
        data: {
          organizationId: orgId, customerId: c2, code: 'SF1', status: 'PARTIALLY_RETURNED', paymentStatus: 'PARTIALLY_REFUNDED', paymentMethod: 'BANK_TRANSFER', customerName: 'C2', subtotal: 2000000, total: 2000000, amountPaid: 1000000, createdAt: new Date('2026-12-16T04:00:00Z'), exportedAt: new Date('2026-12-16T04:15:00Z'),
          items: { create: [{ productName: 'Serum', quantity: 2, returnedQty: 1, unitPrice: 1000000, totalPrice: 2000000 }] },
          payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 1200000, paidAt: new Date('2026-12-16T04:05:00Z') }, { organizationId: orgId, kind: 'REFUND', amount: 200000, paidAt: new Date('2026-12-16T04:30:00Z') }] },
        },
      });
      await db.salesOrder.create({
        data: { organizationId: orgId, customerId: c2, code: 'SFCOD', status: 'CONFIRMED', paymentStatus: 'UNPAID', paymentMethod: 'COD', customerName: 'C2', subtotal: 4000000, total: 4000000, amountPaid: 0, createdAt: new Date('2026-12-16T06:00:00Z') },
      });

      const r = await finSvc.getDashboard(orgId, { from: '2026-12-16', to: '2026-12-16' });
      return {
        revenue: r.revenue,
        adSpend: r.adSpend,
        expense: r.expense,
        profit: r.profit,
        cashCollected: r.financialTrio.cashFlow.collected,
        cashRefunded: r.financialTrio.cashFlow.refunded,
        netCashFlow: r.financialTrio.cashFlow.netCashFlow,
        orderValueTotal: r.financialTrio.orderValue.total,
        codUncollectedOrdersCount: r.financialTrio.orderValue.codUncollectedOrdersCount,
        deduplicatedSyncedAdExpenseSkipped: r.reconciliation.deduplicatedSyncedAdExpenseSkipped,
      };
    },
  },
  {
    title: '11.3 SalesReportsService.summary không cắt cụt 55 lô hết hạn ở take=50 & đối soát số liệu bán hàng',
    input: { expiredBatchesSeeded: 55, previewLimit: 50, orderTotal: 2000000, codTotal: 4000000 },
    expected: {
      orderValue: 6000000,
      netRecognizedRevenue: 1000000,
      collected: 1200000,
      refunded: 200000,
      netCollected: 1000000,
      expiredBatches: 55,
      expiredBatchesPreviewCount: 50,
    },
    async run(resources) {
      const { db, salesRepSvc } = getState(resources);
      const { orgId } = await seedOrg(db, 'p11-sales');
      const c1 = crypto.randomUUID();
      const prod = crypto.randomUUID();
      await db.customer.create({ data: { id: c1, organizationId: orgId, name: 'CS' } });
      await db.salesProduct.create({ data: { id: prod, organizationId: orgId, sku: 'S-' + orgId.slice(0, 6), name: 'P', price: 1000000 } });
      await db.salesOrder.create({
        data: {
          organizationId: orgId, customerId: c1, code: 'SR-1', status: 'PARTIALLY_RETURNED', paymentMethod: 'BANK_TRANSFER', paymentStatus: 'PARTIALLY_REFUNDED', customerName: 'CS', subtotal: 2000000, total: 2000000, amountPaid: 1000000, createdAt: new Date('2026-12-16T04:00:00Z'), exportedAt: new Date('2026-12-16T04:15:00Z'),
          items: { create: [{ productId: prod, productName: 'P', quantity: 2, returnedQty: 1, unitPrice: 1000000, totalPrice: 2000000 }] },
          payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 1200000, paidAt: new Date('2026-12-16T04:05:00Z') }, { organizationId: orgId, kind: 'REFUND', amount: 200000, paidAt: new Date('2026-12-16T04:30:00Z') }] },
        },
      });
      await db.salesOrder.create({
        data: { organizationId: orgId, customerId: c1, code: 'SR-COD', status: 'CONFIRMED', paymentMethod: 'COD', paymentStatus: 'UNPAID', customerName: 'CS', subtotal: 4000000, total: 4000000, amountPaid: 0, createdAt: new Date('2026-12-16T06:00:00Z') },
      });
      const batches = Array.from({ length: 55 }, (_, i) => ({
        organizationId: orgId, productId: prod, batchCode: `E-${i}`, quantity: 10, remainingQuantity: 1, unitCost: 100000, costBasis: 'CONFIRMED', expiryDate: new Date('2026-12-01T00:00:00Z'),
      }));
      await db.salesStockBatch.createMany({ data: batches });

      const r = await salesRepSvc.summary(orgId, { preset: 'custom', from: '2026-12-16', to: '2026-12-16' });
      return {
        orderValue: r.kpis.orderValue,
        netRecognizedRevenue: r.kpis.netRecognizedRevenue,
        collected: r.kpis.collected,
        refunded: r.kpis.refunded,
        netCollected: r.kpis.netCollected,
        expiredBatches: r.kpis.expiredBatches,
        expiredBatchesPreviewCount: r.kpis.expiredBatchesPreviewCount,
      };
    },
  },
  {
    title: '11.3 AttributionDashboardService khử trùng sự kiện booking, gộp SalesPayment & tách UNKNOWN khớp FinanceService',
    input: { dupBookedEvents: 2, campRevenue: 2000000, unknownRevenue: 600000 },
    expected: {
      causalClaimBlocked: true,
      campABooked: 1,
      campAArrived: 1,
      campARevenue: 2000000,
      unknownOrders: 1,
      unknownRevenue: 600000,
      totalsMatchFinanceRevenue: true,
      totalsRevenue: 2600000,
    },
    async run(resources) {
      const { db, attrDashSvc, finSvc } = getState(resources);
      const { orgId, branchId } = await seedOrg(db, 'p11-attr');
      const adAcc = crypto.randomUUID();
      const camp = crypto.randomUUID();
      await db.adAccount.create({ data: { id: adAcc, organizationId: orgId, platform: 'META', externalId: 'aa-' + orgId.slice(0, 6), name: 'A' } });
      await db.adCampaign.create({ data: { id: camp, organizationId: orgId, adAccountId: adAcc, platform: 'META', externalId: 'ca-' + orgId.slice(0, 6), name: 'C' } });

      const c1 = crypto.randomUUID();
      const c2 = crypto.randomUUID();
      const cUnk = crypto.randomUUID();
      await db.customer.createMany({ data: [{ id: c1, organizationId: orgId, name: 'C1' }, { id: c2, organizationId: orgId, name: 'C2' }, { id: cUnk, organizationId: orgId, name: 'CU' }] });
      const l1 = crypto.randomUUID();
      const l2 = crypto.randomUUID();
      const lUnk = crypto.randomUUID();
      await db.lead.createMany({ data: [{ id: l1, organizationId: orgId, customerId: c1, name: 'L1', createdAt: new Date('2026-12-16T01:00:00Z') }, { id: l2, organizationId: orgId, customerId: c2, name: 'L2', createdAt: new Date('2026-12-16T01:15:00Z') }, { id: lUnk, organizationId: orgId, customerId: cUnk, name: 'LU', createdAt: new Date('2026-12-16T05:00:00Z') }] });
      await db.leadAttribution.createMany({ data: [{ organizationId: orgId, leadId: l1, channel: 'META', adCampaignId: camp }, { organizationId: orgId, leadId: l2, channel: 'META', adCampaignId: camp }] });

      const apptId = crypto.randomUUID();
      await db.appointment.create({ data: { id: apptId, organizationId: orgId, branchId, customerId: c1, leadId: l1, status: 'ARRIVED', scheduledAt: new Date('2026-12-16T01:30:00Z'), checkedInAt: new Date('2026-12-16T02:00:00Z') } });
      await db.marketingFunnelEvent.createMany({
        data: [
          { organizationId: orgId, eventType: 'APPOINTMENT_BOOKED', occurredAt: new Date('2026-12-16T01:30:00Z'), leadId: l1, customerId: c1, appointmentId: apptId, adCampaignId: camp, idempotencyKey: 'b1-' + orgId },
          { organizationId: orgId, eventType: 'APPOINTMENT_BOOKED', occurredAt: new Date('2026-12-16T01:31:00Z'), leadId: l1, customerId: c1, appointmentId: apptId, adCampaignId: camp, idempotencyKey: 'b2-' + orgId },
          { organizationId: orgId, eventType: 'CUSTOMER_ARRIVED', occurredAt: new Date('2026-12-16T02:00:00Z'), leadId: l1, customerId: c1, appointmentId: apptId, adCampaignId: camp, idempotencyKey: 'a1-' + orgId },
        ],
      });

      await db.order.create({
        data: { organizationId: orgId, customerId: c1, leadId: l1, orderNumber: 'AT1', status: 'PARTIALLY_PAID', total: 3000000, orderedAt: new Date('2026-12-16T02:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 1000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T02:10:00Z') }, { organizationId: orgId, amount: 500000, status: 'REFUNDED', paidAt: new Date('2026-12-16T03:00:00Z') }] } },
      });
      await db.order.create({
        data: { organizationId: orgId, customerId: cUnk, orderNumber: 'ATUNK', status: 'PAID', total: 600000, orderedAt: new Date('2026-12-16T05:20:00Z'), payments: { create: [{ organizationId: orgId, amount: 600000, status: 'COMPLETED', paidAt: new Date('2026-12-16T05:30:00Z') }] } },
      });
      await db.salesOrder.create({
        data: { organizationId: orgId, customerId: c2, code: 'ATS1', status: 'PARTIALLY_RETURNED', paymentStatus: 'PARTIALLY_REFUNDED', paymentMethod: 'BANK_TRANSFER', customerName: 'C2', subtotal: 2000000, total: 2000000, amountPaid: 1000000, createdAt: new Date('2026-12-16T04:00:00Z'), exportedAt: new Date('2026-12-16T04:15:00Z'), items: { create: [{ productName: 'P', quantity: 2, returnedQty: 1, unitPrice: 1000000, totalPrice: 2000000 }] }, payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 1200000, paidAt: new Date('2026-12-16T04:05:00Z') }, { organizationId: orgId, kind: 'REFUND', amount: 200000, paidAt: new Date('2026-12-16T04:30:00Z') }] } },
      });

      const [attrRes, finRes] = await Promise.all([
        attrDashSvc.getDashboard(orgId, { from: '2026-12-16', to: '2026-12-16' }),
        finSvc.getDashboard(orgId, { from: '2026-12-16', to: '2026-12-16' }),
      ]);
      const campRow = attrRes.rows.find((r) => r.adCampaignId === camp);
      const unkRow = attrRes.rows.find((r) => r.key === 'UNKNOWN');
      return {
        causalClaimBlocked: attrRes.causalClaimBlocked,
        campABooked: campRow.appointments,
        campAArrived: campRow.arrived,
        campARevenue: campRow.revenue,
        unknownOrders: unkRow.orders,
        unknownRevenue: unkRow.revenue,
        totalsMatchFinanceRevenue: attrRes.totals.revenue === finRes.revenue,
        totalsRevenue: attrRes.totals.revenue,
      };
    },
  },
  {
    title: '11.3 MarketingService.getCampaignReports chống cộng trùng Advertising & đối soát net Payment',
    input: { adDailySpend: 900000, dupExpenseAd: 300000, partialPayment: 1400000, refundedFlip: 400000 },
    expected: {
      totalSpend: 900000,
      revenue: 1400000,
      profit: 500000,
      hasDedupWarning: true,
      causalClaimBlocked: true,
    },
    async run(resources) {
      const { db, mktSvc } = getState(resources);
      const { orgId } = await seedOrg(db, 'p11-mkt');
      const adAcc = crypto.randomUUID();
      const camp = crypto.randomUUID();
      await db.adAccount.create({ data: { id: adAcc, organizationId: orgId, platform: 'META', externalId: 'am-' + orgId.slice(0, 6), name: 'A' } });
      await db.adCampaign.create({ data: { id: camp, organizationId: orgId, adAccountId: adAcc, platform: 'META', externalId: 'cm-' + orgId.slice(0, 6), name: 'Mkt Camp' } });
      await db.adDailyStat.create({ data: { organizationId: orgId, adCampaignId: camp, date: new Date('2026-12-16T00:00:00Z'), spend: 900000 } });
      await db.expense.create({ data: { organizationId: orgId, category: 'ADVERTISING', adCampaignId: camp, description: 'Dup Mkt', amount: 300000, expenseDate: new Date('2026-12-16T00:00:00Z') } });

      const c1 = crypto.randomUUID();
      const l1 = crypto.randomUUID();
      await db.customer.create({ data: { id: c1, organizationId: orgId, name: 'CM' } });
      await db.lead.create({ data: { id: l1, organizationId: orgId, customerId: c1, name: 'LM', createdAt: new Date('2026-12-16T01:00:00Z') } });
      await db.leadAttribution.create({ data: { organizationId: orgId, leadId: l1, channel: 'META', adCampaignId: camp } });
      await db.order.create({
        data: { organizationId: orgId, customerId: c1, leadId: l1, orderNumber: 'OM1', status: 'PARTIALLY_PAID', total: 2000000, orderedAt: new Date('2026-12-16T02:00:00Z'), payments: { create: [{ organizationId: orgId, amount: 1400000, status: 'COMPLETED', paidAt: new Date('2026-12-16T02:10:00Z') }, { organizationId: orgId, amount: 400000, status: 'REFUNDED', paidAt: new Date('2026-12-16T02:30:00Z') }] } },
      });

      const res = await mktSvc.getCampaignReports(orgId, { from: '2026-12-16', to: '2026-12-16' });
      const row = res.campaigns[0];
      return {
        totalSpend: row.totalSpend,
        revenue: row.revenue,
        profit: row.profit,
        hasDedupWarning: res.warnings.some((w) => w.includes('trùng với AdDailyStat')),
        causalClaimBlocked: res.causalClaimBlocked,
      };
    },
  },
  {
    title: '11.3 LeadsService.getFunnelStats dùng timezone HCM & lịch hẹn canonical (loại rescheduled cha, giữ NO_SHOW)',
    input: { appts: ['PARENT_CANCELLED_RESCHEDULED', 'CHILD_COMPLETED', 'NO_SHOW'], leadNextDayUtc: '2026-12-16T17:30:00Z' },
    expected: {
      totalLeads: 1,
      canonicalBooked: 2,
      canonicalArrived: 1,
      bookingToVisitPct: 50,
    },
    async run(resources) {
      const { db, leadsSvc } = getState(resources);
      const { orgId, branchId } = await seedOrg(db, 'p11-funnel');
      const lIn = crypto.randomUUID();
      await db.lead.createMany({
        data: [
          { id: lIn, organizationId: orgId, branchId, name: 'Lead In HCM', createdAt: new Date('2026-12-15T18:00:00Z') },
          { organizationId: orgId, branchId, name: 'Lead Next Day HCM', createdAt: new Date('2026-12-16T17:30:00Z') },
        ],
      });
      const apptP = crypto.randomUUID();
      await db.appointment.create({ data: { id: apptP, organizationId: orgId, branchId, leadId: lIn, status: 'CANCELLED', scheduledAt: new Date('2026-12-16T01:00:00Z') } });
      await db.appointment.createMany({
        data: [
          { organizationId: orgId, branchId, leadId: lIn, status: 'COMPLETED', scheduledAt: new Date('2026-12-16T02:00:00Z'), checkedInAt: new Date('2026-12-16T02:05:00Z'), rescheduledFromId: apptP },
          { organizationId: orgId, branchId, leadId: lIn, status: 'NO_SHOW', scheduledAt: new Date('2026-12-16T04:00:00Z') },
        ],
      });

      const res = await leadsSvc.getFunnelStats(orgId, { from: '2026-12-16', to: '2026-12-16' });
      return {
        totalLeads: res.totalLeads,
        canonicalBooked: res.counts.canonicalAppointmentsBooked,
        canonicalArrived: res.counts.canonicalAppointmentsArrived,
        bookingToVisitPct: res.conversions.bookingToVisit,
      };
    },
  },
];
