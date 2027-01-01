import type { CustomerIdentityKind, Prisma, PrismaClient } from '@prisma/client';
import {
  emailIdentityLock,
  lockCustomer360Identities,
  messagingIdentityLock,
  phoneIdentityLock,
  type Customer360IdentityLock,
} from './customer-360-lock';
import { claimCustomerIdentity, claimPrimaryEmailPhoneIdentities } from './customer-360-identities';
import { normalizeCustomerEmail, normalizeCustomerPhone } from './customer-normalize.util';

type MergeClient = PrismaClient | Prisma.TransactionClient;

export type CustomerMergeSnapshot = {
  version: 2;
  source: string;
  undoneAt?: string | null;
  undoneByUserId?: string | null;
  primaryBefore: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    phoneNormalized: string | null;
    emailNormalized: string | null;
    note: string | null;
    tags: string[];
    assignedEmployeeId: string | null;
    leadSourceId: string | null;
  };
  secondaryBefore: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    phoneNormalized: string | null;
    emailNormalized: string | null;
    isActive: boolean;
    mergedIntoId: string | null;
  };
  reassigned: {
    leadIds: string[];
    appointmentIds: string[];
    orderIds: string[];
    salesOrderIds: string[];
    crmTaskIds: string[];
    automationLogIds: string[];
    emailContactIds: string[];
    messagingIdentityIds: string[];
    campaignRecipientIds: string[];
    funnelEventIds: string[];
    outboxEventIds: string[];
    campaignIds: string[];
    identities: Array<{
      id: string;
      kind: CustomerIdentityKind;
      valueNormalized: string;
      valueRaw: string | null;
      channelAccountRef: string;
      isPrimary: boolean;
      source: string;
    }>;
  };
};

async function collectCustomerIdentityLocks(
  tx: MergeClient,
  organizationId: string,
  customerIds: string[],
): Promise<Customer360IdentityLock[]> {
  const customers = await tx.customer.findMany({
    where: { organizationId, id: { in: customerIds } },
    select: { emailNormalized: true, phoneNormalized: true },
  });
  const identities = await tx.customerIdentity.findMany({
    where: { organizationId, customerId: { in: customerIds } },
    select: { kind: true, valueNormalized: true, channelAccountRef: true },
  });
  const locks: Array<Customer360IdentityLock | null> = [];
  for (const c of customers) {
    locks.push(emailIdentityLock(c.emailNormalized));
    locks.push(phoneIdentityLock(c.phoneNormalized));
  }
  for (const ident of identities) {
    if (ident.kind === 'EMAIL') locks.push(emailIdentityLock(ident.valueNormalized));
    else if (ident.kind === 'PHONE') locks.push(phoneIdentityLock(ident.valueNormalized));
    else if (ident.kind === 'ZALO') {
      locks.push(messagingIdentityLock('ZALO', ident.valueNormalized, ident.channelAccountRef));
    } else if (ident.kind === 'FACEBOOK') {
      locks.push(messagingIdentityLock('FACEBOOK', ident.valueNormalized, ident.channelAccountRef));
    }
  }
  return locks.filter((l): l is Customer360IdentityLock => Boolean(l));
}

async function captureReassignableIds(
  tx: MergeClient,
  organizationId: string,
  fromId: string,
): Promise<CustomerMergeSnapshot['reassigned']> {
  const [
    leads,
    appointments,
    orders,
    salesOrders,
    crmTasks,
    automationLogs,
    emailContacts,
    messagingIdentities,
    campaignRecipients,
    funnelEvents,
    outboxEvents,
    campaignCustomers,
    identities,
  ] = await Promise.all([
    tx.lead.findMany({ where: { organizationId, customerId: fromId }, select: { id: true } }),
    tx.appointment.findMany({
      where: { organizationId, customerId: fromId },
      select: { id: true },
    }),
    tx.order.findMany({ where: { organizationId, customerId: fromId }, select: { id: true } }),
    tx.salesOrder.findMany({ where: { organizationId, customerId: fromId }, select: { id: true } }),
    tx.crmTask.findMany({ where: { organizationId, customerId: fromId }, select: { id: true } }),
    tx.automationLog.findMany({
      where: { organizationId, customerId: fromId },
      select: { id: true },
    }),
    tx.emailContact.findMany({
      where: { organizationId, customerId: fromId },
      select: { id: true },
    }),
    tx.messagingContactIdentity.findMany({
      where: { organizationId, customerId: fromId },
      select: { id: true },
    }),
    tx.messagingCampaignRecipient.findMany({
      where: { organizationId, customerId: fromId },
      select: { id: true },
    }),
    tx.marketingFunnelEvent.findMany({
      where: { organizationId, customerId: fromId },
      select: { id: true },
    }),
    tx.customerOutboxEvent.findMany({
      where: { organizationId, customerId: fromId },
      select: { id: true },
    }),
    tx.campaignCustomer.findMany({ where: { customerId: fromId }, select: { campaignId: true } }),
    tx.customerIdentity.findMany({
      where: { organizationId, customerId: fromId },
      select: {
        id: true,
        kind: true,
        valueNormalized: true,
        valueRaw: true,
        channelAccountRef: true,
        isPrimary: true,
        source: true,
      },
    }),
  ]);

  return {
    leadIds: leads.map((r) => r.id),
    appointmentIds: appointments.map((r) => r.id),
    orderIds: orders.map((r) => r.id),
    salesOrderIds: salesOrders.map((r) => r.id),
    crmTaskIds: crmTasks.map((r) => r.id),
    automationLogIds: automationLogs.map((r) => r.id),
    emailContactIds: emailContacts.map((r) => r.id),
    messagingIdentityIds: messagingIdentities.map((r) => r.id),
    campaignRecipientIds: campaignRecipients.map((r) => r.id),
    funnelEventIds: funnelEvents.map((r) => r.id),
    outboxEventIds: outboxEvents.map((r) => r.id),
    campaignIds: campaignCustomers.map((r) => r.campaignId),
    identities,
  };
}

/**
 * Reassign every CRM & Sales Customer FK from secondary → primary.
 * Google Ads `customerId` columns are Ads account IDs — never touched.
 * ChatbotConversation has no customerId; linkage follows MessagingContactIdentity.
 */
export async function reassignCustomerForeignKeys(
  tx: MergeClient,
  organizationId: string,
  fromId: string,
  toId: string,
): Promise<void> {
  if (fromId === toId) return;

  await tx.lead.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.appointment.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.order.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.salesOrder.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.crmTask.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.automationLog.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.emailContact.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.messagingContactIdentity.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.messagingCampaignRecipient.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.marketingFunnelEvent.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });
  await tx.customerOutboxEvent.updateMany({
    where: { organizationId, customerId: fromId },
    data: { customerId: toId },
  });

  await reassignCustomerIdentities(tx, organizationId, fromId, toId);
  await reassignCampaignCustomers(tx, fromId, toId);
}

async function reassignCustomerIdentities(
  tx: MergeClient,
  organizationId: string,
  fromId: string,
  toId: string,
) {
  const fromRows = await tx.customerIdentity.findMany({
    where: { organizationId, customerId: fromId },
  });
  for (const ident of fromRows) {
    const clash = await tx.customerIdentity.findUnique({
      where: {
        organizationId_kind_valueNormalized_channelAccountRef: {
          organizationId,
          kind: ident.kind,
          valueNormalized: ident.valueNormalized,
          channelAccountRef: ident.channelAccountRef,
        },
      },
    });
    if (clash && clash.id !== ident.id && clash.customerId === toId) {
      await tx.customerIdentity.delete({ where: { id: ident.id } });
      continue;
    }
    await tx.customerIdentity.update({
      where: { id: ident.id },
      data: { customerId: toId, isPrimary: false },
    });
  }
}

async function reassignCampaignCustomers(tx: MergeClient, fromId: string, toId: string) {
  const links = await tx.campaignCustomer.findMany({ where: { customerId: fromId } });
  for (const link of links) {
    const exists = await tx.campaignCustomer.findUnique({
      where: { campaignId_customerId: { campaignId: link.campaignId, customerId: toId } },
    });
    await tx.campaignCustomer.delete({
      where: { campaignId_customerId: { campaignId: link.campaignId, customerId: fromId } },
    });
    if (!exists) {
      await tx.campaignCustomer.create({
        data: { campaignId: link.campaignId, customerId: toId },
      });
    }
  }
}

export async function mergeCustomersSsot(
  tx: MergeClient,
  input: {
    organizationId: string;
    primaryId: string;
    secondaryId: string;
    mergedByUserId?: string | null;
    source?: string;
  },
): Promise<{ outboxId: string | null; mergeLogId: string | null }> {
  const { organizationId, primaryId, secondaryId } = input;
  if (primaryId === secondaryId) {
    throw new Error('Customer merge: không thể gộp cùng một hồ sơ');
  }

  const [primary, secondary] = await Promise.all([
    tx.customer.findFirst({ where: { id: primaryId, organizationId } }),
    tx.customer.findFirst({ where: { id: secondaryId, organizationId } }),
  ]);
  if (!primary || !secondary) {
    throw new Error('Customer merge: hồ sơ không tồn tại');
  }

  await lockCustomer360Identities(
    tx,
    organizationId,
    await collectCustomerIdentityLocks(tx, organizationId, [primaryId, secondaryId]),
  );

  const [freshPrimary, freshSecondary] = await Promise.all([
    tx.customer.findFirst({ where: { id: primaryId, organizationId } }),
    tx.customer.findFirst({ where: { id: secondaryId, organizationId } }),
  ]);
  if (!freshPrimary || !freshSecondary) {
    throw new Error('Customer merge: hồ sơ không tồn tại');
  }
  if (!freshPrimary.isActive || freshPrimary.mergedIntoId) {
    throw new Error('Customer merge: hồ sơ chính không còn hoạt động');
  }
  if (freshSecondary.mergedIntoId === primaryId && !freshSecondary.isActive) {
    return { outboxId: null, mergeLogId: null };
  }
  if (freshSecondary.mergedIntoId) {
    throw new Error('Customer merge: hồ sơ phụ đã được gộp vào hồ sơ khác');
  }

  await lockCustomer360Identities(
    tx,
    organizationId,
    await collectCustomerIdentityLocks(tx, organizationId, [primaryId, secondaryId]),
  );

  const reassigned = await captureReassignableIds(tx, organizationId, secondaryId);

  const snapshot: CustomerMergeSnapshot = {
    version: 2,
    source: input.source || 'crm_merge',
    undoneAt: null,
    undoneByUserId: null,
    primaryBefore: {
      id: freshPrimary.id,
      name: freshPrimary.name,
      phone: freshPrimary.phone,
      email: freshPrimary.email,
      phoneNormalized: freshPrimary.phoneNormalized,
      emailNormalized: freshPrimary.emailNormalized,
      note: freshPrimary.note,
      tags: freshPrimary.tags ?? [],
      assignedEmployeeId: freshPrimary.assignedEmployeeId,
      leadSourceId: freshPrimary.leadSourceId,
    },
    secondaryBefore: {
      id: freshSecondary.id,
      name: freshSecondary.name,
      phone: freshSecondary.phone,
      email: freshSecondary.email,
      phoneNormalized: freshSecondary.phoneNormalized,
      emailNormalized: freshSecondary.emailNormalized,
      isActive: freshSecondary.isActive,
      mergedIntoId: freshSecondary.mergedIntoId,
    },
    reassigned,
  };

  await reassignCustomerForeignKeys(tx, organizationId, secondaryId, primaryId);

  const nextPhone = freshPrimary.phone || freshSecondary.phone;
  const nextEmail = freshPrimary.email || freshSecondary.email;
  const mergedTags = [...new Set([...(freshPrimary.tags ?? []), ...(freshSecondary.tags ?? [])])];

  await tx.customer.update({
    where: { id: primaryId },
    data: {
      phone: nextPhone,
      email: nextEmail,
      phoneNormalized: normalizeCustomerPhone(nextPhone),
      emailNormalized: normalizeCustomerEmail(nextEmail),
      note:
        [freshPrimary.note, freshSecondary.note].filter(Boolean).join('\n---\n') ||
        freshPrimary.note,
      tags: mergedTags,
      assignedEmployeeId: freshPrimary.assignedEmployeeId || freshSecondary.assignedEmployeeId,
      leadSourceId: freshPrimary.leadSourceId || freshSecondary.leadSourceId,
    },
  });

  await tx.customer.update({
    where: { id: secondaryId },
    data: { isActive: false, mergedIntoId: primaryId },
  });

  await claimPrimaryEmailPhoneIdentities(tx, {
    organizationId,
    customerId: primaryId,
    emailRaw: nextEmail,
    phoneRaw: nextPhone,
    source: input.source || 'crm_merge',
    throwOnConflict: false,
  });

  const mergeLog = await tx.customerMergeLog.create({
    data: {
      organizationId,
      primaryId,
      secondaryId,
      mergedByUserId: input.mergedByUserId ?? undefined,
      snapshot: snapshot as unknown as Prisma.InputJsonValue,
    },
  });

  const idempotencyKey = `CUSTOMER_MERGED:${primaryId}:${secondaryId}:${mergeLog.id}`;
  try {
    const row = await tx.customerOutboxEvent.create({
      data: {
        organizationId,
        customerId: primaryId,
        eventType: 'CUSTOMER_MERGED',
        idempotencyKey,
        payload: {
          secondaryCustomerId: secondaryId,
          mergeLogId: mergeLog.id,
          email: nextEmail,
          phone: nextPhone,
        } as Prisma.InputJsonValue,
      },
    });
    return { outboxId: row.id, mergeLogId: mergeLog.id };
  } catch (err) {
    if ((err as { code?: string })?.code === 'P2002') {
      return { outboxId: null, mergeLogId: mergeLog.id };
    }
    throw err;
  }
}

/**
 * Hoàn tác gộp hồ sơ khách hàng theo snapshot đã lưu trong CustomerMergeLog.
 * Chỉ khôi phục đúng các bản ghi từng thuộc secondaryId trước khi gộp.
 */
export async function unmergeCustomerSsot(
  tx: MergeClient,
  input: {
    organizationId: string;
    mergeLogId: string;
    undoneByUserId?: string | null;
  },
): Promise<{
  idempotent: boolean;
  mergeLogId: string;
  primaryId: string;
  secondaryId: string;
  outboxId: string | null;
}> {
  const log = await tx.customerMergeLog.findFirst({
    where: { id: input.mergeLogId, organizationId: input.organizationId },
  });
  if (!log) {
    throw new Error('Customer unmerge: không tìm thấy lịch sử gộp');
  }
  const snap = (log.snapshot || {}) as Partial<CustomerMergeSnapshot>;
  if (snap.undoneAt) {
    return {
      idempotent: true,
      mergeLogId: log.id,
      primaryId: log.primaryId,
      secondaryId: log.secondaryId,
      outboxId: null,
    };
  }
  if (snap.version !== 2 || !snap.primaryBefore || !snap.secondaryBefore || !snap.reassigned) {
    throw new Error('Customer unmerge: snapshot lịch sử cũ không đủ dữ liệu để khôi phục tự động');
  }

  await lockCustomer360Identities(
    tx,
    input.organizationId,
    await collectCustomerIdentityLocks(tx, input.organizationId, [log.primaryId, log.secondaryId]),
  );

  await tx.customer.update({
    where: { id: log.secondaryId },
    data: {
      isActive: snap.secondaryBefore.isActive,
      mergedIntoId: snap.secondaryBefore.mergedIntoId,
      phone: snap.secondaryBefore.phone,
      email: snap.secondaryBefore.email,
      phoneNormalized: snap.secondaryBefore.phoneNormalized,
      emailNormalized: snap.secondaryBefore.emailNormalized,
    },
  });

  await tx.customer.update({
    where: { id: log.primaryId },
    data: {
      phone: snap.primaryBefore.phone,
      email: snap.primaryBefore.email,
      phoneNormalized: snap.primaryBefore.phoneNormalized,
      emailNormalized: snap.primaryBefore.emailNormalized,
      note: snap.primaryBefore.note,
      tags: snap.primaryBefore.tags,
      assignedEmployeeId: snap.primaryBefore.assignedEmployeeId,
      leadSourceId: snap.primaryBefore.leadSourceId,
    },
  });

  const r = snap.reassigned;
  if (r.leadIds.length) {
    await tx.lead.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.leadIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.appointmentIds.length) {
    await tx.appointment.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.appointmentIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.orderIds.length) {
    await tx.order.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.orderIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.salesOrderIds.length) {
    await tx.salesOrder.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.salesOrderIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.crmTaskIds.length) {
    await tx.crmTask.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.crmTaskIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.automationLogIds.length) {
    await tx.automationLog.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.automationLogIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.emailContactIds.length) {
    await tx.emailContact.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.emailContactIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.messagingIdentityIds.length) {
    await tx.messagingContactIdentity.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.messagingIdentityIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.campaignRecipientIds.length) {
    await tx.messagingCampaignRecipient.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.campaignRecipientIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }
  if (r.funnelEventIds.length) {
    await tx.marketingFunnelEvent.updateMany({
      where: {
        organizationId: input.organizationId,
        id: { in: r.funnelEventIds },
        customerId: log.primaryId,
      },
      data: { customerId: log.secondaryId },
    });
  }

  for (const ident of r.identities) {
    const ownedByPrimary = await tx.customerIdentity.findUnique({
      where: {
        organizationId_kind_valueNormalized_channelAccountRef: {
          organizationId: input.organizationId,
          kind: ident.kind,
          valueNormalized: ident.valueNormalized,
          channelAccountRef: ident.channelAccountRef,
        },
      },
    });
    if (ownedByPrimary && ownedByPrimary.customerId === log.primaryId) {
      await tx.customerIdentity.update({
        where: { id: ownedByPrimary.id },
        data: { customerId: log.secondaryId, isPrimary: ident.isPrimary },
      });
    } else if (!ownedByPrimary) {
      await claimCustomerIdentity(tx, {
        organizationId: input.organizationId,
        customerId: log.secondaryId,
        kind: ident.kind,
        valueNormalized: ident.valueNormalized,
        valueRaw: ident.valueRaw,
        channelAccountRef: ident.channelAccountRef,
        isPrimary: ident.isPrimary,
        source: ident.source,
      });
    }
  }

  for (const campaignId of r.campaignIds) {
    const existsSec = await tx.campaignCustomer.findUnique({
      where: { campaignId_customerId: { campaignId, customerId: log.secondaryId } },
    });
    if (!existsSec) {
      await tx.campaignCustomer.create({
        data: { campaignId, customerId: log.secondaryId },
      });
    }
  }

  const nextSnap: CustomerMergeSnapshot = {
    ...snap,
    undoneAt: new Date().toISOString(),
    undoneByUserId: input.undoneByUserId ?? null,
  } as CustomerMergeSnapshot;
  await tx.customerMergeLog.update({
    where: { id: log.id },
    data: { snapshot: nextSnap as unknown as Prisma.InputJsonValue },
  });

  const outbox = await tx.customerOutboxEvent.create({
    data: {
      organizationId: input.organizationId,
      customerId: log.secondaryId,
      eventType: 'CUSTOMER_UNMERGED',
      idempotencyKey: `CUSTOMER_UNMERGED:${log.id}`,
      payload: {
        mergeLogId: log.id,
        primaryCustomerId: log.primaryId,
        secondaryCustomerId: log.secondaryId,
      } as Prisma.InputJsonValue,
    },
  });

  return {
    idempotent: false,
    mergeLogId: log.id,
    primaryId: log.primaryId,
    secondaryId: log.secondaryId,
    outboxId: outbox.id,
  };
}
