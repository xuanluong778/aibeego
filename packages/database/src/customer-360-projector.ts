import {
  CustomerIdentityKind,
  EmailContactStatus,
  EmailSuppressionReason,
  MessagingIdentityLinkSource,
  type Prisma,
  type PrismaClient,
} from '@prisma/client';
import { claimCustomerIdentity, claimPrimaryEmailPhoneIdentities } from './customer-360-identities';
import { reassignCustomerForeignKeys } from './customer-360-merge';
import { normalizeCustomerEmail, normalizeCustomerPhone } from './customer-normalize.util';
import {
  emailIdentityLock,
  lockCustomer360Identities,
  messagingIdentityLock,
  phoneIdentityLock,
  type Customer360IdentityLock,
} from './customer-360-lock';

export type Customer360Client = PrismaClient | Prisma.TransactionClient;

export type CustomerOutboxPayload = {
  organizationId?: string;
  customerId?: string;
  eventType?: string;
  previousEmail?: string | null;
  previousPhone?: string | null;
  email?: string | null;
  phone?: string | null;
  primaryCustomerId?: string | null;
  secondaryCustomerId?: string | null;
  source?: string | null;
  sourceUpdatedAt?: string | null;
  actorUserId?: string | null;
};

type ProjectionOpts = {
  source?: string | null;
  sourceUpdatedAt?: Date | null;
};

function parseValidDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

function isTargetFresher(
  targetUpdatedAt: Date | null | undefined,
  compareAt: Date | null,
): boolean {
  if (!targetUpdatedAt || !compareAt) return false;
  return targetUpdatedAt.getTime() > compareAt.getTime();
}

/** Never overwrite unsubscribe / bounce / complaint consent from CRM projection. */
const CONSENT_LOCKED = new Set<EmailContactStatus>([
  EmailContactStatus.UNSUBSCRIBED,
  EmailContactStatus.BOUNCED,
]);

function statusFromSuppression(reason: EmailSuppressionReason): EmailContactStatus {
  if (reason === EmailSuppressionReason.BOUNCE) return EmailContactStatus.BOUNCED;
  // COMPLAINT / UNSUBSCRIBE / MANUAL → UNSUBSCRIBED (no COMPLAINED enum on EmailContact)
  return EmailContactStatus.UNSUBSCRIBED;
}

function isConsentLocked(
  status: EmailContactStatus,
  suppression: { reason: EmailSuppressionReason } | null,
): boolean {
  if (CONSENT_LOCKED.has(status)) return true;
  if (!suppression) return false;
  return (
    suppression.reason === EmailSuppressionReason.COMPLAINT ||
    suppression.reason === EmailSuppressionReason.UNSUBSCRIBE ||
    suppression.reason === EmailSuppressionReason.BOUNCE
  );
}

async function projectEmailContact(
  prisma: Customer360Client,
  organizationId: string,
  customerId: string,
  opts?: ProjectionOpts,
) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, organizationId },
  });
  if (!customer) return { skipped: 'customer_missing' as const };
  const email = normalizeCustomerEmail(customer.email) || customer.emailNormalized;
  if (!email) return { skipped: 'no_email' as const };

  const suppression = await prisma.emailSuppression.findUnique({
    where: { organizationId_email: { organizationId, email } },
  });
  const suppressedStatus = suppression ? statusFromSuppression(suppression.reason) : null;

  const ownedSameEmail = await prisma.emailContact.findFirst({
    where: { organizationId, customerId, email },
  });
  const byEmail = await prisma.emailContact.findFirst({
    where: { organizationId, email },
  });

  if (byEmail && byEmail.customerId && byEmail.customerId !== customerId) {
    return {
      skipped: 'email_owned_by_other_customer' as const,
      otherCustomerId: byEmail.customerId,
    };
  }

  const target = ownedSameEmail ?? byEmail;
  if (target) {
    const locked = isConsentLocked(target.status, suppression);
    // Stale protection: do not overwrite newer EmailContact fields with older customer/event state.
    const compareAt = opts?.sourceUpdatedAt ?? customer.updatedAt;
    const fresherEmailRow =
      isTargetFresher(target.updatedAt, customer.updatedAt) ||
      isTargetFresher(target.updatedAt, compareAt);
    const nextName = fresherEmailRow ? target.name || customer.name : customer.name || target.name;
    const nextPhone = fresherEmailRow
      ? target.phone || customer.phone
      : customer.phone || target.phone;
    const nextSource = target.source || opts?.source || 'CRM';

    if (
      target.customerId === customerId &&
      target.name === nextName &&
      target.phone === nextPhone &&
      target.source === nextSource
    ) {
      return {
        unchanged: true,
        contactId: target.id,
        consentPreserved: locked,
        skippedStaleOverwrite: fresherEmailRow || undefined,
      };
    }

    await prisma.emailContact.update({
      where: { id: target.id },
      data: {
        name: nextName,
        phone: nextPhone,
        customerId,
        source: nextSource,
        // status intentionally omitted — preserve UNSUBSCRIBED/BOUNCED/complaint mapping
      },
    });
    return {
      updated: target.id,
      consentPreserved: locked,
      skippedStaleOverwrite: fresherEmailRow || undefined,
    };
  }

  const created = await prisma.emailContact.create({
    data: {
      organizationId,
      email,
      name: customer.name,
      phone: customer.phone,
      customerId,
      source: opts?.source || 'CRM',
      status: suppressedStatus ?? EmailContactStatus.SUBSCRIBED,
      unsubscribedAt: suppressedStatus === EmailContactStatus.UNSUBSCRIBED ? new Date() : undefined,
    },
  });
  return { created: created.id, consentFromSuppression: Boolean(suppressedStatus) };
}

async function projectMessagingLinks(
  prisma: Customer360Client,
  organizationId: string,
  customerId: string,
) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, organizationId },
  });
  if (!customer) return { linked: 0 };
  const phone = customer.phoneNormalized || normalizeCustomerPhone(customer.phone);
  if (!phone) return { linked: 0 };

  const activePhoneOwners = await prisma.customer.count({
    where: {
      organizationId,
      isActive: true,
      mergedIntoId: null,
      phoneNormalized: phone,
    },
  });
  if (activePhoneOwners > 1) {
    return { linked: 0, skippedAmbiguousPhone: true };
  }

  const identities = await prisma.messagingContactIdentity.findMany({
    where: {
      organizationId,
      phoneNormalized: phone,
      mergedIntoId: null,
      OR: [{ customerId: null }, { customerId }],
    },
  });

  const locks: Customer360IdentityLock[] = [
    emailIdentityLock(customer.emailNormalized),
    phoneIdentityLock(phone),
  ].filter((l): l is Customer360IdentityLock => Boolean(l));
  for (const identity of identities) {
    const isMessenger = identity.channel === 'MESSENGER';
    const isZalo = identity.channel === 'ZALO';
    if (!isMessenger && !isZalo) continue;
    if (isMessenger && !identity.phoneVerifiedAt) continue;
    const kind = isZalo ? 'ZALO' : 'FACEBOOK';
    const ref = identity.integrationScopeKey.split(':').slice(1).join(':') || '';
    const lock = messagingIdentityLock(kind, identity.externalUserId, ref);
    if (lock) locks.push(lock);
  }
  if (typeof (prisma as { $executeRaw?: unknown }).$executeRaw === 'function') {
    await lockCustomer360Identities(
      prisma as { $executeRaw: Prisma.TransactionClient['$executeRaw'] },
      organizationId,
      locks,
    );
  }

  let linked = 0;
  for (const identity of identities) {
    const isMessenger = identity.channel === 'MESSENGER';
    const isZalo = identity.channel === 'ZALO';
    if (!isMessenger && !isZalo) continue;
    if (isMessenger && !identity.phoneVerifiedAt) continue;
    if (identity.customerId && identity.customerId !== customerId) continue;

    if (!identity.customerId) {
      await prisma.messagingContactIdentity.update({
        where: { id: identity.id },
        data: {
          customerId,
          linkSource: identity.phoneVerifiedAt
            ? MessagingIdentityLinkSource.PHONE_VERIFIED
            : MessagingIdentityLinkSource.CUSTOMER_ID,
        },
      });
      linked += 1;
    }

    const kind = isZalo ? CustomerIdentityKind.ZALO : CustomerIdentityKind.FACEBOOK;
    const ref = identity.integrationScopeKey.split(':').slice(1).join(':') || '';
    await claimCustomerIdentity(prisma, {
      organizationId,
      customerId,
      kind,
      valueNormalized: identity.externalUserId,
      valueRaw: identity.externalUserId,
      channelAccountRef: ref,
      verifiedAt: identity.phoneVerifiedAt,
      source: 'messaging_link',
    });
  }
  return { linked };
}

async function projectConvertedLeads(
  prisma: Customer360Client,
  organizationId: string,
  customerId: string,
  opts?: ProjectionOpts,
) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, organizationId },
  });
  if (!customer) return { updated: 0, skippedStale: 0 };

  const leads = await prisma.lead.findMany({
    where: { organizationId, customerId },
    select: { id: true, email: true, phone: true, updatedAt: true },
  });
  let updated = 0;
  let skippedStale = 0;
  const compareAt = opts?.sourceUpdatedAt ?? customer.updatedAt;
  for (const lead of leads) {
    if (
      isTargetFresher(lead.updatedAt, customer.updatedAt) ||
      isTargetFresher(lead.updatedAt, compareAt)
    ) {
      skippedStale += 1;
      continue;
    }
    const nextEmail = customer.email ?? lead.email;
    const nextPhone = customer.phone ?? lead.phone;
    if (nextEmail === lead.email && nextPhone === lead.phone) continue;
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        email: nextEmail,
        phone: nextPhone,
      },
    });
    updated += 1;
  }
  return { updated, skippedStale };
}

async function projectSingleCustomerSnapshot(
  prisma: Customer360Client,
  organizationId: string,
  customerId: string,
  opts: { source: string; sourceUpdatedAt: Date | null },
) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, organizationId },
  });
  if (!customer) return { skipped: 'customer_missing' as const };

  if (typeof (prisma as { $executeRaw?: unknown }).$executeRaw === 'function') {
    await lockCustomer360Identities(
      prisma as { $executeRaw: Prisma.TransactionClient['$executeRaw'] },
      organizationId,
      [
        emailIdentityLock(customer.emailNormalized || normalizeCustomerEmail(customer.email)),
        phoneIdentityLock(customer.phoneNormalized || normalizeCustomerPhone(customer.phone)),
      ],
    );
  }

  await claimPrimaryEmailPhoneIdentities(prisma, {
    organizationId,
    customerId,
    emailRaw: customer.email,
    phoneRaw: customer.phone,
    source: opts.source,
    throwOnConflict: false,
  });
  const email = await projectEmailContact(prisma, organizationId, customerId, opts);
  const messaging = await projectMessagingLinks(prisma, organizationId, customerId);
  const leads = await projectConvertedLeads(prisma, organizationId, customerId, opts);
  return { customerId, email, messaging, leads };
}

export async function projectCustomer360Event(
  prisma: Customer360Client,
  event: {
    outboxId?: string;
    eventCreatedAt?: Date;
    eventType: string;
    organizationId: string;
    customerId: string;
    payload?: CustomerOutboxPayload | Record<string, unknown>;
  },
): Promise<Record<string, unknown>> {
  const { eventType, organizationId, customerId } = event;
  const payload = (event.payload || {}) as CustomerOutboxPayload;
  const source = (typeof payload.source === 'string' && payload.source.trim()) || 'crm';
  const sourceUpdatedAt = parseValidDate(payload.sourceUpdatedAt) ?? event.eventCreatedAt ?? null;
  let skippedMergeAfterUnmerge: string | undefined;

  if (eventType === 'CUSTOMER_MERGED') {
    const secondary = payload.secondaryCustomerId;
    if (secondary) {
      const secondaryRow = await prisma.customer.findFirst({
        where: { id: secondary, organizationId },
        select: { id: true, isActive: true, mergedIntoId: true },
      });
      if (secondaryRow && !secondaryRow.isActive && secondaryRow.mergedIntoId === customerId) {
        await reassignCustomerForeignKeys(prisma, organizationId, secondary, customerId);
      } else {
        skippedMergeAfterUnmerge = secondary;
      }
    }
  }

  const primaryRes = await projectSingleCustomerSnapshot(prisma, organizationId, customerId, {
    source,
    sourceUpdatedAt,
  });
  if ('skipped' in primaryRes) {
    return { skipped: primaryRes.skipped, outboxId: event.outboxId, source };
  }

  let secondaryRes: Record<string, unknown> | undefined;
  if (
    eventType === 'CUSTOMER_UNMERGED' &&
    payload.primaryCustomerId &&
    payload.primaryCustomerId !== customerId
  ) {
    secondaryRes = await projectSingleCustomerSnapshot(
      prisma,
      organizationId,
      payload.primaryCustomerId,
      { source: 'crm_unmerge', sourceUpdatedAt },
    );
  }

  return {
    outboxId: event.outboxId ?? null,
    eventType,
    source,
    sourceUpdatedAt: sourceUpdatedAt ? sourceUpdatedAt.toISOString() : null,
    skippedMergeAfterUnmerge,
    email: primaryRes.email,
    messaging: primaryRes.messaging,
    leads: primaryRes.leads,
    secondary: secondaryRes,
  };
}
