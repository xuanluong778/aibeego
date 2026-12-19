const assert = require('node:assert/strict');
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
  Inject: () => () => {},
  Optional: () => () => {},
  Logger: class {
    log() {}
    warn() {}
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

  const txMod = load(
    'apps/api/src/finance/transaction-events.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': { Prisma: resources.generated.Prisma },
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );
  const txSvc = new txMod.TransactionEventsService(db);

  const dbRuntime = load(
    'packages/database/src/quote-followup-runtime.ts',
    {
      '@prisma/client': { Prisma: resources.generated.Prisma },
      '@marketingspa/shared': shared,
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );

  const dbCompat = {
    ...resources.generated,
    approveAndSendQuoteFollowUpDraft: dbRuntime.approveAndSendQuoteFollowUpDraft,
    cancelPendingQuoteFollowUpRecords: dbRuntime.cancelPendingQuoteFollowUpRecords,
    executeQuoteFollowUpRun: dbRuntime.executeQuoteFollowUpRun,
    loadLiveQuoteFollowUpFacts: dbRuntime.loadLiveQuoteFollowUpFacts,
    PlanPolicy: class {
      constructor(client) {
        this.client = client;
      }
      async resource(_org, _res, _count, fn) {
        return fn(this.client);
      }
    },
  };

  const qfMod = load(
    'apps/api/src/automation/quote-followup.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': dbCompat,
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../audit/audit.service': { AuditService: class {} },
      '../messaging/messaging-eligibility.service': { MessagingEligibilityService: class {} },
      '../messaging/channel-connections.service': { ChannelConnectionsService: class {} },
      '../common/services/queue-enqueue.service': { QueueEnqueueService: class {} },
      '../queue/queue.constants': { AUTOMATION_MESSAGE_QUEUE: 'AUTOMATION_MESSAGE_QUEUE' },
      '../common/utils/token-security.util': { redactForAudit: (x) => x },
    },
    { process: { env: { NODE_ENV: 'test', MESSAGING_LIVE_SEND: 'false' } }, Error },
  );

  const eligMod = load(
    'apps/api/src/messaging/messaging-eligibility.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': dbCompat,
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      './providers/messaging-provider.registry': { MessagingProviderRegistry: class {} },
    },
    { process: { env: { NODE_ENV: 'test' } }, Error },
  );

  const ppMod = load(
    'apps/api/src/automation/post-purchase-care.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': dbCompat,
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../audit/audit.service': { AuditService: class {} },
      '../messaging/messaging-eligibility.service': eligMod,
      '../messaging/channel-connections.service': { ChannelConnectionsService: class {} },
      '../common/utils/token-security.util': { redactForAudit: (x) => x },
      './template-renderer.util': {
        renderTemplate: (b, v) =>
          String(b || '')
            .replace(/\{\{name\}\}/g, v.name || '')
            .replace(/\{\{product\}\}/g, v.product || '')
            .replace(/\{\{orderCode\}\}/g, v.orderCode || ''),
      },
    },
    { process: { env: { NODE_ENV: 'test', MESSAGING_LIVE_SEND: 'false' } }, Error },
  );

  const eligSvc = {
    async checkBeforeSend(params) {
      const ident = await db.messagingContactIdentity.findFirst({
        where: {
          organizationId: params.organizationId,
          customerId: params.customerId,
          channel: params.channel,
          mergedIntoId: null,
        },
      });
      if (!ident || ident.optedOut || ident.isBlocked) {
        return {
          eligible: false,
          providerMode: 'ZALO_OA_CONSULT',
          reasonCode: 'OPTED_OUT',
          reasonMessage: 'Khach da tu choi nhan tin',
        };
      }
      return {
        eligible: true,
        providerMode: params.campaignType === 'transactional' ? 'ZBS_TEMPLATE' : 'ZALO_OA_CONSULT',
      };
    },
  };

  const fakeQueueJobs = [];
  const fakeQueue = {
    async getJobs() {
      return fakeQueueJobs;
    },
  };

  const qfSvc = new qfMod.QuoteFollowUpService(
    db,
    { async log() {} },
    {
      async checkBeforeSend() {
        return { eligible: true, providerMode: 'MOCK' };
      },
    },
    {},
    { async add() {} },
    fakeQueue,
  );

  const ppSvc = new ppMod.PostPurchaseCareService(db, { async log() {} }, eligSvc, null);

  return { db, txSvc, qfSvc, ppSvc, fakeQueueJobs };
}

async function seedOrgUser(db, slugPrefix) {
  const orgId = crypto.randomUUID();
  const roleId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  await db.organization.create({
    data: { id: orgId, name: 'Spa ' + slugPrefix, slug: slugPrefix + '-' + orgId.slice(0, 8) },
  });
  await db.role.create({
    data: { id: roleId, organizationId: orgId, code: 'OWNER', name: 'Owner' },
  });
  await db.user.create({
    data: {
      id: userId,
      organizationId: orgId,
      roleId,
      email: slugPrefix + '-' + orgId.slice(0, 6) + '@t.invalid',
      name: 'User ' + slugPrefix,
    },
  });
  return { orgId, roleId, userId };
}

let state;
function getState(resources) {
  if (!state) state = createServices(resources);
  return state;
}

module.exports = [
  {
    title: '10.1 Contract tách biệt 4 model giao dịch khách vs billing nền tảng',
    input: { action: 'GET transaction-events contract' },
    expected: {
      models: ['FINANCE_ORDER', 'PLATFORM_CREDIT_TX', 'PLATFORM_PAYMENT_ORDER', 'SALES_ORDER'],
      customerModels: ['FINANCE_ORDER', 'SALES_ORDER'],
      platformModels: ['PLATFORM_CREDIT_TX', 'PLATFORM_PAYMENT_ORDER'],
    },
    async run(resources) {
      const { txSvc } = getState(resources);
      const contract = txSvc.getContractSpec();
      const models = Object.keys(contract.models).sort();
      return {
        models,
        customerModels: models.filter((m) => contract.models[m].isCustomerTransaction === true).sort(),
        platformModels: models.filter((m) => contract.models[m].isCustomerTransaction === false).sort(),
      };
    },
  },
  {
    title: '10.1 Chuẩn hóa Finance Order nhiều dịch vụ, cọc -> thu đủ -> hoàn một phần & đơn huỷ',
    input: { total: 4500000, payments: [1500000, 3000000], refund: 1500000, cancelledOrder: true },
    expected: {
      domain: 'CUSTOMER_COMMERCE',
      isCustomerTransaction: true,
      ledgerPreserved: true,
      firstType: 'ORDER_CREATED',
      secondType: 'PAYMENT_PARTIAL',
      hasPaymentFull: true,
      lastType: 'PAYMENT_REFUNDED',
      itemCount: 2,
      cancelTypes: ['ORDER_CREATED', 'ORDER_CANCELLED'],
      cancelNetPaid: 0,
    },
    async run(resources) {
      const { db, txSvc } = getState(resources);
      const { orgId } = await seedOrgUser(db, 'p10-fin');
      const custId = crypto.randomUUID();
      const leadId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Khách A' } });
      await db.lead.create({ data: { id: leadId, organizationId: orgId, customerId: custId, name: 'Lead A' } });

      const ordMulti = crypto.randomUUID();
      await db.order.create({
        data: {
          id: ordMulti,
          organizationId: orgId,
          customerId: custId,
          leadId,
          orderNumber: 'ORD-101-1',
          status: 'PARTIALLY_PAID',
          subtotal: 5000000,
          discount: 500000,
          total: 4500000,
          orderedAt: new Date('2026-12-16T01:00:00Z'),
          items: {
            create: [
              { name: 'Trị nám Laser', quantity: 1, unitPrice: 3500000, totalPrice: 3500000 },
              { name: 'Serum phục hồi', quantity: 1, unitPrice: 1500000, totalPrice: 1500000 },
            ],
          },
          payments: {
            create: [
              { id: crypto.randomUUID(), organizationId: orgId, amount: 1500000, method: 'BANK_TRANSFER', status: 'COMPLETED', paidAt: new Date('2026-12-16T01:10:00Z') },
              { id: crypto.randomUUID(), organizationId: orgId, amount: 3000000, method: 'CARD', status: 'COMPLETED', paidAt: new Date('2026-12-16T01:20:00Z') },
              { id: crypto.randomUUID(), organizationId: orgId, amount: 1500000, method: 'BANK_TRANSFER', status: 'REFUNDED', paidAt: new Date('2026-12-16T01:30:00Z') },
            ],
          },
        },
      });

      const ordCancelled = crypto.randomUUID();
      await db.order.create({
        data: {
          id: ordCancelled,
          organizationId: orgId,
          customerId: custId,
          orderNumber: 'ORD-101-CANCEL',
          status: 'CANCELLED',
          subtotal: 1000000,
          discount: 0,
          total: 1000000,
          orderedAt: new Date('2026-12-16T01:05:00Z'),
        },
      });

      const normFin = await txSvc.normalizeEntityEvents(orgId, {
        sourceModel: 'FINANCE_ORDER',
        entityId: ordMulti,
        persist: true,
      });
      const finTypes = normFin.events.map((e) => e.eventType);
      const normCancel = await txSvc.normalizeEntityEvents(orgId, {
        sourceModel: 'FINANCE_ORDER',
        entityId: ordCancelled,
      });
      return {
        domain: normFin.domain,
        isCustomerTransaction: normFin.isCustomerTransaction,
        ledgerPreserved: normFin.ledgerPreserved,
        firstType: finTypes[0],
        secondType: finTypes[1],
        hasPaymentFull: finTypes.includes('PAYMENT_FULL'),
        lastType: finTypes[finTypes.length - 1],
        itemCount: normFin.events[0].itemCount,
        cancelTypes: normCancel.events.map((e) => e.eventType),
        cancelNetPaid: normCancel.events[1].netPaidAfter,
      };
    },
  },
  {
    title: '10.1 SalesOrder COD chưa thu tiền vs COD thu đủ nhiều lần & hoàn một phần',
    input: { unpaidCod: 'SO-COD-UNPAID', paidMultiCod: 'SO-COD-MULTI' },
    expected: {
      unpaidTypes: ['ORDER_CREATED'],
      unpaidCodCollected: false,
      unpaidRemaining: 2030000,
      multiTypes: ['ORDER_CREATED', 'PAYMENT_PARTIAL', 'PAYMENT_FULL', 'PAYMENT_REFUNDED', 'ORDER_COMPLETED'],
      multiNetPaidAfterFull: 2800000,
      multiCodCollected: true,
      multiNetPaidAfterRefund: 2300000,
      multiIsFullRefund: false,
    },
    async run(resources) {
      const { db, txSvc } = getState(resources);
      const { orgId } = await seedOrgUser(db, 'p10-sales');
      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Khách COD' } });

      const soCodUnpaid = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soCodUnpaid,
          organizationId: orgId,
          customerId: custId,
          code: 'SO-COD-UNPAID',
          status: 'SHIPPED',
          paymentStatus: 'UNPAID',
          paymentMethod: 'COD',
          customerName: 'Khách COD',
          subtotal: 2000000,
          discount: 0,
          shippingFee: 30000,
          total: 2030000,
          amountPaid: 0,
          createdAt: new Date('2026-12-16T02:00:00Z'),
          items: {
            create: [
              { productName: 'Kem dưỡng A', quantity: 2, unitPrice: 500000, totalPrice: 1000000 },
              { productName: 'Serum B', quantity: 1, unitPrice: 1000000, totalPrice: 1000000 },
            ],
          },
        },
      });
      const normUnpaid = await txSvc.normalizeEntityEvents(orgId, {
        sourceModel: 'SALES_ORDER',
        entityId: soCodUnpaid,
      });

      const soCodPaidCompleted = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soCodPaidCompleted,
          organizationId: orgId,
          customerId: custId,
          code: 'SO-COD-MULTI',
          status: 'COMPLETED',
          paymentStatus: 'PARTIALLY_REFUNDED',
          paymentMethod: 'COD',
          customerName: 'Khách COD',
          subtotal: 3000000,
          discount: 200000,
          shippingFee: 0,
          total: 2800000,
          amountPaid: 2300000,
          completedAt: new Date('2026-12-16T02:30:00Z'),
          createdAt: new Date('2026-12-16T02:00:00Z'),
          items: {
            create: [
              { productName: 'Combo 1', quantity: 1, unitPrice: 2000000, totalPrice: 2000000 },
              { productName: 'Combo 2', quantity: 2, unitPrice: 500000, totalPrice: 1000000 },
            ],
          },
          payments: {
            create: [
              { id: crypto.randomUUID(), organizationId: orgId, kind: 'PAYMENT', amount: 800000, method: 'BANK_TRANSFER', paidAt: new Date('2026-12-16T02:05:00Z') },
              { id: crypto.randomUUID(), organizationId: orgId, kind: 'PAYMENT', amount: 2000000, method: 'COD', paidAt: new Date('2026-12-16T02:25:00Z') },
              { id: crypto.randomUUID(), organizationId: orgId, kind: 'REFUND', amount: 500000, method: 'BANK_TRANSFER', paidAt: new Date('2026-12-16T02:40:00Z') },
            ],
          },
        },
      });
      const normMulti = await txSvc.normalizeEntityEvents(orgId, {
        sourceModel: 'SALES_ORDER',
        entityId: soCodPaidCompleted,
        persist: true,
      });

      return {
        unpaidTypes: normUnpaid.events.map((e) => e.eventType),
        unpaidCodCollected: normUnpaid.events[0].codCollected,
        unpaidRemaining: normUnpaid.events[0].remainingAmount,
        multiTypes: normMulti.events.map((e) => e.eventType),
        multiNetPaidAfterFull: normMulti.events[2].netPaidAfter,
        multiCodCollected: normMulti.events[2].codCollected,
        multiNetPaidAfterRefund: normMulti.events[3].netPaidAfter,
        multiIsFullRefund: normMulti.events[3].metadata.isFullRefund,
      };
    },
  },
  {
    title: '10.1 Billing nền tảng bị loại khỏi danh sách khách, persist idempotent & cô lập tenant 404',
    input: { platformOrder: 'MKTA-PRO-101', creditPurchase: 1000 },
    expected: {
      poDomain: 'PLATFORM_BILLING',
      poIsCustomer: false,
      poTypes: ['PLATFORM_PLAN_ORDER_CREATED', 'PLATFORM_PLAN_PAID'],
      defaultHasPlatform: false,
      defaultPlatformCount: 0,
      combinedSeparationGuaranteed: true,
      combinedPlatformCount: 3,
      idempotentSnapshotsEqual: true,
      crossTenantStatus: 404,
    },
    async run(resources) {
      const { db, txSvc } = getState(resources);
      const { orgId: orgA } = await seedOrgUser(db, 'p10-bill-a');
      const { orgId: orgB } = await seedOrgUser(db, 'p10-bill-b');
      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgA, name: 'Khách thật' } });

      const soId = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soId,
          organizationId: orgA,
          customerId: custId,
          code: 'SO-REAL-1',
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          customerName: 'Khách thật',
          subtotal: 500000,
          total: 500000,
          amountPaid: 500000,
          completedAt: new Date('2026-12-16T02:30:00Z'),
          payments: { create: [{ organizationId: orgA, kind: 'PAYMENT', amount: 500000, paidAt: new Date('2026-12-16T02:10:00Z') }] },
        },
      });
      await txSvc.normalizeEntityEvents(orgA, { sourceModel: 'SALES_ORDER', entityId: soId, persist: true });
      const snap1 = await db.aiReport.count({ where: { organizationId: orgA, type: 'TRANSACTION_EVENT_SNAPSHOT' } });
      await txSvc.normalizeEntityEvents(orgA, { sourceModel: 'SALES_ORDER', entityId: soId, persist: true });
      const snap2 = await db.aiReport.count({ where: { organizationId: orgA, type: 'TRANSACTION_EVENT_SNAPSHOT' } });

      const poId = crypto.randomUUID();
      await db.paymentOrder.create({
        data: {
          id: poId,
          code: 'MKTA-PRO-101',
          organizationId: orgA,
          amountVnd: 2990000,
          status: 'PAID',
          transferContent: 'MKTA PRO 101',
          bankCode: 'ACB',
          accountNumber: '7982468',
          accountName: 'AIBEEGO',
          expiresAt: new Date('2026-12-17T00:00:00Z'),
          paidAt: new Date('2026-12-16T03:00:00Z'),
        },
      });
      const walletId = crypto.randomUUID();
      await db.creditWallet.create({ data: { id: walletId, organizationId: orgA, balance: 1000 } });
      await db.creditTransaction.create({
        data: {
          id: crypto.randomUUID(),
          organizationId: orgA,
          walletId,
          type: 'PURCHASE',
          amount: 1000,
          balanceAfter: 1000,
          referenceId: poId,
        },
      });

      const normPo = await txSvc.normalizeEntityEvents(orgA, { sourceModel: 'PLATFORM_PAYMENT_ORDER', entityId: poId });
      const defList = await txSvc.listOrganizationTransactionEvents(orgA);
      const combList = await txSvc.listOrganizationTransactionEvents(orgA, { includePlatformBilling: true });

      let crossStatus = null;
      try {
        await txSvc.normalizeEntityEvents(orgB, { sourceModel: 'SALES_ORDER', entityId: soId });
      } catch (e) {
        crossStatus = e.status;
      }

      return {
        poDomain: normPo.domain,
        poIsCustomer: normPo.isCustomerTransaction,
        poTypes: normPo.events.map((e) => e.eventType),
        defaultHasPlatform: defList.customerEvents.some((e) => e.domain === 'PLATFORM_BILLING'),
        defaultPlatformCount: defList.platformBillingEventsCount,
        combinedSeparationGuaranteed: combList.separationGuaranteed,
        combinedPlatformCount: combList.platformBillingEventsCount,
        idempotentSnapshotsEqual: snap1 === snap2 && snap1 > 0,
        crossTenantStatus: crossStatus,
      };
    },
  },
  {
    title: '10.2 Billing nền tảng & đơn COD chưa thu tiền KHÔNG được dừng kịch bản nhắc báo giá',
    input: { events: ['PLATFORM_PAYMENT_ORDER:PAID', 'SALES_ORDER:COD:UNPAID'] },
    expected: {
      billingStopped: false,
      billingReason: 'IGNORED_PLATFORM_BILLING',
      codUnpaidStopped: false,
      codUnpaidReason: 'COD_UNCOLLECTED',
      pendingDraftsAfter: 1,
    },
    async run(resources) {
      const { db, qfSvc } = getState(resources);
      const { orgId } = await seedOrgUser(db, 'p10-stop-guard');
      const custId = crypto.randomUUID();
      const leadId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Lan' } });
      await db.lead.create({ data: { id: leadId, organizationId: orgId, customerId: custId, name: 'Cơ hội Laser' } });

      const flowId = crypto.randomUUID();
      await db.automationFlow.create({
        data: {
          id: flowId,
          organizationId: orgId,
          name: 'Nhắc hỏi giá',
          triggerType: 'NO_REPLY',
          isActive: true,
          isPaused: false,
          delayMinutes: 1,
          triggerConfig: {
            scenario: 'PRICE_QUOTED_NO_REPLY',
            quoteFollowUp: { waitMinutes: 1, purchaseStopScope: 'MATCHING_PRODUCT_OR_UNKNOWN' },
          },
        },
      });
      await db.automationLog.create({
        data: {
          organizationId: orgId,
          automationFlowId: flowId,
          customerId: custId,
          leadId,
          channel: 'ZALO',
          status: 'PENDING',
          stepName: 'quote_followup_draft',
          renderedContent: 'Nhắc báo giá Laser',
          idempotencyKey: 'qf:' + flowId,
          result: {
            scenario: 'PRICE_QUOTED_NO_REPLY',
            isDraft: true,
            quoteId: 'q-1',
            quoteEvent: { quoteId: 'q-1', productRef: 'Trị nám Laser', quotedAt: '2026-12-16T01:00:00.000Z' },
          },
        },
      });

      const poId = crypto.randomUUID();
      await db.paymentOrder.create({
        data: {
          id: poId,
          code: 'MKTA-GUARD-1',
          organizationId: orgId,
          amountVnd: 2990000,
          status: 'PAID',
          transferContent: 'MKTA GUARD',
          bankCode: 'ACB',
          accountNumber: '7982468',
          accountName: 'AIBEEGO',
          expiresAt: new Date('2026-12-17T00:00:00Z'),
          paidAt: new Date('2026-12-16T02:00:00Z'),
        },
      });
      const billingRes = await qfSvc.handleTransactionEventForStop({
        organizationId: orgId,
        sourceModel: 'PLATFORM_PAYMENT_ORDER',
        entityId: poId,
      });

      const soCod = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soCod,
          organizationId: orgId,
          customerId: custId,
          code: 'SO-COD-UNP',
          status: 'SHIPPED',
          paymentStatus: 'UNPAID',
          paymentMethod: 'COD',
          customerName: 'Chị Lan',
          subtotal: 3500000,
          total: 3500000,
          amountPaid: 0,
          createdAt: new Date('2026-12-16T01:30:00Z'),
          items: { create: [{ productName: 'Trị nám Laser', quantity: 1, unitPrice: 3500000, totalPrice: 3500000 }] },
        },
      });
      const codRes = await qfSvc.handleTransactionEventForStop({
        organizationId: orgId,
        sourceModel: 'SALES_ORDER',
        entityId: soCod,
      });

      const pendingDraftsAfter = await db.automationLog.count({
        where: { organizationId: orgId, status: 'PENDING', stepName: 'quote_followup_draft' },
      });

      return {
        billingStopped: billingRes.stopped,
        billingReason: billingRes.reasonCode,
        codUnpaidStopped: codRes.stopped,
        codUnpaidReason: codRes.reasonCode,
        pendingDraftsAfter,
      };
    },
  },
  {
    title: '10.2 Giao dịch cũ trước thời điểm báo giá mới KHÔNG được huỷ kịch bản mới',
    input: { preQuotePaidAt: '2026-12-15T10:05:00Z', quotedAt: '2026-12-16T01:00:00Z' },
    expected: {
      cancelledDraftLogs: 0,
      preservedUnrelatedDrafts: 1,
      draftStatusAfter: 'PENDING',
    },
    async run(resources) {
      const { db, qfSvc } = getState(resources);
      const { orgId } = await seedOrgUser(db, 'p10-prequote');
      const custId = crypto.randomUUID();
      const leadId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Mai' } });
      await db.lead.create({ data: { id: leadId, organizationId: orgId, customerId: custId, name: 'Lead Laser' } });

      const flowId = crypto.randomUUID();
      await db.automationFlow.create({
        data: {
          id: flowId,
          organizationId: orgId,
          name: 'Flow PreQuote',
          triggerType: 'NO_REPLY',
          isActive: true,
          isPaused: false,
          delayMinutes: 1,
          triggerConfig: { scenario: 'PRICE_QUOTED_NO_REPLY', quoteFollowUp: { waitMinutes: 1 } },
        },
      });
      const draftId = crypto.randomUUID();
      await db.automationLog.create({
        data: {
          id: draftId,
          organizationId: orgId,
          automationFlowId: flowId,
          customerId: custId,
          leadId,
          channel: 'ZALO',
          status: 'PENDING',
          stepName: 'quote_followup_draft',
          renderedContent: 'Báo giá Laser mới',
          idempotencyKey: 'qf-pre:' + flowId,
          result: {
            scenario: 'PRICE_QUOTED_NO_REPLY',
            isDraft: true,
            quoteId: 'q-new',
            quoteEvent: { quoteId: 'q-new', productRef: 'Trị nám Laser', quotedAt: '2026-12-16T01:00:00.000Z' },
          },
        },
      });

      const ordPre = crypto.randomUUID();
      await db.order.create({
        data: {
          id: ordPre,
          organizationId: orgId,
          customerId: custId,
          leadId,
          orderNumber: 'ORD-OLD-1',
          status: 'PAID',
          subtotal: 1000000,
          total: 1000000,
          orderedAt: new Date('2026-12-15T10:00:00Z'),
          items: { create: [{ name: 'Trị nám Laser', quantity: 1, unitPrice: 1000000, totalPrice: 1000000 }] },
          payments: { create: [{ organizationId: orgId, amount: 1000000, method: 'CASH', status: 'COMPLETED', paidAt: new Date('2026-12-15T10:05:00Z') }] },
        },
      });

      const res = await qfSvc.handleTransactionEventForStop({
        organizationId: orgId,
        sourceModel: 'FINANCE_ORDER',
        entityId: ordPre,
      });
      const draftAfter = await db.automationLog.findUnique({ where: { id: draftId } });

      return {
        cancelledDraftLogs: res.cancelledDraftLogs,
        preservedUnrelatedDrafts: res.preservedUnrelatedDrafts,
        draftStatusAfter: draftAfter.status,
      };
    },
  },
  {
    title: '10.2 Mua đúng dịch vụ/cơ hội Laser -> dừng đúng draft/task/job Laser, giữ Hifu & task thủ công',
    input: { purchased: 'Trị nám Laser', otherOpportunity: 'Nâng cơ Hifu', manualTask: 'Chăm sóc lịch soi da' },
    expected: {
      stopped: true,
      cancelledDraftLogs: 1,
      cancelledTasks: 1,
      preservedUnrelatedDrafts: 1,
      laserDraftStatus: 'SKIPPED',
      laserStopReason: 'CUSTOMER_PURCHASED',
      laserTaskStatus: 'CANCELLED',
      hifuDraftStatus: 'PENDING',
      hifuTaskStatus: 'OPEN',
      manualTaskStatus: 'OPEN',
      jobLaserRemoved: true,
      jobHifuRemoved: false,
    },
    async run(resources) {
      const { db, qfSvc, fakeQueueJobs } = getState(resources);
      const { orgId, userId } = await seedOrgUser(db, 'p10-scope');
      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Lan Scope' } });

      const leadLaser = crypto.randomUUID();
      const leadHifu = crypto.randomUUID();
      await db.lead.createMany({
        data: [
          { id: leadLaser, organizationId: orgId, customerId: custId, name: 'Cơ hội Laser' },
          { id: leadHifu, organizationId: orgId, customerId: custId, name: 'Cơ hội Hifu' },
        ],
      });

      const flowId = crypto.randomUUID();
      await db.automationFlow.create({
        data: {
          id: flowId,
          organizationId: orgId,
          name: 'Flow Scope',
          triggerType: 'NO_REPLY',
          isActive: true,
          isPaused: false,
          delayMinutes: 1,
          triggerConfig: {
            scenario: 'PRICE_QUOTED_NO_REPLY',
            quoteFollowUp: { waitMinutes: 1, purchaseStopScope: 'MATCHING_PRODUCT_OR_UNKNOWN' },
          },
        },
      });

      const taskLaser = crypto.randomUUID();
      const taskHifu = crypto.randomUUID();
      const taskManual = crypto.randomUUID();
      await db.crmTask.createMany({
        data: [
          { id: taskLaser, organizationId: orgId, customerId: custId, leadId: leadLaser, title: 'Duyệt nhắc Laser', status: 'OPEN', source: 'quote_followup_draft' },
          { id: taskHifu, organizationId: orgId, customerId: custId, leadId: leadHifu, title: 'Duyệt nhắc Hifu', status: 'OPEN', source: 'quote_followup_draft' },
          { id: taskManual, organizationId: orgId, customerId: custId, title: 'Chăm sóc lịch soi da', status: 'OPEN', source: 'manual' },
        ],
      });

      const draftLaser = crypto.randomUUID();
      const draftHifu = crypto.randomUUID();
      await db.automationLog.createMany({
        data: [
          {
            id: draftLaser,
            organizationId: orgId,
            automationFlowId: flowId,
            customerId: custId,
            leadId: leadLaser,
            channel: 'ZALO',
            status: 'PENDING',
            stepName: 'quote_followup_draft',
            renderedContent: 'Nhắc Laser',
            idempotencyKey: 'qf-laser-' + orgId,
            result: {
              scenario: 'PRICE_QUOTED_NO_REPLY',
              isDraft: true,
              quoteId: 'q-laser',
              taskId: taskLaser,
              quoteEvent: { quoteId: 'q-laser', productRef: 'Trị nám Laser', quotedAt: '2026-12-16T01:00:00.000Z' },
            },
          },
          {
            id: draftHifu,
            organizationId: orgId,
            automationFlowId: flowId,
            customerId: custId,
            leadId: leadHifu,
            channel: 'ZALO',
            status: 'PENDING',
            stepName: 'quote_followup_draft',
            renderedContent: 'Nhắc Hifu',
            idempotencyKey: 'qf-hifu-' + orgId,
            result: {
              scenario: 'PRICE_QUOTED_NO_REPLY',
              isDraft: true,
              quoteId: 'q-hifu',
              taskId: taskHifu,
              quoteEvent: { quoteId: 'q-hifu', productRef: 'Nâng cơ Hifu', quotedAt: '2026-12-16T01:00:00.000Z' },
            },
          },
        ],
      });

      let jobLaserRemoved = false;
      let jobHifuRemoved = false;
      fakeQueueJobs.length = 0;
      fakeQueueJobs.push(
        {
          id: 'job-l-' + orgId,
          data: {
            organizationId: orgId,
            scenario: 'PRICE_QUOTED_NO_REPLY',
            customerId: custId,
            leadId: leadLaser,
            quoteEvent: { quoteId: 'q-laser', productRef: 'Trị nám Laser', quotedAt: '2026-12-16T01:00:00.000Z' },
          },
          async remove() {
            jobLaserRemoved = true;
          },
        },
        {
          id: 'job-h-' + orgId,
          data: {
            organizationId: orgId,
            scenario: 'PRICE_QUOTED_NO_REPLY',
            customerId: custId,
            leadId: leadHifu,
            quoteEvent: { quoteId: 'q-hifu', productRef: 'Nâng cơ Hifu', quotedAt: '2026-12-16T01:00:00.000Z' },
          },
          async remove() {
            jobHifuRemoved = true;
          },
        },
      );

      const ordBuy = crypto.randomUUID();
      await db.order.create({
        data: {
          id: ordBuy,
          organizationId: orgId,
          customerId: custId,
          leadId: leadLaser,
          orderNumber: 'ORD-BUY-LASER',
          status: 'PAID',
          subtotal: 3500000,
          total: 3500000,
          orderedAt: new Date('2026-12-16T02:00:00Z'),
          items: { create: [{ name: 'Trị nám Laser', quantity: 1, unitPrice: 3500000, totalPrice: 3500000 }] },
          payments: { create: [{ organizationId: orgId, amount: 3500000, method: 'BANK_TRANSFER', status: 'COMPLETED', paidAt: new Date('2026-12-16T02:05:00Z') }] },
        },
      });

      const stopRes = await qfSvc.handleTransactionEventForStop({
        organizationId: orgId,
        sourceModel: 'FINANCE_ORDER',
        entityId: ordBuy,
        userId,
      });

      const dbLaser = await db.automationLog.findUnique({ where: { id: draftLaser } });
      const dbHifu = await db.automationLog.findUnique({ where: { id: draftHifu } });
      const dbTLaser = await db.crmTask.findUnique({ where: { id: taskLaser } });
      const dbTHifu = await db.crmTask.findUnique({ where: { id: taskHifu } });
      const dbTManual = await db.crmTask.findUnique({ where: { id: taskManual } });

      return {
        stopped: stopRes.stopped,
        cancelledDraftLogs: stopRes.cancelledDraftLogs,
        cancelledTasks: stopRes.cancelledTasks,
        preservedUnrelatedDrafts: stopRes.preservedUnrelatedDrafts,
        laserDraftStatus: dbLaser.status,
        laserStopReason: dbLaser.result.stopReason,
        laserTaskStatus: dbTLaser.status,
        hifuDraftStatus: dbHifu.status,
        hifuTaskStatus: dbTHifu.status,
        manualTaskStatus: dbTManual.status,
        jobLaserRemoved,
        jobHifuRemoved,
      };
    },
  },
  {
    title: '10.2 Gửi trùng sự kiện giao dịch an toàn idempotent (không huỷ nhầm draft còn lại)',
    input: { replayCount: 2 },
    expected: {
      secondStopped: true,
      secondCancelledDraftLogs: 0,
      otherDraftStatus: 'PENDING',
    },
    async run(resources) {
      const { db, qfSvc } = getState(resources);
      const { orgId } = await seedOrgUser(db, 'p10-idemp');
      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Tâm' } });
      const flowId = crypto.randomUUID();
      await db.automationFlow.create({
        data: {
          id: flowId,
          organizationId: orgId,
          name: 'Flow Idemp',
          triggerType: 'NO_REPLY',
          isActive: true,
          isPaused: false,
          delayMinutes: 1,
          triggerConfig: { scenario: 'PRICE_QUOTED_NO_REPLY', quoteFollowUp: { waitMinutes: 1 } },
        },
      });
      const draftL = crypto.randomUUID();
      const draftH = crypto.randomUUID();
      await db.automationLog.createMany({
        data: [
          {
            id: draftL,
            organizationId: orgId,
            automationFlowId: flowId,
            customerId: custId,
            channel: 'ZALO',
            status: 'PENDING',
            stepName: 'quote_followup_draft',
            renderedContent: 'Laser',
            idempotencyKey: 'idemp-l-' + orgId,
            result: { scenario: 'PRICE_QUOTED_NO_REPLY', isDraft: true, quoteId: 'ql', quoteEvent: { quoteId: 'ql', productRef: 'Laser', quotedAt: '2026-12-16T01:00:00.000Z' } },
          },
          {
            id: draftH,
            organizationId: orgId,
            automationFlowId: flowId,
            customerId: custId,
            channel: 'ZALO',
            status: 'PENDING',
            stepName: 'quote_followup_draft',
            renderedContent: 'Hifu',
            idempotencyKey: 'idemp-h-' + orgId,
            result: { scenario: 'PRICE_QUOTED_NO_REPLY', isDraft: true, quoteId: 'qh', quoteEvent: { quoteId: 'qh', productRef: 'Hifu', quotedAt: '2026-12-16T01:00:00.000Z' } },
          },
        ],
      });

      const ord = crypto.randomUUID();
      await db.order.create({
        data: {
          id: ord,
          organizationId: orgId,
          customerId: custId,
          orderNumber: 'ORD-IDEMP-1',
          status: 'PAID',
          subtotal: 2000000,
          total: 2000000,
          orderedAt: new Date('2026-12-16T02:00:00Z'),
          items: { create: [{ name: 'Laser', quantity: 1, unitPrice: 2000000, totalPrice: 2000000 }] },
          payments: { create: [{ organizationId: orgId, amount: 2000000, method: 'CASH', status: 'COMPLETED', paidAt: new Date('2026-12-16T02:05:00Z') }] },
        },
      });
      await qfSvc.handleTransactionEventForStop({ organizationId: orgId, sourceModel: 'FINANCE_ORDER', entityId: ord });
      const second = await qfSvc.handleTransactionEventForStop({ organizationId: orgId, sourceModel: 'FINANCE_ORDER', entityId: ord });
      const hAfter = await db.automationLog.findUnique({ where: { id: draftH } });

      return {
        secondStopped: second.stopped,
        secondCancelledDraftLogs: second.cancelledDraftLogs,
        otherDraftStatus: hAfter.status,
      };
    },
  },
  {
    title: '10.2 Kiểm tra pre-outbound khi COD Hifu vừa thu tiền trước lúc duyệt gửi',
    input: { codCollectedBeforeSend: 'SO-HIFU-COD' },
    expected: {
      senderCalled: false,
      stopped: true,
      hasPurchaseStopReason: true,
      reasonsCountMin1: true,
    },
    async run(resources) {
      const { db, qfSvc } = getState(resources);
      const { orgId, userId } = await seedOrgUser(db, 'p10-race');
      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Hoa Race' } });
      const flowId = crypto.randomUUID();
      await db.automationFlow.create({
        data: {
          id: flowId,
          organizationId: orgId,
          name: 'Flow Race',
          triggerType: 'NO_REPLY',
          isActive: true,
          isPaused: false,
          delayMinutes: 1,
          triggerConfig: { scenario: 'PRICE_QUOTED_NO_REPLY', quoteFollowUp: { waitMinutes: 1 } },
        },
      });
      const draftId = crypto.randomUUID();
      await db.automationLog.create({
        data: {
          id: draftId,
          organizationId: orgId,
          automationFlowId: flowId,
          customerId: custId,
          channel: 'ZALO',
          status: 'PENDING',
          stepName: 'quote_followup_draft',
          renderedContent: 'Nhắc Hifu',
          idempotencyKey: 'qf-race-' + orgId,
          result: {
            scenario: 'PRICE_QUOTED_NO_REPLY',
            isDraft: true,
            quoteId: 'q-hifu',
            quoteEvent: { quoteId: 'q-hifu', productRef: 'Nâng cơ Hifu', quotedAt: '2026-12-16T01:00:00.000Z' },
          },
        },
      });

      await db.salesOrder.create({
        data: {
          id: crypto.randomUUID(),
          organizationId: orgId,
          customerId: custId,
          code: 'SO-HIFU-COD',
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          paymentMethod: 'COD',
          customerName: 'Chị Hoa Race',
          subtotal: 5000000,
          total: 5000000,
          amountPaid: 5000000,
          createdAt: new Date('2026-12-16T02:20:00Z'),
          completedAt: new Date('2026-12-16T02:25:00Z'),
          items: { create: [{ productName: 'Nâng cơ Hifu', quantity: 1, unitPrice: 5000000, totalPrice: 5000000 }] },
          payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 5000000, method: 'COD', paidAt: new Date('2026-12-16T02:24:00Z') }] },
        },
      });

      let senderCalled = false;
      const res = await qfSvc.approveDraftAndSend(orgId, draftId, userId, async () => {
        senderCalled = true;
        return { success: true, messageId: 'blocked' };
      });
      const reasons = await qfSvc.listStopCancellationReasons(orgId);

      return {
        senderCalled,
        stopped: res.stopped,
        hasPurchaseStopReason: Array.isArray(res.stopReasons) && res.stopReasons.includes('CUSTOMER_PURCHASED'),
        reasonsCountMin1: reasons.length >= 1 && reasons.every((r) => Boolean(r.stopReason && r.cancellationReasonVi)),
      };
    },
  },
  {
    title: '10.3 Guardrail 403 chặn tự tạo ưu đãi/hoàn tiền/upsell/tự bật/template nháp & billing nền tảng',
    input: { unsafeFlags: ['autoCreatePromotion', 'autoIssueRefund', 'enableUpsell', 'autoActivate'], draftTemplate: true, platformBilling: true },
    expected: {
      rejectedStatuses: [403, 403, 403, 403, 403, 403, 403],
      flowIsActiveDefault: false,
      allowAutoCreatePromotion: false,
      allowAutoRefund: false,
      allowAutoUpsell: false,
    },
    async run(resources) {
      const { db, ppSvc } = getState(resources);
      const { orgId, userId } = await seedOrgUser(db, 'p10-guard');

      const tplDraft = crypto.randomUUID();
      const tplPromo = crypto.randomUUID();
      const tplApproved = crypto.randomUUID();
      await db.messageTemplate.createMany({
        data: [
          { id: tplDraft, organizationId: orgId, name: 'Draft', channel: 'ZALO', body: 'Nháp', approvalStatus: 'DRAFT' },
          { id: tplPromo, organizationId: orgId, name: 'Promo', channel: 'ZALO', body: 'Giảm thêm 30% cho bạn!', approvalStatus: 'APPROVED' },
          { id: tplApproved, organizationId: orgId, name: 'Ok', channel: 'ZALO', body: 'Chào {{name}}, hướng dẫn {{product}} ({{orderCode}}).', approvalStatus: 'APPROVED' },
        ],
      });

      const captureStatus = async (fn) => {
        try {
          await fn();
          return 200;
        } catch (e) {
          return e.status || 500;
        }
      };

      const statuses = [];
      statuses.push(await captureStatus(() => ppSvc.createDraftFlow(orgId, { messageTemplateId: tplApproved, autoCreatePromotion: true })));
      statuses.push(await captureStatus(() => ppSvc.createDraftFlow(orgId, { messageTemplateId: tplApproved, autoIssueRefund: true })));
      statuses.push(await captureStatus(() => ppSvc.createDraftFlow(orgId, { messageTemplateId: tplApproved, enableUpsell: true })));
      statuses.push(await captureStatus(() => ppSvc.createDraftFlow(orgId, { messageTemplateId: tplApproved, autoActivate: true })));
      statuses.push(await captureStatus(() => ppSvc.createDraftFlow(orgId, { messageTemplateId: tplDraft })));
      statuses.push(await captureStatus(() => ppSvc.createDraftFlow(orgId, { messageTemplateId: tplPromo })));

      const flow = await ppSvc.createDraftFlow(orgId, {
        name: 'Flow An Toàn',
        messageTemplateId: tplApproved,
        channel: 'ZALO',
        repurchaseCycleDays: 30,
      }, userId);

      const poId = crypto.randomUUID();
      await db.paymentOrder.create({
        data: {
          id: poId,
          code: 'MKTA-PP-1',
          organizationId: orgId,
          amountVnd: 1990000,
          status: 'PAID',
          transferContent: 'MKTA PP',
          bankCode: 'ACB',
          accountNumber: '7982468',
          accountName: 'AIBEEGO',
          expiresAt: new Date('2026-12-17T00:00:00Z'),
        },
      });
      statuses.push(await captureStatus(() => ppSvc.createDraftsFromTransaction(orgId, { flowId: flow.id, sourceModel: 'PLATFORM_PAYMENT_ORDER', entityId: poId })));

      return {
        rejectedStatuses: statuses,
        flowIsActiveDefault: flow.isActive,
        allowAutoCreatePromotion: flow.triggerConfig.safetyPolicy.allowAutoCreatePromotion,
        allowAutoRefund: flow.triggerConfig.safetyPolicy.allowAutoRefund,
        allowAutoUpsell: flow.triggerConfig.safetyPolicy.allowAutoUpsell,
      };
    },
  },
  {
    title: '10.3 Đơn hợp lệ sinh đủ 4 giai đoạn chăm sóc sau mua dạng nháp theo campaignType chuẩn',
    input: { items: ['Trị nám Laser', 'Serum phục hồi'], consentStatus: 'OPTED_IN' },
    expected: {
      createdCount: 4,
      confirmationType: 'transactional',
      usageGuideType: 'automation',
      repurchaseType: 'template',
    },
    async run(resources) {
      const { db, ppSvc } = getState(resources);
      const { orgId, userId } = await seedOrgUser(db, 'p10-4stages');

      const tplCare = crypto.randomUUID();
      const tplRep = crypto.randomUUID();
      await db.messageTemplate.createMany({
        data: [
          { id: tplCare, organizationId: orgId, name: 'Care', channel: 'ZALO', body: 'Xin chào {{name}}, xác nhận/hướng dẫn {{product}} ({{orderCode}}).', approvalStatus: 'APPROVED' },
          { id: tplRep, organizationId: orgId, name: 'Rep', channel: 'ZALO', body: 'Xin chào {{name}}, chu kỳ mới {{product}}.', approvalStatus: 'APPROVED' },
        ],
      });
      const flow = await ppSvc.createDraftFlow(orgId, {
        name: 'Care 4 Stages',
        messageTemplateId: tplCare,
        channel: 'ZALO',
        repurchaseCycleDays: 30,
      }, userId);

      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Hoa OptIn' } });
      await db.messagingContactIdentity.create({
        data: {
          organizationId: orgId,
          customerId: custId,
          channel: 'ZALO',
          externalUserId: 'z-optin-' + orgId,
          integrationScopeKey: 'zalo:oa1',
          consentStatus: 'OPTED_IN',
          optedOut: false,
          isBlocked: false,
        },
      });

      const soId = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soId,
          organizationId: orgId,
          customerId: custId,
          code: 'SO-4S-1',
          customerName: 'Chị Hoa OptIn',
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          paymentMethod: 'BANK_TRANSFER',
          subtotal: 5000000,
          total: 5000000,
          amountPaid: 5000000,
          createdAt: new Date('2026-12-16T00:55:00Z'),
          completedAt: new Date('2026-12-16T01:00:00Z'),
          items: {
            create: [
              { productName: 'Trị nám Laser', quantity: 1, unitPrice: 3500000, totalPrice: 3500000 },
              { productName: 'Serum phục hồi', quantity: 1, unitPrice: 1500000, totalPrice: 1500000 },
            ],
          },
          payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 5000000, paidAt: new Date('2026-12-16T01:00:00Z') }] },
        },
      });

      const prep = await ppSvc.createDraftsFromTransaction(orgId, {
        flowId: flow.id,
        sourceModel: 'SALES_ORDER',
        entityId: soId,
        repurchaseCycleDays: 30,
        stageTemplateIds: { REPURCHASE_TIMING: tplRep },
      }, userId);

      return {
        createdCount: prep.createdCount,
        confirmationType: prep.drafts.find((d) => d.stage === 'ORDER_CONFIRMATION').campaignType,
        usageGuideType: prep.drafts.find((d) => d.stage === 'USAGE_GUIDE').campaignType,
        repurchaseType: prep.drafts.find((d) => d.stage === 'REPURCHASE_TIMING').campaignType,
      };
    },
  },
  {
    title: '10.3 Khách thiếu consent marketing chỉ nhận 3 bước giao dịch/chăm sóc và bị chặn REPURCHASE_TIMING',
    input: { consentStatus: 'UNKNOWN' },
    expected: {
      createdCount: 3,
      blockedCount: 1,
      blockedReasonCode: 'REPURCHASE_MARKETING_CONSENT_REQUIRED',
    },
    async run(resources) {
      const { db, ppSvc } = getState(resources);
      const { orgId, userId } = await seedOrgUser(db, 'p10-noconsent');

      const tplCare = crypto.randomUUID();
      const tplRep = crypto.randomUUID();
      await db.messageTemplate.createMany({
        data: [
          { id: tplCare, organizationId: orgId, name: 'Care', channel: 'ZALO', body: 'Xác nhận {{product}} ({{orderCode}}) cho {{name}}.', approvalStatus: 'APPROVED' },
          { id: tplRep, organizationId: orgId, name: 'Rep', channel: 'ZALO', body: 'Nhắc lại {{product}} cho {{name}}.', approvalStatus: 'APPROVED' },
        ],
      });
      const flow = await ppSvc.createDraftFlow(orgId, { name: 'Care NC', messageTemplateId: tplCare, channel: 'ZALO' }, userId);

      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Anh Bình' } });
      await db.messagingContactIdentity.create({
        data: {
          organizationId: orgId,
          customerId: custId,
          channel: 'ZALO',
          externalUserId: 'z-nc-' + orgId,
          integrationScopeKey: 'zalo:oa1',
          consentStatus: 'UNKNOWN',
          optedOut: false,
          isBlocked: false,
        },
      });

      const soId = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soId,
          organizationId: orgId,
          customerId: custId,
          code: 'SO-NC-1',
          customerName: 'Anh Bình',
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          total: 2000000,
          amountPaid: 2000000,
          createdAt: new Date('2026-12-16T00:55:00Z'),
          completedAt: new Date('2026-12-16T01:00:00Z'),
          items: { create: [{ productName: 'Kem dưỡng', quantity: 1, unitPrice: 2000000, totalPrice: 2000000 }] },
          payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 2000000, paidAt: new Date('2026-12-16T01:00:00Z') }] },
        },
      });

      const prep = await ppSvc.createDraftsFromTransaction(orgId, {
        flowId: flow.id,
        sourceModel: 'SALES_ORDER',
        entityId: soId,
        stageTemplateIds: { REPURCHASE_TIMING: tplRep },
      });

      return {
        createdCount: prep.createdCount,
        blockedCount: prep.blockedStages.length,
        blockedReasonCode: prep.blockedStages[0].reasonCode,
      };
    },
  },
  {
    title: '10.3 Hoàn/trả một phần trên đơn hàng hạ cấp REPURCHASE_TIMING & giữ item chưa hoàn',
    input: { returnedItem: 'Serum phục hồi', keptItem: 'Trị nám Laser' },
    expected: {
      action: 'PAUSE_REPURCHASE_KEEP_ACTIVE_ITEMS',
      cancelledDrafts: 1,
      updatedDrafts: 3,
      hasHandoffTask: true,
      repurchaseSendOk: false,
    },
    async run(resources) {
      const { db, ppSvc } = getState(resources);
      const { orgId, userId } = await seedOrgUser(db, 'p10-partialref');

      const tplCare = crypto.randomUUID();
      const tplRep = crypto.randomUUID();
      await db.messageTemplate.createMany({
        data: [
          { id: tplCare, organizationId: orgId, name: 'Care', channel: 'ZALO', body: 'Xác nhận {{product}} ({{orderCode}}) cho {{name}}.', approvalStatus: 'APPROVED' },
          { id: tplRep, organizationId: orgId, name: 'Rep', channel: 'ZALO', body: 'Chu kỳ mới {{product}} cho {{name}}.', approvalStatus: 'APPROVED' },
        ],
      });
      const flow = await ppSvc.createDraftFlow(orgId, { name: 'Care PR', messageTemplateId: tplCare, channel: 'ZALO' }, userId);

      const custId = crypto.randomUUID();
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Thảo' } });
      await db.messagingContactIdentity.create({
        data: {
          organizationId: orgId,
          customerId: custId,
          channel: 'ZALO',
          externalUserId: 'z-pr-' + orgId,
          integrationScopeKey: 'zalo:oa1',
          consentStatus: 'OPTED_IN',
          optedOut: false,
          isBlocked: false,
        },
      });

      const soId = crypto.randomUUID();
      const serumId = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soId,
          organizationId: orgId,
          customerId: custId,
          code: 'SO-PR-1',
          customerName: 'Chị Thảo',
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          total: 5000000,
          amountPaid: 5000000,
          createdAt: new Date('2026-12-16T00:55:00Z'),
          completedAt: new Date('2026-12-16T01:00:00Z'),
          items: {
            create: [
              { productName: 'Trị nám Laser', quantity: 1, returnedQty: 0, unitPrice: 3500000, totalPrice: 3500000 },
              { id: serumId, productName: 'Serum phục hồi', quantity: 1, returnedQty: 0, unitPrice: 1500000, totalPrice: 1500000 },
            ],
          },
          payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 5000000, paidAt: new Date('2026-12-16T01:00:00Z') }] },
        },
      });

      const prep = await ppSvc.createDraftsFromTransaction(orgId, {
        flowId: flow.id,
        sourceModel: 'SALES_ORDER',
        entityId: soId,
        stageTemplateIds: { REPURCHASE_TIMING: tplRep },
      }, userId);

      await db.salesOrderItem.update({ where: { id: serumId }, data: { returnedQty: 1 } });
      await db.salesOrder.update({
        where: { id: soId },
        data: { status: 'PARTIALLY_RETURNED', paymentStatus: 'PARTIALLY_REFUNDED', amountPaid: 3500000 },
      });
      await db.salesPayment.create({
        data: { organizationId: orgId, orderId: soId, kind: 'REFUND', amount: 1500000, paidAt: new Date('2026-12-16T02:00:00Z') },
      });

      const adj = await ppSvc.adjustForTransactionOrComplaint(orgId, { sourceModel: 'SALES_ORDER', entityId: soId }, userId);
      const repDraftId = prep.drafts.find((d) => d.stage === 'REPURCHASE_TIMING').id;
      const repTry = await ppSvc.approveAndSendDraft(orgId, repDraftId, userId);

      return {
        action: adj.decision.action,
        cancelledDrafts: adj.cancelledDrafts,
        updatedDrafts: adj.updatedDrafts,
        hasHandoffTask: Boolean(adj.handoffTaskId),
        repurchaseSendOk: repTry.ok,
      };
    },
  },
  {
    title: '10.3 Khiếu nại/kích ứng từ hội thoại chặn gửi pre-outbound & huỷ toàn bộ draft đang chờ',
    input: { complaintMessage: 'Mình bị kích ứng da, yêu cầu hoàn tiền và khiếu nại bên shop!' },
    expected: {
      sentOnComplaint: false,
      stopped: true,
      decisionAction: 'CANCEL_CARE_AND_HANDOFF_COMPLAINT',
      pendingLeftForCustomer: 0,
    },
    async run(resources) {
      const { db, ppSvc } = getState(resources);
      const { orgId, userId } = await seedOrgUser(db, 'p10-complaint');

      const tplCare = crypto.randomUUID();
      await db.messageTemplate.create({
        data: { id: tplCare, organizationId: orgId, name: 'Care', channel: 'ZALO', body: 'Hướng dẫn {{product}} ({{orderCode}}) cho {{name}}.', approvalStatus: 'APPROVED' },
      });
      const flow = await ppSvc.createDraftFlow(orgId, { name: 'Care Comp', messageTemplateId: tplCare, channel: 'ZALO' }, userId);

      const custId = crypto.randomUUID();
      const extUserId = 'z-comp-' + orgId;
      await db.customer.create({ data: { id: custId, organizationId: orgId, name: 'Chị Trang Comp' } });
      await db.messagingContactIdentity.create({
        data: {
          organizationId: orgId,
          customerId: custId,
          channel: 'ZALO',
          externalUserId: extUserId,
          integrationScopeKey: 'zalo:oa1',
          consentStatus: 'OPTED_IN',
          optedOut: false,
          isBlocked: false,
        },
      });

      const soId = crypto.randomUUID();
      await db.salesOrder.create({
        data: {
          id: soId,
          organizationId: orgId,
          customerId: custId,
          code: 'SO-COMP-1',
          customerName: 'Chị Trang Comp',
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          total: 2000000,
          amountPaid: 2000000,
          createdAt: new Date('2026-12-16T00:55:00Z'),
          completedAt: new Date('2026-12-16T01:00:00Z'),
          items: { create: [{ productName: 'Kem trị nám', quantity: 1, unitPrice: 2000000, totalPrice: 2000000 }] },
          payments: { create: [{ organizationId: orgId, kind: 'PAYMENT', amount: 2000000, paidAt: new Date('2026-12-16T01:00:00Z') }] },
        },
      });

      const prep = await ppSvc.createDraftsFromTransaction(orgId, {
        flowId: flow.id,
        sourceModel: 'SALES_ORDER',
        entityId: soId,
      }, userId);
      const guideDraftId = prep.drafts.find((d) => d.stage === 'USAGE_GUIDE').id;

      const botId = crypto.randomUUID();
      await db.chatbotBot.create({ data: { id: botId, organizationId: orgId, botName: 'BotComp' } });
      const convId = crypto.randomUUID();
      await db.chatbotConversation.create({
        data: { id: convId, organizationId: orgId, botId, sessionId: 's-comp-' + orgId, externalUserId: extUserId },
      });
      await db.chatbotMessage.create({
        data: {
          id: crypto.randomUUID(),
          conversationId: convId,
          role: 'user',
          direction: 'INBOUND',
          senderType: 'CUSTOMER',
          message: 'Mình bị kích ứng da, yêu cầu hoàn tiền và khiếu nại bên shop!',
          createdAt: new Date('2026-12-16T02:30:00Z'),
        },
      });

      let sentOnComplaint = false;
      const approveRes = await ppSvc.approveAndSendDraft(orgId, guideDraftId, userId, async () => {
        sentOnComplaint = true;
        return { success: true, messageId: 'bad' };
      });
      const pendingLeft = (await ppSvc.listPendingDrafts(orgId)).filter((d) => d.customerId === custId);

      return {
        sentOnComplaint,
        stopped: approveRes.stopped,
        decisionAction: approveRes.decision.action,
        pendingLeftForCustomer: pendingLeft.length,
      };
    },
  },
];
