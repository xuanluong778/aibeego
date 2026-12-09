import { BadRequestException } from '@nestjs/common';
import {
  businessGoalPlannerSchema,
  calculateBusinessPlan,
  type BusinessGoalPlan,
} from '@marketingspa/shared/dist/business-goal-planner';
import {
  calculateBusinessGoals,
  type BusinessGoalInput,
  type BusinessGoalCalculationResult,
} from './calculate.util';

/** The server derives every saved metric; client-supplied calculated values are never trusted. */
export function resolveBusinessGoal(input: BusinessGoalInput & { planner?: unknown }): {
  input: BusinessGoalInput;
  calculation: BusinessGoalCalculationResult;
  planner?: BusinessGoalPlan;
} {
  if (input.planner == null) return { input, calculation: calculateBusinessGoals(input) };
  const result = calculateBusinessPlan(input.planner);
  if (!result.ok)
    throw new BadRequestException({
      message: 'Số liệu mục tiêu không hợp lệ.',
      errors: Object.values(result.errors),
    });
  if (result.marketing?.status === 'invalid')
    throw new BadRequestException({
      message: 'Số liệu khách mới không hợp lệ.',
      errors: Object.values(result.marketing.errors),
    });
  const planner = businessGoalPlannerSchema.parse(input.planner);
  const normalized: BusinessGoalInput = {
    averageRevenuePerTransaction: result.price,
    currentTransactionCount: result.monthlyUnits,
    variableCostRate: (result.variablePerUnit / result.price) * 100,
    fixedCost: planner.fixedCost!,
    targetProfit:
      planner.targetProfit != null &&
      planner.targetProfit >= 0 &&
      planner.targetProfit <= 999_999_999_999
        ? planner.targetProfit
        : 0,
    leadConversionRate: 0,
  };
  return {
    input: normalized,
    planner,
    calculation: {
      totalRevenue: result.monthlyRevenue,
      variableCost: result.monthlyVariableCost,
      grossProfit: result.monthlyUnits * result.contribution,
      grossProfitMargin: result.contributionRate * 100,
      grossProfitPerTransaction: result.contribution,
      netProfit: result.monthlyProfit,
      profitMargin:
        result.monthlyRevenue > 0 ? (result.monthlyProfit / result.monthlyRevenue) * 100 : null,
      status:
        result.monthlyProfit > 0 ? 'profit' : result.monthlyProfit < 0 ? 'loss' : 'break_even',
      breakEvenTransactions: result.breakEvenUnits,
      breakEvenRevenue: result.breakEvenRevenue,
      targetTransactions: result.monthlyUnits,
      ordersForRevenueTarget: result.revenueUnits,
      breakEvenLeads: null,
      breakEvenLeadsInsufficientData: false,
      targetLeads: result.marketing?.leadsNeeded ?? null,
      targetLeadsInsufficientData: !!result.marketing && result.marketing.leadsNeeded === null,
      leadsForRevenueTarget: null,
    },
  };
}
