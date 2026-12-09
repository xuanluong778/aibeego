import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import {
  BusinessGoalInputDto,
  BusinessGoalQueryDto,
  CreateBusinessGoalScenarioDto,
} from './dto/business-goal.dto';
import { resolveBusinessGoal } from './utils/resolve-plan.util';
import { buildPaginatedResult, getPaginationParams } from '../common/utils/pagination.util';

@Injectable()
export class BusinessGoalsService {
  constructor(private readonly prisma: PrismaService) {}

  calculate(dto: BusinessGoalInputDto) {
    const resolved = resolveBusinessGoal(dto);
    return {
      inputs: resolved.input,
      ...(resolved.planner ? { planner: resolved.planner } : {}),
      ...resolved.calculation,
    };
  }

  async findAll(organizationId: string, query: BusinessGoalQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where: Prisma.BusinessGoalScenarioWhereInput = { organizationId };

    const [items, total] = await Promise.all([
      this.prisma.businessGoalScenario.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          branch: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true } },
        },
      }),
      this.prisma.businessGoalScenario.count({ where }),
    ]);

    return buildPaginatedResult(items, total, page, pageSize);
  }

  async findOne(organizationId: string, id: string) {
    const scenario = await this.prisma.businessGoalScenario.findFirst({
      where: { id, organizationId },
      include: {
        branch: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });
    if (!scenario) {
      throw new NotFoundException('Không tìm thấy kịch bản mục tiêu kinh doanh');
    }
    return scenario;
  }

  async create(user: AuthUser, dto: CreateBusinessGoalScenarioDto) {
    if (dto.branchId) {
      const branch = await this.prisma.branch.findFirst({
        where: { id: dto.branchId, organizationId: user.organizationId },
      });
      if (!branch) {
        throw new NotFoundException('Chi nhánh không tồn tại');
      }
    }

    const resolved = resolveBusinessGoal(dto);
    const calc = resolved.calculation;
    const inputs = resolved.input;

    return this.prisma.businessGoalScenario.create({
      data: {
        organizationId: user.organizationId,
        branchId: dto.branchId ?? null,
        name: dto.name,
        averageRevenuePerTransaction: inputs.averageRevenuePerTransaction,
        currentTransactionCount: inputs.currentTransactionCount,
        variableCostRate: inputs.variableCostRate,
        fixedCost: inputs.fixedCost,
        leadConversionRate: inputs.leadConversionRate,
        targetProfit: inputs.targetProfit,
        planner: resolved.planner
          ? (resolved.planner as unknown as Prisma.InputJsonValue)
          : Prisma.DbNull,
        calculatedRevenue: calc.totalRevenue,
        calculatedGrossProfit: calc.grossProfit,
        calculatedNetProfit: calc.netProfit,
        breakEvenTransactions: calc.breakEvenTransactions,
        breakEvenLeads: calc.breakEvenLeads,
        targetTransactions: calc.targetTransactions,
        targetLeads: calc.targetLeads,
        createdById: user.id,
      },
      include: {
        branch: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });
  }

  async remove(organizationId: string, id: string) {
    const existing = await this.prisma.businessGoalScenario.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy kịch bản mục tiêu kinh doanh');
    }
    await this.prisma.businessGoalScenario.delete({ where: { id } });
    return { success: true };
  }
}
