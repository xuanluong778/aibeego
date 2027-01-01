import {
  CustomerIdentityKind,
  MessageChannel,
  type Prisma,
  type PrismaClient,
} from '@prisma/client';
import { normalizeCustomerEmail, normalizeCustomerPhone } from './customer-normalize.util';
import { buildIntegrationScopeKey } from './messaging-phone.util';

export type CustomerIdentityChannelRef = {
  pageId?: string | null;
  psid?: string | null;
};

export type CustomerZaloIdentityRef = {
  oaId?: string | null;
  userId?: string | null;
};

export type CustomerIdentityContractInput = {
  organizationId: string;
  customerId?: string | null;
  email?: string | null;
  phone?: string | null;
  messenger?: CustomerIdentityChannelRef | null;
  zalo?: CustomerZaloIdentityRef | null;
  /** Stored/logged only — NEVER used as a matching or merge criterion. */
  name?: string | null;
};

export type CustomerIdentityMatchKind = 'CUSTOMER_ID' | 'MESSENGER' | 'ZALO' | 'EMAIL' | 'PHONE';

export type CustomerIdentityConflict = {
  kind: CustomerIdentityMatchKind;
  valueNormalized: string;
  channelAccountRef: string;
  ownerCustomerIds: string[];
};

export type CustomerIdentityResolution = {
  status: 'MATCHED' | 'MISSING_IDENTITY' | 'AMBIGUOUS' | 'CONFLICT' | 'UNRESOLVED';
  matchedBy?: CustomerIdentityMatchKind;
  customerId: string | null;
  candidateCustomerIds: string[];
  conflicts: CustomerIdentityConflict[];
  normalized: {
    email: string | null;
    phone: string | null;
    messengerPageId: string | null;
    messengerPsid: string | null;
    zaloOaId: string | null;
    zaloUserId: string | null;
  };
  rawPreserved: {
    email: string | null;
    phone: string | null;
  };
  reason: string;
};

export type CustomerIdentityContractDb = Pick<
  Prisma.TransactionClient,
  'customer' | 'customerIdentity' | 'messagingContactIdentity'
>;

async function resolveActiveCanonicalCustomerId(
  db: CustomerIdentityContractDb,
  organizationId: string,
  candidateId: string,
): Promise<string | null> {
  let currentId = candidateId;
  const visited = new Set<string>();
  for (let hop = 0; hop < 5; hop++) {
    if (!currentId || visited.has(currentId)) return null;
    visited.add(currentId);
    const row = await db.customer.findFirst({
      where: { id: currentId, organizationId },
      select: { id: true, isActive: true, mergedIntoId: true },
    });
    if (!row) return null;
    if (row.mergedIntoId) {
      currentId = row.mergedIntoId;
      continue;
    }
    return row.isActive ? row.id : null;
  }
  return null;
}

async function resolveUniqueOwnerIds(
  db: CustomerIdentityContractDb,
  organizationId: string,
  rawIds: Array<string | null | undefined>,
): Promise<string[]> {
  const unique = [...new Set(rawIds.filter((v): v is string => Boolean(v)))];
  const active: string[] = [];
  for (const id of unique) {
    const resolved = await resolveActiveCanonicalCustomerId(db, organizationId, id);
    if (resolved && !active.includes(resolved)) {
      active.push(resolved);
    }
  }
  return active;
}

/**
 * Org-scoped Customer Identity Contract (Prompt 5.1).
 * Identifiers accepted: customerId, EMAIL, PHONE, MESSENGER(pageId, psid), ZALO(oaId, userId).
 * Never matches or merges by name; surfaces AMBIGUOUS, CONFLICT, and MISSING_IDENTITY explicitly.
 */
export async function resolveCustomerIdentityContract(
  db: CustomerIdentityContractDb,
  input: CustomerIdentityContractInput,
): Promise<CustomerIdentityResolution> {
  const organizationId = input.organizationId.trim();
  const rawEmail = input.email?.trim() || null;
  const rawPhone = input.phone?.trim() || null;
  const email = normalizeCustomerEmail(rawEmail);
  const phone = normalizeCustomerPhone(rawPhone);
  const messengerPageId = input.messenger?.pageId?.trim() || null;
  const messengerPsid = input.messenger?.psid?.trim() || null;
  const zaloOaId = input.zalo?.oaId?.trim() || null;
  const zaloUserId = input.zalo?.userId?.trim() || null;
  const customerIdInput = input.customerId?.trim() || null;

  const normalized = {
    email,
    phone,
    messengerPageId: messengerPageId && messengerPsid ? messengerPageId : null,
    messengerPsid: messengerPageId && messengerPsid ? messengerPsid : null,
    zaloOaId: zaloOaId && zaloUserId ? zaloOaId : null,
    zaloUserId: zaloOaId && zaloUserId ? zaloUserId : null,
  };
  const rawPreserved = { email: rawEmail, phone: rawPhone };

  const hasMessenger = Boolean(normalized.messengerPageId && normalized.messengerPsid);
  const hasZalo = Boolean(normalized.zaloOaId && normalized.zaloUserId);

  if (!customerIdInput && !email && !phone && !hasMessenger && !hasZalo) {
    return {
      status: 'MISSING_IDENTITY',
      customerId: null,
      candidateCustomerIds: [],
      conflicts: [],
      normalized,
      rawPreserved,
      reason:
        'Thiếu định danh hợp lệ (cần customerId, email, SĐT, Messenger Page+PSID hoặc Zalo OA+UID)',
    };
  }

  const hits: Array<{
    kind: CustomerIdentityMatchKind;
    valueNormalized: string;
    channelAccountRef: string;
    ownerIds: string[];
  }> = [];

  if (customerIdInput) {
    const ownerIds = await resolveUniqueOwnerIds(db, organizationId, [customerIdInput]);
    hits.push({
      kind: 'CUSTOMER_ID',
      valueNormalized: customerIdInput,
      channelAccountRef: '',
      ownerIds,
    });
  }

  if (hasMessenger) {
    const scopeKey = buildIntegrationScopeKey({
      channel: MessageChannel.MESSENGER,
      channelAccountRef: normalized.messengerPageId!,
    });
    const legacyScopeKey = `messenger_page:${normalized.messengerPageId!}`;
    const [ciRows, msgRows] = await Promise.all([
      db.customerIdentity.findMany({
        where: {
          organizationId,
          kind: CustomerIdentityKind.FACEBOOK,
          valueNormalized: normalized.messengerPsid!,
          channelAccountRef: normalized.messengerPageId!,
        },
        select: { customerId: true },
      }),
      db.messagingContactIdentity.findMany({
        where: {
          organizationId,
          channel: MessageChannel.MESSENGER,
          externalUserId: normalized.messengerPsid!,
          integrationScopeKey: { in: [scopeKey, legacyScopeKey] },
          mergedIntoId: null,
          customerId: { not: null },
        },
        select: { customerId: true },
      }),
    ]);
    const ownerIds = await resolveUniqueOwnerIds(db, organizationId, [
      ...ciRows.map((r) => r.customerId),
      ...msgRows.map((r) => r.customerId),
    ]);
    hits.push({
      kind: 'MESSENGER',
      valueNormalized: normalized.messengerPsid!,
      channelAccountRef: normalized.messengerPageId!,
      ownerIds,
    });
  }

  if (hasZalo) {
    const scopeKey = buildIntegrationScopeKey({
      channel: MessageChannel.ZALO,
      channelAccountRef: normalized.zaloOaId!,
    });
    const [ciRows, msgRows] = await Promise.all([
      db.customerIdentity.findMany({
        where: {
          organizationId,
          kind: CustomerIdentityKind.ZALO,
          valueNormalized: normalized.zaloUserId!,
          channelAccountRef: normalized.zaloOaId!,
        },
        select: { customerId: true },
      }),
      db.messagingContactIdentity.findMany({
        where: {
          organizationId,
          channel: MessageChannel.ZALO,
          externalUserId: normalized.zaloUserId!,
          integrationScopeKey: scopeKey,
          mergedIntoId: null,
          customerId: { not: null },
        },
        select: { customerId: true },
      }),
    ]);
    const ownerIds = await resolveUniqueOwnerIds(db, organizationId, [
      ...ciRows.map((r) => r.customerId),
      ...msgRows.map((r) => r.customerId),
    ]);
    hits.push({
      kind: 'ZALO',
      valueNormalized: normalized.zaloUserId!,
      channelAccountRef: normalized.zaloOaId!,
      ownerIds,
    });
  }

  if (email) {
    const [ciRows, custRows] = await Promise.all([
      db.customerIdentity.findMany({
        where: {
          organizationId,
          kind: CustomerIdentityKind.EMAIL,
          valueNormalized: email,
          channelAccountRef: '',
        },
        select: { customerId: true },
      }),
      db.customer.findMany({
        where: {
          organizationId,
          isActive: true,
          mergedIntoId: null,
          OR: [{ emailNormalized: email }, { email: { equals: email, mode: 'insensitive' } }],
        },
        select: { id: true },
        take: 10,
      }),
    ]);
    const ownerIds = await resolveUniqueOwnerIds(db, organizationId, [
      ...ciRows.map((r) => r.customerId),
      ...custRows.map((c) => c.id),
    ]);
    hits.push({
      kind: 'EMAIL',
      valueNormalized: email,
      channelAccountRef: '',
      ownerIds,
    });
  }

  if (phone) {
    const [ciRows, custRows] = await Promise.all([
      db.customerIdentity.findMany({
        where: {
          organizationId,
          kind: CustomerIdentityKind.PHONE,
          valueNormalized: phone,
          channelAccountRef: '',
        },
        select: { customerId: true },
      }),
      db.customer.findMany({
        where: {
          organizationId,
          isActive: true,
          mergedIntoId: null,
          OR: [{ phoneNormalized: phone }, { phone }, ...(rawPhone ? [{ phone: rawPhone }] : [])],
        },
        select: { id: true, phoneNormalized: true, phone: true },
        take: 10,
      }),
    ]);
    const verifiedPhoneCustIds = custRows
      .filter((c) => (c.phoneNormalized || normalizeCustomerPhone(c.phone)) === phone)
      .map((c) => c.id);
    const ownerIds = await resolveUniqueOwnerIds(db, organizationId, [
      ...ciRows.map((r) => r.customerId),
      ...verifiedPhoneCustIds,
    ]);
    hits.push({
      kind: 'PHONE',
      valueNormalized: phone,
      channelAccountRef: '',
      ownerIds,
    });
  }

  const ambiguousHits = hits.filter((h) => h.ownerIds.length > 1);
  const allCandidateIds = [...new Set(hits.flatMap((h) => h.ownerIds))];

  if (ambiguousHits.length > 0) {
    return {
      status: 'AMBIGUOUS',
      customerId: null,
      candidateCustomerIds: allCandidateIds,
      conflicts: ambiguousHits.map((h) => ({
        kind: h.kind,
        valueNormalized: h.valueNormalized,
        channelAccountRef: h.channelAccountRef,
        ownerCustomerIds: h.ownerIds,
      })),
      normalized,
      rawPreserved,
      reason: 'Một định danh khớp nhiều hồ sơ khách hàng khác nhau — không tự gộp',
    };
  }

  if (allCandidateIds.length > 1) {
    const matchedHits = hits.filter((h) => h.ownerIds.length === 1);
    return {
      status: 'CONFLICT',
      customerId: null,
      candidateCustomerIds: allCandidateIds,
      conflicts: matchedHits.map((h) => ({
        kind: h.kind,
        valueNormalized: h.valueNormalized,
        channelAccountRef: h.channelAccountRef,
        ownerCustomerIds: h.ownerIds,
      })),
      normalized,
      rawPreserved,
      reason: 'Các định danh trỏ tới nhiều hồ sơ khách hàng khác nhau — cần xử lý thủ công',
    };
  }

  if (allCandidateIds.length === 1) {
    const winner = hits.find((h) => h.ownerIds.length === 1)!;
    return {
      status: 'MATCHED',
      matchedBy: winner.kind,
      customerId: allCandidateIds[0]!,
      candidateCustomerIds: allCandidateIds,
      conflicts: [],
      normalized,
      rawPreserved,
      reason: `Khớp duy nhất qua ${winner.kind}`,
    };
  }

  return {
    status: 'UNRESOLVED',
    customerId: null,
    candidateCustomerIds: [],
    conflicts: [],
    normalized,
    rawPreserved,
    reason: 'Định danh hợp lệ nhưng chưa gắn hồ sơ khách hàng trong tổ chức',
  };
}

export type BackfillModuleName =
  'lead' | 'messaging_identity' | 'email_contact' | 'appointment' | 'sales_order';

export type BackfillReportEntry = {
  module: BackfillModuleName;
  recordId: string;
  category: 'linkable' | 'needsCreate' | 'missingIdentity' | 'ambiguous' | 'conflicts';
  targetCustomerId: string | null;
  candidateCustomerIds: string[];
  matchedBy?: CustomerIdentityResolution['matchedBy'];
  reason: string;
  rawPreserved: CustomerIdentityResolution['rawPreserved'];
  conflicts?: CustomerIdentityResolution['conflicts'];
};

export type CustomerIdentityBackfillReport = {
  dryRun: true;
  organizationId: string;
  generatedAt: string;
  counts: {
    scanned: number;
    linkable: number;
    needsCreate: number;
    missingIdentity: number;
    ambiguous: number;
    conflicts: number;
  };
  byModule: Record<
    BackfillModuleName,
    {
      scanned: number;
      linkable: number;
      needsCreate: number;
      missingIdentity: number;
      ambiguous: number;
      conflicts: number;
    }
  >;
  items: BackfillReportEntry[];
};

function parseScopeAccountRef(integrationScopeKey: string): string {
  const idx = integrationScopeKey.indexOf(':');
  return idx >= 0 ? integrationScopeKey.slice(idx + 1) : '';
}

/**
 * Dry-run read-only scan across Lead, MessagingContactIdentity, EmailContact, Appointment, and SalesOrder.
 * Performs ZERO writes and classifies each unlinked/stale record for controlled backfill or manual conflict resolution.
 */
export async function dryRunCustomerIdentityBackfill(
  db: PrismaClient | Prisma.TransactionClient,
  organizationId: string,
  options?: { limitPerModule?: number },
): Promise<CustomerIdentityBackfillReport> {
  const take = Math.max(1, Math.min(options?.limitPerModule ?? 500, 2000));
  const items: BackfillReportEntry[] = [];
  const byModule: CustomerIdentityBackfillReport['byModule'] = {
    lead: {
      scanned: 0,
      linkable: 0,
      needsCreate: 0,
      missingIdentity: 0,
      ambiguous: 0,
      conflicts: 0,
    },
    messaging_identity: {
      scanned: 0,
      linkable: 0,
      needsCreate: 0,
      missingIdentity: 0,
      ambiguous: 0,
      conflicts: 0,
    },
    email_contact: {
      scanned: 0,
      linkable: 0,
      needsCreate: 0,
      missingIdentity: 0,
      ambiguous: 0,
      conflicts: 0,
    },
    appointment: {
      scanned: 0,
      linkable: 0,
      needsCreate: 0,
      missingIdentity: 0,
      ambiguous: 0,
      conflicts: 0,
    },
    sales_order: {
      scanned: 0,
      linkable: 0,
      needsCreate: 0,
      missingIdentity: 0,
      ambiguous: 0,
      conflicts: 0,
    },
  };

  const pushEntry = (entry: BackfillReportEntry) => {
    items.push(entry);
    byModule[entry.module].scanned += 1;
    byModule[entry.module][entry.category] += 1;
  };

  const classifyFromResolution = (
    module: BackfillModuleName,
    recordId: string,
    res: CustomerIdentityResolution,
  ) => {
    if (res.status === 'MATCHED') {
      pushEntry({
        module,
        recordId,
        category: 'linkable',
        targetCustomerId: res.customerId,
        candidateCustomerIds: res.candidateCustomerIds,
        matchedBy: res.matchedBy,
        reason: res.reason,
        rawPreserved: res.rawPreserved,
      });
    } else if (res.status === 'UNRESOLVED') {
      pushEntry({
        module,
        recordId,
        category: 'needsCreate',
        targetCustomerId: null,
        candidateCustomerIds: [],
        reason: res.reason,
        rawPreserved: res.rawPreserved,
      });
    } else if (res.status === 'AMBIGUOUS') {
      pushEntry({
        module,
        recordId,
        category: 'ambiguous',
        targetCustomerId: null,
        candidateCustomerIds: res.candidateCustomerIds,
        reason: res.reason,
        rawPreserved: res.rawPreserved,
      });
    } else if (res.status === 'CONFLICT') {
      pushEntry({
        module,
        recordId,
        category: 'conflicts',
        targetCustomerId: null,
        candidateCustomerIds: res.candidateCustomerIds,
        reason: res.reason,
        rawPreserved: res.rawPreserved,
        conflicts: res.conflicts,
      });
    } else {
      pushEntry({
        module,
        recordId,
        category: 'missingIdentity',
        targetCustomerId: null,
        candidateCustomerIds: [],
        reason: res.reason,
        rawPreserved: res.rawPreserved,
      });
    }
  };

  const [leads, msgIdentities, emailContacts, appointments, mergedOrders] = await Promise.all([
    db.lead.findMany({
      where: { organizationId, customerId: null },
      select: { id: true, email: true, phone: true },
      take,
    }),
    db.messagingContactIdentity.findMany({
      where: { organizationId, customerId: null, mergedIntoId: null },
      select: {
        id: true,
        channel: true,
        integrationScopeKey: true,
        externalUserId: true,
        phoneRaw: true,
        phoneNormalized: true,
      },
      take,
    }),
    db.emailContact.findMany({
      where: { organizationId, customerId: null },
      select: { id: true, email: true, phone: true, leadId: true },
      take,
    }),
    db.appointment.findMany({
      where: { organizationId, customerId: null },
      select: {
        id: true,
        leadId: true,
        lead: { select: { id: true, customerId: true, email: true, phone: true } },
      },
      take,
    }),
    db.salesOrder.findMany({
      where: {
        organizationId,
        customer: { OR: [{ mergedIntoId: { not: null } }, { isActive: false }] },
      },
      select: { id: true, customerId: true },
      take,
    }),
  ]);

  for (const lead of leads) {
    const res = await resolveCustomerIdentityContract(db, {
      organizationId,
      email: lead.email,
      phone: lead.phone,
    });
    classifyFromResolution('lead', lead.id, res);
  }

  for (const msg of msgIdentities) {
    const accountRef = parseScopeAccountRef(msg.integrationScopeKey);
    const input: CustomerIdentityContractInput = {
      organizationId,
      phone: msg.phoneRaw || msg.phoneNormalized,
    };
    if (msg.channel === MessageChannel.MESSENGER) {
      input.messenger = { pageId: accountRef, psid: msg.externalUserId };
    } else if (msg.channel === MessageChannel.ZALO) {
      input.zalo = { oaId: accountRef, userId: msg.externalUserId };
    }
    const res = await resolveCustomerIdentityContract(db, input);
    classifyFromResolution('messaging_identity', msg.id, res);
  }

  for (const contact of emailContacts) {
    let leadCustomerId: string | null = null;
    if (contact.leadId) {
      const lead = await db.lead.findFirst({
        where: { id: contact.leadId, organizationId },
        select: { customerId: true },
      });
      leadCustomerId = lead?.customerId ?? null;
    }
    const res = await resolveCustomerIdentityContract(db, {
      organizationId,
      customerId: leadCustomerId,
      email: contact.email,
      phone: contact.phone,
    });
    classifyFromResolution('email_contact', contact.id, res);
  }

  for (const appt of appointments) {
    const res = await resolveCustomerIdentityContract(db, {
      organizationId,
      customerId: appt.lead?.customerId ?? null,
      email: appt.lead?.email ?? null,
      phone: appt.lead?.phone ?? null,
    });
    classifyFromResolution('appointment', appt.id, res);
  }

  for (const so of mergedOrders) {
    const res = await resolveCustomerIdentityContract(db, {
      organizationId,
      customerId: so.customerId,
    });
    classifyFromResolution('sales_order', so.id, res);
  }

  const counts = {
    scanned: items.length,
    linkable: items.filter((i) => i.category === 'linkable').length,
    needsCreate: items.filter((i) => i.category === 'needsCreate').length,
    missingIdentity: items.filter((i) => i.category === 'missingIdentity').length,
    ambiguous: items.filter((i) => i.category === 'ambiguous').length,
    conflicts: items.filter((i) => i.category === 'conflicts').length,
  };

  return {
    dryRun: true,
    organizationId,
    generatedAt: new Date().toISOString(),
    counts,
    byModule,
    items,
  };
}
