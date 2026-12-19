import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  PaymentStatus,
  Prisma,
  mergeCustomersSsot,
  normalizeCustomerEmail,
  normalizeCustomerPhone,
  unmergeCustomerSsot,
} from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CustomerOutboxService } from '../customers/customer-outbox.service';
import { CustomerClassificationService } from '../customers/customer-classification.service';

@Injectable()
export class Customer360Service {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly customerOutbox?: CustomerOutboxService,
    @Optional() private readonly customerClassification?: CustomerClassificationService,
  ) {}

  async get360(organizationId: string, customerId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, organizationId, isActive: true },
      include: {
        leadSource: true,
        branch: true,
        assignedEmployee: true,
      },
    });
    if (!customer) throw new NotFoundException('Khách hàng không tồn tại');

    const [
      leads,
      appointments,
      orders,
      salesOrders,
      noteLogs,
      activities,
      tasks,
      messagingIdentities,
      emailContacts,
      mergeLogs,
    ] = await Promise.all([
      this.prisma.lead.findMany({
        where: { organizationId, customerId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          leadSource: true,
          assignedTo: true,
          attribution: true,
          stage: true,
        },
      }),
      this.prisma.appointment.findMany({
        where: { organizationId, customerId },
        orderBy: { scheduledAt: 'desc' },
        take: 50,
        include: {
          employee: true,
          service: true,
          branch: true,
          room: true,
          bed: true,
          adCampaign: { select: { id: true, name: true } },
        },
      }),
      this.prisma.order.findMany({
        where: { organizationId, customerId },
        orderBy: { orderedAt: 'desc' },
        take: 50,
        include: { items: true, payments: true },
      }),
      this.prisma.salesOrder.findMany({
        where: { organizationId, customerId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { items: true, payments: true },
      }),
      this.prisma.auditLog.findMany({
        where: {
          organizationId,
          entityType: 'CUSTOMER',
          entityId: customerId,
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { user: { select: { id: true, name: true } } },
      }),
      this.prisma.leadActivity.findMany({
        where: {
          organizationId,
          lead: { customerId },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.crmTask.findMany({
        where: { organizationId, customerId, status: 'OPEN' },
        orderBy: { dueAt: 'asc' },
        take: 50,
      }),
      this.prisma.messagingContactIdentity.findMany({
        where: { organizationId, customerId, mergedIntoId: null },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      }),
      this.prisma.emailContact.findMany({
        where: { organizationId, customerId },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      }),
      this.prisma.customerMergeLog.findMany({
        where: {
          organizationId,
          OR: [{ primaryId: customerId }, { secondaryId: customerId }],
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const leadIds = leads.map((l) => l.id);
    const linkedConvIds = messagingIdentities
      .map((m) => m.chatbotConversationId)
      .filter((v): v is string => Boolean(v));
    const conversations = await this.prisma.chatbotConversation.findMany({
      where: {
        organizationId,
        OR: [
          ...(linkedConvIds.length ? [{ id: { in: linkedConvIds } }] : []),
          ...(customer.phone ? [{ visitorPhone: customer.phone }] : []),
          ...(customer.phoneNormalized ? [{ visitorPhone: customer.phoneNormalized }] : []),
          ...(leadIds.length ? [{ linkedLeadId: { in: leadIds } }] : []),
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 50 } },
    });

    const totalSpend = orders.reduce((sum, o) => {
      const paid = o.payments
        .filter((p) => p.status === PaymentStatus.COMPLETED)
        .reduce((s, p) => s + Number(p.amount), 0);
      return sum + paid;
    }, 0);

    const servicesPurchased = orders.flatMap((o) =>
      o.items.map((i) => ({
        orderId: o.id,
        name: i.name,
        quantity: i.quantity,
        totalPrice: Number(i.totalPrice),
        orderedAt: o.orderedAt,
      })),
    );

    const timeline = [
      ...leads.map((l) => ({
        type: 'LEAD' as const,
        at: l.createdAt,
        title: `Lead: ${l.name}`,
        meta: { leadId: l.id, status: l.pipelineStatus },
      })),
      ...appointments.map((a) => ({
        type: 'APPOINTMENT' as const,
        at: a.scheduledAt,
        title: `Lịch hẹn ${a.status}`,
        meta: { appointmentId: a.id, status: a.status },
      })),
      ...orders.map((o) => ({
        type: 'ORDER' as const,
        at: o.orderedAt,
        title: `Đơn ${o.orderNumber}`,
        meta: { orderId: o.id, total: Number(o.total) },
      })),
      ...salesOrders.map((o) => ({
        type: 'ORDER' as const,
        at: o.createdAt,
        title: `Đơn bán ${o.code}`,
        meta: { salesOrderId: o.id, total: Number(o.total), status: o.status },
      })),
      ...activities.map((a) => ({
        type: 'ACTIVITY' as const,
        at: a.createdAt,
        title: a.action,
        meta: { from: a.fromValue, to: a.toValue },
      })),
      ...noteLogs.map((n) => ({
        type: 'NOTE' as const,
        at: n.createdAt,
        title: 'Ghi chú',
        meta: { content: (n.metadata as { content?: string })?.content },
      })),
      ...conversations.map((c) => ({
        type: 'CHAT' as const,
        at: c.updatedAt,
        title: `Hội thoại chatbot (${c.status})`,
        meta: { conversationId: c.id, humanTakeover: c.humanTakeover },
      })),
    ].sort((a, b) => b.at.getTime() - a.at.getTime());

    const consultationNotes = noteLogs
      .filter((n) => n.action === 'CONSULTATION_NOTE')
      .map((n) => ({
        id: n.id,
        content: (n.metadata as { content?: string })?.content ?? '',
        createdAt: n.createdAt.toISOString(),
        authorName: n.user?.name ?? null,
      }));

    const classification = this.customerClassification
      ? await this.customerClassification.classifyCustomer(organizationId, customerId)
      : null;

    return {
      customer,
      classification,
      source: customer.leadSource ?? customer.source,
      conversations,
      appointments,
      servicesPurchased,
      totalSpend,
      assignedEmployee: customer.assignedEmployee,
      leads,
      orders,
      salesOrders,
      emailContacts,
      messagingIdentities,
      mergeLogs,
      tasks,
      timeline,
      consultationNotes,
    };
  }

  /** Tìm trùng thận trọng theo SĐT/email chuẩn hóa — tuyệt đối không tìm trùng theo tên. */
  async findDuplicates(organizationId: string, customerId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, organizationId },
    });
    if (!customer) throw new NotFoundException('Khách hàng không tồn tại');

    const phoneNorm = customer.phoneNormalized || normalizeCustomerPhone(customer.phone);
    const emailNorm = customer.emailNormalized || normalizeCustomerEmail(customer.email);
    const or: Prisma.CustomerWhereInput[] = [];
    if (phoneNorm) {
      or.push({ phoneNormalized: phoneNorm });
      or.push({ phone: phoneNorm });
      if (customer.phone) or.push({ phone: customer.phone });
    }
    if (emailNorm) {
      or.push({ emailNormalized: emailNorm });
      or.push({ email: { equals: emailNorm, mode: 'insensitive' } });
    }
    if (!or.length) return [];

    const candidates = await this.prisma.customer.findMany({
      where: {
        organizationId,
        isActive: true,
        id: { not: customerId },
        mergedIntoId: null,
        OR: or,
      },
      take: 20,
      include: { branch: true, leadSource: true },
    });
    return candidates.filter((c) => {
      const cPhone = c.phoneNormalized || normalizeCustomerPhone(c.phone);
      const cEmail = c.emailNormalized || normalizeCustomerEmail(c.email);
      return Boolean((phoneNorm && cPhone === phoneNorm) || (emailNorm && cEmail === emailNorm));
    });
  }

  async mergeCustomers(
    organizationId: string,
    primaryId: string,
    secondaryId: string,
    userId?: string,
  ) {
    if (primaryId === secondaryId) {
      throw new BadRequestException('Không thể gộp cùng một hồ sơ');
    }

    let mergeResult: { outboxId: string | null; mergeLogId: string | null };
    try {
      mergeResult = await this.prisma.$transaction(
        (tx) =>
          mergeCustomersSsot(tx, {
            organizationId,
            primaryId,
            secondaryId,
            mergedByUserId: userId,
            source: 'crm_manual_merge',
          }),
        { timeout: 25_000, maxWait: 10_000 },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('không tồn tại')) throw new NotFoundException('Hồ sơ không tồn tại');
      throw new BadRequestException(msg);
    }

    if (mergeResult.outboxId) {
      await this.customerOutbox?.dispatch([mergeResult.outboxId]);
    }

    await this.audit.log({
      organizationId,
      userId,
      action: 'CUSTOMER_MERGED',
      entityType: 'CUSTOMER',
      entityId: primaryId,
      metadata: { secondaryId, mergeLogId: mergeResult.mergeLogId },
    });

    return this.get360(organizationId, primaryId);
  }

  async unmergeCustomer(organizationId: string, mergeLogId: string, userId?: string) {
    let result: Awaited<ReturnType<typeof unmergeCustomerSsot>>;
    try {
      result = await this.prisma.$transaction(
        (tx) =>
          unmergeCustomerSsot(tx, {
            organizationId,
            mergeLogId,
            undoneByUserId: userId,
          }),
        { timeout: 25_000, maxWait: 10_000 },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('không tìm thấy')) throw new NotFoundException('Lịch sử gộp không tồn tại');
      throw new BadRequestException(msg);
    }

    if (result.outboxId) {
      await this.customerOutbox?.dispatch([result.outboxId]);
    }

    await this.audit.log({
      organizationId,
      userId,
      action: 'CUSTOMER_UNMERGED',
      entityType: 'CUSTOMER_MERGE_LOG',
      entityId: mergeLogId,
      metadata: {
        primaryId: result.primaryId,
        secondaryId: result.secondaryId,
        idempotent: result.idempotent,
      },
    });

    return result;
  }

  async listMergeLogs(organizationId: string, customerId?: string) {
    return this.prisma.customerMergeLog.findMany({
      where: {
        organizationId,
        ...(customerId ? { OR: [{ primaryId: customerId }, { secondaryId: customerId }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
