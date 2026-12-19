import {
  CUSTOMER_360_TEST_TAG,
  CustomerEmailPhoneSplitError,
  CustomerIdentityConflictError,
  applyCustomerSsotUpdate,
  createOrReuseCustomerSsot,
  enqueueCustomerOutboxEvent,
  resolveCustomerIdentityContract,
  type Customer,
  type Prisma,
} from '@marketingspa/database';
import { ConflictException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  CUSTOMER_360_EVENTS,
  customerOutboxIdempotencyKey,
  listCustomerSources,
  normalizeCustomerSource,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { TenantOwnershipService } from '../common/services/tenant-ownership.service';
import { TenantKpiCacheService } from '../common/services/tenant-kpi-cache.service';
import { CustomerOutboxService } from './customer-outbox.service';
import {
  CustomerClassificationService,
  listClassificationFilterOptions,
  matchesClassificationFilters,
  resolveClassificationTagAlias,
  type CustomerClassificationFilterCriteria,
} from './customer-classification.service';
import { CreateCustomerDto, UpdateCustomerDto, CustomerQueryDto } from './dto/customer.dto';
import { buildPaginatedResult, getPaginationParams } from '../common/utils/pagination.util';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly tenant: TenantOwnershipService,
    private readonly kpiCache?: TenantKpiCacheService,
    @Optional() private readonly customerOutbox?: CustomerOutboxService,
    @Optional() private readonly classification?: CustomerClassificationService,
  ) {}

  async listSources() {
    return listCustomerSources();
  }

  listClassificationOptions() {
    return listClassificationFilterOptions();
  }

  async findAll(organizationId: string, query: CustomerQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const canonicalSource = query.source ? normalizeCustomerSource(query.source) : null;
    const andFilters: Prisma.CustomerWhereInput[] = [];

    if (query.source) {
      if (canonicalSource) {
        andFilters.push({
          OR: [
            { latestSource: canonicalSource },
            { firstSource: canonicalSource },
            { source: canonicalSource },
          ],
        });
      } else {
        andFilters.push({ id: '00000000-0000-0000-0000-000000000000' });
      }
    }

    if (query.search) {
      andFilters.push({
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { phone: { contains: query.search } },
          { email: { contains: query.search, mode: 'insensitive' } },
        ],
      });
    }

    if (!query.includeTest && query.tag !== CUSTOMER_360_TEST_TAG && query.tag !== '__test__') {
      andFilters.push({
        NOT: {
          OR: [{ tags: { has: CUSTOMER_360_TEST_TAG } }, { tags: { has: '__test__' } }],
        },
      });
    }

    const explicitCriteria: CustomerClassificationFilterCriteria = {
      ...(query.purchaseHistory && { purchaseHistory: query.purchaseHistory }),
      ...(query.currentOpportunity && { currentOpportunity: query.currentOpportunity }),
      ...(query.intent && { intent: query.intent }),
      ...(query.barrier && { barrier: query.barrier }),
      ...(query.engagement && { engagement: query.engagement }),
      ...(query.reachability && { reachability: query.reachability }),
    };
    const tagAlias = resolveClassificationTagAlias(query.tag);
    const hasExplicitCriteria = Object.keys(explicitCriteria).length > 0;
    const useClassificationFilter = Boolean(
      this.classification && (hasExplicitCriteria || tagAlias),
    );

    const baseWhere: Prisma.CustomerWhereInput = {
      organizationId,
      isActive: query.isActive !== undefined ? query.isActive : true,
      mergedIntoId: null,
      ...(query.branchId && { branchId: query.branchId }),
      ...(query.leadSourceId && { leadSourceId: query.leadSourceId }),
      ...(!tagAlias && query.tag && { tags: { has: query.tag } }),
      ...(andFilters.length ? { AND: andFilters } : {}),
    };

    if (useClassificationFilter && this.classification) {
      const candidates = await this.prisma.customer.findMany({
        where: baseWhere,
        orderBy: { createdAt: 'desc' },
        take: 1000,
        include: {
          leadSource: { select: { id: true, name: true } },
          branch: { select: { id: true, name: true } },
        },
      });
      const classMap = await this.classification.classifyCustomersBatch(
        organizationId,
        candidates.map((c) => c.id),
      );

      const matched = candidates
        .map((c) => ({ ...c, classification: classMap.get(c.id) ?? null }))
        .filter((c) => {
          const view = c.classification;
          if (!view) return false;
          if (hasExplicitCriteria && !matchesClassificationFilters(view, explicitCriteria)) {
            return false;
          }
          if (tagAlias && query.tag) {
            const hasLiteralTag = c.tags.includes(query.tag);
            if (!hasLiteralTag && !matchesClassificationFilters(view, tagAlias)) {
              return false;
            }
          }
          return true;
        });

      const pagedItems = matched.slice(skip, skip + take);
      return buildPaginatedResult(pagedItems, matched.length, page, pageSize);
    }

    const [items, total] = await Promise.all([
      this.prisma.customer.findMany({
        where: baseWhere,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          leadSource: { select: { id: true, name: true } },
          branch: { select: { id: true, name: true } },
        },
      }),
      this.prisma.customer.count({ where: baseWhere }),
    ]);

    const classMap = this.classification
      ? await this.classification.classifyCustomersBatch(
          organizationId,
          items.map((c) => c.id),
        )
      : null;

    const enrichedItems = items.map((c) => ({
      ...c,
      classification: classMap?.get(c.id) ?? null,
    }));

    return buildPaginatedResult(enrichedItems, total, page, pageSize);
  }

  findAllLegacy(organizationId: string): Promise<Customer[]> {
    return this.prisma.customer.findMany({
      where: { organizationId, isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async findOne(organizationId: string, id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, organizationId },
      include: { leadSource: true, branch: true },
    });
    if (!customer) throw new NotFoundException('Khách hàng không tồn tại');
    const classification = this.classification
      ? await this.classification.classifyCustomer(organizationId, customer.id)
      : null;
    return { ...customer, classification };
  }

  async getHistory(organizationId: string, id: string) {
    const customer = await this.findOne(organizationId, id);

    const [leads, appointments, orders, noteLogs] = await Promise.all([
      this.prisma.lead.findMany({
        where: { organizationId, customerId: id },
        orderBy: { createdAt: 'desc' },
        include: { leadSource: true, assignedTo: true },
      }),
      this.prisma.appointment.findMany({
        where: { organizationId, customerId: id },
        orderBy: { scheduledAt: 'desc' },
        include: { employee: true, service: true, branch: true },
      }),
      this.prisma.order.findMany({
        where: { organizationId, customerId: id },
        orderBy: { orderedAt: 'desc' },
        include: { items: true, payments: true },
      }),
      this.prisma.auditLog.findMany({
        where: {
          organizationId,
          entityType: 'CUSTOMER',
          entityId: id,
          action: 'CONSULTATION_NOTE',
        },
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true } } },
      }),
    ]);

    const consultationNotes = noteLogs.map((log) => ({
      id: log.id,
      content: (log.metadata as { content?: string })?.content ?? '',
      createdAt: log.createdAt.toISOString(),
      authorName: log.user?.name ?? null,
    }));

    const classification = this.classification
      ? await this.classification.classifyCustomer(organizationId, customer.id)
      : null;

    return { customer, classification, leads, appointments, orders, consultationNotes };
  }

  async addNote(organizationId: string, customerId: string, userId: string, content: string) {
    await this.findOne(organizationId, customerId);
    const log = await this.audit.log({
      organizationId,
      userId,
      action: 'CONSULTATION_NOTE',
      entityType: 'CUSTOMER',
      entityId: customerId,
      metadata: { content },
    });
    return {
      id: log.id,
      content,
      createdAt: log.createdAt.toISOString(),
    };
  }

  async create(organizationId: string, dto: CreateCustomerDto): Promise<Customer> {
    await this.tenant.validateBranchBoundRelations(organizationId, {
      branchId: dto.branchId,
      leadSourceId: dto.leadSourceId,
    });

    const outboxIds: Array<string | null> = [];
    let createdOrReused: Customer;

    try {
      createdOrReused = await this.prisma.$transaction(async (tx) => {
        const contract = await resolveCustomerIdentityContract(tx, {
          organizationId,
          email: dto.email,
          phone: dto.phone,
          name: dto.name,
        });
        if (contract.status === 'AMBIGUOUS' || contract.status === 'CONFLICT') {
          throw new ConflictException(contract.reason);
        }

        const res = await createOrReuseCustomerSsot(tx, {
          organizationId,
          name: dto.name,
          phone: dto.phone,
          email: dto.email,
          gender: dto.gender,
          birthday: dto.birthday ? new Date(dto.birthday) : undefined,
          note: dto.note,
          tags: dto.tags ?? [],
          source: dto.source ?? 'crm',
          leadSourceId: dto.leadSourceId,
          branchId: dto.branchId,
        });

        if (res.outcome === 'created') {
          outboxIds.push(
            await enqueueCustomerOutboxEvent(tx, {
              organizationId,
              customerId: res.customer.id,
              eventType: CUSTOMER_360_EVENTS.CREATED,
              idempotencyKey: customerOutboxIdempotencyKey(CUSTOMER_360_EVENTS.CREATED, [
                res.customer.id,
              ]),
              payload: {
                source: dto.source ?? 'crm',
                email: res.customer.email,
                phone: res.customer.phone,
              },
            }),
          );
        } else if (res.outcome === 'filled' || res.emailAdded || res.phoneAdded) {
          outboxIds.push(
            await enqueueCustomerOutboxEvent(tx, {
              organizationId,
              customerId: res.customer.id,
              eventType: CUSTOMER_360_EVENTS.UPDATED,
              idempotencyKey: customerOutboxIdempotencyKey(CUSTOMER_360_EVENTS.UPDATED, [
                res.customer.id,
                String(Date.now()),
              ]),
              payload: {
                source: dto.source ?? 'crm',
                email: res.customer.email,
                phone: res.customer.phone,
              },
            }),
          );
        }

        return res.customer;
      });
    } catch (err) {
      if (
        err instanceof CustomerIdentityConflictError ||
        err instanceof CustomerEmailPhoneSplitError
      ) {
        throw new ConflictException(err.message);
      }
      throw err;
    }

    await this.customerOutbox?.dispatch(outboxIds);
    await this.kpiCache?.bump(organizationId);
    return this.findOne(organizationId, createdOrReused.id);
  }

  async update(organizationId: string, id: string, dto: UpdateCustomerDto) {
    const existing = await this.findOne(organizationId, id);
    await this.tenant.validateBranchBoundRelations(organizationId, {
      branchId: dto.branchId,
      leadSourceId: dto.leadSourceId,
    });

    const outboxIds: Array<string | null> = [];
    const nextEmail = dto.email !== undefined ? dto.email : existing.email;
    const nextPhone = dto.phone !== undefined ? dto.phone : existing.phone;

    try {
      await this.prisma.$transaction(async (tx) => {
        const updated = await applyCustomerSsotUpdate(tx, {
          organizationId,
          customerId: id,
          currentEmailNormalized: existing.emailNormalized,
          currentPhoneNormalized: existing.phoneNormalized,
          nextEmail,
          nextPhone,
          data: {
            ...dto,
            birthday: dto.birthday ? new Date(dto.birthday) : undefined,
          },
        });
        outboxIds.push(
          await enqueueCustomerOutboxEvent(tx, {
            organizationId,
            customerId: updated.id,
            eventType: CUSTOMER_360_EVENTS.UPDATED,
            idempotencyKey: customerOutboxIdempotencyKey(CUSTOMER_360_EVENTS.UPDATED, [
              updated.id,
              String(Date.now()),
            ]),
            payload: {
              source: 'crm_update',
              previousEmail: existing.email,
              previousPhone: existing.phone,
              email: updated.email,
              phone: updated.phone,
            },
          }),
        );
      });
    } catch (err) {
      if (
        err instanceof CustomerIdentityConflictError ||
        err instanceof CustomerEmailPhoneSplitError
      ) {
        throw new ConflictException(err.message);
      }
      throw err;
    }

    await this.customerOutbox?.dispatch(outboxIds);
    await this.kpiCache?.bump(organizationId);
    return this.findOne(organizationId, id);
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    const row = await this.prisma.customer.update({
      where: { id },
      data: { isActive: false },
    });
    await this.kpiCache?.bump(organizationId);
    return row;
  }
}
