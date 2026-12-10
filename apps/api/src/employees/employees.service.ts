import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { LeadPipelineStatus, OrderStatus, AppointmentStatus } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateEmployeeDto, UpdateEmployeeDto, EmployeeQueryDto } from './dto/employee.dto';
import { buildPaginatedResult, getPaginationParams } from '../common/utils/pagination.util';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { assertCanAssignRole, roleCodesEqual } from '../hrm/hrm-role.rbac';
import { EMPLOYEE_USER_SELECT } from '../common/selects/employee-user.select';
import { AuthService } from '../auth/auth.service';
import { revokeEmployeeCredentials } from '../auth/employee-credentials';

type EmployeeActor = { userId?: string; ipAddress?: string; auth?: AuthUser };

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly auth?: AuthService,
  ) {}

  async findAll(organizationId: string, query: EmployeeQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where = {
      organizationId,
      ...(query.branchId && { branchId: query.branchId }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' as const } },
          { phone: { contains: query.search } },
          { email: { contains: query.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [items, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { branch: true, user: { select: EMPLOYEE_USER_SELECT } },
      }),
      this.prisma.employee.count({ where }),
    ]);

    return buildPaginatedResult(items, total, page, pageSize);
  }

  async findOne(organizationId: string, id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, organizationId },
      include: { branch: true, user: { select: EMPLOYEE_USER_SELECT } },
    });
    if (!employee) throw new NotFoundException('Nhân viên không tồn tại');
    return employee;
  }

  async create(organizationId: string, dto: CreateEmployeeDto, actor?: EmployeeActor) {
    const employee = await this.prisma.employee.create({
      data: {
        organizationId,
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        position: dto.position,
        branchId: dto.branchId,
      },
      include: { branch: true },
    });

    await this.audit.log({
      organizationId,
      userId: actor?.userId,
      action: 'employee.create',
      entityType: 'Employee',
      entityId: employee.id,
      metadata: {
        after: { name: employee.name, branchId: employee.branchId, position: employee.position },
      },
      ipAddress: actor?.ipAddress,
    });

    return employee;
  }

  async update(organizationId: string, id: string, dto: UpdateEmployeeDto, actor?: EmployeeActor) {
    const before = await this.findOne(organizationId, id);

    if (dto.roleCode && before.user && !roleCodesEqual(before.user.role?.code, dto.roleCode)) {
      if (!actor?.auth) {
        throw new ForbiddenException('Không có thông tin người thao tác');
      }
      if (before.user.organizationId !== organizationId) {
        throw new ForbiddenException('Tài khoản đích không thuộc tổ chức');
      }
      assertCanAssignRole(actor.auth, {
        organizationId,
        targetUserId: before.user.id,
        targetRoleCode: before.user.role?.code,
        nextRoleCode: dto.roleCode,
      });
      const role = await this.prisma.role.findFirst({
        where: { organizationId, code: dto.roleCode },
      });
      if (!role) throw new BadRequestException(`Role ${dto.roleCode} không tồn tại`);
      await this.prisma.user.update({
        where: { id: before.user.id },
        data: { roleId: role.id },
      });
    }

    const { roleCode: _roleCode, ...data } = dto;
    void _roleCode;
    let revokedUserId: string | null = null;
    const employee = await this.prisma.$transaction(async (tx) => {
      if (dto.isActive === false)
        revokedUserId = await revokeEmployeeCredentials(
          tx,
          organizationId,
          id,
          { isActive: false },
          actor?.auth,
        );
      return tx.employee.update({
        where: { id, organizationId },
        data,
        include: { branch: true, user: { select: EMPLOYEE_USER_SELECT } },
      });
    });
    if (revokedUserId) await this.auth?.notifyCredentialsRevoked(revokedUserId, organizationId);

    await this.audit.log({
      organizationId,
      userId: actor?.userId,
      action: 'employee.update',
      entityType: 'Employee',
      entityId: id,
      metadata: {
        before: {
          name: before.name,
          branchId: before.branchId,
          position: before.position,
          isActive: before.isActive,
          roleCode: before.user?.role?.code,
        },
        after: {
          name: employee.name,
          branchId: employee.branchId,
          position: employee.position,
          isActive: employee.isActive,
          roleCode: employee.user?.role?.code ?? dto.roleCode,
        },
      },
      ipAddress: actor?.ipAddress,
    });

    return employee;
  }

  async remove(organizationId: string, id: string, actor?: EmployeeActor) {
    await this.findOne(organizationId, id);
    let revokedUserId: string | null = null;
    const employee = await this.prisma.$transaction(async (tx) => {
      revokedUserId = await revokeEmployeeCredentials(
        tx,
        organizationId,
        id,
        { isActive: false },
        actor?.auth,
      );
      return tx.employee.update({
        where: { id, organizationId },
        data: { isActive: false },
      });
    });
    if (revokedUserId) await this.auth?.notifyCredentialsRevoked(revokedUserId, organizationId);

    await this.audit.log({
      organizationId,
      userId: actor?.userId,
      action: 'employee.deactivate',
      entityType: 'Employee',
      entityId: id,
      metadata: { before: { isActive: true }, after: { isActive: false } },
      ipAddress: actor?.ipAddress,
    });

    return employee;
  }

  /** KPI hiệu suất nhân viên theo khoảng thời gian */
  async getPerformance(
    organizationId: string,
    employeeId: string,
    query: { from?: string; to?: string },
  ) {
    await this.findOne(organizationId, employeeId);

    const to = query.to ? new Date(query.to) : new Date();
    to.setHours(23, 59, 59, 999);
    const from = query.from ? new Date(query.from) : new Date(to.getFullYear(), to.getMonth(), 1);
    from.setHours(0, 0, 0, 0);

    const leadWhere = {
      organizationId,
      assignedToId: employeeId,
      createdAt: { gte: from, lte: to },
    };

    const contactedStatuses = [
      LeadPipelineStatus.CONTACTED,
      LeadPipelineStatus.BOOKED,
      LeadPipelineStatus.VISITED,
      LeadPipelineStatus.PURCHASED,
    ];

    const arrivedStatuses = [AppointmentStatus.ARRIVED, AppointmentStatus.COMPLETED];

    const [
      leadsReceived,
      leadsContacted,
      appointmentsCreated,
      customersArrived,
      customersPurchased,
      revenueAgg,
    ] = await Promise.all([
      this.prisma.lead.count({ where: leadWhere }),
      this.prisma.lead.count({
        where: { ...leadWhere, pipelineStatus: { in: contactedStatuses } },
      }),
      this.prisma.appointment.count({
        where: {
          organizationId,
          employeeId,
          createdAt: { gte: from, lte: to },
        },
      }),
      this.prisma.appointment.count({
        where: {
          organizationId,
          employeeId,
          scheduledAt: { gte: from, lte: to },
          status: { in: arrivedStatuses },
        },
      }),
      this.prisma.lead.count({
        where: { ...leadWhere, pipelineStatus: LeadPipelineStatus.PURCHASED },
      }),
      this.prisma.order.aggregate({
        where: {
          organizationId,
          status: OrderStatus.PAID,
          orderedAt: { gte: from, lte: to },
          customer: {
            leads: { some: { assignedToId: employeeId } },
          },
        },
        _sum: { total: true },
      }),
    ]);

    const revenue = Number(revenueAgg._sum.total ?? 0);
    const closeRate =
      leadsReceived > 0 ? Math.round((customersPurchased / leadsReceived) * 1000) / 10 : null;

    return {
      employeeId,
      from: from.toISOString(),
      to: to.toISOString(),
      leadsReceived,
      leadsContacted,
      appointmentsCreated,
      customersArrived,
      customersPurchased,
      revenue,
      closeRate,
    };
  }
}
